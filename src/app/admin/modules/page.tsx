"use client";

import { useMemo, useState } from "react";
import {
  Database,
  ShieldAlert,
  Rocket,
  Gavel,
  BrainCircuit,
  Building2,
  Megaphone,
  Gamepad2,
  ArrowRight,
  ChevronLeft,
  type LucideIcon,
} from "lucide-react";

import adminApi from "@/lib/adminApi";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";

/* ================= TYPES ================= */

type View = "EVENTS" | "MODULES" | "RESPONSES";

interface MainEvent {
  id: string;
  name: string;
  desc: string;
  status: string;
  icon: LucideIcon;
  iconColor: string;
}

interface EventModule {
  id: string;
  name: string;
  desc: string;
  apiPath: string;
  icon: LucideIcon;
  iconColor: string;
}

interface Member {
  name: string;
  role?: string;
  year?: number;
  phone?: string;
  id?: string;
}

interface RegistrationRecord {
  id: string;
  branch: string;
  contactEmail: string;
  members?: Member[];
  [key: string]: unknown; // Allow other dynamic fields
}

/* ================= HARDCODED DATA ================= */

const EIC_API_URL = process.env.NEXT_PUBLIC_EIC_API_URL ?? "";
const API_CONFIGURED = Boolean(EIC_API_URL);

const EIC_EVENT: MainEvent = {
  id: "eic2026",
  name: "EIC 2026",
  desc: "The flagship Entrepreneurship & Innovation Challenge 2026.",
  status: "Live",
  icon: Rocket,
  iconColor: "bg-blue-500/20 text-blue-400",
};

const MODULES: EventModule[] = [
  {
    id: "chairmans-conclave",
    name: "Chairman's Conclave",
    desc: "Boardroom Property Event",
    apiPath: "/api/chairmans-conclave",
    icon: Gavel,
    iconColor: "bg-amber-500/20 text-amber-400",
  },
  {
    id: "boardroom-trivia",
    name: "Boardroom Trivia (Stakes & Biz)",
    desc: "Utility Property Quiz Event",
    apiPath: "/api/stakes-business",
    icon: BrainCircuit,
    iconColor: "bg-blue-500/20 text-blue-500",
  },
  {
    id: "campus-capitalist",
    name: "Campus Capitalist",
    desc: "Premium Property Pitch Event",
    apiPath: "/api/campus-capitalist",
    icon: Building2,
    iconColor: "bg-red-500/20 text-red-500",
  },
  {
    id: "ado-shuffle",
    name: "AdoShuffle",
    desc: "Media Property Marketing Event",
    apiPath: "/api/ado-shuffle",
    icon: Megaphone,
    iconColor: "bg-green-500/20 text-green-500",
  },
  {
    id: "dealroom-escape",
    name: "The Deal Room",
    desc: "Luxury Property Escape Room Event",
    apiPath: "/api/dealroom-escape",
    icon: Gamepad2,
    iconColor: "bg-purple-500/20 text-purple-500",
  },
];

/* ================= PAGE ================= */

