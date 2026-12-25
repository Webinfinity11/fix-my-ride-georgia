import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useSeen, useUnseenCounts } from "@/hooks/useSeen";
import { SOURCE_IDS, SOURCES } from "./admin/inbox/inbox";
import { cn } from "@/lib/utils";
import { sectionOf } from "./adminSections";

/** The pages of the current admin menu entry, above the page itself. */
const AdminSectionTabs = () => {
  const { pathname } = useLocation();
  const counts = useUnseenCounts(true);
  const { markSources } = useSeen();
  const bar = useRef<HTMLElement>(null);
  const section = sectionOf(pathname);

  // On a phone the row scrolls; keep the open tab in sight.
  useEffect(() => {
    const active = bar.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (bar.current && active) bar.current.scrollLeft = active.offsetLeft - bar.current.offsetLeft - 24;
  }, [pathname]);

  // Opening a kind's own page and staying a moment is looking at its list.
  const opened = SOURCE_IDS.find((id) => SOURCES[id].page === pathname.replace(/\/$/, ""));
  const waiting = opened ? counts[opened] : 0;
  useEffect(() => {
    if (!opened || !waiting) return;
    const timer = window.setTimeout(() => { if (!document.hidden) markSources([opened]); }, 2000);
    return () => window.clearTimeout(timer);
    // markSources is a new function each render; only these two should restart the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, waiting]);

  if (!section || section.pages.length < 2) return null;

  return (
    <nav ref={bar} aria-label={section.label} className="mb-4 flex gap-1 overflow-x-auto border-b [scrollbar-width:none] md:flex-wrap">
      {section.pages.map((item) => (
        <NavLink key={item.to} to={item.to} end
          className={({ isActive }) => cn(
            "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm md:px-2",
            isActive ? "border-primary font-medium text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
          )}>
          {item.label}
          {item.count && counts[item.count] > 0 && (
            <span className="rounded-full bg-destructive px-1.5 text-xs font-medium text-destructive-foreground">{counts[item.count]}</span>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default AdminSectionTabs;
