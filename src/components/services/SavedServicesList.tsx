import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import ServiceCard from "./ServiceCard";
import ServiceCardSkeleton from "./ServiceCardSkeleton";
import { useSavedServices } from "@/hooks/useSavedServices";
import { SERVICE_FIELDS, serviceCards, type ServiceType } from "@/hooks/useServices";
import { supabase } from "@/integrations/supabase/client";

async function loadSavedCards(ids: number[], signal: AbortSignal) {
  const byId = new Map<number, ServiceType>();
  for (let start = 0; start < ids.length; start += 80) {
    const { data, error } = await supabase.from("mechanic_services").select(SERVICE_FIELDS)
      .eq("is_active", true).in("id", ids.slice(start, start + 80)).abortSignal(signal);
    if (error) throw error;
    for (const card of serviceCards(data)) byId.set(card.id, card);
  }
  return ids.flatMap(id => byId.get(id) ?? []);
}

export function SavedServicesList() {
  const saved = useSavedServices();
  const ids = [...saved.items.keys()];
  const cards = useQuery({
    queryKey: ["saved-cards", saved.owner ?? "guest", ids],
    queryFn: ({ signal }) => loadSavedCards(ids, signal),
    enabled: ids.length > 0,
    retry: false,
    networkMode: "always",
  });
  const services = cards.data ?? [];
  const visible = new Set(services.map(item => item.id));
  const missing = ids.filter(id => !visible.has(id));
  const grid = "grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
  const failed = saved.failed || cards.isError;
  return (
    <section>
      <h1 className="flex items-center gap-2 mb-6 text-2xl font-bold">
        <Bookmark className="h-6 w-6 text-primary" /> შენახული სერვისები
      </h1>
      {saved.profileUnavailable ? null : failed ? (
        <div role="alert" className="py-10 text-center">
          <p className="mb-3">შენახული სერვისები ვერ ჩაიტვირთა</p>
          <Button onClick={() => void (saved.failed ? saved.refetch() : cards.refetch())}>ხელახლა ცდა</Button>
        </div>
      ) : saved.loading || (ids.length > 0 && cards.isPending) ? (
        <div className={grid} aria-busy="true">
          {[1, 2, 3, 4].map(id => <ServiceCardSkeleton key={id} />)}
        </div>
      ) : services.length ? (
        <>
          <p className="text-muted-foreground mb-4">აქტიური სერვისები ({services.length})</p>
          <div className={grid}>
            {services.map(service => {
              const item = saved.items.get(service.id);
              return (
                <div key={service.id} className="min-w-0 flex flex-col gap-2">
                  <ServiceCard service={service} />
                  {(service.price_from != null || service.price_to != null) && (
                    <p className="text-sm font-medium">
                      {service.price_from != null && service.price_from + " ₾-დან "}
                      {service.price_to != null && service.price_to + " ₾-მდე"}
                    </p>
                  )}
                  {item?.notes && <p className="break-words text-sm">{item.notes}</p>}
                  {item?.created_at && <p className="text-xs text-muted-foreground">
                    შენახულია {new Date(item.created_at).toLocaleDateString("ka-GE")}
                  </p>}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="text-center py-16">
          <Bookmark className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-3">
            {ids.length ? "შენახული სერვისები ამჟამად მიუწვდომელია" : "ჯერ არაფერი გაქვს შენახული"}
          </h2>
          {!saved.owner && <p className="text-muted-foreground mb-6">სტუმრის სია ინახება ამ ბრაუზერში.</p>}
          <Button asChild><Link to="/services">სერვისების დათვალიერება</Link></Button>
        </div>
      )}
      {cards.isSuccess && missing.map(id => (
        <div key={id} className="flex items-center justify-between gap-2 mt-3 border-t text-sm">
          <span>სერვისი №{id} მიუწვდომელია</span>
          <Button variant="link" onClick={() => void saved.toggleSave(id)}>სიიდან წაშლა</Button>
        </div>
      ))}
    </section>
  );
}
