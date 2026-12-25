import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { growthDb } from "@/lib/growthDb";
import { Item, SOURCES } from "./inbox";

/** Every list and badge that shows one of these rows. */
const AFFECTED = [
  "inbox", "admin-requests", "admin-leads", "parts-orders", "evacuator-requests", "vip-leads", "driver-requests",
  "old-leads-count", "new-requests-count", "new-leads-count", "parts-orders-count", "evacuator-requests-count",
  "vip-leads-new-count", "driver-requests-count",
];

export function useNotes() {
  return useQuery({
    queryKey: ["admin-notes"],
    retry: false,
    queryFn: async () => {
      const { data, error } = await growthDb.from("admin_notes").select("source, item_id, note").limit(5000);
      if (error) throw error;
      return new Map((data as { source: string; item_id: string; note: string }[]).map((n) => [`${n.source}:${n.item_id}`, n.note]));
    },
  });
}

/** Status changes and deletion, both reporting a write that access rules block. */
export function useInboxActions() {
  const client = useQueryClient();
  const refresh = () => AFFECTED.forEach((key) => client.invalidateQueries({ queryKey: [key] }));

  const change = useMutation({
    mutationFn: async ({ item, status }: { item: Item; status: string }) => {
      const { error } = await growthDb.from(SOURCES[item.source].table).update({ status }).eq("id", item.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (error: Error) => toast.error(`სტატუსი ვერ შეიცვალა: ${error.message}`),
  });
  const remove = useMutation({
    mutationFn: async (item: Item) => {
      const { error } = await growthDb.from(SOURCES[item.source].table).delete().eq("id", item.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { toast.success("წაიშალა"); refresh(); },
    onError: (error: Error) => toast.error(`ვერ წაიშალა: ${error.message}`),
  });
  const setStatus = (item: Item, status: string) => {
    const previous = item.status;
    change.mutate({ item, status }, {
      onSuccess: () => toast.success("სტატუსი შეიცვალა", {
        action: { label: "დაბრუნება", onClick: () => change.mutate({ item: { ...item, status }, status: previous }) },
      }),
    });
  };

  return { setStatus, remove: remove.mutate, busy: change.isPending || remove.isPending, refresh };
}
