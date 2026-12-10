import {
  BarChart3,
  Bell,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderKanban,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { cn } from "@/utils/cn";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: "/dashboard", label: "Executive", icon: LayoutDashboard },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/team", label: "Team", icon: Users },
  { to: "/time-tracking", label: "Time", icon: Clock },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/automation", label: "Automation", icon: Workflow },
  { to: "/notifications", label: "Activity", icon: Bell },
  { to: "/admin", label: "Admin", icon: ShieldCheck, adminOnly: true },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useUIStore();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "super_admin" || user?.role === "org_admin";

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      <div className="flex h-14 items-center justify-between px-4 border-b border-border">
        <NavLink to="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-lavender-600 text-white font-display font-bold text-xs">
            N
          </span>
          {(!sidebarCollapsed || isMobile) && (
            <span className="font-display font-semibold text-base tracking-tight text-ink truncate">
              NexusOps
            </span>
          )}
        </NavLink>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Primary">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && setMobileNavOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-lavender-50 text-lavender-700"
                    : "text-ink-secondary hover:bg-subtle hover:text-ink",
                  sidebarCollapsed && !isMobile && "justify-center px-2"
                )
              }
              title={sidebarCollapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(!sidebarCollapsed || isMobile) && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {(!sidebarCollapsed || isMobile) && (
        <div className="border-t border-border p-3">
          <div className="rounded-md bg-canvas px-3 py-2 border border-border/80">
            <p className="text-[11px] font-medium text-ink-secondary">Enterprise Workspace</p>
            <p className="text-[11px] text-ink-muted truncate">
              {user ? user.email : "Sign in to sync data"}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden md:block shrink-0 transition-all duration-200",
          sidebarCollapsed ? "w-16" : "w-56"
        )}
      >
        {navContent(false)}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{navContent(true)}</div>
        </div>
      )}
    </>
  );
}
