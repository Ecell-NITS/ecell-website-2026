"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import { Plus, MapPin, Users, Pencil, Trash2, X, Upload } from "lucide-react";
import adminApi from "@/lib/adminApi";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

/* ================= TYPES ================= */
type WebinarStatus = "DRAFT" | "OPEN" | "CLOSED" | "ENDED";

interface Webinar {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  tags: string[];
  description: string;
  registered: number;
  status: WebinarStatus;
  poster?: string;
}

interface ApiWebinar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  time: string | null;
  venue: string | null;
  tags: string[];
  coverImage: string | null;
  registered: number;
  status: WebinarStatus;
}

type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

function fromApi(w: ApiWebinar): Webinar {
  return {
    id: w.id,
    title: w.title,
    date: w.date ? w.date.slice(0, 10) : "",
    time: w.time ?? "",
    venue: w.venue ?? "",
    tags: w.tags ?? [],
    description: w.description ?? "",
    registered: w.registered ?? 0,
    status: w.status,
    poster: w.coverImage ?? "",
  };
}

const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dysisk9kx";
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "webinarupload";

const STATUS_LABELS: Record<WebinarStatus, string> = {
  OPEN: "Registration Open",
  CLOSED: "Registration Closed",
  DRAFT: "Draft",
  ENDED: "Ended",
};

