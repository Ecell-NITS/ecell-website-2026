"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  UsersRound,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

type ApiErrorShape = {
  response?: { data?: { message?: string; error?: string } };
  message?: string;
};

function errorText(err: unknown, fallback: string) {
  const e = err as ApiErrorShape;
  return (
    e?.response?.data?.message ??
    e?.response?.data?.error ??
    e?.message ??
    fallback
  );
}

interface ApiTeam {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  scholarId: string | null;
  teamId: string;
  position: string | null;
  year: string | null;
  department: string | null;
  isActive: boolean;
  createdAt: string;
}

interface MemberForm {
  name: string;
  email: string;
  phone: string;
  scholarId: string;
  department: string;
  year: string;
  position: string;
}

const EMPTY_FORM: MemberForm = {
  name: "",
  email: "",
  phone: "",
  scholarId: "",
  department: "",
  year: "",
  position: "",
};

const POSITIONS = ["Lead", "Co-lead", "Member"];

const DEPT_OPTIONS = [
  ...DEPARTMENTS.map((code) => ({
    value: code,
    label: `${code} — ${DEPARTMENT_LABELS[code]}`,
  })),
  { value: "UNKNOWN", label: "UNKNOWN — Not known" },
];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500";

export default function AdminTeamPage() {
  const { user } = useAuth();
  const isLead = user?.role === "TEAM_LEADER";
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  const [teams, setTeams] = useState<ApiTeam[]>([]);
  const [teamId, setTeamId] = useState<string>("");
  const [teamName, setTeamName] = useState<string>("");

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"true" | "false" | "all">(
    "true",
  );

  const [drawer, setDrawer] = useState<
    { mode: "add" } | { mode: "edit"; member: TeamMember } | null
  >(null);
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Debounce the search box.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Load the team list for the selector (admins only).
  useEffect(() => {
    if (!isAdmin) return;
    const load = async () => {
      try {
        const res = await adminApi.get<{ data?: ApiTeam[] }>(
          "/api/admin/teams",
        );
        const list = (res.data.data ?? []).filter((t) => t.isActive);
        setTeams(list);
        setTeamId((prev) => prev || (list[0]?.id ?? ""));
      } catch (err) {
        toast.error(errorText(err, "Failed to load teams"));
      }
    };
    void load();
  }, [isAdmin]);

  const loadMembers = useCallback(async () => {
    if (!user) return;
    if (isAdmin && !teamId) return;
    setLoading(true);
    try {
      const params: Record<string, string> = { active: activeFilter };
      if (search) params.search = search;
      if (isAdmin) params.teamId = teamId;
      const res = await adminApi.get<{
        team?: { id: string; name: string; slug: string } | null;
        data?: TeamMember[];
      }>("/api/admin/team", { params });
      setMembers(res.data.data ?? []);
      setTeamName(res.data.team?.name ?? "");
    } catch (err) {
      toast.error(errorText(err, "Failed to load team members"));
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, teamId, activeFilter, search]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const selectedTeamName = useMemo(() => {
    if (isLead) return teamName;
    return teams.find((t) => t.id === teamId)?.name ?? teamName;
  }, [isLead, teamName, teams, teamId]);

  const selectedTeamSlug = useMemo(
    () => teams.find((t) => t.id === teamId)?.slug ?? "team",
    [teams, teamId],
  );

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setDrawer({ mode: "add" });
  };

  const openEdit = (member: TeamMember) => {
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone ?? "",
      scholarId: member.scholarId ?? "",
      department: member.department ?? "",
      year: member.year ?? "",
      position: member.position ?? "",
    });
    setDrawer({ mode: "edit", member });
  };

  const handleSubmit = async () => {
    if (!drawer || saving) return;
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        scholarId: form.scholarId.trim(),
        department: form.department,
        year: form.year.trim(),
        position: form.position,
      };

      if (drawer.mode === "add") {
        if (isAdmin) payload.teamId = teamId;
        const res = await adminApi.post<{
          message?: string;
          emailSent?: boolean;
          warning?: string;
        }>("/api/admin/team", payload);
        if (res.data.emailSent === false) {
          toast.error(
            res.data.warning ??
              "Member added, but the welcome email could not be sent.",
          );
        } else {
          toast.success(res.data.message ?? "Member added");
        }
      } else {
        const res = await adminApi.patch<{ message?: string }>(
          `/api/admin/team/${drawer.member.id}`,
          payload,
        );
        toast.success(res.data.message ?? "Member updated");
      }
      setDrawer(null);
      await loadMembers();
    } catch (err) {
      toast.error(
        errorText(
          err,
          drawer.mode === "add"
            ? "Failed to add member"
            : "Failed to update member",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: TeamMember) => {
    if (busyId) return;
    setBusyId(member.id);
    try {
      await adminApi.patch(`/api/admin/team/${member.id}`, {
        isActive: !member.isActive,
      });
      toast.success(
        member.isActive ? "Member set to inactive" : "Member set to active",
      );
      await loadMembers();
    } catch (err) {
      toast.error(errorText(err, "Failed to change status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (member: TeamMember) => {
    if (busyId) return;
    const ok = window.confirm(
      `Remove ${member.name} from the team? The row is kept as inactive.`,
    );
    if (!ok) return;
    setBusyId(member.id);
    try {
      await adminApi.delete(`/api/admin/team/${member.id}`);
      toast.success("Member removed");
      await loadMembers();
    } catch (err) {
      toast.error(errorText(err, "Failed to remove member"));
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await adminApi.get<Blob>("/api/admin/team/export", {
        params: {
          ...(teamId ? { teamId } : {}),
          active: activeFilter,
        },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${selectedTeamSlug}-members.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch (err) {
      toast.error(errorText(err, "Failed to export CSV"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-20 pb-8 sm:px-6 lg:pt-8 xl:px-8 2xl:px-10 2xl:pt-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
                <UsersRound className="h-7 w-7 text-blue-400" />
                Team
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                {isLead
                  ? selectedTeamName
                    ? `You lead ${selectedTeamName}`
                    : "Your team members"
                  : "Pick a team and manage its members."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <>
                  <select
                    aria-label="Select team"
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  >
                    {teams.length === 0 && (
                      <option value="" className="bg-[#0f172a]">
                        Loading teams...
                      </option>
                    )}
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
                  <button
                    type="button"
                    disabled={exporting || !teamId}
                    onClick={() => void handleExport()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-4 w-4" />
                    {exporting ? "Exporting..." : "Export CSV"}
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={isAdmin && !teamId}
                onClick={openAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                Add member
              </button>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                aria-label="Search members"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-xl border border-white/10 bg-[#0f172a] py-2 pr-3 pl-9 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <select
                aria-label="Filter by status"
                value={activeFilter}
                onChange={(e) =>
                  setActiveFilter(e.target.value as "true" | "false" | "all")
                }
                className="rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="true" className="bg-[#0f172a]">
                  Active
                </option>
                <option value="false" className="bg-[#0f172a]">
                  Inactive
                </option>
                <option value="all" className="bg-[#0f172a]">
                  All
                </option>
              </select>
              <span className="text-xs whitespace-nowrap text-gray-400">
                {members.length} member{members.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-white/5 text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Scholar ID</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">Position</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-gray-500"
                    >
                      Loading members...
                    </td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-gray-500"
                    >
                      No members found.
                    </td>
                  </tr>
                ) : (
                  members.map((member) => (
                    <tr key={member.id} className="border-t border-white/5">
                      <td className="px-4 py-3 font-semibold whitespace-nowrap text-white">
                        {member.name}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-gray-300">
                        {member.email}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                        {member.phone ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                        {member.scholarId ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                        {member.department ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                        {member.year ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                        {member.position ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            member.isActive
                              ? "bg-green-500/15 text-green-300"
                              : "bg-gray-500/15 text-gray-400"
                          }`}
                        >
                          {member.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Edit"
                            disabled={busyId === member.id}
                            onClick={() => openEdit(member)}
                            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title={
                              member.isActive ? "Set inactive" : "Set active"
                            }
                            disabled={busyId === member.id}
                            onClick={() => void handleToggleActive(member)}
                            className={`rounded-lg border p-1.5 transition-colors disabled:opacity-40 ${
                              member.isActive
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                                : "border-green-500/30 bg-green-500/10 text-green-300 hover:bg-green-500/20"
                            }`}
                          >
                            {member.isActive ? (
                              <UserX className="h-3.5 w-3.5" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              title="Remove"
                              disabled={
                                busyId === member.id || !member.isActive
                              }
                              onClick={() => void handleRemove(member)}
                              className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add / Edit drawer */}
        {drawer && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
            <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-white/10 bg-[#0f172a] p-6 shadow-2xl">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {drawer.mode === "add" ? "Add member" : "Edit member"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    {drawer.mode === "add"
                      ? `Adds to ${selectedTeamName || "your team"}`
                      : `Editing ${drawer.member.name}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="member-name"
                    className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                  >
                    Name
                  </label>
                  <input
                    id="member-name"
                    className={inputClass}
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Full name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-email"
                    className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                  >
                    Email
                  </label>
                  <input
                    id="member-email"
                    type="email"
                    className={inputClass}
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="name@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="member-phone"
                      className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                    >
                      Phone
                    </label>
                    <input
                      id="member-phone"
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="10 digit number"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="member-scholar"
                      className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                    >
                      Scholar ID
                    </label>
                    <input
                      id="member-scholar"
                      className={inputClass}
                      value={form.scholarId}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          scholarId: e.target.value,
                        }))
                      }
                      placeholder="Scholar ID"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="member-department"
                      className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                    >
                      Department
                    </label>
                    <select
                      id="member-department"
                      className={inputClass}
                      value={form.department}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          department: e.target.value,
                        }))
                      }
                    >
                      <option value="" className="bg-[#0f172a]">
                        Not set
                      </option>
                      {DEPT_OPTIONS.map((dept) => (
                        <option
                          key={dept.value}
                          value={dept.value}
                          className="bg-[#0f172a]"
                        >
                          {dept.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="member-year"
                      className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                    >
                      Year
                    </label>
                    <input
                      id="member-year"
                      className={inputClass}
                      value={form.year}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, year: e.target.value }))
                      }
                      placeholder="2nd Year"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="member-position"
                    className="mb-1 block text-xs tracking-wide text-gray-400 uppercase"
                  >
                    Position
                  </label>
                  <select
                    id="member-position"
                    className={inputClass}
                    value={form.position}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                  >
                    <option value="" className="bg-[#0f172a]">
                      Not set
                    </option>
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos} className="bg-[#0f172a]">
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                {drawer.mode === "add" && (
                  <p className="text-[11px] text-gray-500">
                    A welcome email is sent after the member is added.
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDrawer(null)}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit()}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : drawer.mode === "add"
                      ? "Add member"
                      : "Save changes"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
