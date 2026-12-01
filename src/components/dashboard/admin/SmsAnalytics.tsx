import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Download, MessageSquareText, RefreshCw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { growthDb } from "@/lib/growthDb";
import { isMobile, nationalDigits } from "@/lib/vipPhone";
import { addDays, downloadCsv, labelDM, tbilisiToday } from "./analytics/overview";
import {
  alerts, csvTime, deliveryLabel, deliveryRate, Kind, KINDS, lari, logCsv, percent,
  Recipient, SmsOverview, SmsRow, sumCounts,
} from "./sms/report";
import { useConfirm } from "./useConfirm";

type Preset = "today" | "7" | "30" | "90";
const PRESETS: { key: Preset; label: string; days: number }[] = [
  { key: "today", label: "დღეს", days: 1 }, { key: "7", label: "7 დღე", days: 7 },
  { key: "30", label: "30 დღე", days: 30 }, { key: "90", label: "90 დღე", days: 90 },
];
const PAGE = 50;
const TONES = {
  good: "border-emerald-600/30 bg-emerald-600/10 text-emerald-700",
  bad: "border-destructive/30 bg-destructive/10 text-destructive",
  warn: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  plain: "border-border bg-muted text-muted-foreground",
};
const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await growthDb.rpc(name, args);
  if (error) throw error;
  return data as T;
}

type Range = { from: string; to: string };

const Failure = ({ error }: { error: unknown }) => (
  <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
    მონაცემები ვერ ჩაიტვირთა: {(error as { message?: string })?.message ?? "უცნობი შეცდომა"}
  </p>
);
const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>
);

