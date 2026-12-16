"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  RefreshCw,
  RotateCcw,
  Send,
  Users,
  XCircle,
} from "lucide-react";
import adminApi from "@/lib/adminApi";

/* ---------- Backend shapes ---------- */

interface CountRow {
  domain?: string;
  department?: string;
  count: number;
}

interface AudienceCounts {
  total: number;
  bySource: { source: string; count: number }[];
  byRole: { role: string; count: number }[];
  byDomain: { domain: string; count: number }[];
  byDepartment: { department: string; count: number }[];
}

interface Recipient {
  email: string;
  name: string | null;
  department: string;
  team: string | null;
  sources: string[];
}

interface SkippedEmail {
  email: string;
  source: string;
  reason: string;
}

interface PreviewResult {
  count: number;
  sample: Recipient[];
  skipped: SkippedEmail[];
}

interface Campaign {
  id: string;
  subject: string;
  status: string;
  total: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  finishedAt: string | null;
}

interface CampaignDetail extends Campaign {
  counts: { SENT: number; FAILED: number; SKIPPED: number };
  failed: { email: string; error: string | null; createdAt: string }[];
}

interface Filters {
  sources: string[];
  roles: string[];
  departments: string[];
  emailDomains: string;
  teams: string;
  recruitmentType: string;
  recruitmentStatus: string;
  techDomain: string;
  event: string;
  search: string;
}

interface AudienceSegment {
  sources?: string[];
  roles?: string[];
  departments?: string[];
  emailDomains?: string[];
  teams?: string[];
  recruitmentType?: string;
  recruitmentStatus?: string;
  techDomain?: string;
  event?: string;
  search?: string;
}

const SOURCES: { value: string; label: string }[] = [
  { value: "users", label: "User accounts" },
  { value: "newsletter", label: "Newsletter" },
  { value: "recruitment", label: "Applicants" },
  { value: "event", label: "Event forms" },
  { value: "team", label: "Team members" },
];

const ROLES = ["CLIENT", "ADMIN", "SUPERADMIN", "TEAM_LEADER"];

const DEPARTMENTS = [
  "CSE",
  "EE",
  "ECE",
  "EIE",
  "CE",
  "ME",
  "CHE",
  "MBA",
  "OTHER",
  "UNKNOWN",
];

const EVENTS: { value: string; label: string }[] = [
  { value: "businessHackathon", label: "Business Hackathon" },
  { value: "treasureHunt", label: "Treasure Hunt" },
  { value: "bidWise", label: "Bid-Wise" },
  { value: "adovation", label: "Adovation" },
  { value: "startupExpo", label: "Startup Expo" },
];

const MERGE_TAGS = ["{{name}}", "{{email}}", "{{team}}", "{{department}}"];

const EMPTY_FILTERS: Filters = {
  sources: [],
  roles: [],
  departments: [],
  emailDomains: "",
  teams: "",
  recruitmentType: "",
  recruitmentStatus: "",
  techDomain: "",
  event: "",
  search: "",
};

const CHART_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#22c55e",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f97316",
];

const splitList = (text: string): string[] =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");

