import { growthDb } from "@/lib/growthDb";
import { Item, Source, SOURCES, Stage, statusesOf, toItem } from "./inbox";

const LIMIT = 500;
const EMBEDS: Partial<Record<Source, string>> = { vip: "*, mechanic_services(name)", driver: "*, driver_request_sends(mechanic_id)" };

export async function loadInbox(source: Source, stage: Stage): Promise<Item[]> {
  const config = SOURCES[source];
  const statuses = statusesOf(source, stage);
  if (!statuses.length) return [];
  let query = growthDb.from(config.table).select(EMBEDS[source] ?? "*").in("status", statuses);
  if (config.types) query = query.in("lead_type", config.types);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(LIMIT);
  if (error) throw error;
  return (data as unknown as Record<string, unknown>[]).map((row) => toItem(source, row));
}
