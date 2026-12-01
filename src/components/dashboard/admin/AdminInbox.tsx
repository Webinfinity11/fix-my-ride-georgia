import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Inbox, MessageCircle, Phone, StickyNote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useInboxCounts } from "@/hooks/useInboxCounts";
import { growthDb } from "@/lib/growthDb";
import { isMobile, nationalDigits } from "@/lib/vipPhone";
import { age, Item, newestFirst, Source, SOURCE_IDS, SOURCES, Stage, statusesOf, toItem } from "./inbox/inbox";
import { useShowMore } from "./useShowMore";

const STAGES: { id: Stage; label: string }[] = [
  { id: "new", label: "ახალი" }, { id: "active", label: "მუშავდება" }, { id: "closed", label: "დახურული" },
];
const LIMIT = 500;
/** Every list and badge that shows one of these rows. */
const AFFECTED = [
  "inbox", "admin-requests", "admin-leads", "parts-orders", "evacuator-requests", "vip-leads", "driver-requests",
  "old-leads-count", "new-requests-count", "new-leads-count", "parts-orders-count", "evacuator-requests-count",
  "vip-leads-new-count", "driver-requests-count",
];

async function load(source: Source, stage: Stage): Promise<Item[]> {
  const config = SOURCES[source];
  const statuses = statusesOf(source, stage);
  if (!statuses.length) return [];
  let query = growthDb.from(config.table).select(source === "vip" ? "*, mechanic_services(name)" : "*").in("status", statuses);
  if (config.types) query = query.in("lead_type", config.types);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(LIMIT);
  if (error) throw error;
  return (data as unknown as Record<string, unknown>[]).map((row) => toItem(source, row));
}

const Note = ({ item, note }: { item: Item; note: string }) => {
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note);
  const save = useMutation({
    mutationFn: async (value: string) => {
      const table = growthDb.from("admin_notes");
      const { error } = value
        ? await table.upsert({ source: item.source, item_id: item.id, note: value, updated_at: new Date().toISOString() })
        : await table.delete().eq("source", item.source).eq("item_id", item.id);
      if (error) throw error;
    },
    onSuccess: () => { setEditing(false); client.invalidateQueries({ queryKey: ["admin-notes"] }); },
    onError: (error: Error) => toast.error(`შენიშვნა ვერ შეინახა: ${error.message}`),
  });

  if (!editing) {
    return (
      <button type="button" onClick={() => { setText(note); setEditing(true); }}
        className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs ${note ? "bg-amber-500/10 text-amber-800" : "text-muted-foreground hover:bg-muted"}`}>
        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-pre-line">{note || "შენიშვნის დამატება"}</span>
      </button>
    );
  }
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); save.mutate(text.trim()); }}>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} autoFocus aria-label="შენიშვნა" />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={save.isPending}>შენახვა</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>გაუქმება</Button>
      </div>
    </form>
  );
};

const Entry = ({ item, note, onStatus, busy }: {
  item: Item; note: string | null; busy: boolean; onStatus: (item: Item, status: string) => void;
}) => {
  const config = SOURCES[item.source];
  const digits = nationalDigits(item.phone);
  const stage = config.statuses.find((s) => s.id === item.status)?.stage;

  return (
    <Card>
      <CardContent className="space-y-2 p-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={item.source === "vip" ? "default" : "secondary"}>{config.label}</Badge>
          <span title={new Date(item.createdAt).toLocaleString("ka-GE")}>{age(item.createdAt)} წინ</span>
          <Link to={config.page} className="ml-auto inline-flex items-center gap-1 hover:text-foreground">
            განყოფილება<ExternalLink className="h-3 w-3" />
          </Link>
        </div>
        <div className="text-sm">
          <div className="font-medium">{item.title}</div>
          <div className="text-muted-foreground">{[item.name, item.phone].filter(Boolean).join(" · ")}</div>
          {item.details && <p className="mt-1 whitespace-pre-line break-words">{item.details}</p>}
        </div>
        {note !== null && <Note item={item} note={note} />}
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm">
            <a href={`tel:${isMobile(digits) ? `+995${digits}` : item.phone}`}><Phone className="mr-1.5 h-4 w-4" />დარეკვა</a>
          </Button>
          {isMobile(digits) && (
            <Button asChild size="sm" variant="outline" className="text-emerald-700">
              <a href={`https://wa.me/995${digits}`} target="_blank" rel="noreferrer"><MessageCircle className="mr-1.5 h-4 w-4" />WhatsApp</a>
            </Button>
          )}
          {stage === "new" && config.contacted && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onStatus(item, config.contacted!)}>დავუკავშირდი</Button>
          )}
          {stage !== "closed" && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onStatus(item, config.closed)}>დახურვა</Button>
          )}
          <select value={item.status} disabled={busy} onChange={(e) => onStatus(item, e.target.value)} aria-label="სტატუსი"
            className="ml-auto h-9 rounded-md border border-input bg-background px-2 text-sm">
            {config.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
      </CardContent>
    </Card>
  );
};

