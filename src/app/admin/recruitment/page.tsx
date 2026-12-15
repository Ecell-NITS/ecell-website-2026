"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Code2, Users, Filter } from "lucide-react";
import api from "@/lib/api";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";

interface Application {
  id: string;
  name: string;
  email: string;
  scholarId: string;
  whatsappNumber?: string;
  type: "TECH" | "OTHER";
  status: "DRAFT" | "SUBMITTED";
  techDomain?: string;
  teamSelection?: string[];
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    picture?: string;
  } | null;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function AdminRecruitmentPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{
        data: { applications: Application[]; pagination: Pagination };
      }>("/api/recruitment/admin/applications?page=1&limit=10000");
      setApplications(res.data.data.applications);
      setTotal(res.data.data.pagination.total);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const msg =
        e?.response?.data?.message ??
        e?.response?.data?.error ??
        e?.message ??
        "Failed to load applications. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (filterType && app.type !== filterType) return false;
      if (filterStatus && app.status !== filterStatus) return false;
      if (teamFilter !== "ALL") {
        if (app.type === "TECH") {
          if (app.techDomain !== teamFilter) return false;
        } else if (!app.teamSelection?.includes(teamFilter)) {
          return false;
        }
      }
      return true;
    });
  }, [applications, filterType, filterStatus, teamFilter]);

  const typeLabel = (app: Application) =>
    app.type === "TECH"
      ? `Tech${app.techDomain ? ` — ${app.techDomain}` : ""}`
      : app.teamSelection?.length
        ? app.teamSelection.join(", ")
        : "Other";

  const columns = useMemo<DataTableColumn<Application>[]>(
    () => [
      {
        id: "applicant",
        header: "Applicant",
        value: (app) => `${app.name} ${app.email}`,
        render: (app) => (
          <div>
            <p className="font-medium text-white">{app.name}</p>
            <p className="text-xs text-gray-500">{app.email}</p>
          </div>
        ),
      },
      {
        id: "scholarId",
        header: "Scholar ID",
        value: (app) => app.scholarId,
        render: (app) => <span className="text-gray-400">{app.scholarId}</span>,
      },
      {
        id: "type",
        header: "Type",
        value: (app) => typeLabel(app),
        render: (app) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              app.type === "TECH"
                ? "bg-blue-500/10 text-blue-400"
                : "bg-purple-500/10 text-purple-400"
            }`}
          >
            {app.type === "TECH" ? (
              <Code2 className="h-3 w-3" />
            ) : (
              <Users className="h-3 w-3" />
            )}
            {typeLabel(app)}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        value: (app) => app.status,
        render: (app) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              app.status === "SUBMITTED"
                ? "bg-green-500/10 text-green-400"
                : "bg-amber-500/10 text-amber-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                app.status === "SUBMITTED" ? "bg-green-400" : "bg-amber-400"
              }`}
            />
            {app.status}
          </span>
        ),
      },
      {
        id: "createdAt",
        header: "Date",
        value: (app) => app.createdAt,
        render: (app) => (
          <span className="text-xs whitespace-nowrap text-gray-500">
            {new Date(app.createdAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        render: (app) => (
          <Link
            href={`/admin/recruitment/${app.id}`}
            className="inline-flex items-center gap-1 text-xs whitespace-nowrap text-blue-400 hover:text-blue-300"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Link>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="w-full px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:pt-8 xl:px-8 2xl:ml-72 2xl:px-10 2xl:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-7xl space-y-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">
                Recruitment Applications
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                {total} total applications
              </p>
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={filteredApplications}
            getRowId={(app) => app.id}
            loading={loading}
            error={error}
            searchPlaceholder="Search by name, email, or scholar ID..."
            emptyMessage="No applications found"
            exportFileName={`recruitment_${teamFilter.replace(/ /g, "_")}.csv`}
            initialPageSize={20}
            toolbar={
              <>
                <div className="relative">
                  <Filter className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
                  <select
                    aria-label="Filter by type"
                    className="appearance-none rounded-xl border border-white/10 bg-[#0f172a] py-2 pr-4 pl-9 text-xs text-white outline-none focus:border-blue-500"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <option value="">All Types</option>
                    <option value="TECH">Tech</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <select
                  aria-label="Filter by status"
                  className="appearance-none rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="SUBMITTED">Submitted</option>
                  <option value="DRAFT">Draft</option>
                </select>

                <select
                  aria-label="Filter by team"
                  className="rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                >
                  <option value="ALL">All Teams</option>
                  <optgroup label="Tech Domains">
                    <option value="WEB">Full-Stack Engineering</option>
                    <option value="AI">AI/ML</option>
                    <option value="UIUX">UI/UX</option>
                  </optgroup>
                  <optgroup label="Other Teams">
                    <option value="Marketing Team">Marketing Team</option>
                    <option value="Design Team">Design Team</option>
                    <option value="Videography Team">Videography Team</option>
                    <option value="Publicity Team">Publicity Team</option>
                    <option value="Content Team">Content Team</option>
                    <option value="Curation X Startup Team">
                      Curation X Startup Team
                    </option>
                    <option value="Event Management Team">
                      Event Management Team
                    </option>
                    <option value="Collaboration and Outreach Team">
                      Collaboration and Outreach Team
                    </option>
                  </optgroup>
                </select>
              </>
            }
          />
        </motion.div>
      </main>
    </div>
  );
}