export default function AdminModulesPage() {
  const [view, setView] = useState<View>("EVENTS");
  const [selectedEvent, setSelectedEvent] = useState<MainEvent | null>(null);
  const [selectedModule, setSelectedModule] = useState<EventModule | null>(
    null,
  );

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchRegistrations = async (module: EventModule) => {
    setLoading(true);
    setError("");
    setRegistrations([]);
    try {
      const res = await adminApi.get(`${EIC_API_URL}${module.apiPath}/all`);
      // Adapt based on backend response structure
      const responseBody = res.data as { data?: unknown[] } | unknown[];
      const data =
        "data" in responseBody && responseBody.data
          ? responseBody.data
          : responseBody;

      if (Array.isArray(data)) {
        setRegistrations(data as RegistrationRecord[]);
      } else {
        setRegistrations([]);
        console.error("Unknown response format:", res.data);
      }
    } catch (err: unknown) {
      console.error(err);
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const msg =
        e?.response?.data?.message ??
        e?.response?.data?.error ??
        e?.message ??
        "Failed to fetch registrations from the backend.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const registrationColumns = useMemo<
    DataTableColumn<RegistrationRecord>[]
  >(() => {
    const baseIds = ["id", "branch", "contactEmail", "members"];
    const otherKeys = new Set<string>();
    registrations.forEach((r) => {
      Object.keys(r).forEach((k) => {
        if (
          !baseIds.includes(k) &&
          (r[k] === null || typeof r[k] !== "object")
        ) {
          otherKeys.add(k);
        }
      });
    });

    const formatValue = (val: unknown) => {
      if (val === null || val === undefined) return "";
      if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
        const date = new Date(val);
        if (!isNaN(date.getTime())) {
          return new Intl.DateTimeFormat("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(date);
        }
      }
      if (typeof val === "string") return val;
      if (typeof val === "number" || typeof val === "boolean") {
        return String(val);
      }
      return "";
    };

    return [
      {
        id: "branch",
        header: "Branch",
        value: (r) => r.branch ?? "",
        render: (r) => (
          <span className="font-semibold text-blue-400">{r.branch || "—"}</span>
        ),
      },
      {
        id: "contactEmail",
        header: "Contact Email",
        value: (r) => r.contactEmail ?? "",
        render: (r) =>
          r.contactEmail ? (
            <a
              href={`mailto:${r.contactEmail}`}
              className="text-blue-400 hover:underline"
            >
              {r.contactEmail}
            </a>
          ) : (
            "—"
          ),
      },
      ...[...otherKeys].map<DataTableColumn<RegistrationRecord>>((key) => ({
        id: `field-${key}`,
        header: key,
        value: (r) => formatValue(r[key]),
      })),
      {
        id: "members",
        header: "Team Members",
        value: (r) =>
          (r.members ?? [])
            .map((m) =>
              [m.name, m.role, m.year ? `Year ${m.year}` : "", m.phone]
                .filter(Boolean)
                .join(" · "),
            )
            .join("; "),
        render: (r) => {
          const members = r.members ?? [];
          if (members.length === 0) return "—";
          return (
            <div className="space-y-1">
              {members.map((m, i) => (
                <div key={i} className="text-xs">
                  <span className="font-semibold text-white/90">{m.name}</span>
                  {Boolean(m.role ?? m.year ?? m.phone) && (
                    <span className="text-white/50">
                      {" — "}
                      {[m.role, m.year ? `Year ${m.year}` : "", m.phone]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          );
        },
      },
    ];
  }, [registrations]);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="admin-main min-w-0 flex-1 space-y-3 overflow-x-hidden px-3 py-3 pt-20 sm:space-y-4 sm:px-4 sm:py-4 sm:pt-24 md:space-y-6 md:px-6 md:py-6 lg:px-8 lg:pt-0">
        {/* ================= EVENTS ================= */}

        {view === "EVENTS" && (
          <>
            <div className="space-y-1 sm:space-y-2">
              <h1 className="text-xl font-semibold sm:text-2xl md:text-3xl">
                Active Events
              </h1>
              <p className="text-xs text-white/60 sm:text-sm">
                Manage modules inside the active EIC event
              </p>
            </div>

            <div className="mt-6 space-y-2 sm:space-y-3">
              <div
                className="group flex w-full cursor-pointer flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#1a2238] p-3 transition-colors focus-within:ring-2 focus-within:ring-blue-500 hover:border-white/20 sm:flex-row sm:items-center sm:gap-4 sm:rounded-xl sm:p-4 md:p-5"
                onClick={() => {
                  setSelectedEvent(EIC_EVENT);
                  setView("MODULES");
                }}
              >
                <div className="flex min-w-0 flex-1 gap-2 sm:gap-3">
                  <div
                    className={`${EIC_EVENT.iconColor} flex-shrink-0 rounded-lg p-2 sm:p-3`}
                  >
                    <EIC_EVENT.icon size={20} className="sm:h-6 sm:w-6" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold sm:text-base md:text-lg">
                        {EIC_EVENT.name}
                      </h2>
                      <span className="flex-shrink-0 rounded-md bg-green-500/20 px-2 py-0.5 text-xs text-green-400">
                        {EIC_EVENT.status}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-white/60 sm:line-clamp-2">
                      {EIC_EVENT.desc}
                    </p>
                  </div>
                </div>

                <div className="hidden items-center self-stretch sm:flex">
                  <div className="mx-4 h-12 w-px bg-white/10 md:mx-6" />
                  <div className="flex items-center gap-2 pr-2 font-medium whitespace-nowrap text-blue-400 transition-colors group-hover:text-blue-300">
                    <span>Manage Modules</span>
                    <ArrowRight size={18} />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= MODULES ================= */}

        {view === "MODULES" &&
          selectedEvent &&
          (!API_CONFIGURED ? (
            <>
              <div className="mb-4 flex items-center gap-3">
                <button
                  onClick={() => {
                    setView("EVENTS");
                    setSelectedEvent(null);
                  }}
                  className="rounded-lg border border-white/10 bg-[#1a2238] p-2 text-white/60 transition-colors hover:border-white/20 hover:text-white"
                >
                  <ChevronLeft size={20} />
                </button>
                <h1 className="text-xl font-semibold sm:text-2xl md:text-3xl">
                  {selectedEvent.name} Modules
                </h1>
              </div>
              <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                <ShieldAlert size={56} className="mb-4 text-amber-400" />
                <h2 className="mb-2 text-2xl font-bold sm:text-3xl">
                  Module Data Unavailable
                </h2>
                <p className="mb-1 max-w-md text-sm text-white/60">
                  The EIC registration API is currently not configured.
                  Registration data and event modules cannot be accessed at this
                  time.
                </p>
                <p className="max-w-md text-sm text-white/60">
                  Please contact the
                  <span className="font-semibold text-blue-400">
                    Technical Team
                  </span>{" "}
                  for further details or to restore access.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setView("EVENTS");

                      setSelectedModule(null);
                    }}
                    className="rounded-lg border border-white/10 bg-[#1a2238] p-2 text-white/60 transition-colors hover:border-white/20 hover:text-white"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <h1 className="text-xl font-semibold sm:text-2xl md:text-3xl">
                    {selectedEvent.name} Modules
                  </h1>
                </div>
              </div>

              <p className="mb-4 text-xs text-white/60 sm:text-sm">
                Select an event module to view all the registrations
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {MODULES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedModule(m);
                        setView("RESPONSES");

                        void fetchRegistrations(m);
                      }}
                      className="flex h-full min-h-[180px] flex-col rounded-lg border border-white/10 bg-[#1a2238] p-5 text-left shadow-lg transition-colors hover:border-white/20 focus:ring-2 focus:ring-blue-500"
                    >
                      <div
                        className={`${m.iconColor} mb-4 w-fit rounded-lg p-2.5`}
                      >
                        <Icon size={24} />
                      </div>
                      <h3 className="text-base font-semibold sm:text-lg">
                        {m.name}
                      </h3>
                      <p className="mt-2 flex-1 text-xs text-white/60 sm:text-sm">
                        {m.desc}
                      </p>

                      <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
                        <span className="text-xs font-medium text-blue-400">
                          View Registrations
                        </span>
                        <ArrowRight size={12} className="text-blue-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ))}

        {/* ================= RESPONSES (Registrations) ================= */}

        {view === "RESPONSES" && selectedModule && (
          <>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setView("MODULES");

                    setSelectedModule(null);
                  }}
                  className="rounded-lg border border-white/10 bg-[#1a2238] p-2 text-white/60 transition-colors hover:border-white/20 hover:text-white lg:hidden"
                >
                  <ChevronLeft size={20} />
                </button>
                <h1 className="flex items-center gap-3 text-xl font-semibold sm:text-2xl md:text-3xl">
                  <Database size={24} className="text-blue-400" />
                  {selectedModule.name}
                </h1>
              </div>

              <button
                onClick={() => {
                  setView("MODULES");

                  setSelectedModule(null);
                }}
                className="hidden flex-shrink-0 items-center gap-1 rounded border border-white/10 bg-[#1a2238] px-3 py-2 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white lg:flex"
              >
                <ChevronLeft size={18} />
                <span>Back to Modules</span>
              </button>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 py-10 text-center text-red-500">
                <p>{error}</p>
                <button
                  onClick={() => void fetchRegistrations(selectedModule)}
                  className="mt-4 rounded bg-red-500/20 px-4 py-2 text-sm text-red-300 hover:bg-red-500/30"
                >
                  Retry Connection
                </button>
              </div>
            ) : (
              <DataTable
                columns={registrationColumns}
                rows={registrations}
                getRowId={(r, index) => r.id ?? String(index)}
                loading={loading}
                searchPlaceholder="Filter registrations..."
                searchText={(r) => JSON.stringify(r)}
                emptyMessage="No registration records found for this module."
                exportFileName={`${selectedModule.name}_Registrations.csv`}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
