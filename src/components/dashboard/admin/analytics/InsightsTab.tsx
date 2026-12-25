import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { growthDb } from "@/lib/growthDb";

export const INSIGHT_TABS = [
  { id: "mechanics", label: "ხელოსნები" },
  { id: "demand", label: "მოთხოვნა" },
  { id: "profile", label: "პროფილი და VIP" },
  { id: "sources", label: "წყაროები და დრო" },
] as const;
type View = (typeof INSIGHT_TABS)[number]["id"];

type Totals = { services: number; views: number; clicks: number };
export type Insights = {
  mechanics: { id: string; name: string; phone: string | null; services: number; views: number; clicks: number; bookings: number }[];
  demand: { category: string; city: string; views: number; clicks: number; services: number; mechanics: number }[];
  unmatched: { name: string; n: number }[];
  completeness: (Totals & { key: string; has: boolean })[];
  vip_now: (Totals & { vip: boolean })[];
  vip_changes: { id: number; name: string; started_at: string; days_after: number; views_before: number; clicks_before: number; views_after: number; clicks_after: number }[];
  sources: { source: string; n: number }[];
  weekdays: { views: number; clicks: number }[];
  hours: number[];
};

/** Below this many views a percentage says more about chance than about the listing. */
const MIN_VIEWS = 20;
const conversion = (clicks: number, views: number) => views >= MIN_VIEWS ? `${Math.round((clicks / views) * 100)}%` : "-";
const average = (value: number, count: number) => count ? (value / count).toFixed(1) : "-";

const Block = ({ title, note, empty, children }: { title: string; note: string; empty?: string | false; children?: ReactNode }) => (
  <Card>
    <CardHeader className="pb-2">
      <CardTitle className="text-base md:text-base">{title}</CardTitle>
      <p className="text-xs text-muted-foreground">{note}</p>
    </CardHeader>
    <CardContent>{empty ? <p className="py-4 text-center text-sm text-muted-foreground">{empty}</p> : <div className="overflow-x-auto">{children}</div>}</CardContent>
  </Card>
);

const Grid = ({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) => (
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b text-xs text-muted-foreground">
        {head.map((label, i) => <th key={label} className={`px-2 py-2 font-medium ${i ? "text-right" : "text-left"}`}>{label}</th>)}
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.key} className="border-b last:border-0 hover:bg-muted/40">
          {row.cells.map((cell, i) => <td key={i} className={`px-2 py-2 align-top ${i ? "text-right tabular-nums" : "text-left"}`}>{cell}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

const Bars = ({ items }: { items: { label: string; value: number; hint?: string }[] }) => {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-3 text-sm">
          <span className="w-24 shrink-0 text-muted-foreground">{item.label}</span>
          <span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-2 rounded-full bg-primary" style={{ width: `${(item.value / max) * 100}%` }} /></span>
          <span className="w-24 shrink-0 text-right tabular-nums">{item.value}{item.hint && <span className="text-xs text-muted-foreground"> {item.hint}</span>}</span>
        </li>
      ))}
    </ul>
  );
};

const FIELDS: Record<string, string> = { photo: "ფოტო", price: "ფასი", address: "მისამართი", map: "რუკის წერტილი" };
const SOURCE_NAMES: Record<string, string> = {
  google: "Google", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", direct: "პირდაპირ", other: "სხვა",
};
const DAYS = ["ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი", "კვირა"];
const EMPTY = "ამ პერიოდში მონაცემი არ არის";

const Mechanics = ({ data }: { data: Insights }) => (
  <Block title="ხელოსნების რეიტინგი" empty={!data.mechanics.length && EMPTY}
    note={`დალაგებულია ნომრის გახსნით. კონვერსია ჩანს ${MIN_VIEWS} ნახვიდან.`}>
    <Grid head={["ხელოსანი", "ნახვა", "ნომერი", "კონვერსია", "ჯავშანი"]} rows={data.mechanics.map((m, i) => ({
      key: m.id,
      cells: [
        <span>
          <span className="font-medium">{i + 1}. {m.name || "უსახელო"}</span>
          <span className="block text-xs text-muted-foreground">{m.phone && <a href={`tel:${m.phone}`} className="text-primary hover:underline">{m.phone}</a>} · {m.services} სერვისი</span>
        </span>,
        m.views, <strong>{m.clicks}</strong>, conversion(m.clicks, m.views), m.bookings,
      ],
    }))} />
  </Block>
);

const Demand = ({ data }: { data: Insights }) => (
  <div className="space-y-4">
    <Block title="სად აკლია ხელოსანი" empty={!data.demand.length && EMPTY}
      note="ზემოთ ის კატეგორია და ქალაქია, სადაც ერთ ხელოსანზე ყველაზე მეტი ნომრის გახსნა მოდის.">
      <Grid head={["კატეგორია და ქალაქი", "ნახვა", "ნომერი", "ხელოსანი", "ერთზე"]} rows={data.demand.map((d) => ({
        key: `${d.category}|${d.city}`,
        cells: [
          <span><span className="font-medium">{d.category}</span><span className="block text-xs text-muted-foreground">{d.city}</span></span>,
          d.views, d.clicks, d.mechanics, <strong>{average(d.clicks, d.mechanics)}</strong>,
        ],
      }))} />
    </Block>
    <Block title="ეძებენ და ვერ პოულობენ" empty={!data.unmatched.length && "ასეთი ძებნა არ ყოფილა"}
      note="საძიებო სიტყვა, რომელიც არცერთი აქტიური სერვისის სახელში, აღწერაში ან კატეგორიაში არ წერია.">
      <Grid head={["საძიებო სიტყვა", "რამდენჯერ"]} rows={data.unmatched.map((u) => ({ key: u.name, cells: [u.name, u.n] }))} />
    </Block>
  </div>
);

