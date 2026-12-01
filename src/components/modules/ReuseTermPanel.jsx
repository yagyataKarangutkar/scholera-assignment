import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { AlertTriangle, Check, X } from 'lucide-react';
import Button from '../Button';
import { useDialogA11y } from './useDialogA11y';
import { formatNeededByDate } from '../../utils/dates';
import { slideInPanel } from '../../utils/motion';
import { coursesForRole, getCopyPreview, modulesForCourse } from '../../utils/selectors';

function todayDateInput() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function ReuseTermPanel({
  isOpen,
  data,
  targetCourse,
  onClose,
  onConfirmCopy,
}) {
  const panelRef = useRef(null);
  useDialogA11y(isOpen, onClose, panelRef);

  useGSAP(
    () => {
      if (isOpen && panelRef.current) {
        const side =
          typeof window !== 'undefined' && window.innerWidth < 1024
            ? 'bottom'
            : 'right';
        slideInPanel(panelRef.current, side);
      }
    },
    { dependencies: [isOpen] }
  );

  const sourceOptions = useMemo(() => {
    const profCourses = coursesForRole(data, 'Professor');
    return profCourses.filter(
      (c) =>
        c.id !== targetCourse.id &&
        modulesForCourse(data, c.id, 'Professor').length > 0
    );
  }, [data, targetCourse.id]);

  const [sourceClassId, setSourceClassId] = useState(
    sourceOptions[0]?.id ?? ''
  );
  const [newStartDate, setNewStartDate] = useState(todayDateInput);
  const [selectedIds, setSelectedIds] = useState(() => {
    const firstSource = sourceOptions[0]?.id;
    if (!firstSource) return new Set();
    return new Set(
      modulesForCourse(data, firstSource, 'Professor').map((m) => m.id)
    );
  });
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);

  const preview = useMemo(
    () =>
      getCopyPreview({
        data,
        sourceClassId,
        targetClassId: targetCourse.id,
        moduleIds: Array.from(selectedIds),
        newStartDate,
      }),
    [data, sourceClassId, targetCourse.id, selectedIds, newStartDate]
  );

  if (!isOpen) return null;

  const handleSourceChange = (nextId) => {
    setSourceClassId(nextId);
    setConfirmDuplicate(false);
    setSelectedIds(
      new Set(modulesForCourse(data, nextId, 'Professor').map((m) => m.id))
    );
  };

  const toggleModule = (modId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(modId)) next.delete(modId);
      else next.add(modId);
      return next;
    });
  };

  const canCopy =
    sourceOptions.length > 0 &&
    preview.selectedModulesCount > 0 &&
    (!preview.alreadyCopied || confirmDuplicate);

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end bg-ink/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reuse-term-heading"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-card lg:max-w-[520px] lg:border-l lg:border-line"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2
            id="reuse-term-heading"
            className="text-xl font-extrabold text-ink"
          >
            Start from a previous term
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {sourceOptions.length === 0 ? (
            <div className="rounded-2xl border border-line bg-page p-5 text-center">
              <p className="text-base font-semibold text-ink">
                No earlier class to copy from
              </p>
            </div>
          ) : (
            <>
              {/* Step 1: Source */}
              <div>
                <label
                  htmlFor="reuse-source-class"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  Source class
                </label>
                <select
                  id="reuse-source-class"
                  value={sourceClassId}
                  onChange={(e) => handleSourceChange(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                >
                  {sourceOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name}
                      {c.section ? ` (Section ${c.section})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {preview.alreadyCopied && (
                <div className="space-y-2 rounded-xl border border-line bg-yellow-tint p-3.5">
                  <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>You already copied from this class</span>
                  </p>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={confirmDuplicate}
                      onChange={(e) => setConfirmDuplicate(e.target.checked)}
                      className="h-4 w-4 accent-ink"
                    />
                    <span>Copy again anyway</span>
                  </label>
                </div>
              )}

              {/* Step 2: New term dates */}
              <div>
                <label
                  htmlFor="reuse-start-date"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  First class of this term
                </label>
                <input
                  id="reuse-start-date"
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                />
              </div>

              {/* Step 3: Weeks */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">Weeks</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(
                          new Set(preview.sourceModules.map((m) => m.id))
                        )
                      }
                      className="min-h-[44px] rounded px-1 text-sm font-bold text-ink underline"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      className="min-h-[44px] rounded px-1 text-sm font-bold text-ink underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-line rounded-2xl border border-line bg-card">
                  {preview.items.map((item) => {
                    const mod = item.module;
                    const label =
                      mod.number === 0
                        ? mod.title
                        : `Week ${mod.number}: ${mod.title}`;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        role="checkbox"
                        aria-checked={item.selected}
                        onClick={() => toggleModule(mod.id)}
                        className="flex min-h-[60px] w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-page"
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                            item.selected
                              ? 'border-ink bg-ink text-white'
                              : 'border-line-strong bg-card text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold text-ink">
                            {label}
                          </p>
                          <p className="mt-0.5 text-sm text-ink-soft">
                            {item.fileCount}{' '}
                            {item.fileCount === 1 ? 'file' : 'files'} ·{' '}
                            <span className="font-semibold text-ink">
                              {formatNeededByDate(item.newDate)}
                            </span>{' '}
                            <span className="text-xs text-ink-soft">
                              (was {formatNeededByDate(item.oldDate)})
                            </span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-3 border-t border-line bg-card px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {sourceOptions.length > 0 && (
            <p className="text-sm text-ink-soft">
              {preview.selectedModulesCount} of {preview.totalModules} weeks,{' '}
              {preview.selectedFilesCount} files will be added as drafts.
              Nothing will be sent to students.
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2.5">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!canCopy}
              onClick={() =>
                onConfirmCopy({
                  sourceClassId,
                  targetClassId: targetCourse.id,
                  moduleIds: Array.from(selectedIds),
                  newStartDate,
                })
              }
              className="disabled:cursor-not-allowed disabled:opacity-50"
            >
              Copy as drafts
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
