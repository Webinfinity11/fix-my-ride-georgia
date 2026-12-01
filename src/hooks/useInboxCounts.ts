import { useQuery } from "@tanstack/react-query";
import { growthDb } from "@/lib/growthDb";
import { useOldLeadsCount, useNewRequestsCount } from "@/hooks/useAutoLeads";
import { useNewPartsOrdersCount } from "@/hooks/usePartsOrders";
import { useNewEvacuatorRequestsCount } from "@/hooks/useEvacuatorRequests";
import { useNewVipLeadsCount } from "@/hooks/useVipLeads";

/** How many requests of each kind nobody has touched yet. */
export function useInboxCounts(isAdmin: boolean) {
  const { data: vip = 0 } = useNewVipLeadsCount(isAdmin);
  const { data: lead = 0 } = useOldLeadsCount();
  const { data: request = 0 } = useNewRequestsCount();
  const { data: parts = 0 } = useNewPartsOrdersCount();
  const { data: evacuator = 0 } = useNewEvacuatorRequestsCount();
  const { data: driver = 0 } = useQuery({
    queryKey: ["driver-requests-count"],
    enabled: isAdmin,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { count, error } = await growthDb.from("driver_requests").select("id", { count: "exact", head: true }).eq("status", "new");
      if (error) throw error;
      return count ?? 0;
    },
  });
  return { vip, driver, request, lead, parts, evacuator, total: vip + driver + request + lead + parts + evacuator };
}
