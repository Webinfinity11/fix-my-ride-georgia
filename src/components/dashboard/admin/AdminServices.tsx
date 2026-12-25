import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Eye, EyeOff, ExternalLink, ImageOff, Pencil, Search, Trash2, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import ServiceForm from "@/components/forms/ServiceForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  allMatchingIds, EMPTY_FILTERS, PAGE_SIZE, ServiceAction, ServiceFilters, useAdminServices, useServiceAction,
} from "@/hooks/useAdminServices";
import { supabase } from "@/integrations/supabase/client";
import { useConfirm } from "./useConfirm";

const selectClass = "h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm";
const DONE: Record<ServiceAction, string> = { hide: "დაიმალა", show: "გამოჩნდა", delete: "წაიშალა" };

const AdminServices = () => {
  const [filters, setFilters] = useState<ServiceFilters>(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [mechanicName, setMechanicName] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [selectingAll, setSelectingAll] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const { confirm, dialog } = useConfirm();
  const client = useQueryClient();

  const { data, isLoading, isError, error, isPlaceholderData, refetch } = useAdminServices(filters, page);
  const act = useServiceAction();

  const { data: categories = [] } = useQuery({
    queryKey: ["service-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_categories").select("id, name, description").order("name");
      if (error) throw error;
      return data;
    },
  });
  const { data: cities = [] } = useQuery({
    queryKey: ["admin-city-names"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cities").select("name").order("name");
      if (error) throw error;
      return data.map((city) => city.name);
    },
  });

  // A selection made under other filters would act on rows no longer in view.
  const change = (patch: Partial<ServiceFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
    setSelected(new Set());
  };
  useEffect(() => {
    if (search === filters.search) return;
    const timer = setTimeout(() => change({ search }), 400);
    return () => clearTimeout(timer);
  }, [search, filters.search]);

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Deleting can leave the current page past the end.
  useEffect(() => {
    if (data && !isPlaceholderData && page >= pages) setPage(pages - 1);
  }, [data, isPlaceholderData, page, pages]);

  const toggle = (id: number) => setSelected((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const pageSelected = rows.length > 0 && rows.every((row) => selected.has(row.id));
  const togglePage = () => setSelected((current) => {
    const next = new Set(current);
    rows.forEach((row) => (pageSelected ? next.delete(row.id) : next.add(row.id)));
    return next;
  });
  const selectEverything = async () => {
    setSelectingAll(true);
    try {
      setSelected(new Set(await allMatchingIds(filters)));
    } catch (e) {
      toast.error(`ვერ მოინიშნა: ${(e as Error).message}`);
    } finally {
      setSelectingAll(false);
    }
  };

  const run = async (action: ServiceAction, ids: number[], name?: string) => {
    const what = name ? `„${name}“` : `${ids.length} სერვისი`;
    if (action === "delete" && !await confirm(`სამუდამოდ წაიშალოს ${what}? მასთან დაკავშირებული მონაცემებიც იკარგება და აღდგენა შეუძლებელია. თუ მხოლოდ საიტიდან მოხსნა გსურთ, გამოიყენეთ „დამალვა“.`)) return;
    if (action !== "delete" && ids.length > 1 && !await confirm(action === "hide" ? `დაიმალოს ${what} საიტიდან?` : `გამოჩნდეს ${what} საიტზე?`)) return;
    act.mutate({ action, ids }, {
      onSuccess: (done) => {
        if (done === ids.length) toast.success(`${done} სერვისი ${DONE[action]}`);
        else toast.error(`${ids.length}-დან მხოლოდ ${done} ${DONE[action]}. დანარჩენზე ბაზამ უფლება არ მოგცათ ან აღარ არსებობს.`);
        setSelected(new Set());
      },
      onError: (e) => toast.error(`ვერ შესრულდა: ${e.message}`),
    });
  };

  const dirty = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS) || search !== "";
  const reset = () => { setSearch(""); setMechanicName(""); change(EMPTY_FILTERS); };

  return (
    <div className="space-y-4">
      {dialog}
      <h1 className="flex items-center gap-2 text-xl font-bold md:text-2xl">
        <Wrench className="h-6 w-6 text-primary" />
        სერვისები
        {data && <span className="font-normal text-muted-foreground">({total})</span>}
      </h1>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)}
          aria-label="ძებნა" placeholder="სახელი, მისამართი, მექანიკოსი, ტელეფონი ან №" />
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <select aria-label="კატეგორია" className={selectClass} value={filters.category} onChange={(e) => change({ category: e.target.value })}>
          <option value="all">ყველა კატეგორია</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <select aria-label="ქალაქი" className={selectClass} value={filters.city} onChange={(e) => change({ city: e.target.value })}>
          <option value="all">ყველა ქალაქი</option>
          {cities.map((city) => <option key={city} value={city}>{city}</option>)}
        </select>
        <select aria-label="სტატუსი" className={selectClass} value={filters.status} onChange={(e) => change({ status: e.target.value as ServiceFilters["status"] })}>
          <option value="all">ყველა სტატუსი</option>
          <option value="active">აქტიური</option>
          <option value="hidden">დამალული</option>
        </select>
        <select aria-label="რა აკლია" className={selectClass} value={filters.missing} onChange={(e) => change({ missing: e.target.value as ServiceFilters["missing"] })}>
          <option value="none">რა აკლია: ნებისმიერი</option>
          <option value="photo">ფოტოს გარეშე</option>
          <option value="address">მისამართის გარეშე</option>
          <option value="location">რუკის წერტილის გარეშე</option>
          <option value="price">ფასის გარეშე</option>
          <option value="seo">ხელით შევსებული SEO-ს გარეშე</option>
        </select>
        <select aria-label="დალაგება" className={selectClass} value={filters.sort} onChange={(e) => change({ sort: e.target.value as ServiceFilters["sort"] })}>
          <option value="new">ჯერ ახალი</option>
          <option value="old">ჯერ ძველი</option>
          <option value="name">სახელით</option>
        </select>
      </div>

      {(dirty || filters.mechanic) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {filters.mechanic && (
            <Button size="sm" variant="secondary" onClick={() => change({ mechanic: "" })}>
              {mechanicName}-ის სერვისები<X className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={reset}>ფილტრების გასუფთავება</Button>
        </div>
      )}

      {selected.size > 0 && (
        <div className="sticky top-[72px] z-20 flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-background p-2 shadow-sm max-md:top-[132px]">
          <span className="px-1 text-sm font-medium">მონიშნულია {selected.size}</span>
          {selected.size < total && (
            <Button size="sm" variant="link" disabled={selectingAll} onClick={selectEverything}>
              {selectingAll ? "ინიშნება..." : `ყველა ${total}-ის მონიშვნა`}
            </Button>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => run("hide", [...selected])}><EyeOff className="mr-1.5 h-4 w-4" />დამალვა</Button>
            <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => run("show", [...selected])}><Eye className="mr-1.5 h-4 w-4" />გამოჩენა</Button>
            <Button size="sm" variant="destructive" disabled={act.isPending} onClick={() => run("delete", [...selected])}><Trash2 className="mr-1.5 h-4 w-4" />წაშლა</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>მოხსნა</Button>
          </div>
        </div>
      )}

      {isError ? (
        <div role="alert" className="space-y-3 rounded-lg border p-8 text-center">
          <p className="text-destructive">სერვისები ვერ ჩაიტვირთა: {(error as Error).message}</p>
          <Button variant="outline" onClick={() => refetch()}>თავიდან ცდა</Button>
        </div>
      ) : isLoading ? (
        <p className="py-10 text-center text-muted-foreground">იტვირთება...</p>
      ) : !rows.length ? (
        <p className="py-10 text-center text-muted-foreground">ასეთი სერვისი ვერ მოიძებნა</p>
      ) : (
        <div className={`overflow-x-auto rounded-md border ${isPlaceholderData ? "opacity-60" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"><Checkbox aria-label="გვერდის მონიშვნა" checked={pageSelected} onCheckedChange={togglePage} /></TableHead>
                <TableHead>სერვისი</TableHead>
                <TableHead>მექანიკოსი</TableHead>
                <TableHead>სტატუსი</TableHead>
                <TableHead>მოქმედება</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const owner = [row.mechanic?.first_name, row.mechanic?.last_name].filter(Boolean).join(" ") || "უსახელო";
                const active = row.is_active === true;
                return (
                  <TableRow key={row.id} data-state={selected.has(row.id) ? "selected" : undefined}>
                    <TableCell><Checkbox aria-label={`მონიშვნა: ${row.name}`} checked={selected.has(row.id)} onCheckedChange={() => toggle(row.id)} /></TableCell>
                    <TableCell>
                      <div className="flex min-w-0 items-start gap-3">
                        {row.photos?.[0] ? (
                          <img src={row.photos[0]} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-md object-cover" />
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" title="ფოტო არ აქვს"><ImageOff className="h-4 w-4" /></span>
                        )}
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <p className="font-medium">{row.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {[`№${row.id}`, row.category?.name, [row.city, row.district].filter(Boolean).join(", "), format(new Date(row.created_at), "dd/MM/yyyy")].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <button type="button" className="text-left text-sm hover:underline" title="მხოლოდ ამ მექანიკოსის სერვისები"
                        onClick={() => { setMechanicName(owner); change({ mechanic: row.mechanic_id }); }}>{owner}</button>
                      {row.mechanic?.phone && <a href={`tel:${row.mechanic.phone}`} className="block text-xs text-primary hover:underline">{row.mechanic.phone}</a>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={active ? "default" : "secondary"}>{active ? "აქტიური" : "დამალული"}</Badge>
                        {row.is_vip_active && <Badge variant="outline">VIP</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {active && (
                          <Button asChild size="icon" variant="ghost">
                            <a href={`/service/${row.slug || row.id}`} target="_blank" rel="noreferrer" aria-label="საიტზე ნახვა" title="საიტზე ნახვა"><ExternalLink className="h-4 w-4" /></a>
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" aria-label="რედაქტირება" title="რედაქტირება" onClick={() => setEditing(row.id)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" disabled={act.isPending} aria-label={active ? "დამალვა" : "გამოჩენა"} title={active ? "დამალვა" : "გამოჩენა"}
                          onClick={() => run(active ? "hide" : "show", [row.id])}>
                          {active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button size="icon" variant="ghost" disabled={act.isPending} aria-label="წაშლა" title="წაშლა" onClick={() => run("delete", [row.id], row.name)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>წინა</Button>
          <span className="text-sm text-muted-foreground">{page + 1} / {pages}</span>
          <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>შემდეგი</Button>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>სერვისის რედაქტირება</DialogTitle></DialogHeader>
          {editing !== null && (
            <ServiceForm
              // Only the id is needed: the form reads the whole row itself.
              service={{ id: editing } as any}
              categories={categories}
              onSubmit={() => { setEditing(null); client.invalidateQueries({ queryKey: ["admin-services"] }); }}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminServices;
