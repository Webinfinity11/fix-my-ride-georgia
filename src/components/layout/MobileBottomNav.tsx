import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, Grid3x3, Map, Menu, X, Fuel } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

const MobileBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [DrawerMenu, setDrawerMenu] = useState<typeof import("./MobileDrawerMenu").MobileDrawerMenu | null>(null);
  const loadMenu = async () => {
    if (DrawerMenu) return;
    const { MobileDrawerMenu } = await import("./MobileDrawerMenu");
    setDrawerMenu(() => MobileDrawerMenu);
  };
  // Hover/focus is speculative. A failed prefetch must not interrupt the page.
  const prepareMenu = () => { void loadMenu().catch(() => {}); };
  const { t, lPath } = useLanguage();

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  const handleAddClick = () => {
    navigate(lPath("/services"));
  };

  const navItems = [
    {
      icon: Home,
      label: t.home,
      path: lPath("/"),
      onClick: () => navigate(lPath("/")),
    },
    {
      icon: Map,
      label: t.map,
      path: lPath("/map"),
      onClick: () => navigate(lPath("/map")),
    },
    {
      icon: Grid3x3,
      label: t.services,
      path: "",
      onClick: handleAddClick,
      isCenter: true,
    },
    {
      icon: Fuel,
      label: t.fuelShort,
      path: lPath("/fuel-importers"),
      onClick: () => navigate(lPath("/fuel-importers")),
    },
    {
      icon: drawerOpen ? X : Menu,
      label: drawerOpen ? t.close : t.menu,
      path: "",
      onClick: async () => {
        await loadMenu();
        setDrawerOpen(open => !open);
      },
      isMenu: true,
    },
  ];

  return (
    <>
      {DrawerMenu && <DrawerMenu open={drawerOpen} onOpenChange={setDrawerOpen}>
        <span className="hidden" />
      </DrawerMenu>}

      <div className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-[99999] md:hidden pointer-events-auto">
        <div className="bg-background border-t border-border rounded-t-3xl shadow-lg">
          <div className="flex items-center justify-around h-[70px] px-4">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const active = !item.isCenter && !item.isMenu && isActive(item.path);

              if (item.isCenter) {
                return (
                  <button
                    key={index}
                    onClick={item.onClick}
                    aria-label="სერვისები"
                    className="flex flex-col items-center justify-center w-14 h-14 bg-primary rounded-full shadow-lg transform -translate-y-2 transition-all duration-200 hover:opacity-90 active:scale-95"
                  >
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </button>
                );
              }

              if (item.isMenu) {
                return (
                  <button
                    key={index}
                    onPointerEnter={prepareMenu}
                    onFocus={prepareMenu}
                    onClick={item.onClick}
                    className={`flex flex-col items-center justify-center min-w-0 flex-1 py-2 transition-all duration-300 ${
                      drawerOpen ? "text-primary" : "text-muted-foreground"
                    }`}
                    aria-label={item.label}
                  >
                    <Icon
                      className={`h-6 w-6 mb-1 transition-all duration-300 ${
                        drawerOpen ? "rotate-90 text-primary" : "text-muted-foreground"
                      }`}
                    />
                    <span
                      className={`text-xs font-medium transition-colors ${
                        drawerOpen ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={index}
                  onClick={item.onClick}
                  className="flex flex-col items-center justify-center min-w-0 flex-1 py-2 transition-colors duration-200"
                  aria-label={item.label}
                >
                  <Icon
                    className={`h-6 w-6 mb-1 transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}
                  />
                  <span
                    className={`text-xs font-medium transition-colors ${
                      active ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

export default MobileBottomNav;
