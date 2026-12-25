
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

const AdminStats = () => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_admin_stats');
      if (error) throw error;
      return data[0];
    },
  });

  if (isLoading) return <Skeleton className="h-24 w-full" />;

  const groups = [
    { title: "პლატფორმა", cells: [
      { label: "მომხმარებელი", value: stats?.total_customers, to: "/dashboard/admin/users" },
      { label: "ხელოსანი", value: stats?.total_mechanics, to: "/dashboard/admin/users" },
      { label: "სერვისი", value: stats?.total_services, to: "/dashboard/admin/services" },
    ] },
    { title: "ჯავშნები", cells: [
      { label: "სულ", value: stats?.total_bookings, to: "/dashboard/bookings" },
      { label: "მოლოდინში", value: stats?.pending_bookings, to: "/dashboard/bookings" },
      { label: "დასრულებული", value: stats?.completed_bookings, to: "/dashboard/bookings" },
    ] },
  ];

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      {groups.map((group) => (
        <section key={group.title} className="rounded-xl border bg-card p-3">
          <h2 className="mb-1 px-2 text-xs font-medium text-muted-foreground md:text-xs">{group.title}</h2>
          <div className="grid grid-cols-3 divide-x">
            {group.cells.map((cell) => (
              <Link key={cell.label} to={cell.to} className="min-w-0 px-2 py-1 hover:bg-muted/60">
                <div className="text-xl font-bold tabular-nums md:text-2xl">{Number(cell.value ?? 0).toLocaleString("ka-GE")}</div>
                <div className="text-[11px] leading-tight text-muted-foreground [overflow-wrap:anywhere] sm:text-xs">{cell.label}</div>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {Number(stats?.total_revenue) > 0 && (
        <p className="rounded-xl border bg-card p-3 text-sm xl:col-span-2">
          ჯამური შემოსავალი <span className="ml-2 text-lg font-bold text-green-600">₾{Number(stats?.total_revenue).toLocaleString("ka-GE")}</span>
        </p>
      )}
    </div>
  );
};

export default AdminStats;
