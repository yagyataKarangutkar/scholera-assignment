import { Calendar } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FileTile from '../FileTile';
import StatusChip from '../StatusChip';
import { formatNeededByDate } from '../../utils/dates';
import { formatSize } from '../../utils/files';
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
  attachedMaterials = null,
  attachedMaterial = null,
  attachedModuleTitle = '',
  onOpenAttachment,
  onShowInModule,
  deliveryBlock = null,
}) {
  if (!announcement) return null;

  const category = resolveCategory(announcement);
  const postedIso = announcement.sentAt || announcement.createdAt;
  const postedLabel = postedIso ? formatNeededByDate(postedIso) : '';
  const neededIso = announcement.neededBy || announcement.eventAt;

  const resolvedAttachments = Array.isArray(attachedMaterials)
    ? attachedMaterials
    : announcement.attachedMaterialId
      ? [
          {
            id: announcement.attachedMaterialId,
            material: attachedMaterial,
            moduleTitle: attachedModuleTitle,
          },
        ]
      : [];

  let firstAvailableSeen = false;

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

      {/* Separate bordered attached file block(s) */}
      {resolvedAttachments.map((entry) => {
        const mat = entry.material;
        const available =
          mat && mat.status === 'published' && mat.uploadState === 'ready';
        const isPrimary = available && !firstAvailableSeen;
        if (isPrimary) firstAvailableSeen = true;

        return (
          <Card key={entry.id} className="space-y-2.5">
            {available ? (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <FileTile type={mat.type} />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-base font-bold text-ink">
                        {mat.fileName || mat.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                        <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-ink">
                          {TYPE_LABELS[mat.type] ?? 'Document'}
                        </span>
                        {mat.type !== 'link' && mat.sizeKb > 0 && (
                          <span>{formatSize(mat.sizeKb)}</span>
                        )}
                        {entry.moduleTitle && <span>{entry.moduleTitle}</span>}
                      </div>
                    </div>
                  </div>
                  {onOpenAttachment && (
                    <Button
                      variant={isPrimary ? 'primary' : 'secondary'}
                      onClick={() => onOpenAttachment(mat)}
                      className="w-full sm:w-auto"
                    >
                      Open file
                    </Button>
                  )}
                </div>
                {onShowInModule && (
                  <div>
                    <button
                      type="button"
                      onClick={() => onShowInModule(mat)}
                      className="min-h-[44px] text-sm font-semibold text-ink underline"
                    >
                      Show in module
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm font-semibold text-ink-soft">
                This file is no longer available. Ask your professor.
              </p>
            )}
          </Card>
        );
      })}

      {/* Professor delivery block (separate bordered block below file block) */}
      {deliveryBlock}
    </div>
  );
}
