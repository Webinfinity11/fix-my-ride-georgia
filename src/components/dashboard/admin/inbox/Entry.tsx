import { ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, MessageCircle, Phone, StickyNote, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { growthDb } from "@/lib/growthDb";
import { isMobile, nationalDigits } from "@/lib/vipPhone";
import { age, Item, SOURCES, Stage } from "./inbox";

const TONES: Record<Stage, string> = {
  new: "bg-blue-100 text-blue-800", active: "bg-amber-100 text-amber-800", closed: "bg-muted text-muted-foreground",
};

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

/** How long a card has to stay on screen to count as looked at. */
const SEEN_AFTER = 1500;

export const Entry = ({ item, note, onStatus, busy, unseen, onSeen, section, extra, onDelete }: {
  item: Item; note: string | null; busy: boolean; onStatus: (item: Item, status: string) => void;
  unseen: boolean; onSeen: (key: string) => void;
  /** On a section's own page the kind is already known, so the status leads. */
  section?: boolean; extra?: ReactNode; onDelete?: (item: Item) => void;
}) => {
  const [full, setFull] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // The mark stays for this visit, so it is still there when the eye gets to it.
  const [wasUnseen] = useState(unseen);
  useEffect(() => {
    if (!unseen || !card.current) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry.isIntersecting) {
        timer = window.setTimeout(() => { if (!document.hidden) onSeen(item.key); }, SEEN_AFTER);
      }
    }, { threshold: 0.6 });
    observer.observe(card.current);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [unseen, item.key, onSeen]);

  const config = SOURCES[item.source];
  const digits = nationalDigits(item.phone);
  const status = config.statuses.find((s) => s.id === item.status);
  const stage = status?.stage;
  const long = item.details.length > 220 || item.details.split("\n").length > 4;

  return (
    <Card ref={card} onClickCapture={() => unseen && onSeen(item.key)}
      className={wasUnseen ? "border-l-4 border-l-destructive bg-destructive/5" : ""}>
      <CardContent className="space-y-2 p-3 md:p-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {!section && <Badge variant={item.source === "vip" ? "default" : "secondary"}>{config.label}</Badge>}
          <span className={`rounded-full px-2 py-0.5 font-medium ${TONES[stage ?? "closed"]}`}>{status?.label ?? item.status}</span>
          {wasUnseen && <span className="font-semibold text-destructive">უნახავი</span>}
          <span>{new Date(item.createdAt).toLocaleString("ka-GE", { dateStyle: "short", timeStyle: "short" })} · {age(item.createdAt)} წინ</span>
          {!section && (
            <Link to={config.page} className="ml-auto inline-flex items-center gap-1 hover:text-foreground">
              განყოფილება<ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
        <div className="space-y-1 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-baseline gap-x-3">
            {item.name && <span className="text-base font-semibold">{item.name}</span>}
            {item.phone && <a href={`tel:${isMobile(digits) ? `+995${digits}` : item.phone}`} className="text-base font-semibold text-primary hover:underline">{item.phone}</a>}
          </div>
          {item.title && <div className="text-sm font-medium text-muted-foreground">{item.title}</div>}
          {item.details && <p className={`whitespace-pre-line text-sm ${long && !full ? "line-clamp-4" : ""}`}>{item.details}</p>}
          {long && (
            <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setFull(!full)}>
              {full ? "აკეცვა" : "სრულად ნახვა"}
            </button>
          )}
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
            {config.statuses.map((s) => <option key={s.id} value={s.id}
              disabled={s.id === "activated" && item.status !== "activated"}>{s.label}</option>)}
          </select>
          {onDelete && (
            <Button size="icon" variant="ghost" disabled={busy} aria-label="წაშლა" title="წაშლა" onClick={() => onDelete(item)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
        {extra}
      </CardContent>
    </Card>
  );
};