const Stat = ({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) => (
  <Card>
    <CardContent className="p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </CardContent>
  </Card>
);

const Overview = ({ range }: { range: Range }) => {
  const report = useQuery({
    queryKey: ["sms-overview", range.from, range.to],
    queryFn: () => rpc<SmsOverview>("get_sms_overview", { p_from: range.from, p_to: range.to }),
  });
  if (report.error) return <Failure error={report.error} />;
  if (!report.data) return <Skeleton className="h-72 w-full" />;

  const data = report.data;
  const all = sumCounts(data.by_kind);
  const warnings = alerts(data);
  const available = data.balance ? data.balance.balance + data.balance.overdraft : null;
  const perDay = data.spend_7d / 7;

  return (
    <div className="space-y-4">
      {warnings.map((a) => (
        <div key={a.text} role="alert" className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${a.level === "critical" ? TONES.bad : TONES.warn}`}>
          {a.level === "critical" ? <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          {a.text}
        </div>
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="გაგზავნილი SMS" value={all.sent} hint={all.failed + all.unclear ? `ვერ გაიგზავნა ${all.failed}, გაურკვეველი ${all.unclear}` : "შეცდომის გარეშე"} />
        <Stat label="მიწოდება" value={deliveryRate(all)} hint={`მიწოდებული ${all.delivered}, ვერ ${all.undelivered}, პასუხის გარეშე ${all.sent - all.delivered - all.undelivered}`} />
        <Stat label="ბმული გახსნეს" value={percent(all.clicked, all.linked)} hint={all.linked ? `${all.clicked} / ${all.linked} პირადბმულიანი SMS` : "პირადი ბმული ამ პერიოდში არ გაგზავნილა"} />
        <Stat label="ხარჯი" value={lari(all.parts * data.price)} hint={`${all.parts} SMS ნაწილი × ${data.price * 100} თეთრი`} />
        <Stat label="ბალანსი" value={available === null ? "—" : lari(available)}
          hint={data.balance ? `შემოწმდა ${csvTime(data.balance.checked_at)}` : "ჯერ არ შემოწმებულა"} />
        <Stat label="რამდენ ხანს ეყოფა" value={available === null || perDay <= 0 ? "—" : `${Math.max(0, Math.floor(available / perDay))} დღე`}
          hint={`ბოლო 7 დღის საშუალო: ${lari(perDay)} დღეში`} />
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">დღეების მიხედვით</CardTitle></CardHeader>
        <CardContent>
          {all.total === 0 ? <Empty>ამ პერიოდში SMS არ გაგზავნილა.</Empty> : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily.map((d) => ({ ...d, label: labelDM(d.day) }))} barGap={2}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} minTickGap={12} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} width={32} />
                  <Tooltip cursor={{ fill: "hsl(var(--muted))" }} />
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-muted-foreground">{v}</span>} />
                  <Bar dataKey="sent" name="გაგზავნილი" fill="#2a78d6" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="clicked" name="ბმული გახსნეს" fill="#eb6834" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="problems" name="პრობლემური" fill="#d03b3b" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">SMS-ის ტიპების მიხედვით</CardTitle></CardHeader>
        <CardContent>
          {data.by_kind.length === 0 ? <Empty>მონაცემი არ არის.</Empty> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ტიპი</TableHead><TableHead className="text-right">გაგზავნილი</TableHead>
                  <TableHead className="text-right">მიწოდება</TableHead><TableHead className="text-right">გახსნა</TableHead>
                  <TableHead className="text-right">ხარჯი</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.by_kind.map((k) => (
                  <TableRow key={k.kind}>
                    <TableCell>{KINDS[k.kind]}</TableCell>
                    <TableCell className="text-right tabular-nums">{k.sent}</TableCell>
                    <TableCell className="text-right tabular-nums">{deliveryRate(k)}</TableCell>
                    <TableCell className="text-right tabular-nums">{percent(k.clicked, k.linked)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">{lari(k.parts * data.price)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const Log = ({ range }: { range: Range }) => {
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  useEffect(() => setPage(0), [range.from, range.to, kind, status, search]);

  const args = { p_from: range.from, p_to: range.to, p_kind: kind || null, p_status: status || null, p_search: search || null };
  const log = useQuery({
    queryKey: ["sms-log", args, page],
    queryFn: () => rpc<{ total: number; rows: SmsRow[] }>("get_sms_log", { ...args, p_limit: PAGE, p_offset: page * PAGE }),
    placeholderData: keepPreviousData,
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: SmsRow[] = [];
      let total = 0;
      do {
        const part = await rpc<{ total: number; rows: SmsRow[] }>("get_sms_log", { ...args, p_limit: 5000, p_offset: rows.length });
        total = part.total;
        if (!part.rows.length) break;
        rows.push(...part.rows);
      } while (rows.length < total);
      downloadCsv(`sms-${range.from}_${range.to}.csv`, logCsv(rows));
    } catch (error) {
      toast.error(`ექსპორტი ვერ მოხერხდა: ${(error as Error).message}`);
    } finally {
      setExporting(false);
    }
  };

  const total = log.data?.total ?? 0;
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ნომერი ან სახელი" aria-label="ძებნა ნომრით ან სახელით" className="h-9 w-full sm:w-52" />
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={selectClass} aria-label="SMS-ის ტიპი">
            <option value="">ყველა ტიპი</option>
            {(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass} aria-label="სტატუსი">
            <option value="">ყველა სტატუსი</option>
            <option value="sent">გაგზავნილი</option>
            <option value="delivered">მიწოდებული</option>
            <option value="undelivered">ვერ მიწოდდა</option>
            <option value="failed">ვერ გაიგზავნა</option>
            <option value="unclear">გაურკვეველი</option>
            <option value="clicked">ბმული გახსნა</option>
          </select>
          <Button variant="outline" size="sm" className="ml-auto h-9" onClick={exportCsv} disabled={exporting || total === 0}>
            <Download className="mr-1.5 h-4 w-4" />CSV
          </Button>
        </div>

        {log.error ? <Failure error={log.error} /> : !log.data ? <Skeleton className="h-60 w-full" /> : total === 0 ? <Empty>SMS ვერ მოიძებნა.</Empty> : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>დრო</TableHead><TableHead>მიმღები</TableHead><TableHead>ტექსტი</TableHead><TableHead>სტატუსი</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.data.rows.map((row) => {
                  const label = deliveryLabel(row);
                  return (
                    <TableRow key={`${row.kind}-${row.phone}-${row.created_at}`}>
                      <TableCell className="whitespace-nowrap align-top text-xs">{csvTime(row.created_at)}</TableCell>
                      <TableCell className="align-top">
                        <div className="text-sm">{row.name ?? "—"}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">{row.phone}</div>
                      </TableCell>
                      <TableCell className="min-w-56 align-top">
                        <div className="whitespace-pre-line break-all text-xs">{row.content ?? "ტექსტი არ შენახულა"}</div>
                        <div className="mt-1 text-[11px] text-muted-foreground">{KINDS[row.kind]}{row.parts > 1 && ` · ${row.parts} ნაწილი`}</div>
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant="outline" className={`whitespace-nowrap ${TONES[label.tone]}`}>{label.text}</Badge>
                        {row.clicked_at && <div className="mt-1 text-[11px] text-muted-foreground">გახსნა {csvTime(row.clicked_at)}</div>}
                        {row.error && <div className="mt-1 text-[11px] text-destructive">{row.error}</div>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{page * PAGE + 1}–{Math.min((page + 1) * PAGE, total)} / {total}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>წინა</Button>
                <Button variant="outline" size="sm" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>შემდეგი</Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

type Show = "all" | "clicked" | "silent" | "vip" | "undelivered";
const SHOW: { key: Show; label: string; test: (r: Recipient) => boolean }[] = [
  { key: "all", label: "ყველა", test: () => true },
  { key: "clicked", label: "ხსნიან ბმულს", test: (r) => r.clicked > 0 },
  { key: "silent", label: "არასდროს გაუხსნიათ", test: (r) => r.linked >= 3 && r.clicked === 0 },
  { key: "vip", label: "VIP მოითხოვეს", test: (r) => r.vip_after },
  { key: "undelivered", label: "ვერ მიუვიდათ", test: (r) => r.undelivered > 0 },
];

const Effect = ({ range }: { range: Range }) => {
  const [show, setShow] = useState<Show>("all");
  const [limit, setLimit] = useState(PAGE);
  const people = useQuery({
    queryKey: ["sms-recipients", range.from, range.to],
    queryFn: () => rpc<Recipient[]>("get_sms_recipients", { p_from: range.from, p_to: range.to }),
  });
  if (people.error) return <Failure error={people.error} />;
  if (!people.data) return <Skeleton className="h-60 w-full" />;
  const rows = people.data.filter(SHOW.find((s) => s.key === show)!.test);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {SHOW.map((s) => (
            <Button key={s.key} size="sm" variant={show === s.key ? "default" : "outline"} onClick={() => { setShow(s.key); setLimit(PAGE); }}>
              {s.label} · {people.data.filter(s.test).length}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          „არასდროს გაუხსნიათ“: მინიმუმ 3 პირადბმულიანი SMS. „VIP მოითხოვეს“: მოთხოვნა SMS-იდან 7 დღეში; ეს დროში დამთხვევაა და არა დადასტურებული მიზეზი.
        </p>
        {rows.length === 0 ? <Empty>ასეთი მიმღები არ არის.</Empty> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>მიმღები</TableHead><TableHead className="text-right">SMS</TableHead>
                <TableHead className="text-right">მიუვიდა</TableHead><TableHead className="text-right">გახსნა</TableHead>
                <TableHead>ბოლო SMS</TableHead><TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, limit).map((r) => (
                <TableRow key={r.phone}>
                  <TableCell>
                    <div className="text-sm">{r.name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground tabular-nums">{r.phone}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.sms}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.delivered}</TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{r.linked ? `${r.clicked} / ${r.linked}` : "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{csvTime(r.last_sent)}</TableCell>
                  <TableCell className="space-x-1 whitespace-nowrap">
                    {r.vip_after && <Badge variant="outline" className={TONES.good}>VIP</Badge>}
                    {r.opted_out && <Badge variant="outline" className={TONES.plain}>გამორთულია</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {rows.length > limit && <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>მეტის ჩვენება</Button>}
      </CardContent>
    </Card>
  );
};

const OptOuts = () => {
  const client = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [phone, setPhone] = useState("");
  const list = useQuery({
    queryKey: ["sms-opt-outs"],
    queryFn: async () => {
      const { data, error } = await growthDb.from("sms_opt_outs").select("phone, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data as { phone: string; created_at: string }[];
    },
  });
  const change = useMutation({
    mutationFn: async ({ number, add }: { number: string; add: boolean }) => {
      const table = growthDb.from("sms_opt_outs");
      const { error } = add ? await table.insert({ phone: number }) : await table.delete().eq("phone", number);
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: (_, { add }) => {
      toast.success(add ? "ნომერი დაემატა, SMS აღარ მიუვა" : "ნომერი ამოიშალა სიიდან");
      setPhone("");
      client.invalidateQueries({ queryKey: ["sms-opt-outs"] });
      client.invalidateQueries({ queryKey: ["sms-recipients"] });
    },
    onError: (error: Error) => toast.error(`ვერ შეიცვალა: ${error.message}`),
  });
  const number = nationalDigits(phone);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        {dialog}
        <p className="text-sm text-muted-foreground">ამ ნომრებზე არც ერთი ავტომატური SMS არ იგზავნება.</p>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (isMobile(number)) change.mutate({ number, add: true }); }}>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="5XXXXXXXX" aria-label="მობილურის ნომერი" className="h-9 w-48" />
          <Button type="submit" size="sm" className="h-9" disabled={!isMobile(number) || change.isPending}>გამორთვა</Button>
        </form>
        {list.error ? <Failure error={list.error} /> : !list.data ? <Skeleton className="h-24 w-full" /> : list.data.length === 0 ? <Empty>სია ცარიელია.</Empty> : (
          <ul className="divide-y">
            {list.data.map((row) => (
              <li key={row.phone} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="tabular-nums">{row.phone}</span>
                <span className="ml-auto text-xs text-muted-foreground">{csvTime(row.created_at)}</span>
                <Button variant="ghost" size="sm" disabled={change.isPending}
                  onClick={async () => { if (await confirm(`${row.phone} ნომერს SMS ისევ გაეგზავნოს?`)) change.mutate({ number: row.phone, add: false }); }}>
                  ამოშლა
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

const SmsAnalytics = () => {
  const [preset, setPreset] = useState<Preset>("30");
  const [tab, setTab] = useState("overview");
  const client = useQueryClient();
  const to = tbilisiToday();
  const range = { from: addDays(to, 1 - PRESETS.find((p) => p.key === preset)!.days), to };

  const refresh = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("sms-status", { body: {} });
      if (error) throw error;
      return data as { checked: number; more: boolean };
    },
    onSuccess: (result) => {
      toast.success(`შემოწმდა ${result.checked} SMS${result.more ? ". დარჩა კიდევ, დააჭირეთ ხელახლა" : ""}`);
      client.invalidateQueries({ queryKey: ["sms-overview"] });
      client.invalidateQueries({ queryKey: ["sms-log"] });
      client.invalidateQueries({ queryKey: ["sms-recipients"] });
    },
    onError: (error: Error) => toast.error(`სტატუსები ვერ განახლდა: ${error.message}`),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><MessageSquareText className="h-6 w-6 text-primary" />SMS</h1>
          <p className="mt-1 text-sm text-muted-foreground">{labelDM(range.from)}{range.from !== to && `–${labelDM(to)}`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab !== "opt-outs" && (
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {PRESETS.map((p) => (
                <button key={p.key} type="button" onClick={() => setPreset(p.key)} aria-pressed={preset === p.key}
                  className={`rounded-md px-3 py-1 text-sm ${preset === p.key ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <Button variant="outline" size="sm" onClick={() => refresh.mutate()} disabled={refresh.isPending}>
            <RefreshCw className={`mr-1.5 h-4 w-4 ${refresh.isPending ? "animate-spin" : ""}`} />სტატუსების განახლება
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="overview">მიმოხილვა</TabsTrigger>
          <TabsTrigger value="log">ჟურნალი</TabsTrigger>
          <TabsTrigger value="effect">ეფექტი</TabsTrigger>
          <TabsTrigger value="opt-outs">გამორთული ნომრები</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><Overview range={range} /></TabsContent>
        <TabsContent value="log"><Log range={range} /></TabsContent>
        <TabsContent value="effect"><Effect range={range} /></TabsContent>
        <TabsContent value="opt-outs"><OptOuts /></TabsContent>
      </Tabs>
    </div>
  );
};

export default SmsAnalytics;
