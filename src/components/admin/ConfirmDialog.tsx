"use client";

import { useEffect, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Info,
  Loader2,
  Trash2,
} from "lucide-react";

export type ConfirmDialogVariant = "danger" | "primary" | "success" | "warning";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const VARIANT_STYLES: Record<
  ConfirmDialogVariant,
  { iconWrap: string; button: string }
> = {
  danger: {
    iconWrap: "bg-red-500/20 text-red-400",
    button: "bg-red-600 text-white hover:bg-red-500",
  },
  primary: {
    iconWrap: "bg-blue-500/20 text-blue-400",
    button: "bg-blue-600 text-white hover:bg-blue-500",
  },
  success: {
    iconWrap: "bg-green-500/20 text-green-400",
    button: "bg-green-600 text-white hover:bg-green-500",
  },
  warning: {
    iconWrap: "bg-yellow-500/20 text-yellow-400",
    button: "bg-yellow-600 text-white hover:bg-yellow-500",
  },
};

function VariantIcon({
  variant,
  size,
}: {
  variant: ConfirmDialogVariant;
  size: number;
}) {
  if (variant === "success") return <CheckCircle size={size} />;
  if (variant === "primary") return <Info size={size} />;
  if (variant === "warning") return <AlertTriangle size={size} />;
  return <Trash2 size={size} />;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const styles = VARIANT_STYLES[variant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0f1729] p-6 text-center shadow-2xl"
      >
        <div className="mb-4 flex justify-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ${styles.iconWrap}`}
          >
            <VariantIcon variant={variant} size={22} />
          </div>
        </div>

        <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
        <div className="mb-6 text-sm leading-relaxed text-white/60">
          {message}
        </div>

        <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition disabled:opacity-50 ${styles.button}`}
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