const Profile = ({ data }: { data: Insights }) => {
  const find = (key: string, has: boolean) => data.completeness.find((c) => c.key === key && c.has === has);
  const show = (row?: Totals) => row
    ? <span><strong>{average(row.clicks, row.services)}</strong><span className="block text-xs text-muted-foreground">{row.services} სერვისი · {conversion(row.clicks, row.views)}</span></span>
    : "-";
  const vip = (value: boolean) => data.vip_now.find((v) => v.vip === value);
  return (
    <div className="space-y-4">
      <Block title="შევსებული პროფილი უკეთ მუშაობს?" empty={!data.completeness.length && EMPTY}
        note="საშუალოდ რამდენჯერ გახსნეს ერთი სერვისის ნომერი. ქვემოთ სერვისების რაოდენობა და კონვერსია.">
        <Grid head={["ველი", "აქვს", "არ აქვს"]} rows={Object.entries(FIELDS).map(([key, label]) => ({
          key, cells: [label, show(find(key, true)), show(find(key, false))],
        }))} />
      </Block>
      <Block title="VIP ახლა" empty={!vip(true) && "ახლა VIP სერვისი არ არის"}
        note="ერთსა და იმავე კატეგორიებში. ეს შედარებაა და არა მტკიცება, რომ განსხვავება VIP-მა მოიტანა.">
        <Grid head={["ჯგუფი", "სერვისი", "ნახვა ერთზე", "ნომერი ერთზე"]} rows={[true, false].map((value) => ({
          key: String(value),
          cells: [value ? "VIP" : "არა VIP", vip(value)?.services ?? 0, average(vip(value)?.views ?? 0, vip(value)?.services ?? 0), average(vip(value)?.clicks ?? 0, vip(value)?.services ?? 0)],
        }))} />
      </Block>
      <Block title="VIP-ის ჩართვამდე და შემდეგ" note="14 დღე ჩართვამდე და 14 დღე შემდეგ. პერიოდის არჩევანი აქ არ მოქმედებს."
        empty={!data.vip_changes.length && "დაგროვდება ამიერიდან ჩართულ VIP-ებზე"}>
        <Grid head={["სერვისი", "ნახვა", "ნომერი"]} rows={data.vip_changes.map((c) => ({
          key: `${c.id}|${c.started_at}`,
          cells: [
            <span>
              <Link to={`/service/${c.id}`} target="_blank" className="font-medium hover:underline">{c.name}</Link>
              <span className="block text-xs text-muted-foreground">ჩაირთო {new Date(c.started_at).toLocaleDateString("ka-GE")}{c.days_after < 14 && `, გასულია ${Math.floor(c.days_after)} დღე`}</span>
            </span>,
            `${c.views_before} → ${c.views_after}`, `${c.clicks_before} → ${c.clicks_after}`,
          ],
        }))} />
      </Block>
    </div>
  );
};

const Sources = ({ data }: { data: Insights }) => {
  const visits = data.sources.reduce((sum, s) => sum + s.n, 0);
  return (
    <div className="space-y-4">
      <Block title="საიდან მოდიან" note="ითვლება ვიზიტის პირველი გახსნა." empty={!visits && "დაგროვდება საიტის განახლების შემდეგ"}>
        <Bars items={data.sources.map((s) => ({ label: SOURCE_NAMES[s.source] ?? s.source, value: s.n, hint: `${Math.round((s.n / visits) * 100)}%` }))} />
      </Block>
      <Block title="კვირის დღეები" note="ნომრის გახსნა, ფრჩხილებში ნახვა.">
        <Bars items={data.weekdays.map((d, i) => ({ label: DAYS[i], value: d.clicks, hint: `(${d.views})` }))} />
      </Block>
      <Block title="საათები" note="ნომრის გახსნა თბილისის დროით.">
        <Bars items={data.hours.map((value, hour) => ({ label: `${String(hour).padStart(2, "0")}:00`, value }))} />
      </Block>
    </div>
  );
};

const VIEWS = { mechanics: Mechanics, demand: Demand, profile: Profile, sources: Sources };

const InsightsTab = ({ view, from, to }: { view: View; from: string; to: string }) => {
  const { data, error } = useQuery({
    queryKey: ["an-insights", from, to],
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await growthDb.rpc("get_admin_insights", { p_from: from, p_to: to });
      if (error) throw error;
      return data as Insights;
    },
  });
  if (error) {
    const missing = (error as { code?: string }).code === "PGRST202";
    return (
      <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        {missing ? "ჯერ ბაზაში გასაშვებია მიგრაცია `20261225100000_admin_insights.sql`." : `ვერ ჩაიტვირთა: ${error.message}. სცადეთ უფრო მოკლე პერიოდი.`}
      </p>
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;
  const Body = VIEWS[view];
  return <Body data={data} />;
};

export default InsightsTab;
