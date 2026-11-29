import Button from '../Button';
import Card from '../Card';
import FileTile from '../FileTile';
import StatusChip from '../StatusChip';
import { formatRelativeDate } from '../../utils/dates';

export default function AnnouncementReadingCard({
  announcement,
  isUnread = false,
  attachedMaterial = null,
  attachedModuleTitle = '',
  onOpenAttachment,
}) {
  if (!announcement) return null;

  const hasAttachmentId = Boolean(announcement.attachedMaterialId);
  const attachmentAvailable =
    attachedMaterial &&
    attachedMaterial.status === 'published' &&
    attachedMaterial.uploadState === 'ready';

  const dateLabel = announcement.sentAt
    ? formatRelativeDate(announcement.sentAt)
    : 'Just now';

  return (
    <Card className="space-y-4">
      {isUnread && <StatusChip status="new" />}

      <div>
        <h2 className="text-[28px] font-extrabold leading-[1.2] text-ink">
          {announcement.title || 'Untitled announcement'}
        </h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          {announcement.authorName} · {dateLabel} · To all{' '}
          {announcement.audienceCount} students
        </p>
      </div>

      <div className="whitespace-pre-line text-[18px] leading-[1.6] text-ink">
        {announcement.body || 'Your message will appear here.'}
      </div>

      {hasAttachmentId && (
        <div className="rounded-xl border border-line bg-page p-3.5">
          {attachmentAvailable ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <FileTile />
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-ink">
                    {attachedMaterial.fileName || attachedMaterial.title}
                  </p>
                  {attachedModuleTitle && (
                    <p className="truncate text-sm text-ink-soft">
                      {attachedModuleTitle}
                    </p>
                  )}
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
        </div>
      )}
    </Card>
  );
}
