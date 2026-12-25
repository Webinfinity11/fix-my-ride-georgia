import { ReactNode, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { format } from "date-fns";
import { Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSeen } from "@/hooks/useSeen";
import { toCsv } from "@/lib/csv";
import { useConfirm } from "../useConfirm";
import { useShowMore } from "../useShowMore";
import { Entry } from "./Entry";
import { Item, newestFirst, Source, SOURCES, Stage } from "./inbox";
import { loadInbox } from "./load";
import { useInboxActions, useNotes } from "./useInbox";

const STAGES: Stage[] = ["new", "active", "closed"];
const TABS: { id: Stage | "all"; label: string }[] = [
  { id: "new", label: "ახალი" }, { id: "active", label: "მუშავდება" }, { id: "closed", label: "დახურული" }, { id: "all", label: "ყველა" },
];

const download = (source: Source, items: Item[]) => {
  const rows = items.map((item) => [
    format(new Date(item.createdAt), "dd/MM/yyyy HH:mm"), item.name, item.phone, item.title, item.details,
    SOURCES[source].statuses.find((s) => s.id === item.status)?.label ?? item.status,
  ]);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCsv([["თარიღი", "სახელი", "ტელეფონი", "თემა", "დეტალები", "სტატუსი"], ...rows])], { type: "text/csv;charset=utf-8;" }));
  link.download = `${source}_${format(new Date(), "yyyy-MM-dd_HH-mm")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

/** One section's requests: the same cards as the inbox, plus that section's own tools. */
export const SectionList = ({ source, title, description, deletable, extra }: {
  source: Source; title: string; description?: string; deletable?: boolean; extra?: (item: Item) => ReactNode;
}) => {
  const [stage, setStage] = useState<Stage | "all">("new");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const results = useQueries({
    queries: STAGES.map((id) => ({ queryKey: ["inbox", source, id], queryFn: () => loadInbox(source, id), refetchInterval: 60_000 })),
  });
  const notes = useNotes();
  const { setStatus, remove, busy } = useInboxActions();
  const { isUnseen, markSeen } = useSeen();
  const { confirm, dialog } = useConfirm();

  const all = newestFirst(results.flatMap((r) => r.data ?? []));
  // Request and lead pages hold several kinds; their title says which.
  const kinds = SOURCES[source].types ? [...new Set(all.map((item) => item.title))] : [];
  const query = search.trim().toLowerCase();
  const digits = query.replace(/\D/g, "");
  const matching = all
    .filter((item) => !kind || item.title === kind)
    .filter((item) => !query || `${item.name} ${item.title} ${item.details}`.toLowerCase().includes(query)
      || (digits.length >= 3 && item.phone.replace(/\D/g, "").includes(digits)));
  const inStage = (id: Stage | "all") => id === "all" ? matching
    : matching.filter((item) => SOURCES[source].statuses.find((s) => s.id === item.status)?.stage === id);
  const items = inStage(stage);
  const shown = useShowMore(items, `${stage}|${kind}|${query}`);

  const onDelete = async (item: Item) => {
    if (await confirm(`წაიშალოს ჩანაწერი (${item.name || item.phone})? აღდგენა შეუძლებელია.`)) remove(item);
  };

  return (
    <div className="space-y-3">
      {dialog}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold md:text-2xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        <Button variant="outline" size="sm" disabled={!items.length} onClick={() => download(source, items)}>
          <Download className="mr-1.5 h-4 w-4" />CSV
        </Button>
      </div>

      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" onClick={() => setStage(tab.id)} aria-pressed={stage === tab.id}
            className={`flex-1 rounded-md px-1 py-1.5 text-xs sm:text-sm ${stage === tab.id ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>
            {tab.label} <span className="tabular-nums opacity-70">{inStage(tab.id).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ძებნა სახელით, ნომრით ან ტექსტით" aria-label="ძებნა" />
        </div>
        {kinds.length > 1 && (
          <select aria-label="ტიპი" value={kind} onChange={(e) => setKind(e.target.value)} className="h-10 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">ყველა ტიპი</option>
            {kinds.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        )}
      </div>

      {results.some((r) => r.isError) && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          ჩანაწერები ვერ ჩაიტვირთა. განაახლეთ გვერდი.
        </p>
      )}
      {results.some((r) => r.isLoading) ? <Skeleton className="h-48 w-full" /> : !items.length ? (
        <p className="py-10 text-center text-sm text-muted-foreground">ჩანაწერები არ არის.</p>
      ) : (
        <div className="space-y-2">
          {shown.visible?.map((item) => (
            <Entry key={item.key} item={item} section busy={busy} onStatus={setStatus} onSeen={markSeen}
              unseen={SOURCES[source].statuses.find((s) => s.id === item.status)?.stage === "new" && isUnseen(item)}
              note={notes.data ? notes.data.get(item.key) ?? "" : null}
              extra={extra?.(item)} onDelete={deletable ? onDelete : undefined} />
          ))}
          {shown.more}
        </div>
      )}
    </div>
  );
};
