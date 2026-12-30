import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import type { ChatRoom } from '@/lib/chatRoom';

type FileType = 'image' | 'video' | 'file';
type Row = Database['public']['Tables']['messages']['Row'];
type Cursor = Pick<Row, 'id' | 'created_at'>;
const fields = 'id,room_id,sender_id,content,created_at,file_url,file_type,file_name,profiles!sender_id(first_name,last_name)';
const size = 100;

function asMessage(row: Row & { profiles?: { first_name: string | null; last_name: string | null } | null }) {
  return {
    id: row.id, room_id: row.room_id, sender_id: row.sender_id ?? '',
    content: row.content, created_at: row.created_at ?? '',
    file_url: row.file_url ?? undefined, file_type: (row.file_type ?? undefined) as FileType | undefined,
    file_name: row.file_name ?? undefined,
    sender_name: [row.profiles?.first_name, row.profiles?.last_name].filter(Boolean).join(' ') || 'მომხმარებელი',
  };
}
type Message = ReturnType<typeof asMessage>;

async function history(roomId: string, before: Cursor | null, signal: AbortSignal) {
  let query = supabase.from('messages').select(fields).eq('room_id', roomId);
  if (before) {
    const { created_at: time, id } = before;
    query = time
      ? query.or(`created_at.lt.${time},and(created_at.eq.${time},id.lt.${id}),created_at.is.null`)
      : query.is('created_at', null).lt('id', id);
  }
  const { data, error } = await query.order('created_at', { ascending: false, nullsFirst: false })
    .order('id', { ascending: false }).limit(size + 1).abortSignal(signal);
  if (error) throw error;
  const last = data[size - 1];
  return {
    messages: data.slice(0, size).map(asMessage),
    before: data.length > size ? { id: last.id, created_at: last.created_at } : undefined,
  };
}

// The window is keyed by account and room. Its pending drafts and live events
// disappear on navigation, while history requests also consume Query's signal.
export function useRoomMessages(room: ChatRoom | null, userId?: string) {
  const roomId = room?.id;
  const [live, setLive] = useState(() => new Map<string, Message>());
  const [disconnected, setDisconnected] = useState(false);
  const query = useInfiniteQuery({
    queryKey: ['chat-messages', userId ?? 'guest', roomId],
    enabled: !!roomId,
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam, signal }) => history(roomId!, pageParam, signal),
    getNextPageParam: page => page.before,
    retry: false, gcTime: 0, networkMode: 'always',
  });
  const { refetch } = query;
  useEffect(() => {
    if (!roomId) return;
    const controller = new AbortController();
    const { signal } = controller;
    const channel = supabase.channel('messages:' + roomId)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.' + roomId,
      }, async ({ new: row }) => {
        if (signal.aborted || row.room_id !== roomId) return;
        const { data, error } = await supabase.from('messages').select(fields)
          .eq('room_id', roomId).eq('id', row.id).abortSignal(signal).maybeSingle();
        if (signal.aborted) return;
        if (error || !data) void refetch({ cancelRefetch: false });
        else setLive(prev => new Map(prev).set(data.id, asMessage(data)));
      })
      .subscribe(status => {
        if (signal.aborted) return;
        setDisconnected(status !== 'SUBSCRIBED');
        // Close the gap between starting the HTTP request and joining realtime.
        if (status === 'SUBSCRIBED') void refetch({ cancelRefetch: false });
      });
    return () => {
      controller.abort();
      void supabase.removeChannel(channel);
    };
  }, [roomId, refetch]);

  const messages = useMemo(() => {
    const rows = new Map<string, Message>();
    for (const page of query.data?.pages ?? []) {
      for (const row of page.messages) rows.set(row.id, row);
    }
    for (const row of live.values()) if (row.room_id === roomId) rows.set(row.id, row);
    return [...rows.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  }, [query.data, live, roomId]);

  async function sendMessage(content: string, fileUrl?: string, fileType?: FileType, fileName?: string) {
    if (!userId || !roomId || !content.trim()) return false;
    try {
      if (room.type === 'channel' && (room.is_public || room.created_by === userId)) {
        const { data, error } = await supabase.from('chat_participants').select('id')
          .eq('room_id', roomId).eq('user_id', userId).maybeSingle();
        if (error) throw error;
        if (!data) {
          const { error: joinError } = await supabase.from('chat_participants')
            .insert({ room_id: roomId, user_id: userId });
          if (joinError && joinError.code !== '23505') throw joinError;
        }
      }
      const { data, error } = await supabase.from('messages').insert({
        room_id: roomId, sender_id: userId, content: content.trim(),
        file_url: fileUrl, file_type: fileType, file_name: fileName,
      }).select(fields).single();
      if (error) throw error;
      setLive(prev => new Map(prev).set(data.id, asMessage(data)));
      return true;
    } catch {
      toast.error('შეტყობინება ვერ გაიგზავნა. სცადეთ ხელახლა', { position: 'top-center' });
      return false;
    }
  }

  return { messages, sendMessage, disconnected, loading: query.isPending,
    failed: query.isError, retry: refetch, hasOlder: query.hasNextPage,
    loadOlder: query.fetchNextPage, loadingOlder: query.isFetchingNextPage,
    olderFailed: query.isFetchNextPageError };
}
