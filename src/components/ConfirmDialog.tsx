interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-sm rounded-[6px] border border-[#3f434a] bg-[#1c1e23] shadow-2xl">
        <div className="border-b border-[#34373d] bg-[#25282e] px-4 py-3">
          <h3 id="confirm-dialog-title" className="text-[14px] font-bold text-white">
            {title}
          </h3>
        </div>
        <p className="px-4 py-4 text-[13px] leading-relaxed text-[#d1d5db]">{message}</p>
        <div className="flex items-center justify-end gap-2 border-t border-[#34373d] bg-[#181a1e] px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[3px] border border-[#3f434a] bg-[#24272d] px-3.5 py-1.5 text-[12.5px] font-medium text-[#d1d5db] hover:bg-[#2f333b]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            data-testid="confirm-action-btn"
            className="rounded-[3px] bg-[#991b1b] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#b91c1c]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
