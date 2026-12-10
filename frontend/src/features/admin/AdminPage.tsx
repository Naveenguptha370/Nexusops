import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Button, Input, Skeleton, Tabs } from "@/components/common";
import { adminService } from "@/services/adminService";
import { getErrorMessage } from "@/services/api";
import { teamService } from "@/services/teamTimeService";
import { useUIStore } from "@/stores/uiStore";

export default function AdminPage() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [tab, setTab] = useState("users");

  const [deptName, setDeptName] = useState("");
  const [deptDesc, setDeptDesc] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgIndustry, setOrgIndustry] = useState("");
  const [orgDesc, setOrgDesc] = useState("");
  const [auditSearch, setAuditSearch] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => adminService.listUsers(),
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["team-departments"],
    queryFn: () => teamService.listDepartments(),
  });

  const { data: org } = useQuery({
    queryKey: ["admin-organization"],
    queryFn: () => adminService.getOrganization(),
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () => adminService.listAuditLogs(),
  });

  useEffect(() => {
    if (org) {
      setOrgName(org.name);
      setOrgIndustry(org.industry || "");
      setOrgDesc(org.description || "");
    }
  }, [org]);

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { role_name?: string; department_id?: string; is_active?: boolean };
    }) => adminService.updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      addToast({ title: "User access updated", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Update failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const createDeptMutation = useMutation({
    mutationFn: () => adminService.createDepartment(deptName, deptDesc || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-departments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      setDeptName("");
      setDeptDesc("");
      addToast({ title: "Department created", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteDepartment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-departments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      addToast({ title: "Department deleted", variant: "success" });
    },
  });

  const updateOrgMutation = useMutation({
    mutationFn: () =>
      adminService.updateOrganization({
        name: orgName,
        industry: orgIndustry || undefined,
        description: orgDesc || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-organization"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      addToast({ title: "Organization settings saved", variant: "success" });
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-ink">Admin Console</h1>
        <p className="text-xs text-ink-muted">
          Manage users, RBAC roles, departments, organization settings, and security audit trails.
        </p>
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "users", label: "Users & Roles", count: users.length },
          { id: "departments", label: "Departments", count: departments.length },
          { id: "organization", label: "Organization Settings" },
          { id: "audit", label: "Audit Logs", count: auditLogs.length },
        ]}
      />

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : tab === "users" ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Department</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-ink">{u.full_name}</p>
                    <p className="text-ink-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      aria-label={`Role for ${u.full_name}`}
                      value={u.role}
                      onChange={(e) =>
                        updateUserMutation.mutate({
                          id: u.id,
                          payload: { role_name: e.target.value },
                        })
                      }
                      className="h-8 rounded border border-border bg-surface px-2 text-xs text-ink"
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="org_admin">Org Admin</option>
                      <option value="project_manager">Project Manager</option>
                      <option value="team_member">Team Member</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      aria-label={`Department for ${u.full_name}`}
                      value={u.department_id || ""}
                      onChange={(e) =>
                        updateUserMutation.mutate({
                          id: u.id,
                          payload: { department_id: e.target.value },
                        })
                      }
                      className="h-8 rounded border border-border bg-surface px-2 text-xs text-ink"
                    >
                      <option value="">Unassigned</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={u.is_active ? "success" : "danger"}>
                      {u.is_active ? "Active" : "Suspended"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateUserMutation.mutate({
                          id: u.id,
                          payload: { is_active: !u.is_active },
                        })
                      }
                    >
                      {u.is_active ? "Suspend" : "Activate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === "departments" ? (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (deptName.trim()) createDeptMutation.mutate();
            }}
            className="flex flex-wrap items-end gap-2.5 rounded-lg border border-border bg-surface p-4"
          >
            <div className="w-56">
              <Input
                label="Department Name"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Security Operations"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <Input
                label="Description"
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              leftIcon={<Plus className="h-4 w-4" />}
              loading={createDeptMutation.isPending}
            >
              Add Department
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface divide-y divide-border">
            {departments.map((d) => (
              <div key={d.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{d.name}</p>
                  <p className="text-xs text-ink-muted">
                    {d.description || "No description"} · {d.member_count} members
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDeptMutation.mutate(d.id)}
                  className="rounded p-1.5 text-ink-muted hover:bg-status-danger-bg hover:text-status-danger"
                  aria-label={`Delete ${d.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "organization" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateOrgMutation.mutate();
          }}
          className="max-w-xl rounded-lg border border-border bg-surface p-5 space-y-4"
        >
          <Input
            label="Organization Name"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
          />
          <Input
            label="Industry"
            value={orgIndustry}
            onChange={(e) => setOrgIndustry(e.target.value)}
          />
          <Input
            label="Description"
            value={orgDesc}
            onChange={(e) => setOrgDesc(e.target.value)}
          />
          <Button type="submit" loading={updateOrgMutation.isPending}>
            Save Settings
          </Button>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="max-w-xs">
            <Input
              placeholder="Filter audit logs by action or actor..."
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Resource</th>
                  <th className="px-4 py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {auditLogs
                  .filter((log) => {
                    if (!auditSearch.trim()) return true;
                    const q = auditSearch.toLowerCase();
                    return (
                      log.action.toLowerCase().includes(q) ||
                      (log.actor_name || "").toLowerCase().includes(q)
                    );
                  })
                  .map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 font-medium text-ink">
                        {log.actor_name || "System"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-lavender-700">{log.action}</td>
                      <td className="px-4 py-2.5 text-ink-secondary">{log.resource_type}</td>
                      <td className="px-4 py-2.5 tabular-nums text-ink-muted">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
