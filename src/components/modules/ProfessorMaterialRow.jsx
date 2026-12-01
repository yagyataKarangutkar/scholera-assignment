import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { AlertTriangle, Calendar, Megaphone, MoreVertical } from 'lucide-react';
import Button from '../Button';
import FileTile from '../FileTile';
import StatusChip from '../StatusChip';
import {
  formatMonthDay,
  formatNeededByDate,
  formatRelativeDate,
} from '../../utils/dates';
import { formatSize } from '../../utils/files';
import { DURATION, gsap, shouldAnimate } from '../../utils/motion';

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

export default function ProfessorMaterialRow({
  material,
  uploadProgress = 62,
  onPreview,
  onToggleStatus,
  onDelete,
  onRetry,
  onCancelUpload,
  onChangeDate,
  onAnnounce,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuContainerRef = useRef(null);
  const errorMsgRef = useRef(null);

  useGSAP(
    () => {
      if (
        material.uploadState === 'failed' &&
        errorMsgRef.current &&
        shouldAnimate()
      ) {
        gsap.fromTo(
          errorMsgRef.current,
          { opacity: 0.35 },
          { opacity: 1, duration: DURATION.base, clearProps: 'opacity' }
        );
      }
    },
    { dependencies: [material.uploadState] }
  );

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const typeLabel = TYPE_LABELS[material.type] ?? 'Document';

  if (material.uploadState === 'uploading') {
    return (
      <div
        id={`mat-row-${material.id}`}
        className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <FileTile type={material.type} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-ink">
              {material.title}
            </p>
            <p className="text-sm text-ink-soft">
              {typeLabel}
              {material.sizeKb > 0 ? ` · ${formatSize(material.sizeKb)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <div className="w-40">
            <div className="mb-1 flex items-center justify-between text-sm font-semibold text-ink">
              <span>Uploading…</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-ink transition-[width] duration-300 ease-out"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() => onCancelUpload(material.id)}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (material.uploadState === 'failed') {
    return (
      <div
        id={`mat-row-${material.id}`}
        className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <FileTile type={material.type} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-ink">
              {material.title}
            </p>
            <p
              ref={errorMsgRef}
              className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-error"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Couldn&apos;t upload. Check your connection and try again.
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <StatusChip status="failed" />
          <Button variant="secondary" onClick={() => onRetry(material)}>
            Retry
          </Button>
          <Button variant="secondary" onClick={() => onDelete(material.id)}>
            Remove
          </Button>
        </div>
      </div>
    );
  }

  const isDraft = material.status === 'draft';

  return (
    <div id={`mat-row-${material.id}`} className="border-t border-line px-4 py-3">
      <div className="flex items-start justify-between gap-3 lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <FileTile type={material.type} />
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onPreview(material)}
              className="line-clamp-2 max-w-full rounded text-left text-base font-semibold text-ink hover:underline"
            >
              {material.title}
            </button>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
              <span>
                {typeLabel}
                {material.type !== 'link' && material.sizeKb > 0
                  ? ` · ${formatSize(material.sizeKb)}`
                  : ''}
                {material.addedAt
                  ? ` · Added ${formatRelativeDate(material.addedAt)}`
                  : ''}
                {isDraft ? ' · Only you can see this' : ''}
              </span>
              <span className="lg:hidden">
                <StatusChip status={isDraft ? 'draft' : 'published'} />
              </span>
            </div>
            {material.neededBy && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Needed by {formatNeededByDate(material.neededBy)}</span>
              </p>
            )}
            {material.announcedAt && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                <Megaphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Announced {formatMonthDay(material.announcedAt)}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden lg:inline-flex">
            <StatusChip status={isDraft ? 'draft' : 'published'} />
          </span>

          {isDraft && (
            <span className="hidden lg:inline-flex">
              <Button
                variant="secondary"
                onClick={() => onToggleStatus(material.id, 'published')}
              >
                Publish
              </Button>
            </span>
          )}

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(material.id);
                }}
              >
                Confirm delete
              </Button>
              <Button
                variant="secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`More actions for ${material.title}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
              >
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-1.5 w-44 rounded-xl border border-line-strong bg-card py-1.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isDraft}
                    aria-disabled={isDraft}
                    onClick={() => {
                      if (isDraft) return;
                      setMenuOpen(false);
                      onAnnounce?.(material);
                    }}
                    className={`flex min-h-[44px] w-full flex-col justify-center px-4 py-1.5 text-left text-sm ${
                      isDraft
                        ? 'cursor-not-allowed text-ink-soft opacity-70'
                        : 'font-semibold text-ink hover:bg-page'
                    }`}
                  >
                    <span>
                      {material.announcedAt
                        ? 'Announce again'
                        : 'Announce this file'}
                    </span>
                    {isDraft && (
                      <span className="text-xs font-normal text-ink-soft">
                        Publish this file first
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleStatus(
                        material.id,
                        isDraft ? 'published' : 'draft'
                      );
                    }}
                    className="flex min-h-[44px] w-full items-center px-4 text-left text-sm font-semibold text-ink hover:bg-page"
                  >
                    {isDraft ? 'Publish' : 'Unpublish'}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onChangeDate(material);
                    }}
                    className="flex min-h-[44px] w-full items-center px-4 text-left text-sm font-semibold text-ink hover:bg-page"
                  >
                    Change date
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                    className="flex min-h-[44px] w-full items-center px-4 text-left text-sm font-semibold text-error hover:bg-page"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
