export interface ChatRoom {
  id: string;
  name: string | null;
  type: 'direct' | 'channel';
  description: string | null;
  is_public: boolean;
  created_by: string | null;
  other_participant?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function roomTitle(room: ChatRoom) {
  if (room.type === 'channel') return room.name?.trim() || 'არხი';
  const peer = room.other_participant;
  return [peer?.first_name, peer?.last_name].filter(Boolean).join(' ') || 'პირადი ჩატი';
}
