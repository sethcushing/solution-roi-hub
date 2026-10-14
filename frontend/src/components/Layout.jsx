import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, Briefcase, PlusCircle, TrendingUp, BarChart3, Kanban, Rocket, Settings, ChevronsLeft, Search, Moon, Sun, LogOut, Presentation, Menu } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import GlobalSearch from "./GlobalSearch";

export const NAV = [
  { to: "/", label: "Executive Overview", icon: LayoutDashboard, id: "overview" },
  { to: "/portfolio", label: "Solution Portfolio", icon: Briefcase, id: "portfolio" },
  { to: "/intake", label: "New Solution Intake", icon: PlusCircle, id: "intake" },
  { to: "/roi", label: "Value & ROI Intelligence", icon: TrendingUp, id: "roi" },
  { to: "/kpis", label: "KPI Performance", icon: BarChart3, id: "kpis" },
  { to: "/deployments", label: "Deployment & Adoption", icon: Kanban, id: "deployments" },
  { to: "/scale", label: "Opportunities to Scale", icon: Rocket, id: "scale" },
  { to: "/settings", label: "Settings", icon: Settings, id: "settings" },
];

function NavItems({ collapsed, onNavigate }) {
  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV.map(({ to, label, icon: Icon, id }) => (
        <Tooltip key={to} delayDuration={0}>
          <TooltipTrigger asChild>
            <NavLink to={to} end={to === "/"} onClick={onNavigate} data-testid={`nav-${id}`}
              className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200 ${isActive ? "bg-[#FF5A00]/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="nav-active" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#FF5A00]" />}
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-[#FF5A00]" : ""}`} />
                  {!collapsed && <span className="truncate">{label}</span>}
                </>
              )}
            </NavLink>
          </TooltipTrigger>
          {collapsed && <TooltipContent side="right">{label}</TooltipContent>}
        </Tooltip>
      ))}
    </nav>
  );
}

const Brand = ({ collapsed }) => (
  <div className="px-6 h-16 flex flex-col justify-center" data-testid="brand-title">
    <div className="font-display font-extrabold tracking-[0.28em] text-[15px]">{collapsed ? "V" : "VERTIV"}</div>
    {!collapsed && <div className="text-[11px] text-muted-foreground -mt-0.5">Solution Value Hub</div>}
  </div>
);

export default function Layout() {
  const { theme, toggleTheme, logout } = useApp();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("svh-collapsed") === "1");
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => { localStorage.setItem("svh-collapsed", collapsed ? "1" : "0"); }, [collapsed]);
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <TooltipProvider>
      <div className="min-h-screen flex">
        <aside className={`hidden md:flex flex-col sticky top-0 h-screen glass-strong rounded-none border-y-0 border-l-0 transition-[width] duration-300 ${collapsed ? "w-[76px]" : "w-64"}`} data-testid="sidebar">
          <Brand collapsed={collapsed} />
          <div className="orange-line mx-6 mb-5 opacity-60" />
          <NavItems collapsed={collapsed} />
          <div className="mt-auto p-3">
            <button onClick={() => setCollapsed((c) => !c)} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-foreground/5" data-testid="sidebar-collapse-toggle">
              <ChevronsLeft className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />{!collapsed && "Collapse"}
            </button>
          </div>
        </aside>
        <Sheet open={mobile} onOpenChange={setMobile}>
          <SheetContent side="left" className="w-72 p-0 glass-strong"><Brand /><NavItems onNavigate={() => setMobile(false)} /></SheetContent>
        </Sheet>
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 md:px-8 glass-strong rounded-none border-x-0 border-t-0">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobile(true)} data-testid="mobile-menu-button"><Menu className="h-5 w-5" /></Button>
            <button onClick={() => setSearch(true)} data-testid="global-search-trigger"
              className="flex items-center gap-3 h-10 w-full max-w-md rounded-xl border border-border bg-background/50 px-3 text-sm text-muted-foreground hover:border-[#FF5A00]/40 transition-colors">
              <Search className="h-4 w-4" /><span className="truncate">Search solutions, owners, plants, KPIs…</span>
              <kbd className="ml-auto hidden sm:inline mono text-[10px] border border-border rounded px-1.5 py-0.5">⌘K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => nav("/present")} className="hidden sm:flex gap-2" data-testid="presentation-mode-button"><Presentation className="h-4 w-4" />Present</Button>
              <Button variant="ghost" size="icon" onClick={toggleTheme} data-testid="theme-toggle-button" aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={logout} data-testid="logout-button" aria-label="Log out"><LogOut className="h-4 w-4" /></Button>
            </div>
          </header>
          <main className="flex-1 px-4 md:px-8 py-8 max-w-[1600px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
        <GlobalSearch open={search} onOpenChange={setSearch} />
      </div>
    </TooltipProvider>
  );
}
