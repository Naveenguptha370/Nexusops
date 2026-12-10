import { useQuery } from "@tanstack/react-query";
import { Bell, ChevronDown, LogOut, Menu, Search, User } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Avatar, Badge } from "@/components/common";
import { api } from "@/services/api";
import { notificationService } from "@/services/automationService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

const routeLabels: Record<string, string> = {
  dashboard: "Executive Overview",
  projects: "Projects",
  tasks: "Tasks",
  team: "Team Directory",
  "time-tracking": "Time Tracking",
  analytics: "Analytics & Reports",
  automation: "Workflow Automation",
  notifications: "Notifications & Activity",
  admin: "Admin Console",
  profile: "Profile",
};

interface SearchResultItem {
  id: string;
  kind: string;
  title: string;
  subtitle?: string | null;
  link: string;
}

export function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, clearSession } = useAuthStore();
  const { setMobileNavOpen, globalSearch, setGlobalSearch } = useUIStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationService.list(),
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });

  const { data: searchData } = useQuery({
    queryKey: ["global-search", globalSearch],
    queryFn: async () => {
      const res = await api.get<{ query: string; results: SearchResultItem[] }>("/search", {
        params: { q: globalSearch.trim() },
      });
      return res.data;
    },
    enabled: isAuthenticated && globalSearch.trim().length >= 2,
  });

  const unreadCount = notifData?.unread_count ?? 0;

  const segments = location.pathname.split("/").filter(Boolean);
  const currentSegment = segments[0] || "dashboard";
  const pageTitle = routeLabels[currentSegment] || "Workspace";

  const handleLogout = () => {
    setMenuOpen(false);
    clearSession();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-border bg-surface px-4 lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="rounded p-1.5 text-ink-secondary hover:bg-subtle md:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav className="flex items-center gap-1.5 text-xs text-ink-muted" aria-label="Breadcrumb">
          <Link to="/dashboard" className="hover:text-ink transition-colors">
            NexusOps
          </Link>
          <span>/</span>
          <span className="font-medium text-ink truncate">{pageTitle}</span>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block w-56 lg:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={globalSearch}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search projects, tasks, people..."
            aria-label="Global search"
            className="h-8 w-full rounded-md border border-border bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-lavender-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-lavender-500/20"
          />

          {searchOpen && globalSearch.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-lg border border-border bg-surface py-1.5 shadow-sm z-30 max-h-72 overflow-y-auto">
              {!searchData || searchData.results.length === 0 ? (
                <p className="px-3 py-2 text-xs text-ink-muted">No matching results</p>
              ) : (
                searchData.results.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onMouseDown={() => {
                      setSearchOpen(false);
                      setGlobalSearch("");
                      navigate(item.link);
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-subtle"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{item.title}</p>
                      {item.subtitle && (
                        <p className="text-[11px] text-ink-muted truncate">{item.subtitle}</p>
                      )}
                    </div>
                    <Badge variant="neutral">{item.kind}</Badge>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative rounded-md p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-lavender-600 px-1 text-[10px] font-semibold text-white tabular-nums">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-subtle transition-colors"
          >
            <Avatar name={user?.full_name || "Guest User"} size="sm" />
            <span className="hidden md:block text-xs font-medium text-ink max-w-[120px] truncate">
              {user?.full_name || "Guest"}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-lg border border-border bg-surface py-1 shadow-sm">
              <div className="border-b border-border px-3 py-2">
                <p className="text-xs font-medium text-ink truncate">
                  {user?.full_name || "Workspace User"}
                </p>
                <p className="text-[11px] text-ink-muted truncate">{user?.role || "member"}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                <User className="h-3.5 w-3.5" />
                Profile &amp; Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-status-danger hover:bg-status-danger-bg"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
