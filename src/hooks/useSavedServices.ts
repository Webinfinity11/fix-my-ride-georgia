import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const STORAGE_KEY = 'fixup_saved_services';
const ACCOUNT_CHANGED = 'fixup_saved_updated';
type Saved = { service_id: number; notes: string | null; created_at: string | null };

function readGuest(): Saved[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  let values: unknown;
  try { values = JSON.parse(raw || '[]'); } catch { return []; }
  if (!Array.isArray(values)) return [];
  const ids = values.filter(id => Number.isSafeInteger(id) && id > 0);
  return [...new Set(ids)].reverse().map(service_id => ({ service_id, notes: null, created_at: null }));
}

async function readAccount(userId: string, signal: AbortSignal) {
  const rows: Saved[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase.from('saved_services')
      .select('service_id,notes,created_at').eq('user_id', userId)
      .order('created_at', { ascending: false }).order('id')
      .range(offset, offset + size - 1).abortSignal(signal);
    if (error) throw error;
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

function useSavedState() {
  const { user, session, initialized, profileError } = useAuth();
  const owner = user?.id;
  const ready = initialized && (!session || Boolean(owner));
  const cache = useQueryClient();
  const key = useMemo(() => ['saved-services', owner ?? 'guest'], [owner]);
  const pending = useRef(new Set<string>());
  const query = useQuery({
    queryKey: key, enabled: ready,
    queryFn: ({ signal }) => owner ? readAccount(owner, signal) : readGuest(),
    staleTime: owner ? 30000 : 0,
    retry: false,
    networkMode: 'always',
  });
  useEffect(() => {
    if (!ready) return;
    function sync(event: StorageEvent) {
      if (!event.key || event.key === (owner ? ACCOUNT_CHANGED : STORAGE_KEY)) {
        void cache.invalidateQueries({ queryKey: key });
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [cache, key, owner, ready]);

  const items = useMemo(() => new Map((ready ? query.data ?? [] : []).map(item => [item.service_id, item])), [query.data, ready]);
  const toggleSave = async (id: number) => {
    const lock = owner + '/' + id;
    if (!ready || pending.current.has(lock)) return false;
    if (query.isError || !query.data) {
      toast.error('სია ვერ ჩაიტვირთა. სცადეთ ხელახლა');
      void query.refetch();
      return false;
    }
    pending.current.add(lock);
    try {
      const removing = items.has(id);
      if (owner) {
        const { error } = removing
          ? await supabase.from('saved_services').delete().eq('user_id', owner).eq('service_id', id)
          : await supabase.from('saved_services').insert({ user_id: owner, service_id: id });
        if (error && (removing || error.code !== '23505')) throw error;
        try { localStorage.setItem(ACCOUNT_CHANGED, String(Date.now())); } catch { /* account write succeeded */ }
      } else {
        const ids = readGuest().map(item => item.service_id).reverse().filter(value => value !== id);
        if (!removing) ids.push(id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      }
      await cache.invalidateQueries({ queryKey: key });
      toast.success(removing ? 'სერვისი წაიშალა შენახულებიდან' : 'სერვისი შენახულია');
      return true;
    } catch {
      toast.error('შენახული სერვისების განახლება ვერ მოხერხდა');
      return false;
    } finally {
      pending.current.delete(lock);
    }
  };
  return {
    owner, items, profileUnavailable: profileError && !owner, count: items.size, isSaved: (id: number) => items.has(id), toggleSave,
    loading: !ready || query.isPending, failed: ready && query.isError, refetch: query.refetch,
  };
}

const SavedContext = createContext<ReturnType<typeof useSavedState> | null>(null);
export function SavedServicesProvider({ children }: { children: ReactNode }) {
  return createElement(SavedContext.Provider, { value: useSavedState() }, children);
}

export function useSavedServices() {
  const context = useContext(SavedContext);
  if (!context) throw new Error('Missing SavedServicesProvider');
  return context;
}
