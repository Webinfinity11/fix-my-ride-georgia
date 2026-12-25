import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { listingId } from "@/lib/vipSearch";
import { Item } from "./inbox/inbox";
import { SectionList } from "./inbox/SectionList";
import { useInboxActions } from "./inbox/useInbox";
import { useConfirm } from "./useConfirm";
import { clock, promoActive, useVipPricing } from "@/lib/vipPricing";

const PROMO_HOURS = 24;

export const VipLeadsPanel = () => {
  const client = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const { pricing, now } = useVipPricing({ real: true });
  const active = promoActive(pricing, now);

  const { refresh } = useInboxActions();
  const onError = (error: Error) => toast.error(`ვერ შესრულდა: ${error.message}`);

  const setPromo = useMutation({
    mutationFn: async (endsAt: string | null) => {
      // .select() so that a write blocked by access rules is reported, not silent.
      const { error } = await supabase.from("vip_pricing").update({ promo_ends_at: endsAt }).eq("id", true).select().single();
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["vip-pricing"] }),
    onError,
  });

  const activate = useMutation({
    mutationFn: async (lead: { id: number; plan: string; service_id: number }) => {
      const { data: service, error: serviceError } = await supabase
        .from("mechanic_services").select("name").eq("id", lead.service_id).single();
      if (serviceError) throw new Error("ასეთი განცხადება ვერ მოიძებნა");
      if (!await confirm(`ჩაირთოს VIP განცხადებაზე „${service.name}“? ჯერ დარწმუნდით, რომ გადახდილია.`)) return false;
      const until = new Date(Date.now() + pricing.duration_days * 864e5).toISOString();
      const { error } = await supabase.rpc("update_service_vip_status", {
        p_service_id: lead.service_id, p_vip_status: lead.plan as "vip" | "super_vip", p_vip_until: until, p_is_vip_active: true,
      });
      if (error) throw error;
      const { error: statusError } = await supabase
        .from("vip_leads").update({ status: "activated", service_id: lead.service_id }).eq("id", lead.id);
      if (statusError) throw statusError;
      return true;
    },
    onSuccess: (done) => { if (done) { toast.success("VIP ჩაირთო"); refresh(); } },
    onError,
  });

  const startPromo = async () => {
    if (await confirm(`ჩაირთოს აქცია ${PROMO_HOURS} საათით (VIP −${pricing.vip_discount_percent}%, Super VIP −${pricing.super_vip_discount_percent}%)? ფასდაკლება მაშინვე გამოჩნდება საიტზე.`)) {
      setPromo.mutate(new Date(Date.now() + PROMO_HOURS * 3600e3).toISOString());
    }
  };

  const tools = (item: Item) => {
    const lead = item.row;
    return (
      <div className="flex flex-wrap items-center gap-2 border-t pt-2 text-sm">
        {lead.service_id && (
          <Link to={`/service/${lead.service_id}`} target="_blank" className="max-w-full truncate text-primary hover:underline">
            განცხადების ნახვა №{lead.service_id}
          </Link>
        )}
        {lead.email && <a href={`mailto:${lead.email}`} className="text-muted-foreground hover:underline">{lead.email}</a>}
        {lead.status !== "activated" && (
          <form className="ml-auto flex flex-wrap items-center gap-2" onSubmit={(e) => {
            e.preventDefault();
            const id = listingId(String(new FormData(e.currentTarget).get("listing") ?? ""));
            if (!id) { toast.error("ჩაწერეთ განცხადების ნომერი ან ბმული"); return; }
            activate.mutate({ id: lead.id, plan: lead.plan, service_id: id });
          }}>
            <input name="listing" aria-label="განცხადების ნომერი ან ბმული" placeholder="განცხადების № ან ბმული"
              defaultValue={lead.service_id ?? ""} className="h-9 w-56 max-w-full rounded-md border border-input bg-background px-2" />
            <Button type="submit" size="sm" disabled={activate.isPending}>VIP ჩართვა</Button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="mb-6 space-y-4">
    <Card>
      {dialog}
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-lg">VIP აქცია</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {active ? `აქცია მოქმედებს, დარჩა ${clock(pricing.promo_ends_at!, now)}` : "აქცია ამჟამად გამორთულია"}
          </p>
        </div>
        {active ? (
          <Button variant="outline" disabled={setPromo.isPending}
            onClick={async () => { if (await confirm("დასრულდეს აქცია ახლავე?")) setPromo.mutate(null); }}>აქციის დასრულება</Button>
        ) : (
          <Button disabled={setPromo.isPending} onClick={startPromo}>{PROMO_HOURS}-საათიანი აქციის დაწყება</Button>
        )}
      </CardHeader>
    </Card>
    <SectionList source="vip" title="მოთხოვნები /vip გვერდიდან" extra={tools} />
    </div>
  );
};