/** Turn the form filters into the backend segment body. Empty fields are left out. */
function buildSegment(filters: Filters): AudienceSegment {
  const segment: AudienceSegment = {};
  if (filters.sources.length > 0) segment.sources = filters.sources;
  if (filters.roles.length > 0) segment.roles = filters.roles;
  if (filters.departments.length > 0) segment.departments = filters.departments;
  const domains = splitList(filters.emailDomains);
  if (domains.length > 0) segment.emailDomains = domains;
  const teams = splitList(filters.teams);
  if (teams.length > 0) segment.teams = teams;
  if (filters.recruitmentType)
    segment.recruitmentType = filters.recruitmentType;
  if (filters.recruitmentStatus)
    segment.recruitmentStatus = filters.recruitmentStatus;
  if (filters.techDomain) segment.techDomain = filters.techDomain;
  if (filters.event) segment.event = filters.event;
  if (filters.search.trim()) segment.search = filters.search.trim();
  return segment;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Replace merge tags with sample recipient values for the preview. */
function fillPreview(html: string, sample: Recipient | null): string {
  const values: Record<string, string> = {
    name: sample?.name ?? "Friend",
    email: sample?.email ?? "friend@example.com",
    team: sample?.team ?? "",
    department: sample?.department ?? "UNKNOWN",
  };
  return html.replace(
    /\{\{\s*(name|email|team|department)\s*\}\}/gi,
    (_match, key: string) => escapeHtml(values[key.toLowerCase()] ?? ""),
  );
}

const plainTextLength = (html: string): number =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim().length;

/* ---------- Small SVG-free bar charts ---------- */

function Bars({ rows, emptyText }: { rows: CountRow[]; emptyText: string }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  if (rows.length === 0 || rows.every((row) => row.count === 0)) {
    return (
      <p className="py-6 text-center text-sm text-white/40">{emptyText}</p>
    );
  }
  return (
    <div className="space-y-2">
      {rows.map((row, index) => {
        const label = row.domain ?? row.department ?? "";
        return (
          <div key={label} className="flex items-center gap-2">
            <span className="w-32 truncate text-xs text-white/70" title={label}>
              {label}
            </span>
            <div className="relative h-4 flex-1 rounded bg-white/5">
              <div
                className="h-4 rounded"
                style={{
                  width: `${(row.count / max) * 100}%`,
                  background: CHART_COLORS[index % CHART_COLORS.length],
                }}
              />
            </div>
            <span className="w-8 text-right text-xs text-white/70">
              {row.count}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Campaign status badge ---------- */

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-gray-500/15 text-gray-300",
    SENDING: "bg-blue-500/15 text-blue-300",
    SENT: "bg-green-500/15 text-green-300",
    FAILED: "bg-red-500/15 text-red-300",
    CANCELLED: "bg-amber-500/15 text-amber-300",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? styles.DRAFT
      }`}
    >
      {status}
    </span>
  );
}

/* ---------- Filter UI pieces ---------- */

function CheckGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium tracking-wide text-gray-400 uppercase">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onToggle(option.value)}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                isOn
                  ? "border-blue-500 bg-blue-600/20 text-blue-300"
                  : "border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Compose editor (Tiptap) ---------- */

function ComposeEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value,
    onUpdate({ editor: current }) {
      onChange(current.getHTML());
    },
    editorProps: {
      attributes: {
        className:
          "prose prose-invert max-w-none min-h-[240px] p-4 text-slate-200 focus:outline-none",
      },
    },
    immediatelyRender: false,
  });

  if (!editor) return null;

  const toolButton =
    "rounded px-2 py-1.5 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white";

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-black/20 focus-within:border-blue-500/50">
      <div className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-white/5 p-2">
        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${toolButton} font-bold ${editor.isActive("bold") ? "bg-blue-500/20 text-blue-400" : ""}`}
        >
          B
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${toolButton} italic ${editor.isActive("italic") ? "bg-blue-500/20 text-blue-400" : ""}`}
        >
          I
        </button>
        <div className="mx-1 h-5 w-px bg-white/10" />
        <button
          type="button"
          title="Heading"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`${toolButton} font-semibold ${editor.isActive("heading", { level: 2 }) ? "bg-blue-500/20 text-blue-400" : ""}`}
        >
          H2
        </button>
        <button
          type="button"
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${toolButton} ${editor.isActive("bulletList") ? "bg-blue-500/20 text-blue-400" : ""}`}
        >
          • List
        </button>
        <button
          type="button"
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${toolButton} ${editor.isActive("orderedList") ? "bg-blue-500/20 text-blue-400" : ""}`}
        >
          1. List
        </button>
        <div className="mx-1 h-5 w-px bg-white/10" />
        {MERGE_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            title={`Insert ${tag}`}
            onClick={() => editor.chain().focus().insertContent(tag).run()}
            className="rounded border border-blue-500/30 bg-blue-600/10 px-2 py-1 font-mono text-[11px] text-blue-300 transition-colors hover:bg-blue-600/25"
          >
            {tag}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500";

/* ================= PAGE ================= */

export default function AdminEmailPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [counts, setCounts] = useState<AudienceCounts | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Step 2 (compose) state.
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [testState, setTestState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [testMessage, setTestMessage] = useState<string | null>(null);

  // Step 3 (review and campaigns) state.
  const [confirmText, setConfirmText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [actionBusy, setActionBusy] = useState<"cancel" | "retry" | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const segment = useMemo(() => buildSegment(filters), [filters]);

  // Load audience counts once for the charts.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await adminApi.get<{
          status: string;
          data: AudienceCounts;
        }>("/api/admin/email/audiences");
        if (!cancelled) setCounts(res.data.data);
      } catch {
        // Charts are optional. The live count still works.
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Live count with a 400 ms debounce after the last filter change.
  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);
    setError(null);

    const timer = window.setTimeout(() => {
      const run = async () => {
        try {
          const res = await adminApi.post<{
            status: string;
            data: PreviewResult;
          }>("/api/admin/email/preview", segment);
          if (!cancelled) {
            setPreview(res.data.data);
            setLoadingPreview(false);
          }
        } catch (err: unknown) {
          const e = err as {
            response?: { data?: { message?: string; error?: string } };
            message?: string;
          };
          const msg =
            e?.response?.data?.message ??
            e?.response?.data?.error ??
            e?.message ??
            "Failed to load audience";
          if (!cancelled) {
            setError(msg);
            setLoadingPreview(false);
          }
        }
      };
      void run();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [segment]);

  const toggle = (key: "sources" | "roles" | "departments", value: string) => {
    setFilters((prev) => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
  };

  const setField = (
    key:
      | "emailDomains"
      | "teams"
      | "recruitmentType"
      | "recruitmentStatus"
      | "techDomain"
      | "event"
      | "search",
    value: string,
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const topDomains = useMemo(
    () => (counts?.byDomain ?? []).slice(0, 8),
    [counts],
  );

  const count = preview?.count ?? 0;
  const sample = preview?.sample[0] ?? null;

  // Compose checks (same limits as the backend).
  const subjectValid =
    subject.trim().length >= 3 && subject.trim().length <= 150;
  const bodyValid = plainTextLength(html) >= 10;
  const composeValid = subjectValid && bodyValid;

  const loadCampaigns = async () => {
    try {
      const res = await adminApi.get<{
        status: string;
        data: Campaign[];
      }>("/api/admin/email/campaigns");
      setCampaigns(res.data.data);
    } catch {
      // Keep the last list on a failed poll.
    }
  };

  const loadDetail = async (id: string) => {
    try {
      const res = await adminApi.get<{
        status: string;
        data: CampaignDetail;
      }>(`/api/admin/email/campaigns/${id}`);
      setDetail(res.data.data);
    } catch {
      // Keep the last detail on a failed poll.
    }
  };

  // Load campaigns and the selected detail when step 3 opens.
  useEffect(() => {
    if (step !== 3) return;
    let cancelled = false;
    const run = async () => {
      setCampaignsLoading(true);
      await loadCampaigns();
      if (!cancelled) setCampaignsLoading(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [step]);

  // Poll while any campaign or the selected detail is SENDING.
  const hasSending = useMemo(
    () =>
      campaigns.some((item) => item.status === "SENDING") ||
      detail?.status === "SENDING",
    [campaigns, detail],
  );

  useEffect(() => {
    if (step !== 3 || !hasSending) return;
    const timer = window.setInterval(() => {
      void loadCampaigns();
      if (selectedId) void loadDetail(selectedId);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [step, hasSending, selectedId]);

  const handleSendCampaign = async () => {
    if (!composeValid || sending || confirmText.trim() !== String(count))
      return;
    setSending(true);
    setSendMessage(null);
    try {
      const res = await adminApi.post<{
        status: string;
        message?: string;
        data: Campaign;
      }>("/api/admin/email/send", {
        subject: subject.trim(),
        html: html.trim(),
        segment,
      });
      const campaign = res.data.data;
      setSelectedId(campaign.id);
      setDetail({
        ...campaign,
        counts: { SENT: 0, FAILED: 0, SKIPPED: 0 },
        failed: [],
      });
      setCampaigns((prev) => [
        campaign,
        ...prev.filter((c) => c.id !== campaign.id),
      ]);
      setConfirmText("");
      setActionMessage(null);
      setSendMessage(
        `Campaign started. Sending to ${campaign.total} recipients.`,
      );
      void loadCampaigns();
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setSendMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to start campaign",
      );
    } finally {
      setSending(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (actionBusy) return;
    setActionBusy("cancel");
    setActionMessage(null);
    try {
      await adminApi.post(`/api/admin/email/campaigns/${id}/cancel`);
      setActionMessage("Campaign cancelled.");
      await Promise.all([loadDetail(id), loadCampaigns()]);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setActionMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to cancel campaign",
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleRetry = async (id: string) => {
    if (actionBusy) return;
    setActionBusy("retry");
    setActionMessage(null);
    try {
      await adminApi.post(`/api/admin/email/campaigns/${id}/retry`);
      setActionMessage("Retry started. Failed addresses are sending again.");
      await Promise.all([loadDetail(id), loadCampaigns()]);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setActionMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to retry campaign",
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleSendTest = async () => {
    if (!composeValid || testState === "sending") return;
    setTestState("sending");
    setTestMessage(null);
    try {
      const res = await adminApi.post<{
        status: string;
        message?: string;
        data?: { sentTo?: string };
      }>("/api/admin/email/test", {
        subject: subject.trim(),
        html: html.trim(),
        segment,
      });
      setTestState("sent");
      setTestMessage(
        `Test email sent to ${res.data.data?.sentTo ?? "your email"}.`,
      );
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setTestState("error");
      setTestMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to send test email",
      );
    }
  };

  const steps = [
    { n: 1 as const, label: "Audience" },
    { n: 2 as const, label: "Compose" },
    { n: 3 as const, label: "Review" },
  ];

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="w-full px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:pt-8 xl:px-8 2xl:ml-72 2xl:px-10 2xl:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-7xl space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
                <Mail className="h-6 w-6 text-blue-400" />
                Email Campaigns
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Pick who gets the email, write it, then review and send.
              </p>
            </div>
          </div>

          {/* Steps */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            {steps.map((item) => {
              const isDone = item.n < step;
              const isActive = item.n === step;
              return (
                <div
                  key={item.n}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2 ${
                    isActive
                      ? "border-blue-500 bg-blue-600/20 text-blue-300"
                      : isDone
                        ? "border-green-500/40 bg-green-500/10 text-green-300"
                        : "border-white/10 bg-white/5 text-white/40"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      isActive
                        ? "bg-blue-500 text-white"
                        : isDone
                          ? "bg-green-500 text-white"
                          : "bg-white/10 text-white/50"
                    }`}
                  >
                    {item.n}
                  </span>
                  {item.label}
                </div>
              );
            })}
          </div>

          {/* ========== STEP 1: AUDIENCE ========== */}
          {step === 1 && (
            <>
              <div className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <CheckGroup
                  title="Source"
                  options={SOURCES}
                  selected={filters.sources}
                  onToggle={(value) => toggle("sources", value)}
                />

                <CheckGroup
                  title="Role"
                  options={ROLES.map((role) => ({
                    value: role,
                    label: role === "TEAM_LEADER" ? "Team Leader" : role,
                  }))}
                  selected={filters.roles}
                  onToggle={(value) => toggle("roles", value)}
                />

                <CheckGroup
                  title="Department"
                  options={DEPARTMENTS.map((dept) => ({
                    value: dept,
                    label: dept,
                  }))}
                  selected={filters.departments}
                  onToggle={(value) => toggle("departments", value)}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor="email-domains"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Email domains
                    </label>
                    <input
                      id="email-domains"
                      className={inputClass}
                      placeholder="gmail.com, nits.ac.in"
                      value={filters.emailDomains}
                      onChange={(e) => setField("emailDomains", e.target.value)}
                    />
                    <p className="mt-1 text-[11px] text-gray-500">
                      Separate with commas.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="teams"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Teams
                    </label>
                    <input
                      id="teams"
                      className={inputClass}
                      placeholder="Design Team, WEB"
                      value={filters.teams}
                      onChange={(e) => setField("teams", e.target.value)}
                    />
                    <p className="mt-1 text-[11px] text-gray-500">
                      Separate with commas.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="search"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Search
                    </label>
                    <input
                      id="search"
                      className={inputClass}
                      placeholder="Name or email"
                      value={filters.search}
                      onChange={(e) => setField("search", e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="recruitment-type"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Recruitment type
                    </label>
                    <select
                      id="recruitment-type"
                      className={inputClass}
                      value={filters.recruitmentType}
                      onChange={(e) =>
                        setField("recruitmentType", e.target.value)
                      }
                    >
                      <option value="">Any</option>
                      <option value="TECH">Tech</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="recruitment-status"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Recruitment status
                    </label>
                    <select
                      id="recruitment-status"
                      className={inputClass}
                      value={filters.recruitmentStatus}
                      onChange={(e) =>
                        setField("recruitmentStatus", e.target.value)
                      }
                    >
                      <option value="">Any</option>
                      <option value="SUBMITTED">Submitted</option>
                      <option value="DRAFT">Draft</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tech-domain"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Tech domain
                    </label>
                    <select
                      id="tech-domain"
                      className={inputClass}
                      value={filters.techDomain}
                      onChange={(e) => setField("techDomain", e.target.value)}
                    >
                      <option value="">Any</option>
                      <option value="WEB">WEB</option>
                      <option value="AI">AI</option>
                      <option value="UIUX">UIUX</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="event"
                      className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                    >
                      Event
                    </label>
                    <select
                      id="event"
                      className={inputClass}
                      value={filters.event}
                      onChange={(e) => setField("event", e.target.value)}
                    >
                      <option value="">Any</option>
                      {EVENTS.map((event) => (
                        <option key={event.value} value={event.value}>
                          {event.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Clear filters
                  </button>
                </div>
              </div>

              {/* Live count + sample */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 lg:col-span-2">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium tracking-wide text-gray-400 uppercase">
                        Matching recipients
                      </p>
                      {loadingPreview ? (
                        <p className="mt-1 text-2xl font-bold text-white/60">
                          Counting...
                        </p>
                      ) : error ? (
                        <p className="mt-1 text-sm text-red-400">{error}</p>
                      ) : (
                        <p className="mt-1 flex items-center gap-2 text-3xl font-bold text-white">
                          <Users className="h-6 w-6 text-blue-400" />
                          {count}{" "}
                          <span className="text-base font-normal text-gray-400">
                            recipient{count === 1 ? "" : "s"}
                          </span>
                        </p>
                      )}
                      {!loadingPreview && !error && preview && (
                        <p className="mt-1 text-xs text-gray-500">
                          Skipped invalid emails: {preview.skipped.length}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={loadingPreview || count === 0}
                      onClick={() => {
                        setTestState("idle");
                        setTestMessage(null);
                        setStep(2);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next: Compose
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Sample table */}
                  <div className="overflow-x-auto rounded-xl border border-white/10">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/5 text-gray-400">
                        <tr>
                          <th className="px-3 py-2 font-medium">Email</th>
                          <th className="px-3 py-2 font-medium">Name</th>
                          <th className="px-3 py-2 font-medium">Department</th>
                          <th className="px-3 py-2 font-medium">Team</th>
                          <th className="px-3 py-2 font-medium">Sources</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview && preview.sample.length > 0 ? (
                          preview.sample.map((row) => (
                            <tr
                              key={row.email}
                              className="border-t border-white/5"
                            >
                              <td className="px-3 py-2 text-white">
                                {row.email}
                              </td>
                              <td className="px-3 py-2 text-gray-400">
                                {row.name ?? "—"}
                              </td>
                              <td className="px-3 py-2 text-gray-400">
                                {row.department}
                              </td>
                              <td className="px-3 py-2 text-gray-400">
                                {row.team ?? "—"}
                              </td>
                              <td className="px-3 py-2 text-gray-500">
                                {row.sources.join(", ")}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-3 py-6 text-center text-gray-500"
                            >
                              {loadingPreview
                                ? "Loading sample..."
                                : "No recipients match these filters"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Charts */}
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                    <h2 className="mb-1 text-sm font-semibold text-white">
                      Email domains
                    </h2>
                    <p className="mb-3 text-[11px] text-gray-500">
                      All contacts, top 8
                    </p>
                    <Bars rows={topDomains} emptyText="No domain data yet" />
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                    <h2 className="mb-1 text-sm font-semibold text-white">
                      Departments
                    </h2>
                    <p className="mb-3 text-[11px] text-gray-500">
                      All contacts
                    </p>
                    <Bars
                      rows={counts?.byDepartment ?? []}
                      emptyText="No department data yet"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ========== STEP 2: COMPOSE ========== */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <p className="mb-4 text-sm text-gray-400">
                  Sending to{" "}
                  <span className="font-semibold text-white">
                    {count} recipient{count === 1 ? "" : "s"}
                  </span>{" "}
                  from your step 1 filters.
                </p>

                <label
                  htmlFor="email-subject"
                  className="mb-2 block text-xs font-medium tracking-wide text-gray-400 uppercase"
                >
                  Subject
                </label>
                <input
                  id="email-subject"
                  className={inputClass}
                  placeholder="Big news from E-Cell NIT Silchar"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setTestState("idle");
                    setTestMessage(null);
                  }}
                />
                <p
                  className={`mt-1 text-[11px] ${
                    subject.trim().length > 0 && !subjectValid
                      ? "text-red-400"
                      : "text-gray-500"
                  }`}
                >
                  {subject.trim().length}/150 characters (min 3).
                </p>

                <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium tracking-wide text-gray-400 uppercase">
                    Body
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Merge tags fill in each recipient&apos;s details.
                  </span>
                </div>
                <ComposeEditor value={html} onChange={setHtml} />
                <p
                  className={`mt-1 text-[11px] ${
                    html.length > 0 && !bodyValid
                      ? "text-red-400"
                      : "text-gray-500"
                  }`}
                >
                  Body text: {plainTextLength(html)} characters (min 10).
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!composeValid || testState === "sending"}
                    onClick={() => void handleSendTest()}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-600/15 px-4 py-2 text-sm font-medium text-blue-300 transition-colors hover:bg-blue-600/30 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                    {testState === "sending"
                      ? "Sending test..."
                      : "Send test to me"}
                  </button>
                  {testMessage && (
                    <p
                      className={`text-xs ${
                        testState === "sent" ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {testMessage}
                    </p>
                  )}
                </div>
              </div>

              {/* Preview */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <h2 className="mb-1 text-sm font-semibold text-white">
                  Preview
                </h2>
                <p className="mb-3 text-[11px] text-gray-500">
                  {sample
                    ? `Merge tags are filled with ${sample.email} for this preview.`
                    : "No sample recipient. Tags show placeholder values."}
                </p>
                <div className="rounded-xl border border-white/10 bg-white p-4 text-black">
                  <p className="mb-3 border-b border-black/10 pb-2 text-base font-semibold">
                    {subject.trim() || "(No subject)"}
                  </p>
                  {html.trim() ? (
                    <div
                      className="prose max-w-none text-sm"
                      dangerouslySetInnerHTML={{
                        __html: fillPreview(html, sample),
                      }}
                    />
                  ) : (
                    <p className="text-sm text-black/40">
                      Email body will show here.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Audience
                </button>
                <button
                  type="button"
                  disabled={!composeValid}
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next: Review
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========== STEP 3: REVIEW AND SEND ========== */}
          {step === 3 && (
            <div className="space-y-6">
              {/* Review card */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <h2 className="text-lg font-semibold text-white">Review</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs tracking-wide text-gray-400 uppercase">
                      Recipients
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                      {count}
                    </p>
                    {preview && preview.skipped.length > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        Skipped invalid emails: {preview.skipped.length}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs tracking-wide text-gray-400 uppercase">
                      Subject
                    </p>
                    <p className="mt-1 text-sm break-words text-white">
                      {subject.trim()}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-xs tracking-wide text-gray-400 uppercase">
                    Body preview
                  </p>
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-white p-4 text-black">
                    <div
                      className="prose max-w-none text-sm"
                      dangerouslySetInnerHTML={{
                        __html: fillPreview(html, sample),
                      }}
                    />
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <p className="text-sm text-amber-200">
                    This sends a real email to {count} recipient
                    {count === 1 ? "" : "s"}. Type the number of recipients to
                    confirm.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <input
                      aria-label="Type recipient count to confirm"
                      className="w-40 rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
                      placeholder={String(count)}
                      value={confirmText}
                      onChange={(e) => {
                        setConfirmText(e.target.value);
                        setSendMessage(null);
                      }}
                    />
                    <button
                      type="button"
                      disabled={
                        !composeValid ||
                        sending ||
                        count === 0 ||
                        confirmText.trim() !== String(count)
                      }
                      onClick={() => void handleSendCampaign()}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                      {sending ? "Starting..." : "Send campaign"}
                    </button>
                  </div>
                  {sendMessage && (
                    <p className="mt-2 text-xs text-amber-200">{sendMessage}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Compose
                </button>
              </div>

              {/* Selected campaign progress */}
              {detail && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        Campaign progress
                      </h2>
                      <p className="mt-1 text-xs break-words text-gray-400">
                        {detail.subject}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={detail.status} />
                      {detail.status === "SENDING" && (
                        <button
                          type="button"
                          disabled={actionBusy !== null}
                          onClick={() => void handleCancel(detail.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {actionBusy === "cancel" ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                      {(detail.status === "SENT" ||
                        detail.status === "FAILED") &&
                        detail.failedCount > 0 && (
                          <button
                            type="button"
                            disabled={actionBusy !== null}
                            onClick={() => void handleRetry(detail.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs text-blue-300 transition-colors hover:bg-blue-600/30 disabled:opacity-40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {actionBusy === "retry"
                              ? "Retrying..."
                              : "Retry failed"}
                          </button>
                        )}
                    </div>
                  </div>

                  {actionMessage && (
                    <p className="mt-3 text-xs text-amber-300">
                      {actionMessage}
                    </p>
                  )}

                  <div className="mt-4">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          detail.status === "FAILED"
                            ? "bg-red-500"
                            : detail.status === "CANCELLED"
                              ? "bg-amber-500"
                              : "bg-blue-500"
                        }`}
                        style={{
                          width: `${
                            detail.total > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    ((detail.sentCount + detail.failedCount) /
                                      detail.total) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                      <span>
                        Processed: {detail.sentCount + detail.failedCount} /{" "}
                        {detail.total}
                      </span>
                      <span className="text-green-400">
                        Sent: {detail.sentCount}
                      </span>
                      <span className="text-red-400">
                        Failed: {detail.failedCount}
                      </span>
                      <span>Skipped: {detail.counts.SKIPPED}</span>
                    </div>
                  </div>

                  {detail.failed.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs tracking-wide text-gray-400 uppercase">
                        Failed addresses
                      </p>
                      <div className="max-h-48 overflow-y-auto rounded-xl border border-white/10">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/5 text-gray-400">
                            <tr>
                              <th className="px-3 py-2 font-medium">Email</th>
                              <th className="px-3 py-2 font-medium">Error</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detail.failed.map((row) => (
                              <tr
                                key={row.email}
                                className="border-t border-white/5"
                              >
                                <td className="px-3 py-2 text-white">
                                  {row.email}
                                </td>
                                <td className="px-3 py-2 text-gray-400">
                                  {row.error ?? "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Campaign table */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-white">
                    All campaigns
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      void loadCampaigns();
                      if (selectedId) void loadDetail(selectedId);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/5 text-gray-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Subject</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Progress</th>
                        <th className="px-3 py-2 font-medium">Failed</th>
                        <th className="px-3 py-2 font-medium">Created</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaigns.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-6 text-center text-gray-500"
                          >
                            {campaignsLoading
                              ? "Loading campaigns..."
                              : "No campaigns yet"}
                          </td>
                        </tr>
                      ) : (
                        campaigns.map((campaign) => {
                          const processed =
                            campaign.sentCount + campaign.failedCount;
                          const percent =
                            campaign.total > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (processed / campaign.total) * 100,
                                  ),
                                )
                              : 0;
                          const isSelected = selectedId === campaign.id;
                          return (
                            <tr
                              key={campaign.id}
                              className={`border-t border-white/5 ${isSelected ? "bg-blue-600/10" : ""}`}
                            >
                              <td className="max-w-[240px] truncate px-3 py-2 text-white">
                                {campaign.subject}
                              </td>
                              <td className="px-3 py-2">
                                <StatusBadge status={campaign.status} />
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                                    <div
                                      className="h-1.5 rounded-full bg-blue-500"
                                      style={{ width: `${percent}%` }}
                                    />
                                  </div>
                                  <span className="whitespace-nowrap text-gray-400">
                                    {processed}/{campaign.total}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-2 text-red-400">
                                {campaign.failedCount}
                              </td>
                              <td className="px-3 py-2 whitespace-nowrap text-gray-500">
                                {new Date(campaign.createdAt).toLocaleString()}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedId(campaign.id);
                                      setActionMessage(null);
                                      void loadDetail(campaign.id);
                                    }}
                                    className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    View
                                  </button>
                                  {campaign.status === "SENDING" && (
                                    <button
                                      type="button"
                                      disabled={actionBusy !== null}
                                      onClick={() => {
                                        setSelectedId(campaign.id);
                                        void handleCancel(campaign.id);
                                      }}
                                      className="rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1 text-[11px] text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-40"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                  {(campaign.status === "SENT" ||
                                    campaign.status === "FAILED") &&
                                    campaign.failedCount > 0 && (
                                      <button
                                        type="button"
                                        disabled={actionBusy !== null}
                                        onClick={() => {
                                          setSelectedId(campaign.id);
                                          void handleRetry(campaign.id);
                                        }}
                                        className="rounded-lg border border-blue-500/40 bg-blue-600/15 px-2 py-1 text-[11px] text-blue-300 transition-colors hover:bg-blue-600/30 disabled:opacity-40"
                                      >
                                        Retry
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
