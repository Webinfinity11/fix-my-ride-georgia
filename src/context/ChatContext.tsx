import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import type { ChatRoom } from '@/lib/chatRoom';

async function readRooms(userId: string | undefined, signal: AbortSignal): Promise<ChatRoom[]> {
  const fields = 'id,name,type,description,is_public,created_by,created_at';
  // Use the membership relation directly so the request URL never contains the full inbox.
  const visible = supabase.from('chat_rooms').select(fields);
  const accessible = userId
    ? visible.eq('type', 'channel').or(`is_public.eq.true,created_by.eq.${userId}`)
    : visible.eq('type', 'channel').eq('is_public', true);
  const [channels, memberships] = await Promise.all([
    accessible.abortSignal(signal),
    userId ? supabase.from('chat_rooms').select('id,name,type,description,is_public,created_by,created_at,chat_participants!inner(user_id)')
      .eq('chat_participants.user_id', userId).abortSignal(signal) : null,
  ]);
  if (channels.error) throw channels.error;
  if (memberships?.error) throw memberships.error;
  const unique = new Map([...channels.data, ...(memberships?.data ?? [])].map(room => [room.id, room]));
  const rows = [...unique.values()].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  const direct = rows.filter(room => room.type === 'direct').map(room => room.id);
  const peers = new Map<string, ChatRoom['other_participant']>();
  for (let start = 0; userId && start < direct.length; start += 80) {
    const { data, error } = await supabase.from('chat_participants')
      .select('room_id,profiles(id,first_name,last_name,avatar_url)')
      .in('room_id', direct.slice(start, start + 80)).neq('user_id', userId).abortSignal(signal);
    if (error) throw error;
    for (const row of data) if (row.profiles) peers.set(row.room_id, row.profiles);
  }
  return rows.map(room => ({
    ...room, type: room.type === 'direct' ? 'direct' : 'channel',
    is_public: !!room.is_public, other_participant: peers.get(room.id),
  }));
}

function useChatState() {
  const { user } = useAuth();
  const userId = user?.id;
  const [params, setParams] = useSearchParams();
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const query = useQuery({
    queryKey: ['chat-rooms', userId ?? 'guest'],
    queryFn: ({ signal }) => readRooms(userId, signal),
    retry: false, networkMode: 'always',
  });
  const rooms = query.data ?? [];
  const activeRoom = rooms.find(room => room.id === params.get('room')) ?? null;
  const setActiveRoom = (room: ChatRoom | null) => {
    const next = new URLSearchParams(params);
    if (room) next.set('room', room.id);
    else next.delete('room');
    setParams(next, { replace: true });
  };

  const createChannel = async (name: string, description?: string, isPublic = true) => {
    if (!userId) return null;
    try {
      const { data, error } = await supabase.from('chat_rooms')
        .insert({ name, description, type: 'channel', is_public: isPublic, created_by: userId })
        .select('id').single();
      if (error) throw error;
      const { error: joinError } = await supabase.from('chat_participants')
        .insert({ room_id: data.id, user_id: userId });
      await query.refetch();
      if (joinError && joinError.code !== '23505') {
        toast.error('არხი შეიქმნა, მაგრამ მონაწილედ დამატება ვერ მოხერხდა');
      } else {
        toast.success('არხი წარმატებით შეიქმნა');
      }
      return data;
    } catch {
      toast.error('არხის შექმნა ვერ მოხერხდა');
      return null;
    }
  };

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const load = async () => {
      const { data } = await supabase.from('user_presence').select('user_id')
        .eq('is_online', true).gte('last_seen', new Date(Date.now() - 300000).toISOString())
        .abortSignal(controller.signal);
      if (data && !controller.signal.aborted) setOnlineUsers(data.map(row => row.user_id));
    };
    const channel = supabase.channel('presence:' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_presence' }, load)
      .subscribe();
    const heartbeat = async () => {
      await supabase.from('user_presence').upsert({
        user_id: userId, is_online: true, last_seen: new Date().toISOString(),
      }).abortSignal(controller.signal);
    };
    void load();
    void heartbeat();
    const timer = setInterval(heartbeat, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
      void supabase.removeChannel(channel);
      void supabase.from('user_presence').update({ is_online: false, last_seen: new Date().toISOString() })
        .eq('user_id', userId).then(() => {});
    };
  }, [userId]);

  return { rooms, activeRoom, setActiveRoom, onlineUsers, loading: query.isPending,
    roomsError: query.isError, loadRooms: query.refetch, createChannel };
}

const ChatContext = createContext<ReturnType<typeof useChatState> | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  return <ChatContext.Provider value={useChatState()}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within a ChatProvider');
  return context;
}
