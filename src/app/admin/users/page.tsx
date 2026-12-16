/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-floating-promises */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Crown, Shield, ShieldOff, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

import api from "@/lib/axios";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

// The backend sends { error } for 401/403 and { message } for other errors.
type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string | null;
  teamId?: string | null;
  ledTeam?: { id: string; name: string; slug: string } | null;
  createdAt: string;
}

interface ApiTeam {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export default function AdminUsersPage() {
  const { user: authUser, loading: isLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [savingDeptId, setSavingDeptId] = useState<string | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [roleDialog, setRoleDialog] = useState<{
    user: ApiUser;
    targetRole: "ADMIN" | "CLIENT";
  } | null>(null);
  const [teams, setTeams] = useState<ApiTeam[]>([]);
  const [leadDialog, setLeadDialog] = useState<{
    user: ApiUser;
    teamId: string;
  } | null>(null);
  const [savingLead, setSavingLead] = useState(false);

  const isSuperAdmin = authUser?.role === "SUPERADMIN";

  // Redirect if not admin/superadmin
  useEffect(() => {
    if (
      !isLoading &&
      (!authUser ||
        (authUser.role !== "ADMIN" && authUser.role !== "SUPERADMIN"))
    ) {
      toast.error("Access denied. Admin privileges required.");
      router.push("/dashboard");
    }
  }, [isLoading, authUser, router]);

  // Fetch all users
  useEffect(() => {
    if (!authUser) return;
    const fetchUsers = async () => {
      try {
        const { data } = await api.get("/admin/users");
        setUsers(data.data ?? []);
      } catch (err: unknown) {
        toast.error(errorText(err, "Failed to load users"));
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [authUser]);

  // Teams for the lead picker (SUPERADMIN only).
  useEffect(() => {
    if (!isSuperAdmin) return;
    const loadTeams = async () => {
      try {
        const { data } = await api.get<{ data?: ApiTeam[] }>("/admin/teams");
        setTeams((data.data ?? []).filter((team) => team.isActive));
      } catch {
        // Picker stays empty if the list fails. The API call will report it.
      }
    };
    void loadTeams();
  }, [isSuperAdmin]);

  const handleMakeLead = async () => {
    if (!leadDialog?.teamId) return;
    const { user, teamId } = leadDialog;
    setSavingLead(true);
    try {
      const { data } = await api.put<{
        message?: string;
        data?: {
          role: string;
          teamId: string;
          ledTeam?: { id: string; name: string; slug: string } | null;
        };
      }>(`/admin/make-team-lead/${user.id}`, { teamId });
      const updated = data.data;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                role: updated?.role ?? "TEAM_LEADER",
                teamId: updated?.teamId ?? teamId,
                ledTeam: updated?.ledTeam ?? u.ledTeam,
              }
            : u,
        ),
      );
      toast.success(
        data.message ?? "User is now a team lead. They must log in again.",
      );
      setLeadDialog(null);
    } catch (err: unknown) {
      toast.error(errorText(err, "Failed to make team lead"));
    } finally {
      setSavingLead(false);
    }
  };

  const handleRoleChange = async () => {
    if (!roleDialog) return;
    const { user, targetRole } = roleDialog;
    setUpdatingId(user.id);
    try {
      await api.put(
        targetRole === "ADMIN"
          ? `/admin/make-admin/${user.id}`
          : `/admin/make-client/${user.id}`,
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: targetRole } : u)),
      );
      toast.success(
        targetRole === "ADMIN"
          ? "User promoted to Admin! 🛡️"
          : "User demoted to Client",
      );
      setRoleDialog(null);
    } catch (err: unknown) {
      toast.error(errorText(err, "Failed to update role"));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDepartmentChange = async (user: ApiUser, value: string) => {
    setSavingDeptId(user.id);
    try {
      const { data } = await api.patch<{
        data?: { department?: string | null };
      }>(`/admin/users/${user.id}/department`, { department: value });
      const saved = data.data?.department ?? (value || null);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, department: saved } : u)),
      );
      toast.success(
        saved ? `Department set to ${saved}` : "Department cleared",
      );
    } catch (err: unknown) {
      toast.error(errorText(err, "Failed to update department"));
    } finally {
      setSavingDeptId(null);
    }
  };

  const visibleUsers = useMemo(() => {
    if (departmentFilter === "ALL") return users;
    if (departmentFilter === "NEEDS") {
      return users.filter((u) => !u.department || u.department === "UNKNOWN");
    }
    return users.filter((u) => u.department === departmentFilter);
  }, [users, departmentFilter]);

  const needsDepartmentCount = useMemo(
    () =>
      users.filter((u) => !u.department || u.department === "UNKNOWN").length,
    [users],
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "SUPERADMIN":
        return "bg-red-500/20 text-red-400 border-red-500/30";
      case "ADMIN":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "TEAM_LEADER":
        return "bg-purple-500/20 text-purple-300 border-purple-500/30";
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  const columns = useMemo<DataTableColumn<ApiUser>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (u) => u.name ?? "",
        render: (u) => (
          <p className="font-semibold text-white">{u.name ?? "—"}</p>
        ),
      },
      {
        id: "email",
        header: "Email",
        value: (u) => u.email,
        render: (u) => (
          <p className="truncate text-sm text-gray-400">{u.email}</p>
        ),
      },
      {
        id: "role",
        header: "Role",
        value: (u) => u.role,
        render: (u) => (
          <div>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs font-bold uppercase ${getRoleBadge(u.role)}`}
            >
              {u.role === "TEAM_LEADER" ? "Team Lead" : u.role}
            </span>
            {u.role === "TEAM_LEADER" && u.ledTeam?.name && (
              <p className="mt-1 text-[11px] text-gray-400">{u.ledTeam.name}</p>
            )}
          </div>
        ),
      },
      {
        id: "department",
        header: "Department",
        value: (u) => u.department ?? "",
        render: (u) => {
          const current = u.department ?? "";
          return (
            <select
              aria-label={`Department for ${u.name ?? u.email}`}
              value={current}
              disabled={savingDeptId === u.id}
              onChange={(e) => void handleDepartmentChange(u, e.target.value)}
              className={`min-w-[150px] rounded-lg border px-2 py-1.5 text-xs transition-colors outline-none disabled:opacity-50 ${
                current
                  ? "border-white/10 bg-white/5 text-white"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              <option value="" className="bg-[#0f172a] text-white">
                Needs department
              </option>
              {DEPARTMENTS.map((code) => (
                <option
                  key={code}
                  value={code}
                  className="bg-[#0f172a] text-white"
                >
                  {code} — {DEPARTMENT_LABELS[code]}
                </option>
              ))}
            </select>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        headerClassName: "text-right",
        className: "text-right",
        render: (u) => (
          <div className="flex items-center justify-end gap-2">
            {u.role === "SUPERADMIN" ? (
              <span className="text-xs text-gray-500 italic">Protected</span>
            ) : u.id === String(authUser?.id) ? (
              <span className="text-xs text-gray-500 italic">You</span>
            ) : (
              <>
                {isSuperAdmin && u.role === "CLIENT" && (
                  <button
                    onClick={() =>
                      setLeadDialog({
                        user: u,
                        teamId: u.teamId ?? "",
                      })
                    }
                    disabled={updatingId === u.id || savingLead}
                    className="flex items-center gap-1.5 rounded-lg bg-purple-600/20 px-3 py-1.5 text-xs font-semibold text-purple-300 transition-all hover:bg-purple-600/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Crown size={14} />
                    <span>Make Lead</span>
                  </button>
                )}

                {u.role !== "ADMIN" && (
                  <button
                    onClick={() =>
                      setRoleDialog({ user: u, targetRole: "ADMIN" })
                    }
                    disabled={updatingId === u.id}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600/20 px-3 py-1.5 text-xs font-semibold text-blue-400 transition-all hover:bg-blue-600/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingId === u.id ? (
                      <div className="h-3 w-3 animate-spin rounded-full border border-blue-400/30 border-t-blue-400" />
                    ) : (
                      <Shield size={14} />
                    )}
                    <span>Make Admin</span>
                  </button>
                )}

                {u.role !== "CLIENT" && (
                  <button
                    onClick={() =>
                      setRoleDialog({ user: u, targetRole: "CLIENT" })
                    }
                    disabled={updatingId === u.id}
                    className="flex items-center gap-1.5 rounded-lg bg-gray-600/20 px-3 py-1.5 text-xs font-semibold text-gray-400 transition-all hover:bg-gray-600/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingId === u.id ? (
                      <div className="h-3 w-3 animate-spin rounded-full border border-gray-400/30 border-t-gray-400" />
                    ) : (
                      <ShieldOff size={14} />
                    )}
                    <span>Make Client</span>
                  </button>
                )}
              </>
            )}
          </div>
        ),
      },
    ],
    [authUser?.id, isSuperAdmin, updatingId, savingDeptId, savingLead],
  );

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="admin-main flex min-w-0 flex-1 flex-col items-center justify-center px-4 pt-20 pb-8 sm:px-6 lg:pt-8 xl:px-8 2xl:px-10 2xl:pt-10">
        {/* Header */}
        <div className="mb-6 w-full max-w-6xl">
          <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
            <Users className="text-blue-400" />
            User Management
          </h1>
          <p className="mt-1 text-white/60">{users.length} total users</p>
        </div>

        <div className="w-full max-w-6xl">
          <DataTable
            columns={columns}
            rows={visibleUsers}
            getRowId={(u) => u.id}
            loading={loading}
            searchPlaceholder="Search users..."
            emptyMessage="No users found."
            exportFileName="users.csv"
            toolbar={
              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-blue-500/40"
              >
                <option value="ALL" className="bg-[#0f172a]">
                  All departments
                </option>
                <option value="NEEDS" className="bg-[#0f172a]">
                  Needs department ({needsDepartmentCount})
                </option>
                {DEPARTMENTS.map((code) => (
                  <option key={code} value={code} className="bg-[#0f172a]">
                    {code} — {DEPARTMENT_LABELS[code]}
                  </option>
                ))}
              </select>
            }
          />
        </div>

        {leadDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0f172a] p-6 text-white shadow-2xl">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Crown size={18} className="text-purple-300" />
                Make team lead
              </h2>
              <p className="mt-2 text-sm text-gray-400">
                Pick the team for{" "}
                <span className="font-semibold text-white">
                  {leadDialog.user.name ?? leadDialog.user.email}
                </span>
                . Their role becomes Team Lead. They must log in again.
              </p>
              <label
                htmlFor="lead-team"
                className="mt-4 mb-1 block text-xs tracking-wide text-gray-400 uppercase"
              >
                Team
              </label>
              <select
                id="lead-team"
                value={leadDialog.teamId}
                onChange={(e) =>
                  setLeadDialog({ ...leadDialog, teamId: e.target.value })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-blue-500/40"
              >
                <option value="" className="bg-[#0f172a]">
                  Select a team
                </option>
                {teams.map((team) => (
                  <option
                    key={team.id}
                    value={team.id}
                    className="bg-[#0f172a]"
                  >
                    {team.name}
                  </option>
                ))}
              </select>
              {teams.length === 0 && (
                <p className="mt-2 text-xs text-amber-300">
                  No active teams loaded. Check the backend teams list.
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={savingLead}
                  onClick={() => setLeadDialog(null)}
                  className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingLead || !leadDialog.teamId}
                  onClick={() => void handleMakeLead()}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingLead ? "Saving..." : "Make team lead"}
                </button>
              </div>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={roleDialog !== null}
          title={
            roleDialog?.targetRole === "ADMIN"
              ? "Promote to Admin"
              : "Demote to Client"
          }
          message={
            roleDialog ? (
              <>
                Are you sure you want to{" "}
                {roleDialog.targetRole === "ADMIN" ? "promote" : "demote"}{" "}
                <span className="font-semibold text-white">
                  {roleDialog.user.name ?? roleDialog.user.email}
                </span>{" "}
                from{" "}
                <span className="font-semibold text-white">
                  {roleDialog.user.role}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-white">
                  {roleDialog.targetRole}
                </span>
                ? This will change the user&apos;s permissions.
              </>
            ) : (
              ""
            )
          }
          confirmLabel={
            roleDialog?.targetRole === "ADMIN" ? "Yes, Promote" : "Yes, Demote"
          }
          variant={roleDialog?.targetRole === "ADMIN" ? "primary" : "warning"}
          loading={updatingId !== null}
          onConfirm={() => void handleRoleChange()}
          onCancel={() => {
            if (updatingId === null) setRoleDialog(null);
          }}
        />
      </main>
    </div>
  );
}
