import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import Button from '../Button';
import DateSelectField from '../DateSelectField';
import { useDialogA11y } from './useDialogA11y';
import { dialogPopIn } from '../../utils/motion';

export default function ChangeDateDialog({
  material,
  course,
  onSave,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [neededBy, setNeededBy] = useState(material?.neededBy ?? null);

  useDialogA11y(Boolean(material), onClose, dialogRef);

  useGSAP(
    () => {
      if (material && dialogRef.current) {
        dialogPopIn(dialogRef.current);
      }
    },
    { dependencies: [material?.id] }
  );

  if (!material) return null;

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
        aria-labelledby="change-date-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-6"
      >
        <h2
          id="change-date-title"
          className="text-xl font-extrabold text-ink"
        >
          Change date
        </h2>
        <p className="mt-1 truncate text-sm text-ink-soft">{material.title}</p>

        <div className="mt-4">
          <DateSelectField
            id="change-needed-by"
            label="Needed by"
            course={course}
            value={neededBy}
            onChange={setNeededBy}
          />
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => onSave(material.id, neededBy)}
          >
            Save date
          </Button>
        </div>
      </div>
    </div>
  );
}
