import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import Button from '../Button';
import { useDialogA11y } from '../modules/useDialogA11y';
import { dialogPopIn } from '../../utils/motion';

export default function ConfirmSendDialog({
  isOpen,
  isScheduling,
  studentCount,
  title,
  attachmentName,
  whenLabel,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  useDialogA11y(isOpen, onClose, dialogRef);

  useGSAP(
    () => {
      if (isOpen && dialogRef.current) {
        dialogPopIn(dialogRef.current);
      }
    },
    { dependencies: [isOpen] }
  );

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-send-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-6"
      >
        <h2
          id="confirm-send-title"
          className="text-xl font-extrabold text-ink"
        >
          {isScheduling
            ? `Schedule for all ${studentCount} students?`
            : `Send to all ${studentCount} students?`}
        </h2>

        <dl className="mt-4 space-y-2.5 rounded-xl border border-line bg-page p-4 text-sm">
          <div>
            <dt className="font-semibold text-ink-soft">Title</dt>
            <dd className="font-bold text-ink">{title}</dd>
          </div>
          {attachmentName && (
            <div>
              <dt className="font-semibold text-ink-soft">Attachment</dt>
              <dd className="font-semibold text-ink">{attachmentName}</dd>
            </div>
          )}
          <div>
            <dt className="font-semibold text-ink-soft">Audience</dt>
            <dd className="font-semibold text-ink">
              All {studentCount} students
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink-soft">When</dt>
            <dd className="font-semibold text-ink">{whenLabel}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Go back
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            {isScheduling ? 'Schedule' : 'Publish'}
          </Button>
        </div>
      </div>
    </div>
  );
}
