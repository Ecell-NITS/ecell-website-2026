/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-floating-promises */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Shield, ShieldOff, Users } from "lucide-react";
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
  createdAt: string;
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
          <span
            className={`inline-block rounded-full border px-3 py-1 text-xs font-bold uppercase ${getRoleBadge(u.role)}`}
          >
            {u.role}
          </span>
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
    [authUser?.id, updatingId, savingDeptId],
  );

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="flex w-full flex-col items-center justify-center px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:pt-8 xl:px-8 2xl:ml-72 2xl:px-10 2xl:pt-10">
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
