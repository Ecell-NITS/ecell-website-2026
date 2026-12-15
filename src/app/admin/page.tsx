/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Users,
  Mail,
  UserCog,
  MessageSquare,
  ClipboardList,
  Star,
  Download,
  RefreshCw,
  TrendingUp,
  Building2,
  Calendar,
  AlertTriangle,
  Home,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";
import { DEPARTMENT_LABELS } from "@/lib/departments";

/* ================= TYPES ================= */

interface Totals {
  users: number;
  newsletter: number;
  teamMembers: number;
  queries: number;
  unreadQueries: number;
  applications: number;
  feedback: number;
}
interface DomainCount {
  domain: string;
  count: number;
}
interface RoleCount {
  role: string;
  count: number;
}
interface DeptCount {
  department: string;
  count: number;
}
interface SignupPoint {
  date: string;
  count: number;
}
interface Recruitment {
  draft: number;
  submitted: number;
  tech: number;
  other: number;
  byDomain: { domain: string; count: number }[];
  byTeam: { team: string; count: number }[];
  byDepartment: { department: string; count: number }[];
}
interface EventRow {
  event: string;
  teams: number;
  people: number;
}
interface QueriesInfo {
  read: number;
  unread: number;
  last7d: number;
}
interface FeedbackInfo {
  averageRating: number;
  byRating: { rating: number; count: number }[];
  sentiment: { sentiment: string; count: number }[];
}
interface EmailsInfo {
  campaigns: number;
  sent: number;
  failed: number;
}
interface AnalyticsData {
  totals: Totals;
  usersByDomain: DomainCount[];
  usersByRole: RoleCount[];
  usersByDepartment: DeptCount[];
  contactsByDepartment: DeptCount[];
  signups: SignupPoint[];
  recruitment: Recruitment;
  events: EventRow[];
  queries: QueriesInfo;
  feedback: FeedbackInfo;
  emails: EmailsInfo;
}

type Range = "7d" | "30d" | "90d";

const RANGE_LABELS: Record<Range, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

const CHART_COLORS = [
  "#3b82f6",
  "#06b6d4",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#84cc16",
];

/* ================= SMALL COMPONENTS ================= */

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-blue-500" />
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="mb-2 flex items-center gap-2 text-white/60">
        <span className={accent}>{icon}</span>
        <span className="text-xs font-medium tracking-wide uppercase">
          {label}
        </span>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-6 mb-3 text-lg font-semibold text-white">{children}</h2>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-white/40">{text}</p>;
}

