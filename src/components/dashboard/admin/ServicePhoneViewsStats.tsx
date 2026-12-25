import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE = 1000;
const AT_ONCE = 6;

const ServicePhoneViewsStats = () => {
  const { data: stats, isLoading, isError } = useQuery({
    queryKey: ['service-phone-views-stats'],
    // Reading every view takes a few dozen requests, so keep the answer a while.
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { count, error } = await supabase.from('service_phone_views').select('*', { count: 'exact', head: true });
      if (error) throw error;
      const totalViews = count ?? 0;

      // The database returns at most 1000 rows at a time. Oldest first, so that
      // views arriving meanwhile do not shift the portions.
      const counts = new Map<number, number>();
      for (let from = 0; from < totalViews; from += PAGE * AT_ONCE) {
        const portions = await Promise.all(
          Array.from({ length: Math.min(AT_ONCE, Math.ceil((totalViews - from) / PAGE)) }, (_, i) =>
            supabase.from('service_phone_views').select('service_id')
              .order('created_at').order('id').range(from + i * PAGE, from + i * PAGE + PAGE - 1)),
        );
        for (const portion of portions) {
          if (portion.error) throw portion.error;
          for (const { service_id } of portion.data) counts.set(service_id, (counts.get(service_id) ?? 0) + 1);
        }
      }

      const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10);
      const { data: services, error: servicesError } = await supabase
        .from('mechanic_services').select('id, name, slug').in('id', top.map(([id]) => id));
      if (servicesError) throw servicesError;
      const byId = new Map(services.map((service) => [service.id, service]));
      return { totalViews, topServices: top.map(([id, n]) => ({ id, service: byId.get(id), count: n })) };
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;

  const top = stats?.topServices ?? [];
  const max = top[0]?.count ?? 1;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2 text-base md:text-base">
          <Phone className="h-5 w-5 text-primary" />ნომერს ყველაზე ხშირად ნახულობენ
        </CardTitle>
        <span className="text-sm text-muted-foreground">სულ {stats?.totalViews ?? 0} ნახვა</span>
      </CardHeader>
      <CardContent>
        {!top.length ? <p className="py-6 text-center text-sm text-muted-foreground">{isError ? "ნახვები ვერ ჩაიტვირთა" : "ჯერ არ არის ნახვები"}</p> : (
          <ol className="divide-y">
            {top.map((item, index) => {
              const body = (
                <>
                  <span className="w-5 shrink-0 text-sm text-muted-foreground tabular-nums">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{item.service?.name || "წაშლილი სერვისი"}</span>
                    <span className="mt-1 block h-1 rounded-full bg-primary/60" style={{ width: `${(item.count / max) * 100}%` }} />
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{item.count}</span>
                </>
              );
              return (
                <li key={item.id}>
                  {item.service?.slug ? (
                    <a href={`/service/${item.service.slug}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-md py-2 hover:bg-muted/60">{body}</a>
                  ) : <div className="flex items-center gap-3 py-2">{body}</div>}
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
};

export default ServicePhoneViewsStats;
