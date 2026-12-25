import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cityPattern } from "@/lib/cityNames";
import { isMobile, nationalDigits } from "@/lib/vipPhone";
import { SectionList } from "./inbox/SectionList";
import { useInboxActions } from "./inbox/useInbox";
import { useConfirm } from "./useConfirm";

const MAX = 10;
type Request = { id: number; phone: string; city: string; car: string | null; problem: string; status: "new" | "sent" | "closed"; created_at: string; driver_request_sends: { mechanic_id: string }[] };
type Provider = { id: string; name: string; phone: string; categories: string[] };

async function findProviders(city: string): Promise<Provider[]> {
  const { data, error } = await supabase.from("mechanic_services")
    .select("mechanic_id, service_categories(name), profiles!fk_mechanic_services_profiles(first_name, last_name, phone)")
    .eq("is_active", true).filter("city", "imatch", cityPattern(city)).limit(1000);
  if (error) throw error;
  const found = new Map<string, Provider>();
  for (const row of data) {
    const profile = [row.profiles].flat()[0];
    const phone = nationalDigits(profile?.phone ?? "");
    if (!row.mechanic_id || !profile || !isMobile(phone)) continue;
    const provider = found.get(row.mechanic_id) ?? { id: row.mechanic_id, name: `${profile.first_name} ${profile.last_name}`.trim(), phone, categories: [] };
    const category = [row.service_categories].flat()[0]?.name;
    if (category && !provider.categories.includes(category)) provider.categories.push(category);
    found.set(row.mechanic_id, provider);
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, "ka"));
}

const Forward = ({ request, onDone }: { request: Request; onDone: () => void }) => {
  const { confirm, dialog } = useConfirm();
  const [category, setCategory] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const providers = useQuery({ queryKey: ["request-providers", request.city], queryFn: () => findProviders(request.city) });
  const already = new Set(request.driver_request_sends.map((send) => send.mechanic_id));
  const categories = [...new Set((providers.data ?? []).flatMap((p) => p.categories))].sort((a, b) => a.localeCompare(b, "ka"));
  const visible = (providers.data ?? []).filter((p) => !already.has(p.id) && (!category || p.categories.includes(category)));

  const send = useMutation({
    mutationFn: async () => {
      if (!await confirm(`გაეგზავნოს SMS ${chosen.length} ხელოსანს? SMS ფასიანია.`)) return null;
      const { data, error } = await supabase.functions.invoke("lead-sms", { body: { mode: "forward", requestId: request.id, mechanicIds: chosen } });
      if (error) throw error;
      return data as { sent: number; failed: number; unknown: number; skipped: number };
    },
    onSuccess: (result) => {
      if (!result) return;
      toast.success(`გაიგზავნა ${result.sent}, ვერ გაიგზავნა ${result.failed + result.unknown}, გამოტოვდა ${result.skipped}`);
      setChosen([]);
      onDone();
    },
    onError: (error: Error) => toast.error(`ვერ გაიგზავნა: ${error.message}`),
  });

  return (
    <div className="mt-3 rounded-lg border p-3">
      {dialog}
      <select aria-label="სფერო" value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 sm:w-72">
        <option value="">ყველა სფერო</option>
        {categories.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
      <ul className="mt-2 max-h-64 overflow-y-auto">
        {visible.map((provider) => (
          <li key={provider.id}>
            <label className="flex cursor-pointer items-center gap-2 py-1.5">
              <input type="checkbox" checked={chosen.includes(provider.id)} disabled={!chosen.includes(provider.id) && chosen.length >= MAX}
                onChange={(e) => setChosen(e.target.checked ? [...chosen, provider.id] : chosen.filter((id) => id !== provider.id))} />
              <span className="font-medium">{provider.name}</span>
              <span className="text-muted-foreground">{provider.phone} · {provider.categories.join(", ")}</span>
            </label>
          </li>
        ))}
      </ul>
      {providers.isSuccess && !visible.length && <p className="py-2 text-muted-foreground">ამ ქალაქში ხელოსანი ვერ მოიძებნა</p>}
      <Button className="mt-2" disabled={!chosen.length || send.isPending} onClick={() => send.mutate()}>SMS-ის გაგზავნა ({chosen.length}/{MAX})</Button>
    </div>
  );
};

const SendToMechanics = ({ request }: { request: Request }) => {
  const [open, setOpen] = useState(false);
  const { refresh } = useInboxActions();
  const sent = request.driver_request_sends.length;
  if (request.status === "closed") return sent ? <p className="text-xs text-muted-foreground">გაეგზავნა {sent} ხელოსანს</p> : null;
  return (
    <div className="border-t pt-2 text-sm">
      <Button size="sm" variant="outline" onClick={() => setOpen(!open)} aria-expanded={open}>ხელოსნებთან გაგზავნა</Button>
      {sent > 0 && <span className="ml-2 text-xs text-muted-foreground">უკვე გაეგზავნა {sent}-ს</span>}
      {open && <Forward request={request} onDone={refresh} />}
    </div>
  );
};

const DriverRequests = () => (
  <SectionList source="driver" title="მძღოლების განაცხადები" extra={(item) => <SendToMechanics request={item.row as Request} />} />
);

export default DriverRequests;
