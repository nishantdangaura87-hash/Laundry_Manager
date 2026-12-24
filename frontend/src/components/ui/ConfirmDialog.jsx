import Button from "./Button";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  confirmVariant = "primary",
  secondaryLabel,
  onSecondary,
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmStyle =
    confirmVariant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-dialog-title"
          className="text-lg font-bold text-slate-900"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={busy}
            className="min-h-10 border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            {cancelLabel}
          </Button>
          {secondaryLabel && onSecondary && (
            <Button
              type="button"
              variant="outline"
              onClick={onSecondary}
              disabled={busy}
              className="min-h-10"
            >
              {secondaryLabel}
            </Button>
          )}
          <Button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-10 ${confirmStyle}`}
          >
            {busy ? "Working..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
