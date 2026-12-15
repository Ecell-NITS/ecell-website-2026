"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  FileText,
  CheckCircle,
  XCircle,
  Trash2,
  Eye,
  Clock,
  User,
  ChevronDown,
  Pencil,
  Plus,
  X,
  Upload,
  ExternalLink,
} from "lucide-react";
import adminApi from "@/lib/adminApi";
import { blogSlug } from "@/lib/utils";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

/* ================= TYPES ================= */
type BlogStatus = "draft" | "pending" | "published";
type FilterType = "all" | "pending" | "accepted";

interface ApiBlog {
  id: string;
  title: string | null;
  tag: string | null;
  intro: string | null;
  content: string | null;
  writerName: string | null;
  writerEmail: string | null;
  writerPic: string | null;
  topicPic: string | null;
  isAccepted: boolean;
  status: string | null;
  timeStamp: string | null;
  likes: string[];
}

interface BlogForm {
  id: string;
  title: string;
  tag: string;
  intro: string;
  content: string;
  writerName: string;
  writerEmail: string;
  topicPic: string;
  status: BlogStatus;
}

type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

function statusOf(blog: ApiBlog): BlogStatus {
  if (blog.status === "draft" || blog.status === "pending") {
    return blog.status;
  }
  if (blog.status === "published" || blog.isAccepted) return "published";
  return "pending";
}

function statusLabel(blog: ApiBlog) {
  const status = statusOf(blog);
  if (status === "published") return "Accepted";
  if (status === "draft") return "Draft";
  return "Pending";
}

function fromApi(blog: ApiBlog): BlogForm {
  return {
    id: blog.id,
    title: blog.title ?? "",
    tag: blog.tag ?? "",
    intro: blog.intro ?? "",
    content: blog.content ?? "",
    writerName: blog.writerName ?? "",
    writerEmail: blog.writerEmail ?? "",
    topicPic: blog.topicPic ?? "",
    status: statusOf(blog),
  };
}

const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dysisk9kx";
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "webinarupload";

