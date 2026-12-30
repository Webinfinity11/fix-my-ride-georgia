import { supabase } from "@/integrations/supabase/client";

const pending = new Map<string, Promise<string>>();

export function openDirectChat(sender: string, recipient: string): Promise<string> {
  if (!sender || !recipient || sender === recipient) return Promise.reject(new Error("Invalid chat participants"));
  const key = sender + "/" + recipient;
  const active = pending.get(key);
  if (active) return active;
  const task = findOrCreate(sender, recipient).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}

async function findOrCreate(sender: string, recipient: string) {
  // Require both memberships on the server. A failed lookup must never create another room.
  const { data, error } = await supabase.from("chat_rooms")
    .select("id,chat_participants(user_id),me:chat_participants!inner(user_id),peer:chat_participants!inner(user_id)")
    .eq("type", "direct").eq("me.user_id", sender).eq("peer.user_id", recipient)
    .order("created_at").order("id").limit(1).maybeSingle();
  if (error) throw error;
  if (data) {
    const members = data.chat_participants.map(member => member.user_id);
    if (members.length !== 2 || !members.includes(sender) || !members.includes(recipient)) {
      throw new Error("Unable to verify direct chat members");
    }
    return data.id;
  }

  const { data: room, error: createError } = await supabase.from("chat_rooms")
    .insert({ type: "direct", is_public: false, created_by: sender }).select("id").single();
  if (createError) throw createError;
  const { error: joinError } = await supabase.from("chat_participants").insert([
    { room_id: room.id, user_id: sender }, { room_id: room.id, user_id: recipient },
  ]);
  if (joinError) throw joinError;
  return room.id;
}
