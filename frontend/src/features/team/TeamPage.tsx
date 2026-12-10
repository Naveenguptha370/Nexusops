import { useQuery } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, Modal, ProgressBar, Skeleton } from "@/components/common";
import { teamService, type TeamMemberItem } from "@/services/teamTimeService";
import { cn } from "@/utils/cn";

export default function TeamPage() {
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<TeamMemberItem | null>(null);

  const { data: departments = [] } = useQuery({
    queryKey: ["team-departments"],
    queryFn: () => teamService.listDepartments(),
  });

  const { data: allMembers = [], isLoading } = useQuery({
    queryKey: ["team-members", departmentFilter, search],
    queryFn: () =>
      teamService.listMembers({
        department_id: departmentFilter || undefined,
        search: search || undefined,
      }),
  });

  const members = roleFilter
    ? allMembers.filter((m) => m.role === roleFilter)
    : allMembers;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-ink">Team Directory</h1>
        <p className="text-xs text-ink-muted">
          Departments, employee profiles, task allocations, and real-time workload distribution.
        </p>
      </div>

      {/* Department Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {departments.map((dept) => {
          const active = departmentFilter === dept.id;
          return (
            <button
              key={dept.id}
              type="button"
              onClick={() => setDepartmentFilter(active ? "" : dept.id)}
              className={cn(
                "text-left rounded-lg border p-3.5 transition-colors",
                active
                  ? "border-lavender-400 bg-lavender-50/70"
                  : "border-border bg-surface hover:border-lavender-300"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink truncate">{dept.name}</span>
                <Users className="h-3.5 w-3.5 text-lavender-600 shrink-0" />
              </div>
              <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                {dept.member_count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Role Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or title..."
            className="h-9 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-xs text-ink"
          />
        </div>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Roles</option>
          <option value="super_admin">Super Admin</option>
          <option value="org_admin">Org Admin</option>
          <option value="project_manager">Project Manager</option>
          <option value="team_member">Team Member</option>
        </select>
      </div>

      {/* Directory Table */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Projects</th>
                <th className="px-4 py-3">Tasks (Done / Total)</th>
                <th className="px-4 py-3">Workload</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {members.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => setSelectedMember(m)}
                  className="cursor-pointer hover:bg-canvas/60 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.full_name} src={m.avatar_url} size="sm" />
                      <div>
                        <p className="font-medium text-ink">{m.full_name}</p>
                        <p className="text-xs text-ink-muted">{m.job_title || m.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">
                    {m.department_name || "General"}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-ink-secondary">
                    {m.assigned_projects}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-ink-secondary">
                    {m.completed_tasks} / {m.assigned_tasks} ({m.pending_tasks} pending)
                  </td>
                  <td className="px-4 py-3 w-40">
                    <ProgressBar value={m.workload_pct} showLabel />
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={m.is_active ? "success" : "neutral"}>
                      {m.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Member Profile Modal */}
      <Modal
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.full_name || "Employee Profile"}
        description={selectedMember?.job_title || ""}
        size="sm"
      >
        {selectedMember && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedMember.full_name} size="lg" />
              <div>
                <Badge variant="lavender">{selectedMember.role.replace("_", " ")}</Badge>
                {selectedMember.email && (
                  <p className="mt-1 text-xs text-ink-muted">{selectedMember.email}</p>
                )}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-md border border-border bg-canvas p-3 text-xs">
              <div>
                <dt className="text-ink-muted">Department</dt>
                <dd className="font-medium text-ink">
                  {selectedMember.department_name || "General"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Projects</dt>
                <dd className="font-medium tabular-nums">{selectedMember.assigned_projects}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Completed Tasks</dt>
                <dd className="font-medium tabular-nums">{selectedMember.completed_tasks}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Pending Tasks</dt>
                <dd className="font-medium tabular-nums">{selectedMember.pending_tasks}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
