import { useSyncExternalStore } from "react";
import { useQueries } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { loadInbox } from "@/components/dashboard/admin/inbox/load";
import { Source, SOURCE_IDS } from "@/components/dashboard/admin/inbox/inbox";

/**
 * Which incoming requests this administrator has already looked at. Kept in the
 * browser, so a phone and a computer each remember their own.
 */
type Seen = {
  /** Everything of a source up to this moment. */
  until: Partial<Record<Source, string>>;
  /** Single rows seen after that. */
  keys: Set<string>;
};
type Row = { key: string; source: Source; createdAt: string };

const listeners = new Set<() => void>();
const cache = new Map<string, Seen>();

function read(user: string): Seen {
  let seen = cache.get(user);
  if (!seen) {
    seen = { until: {}, keys: new Set() };
    try {
      const saved = JSON.parse(localStorage.getItem(`fixup-admin-seen:${user}`) ?? "null");
      if (saved) seen = { until: saved.until ?? {}, keys: new Set(saved.keys ?? []) };
    } catch {
      // Blocked or broken storage: everything counts as unseen.
    }
    cache.set(user, seen);
  }
  return seen;
}

function write(user: string, seen: Seen) {
  cache.set(user, seen);
  try {
    localStorage.setItem(`fixup-admin-seen:${user}`, JSON.stringify({ until: seen.until, keys: [...seen.keys] }));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function useSeen() {
  const user = useAuth().user?.id ?? "";
  const seen = useSyncExternalStore(subscribe, () => read(user));

  const isUnseen = (row: Row) => !seen.keys.has(row.key)
    && !(seen.until[row.source] && Date.parse(row.createdAt) <= Date.parse(seen.until[row.source]!));

  const markSeen = (key: string) => {
    const current = read(user);
    if (!current.keys.has(key)) write(user, { until: current.until, keys: new Set(current.keys).add(key) });
  };

  const markSources = (sources: Source[]) => {
    const current = read(user);
    const until = { ...current.until };
    const now = new Date().toISOString();
    sources.forEach((source) => { until[source] = now; });
    write(user, { until, keys: new Set([...current.keys].filter((key) => !sources.includes(key.split(":")[0] as Source))) });
  };

  return { isUnseen, markSeen, markSources };
}

/** How many new requests of each kind have not been looked at yet. */
export function useUnseenCounts(isAdmin: boolean) {
  const { isUnseen } = useSeen();
  const results = useQueries({
    queries: SOURCE_IDS.map((id) => ({
      queryKey: ["inbox", id, "new"], queryFn: () => loadInbox(id, "new"), enabled: isAdmin, refetchInterval: 60_000,
    })),
  });
  const counts = { total: 0 } as Record<Source | "total", number>;
  SOURCE_IDS.forEach((id, i) => {
    counts[id] = (results[i].data ?? []).filter(isUnseen).length;
    counts.total += counts[id];
  });
  return counts;
}