/* ---------- Line chart (signups) ---------- */
function SignupLineChart({ data }: { data: SignupPoint[] }) {
  const width = 600;
  const height = 200;
  const pad = 30;
  const max = Math.max(1, ...data.map((d) => d.count));
  const n = data.length || 1;
  const stepX = (width - pad * 2) / Math.max(1, n - 1);
  const points = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = height - pad - (d.count / max) * (height - pad * 2);
    return { x, y, d };
  });
  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
    .join(" ");
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full">
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke="rgba(255,255,255,0.15)"
        />
        <line
          x1={pad}
          y1={pad}
          x2={pad}
          y2={height - pad}
          stroke="rgba(255,255,255,0.15)"
        />
        <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth={2} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3} fill="#3b82f6" />
        ))}
        {data.length > 0 && (
          <>
            <text
              x={pad}
              y={height - 8}
              fontSize={10}
              fill="rgba(255,255,255,0.5)"
            >
              {data[0]!.date}
            </text>
            <text
              x={width - pad}
              y={height - 8}
              fontSize={10}
              fill="rgba(255,255,255,0.5)"
              textAnchor="end"
            >
              {data[data.length - 1]!.date}
            </text>
            <text
              x={pad - 6}
              y={pad + 4}
              fontSize={10}
              fill="rgba(255,255,255,0.5)"
              textAnchor="end"
            >
              {max}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

/* ---------- Donut ---------- */
function DonutChart({ items }: { items: { label: string; count: number }[] }) {
  const total = items.reduce((s, i) => s + i.count, 0);
  const size = 160;
  const r = 60;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={20}
        />
        {items.map((item, i) => {
          if (total === 0) return null;
          const frac = item.count / total;
          const dash = frac * circumference;
          const gap = circumference - dash;
          const seg = (
            <circle
              key={item.label}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={20}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          );
          offset += dash;
          return seg;
        })}
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={16}
          fill="white"
          fontWeight="bold"
        >
          {total}
        </text>
      </svg>
      <div className="flex flex-wrap gap-2 text-xs">
        {items.map((item, i) => (
          <div key={item.label} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            <span className="text-white/70">
              {item.label} ({item.count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Vertical bar chart ---------- */
function BarChart({
  items,
  maxOverride,
}: {
  items: { label: string; value: number }[];
  maxOverride?: number;
}) {
  const max = maxOverride ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div
      className="flex items-end gap-2 overflow-x-auto py-2"
      style={{ minHeight: 140 }}
    >
      {items.map((item, i) => {
        const h = (item.value / max) * 100;
        return (
          <div
            key={item.label}
            className="flex min-w-[44px] flex-col items-center gap-1"
          >
            <span className="text-xs text-white/70">{item.value}</span>
            <div
              className="w-8 rounded-t-md"
              style={{
                height: `${Math.max(2, h)}px`,
                background: CHART_COLORS[i % CHART_COLORS.length],
              }}
            />
            <span
              className="max-w-[60px] truncate text-[10px] text-white/50"
              title={item.label}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Horizontal bar list ---------- */
function HorizontalBars({
  items,
}: {
  items: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={item.label} className="flex items-center gap-2">
          <span
            className="w-32 truncate text-xs text-white/70"
            title={item.label}
          >
            {item.label}
          </span>
          <div className="relative h-4 flex-1 rounded bg-white/5">
            <div
              className="h-4 rounded"
              style={{
                width: `${(item.value / max) * 100}%`,
                background: CHART_COLORS[i % CHART_COLORS.length],
              }}
            />
          </div>
          <span className="w-8 text-right text-xs text-white/70">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ================= PAGE ================= */

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    if (
      !authLoading &&
      (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN"))
    ) {
      toast.error("Access denied. Admin privileges required.");
      router.push("/dashboard");
    }
  }, [authLoading, user, router]);

  const fetchData = async (r: Range) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ status: string; data: AnalyticsData }>(
        "/api/admin/analytics",
        { params: { range: r } },
      );
      setData(res.data.data);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Failed to load analytics";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void fetchData(range);
  }, [user, range]);

  const handleExport = async (type: "users" | "applications" | "team") => {
    setExporting(type);
    try {
      const res = await adminApi.get("/api/admin/analytics/export", {
        params: { type },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Export failed";
      toast.error(msg);
    } finally {
      setExporting(null);
    }
  };

  const usersWithoutDept = useMemo(() => {
    if (!data) return 0;
    const u = data.usersByDepartment.find((d) => d.department === "UNKNOWN");
    return u?.count ?? 0;
  }, [data]);

  if (authLoading) return null;

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="flex w-full flex-col px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:pt-8 xl:px-8 2xl:ml-72 2xl:px-10 2xl:pt-10">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
              <TrendingUp className="text-blue-400" />
              Analytics Dashboard
            </h1>
            <p className="mt-1 text-white/60">Platform overview and insights</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-white/5 p-1">
              {(["7d", "30d", "90d"] as Range[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    range === r
                      ? "bg-blue-600 text-white"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
            <button
              onClick={() => void fetchData(range)}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:text-white disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading && !data && <Spinner />}

        {error && !data && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <KpiCard
                icon={<Users size={18} />}
                label="Users"
                value={data.totals.users}
                accent="text-blue-400"
              />
              <KpiCard
                icon={<Mail size={18} />}
                label="Newsletter"
                value={data.totals.newsletter}
                accent="text-cyan-400"
              />
              <KpiCard
                icon={<UserCog size={18} />}
                label="Team Members"
                value={data.totals.teamMembers}
                accent="text-green-400"
              />
              <KpiCard
                icon={<MessageSquare size={18} />}
                label="Unread Queries"
                value={data.totals.unreadQueries}
                accent="text-amber-400"
              />
              <KpiCard
                icon={<ClipboardList size={18} />}
                label="Applications"
                value={data.totals.applications}
                accent="text-orange-400"
              />
              <KpiCard
                icon={<Star size={18} />}
                label="Avg Rating"
                value={data.feedback.averageRating}
                accent="text-yellow-400"
              />
            </div>

            {/* Signups */}
            <SectionTitle>Signups ({RANGE_LABELS[range]})</SectionTitle>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              {data.signups.length === 0 ? (
                <EmptyNote text="No signup data." />
              ) : (
                <SignupLineChart data={data.signups} />
              )}
            </div>

            {/* Two column: domain donut + department bars */}
            <div className="mt-2 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  Users by email domain
                </h3>
                {data.usersByDomain.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <DonutChart
                    items={data.usersByDomain.map((d) => ({
                      label: d.domain || "(none)",
                      count: d.count,
                    }))}
                  />
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  Users by department
                </h3>
                {data.usersByDepartment.every((d) => d.count === 0) ? (
                  <EmptyNote text="No data." />
                ) : (
                  <BarChart
                    items={data.usersByDepartment.map((d) => ({
                      label: d.department,
                      value: d.count,
                    }))}
                  />
                )}
              </div>
            </div>

            {/* Recruitment */}
            <SectionTitle>Recruitment</SectionTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <KpiCard
                icon={<ClipboardList size={18} />}
                label="Draft"
                value={data.recruitment.draft}
                accent="text-gray-400"
              />
              <KpiCard
                icon={<ClipboardList size={18} />}
                label="Submitted"
                value={data.recruitment.submitted}
                accent="text-green-400"
              />
              <KpiCard
                icon={<ClipboardList size={18} />}
                label="Tech"
                value={data.recruitment.tech}
                accent="text-blue-400"
              />
              <KpiCard
                icon={<ClipboardList size={18} />}
                label="Other"
                value={data.recruitment.other}
                accent="text-purple-400"
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  By tech domain
                </h3>
                {data.recruitment.byDomain.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <HorizontalBars
                    items={data.recruitment.byDomain.map((d) => ({
                      label: d.domain,
                      value: d.count,
                    }))}
                  />
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  By team selection
                </h3>
                {data.recruitment.byTeam.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <HorizontalBars
                    items={data.recruitment.byTeam.map((d) => ({
                      label: d.team,
                      value: d.count,
                    }))}
                  />
                )}
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <h3 className="mb-3 text-sm font-semibold text-white/80">
                Applications by department
              </h3>
              {data.recruitment.byDepartment.every((d) => d.count === 0) ? (
                <EmptyNote text="No data." />
              ) : (
                <BarChart
                  items={data.recruitment.byDepartment.map((d) => ({
                    label: d.department,
                    value: d.count,
                  }))}
                />
              )}
            </div>

            {/* Events */}
            <SectionTitle>Events</SectionTitle>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              {data.events.length === 0 ? (
                <EmptyNote text="No data." />
              ) : (
                <div className="space-y-3">
                  {data.events.map((e) => (
                    <div
                      key={e.event}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2"
                    >
                      <span className="text-sm font-medium text-white">
                        {e.event}
                      </span>
                      <div className="flex gap-4 text-xs text-white/60">
                        <span>Teams: {e.teams}</span>
                        <span>People: {e.people}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Queries */}
            <SectionTitle>Queries</SectionTitle>
            <div className="grid grid-cols-3 gap-3">
              <KpiCard
                icon={<MessageSquare size={18} />}
                label="Read"
                value={data.queries.read}
                accent="text-green-400"
              />
              <KpiCard
                icon={<MessageSquare size={18} />}
                label="Unread"
                value={data.queries.unread}
                accent="text-amber-400"
              />
              <KpiCard
                icon={<MessageSquare size={18} />}
                label="Last 7 days"
                value={data.queries.last7d}
                accent="text-blue-400"
              />
            </div>

            {/* Feedback */}
            <SectionTitle>Feedback</SectionTitle>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  Rating distribution
                </h3>
                {data.feedback.byRating.every((r) => r.count === 0) ? (
                  <EmptyNote text="No data." />
                ) : (
                  <BarChart
                    items={data.feedback.byRating.map((r) => ({
                      label: String(r.rating),
                      value: r.count,
                    }))}
                  />
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white/80">
                  Sentiment
                </h3>
                {data.feedback.sentiment.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <HorizontalBars
                    items={data.feedback.sentiment.map((s) => ({
                      label: s.sentiment,
                      value: s.count,
                    }))}
                  />
                )}
              </div>
            </div>

            {/* Emails */}
            <SectionTitle>Emails</SectionTitle>
            <div className="grid grid-cols-3 gap-3">
              <KpiCard
                icon={<Mail size={18} />}
                label="Campaigns"
                value={data.emails.campaigns}
                accent="text-blue-400"
              />
              <KpiCard
                icon={<Mail size={18} />}
                label="Sent"
                value={data.emails.sent}
                accent="text-green-400"
              />
              <KpiCard
                icon={<Mail size={18} />}
                label="Failed"
                value={data.emails.failed}
                accent="text-red-400"
              />
            </div>

            {/* Contacts by department table */}
            <SectionTitle>Contacts by department (unique emails)</SectionTitle>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-white/50">
                    <th className="py-2">Department</th>
                    <th className="py-2 text-right">Contacts</th>
                  </tr>
                </thead>
                <tbody>
                  {data.contactsByDepartment.map((d) => (
                    <tr key={d.department} className="border-b border-white/5">
                      <td className="py-2 text-white/80">
                        {DEPARTMENT_LABELS[
                          d.department as keyof typeof DEPARTMENT_LABELS
                        ] ?? d.department}{" "}
                        ({d.department})
                      </td>
                      <td className="py-2 text-right text-white">{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Roles */}
            <SectionTitle>Users by role</SectionTitle>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="flex flex-wrap gap-3">
                {data.usersByRole.map((r) => (
                  <div
                    key={r.role}
                    className="rounded-lg bg-white/5 px-3 py-2 text-sm"
                  >
                    <span className="text-white/60">{r.role}: </span>
                    <span className="font-semibold text-white">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Needs attention */}
            <SectionTitle>Needs attention</SectionTitle>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <ul className="space-y-2 text-sm">
                {data.queries.unread > 0 && (
                  <li className="flex items-center gap-2 text-amber-300">
                    <AlertTriangle size={14} /> {data.queries.unread} unread
                    queries
                  </li>
                )}
                {data.recruitment.draft > 0 && (
                  <li className="flex items-center gap-2 text-amber-300">
                    <AlertTriangle size={14} /> {data.recruitment.draft} draft
                    applications
                  </li>
                )}
                {data.emails.failed > 0 && (
                  <li className="flex items-center gap-2 text-red-300">
                    <AlertTriangle size={14} /> {data.emails.failed} failed
                    emails
                  </li>
                )}
                {usersWithoutDept > 0 && (
                  <li className="flex items-center gap-2 text-amber-300">
                    <AlertTriangle size={14} /> {usersWithoutDept} users without
                    department
                  </li>
                )}
                {data.queries.unread === 0 &&
                  data.recruitment.draft === 0 &&
                  data.emails.failed === 0 &&
                  usersWithoutDept === 0 && (
                    <li className="text-green-400">
                      All clear. Nothing needs attention.
                    </li>
                  )}
              </ul>
            </div>

            {/* Exports */}
            <SectionTitle>Export data</SectionTitle>
            <div className="flex flex-wrap gap-3">
              {(["users", "applications", "team"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => void handleExport(t)}
                  disabled={exporting === t}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                  <Download size={16} />
                  {exporting === t ? "Exporting..." : `Export ${t}.csv`}
                </button>
              ))}
            </div>

            {/* Quick links (kept) */}
            <SectionTitle>Quick links</SectionTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "Users",
                  href: "/admin/users",
                  icon: <Users size={18} />,
                },
                {
                  label: "Blogs",
                  href: "/admin/blogs",
                  icon: <Calendar size={18} />,
                },
                {
                  label: "Messages",
                  href: "/admin/messages",
                  icon: <MessageSquare size={18} />,
                },
                {
                  label: "Modules",
                  href: "/admin/modules",
                  icon: <Building2 size={18} />,
                },
              ].map((q) => (
                <button
                  key={q.label}
                  onClick={() => router.push(q.href)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/80 transition-colors hover:bg-white/10"
                >
                  {q.icon}
                  {q.label}
                </button>
              ))}
            </div>

            {/* Back */}
            <div className="mt-6">
              <button
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 rounded-xl bg-white/10 px-6 py-3 font-medium transition-all hover:bg-white/20"
              >
                <Home size={18} />
                Back to Dashboard
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