const AdminInbox = () => {
  const client = useQueryClient();
  const counts = useInboxCounts(true);
  const [params, setParams] = useSearchParams();
  const source = SOURCE_IDS.find((id) => id === params.get("type")) ?? null;
  const [stage, setStage] = useState<Stage>("new");
  const [search, setSearch] = useState("");

  const results = useQueries({
    queries: SOURCE_IDS.map((id) => ({ queryKey: ["inbox", id, stage], queryFn: () => load(id, stage), refetchInterval: 60_000 })),
  });
  const notes = useQuery({
    queryKey: ["admin-notes"],
    retry: false,
    queryFn: async () => {
      const { data, error } = await growthDb.from("admin_notes").select("source, item_id, note").limit(5000);
      if (error) throw error;
      return new Map((data as { source: string; item_id: string; note: string }[]).map((n) => [`${n.source}:${n.item_id}`, n.note]));
    },
  });

  const change = useMutation({
    mutationFn: async ({ item, status }: { item: Item; status: string }) => {
      // .select() so that a write blocked by access rules is reported, not silent.
      const { error } = await growthDb.from(SOURCES[item.source].table).update({ status }).eq("id", item.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => AFFECTED.forEach((key) => client.invalidateQueries({ queryKey: [key] })),
    onError: (error: Error) => toast.error(`სტატუსი ვერ შეიცვალა: ${error.message}`),
  });
  const setStatus = (item: Item, status: string) => {
    const previous = item.status;
    change.mutate({ item, status }, {
      onSuccess: () => toast.success("სტატუსი შეიცვალა", {
        action: { label: "დაბრუნება", onClick: () => change.mutate({ item: { ...item, status }, status: previous }) },
      }),
    });
  };

  const query = search.trim().toLowerCase();
  const items = newestFirst(results.flatMap((r) => r.data ?? []))
    .filter((item) => !source || item.source === source)
    .filter((item) => !query || `${item.name} ${item.phone} ${item.title} ${item.details}`.toLowerCase().includes(query));
  const shown = useShowMore(items, `${source}|${stage}|${query}`);
  const failed = SOURCE_IDS.filter((_, i) => results[i].isError);
  const loading = results.some((r) => r.isLoading);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`;

  return (
    <div className="space-y-3">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Inbox className="h-6 w-6 text-primary" />შემოსულები</h1>
        <p className="mt-1 text-sm text-muted-foreground">{counts.total} ახალი ელოდება პასუხს</p>
      </div>

      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {STAGES.map((s) => (
          <button key={s.id} type="button" onClick={() => setStage(s.id)} aria-pressed={stage === s.id}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm ${stage === s.id ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        <button type="button" onClick={() => setParams({}, { replace: true })} aria-pressed={!source} className={chip(!source)}>ყველა</button>
        {SOURCE_IDS.map((id) => (
          <button key={id} type="button" onClick={() => setParams({ type: id }, { replace: true })} aria-pressed={source === id} className={chip(source === id)}>
            {SOURCES[id].label}{counts[id] > 0 && ` · ${counts[id]}`}
          </button>
        ))}
      </div>
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ძებნა სახელით, ნომრით ან ტექსტით" aria-label="ძებნა" />

      {failed.length > 0 && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          ვერ ჩაიტვირთა: {failed.map((id) => SOURCES[id].label).join(", ")}
        </p>
      )}
      {notes.isError && <p className="text-xs text-muted-foreground">შენიშვნები ჩაირთვება ბაზის ცვლილების ატვირთვის შემდეგ.</p>}

      {loading ? <Skeleton className="h-48 w-full" /> : items.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">ჩანაწერები არ არის.</p>
      ) : (
        <div className="space-y-2">
          {shown.visible?.map((item) => (
            <Entry key={item.key} item={item} busy={change.isPending} onStatus={setStatus}
              note={notes.data ? notes.data.get(item.key) ?? "" : null} />
          ))}
          {shown.more}
        </div>
      )}
    </div>
  );
};

export default AdminInbox;
