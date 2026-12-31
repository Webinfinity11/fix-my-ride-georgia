import { supabase } from "@/integrations/supabase/client";

// Only admin screens call this. Fetch one batch of emails, without embedding
// private fields into contacts that the public API also serves.
export async function adminProfileEmails(ids: Array<string | null | undefined>) {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (!unique.length) return new Map<string, string>();
  const { data, error } = await supabase
    .rpc("admin_profile_contacts", { p_ids: unique })
    .select("id,email");
  if (error) throw error;
  return new Map(data.map(row => [row.id, row.email]));
}