/* ================= PAGE ================= */
export default function AdminWebinarsPage() {
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Webinar | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{
    id: string;
    type: "close" | "delete";
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchWebinars = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ data: ApiWebinar[] }>("/api/webinars");
      setWebinars((res.data.data ?? []).map(fromApi));
    } catch (err) {
      setError(errorText(err, "Failed to load webinars."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWebinars();
  }, [fetchWebinars]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (webinar: Webinar) => {
    setEditing(webinar);
    setModalOpen(true);
  };

  const saveWebinar = async (data: Webinar) => {
    setSaving(true);
    const poster = data.poster?.trim();
    const payload = {
      title: data.title.trim(),
      description: data.description.trim(),
      date: data.date,
      time: data.time.trim(),
      venue: data.venue.trim(),
      tags: data.tags.map((t) => t.trim()).filter(Boolean),
      coverImage: poster ?? null,
      status: data.status,
    };

    try {
      if (editing) {
        const res = await adminApi.put<{ data: ApiWebinar }>(
          `/api/webinars/${editing.id}`,
          payload,
        );
        const saved = fromApi(res.data.data);
        setWebinars((prev) =>
          prev.map((w) => (w.id === editing.id ? saved : w)),
        );
        toast.success("Webinar updated");
      } else {
        const res = await adminApi.post<{ data: ApiWebinar }>("/api/webinars", {
          ...payload,
          status: "OPEN",
        });
        const saved = fromApi(res.data.data);
        setWebinars((prev) => [saved, ...prev]);
        toast.success("Webinar added");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(errorText(err, "Failed to save webinar"));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === "close") {
        const res = await adminApi.patch<{ data: ApiWebinar }>(
          `/api/webinars/${confirm.id}/close`,
        );
        const saved = fromApi(res.data.data);
        setWebinars((prev) =>
          prev.map((w) => (w.id === confirm.id ? saved : w)),
        );
        toast.success("Registration closed");
      } else {
        await adminApi.delete(`/api/webinars/${confirm.id}`);
        setWebinars((prev) => prev.filter((w) => w.id !== confirm.id));
        toast.success("Webinar deleted");
      }
      setConfirm(null);
    } catch (err) {
      toast.error(
        errorText(
          err,
          confirm.type === "close"
            ? "Failed to close registration"
            : "Failed to delete webinar",
        ),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns = useMemo<DataTableColumn<Webinar>[]>(
    () => [
      {
        id: "title",
        header: "Webinar",
        value: (w) => w.title,
        render: (w) => (
          <div className="max-w-xs min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {w.title}
            </p>
            <p className="mt-0.5 text-xs text-white/50">
              {w.date}
              {w.time ? ` · ${w.time}` : ""}
            </p>
          </div>
        ),
      },
      {
        id: "venue",
        header: "Venue",
        value: (w) => w.venue,
        render: (w) => (
          <span className="flex items-center gap-1 text-xs text-white/70">
            <MapPin size={12} /> {w.venue || "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        value: (w) => STATUS_LABELS[w.status],
        render: (w) => (
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold whitespace-nowrap uppercase ${
              w.status === "OPEN"
                ? "bg-green-500/20 text-green-400"
                : w.status === "CLOSED"
                  ? "bg-yellow-500/20 text-yellow-400"
                  : "bg-white/10 text-white/60"
            }`}
          >
            {STATUS_LABELS[w.status]}
          </span>
        ),
      },
      {
        id: "registered",
        header: "Registered",
        value: (w) => w.registered,
        render: (w) => (
          <span className="flex items-center gap-1 text-xs whitespace-nowrap text-white/70">
            <Users size={12} /> {w.registered}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        headerClassName: "text-right",
        className: "text-right",
        render: (w) => (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => openEdit(w)}
              className="flex items-center gap-1 text-xs whitespace-nowrap text-white/70 hover:text-white"
            >
              <Pencil size={12} /> Edit
            </button>

            {w.status === "OPEN" && (
              <button
                onClick={() => setConfirm({ id: w.id, type: "close" })}
                className="text-xs whitespace-nowrap text-yellow-400 hover:text-yellow-300"
              >
                Close Reg
              </button>
            )}

            <button
              onClick={() => setConfirm({ id: w.id, type: "delete" })}
              title="Delete webinar"
              className="text-white/60 transition-colors hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="4xl:p-16 4xl:ml-80 flex-1 p-3 pt-20 sm:p-4 sm:pt-24 md:p-6 lg:ml-64 lg:p-8 lg:pt-0 2xl:ml-72 2xl:p-12">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:gap-6 2xl:mb-12">
          <div>
            <h1 className="4xl:text-5xl text-xl font-semibold sm:text-2xl lg:text-3xl 2xl:text-4xl">
              Webinars
            </h1>
            <p className="4xl:text-lg mt-1 text-xs text-white/50 sm:text-sm 2xl:text-base">
              Manage your upcoming and past webinar sessions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={openAdd}
              className="4xl:px-8 4xl:py-4 4xl:text-lg flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs whitespace-nowrap hover:bg-blue-500 sm:px-4 sm:text-sm 2xl:px-6 2xl:py-3 2xl:text-base"
            >
              <Plus size={16} className="2xl:h-5 2xl:w-5" /> Add Webinar
            </button>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={webinars}
          getRowId={(w) => w.id}
          loading={loading}
          error={error}
          searchPlaceholder="Search webinars..."
          emptyMessage="No webinars yet. Add one to get started."
          exportFileName="webinars.csv"
        />
      </main>

      {/* ================= ADD / EDIT MODAL ================= */}
      {modalOpen && (
        <WebinarModal
          initial={editing}
          saving={saving}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          onSave={(w) => void saveWebinar(w)}
        />
      )}

      {/* ================= CONFIRM MODAL ================= */}
      <ConfirmDialog
        open={confirm !== null}
        title="Are you sure?"
        message={
          confirm?.type === "close"
            ? "This will close registration for this webinar."
            : "This webinar will be permanently removed."
        }
        confirmLabel={
          confirm?.type === "close" ? "Close Registration" : "Delete"
        }
        variant={confirm?.type === "close" ? "warning" : "danger"}
        loading={confirmLoading}
        onConfirm={() => void handleConfirm()}
        onCancel={() => {
          if (!confirmLoading) setConfirm(null);
        }}
      />
    </div>
  );
}

/* ================= MODAL COMPONENT ================= */
function WebinarModal({
  initial,
  saving,
  onClose,
  onSave,
}: {
  initial: Webinar | null;
  saving: boolean;
  onClose: () => void;
  onSave: (w: Webinar) => void;
}) {
  const [form, setForm] = useState<Webinar>({
    id: initial?.id ?? "",
    title: initial?.title ?? "",
    date: initial?.date ?? "",
    time: initial?.time ?? "",
    venue: initial?.venue ?? "",
    tags: initial?.tags ?? [],
    description: initial?.description ?? "",
    registered: initial?.registered ?? 0,
    status: initial?.status ?? "OPEN",
    poster: initial?.poster ?? "",
  });

  const [uploading, setUploading] = useState(false);

  /* ---------- CLOUDINARY UPLOAD ---------- */
  const uploadPoster = async (file: File) => {
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      type CloudinaryResponse = {
        secure_url: string;
      };

      const data = (await res.json()) as CloudinaryResponse;
      setForm((prev) => ({ ...prev, poster: data.secure_url }));
    } catch {
      toast.error("Failed to upload poster");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-md sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1a2238] sm:max-w-lg sm:rounded-2xl 2xl:max-w-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6 2xl:px-8">
          <h3 className="4xl:text-xl text-sm font-semibold sm:text-base 2xl:text-lg">
            {initial ? "Edit Webinar" : "Add New Webinar"}
          </h3>
          <X
            onClick={onClose}
            className="4xl:w-6 4xl:h-6 flex-shrink-0 cursor-pointer text-white/60 hover:text-white 2xl:h-5 2xl:w-5"
          />
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-6 2xl:p-8">
          {/* Poster */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Webinar Poster
          </label>

          <label
            htmlFor="poster"
            className="4xl:h-64 flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/30 text-white/50 hover:border-blue-500 sm:h-36 2xl:h-48 2xl:rounded-xl"
          >
            {uploading ? (
              <span className="4xl:text-lg text-xs sm:text-sm 2xl:text-base">
                Uploading...
              </span>
            ) : form.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.poster || "/placeholder.svg"}
                alt="Poster"
                className="h-full w-full rounded-lg object-cover"
              />
            ) : (
              <>
                <Upload size={20} className="4xl:w-8 4xl:h-8 2xl:h-6 2xl:w-6" />
                <span className="4xl:text-lg text-xs sm:text-sm 2xl:text-base">
                  Click to upload or drag and drop
                </span>
                <span className="4xl:text-base text-[10px] sm:text-xs 2xl:text-sm">
                  JPG, PNG • Recommended 800×400
                </span>
              </>
            )}

            <input
              id="poster"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  void uploadPoster(e.target.files[0]);
                }
              }}
            />
          </label>

          {/* Title */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Title
          </label>
          <input
            className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
            placeholder="e.g. Masterclass: Advanced UI Design"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:gap-4">
            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Date
              </label>
              <input
                type="date"
                className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Time
              </label>
              <input
                className="4xl:px-5 4xl:py-4 w-full resize-none rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                placeholder="10:00 AM – 11:30 AM IST"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </div>
          </div>

          {/* Venue */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Venue
          </label>
          <input
            className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
            placeholder="Zoom / Google Meet / Auditorium"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
          />

          {/* Tags */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Tags (comma separated)
          </label>
          <input
            className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
            placeholder="ai, design, frontend"
            value={form.tags.join(", ")}
            onChange={(e) =>
              setForm({
                ...form,
                tags: e.target.value.split(","),
              })
            }
          />

          {/* Description */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Description
          </label>
          <textarea
            className="w-full resize-none rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3"
            placeholder="Write detailed webinar description here..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/10 px-4 py-4 sm:flex-row sm:gap-4 sm:px-6 2xl:px-8">
          <button
            onClick={onClose}
            disabled={saving}
            className="4xl:px-5 4xl:py-3 4xl:text-lg px-3 py-2 text-xs text-white/60 hover:text-white disabled:opacity-50 sm:text-sm 2xl:px-4 2xl:py-2.5 2xl:text-base"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={saving}
            className="4xl:px-8 4xl:py-3 4xl:text-lg rounded-lg bg-blue-600 px-3 py-2 text-xs hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm 2xl:px-6 2xl:py-2.5 2xl:text-base"
          >
            {saving ? "Saving..." : "Save Webinar"}
          </button>
        </div>
      </div>
    </div>
  );
}
