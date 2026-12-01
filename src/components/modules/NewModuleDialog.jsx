import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import Button from '../Button';
import { useDialogA11y } from './useDialogA11y';
import { dialogPopIn } from '../../utils/motion';

export default function NewModuleDialog({
  isOpen,
  defaultNumber,
  onClose,
  onCreate,
}) {
  const dialogRef = useRef(null);
  const [title, setTitle] = useState('');
  const [number, setNumber] = useState(String(defaultNumber));
  const [error, setError] = useState('');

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Module title is required.');
      return;
    }
    const parsedNum = Number.parseInt(number, 10);
    const weekNumber = Number.isNaN(parsedNum) ? defaultNumber : parsedNum;
    onCreate({ title: trimmed, number: weekNumber });
    setTitle('');
    setError('');
  };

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
        aria-labelledby="new-module-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-6"
      >
        <h2
          id="new-module-title"
          className="text-xl font-extrabold text-ink"
        >
          New module
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="module-title-input"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Title
            </label>
            <input
              id="module-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Reinforcement learning"
              className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
            />
            {error && (
              <p className="mt-1.5 text-sm font-semibold text-error">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="module-number-input"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Week number
            </label>
            <input
              id="module-number-input"
              type="number"
              min={0}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create module
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
