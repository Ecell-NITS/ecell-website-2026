/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-floating-promises */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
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
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

interface ApiBlog {
  id: string;
  title: string;
  intro?: string;
  content?: string;
  tag?: string;
  writerName?: string;
  writerEmail?: string;
  subject?: string;
  text?: string;
  isAccepted?: boolean;
  timeStamp?: string;
  createdAt?: string;
  likes?: string[];
  authorId?: string;
  status?: string;
}

type FilterType = "all" | "pending" | "accepted";

export default function AdminBlogsPage() {
  const { user: authUser, loading: isLoading } = useAuth();
  const router = useRouter();
  const [blogs, setBlogs] = useState<ApiBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{
    type: "approve" | "reject" | "delete";
    blog: ApiBlog;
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

  // Fetch all blogs
  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const { data } = await api.get("/blog/getblogs");
        const blogsData = Array.isArray(data) ? data : (data.data ?? []);
        setBlogs(blogsData as ApiBlog[]);
      } catch (err: unknown) {
        const error = err as { response?: { data?: { message?: string } } };
        toast.error(error.response?.data?.message ?? "Failed to load blogs");
      } finally {
        setLoading(false);
      }
    };
    fetchBlogs();
  }, []);

  const handleApprove = async (blog: ApiBlog) => {
    setUpdatingId(blog.id);
    try {
      await api.post(`/blog/publishBlog/${blog.id}`);
      setBlogs((prev) =>
        prev.map((b) =>
          b.id === blog.id
            ? { ...b, isAccepted: true, status: "published" }
            : b,
        ),
      );
      toast.success("Blog approved!");
      setDialog(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? "Failed to approve blog");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReject = async (blog: ApiBlog) => {
    setUpdatingId(blog.id);
    try {
      await api.delete(`/blog/deleteBlog/${blog.id}`);
      setBlogs((prev) => prev.filter((b) => b.id !== blog.id));
      toast.success("Blog rejected and deleted");
      setDialog(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? "Failed to delete blog");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (blog: ApiBlog) => {
    setUpdatingId(blog.id);
    try {
      await api.delete(`/blog/deleteBlog/${blog.id}`);
      setBlogs((prev) => prev.filter((b) => b.id !== blog.id));
      toast.success("Blog deleted");
      setDialog(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? "Failed to delete blog");
    } finally {
      setUpdatingId(null);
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
    const text = blog.intro ?? blog.subject ?? blog.content ?? blog.text ?? "";
    const clean = text.replace(/<[^>]*>/g, "");
    return clean.length > 200 ? clean.substring(0, 200) + "..." : clean;
  };

  const columns = useMemo<DataTableColumn<ApiBlog>[]>(
    () => [
      {
        id: "status",
        header: "Status",
        value: (b) => (b.isAccepted ? "Accepted" : "Pending"),
        render: (b) =>
          b.isAccepted ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-green-500/30 bg-green-500/20 px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-green-400 uppercase">
              <CheckCircle size={12} />
              Accepted
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-yellow-500/30 bg-yellow-500/20 px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-yellow-400 uppercase">
              <Clock size={12} />
              Pending
            </span>
          ),
      },
      {
        id: "title",
        header: "Title",
        value: (b) => b.title ?? "",
        render: (b) => (
          <p className="max-w-xs truncate text-sm font-bold text-white">
            {b.title}
          </p>
        ),
      },
      {
        id: "author",
        header: "Author",
        value: (b) => b.writerName ?? b.writerEmail ?? "Anonymous",
        render: (b) => (
          <span className="flex items-center gap-1 text-xs text-gray-400">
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
        value: (b) => b.timeStamp ?? b.createdAt ?? "",
        render: (b) =>
          (b.timeStamp ?? b.createdAt) ? (
            <span className="text-xs whitespace-nowrap text-gray-400">
              {new Date(b.timeStamp ?? b.createdAt!).toLocaleDateString()}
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
        render: (b) => (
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

            <Link
              href={`/blog/draft/${b.id}`}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-blue-400 transition-all hover:bg-blue-600/30"
            >
              <ExternalLink size={14} />
              Preview
            </Link>

            {!b.isAccepted && (
              <Link
                href={`/dashboard/edit_blog/${b.id}`}
                className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-all hover:bg-white/20"
              >
                <Pencil size={14} />
                Edit
              </Link>
            )}

            {!b.isAccepted && (
              <button
                onClick={() => setDialog({ type: "approve", blog: b })}
                disabled={updatingId === b.id}
                className="flex items-center gap-1.5 rounded-lg bg-green-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-green-400 transition-all hover:bg-green-600/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updatingId === b.id ? (
                  <div className="h-3 w-3 animate-spin rounded-full border border-green-400/30 border-t-green-400" />
                ) : (
                  <CheckCircle size={14} />
                )}
                Approve
              </button>
            )}

            {!b.isAccepted && (
              <button
                onClick={() => setDialog({ type: "reject", blog: b })}
                disabled={updatingId === b.id}
                className="flex items-center gap-1.5 rounded-lg bg-red-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-red-400 transition-all hover:bg-red-600/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updatingId === b.id ? (
                  <div className="h-3 w-3 animate-spin rounded-full border border-red-400/30 border-t-red-400" />
                ) : (
                  <XCircle size={14} />
                )}
                Reject
              </button>
            )}

            {b.isAccepted && (
              <button
                onClick={() => setDialog({ type: "delete", blog: b })}
                disabled={updatingId === b.id}
                className="flex items-center gap-1.5 rounded-lg bg-red-600/20 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-red-400 transition-all hover:bg-red-600/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updatingId === b.id ? (
                  <div className="h-3 w-3 animate-spin rounded-full border border-red-400/30 border-t-red-400" />
                ) : (
                  <Trash2 size={14} />
                )}
                Delete
              </button>
            )}
          </div>
        ),
      },
    ],
    [updatingId],
  );

  const dialogTitle =
    dialog?.type === "approve"
      ? "Approve Blog"
      : dialog?.type === "reject"
        ? "Reject Blog"
        : "Delete Blog";

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#0b1220] to-[#060b16] text-white">
      <main className="flex w-full flex-col items-center justify-center px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:pt-8 xl:px-8 2xl:ml-72 2xl:px-10 2xl:pt-10">
        {/* Header */}
        <div className="mb-6 w-full max-w-6xl">
          <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
            <FileText className="text-blue-400" />
            Blog Management
          </h1>
          <p className="mt-1 text-white/60">
            {blogs.length} total · {pendingCount} pending · {acceptedCount}{" "}
            accepted
          </p>
        </div>

        <div className="w-full max-w-6xl">
          <DataTable
            columns={columns}
            rows={filteredBlogs}
            getRowId={(b) => b.id}
            loading={loading}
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
        </div>

        <ConfirmDialog
          open={dialog !== null}
          title={dialogTitle}
          message={
            dialog ? (
              <>
                {dialog.type === "approve" ? (
                  <>
                    Are you sure you want to approve{" "}
                    <span className="font-semibold text-white">
                      &quot;{dialog.blog.title}&quot;
                    </span>
                    ? It will be visible to all users.
                  </>
                ) : (
                  <>
                    Are you sure you want to{" "}
                    {dialog.type === "reject" ? "reject" : "delete"}{" "}
                    <span className="font-semibold text-white">
                      &quot;{dialog.blog.title}&quot;
                    </span>
                    ? This will permanently remove the blog.
                  </>
                )}
                {dialog.blog.writerName && (
                  <span className="mt-2 block text-xs text-gray-500">
                    by {dialog.blog.writerName}
                    {dialog.blog.writerEmail
                      ? ` (${dialog.blog.writerEmail})`
                      : ""}
                  </span>
                )}
              </>
            ) : (
              ""
            )
          }
          confirmLabel={
            dialog?.type === "approve"
              ? "Yes, Approve"
              : dialog?.type === "reject"
                ? "Yes, Reject"
                : "Yes, Delete"
          }
          variant={dialog?.type === "approve" ? "success" : "danger"}
          loading={updatingId !== null}
          onConfirm={() => {
            if (!dialog) return;
            if (dialog.type === "approve") void handleApprove(dialog.blog);
            else if (dialog.type === "reject") void handleReject(dialog.blog);
            else void handleDelete(dialog.blog);
          }}
          onCancel={() => {
            if (updatingId === null) setDialog(null);
          }}
        />
      </main>
    </div>
  );
}
