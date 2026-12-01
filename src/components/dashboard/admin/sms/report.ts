// Types and pure calculations of the admin SMS report.

export type Kind = "stats" | "vip_expiry" | "request" | "promo";
export const KINDS: Record<Kind, string> = {
  stats: "ყოველდღიური სტატისტიკა",
  vip_expiry: "VIP-ის ვადის შეხსენება",
  request: "მძღოლის შეკვეთა",
  promo: "აქციის კამპანია",
};

export type Counts = {
  total: number; sent: number; failed: number; unclear: number;
  delivered: number; undelivered: number; parts: number; linked: number; clicked: number;
};
export type SmsOverview = {
  by_kind: (Counts & { kind: Kind })[];
  daily: { day: string; sent: number; problems: number; clicked: number }[];
  price: number;
  balance: { balance: number; overdraft: number; checked_at: string } | null;
  spend_7d: number;
  today: { stats: number; problems: number; total: number; hour: number };
};
export type SmsRow = {
  kind: Kind; created_at: string; phone: string; name: string | null; content: string | null;
  status: "pending" | "sent" | "failed" | "unknown"; error: string | null;
  delivery_status: "pending" | "delivered" | "undelivered" | "unknown" | null;
  parts: number; linked: boolean; clicked_at: string | null;
};
export type Recipient = {
  phone: string; name: string | null; sms: number; delivered: number; undelivered: number;
  linked: number; clicked: number; last_sent: string; vip_after: boolean; opted_out: boolean;
};

const EMPTY: Counts = { total: 0, sent: 0, failed: 0, unclear: 0, delivered: 0, undelivered: 0, parts: 0, linked: 0, clicked: 0 };
export const sumCounts = (rows: Counts[]) =>
  rows.reduce((sum, row) => {
    for (const key of Object.keys(EMPTY) as (keyof Counts)[]) sum[key] += row[key];
    return sum;
  }, { ...EMPTY });

export const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—");
/** Delivered out of the messages whose fate the operator has reported. */
export const deliveryRate = (c: Counts) => percent(c.delivered, c.delivered + c.undelivered);
export const lari = (value: number) => `${value.toFixed(2)} ₾`;

export type Alert = { level: "critical" | "warning"; text: string };

export function alerts(o: SmsOverview): Alert[] {
  const list: Alert[] = [];
  if (o.balance) {
    const available = o.balance.balance + o.balance.overdraft;
    const perDay = o.spend_7d / 7;
    if (available <= 0) list.push({ level: "critical", text: "sender.ge-ზე ბალანსი ამოიწურა, SMS არ გაიგზავნება." });
    else if (perDay > 0 && available / perDay < 7) {
      list.push({ level: "warning", text: `ბალანსი დაახლოებით ${Math.floor(available / perDay)} დღეს ეყოფა.` });
    }
  }
  // The daily job runs at 11:00 Tbilisi time.
  if (o.today.stats === 0 && o.today.hour >= 12) {
    list.push({ level: "critical", text: "დღეს ყოველდღიური სტატისტიკის SMS არ გაგზავნილა (გეგმით 11:00-ზე)." });
  }
  if (o.today.problems > 0 && o.today.problems / o.today.total >= 0.1) {
    list.push({ level: "warning", text: `დღეს ${o.today.total} SMS-დან ${o.today.problems} ვერ გაიგზავნა ან შედეგი გაურკვეველია.` });
  }
  const all = sumCounts(o.by_kind);
  if (all.delivered + all.undelivered >= 20 && all.undelivered / (all.delivered + all.undelivered) >= 0.1) {
    list.push({ level: "warning", text: `პერიოდში ვერ მიწოდებულია ${all.undelivered} SMS (${percent(all.undelivered, all.delivered + all.undelivered)}).` });
  }
  return list;
}

export function deliveryLabel(row: Pick<SmsRow, "status" | "delivery_status">) {
  if (row.status === "failed") return { text: "ვერ გაიგზავნა", tone: "bad" as const };
  if (row.status !== "sent") return { text: "გაურკვეველი", tone: "warn" as const };
  if (row.delivery_status === "delivered") return { text: "მიწოდებული", tone: "good" as const };
  if (row.delivery_status === "undelivered") return { text: "ვერ მიწოდდა", tone: "bad" as const };
  if (row.delivery_status === "pending") return { text: "გზაშია", tone: "warn" as const };
  return { text: "გაგზავნილი", tone: "plain" as const };
}

/** Quote text cells and keep spreadsheets from reading them as formulas. */
const cell = (value: string) => `"${(/^[=+\-@]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`;

export const csvTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tbilisi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .format(new Date(iso)).replace(",", "");

export function logCsv(rows: SmsRow[]) {
  const header = "დრო,ტიპი,ნომერი,სახელი,სტატუსი,SMS ნაწილი,ბმული გახსნა,ტექსტი,შეცდომა";
  return [header, ...rows.map((r) => [
    csvTime(r.created_at), cell(KINDS[r.kind]), r.phone, cell(r.name ?? ""), cell(deliveryLabel(r).text), r.parts,
    r.clicked_at ? csvTime(r.clicked_at) : "", cell((r.content ?? "").replace(/\n/g, " ")), cell(r.error ?? ""),
  ].join(","))].join("\n");
}
