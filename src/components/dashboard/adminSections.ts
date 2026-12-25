import { BarChart3, Boxes, FileEdit, Inbox, Shield, SlidersHorizontal } from "lucide-react";
import type { useInboxCounts } from "@/hooks/useInboxCounts";

type Count = keyof ReturnType<typeof useInboxCounts>;
export type AdminPage = { to: string; label: string; count?: Count };
/** One entry of the admin menu; its pages are the tabs inside. The first opens it. */
export type AdminSection = { label: string; icon: typeof Shield; count?: Count; pages: AdminPage[] };

const page = (path: string, label: string, count?: Count): AdminPage => ({ to: `/dashboard/admin${path}`, label, count });

export const ADMIN_SECTIONS: AdminSection[] = [
  { label: "მიმოხილვა", icon: Shield, pages: [page("", "მიმოხილვა")] },
  { label: "შემოსულები", icon: Inbox, count: "total", pages: [
    page("/inbox", "ყველა ერთად"),
    page("/vip-management", "VIP", "vip"),
    page("/driver-requests", "მძღოლები", "driver"),
    page("/requests", "მოთხოვნები", "request"),
    page("/leads", "ლიდები", "lead"),
    page("/parts-orders", "ნაწილები", "parts"),
    page("/evacuator-requests", "ევაკუატორი", "evacuator"),
    page("/booking-management", "ჯავშნები"),
  ] },
  { label: "ანალიტიკა", icon: BarChart3, pages: [page("/analytics", "საიტი"), page("/sms", "SMS")] },
  { label: "შინაარსი", icon: FileEdit, pages: [
    page("/services", "სერვისები"),
    page("/service-details", "ცნობარები"),
    page("/blog", "ბლოგი"),
    page("/banners", "რეკლამები"),
    page("/seo", "SEO"),
    page("/community", "Community"),
  ] },
  { label: "კატალოგი", icon: Boxes, pages: [
    page("/laundries", "სამრეცხაოები"),
    page("/drives", "დრაივები"),
    page("/fuel-importers", "საწვავის იმპორტიორები"),
    page("/fuel-brands", "საწვავის ბრენდები"),
  ] },
  { label: "მართვა", icon: SlidersHorizontal, pages: [
    page("/users", "მომხმარებლები"),
    page("/chat-management", "ჩატი"),
    page("/saved-services", "შენახული სერვისები"),
  ] },
];

export function sectionOf(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  if (path === "/dashboard") return ADMIN_SECTIONS[0];
  return ADMIN_SECTIONS.find((section) => section.pages.some((p) => p.to === path));
}
