import { toast } from "sonner";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import {
  User, Car, Wrench, Calendar, LogOut, Settings, Bookmark, MessageSquare, Briefcase, ChevronDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useUnseenCounts } from "@/hooks/useSeen";
import { ADMIN_SECTIONS, sectionOf } from "./adminSections";

type IconType = typeof Settings;
type Item = { to: string; icon: IconType; label: string; badge?: number; end?: boolean; extraActive?: boolean };

const itemClass = (active: boolean) =>
  cn(
    "relative flex items-center gap-3 rounded-lg px-3 py-2 transition-colors",
    "before:absolute before:left-0 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r before:bg-primary before:transition-opacity",
    active
      ? "bg-primary/10 text-primary font-medium before:opacity-100"
      : "text-muted-foreground hover:bg-muted hover:text-foreground before:opacity-0",
  );

const NavItem = ({ to, icon: Icon, label, badge, end, extraActive }: Item) => (
  <NavLink to={to} end={end} className={({ isActive }) => itemClass(isActive || !!extraActive)}>
    <Icon size={18} className="shrink-0" />
    <span className="flex-1 truncate text-sm">{label}</span>
    {badge ? (
      <Badge variant="destructive" className="h-5 min-w-5 flex items-center justify-center px-1.5 text-xs">{badge}</Badge>
    ) : null}
  </NavLink>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="px-3 pt-5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/50 first:pt-1">{children}</p>
);
const TopItem = ({ to, icon: Icon, label, badge, end, extraActive }: Item) => (
  <NavLink to={to} end={end}
    className={({ isActive }) => cn(
      "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors",
      isActive || extraActive ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
    )}>
    <Icon size={17} className="shrink-0" />
    {label}
    {badge ? <Badge variant="destructive" className="h-5 min-w-5 justify-center px-1.5 text-xs">{badge}</Badge> : null}
  </NavLink>
);

/**
 * `compact`: the phone layout of the administrator, a bar that opens the menu.
 * `top`: the administrator on a computer, a row above the page.
 */
const DashboardSidebar = ({ compact = false, top = false }: { compact?: boolean; top?: boolean }) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const { user, signOut } = useAuth();
  // Red numbers are what nobody has looked at, not everything still open.
  const counts = useUnseenCounts(user?.role === "admin");

  const onAddService = typeof window !== "undefined" && window.location.pathname === "/add-service";

  const mainItems: Item[] = [
    { to: "/dashboard", icon: Settings, label: "მთავარი", end: true },
    { to: "/dashboard/profile", icon: User, label: "პროფილი" },
    ...(user?.role === "customer" ? [{ to: "/dashboard/cars", icon: Car, label: "ჩემი ავტომობილები" }] : []),
    ...(user?.role === "mechanic" ? [
      { to: "/dashboard/services", icon: Wrench, label: "სერვისები", extraActive: onAddService },
      { to: "/dashboard/vacancies", icon: Briefcase, label: "ვაკანსიები" },
    ] : []),
    { to: "/dashboard/bookings", icon: Calendar, label: "ჯავშნები" },
    ...((user?.role === "customer" || user?.role === "mechanic") ? [
      { to: "/dashboard/saved-services", icon: Bookmark, label: "შენახული სერვისები" },
      { to: "/dashboard/saved-posts", icon: MessageSquare, label: "შენახული პოსტები" },
    ] : []),
  ];

  const isAdmin = user?.role === "admin";
  const section = sectionOf(pathname);
  const adminItems: Item[] = ADMIN_SECTIONS.map((entry) => ({
    to: entry.pages[0].to, icon: entry.icon, label: entry.label,
    badge: entry.count ? counts[entry.count] : undefined,
    end: true, extraActive: entry === section,
  }));
  // For the administrator "მთავარი" is the same page as "მიმოხილვა".
  const baseItems = isAdmin ? mainItems.filter((item) => item.to !== "/dashboard") : mainItems;

  const menu = (
    <div className="w-full md:w-64 bg-background rounded-xl border border-border/60 shadow-sm p-3 h-fit">
      <nav className="flex flex-col gap-0.5">
        {/* In the phone drawer the administrator's own sections come first. */}
        <div className={cn("space-y-0.5", compact && "order-last")}>
          <SectionLabel>ძირითადი</SectionLabel>
          {baseItems.map((it) => <NavItem key={it.to} {...it} />)}
        </div>

        {isAdmin && (
          <div className="space-y-0.5">
            <SectionLabel>ადმინისტრაცია</SectionLabel>
            {adminItems.map((it) => <NavItem key={it.to} {...it} />)}
          </div>
        )}
      </nav>

      <div className="mt-3 pt-3 border-t border-border/60">
        <button
          onClick={() => void signOut().catch(() => toast.error("გასვლა ვერ მოხერხდა"))}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut size={18} className="shrink-0" />
          <span>გასვლა</span>
        </button>
      </div>
    </div>
  );

  if (top) {
    return (
      <nav aria-label="ადმინის მენიუ" className="flex flex-wrap items-center gap-1 rounded-xl border border-border/60 bg-background p-2 shadow-sm">
        {adminItems.map((it) => <TopItem key={it.to} {...it} />)}
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {baseItems.map((it) => <TopItem key={it.to} {...it} />)}
          <button type="button" onClick={() => void signOut().catch(() => toast.error("გასვლა ვერ მოხერხდა"))} aria-label="გასვლა" title="გასვლა"
            className="rounded-lg p-2 text-destructive hover:bg-destructive/10">
            <LogOut size={17} />
          </button>
        </div>
      </nav>
    );
  }

  if (!compact) return menu;

  const current = (section && adminItems.find((item) => item.label === section.label))
    ?? mainItems.find((item) => item.to === pathname.replace(/\/$/, "")) ?? adminItems[0];
  const waiting = isAdmin ? counts.total : 0;
  const CurrentIcon = current.icon;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="ადმინის მენიუ"
          className="flex h-12 w-full items-center gap-3 rounded-xl border border-border/60 bg-background px-3 shadow-sm">
          <CurrentIcon size={18} className="shrink-0 text-primary" />
          <span className="flex-1 truncate text-left text-sm font-medium">{current.label}</span>
          {waiting > 0 && <Badge variant="destructive" className="h-5 px-1.5 text-xs">{waiting}</Badge>}
          <ChevronDown size={18} className="shrink-0 text-muted-foreground" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="w-[85%] max-w-xs overflow-y-auto p-3 pt-12">
        <SheetTitle className="sr-only">ადმინის მენიუ</SheetTitle>
        {menu}
      </SheetContent>
    </Sheet>
  );
};

export default DashboardSidebar;
