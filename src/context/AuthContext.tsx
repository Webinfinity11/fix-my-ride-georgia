import { toast } from "sonner";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { AuthState, Profile, User } from "@/types/auth";

type Result = { error: Error | null };
interface AuthContextType extends AuthState {
  session: Session | null;
  profileError: boolean;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (email: string, password: string, userData: Partial<User>) => Promise<Result & { needsConfirmation: boolean }>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<Result>;
  updatePassword: (newPassword: string) => Promise<Result>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function toUser(profile: Profile, session: Session): User {
  return {
    id: profile.id, email: session.user.email ?? null, avatarUrl: profile.avatar_url,
    firstName: profile.first_name, lastName: profile.last_name,
    fullName: profile.full_name || [profile.first_name, profile.last_name].filter(Boolean).join(" "),
    role: profile.role, isVerified: profile.is_verified,
    phone: profile.phone, city: profile.city, district: profile.district, street: profile.street,
    building: profile.building, apartment: profile.apartment, fullAddress: profile.full_address,
  };
}

async function readProfile(session: Session, signal: AbortSignal) {
  const { id, email, user_metadata: metadata } = session.user;
  const read = () => supabase.rpc("my_account_profile", {}, { get: true }).eq("id", id).abortSignal(signal).maybeSingle();
  let { data, error } = await read();
  if (error) throw error;

  // Registration and email confirmation both arrive here with a real session.
  // Only initialize missing rows. Existing roles always come from the database.
  if (!data && metadata?.fixup_signup === true) {
    const { error: insertError } = await supabase.from("profiles").insert({
      id, email, first_name: metadata.first_name || "", last_name: metadata.last_name || "",
      full_name: metadata.full_name, phone: metadata.phone,
      role: metadata.account_type === "mechanic" ? "mechanic" : "customer",
    }).abortSignal(signal);
    if (insertError && insertError.code !== "23505") throw insertError;
    ({ data, error } = await read());
    if (error) throw error;
  }
  if (!data) throw new Error("პროფილი ვერ მოიძებნა");
  if (data.role === "mechanic" && metadata?.fixup_signup === true) {
    // A previous attempt may have stopped between creating the two records.
    const { data: mechanic, error: lookupError } = await supabase.from("mechanic_profiles")
      .select("id").eq("id", id).abortSignal(signal).maybeSingle();
    if (lookupError) throw lookupError;
    if (!mechanic) {
      const { error: createError } = await supabase.from("mechanic_profiles").insert({ id }).abortSignal(signal);
      if (createError && createError.code !== "23505") throw createError;
    }
  }
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const current = useRef<Session | null>(null);
  const request = useRef<AbortController | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [busy, setBusy] = useState(false);

  const refreshProfile = useCallback(async () => {
    const active = current.current;
    if (!active) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    setProfileError(false);
    try {
      const profile = await readProfile(active, controller.signal);
      if (request.current !== controller) return;
      if (controller.signal.aborted) throw new Error("პროფილის ჩატვირთვის დრო ამოიწურა");
      setUser(toUser(profile, current.current ?? active));
    } catch (error) {
      if (request.current !== controller) return;
      setProfileError(true);
      throw error;
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }, []);

  const retry = useCallback(() => { void refreshProfile().catch(() => { /* inline recovery */ }); }, [refreshProfile]);

  useEffect(() => {
    let disposed = false;
    let pending: ReturnType<typeof setTimeout>;
    // Supabase sends INITIAL_SESSION, including for guests. Keep this callback
    // synchronous and start database calls only after the auth lock is released.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (disposed) return;
      const previousId = current.current?.user.id;
      current.current = next;
      setSession(next);
      setInitialized(true);
      if (previousId === next?.user.id && event !== "USER_UPDATED") return;
      clearTimeout(pending);
      const old = request.current;
      request.current = null;
      old?.abort();
      if (previousId !== next?.user.id) {
        if (previousId) cache.clear();
        setUser(null);
      }
      setProfileError(false);
      if (next) pending = setTimeout(retry, 0);
    });
    return () => {
      disposed = true;
      clearTimeout(pending);
      subscription.unsubscribe();
      current.current = null;
      request.current?.abort();
      request.current = null;
    };
  }, [cache, retry]);

  async function run<T extends Result>(action: () => Promise<T>): Promise<T | Result> {
    setBusy(true);
    try {
      return await action();
    } catch (error) {
      return { error: error instanceof Error ? error : new Error("კავშირი ვერ დამყარდა") };
    } finally {
      setBusy(false);
    }
  }

  const loading = busy || !initialized || Boolean(session && !user && !profileError);
  const value: AuthContextType = {
    session, user, loading, initialized, profileError, refreshProfile,
    signIn: (email, password) => run(() => supabase.auth.signInWithPassword({ email: email.trim(), password })),
    signUp: async (email, password, details) => {
      const result = await run(() => supabase.auth.signUp({
        email: email.trim(), password,
        options: {
          emailRedirectTo: window.location.origin + "/",
          data: {
            fixup_signup: true, account_type: details.role === "mechanic" ? "mechanic" : "customer",
            phone: details.phone, first_name: details.firstName, last_name: details.lastName, full_name: details.fullName,
          },
        },
      }));
      return { error: result.error, needsConfirmation: "data" in result && !result.data.session };
    },
    signOut: async () => {
      const { error } = await run(() => supabase.auth.signOut());
      if (error) throw error;
    },
    resetPassword: email => run(() => supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/update-password",
    })),
    updatePassword: password => run(() => supabase.auth.updateUser({ password })),
  };

  return (
    <AuthContext.Provider value={value}>
      {profileError && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 bg-amber-50 px-4 py-3 text-sm text-slate-900">
          პროფილი ვერ ჩაიტვირთა.
          <button className="font-semibold underline" onClick={retry}>ხელახლა ცდა</button>
          <button className="underline" disabled={busy} onClick={() => void value.signOut().catch(() => {
            toast.error("გასვლა ვერ მოხერხდა");
          })}>გასვლა</button>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
