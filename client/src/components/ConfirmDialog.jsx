import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
  tone = 'danger',
}) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="confirm-dialog-title" size="max-w-md">
      <div className="p-7 sm:p-8">
        <span
          className={`mb-5 flex h-11 w-11 items-center justify-center border ${
            tone === 'danger' ? 'border-clay/30 bg-clay-wash text-clay-deep' : 'border-line bg-stone text-ink'
          }`}
        >
          <AlertTriangle size={19} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h2 id="confirm-dialog-title" className="pr-10 font-display text-[32px] leading-[1.05] text-ink">
          {title}
        </h2>
        {description && <p className="mt-3 text-sm leading-relaxed text-ink-muted">{description}</p>}
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
            <span className="relative z-10">{cancelLabel}</span>
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`btn btn-sm ${tone === 'danger' ? 'btn-clay' : 'btn-primary'}`}
          >
            <span className="relative z-10">{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
