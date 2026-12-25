import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useInboxCounts } from "@/hooks/useInboxCounts";
import { useSeen, useUnseenCounts } from "@/hooks/useSeen";
import { Entry } from "./inbox/Entry";
import { newestFirst, SOURCE_IDS, SOURCES, Stage } from "./inbox/inbox";
import { loadInbox } from "./inbox/load";
import { useInboxActions, useNotes } from "./inbox/useInbox";
import { useShowMore } from "./useShowMore";

const STAGES: { id: Stage; label: string }[] = [
  { id: "new", label: "ახალი" }, { id: "active", label: "მუშავდება" }, { id: "closed", label: "დახურული" },
];
const AdminInbox = () => {
  const counts = useInboxCounts(true);
  const [params, setParams] = useSearchParams();
  const source = SOURCE_IDS.find((id) => id === params.get("type")) ?? null;
  const [stage, setStage] = useState<Stage>("new");
  const [search, setSearch] = useState("");
  const unseen = useUnseenCounts(true);
  const { isUnseen, markSeen, markSources } = useSeen();
  const mark = useRef(markSeen);
  mark.current = markSeen;
  const [onSeen] = useState(() => (key: string) => mark.current(key));
  // Bumped by "mark all", which also removes the marks already on screen.
  const [cleared, setCleared] = useState(0);

  const results = useQueries({
    queries: SOURCE_IDS.map((id) => ({ queryKey: ["inbox", id, stage], queryFn: () => loadInbox(id, stage), refetchInterval: 60_000 })),
  });
  const notes = useNotes();
  const { setStatus, busy } = useInboxActions();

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
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>{counts.total} ელოდება პასუხს · {unseen.total ? `${unseen.total} უნახავი` : "ყველა ნანახია"}</p>
          {unseen.total > 0 && (
            <Button size="sm" variant="outline" onClick={() => { markSources(source ? [source] : SOURCE_IDS); setCleared((n) => n + 1); }}>
              {source ? `${SOURCES[source].label}: ყველა ნანახად` : "ყველა ნანახად მონიშვნა"}
            </Button>
          )}
        </div>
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
            {unseen[id] > 0 && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-destructive align-middle" title={`${unseen[id]} უნახავი`} />}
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
            <Entry key={`${item.key}:${cleared}`} item={item} busy={busy} onStatus={setStatus}
              unseen={stage === "new" && isUnseen(item)} onSeen={onSeen}
              note={notes.data ? notes.data.get(item.key) ?? "" : null} />
          ))}
          {shown.more}
        </div>
      )}
    </div>
  );
};

export default AdminInbox;
