import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const PAGE_SIZE = 25;
/** Ids sent in one request; longer lists make the address too long. */
const CHUNK = 100;

export type AdminService = {
  id: number;
  name: string;
  slug: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  photos: string[] | null;
  price_from: number | null;
  price_to: number | null;
  is_active: boolean | null;
  is_vip_active: boolean | null;
  created_at: string;
  mechanic_id: string;
  category: { name: string } | null;
  mechanic: { first_name: string | null; last_name: string | null; phone: string | null } | null;
};

export type ServiceFilters = {
  search: string;
  category: string;
  city: string;
  status: "all" | "active" | "hidden";
  missing: "none" | "photo" | "address" | "location" | "price" | "seo";
  mechanic: string;
  sort: "new" | "old" | "name";
};

export const EMPTY_FILTERS: ServiceFilters = {
  search: "", category: "all", city: "all", status: "all", missing: "none", mechanic: "", sort: "new",
};

// The table and relation names are fine; the generated types are too deep for a
// query assembled step by step.
const db = supabase as any;
const quoted = (text: string) => JSON.stringify(`%${text.replace(/[\\%_*]/g, "\\$&")}%`);

/** Owners whose name (every typed word) or phone matches. */
async function matchingOwners(term: string): Promise<string[]> {
  let query = db.from("profiles").select("id");
  const digits = term.replace(/\D/g, "");
  if (digits.length >= 6 && /^[+\d\s()-]+$/.test(term)) {
    // Numbers are stored with and without spaces and the country code.
    query = query.ilike("phone", `%${digits.slice(-9).split("").join("%")}%`);
  } else {
    for (const word of term.split(/\s+/)) {
      query = query.or(`first_name.ilike.${quoted(word)},last_name.ilike.${quoted(word)}`);
    }
  }
  const { data, error } = await query.limit(CHUNK);
  if (error) throw error;
  return data.map((row: { id: string }) => row.id);
}

async function idsWithSeo(): Promise<number[]> {
  const ids: number[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("seo_metadata").select("page_id")
      .eq("page_type", "service").order("page_id").range(from, from + 999);
    if (error) throw error;
    ids.push(...data.map((row: { page_id: string }) => Number(row.page_id)).filter(Number.isInteger));
    if (data.length < 1000) return ids;
  }
}

/** Returns a function that starts a new query with all the filters applied. */
async function filtered(filters: ServiceFilters) {
  const term = filters.search.trim();
  const owners = term ? await matchingOwners(term) : [];
  const seo = filters.missing === "seo" ? await idsWithSeo() : [];

  return (columns: string) => {
    let query = db.from("mechanic_services").select(columns, { count: "exact" });
    if (term) {
      const any = ["name", "description", "address"].map((column) => `${column}.ilike.${quoted(term)}`);
      if (/^\d{1,9}$/.test(term)) any.push(`id.eq.${term}`);
      if (owners.length) any.push(`mechanic_id.in.(${owners.join(",")})`);
      query = query.or(any.join(","));
    }
    if (filters.category !== "all") query = query.eq("category_id", Number(filters.category));
    if (filters.city !== "all") query = query.eq("city", filters.city);
    if (filters.mechanic) query = query.eq("mechanic_id", filters.mechanic);
    // The public site shows only is_active = true, so an empty value is hidden too.
    if (filters.status === "active") query = query.eq("is_active", true);
    if (filters.status === "hidden") query = query.or("is_active.is.null,is_active.eq.false");
    if (filters.missing === "photo") query = query.or("photos.is.null,photos.eq.{}");
    if (filters.missing === "address") query = query.or('address.is.null,address.eq.""');
    if (filters.missing === "location") query = query.or("latitude.is.null,longitude.is.null");
    if (filters.missing === "price") query = query.is("price_from", null).is("price_to", null);
    if (seo.length) query = query.not("id", "in", `(${seo.join(",")})`);
    if (filters.sort === "name") query = query.order("name");
    else query = query.order("created_at", { ascending: filters.sort === "old" });
    return query.order("id", { ascending: false });
  };
}

export function useAdminServices(filters: ServiceFilters, page: number) {
  return useQuery({
    queryKey: ["admin-services", filters, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const build = await filtered(filters);
      const { data, error, count } = await build(`
        id, name, slug, city, district, address, photos, price_from, price_to,
        is_active, is_vip_active, created_at, mechanic_id,
        category:service_categories(name),
        mechanic:profiles!fk_mechanic_services_profiles(first_name, last_name, phone)
      `).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: data as AdminService[], total: count as number };
    },
  });
}

export async function allMatchingIds(filters: ServiceFilters): Promise<number[]> {
  const build = await filtered(filters);
  const ids: number[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build("id").range(from, from + 999);
    if (error) throw error;
    ids.push(...data.map((row: { id: number }) => row.id));
    if (data.length < 1000) return ids;
  }
}

export type ServiceAction = "hide" | "show" | "delete";

/**
 * Database rules can skip rows without an error, so the result says how many
 * rows really changed.
 */
export function useServiceAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ action, ids }: { action: ServiceAction; ids: number[] }) => {
      let done = 0;
      for (let start = 0; start < ids.length; start += CHUNK) {
        const table = db.from("mechanic_services");
        const change = action === "delete" ? table.delete() : table.update({ is_active: action === "show" });
        const { data, error } = await change.in("id", ids.slice(start, start + CHUNK)).select("id");
        if (error) throw new Error(done ? `${done} შესრულდა, შემდეგ: ${error.message}` : error.message);
        done += data.length;
      }
      return done;
    },
    onSettled: () => {
      for (const key of ["admin-services", "user-services", "admin-recent-services"]) {
        client.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
