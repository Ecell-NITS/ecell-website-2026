"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import {
  Trash2,
  X,
  Reply,
  Clock,
  Eye,
  RefreshCw,
  Mail,
  MailOpen,
} from "lucide-react";

import adminApi from "@/lib/adminApi";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

/* ================= TYPES ================= */

interface Query {
  id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt: string;
}

type MessageFilter = "ALL" | "UNREAD" | "READ";

/* ================= HELPERS ================= */

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

/* ================= PAGE ================= */

export default function AdminMessagesPage() {
  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<MessageFilter>("ALL");
  const [activeMessage, setActiveMessage] = useState<Query | null>(null);
  const [compose, setCompose] = useState({
    open: false,
    to: "",
    subject: "",
    body: "",
  });
  const [deleteTarget, setDeleteTarget] = useState<Query | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchQueries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<Query[]>("/api/query");
      setQueries(res.data);
    } catch {
      setError("Failed to fetch messages. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchQueries();
  }, [fetchQueries]);

  const unreadCount = queries.filter((q) => !q.read).length;

  const filteredQueries = useMemo(() => {
    if (filter === "UNREAD") return queries.filter((q) => !q.read);
    if (filter === "READ") return queries.filter((q) => q.read);
    return queries;
  }, [queries, filter]);

  const handleMarkRead = async (id: string) => {
    try {
      await adminApi.patch(`/api/query/${id}/read`);
      setQueries((prev) =>
        prev.map((q) => (q.id === id ? { ...q, read: true } : q)),
      );
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) =>
        prev?.id === id ? { ...prev, read: true } : prev,
      );
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkUnread = async (id: string) => {
    try {
      await adminApi.patch(`/api/query/${id}/unread`);
      setQueries((prev) =>
        prev.map((q) => (q.id === id ? { ...q, read: false } : q)),
      );
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) =>
        prev?.id === id ? { ...prev, read: false } : prev,
      );
    } catch {
      toast.error("Failed to mark as unread");
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await adminApi.delete(`/api/query/${id}`);
      setQueries((prev) => prev.filter((q) => q.id !== id));
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) => (prev?.id === id ? null : prev));
      toast.success("Message deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete message");
    } finally {
      setDeleting(false);
    }
  };

  const openReply = (q: Query) => {
    setCompose({
      open: true,
      to: q.email,
      subject: `Re: Query from ${q.name}`,
      body: "",
    });
  };

  const columns = useMemo<DataTableColumn<Query>[]>(
    () => [
      {
        id: "from",
        header: "From",
        value: (q) => `${q.name} ${q.email}`,
        render: (q) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {q.name}
            </p>
            <p className="truncate text-xs text-white/50">{q.email}</p>
          </div>
        ),
      },
      {
        id: "message",
        header: "Message",
        value: (q) => q.message,
        render: (q) => (
          <p className="line-clamp-2 max-w-md text-xs text-white/70">
            {q.message}
          </p>
        ),
      },
      {
        id: "createdAt",
        header: "Received",
        value: (q) => q.createdAt,
        render: (q) => (
          <span className="flex items-center gap-1 text-xs whitespace-nowrap text-white/50">
            <Clock size={12} /> {timeAgo(q.createdAt)}
          </span>
        ),
      },
      {
        id: "read",
        header: "Status",
        value: (q) => (q.read ? "Read" : "Unread"),
        render: (q) =>
          q.read ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-white/60 uppercase">
              <MailOpen size={12} /> Read
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-blue-400 uppercase">
              <Mail size={12} /> Unread
            </span>
          ),
      },
      {
        id: "actions",
        header: "Actions",
        headerClassName: "text-right",
        className: "text-right",
        render: (q) => (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => setActiveMessage(q)}
              className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
            >
              <Eye size={14} /> Read
            </button>
            <button
              onClick={() => openReply(q)}
              title="Reply"
              className="text-white/60 transition-colors hover:text-blue-400"
            >
              <Reply size={14} />
            </button>
            <button
              onClick={() =>
                void (q.read ? handleMarkUnread(q.id) : handleMarkRead(q.id))
              }
              className="text-xs whitespace-nowrap text-white/60 hover:text-white"
            >
              {q.read ? "Mark Unread" : "Mark Read"}
            </button>
            <button
              onClick={() => setDeleteTarget(q)}
              title="Delete"
              className="text-white/60 transition-colors hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    // Handlers read latest state through functional updates only.
    [],
  );

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="4xl:ml-80 flex-1 p-4 pt-20 sm:p-6 sm:pt-24 lg:ml-64 lg:p-8 2xl:ml-72">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between sm:mb-8">
          <h1 className="text-xl font-semibold sm:text-2xl lg:text-3xl">
            Messages
          </h1>
          <button
            onClick={() => void fetchQueries()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={filteredQueries}
          getRowId={(q) => q.id}
          loading={loading && queries.length === 0}
          error={error}
          searchPlaceholder="Search messages..."
          searchText={(q) => `${q.name} ${q.email} ${q.message}`}
          emptyMessage={
            queries.length === 0
              ? "No messages yet. Queries from the contact form will appear here."
              : "No messages match this filter."
          }
          exportFileName="messages.csv"
          toolbar={
            <div className="flex gap-1.5">
              {(["ALL", "UNREAD", "READ"] as MessageFilter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold tracking-wide uppercase transition-all ${
                    filter === f
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {f === "ALL" ? "All" : f === "UNREAD" ? "Unread" : "Read"}
                  {f === "UNREAD" && unreadCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-blue-500/30 px-1.5 py-0.5 text-[10px]">
                      {unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          }
        />
      </main>

      {/* ================= DELETE CONFIRM DIALOG ================= */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Message?"
        message="This message will be permanently removed. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget.id);
        }}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />

      {/* ================= READ MORE POPUP ================= */}
      {activeMessage && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-xl rounded-xl border border-white/10 bg-[#121a2f] shadow-xl">
            <button
              onClick={() => setActiveMessage(null)}
              className="absolute top-4 right-4 text-white/60 hover:text-white"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 border-b border-white/10 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600/30 text-sm font-semibold">
                {activeMessage.name[0]}
              </div>
              <div>
                <p className="text-sm font-semibold">{activeMessage.name}</p>
                <p className="text-xs text-white/50">
                  {activeMessage.email} • {timeAgo(activeMessage.createdAt)}
                </p>
              </div>
            </div>

            <div className="p-5 text-sm leading-relaxed text-white/80">
              {activeMessage.message}
            </div>

            <div className="flex flex-col items-start justify-between gap-3 border-t border-white/10 p-5 sm:flex-row sm:items-center">
              <button
                onClick={() => openReply(activeMessage)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500 sm:w-auto"
              >
                <Reply size={16} /> Reply
              </button>

              <button
                onClick={() => {
                  if (activeMessage.read) {
                    void handleMarkUnread(activeMessage.id);
                  } else {
                    void handleMarkRead(activeMessage.id);
                  }
                }}
                className="text-sm text-white/70 hover:text-white"
              >
                {activeMessage.read ? "Mark as Unread" : "Mark as Read"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= EMAIL POPUP ================= */}
      {compose.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
          <div className="w-full max-w-xl rounded-xl border border-white/10 bg-[#121a2f] p-6">
            <div className="mb-4 flex justify-between">
              <h3 className="font-semibold">Reply Email</h3>
              <X
                className="cursor-pointer"
                size={20}
                onClick={() => setCompose({ ...compose, open: false })}
              />
            </div>

            <input
              className="mb-3 w-full rounded border border-white/20 bg-transparent p-3 text-sm"
              value={compose.to}
              readOnly
            />
            <input
              className="mb-3 w-full rounded border border-white/20 bg-transparent p-3 text-sm"
              placeholder="Subject"
              value={compose.subject}
              onChange={(e) =>
                setCompose({ ...compose, subject: e.target.value })
              }
            />
            <textarea
              className="mb-4 h-32 w-full rounded border border-white/20 bg-transparent p-3 text-sm"
              placeholder="Type your reply..."
              value={compose.body}
              onChange={(e) => setCompose({ ...compose, body: e.target.value })}
            />

            <button
              className="w-full rounded bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500 sm:w-auto"
              onClick={() => {
                const subject = encodeURIComponent(compose.subject);
                const body = encodeURIComponent(compose.body);
                window.location.href = `mailto:${compose.to}?subject=${subject}&body=${body}`;
                setCompose({ ...compose, open: false });
              }}
            >
              Send Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
