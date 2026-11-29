import { Calendar } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FileTile from '../FileTile';
import StatusChip from '../StatusChip';
import { formatNeededByDate } from '../../utils/dates';
import { resolveCategory } from './announcementUtils';

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

export default function AnnouncementReadingCard({
  announcement,
  isUnread = false,
  attachedMaterial = null,
  attachedModuleTitle = '',
  onOpenAttachment,
  deliveryBlock = null,
}) {
  if (!announcement) return null;

  const category = resolveCategory(announcement);
  const postedIso = announcement.sentAt || announcement.createdAt;
  const postedLabel = postedIso ? formatNeededByDate(postedIso) : '';
  const neededIso = announcement.neededBy || announcement.eventAt;

  const hasAttachmentId = Boolean(announcement.attachedMaterialId);
  const attachmentAvailable =
    attachedMaterial &&
    attachedMaterial.status === 'published' &&
    attachedMaterial.uploadState === 'ready';

  return (
    <div className="space-y-4">
      {/* Notice body block */}
      <Card className="space-y-4">
        {(announcement.important || isUnread) && (
          <div className="flex flex-wrap items-center gap-2">
            {announcement.important && (
              <StatusChip status="failed" label="Important" />
            )}
            {isUnread && <StatusChip status="new" />}
          </div>
        )}

        <div>
          <h2 className="text-[28px] font-extrabold leading-[1.2] text-ink">
            {announcement.title || 'Untitled announcement'}
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
            <span>{category}</span>
            {postedLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>Posted {postedLabel}</span>
              </>
            )}
            {neededIso && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Needed by {formatNeededByDate(neededIso)}</span>
                </span>
              </>
            )}
          </p>
        </div>

        <div className="max-w-[65ch] whitespace-pre-line font-serif text-[18px] leading-[1.6] text-ink">
          {announcement.body || 'Your message will appear here.'}
        </div>
      </Card>

      {/* Separate bordered attached file block */}
      {hasAttachmentId && (
        <Card>
          {attachmentAvailable ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <FileTile />
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-ink">
                    {attachedMaterial.fileName || attachedMaterial.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                    <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-ink">
                      {TYPE_LABELS[attachedMaterial.type] ?? 'Document'}
                    </span>
                    {attachedModuleTitle && <span>{attachedModuleTitle}</span>}
                  </div>
                </div>
              </div>
              {onOpenAttachment && (
                <Button
                  variant="primary"
                  onClick={() => onOpenAttachment(attachedMaterial)}
                >
                  Open file
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm font-semibold text-ink-soft">
              This file is no longer available.
            </p>
          )}
        </Card>
      )}

      {/* Professor delivery block (separate bordered block below file block) */}
      {deliveryBlock}
    </div>
  );
}