/* ================= PAGE ================= */
export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<ApiBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiBlog | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{
    id: string;
    type: "approve" | "reject" | "delete";
    title: string;
    author?: string;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ data: ApiBlog[] }>("/api/admin/blogs");
      setBlogs(res.data.data ?? []);
    } catch (err) {
      setError(errorText(err, "Failed to load blogs."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBlogs();
  }, [fetchBlogs]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (blog: ApiBlog) => {
    setEditing(blog);
    setModalOpen(true);
  };

  const saveBlog = async (form: BlogForm) => {
    const title = form.title.trim();
    if (!title) {
      toast.error("Title is required");
      return;
    }

    setSaving(true);
    const payload = {
      title,
      tag: form.tag.trim(),
      intro: form.intro.trim(),
      content: form.content.trim(),
      writerName: form.writerName.trim(),
      writerEmail: form.writerEmail.trim(),
      topicPic: form.topicPic.trim(),
      status: form.status,
    };

    try {
      if (editing) {
        const res = await adminApi.put<{ data: ApiBlog }>(
          `/api/admin/blogs/${editing.id}`,
          payload,
        );
        const saved = res.data.data;
        setBlogs((prev) => prev.map((b) => (b.id === editing.id ? saved : b)));
        toast.success("Blog updated");
      } else {
        const res = await adminApi.post<{ data: ApiBlog }>(
          "/api/admin/blogs",
          payload,
        );
        const saved = res.data.data;
        setBlogs((prev) => [saved, ...prev]);
        toast.success("Blog added");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(errorText(err, "Failed to save blog"));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === "approve") {
        const res = await adminApi.patch<{ data: ApiBlog }>(
          `/api/admin/blogs/${confirm.id}/publish`,
        );
        const saved = res.data.data;
        setBlogs((prev) => prev.map((b) => (b.id === confirm.id ? saved : b)));
        toast.success("Blog approved");
      } else {
        await adminApi.delete(`/api/admin/blogs/${confirm.id}`);
        setBlogs((prev) => prev.filter((b) => b.id !== confirm.id));
        toast.success(
          confirm.type === "reject"
            ? "Blog rejected and deleted"
            : "Blog deleted",
        );
      }
      setConfirm(null);
    } catch (err) {
      toast.error(
        errorText(
          err,
          confirm.type === "approve"
            ? "Failed to approve blog"
            : "Failed to delete blog",
        ),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const filteredBlogs = useMemo(() => {
    if (filter === "pending") return blogs.filter((b) => !b.isAccepted);
    if (filter === "accepted") return blogs.filter((b) => b.isAccepted);
    return blogs;
  }, [blogs, filter]);

  const pendingCount = blogs.filter((b) => !b.isAccepted).length;
  const acceptedCount = blogs.filter((b) => b.isAccepted).length;

  const getPreview = (blog: ApiBlog) => {
    const text = blog.intro ?? blog.content ?? "";
    const clean = text.replace(/<[^>]*>/g, "");
    return clean.length > 200 ? clean.substring(0, 200) + "..." : clean;
  };

  const columns = useMemo<DataTableColumn<ApiBlog>[]>(
    () => [
      {
        id: "status",
        header: "Status",
        value: (b) => statusLabel(b),
        render: (b) => {
          const status = statusOf(b);
          return (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap uppercase ${
                status === "published"
                  ? "border-green-500/30 bg-green-500/20 text-green-400"
                  : status === "draft"
                    ? "border-white/20 bg-white/10 text-white/60"
                    : "border-yellow-500/30 bg-yellow-500/20 text-yellow-400"
              }`}
            >
              {status === "published" ? (
                <CheckCircle size={12} />
              ) : (
                <Clock size={12} />
              )}
              {statusLabel(b)}
            </span>
          );
        },
      },
      {
        id: "title",
        header: "Title",
        value: (b) => b.title ?? "",
        render: (b) => (
          <p className="max-w-xs truncate text-sm font-bold text-white">
            {b.title ?? "Untitled"}
          </p>
        ),
      },
      {
        id: "author",
        header: "Author",
        value: (b) => b.writerName ?? b.writerEmail ?? "Anonymous",
        render: (b) => (
          <span className="flex items-center gap-1 text-xs whitespace-nowrap text-gray-400">
            <User size={12} />
            {b.writerName ?? b.writerEmail ?? "Anonymous"}
          </span>
        ),
      },
      {
        id: "tag",
        header: "Tag",
        value: (b) => b.tag ?? "",
        render: (b) =>
          b.tag ? (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-gray-300">
              {b.tag}
            </span>
          ) : (
            "—"
          ),
      },
      {
        id: "date",
        header: "Date",
        value: (b) => b.timeStamp ?? "",
        render: (b) =>
          b.timeStamp && !Number.isNaN(Date.parse(b.timeStamp)) ? (
            <span className="text-xs whitespace-nowrap text-gray-400">
              {new Date(b.timeStamp).toLocaleDateString()}
            </span>
          ) : (
            "—"
          ),
      },
      {
        id: "actions",
        header: "Actions",
        headerClassName: "text-right",
        className: "text-right",
        render: (b) => {
          const slug = b.title ? blogSlug(b.title) : "";
          return (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() =>
                  setExpandedId((prev) => (prev === b.id ? null : b.id))
                }
                title="Toggle preview"
                className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white/70 transition-all hover:bg-white/20 hover:text-white"
              >
                <Eye size={14} />
                <ChevronDown size={14} />
              </button>

              {b.isAccepted ? (
                <Link
                  href={`/blog/${encodeURIComponent(slug || b.id)}`}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-blue-400 transition-all hover:bg-blue-600/30"
                >
                  <ExternalLink size={14} />
                  View
                </Link>
              ) : (
                <Link
                  href={`/blog/draft/${b.id}`}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-blue-400 transition-all hover:bg-blue-600/30"
                >
                  <ExternalLink size={14} />
                  Preview
                </Link>
              )}

              <button
                onClick={() => openEdit(b)}
                className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-all hover:bg-white/20"
              >
                <Pencil size={14} />
                Edit
              </button>

              {!b.isAccepted && (
                <button
                  onClick={() =>
                    setConfirm({
                      id: b.id,
                      type: "approve",
                      title: b.title ?? "Untitled",
                      author: b.writerName ?? b.writerEmail ?? undefined,
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-green-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-green-400 transition-all hover:bg-green-600/30"
                >
                  <CheckCircle size={14} />
                  Approve
                </button>
              )}

              {!b.isAccepted && (
                <button
                  onClick={() =>
                    setConfirm({
                      id: b.id,
                      type: "reject",
                      title: b.title ?? "Untitled",
                      author: b.writerName ?? b.writerEmail ?? undefined,
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-red-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-red-400 transition-all hover:bg-red-600/30"
                >
                  <XCircle size={14} />
                  Reject
                </button>
              )}

              {b.isAccepted && (
                <button
                  onClick={() =>
                    setConfirm({
                      id: b.id,
                      type: "delete",
                      title: b.title ?? "Untitled",
                      author: b.writerName ?? b.writerEmail ?? undefined,
                    })
                  }
                  title="Delete blog"
                  className="flex items-center gap-1.5 rounded-lg bg-red-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-red-400 transition-all hover:bg-red-600/30"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [],
  );

  const dialogTitle =
    confirm?.type === "approve"
      ? "Approve Blog"
      : confirm?.type === "reject"
        ? "Reject Blog"
        : "Delete Blog";

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="4xl:p-16 4xl:ml-80 flex-1 p-3 pt-20 sm:p-4 sm:pt-24 md:p-6 lg:ml-64 lg:p-8 lg:pt-0 2xl:ml-72 2xl:p-12">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:gap-6 2xl:mb-12">
          <div>
            <h1 className="4xl:text-5xl flex items-center gap-3 text-xl font-semibold sm:text-2xl lg:text-3xl 2xl:text-4xl">
              <FileText className="text-blue-400" />
              Blogs
            </h1>
            <p className="4xl:text-lg mt-1 text-xs text-white/50 sm:text-sm 2xl:text-base">
              {blogs.length} total · {pendingCount} pending · {acceptedCount}{" "}
              accepted
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={openAdd}
              className="4xl:px-8 4xl:py-4 4xl:text-lg flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs whitespace-nowrap hover:bg-blue-500 sm:px-4 sm:text-sm 2xl:px-6 2xl:py-3 2xl:text-base"
            >
              <Plus size={16} className="2xl:h-5 2xl:w-5" /> Add Blog
            </button>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={filteredBlogs}
          getRowId={(b) => b.id}
          loading={loading}
          error={error}
          searchPlaceholder="Search blogs..."
          emptyMessage="No blogs found."
          exportFileName="blogs.csv"
          expandedRowId={expandedId}
          renderExpandedRow={(blog) => (
            <div>
              <p className="mb-2 text-[10px] font-bold tracking-widest text-gray-500 uppercase">
                Preview
              </p>
              <p className="text-sm leading-relaxed text-gray-400">
                {getPreview(blog) || "No content available"}
              </p>
              {blog.writerEmail && (
                <p className="mt-3 text-xs text-gray-600">
                  Author email: {blog.writerEmail}
                </p>
              )}
            </div>
          )}
          toolbar={
            <div className="flex gap-2">
              {(["all", "pending", "accepted"] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold tracking-wide uppercase transition-all ${
                    filter === f
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {f}
                  {f === "pending" && pendingCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-yellow-500/20 px-1.5 py-0.5 text-[10px] text-yellow-400">
                      {pendingCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          }
        />
      </main>

      {/* ================= ADD / EDIT MODAL ================= */}
      {modalOpen && (
        <BlogModal
          initial={editing}
          saving={saving}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          onSave={(form) => void saveBlog(form)}
        />
      )}

      {/* ================= CONFIRM MODAL ================= */}
      <ConfirmDialog
        open={confirm !== null}
        title={dialogTitle}
        message={
          confirm ? (
            <>
              {confirm.type === "approve" ? (
                <>
                  Are you sure you want to approve{" "}
                  <span className="font-semibold text-white">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? It will be visible to all users.
                </>
              ) : (
                <>
                  Are you sure you want to{" "}
                  {confirm.type === "reject" ? "reject" : "delete"}{" "}
                  <span className="font-semibold text-white">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? This will permanently remove the blog.
                </>
              )}
              {confirm.author && (
                <span className="mt-2 block text-xs text-gray-500">
                  by {confirm.author}
                </span>
              )}
            </>
          ) : (
            ""
          )
        }
        confirmLabel={
          confirm?.type === "approve"
            ? "Yes, Approve"
            : confirm?.type === "reject"
              ? "Yes, Reject"
              : "Yes, Delete"
        }
        variant={confirm?.type === "approve" ? "success" : "danger"}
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
function BlogModal({
  initial,
  saving,
  onClose,
  onSave,
}: {
  initial: ApiBlog | null;
  saving: boolean;
  onClose: () => void;
  onSave: (form: BlogForm) => void;
}) {
  const [form, setForm] = useState<BlogForm>(
    initial
      ? fromApi(initial)
      : {
          id: "",
          title: "",
          tag: "",
          intro: "",
          content: "",
          writerName: "",
          writerEmail: "",
          topicPic: "",
          status: "published",
        },
  );
  const [uploading, setUploading] = useState(false);

  /* ---------- CLOUDINARY UPLOAD ---------- */
  const uploadImage = async (file: File) => {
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

      const data = (await res.json()) as { secure_url: string };
      setForm((prev) => ({ ...prev, topicPic: data.secure_url }));
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-md sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1a2238] sm:max-w-lg sm:rounded-2xl 2xl:max-w-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6 2xl:px-8">
          <h3 className="4xl:text-xl text-sm font-semibold sm:text-base 2xl:text-lg">
            {initial ? "Edit Blog" : "Add New Blog"}
          </h3>
          <X
            onClick={onClose}
            className="4xl:h-6 4xl:w-6 flex-shrink-0 cursor-pointer text-white/60 hover:text-white 2xl:h-5 2xl:w-5"
          />
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-6 2xl:p-8">
          {/* Topic Image */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Topic Image
          </label>

          <label
            htmlFor="topicPic"
            className="4xl:h-64 flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/30 text-white/50 hover:border-blue-500 sm:h-36 2xl:h-48 2xl:rounded-xl"
          >
            {uploading ? (
              <span className="4xl:text-lg text-xs sm:text-sm 2xl:text-base">
                Uploading...
              </span>
            ) : form.topicPic ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.topicPic}
                alt="Topic"
                className="h-full w-full rounded-lg object-cover"
              />
            ) : (
              <>
                <Upload size={20} className="4xl:h-8 4xl:w-8 2xl:h-6 2xl:w-6" />
                <span className="4xl:text-lg text-xs sm:text-sm 2xl:text-base">
                  Click to upload an image
                </span>
                <span className="4xl:text-base text-[10px] sm:text-xs 2xl:text-sm">
                  JPG, PNG, WebP • Max 5MB
                </span>
              </>
            )}

            <input
              id="topicPic"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  void uploadImage(e.target.files[0]);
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
            placeholder="e.g. Building your first startup"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          {/* Tag & Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:gap-4">
            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Tag
              </label>
              <input
                className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                placeholder="Technology, Innovation"
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
              />
            </div>

            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Status
              </label>
              <select
                className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as BlogStatus })
                }
              >
                <option value="published">Published</option>
                <option value="pending">Pending</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          {/* Author */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:gap-4">
            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Author Name
              </label>
              <input
                className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                placeholder="Author name"
                value={form.writerName}
                onChange={(e) =>
                  setForm({ ...form, writerName: e.target.value })
                }
              />
            </div>

            <div>
              <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
                Author Email
              </label>
              <input
                className="4xl:px-5 4xl:py-4 4xl:text-lg w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3 2xl:text-base"
                placeholder="author@example.com"
                value={form.writerEmail}
                onChange={(e) =>
                  setForm({ ...form, writerEmail: e.target.value })
                }
              />
            </div>
          </div>

          {/* Intro */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Introduction
          </label>
          <textarea
            rows={3}
            className="w-full resize-none rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3"
            placeholder="Short introduction shown above the article..."
            value={form.intro}
            onChange={(e) => setForm({ ...form, intro: e.target.value })}
          />

          {/* Content */}
          <label className="4xl:text-lg text-xs text-white/60 sm:text-sm 2xl:text-base">
            Content
          </label>
          <textarea
            rows={8}
            className="w-full rounded-lg border border-white/30 bg-[#0f172a] px-3 py-2 text-xs sm:text-sm 2xl:px-4 2xl:py-3"
            placeholder="Write the blog content here. HTML is allowed."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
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
            disabled={saving || uploading}
            className="4xl:px-8 4xl:py-3 4xl:text-lg rounded-lg bg-blue-600 px-3 py-2 text-xs hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm 2xl:px-6 2xl:py-2.5 2xl:text-base"
          >
            {saving ? "Saving..." : "Save Blog"}
          </button>
        </div>
      </div>
    </div>
  );
}
