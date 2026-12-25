// The six kinds of incoming requests in one shape. Pure, so Node tests load it.

export type Source = "vip" | "driver" | "request" | "lead" | "parts" | "evacuator";
export type Stage = "new" | "active" | "closed";
// Rows come from five tables with different columns.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export type SourceConfig = {
  label: string;
  table: string;
  /** Where the section's own tools are (VIP activation, forwarding, deleting). */
  page: string;
  /** Only these auto_leads types. */
  types?: string[];
  statuses: { id: string; label: string; stage: Stage }[];
  /** The one-tap actions; absent when the section has no such step. */
  contacted?: string;
  closed: string;
};

const LEAD_STATUSES: SourceConfig["statuses"] = [
  { id: "new", label: "ახალი", stage: "new" },
  { id: "contacted", label: "დავუკავშირდი", stage: "active" },
  { id: "converted", label: "კონვერტირებული", stage: "closed" },
  { id: "rejected", label: "უარყოფილი", stage: "closed" },
];

// Order matters: money first, then people waiting for help.
export const SOURCES: Record<Source, SourceConfig> = {
  vip: {
    label: "VIP", table: "vip_leads", page: "/dashboard/admin/vip-management", contacted: "contacted", closed: "rejected",
    statuses: [
      { id: "new", label: "ახალი", stage: "new" },
      { id: "contacted", label: "დავუკავშირდი", stage: "active" },
      { id: "paid", label: "გადაიხადა", stage: "active" },
      { id: "activated", label: "ჩაირთო", stage: "closed" },
      { id: "rejected", label: "უარი", stage: "closed" },
    ],
  },
  driver: {
    label: "მძღოლი", table: "driver_requests", page: "/dashboard/admin/driver-requests", closed: "closed",
    statuses: [
      { id: "new", label: "ახალი", stage: "new" },
      { id: "sent", label: "გაგზავნილი", stage: "active" },
      { id: "closed", label: "დახურული", stage: "closed" },
    ],
  },
  request: {
    label: "მოთხოვნა", table: "auto_leads", page: "/dashboard/admin/requests", types: ["service", "drive", "laundry", "vacancy"],
    contacted: "contacted", closed: "rejected", statuses: LEAD_STATUSES,
  },
  lead: {
    label: "ლიდი", table: "auto_leads", page: "/dashboard/admin/leads", types: ["leasing", "dealers", "insurance"],
    contacted: "contacted", closed: "rejected", statuses: LEAD_STATUSES,
  },
  parts: {
    label: "ნაწილი", table: "parts_orders", page: "/dashboard/admin/parts-orders", contacted: "contacted", closed: "rejected",
    statuses: [
      { id: "new", label: "ახალი", stage: "new" },
      { id: "contacted", label: "დავუკავშირდი", stage: "active" },
      { id: "completed", label: "დასრულებული", stage: "closed" },
      { id: "rejected", label: "უარყოფილი", stage: "closed" },
    ],
  },
  evacuator: {
    label: "ევაკუატორი", table: "evacuation_requests", page: "/dashboard/admin/evacuator-requests", contacted: "in_progress", closed: "cancelled",
    statuses: [
      { id: "new", label: "ახალი", stage: "new" },
      { id: "in_progress", label: "მიმდინარე", stage: "active" },
      { id: "completed", label: "დასრულებული", stage: "closed" },
      { id: "cancelled", label: "გაუქმებული", stage: "closed" },
    ],
  },
};

export const SOURCE_IDS = Object.keys(SOURCES) as Source[];
export const statusesOf = (source: Source, stage: Stage) =>
  SOURCES[source].statuses.filter((s) => s.stage === stage).map((s) => s.id);

const TYPE_LABELS: Record<string, string> = {
  service: "სერვისის დამატება", drive: "დრაივის დამატება", laundry: "სამრეცხაოს დამატება", vacancy: "ვაკანსია",
  leasing: "ლიზინგი", dealers: "დილერები", insurance: "დაზღვევა",
};

export type Item = {
  key: string; source: Source; id: string; createdAt: string; status: string;
  name: string; phone: string; title: string; details: string;
  /** The database row, for the tools only one section has. */
  row: Row;
};

const join = (...parts: unknown[]) => parts.filter(Boolean).join(" · ");

export function toItem(source: Source, row: Row): Item {
  const base = {
    key: `${source}:${row.id}`, source, id: String(row.id), createdAt: row.created_at, status: row.status ?? "new",
    name: row.full_name ?? "", phone: row.phone ?? "", title: "", details: "", row,
  };
  switch (source) {
    case "vip":
      return {
        ...base, name: row.mechanic_services?.name ?? row.email ?? "",
        title: `${row.plan === "vip" ? "VIP" : "Super VIP"} · ${row.price_gel} ₾`,
        details: row.service_id ? `განცხადება #${row.service_id}` : "",
      };
    case "driver":
      return { ...base, title: join(row.city, row.car), details: row.problem ?? "" };
    case "parts":
      return {
        ...base, title: row.part_name ?? "",
        details: join(`${row.car_brand ?? ""} ${row.car_model ?? ""} ${row.car_year ?? ""}`.trim(), row.engine_volume, row.part_description),
      };
    case "evacuator":
      return { ...base, title: "ევაკუატორის გამოძახება", details: row.description ?? "" };
    default:
      return { ...base, title: TYPE_LABELS[row.lead_type] ?? row.lead_type, details: row.comment ?? "" };
  }
}

export const newestFirst = (items: Item[]) =>
  [...items].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

/** "3 სთ", "5 დღე": how long ago it came in. */
export function age(createdAt: string, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60000));
  if (minutes < 60) return `${minutes} წთ`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} სთ`;
  return `${Math.floor(minutes / 1440)} დღე`;
}
