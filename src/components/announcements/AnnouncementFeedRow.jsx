import StatusChip from '../StatusChip';
import { formatNeededByDate } from '../../utils/dates';
import { CATEGORY_ICONS, resolveCategory } from './announcementUtils';

export default function AnnouncementFeedRow({
  announcement,
  role,
  isSelected = false,
  isUnread = false,
  showNewChip = false,
  attachmentName = '',
  onSelect,
  professorActions = null,
}) {
  const category = resolveCategory(announcement);
  const Icon = CATEGORY_ICONS[category] ?? MegaphoneFallback;
  const isProfessor = role === 'Professor';

  const dateIso =
    announcement.status === 'scheduled'
      ? announcement.scheduledFor
      : announcement.sentAt || announcement.createdAt;
  const dateText = dateIso ? formatNeededByDate(dateIso) : '';

  const ariaLabel = isProfessor
    ? `${announcement.title || 'Untitled announcement'}, ${category}, ${announcement.status}`
    : `${announcement.title}${isUnread ? ', Unread' : ''}`;

  const openPct =
    announcement.audienceCount > 0
      ? Math.min(
          100,
          Math.round(
            (announcement.openedCount / announcement.audienceCount) * 100
          )
        )
      : 0;

  return (
    <div
      className={`transition-colors ${
        isSelected
          ? 'bg-yellow-tint'
          : isUnread
            ? 'bg-card hover:bg-page'
            : 'bg-card hover:bg-page'
      }`}
    >
      <div className="flex min-h-[72px] flex-col gap-2 px-4 py-3 lg:min-h-[64px] sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onSelect}
          aria-label={ariaLabel}
          className="flex min-w-0 flex-1 items-start gap-3 rounded text-left"
        >
          {/* 1. Neutral 40px category icon tile */}
          <div
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>

          {/* 2. Text block: line 1 title, line 2 1-line preview, line 3 meta */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`truncate text-base text-ink ${
                  isProfessor || isUnread ? 'font-bold' : 'font-normal'
                }`}
              >
                {announcement.title || 'Untitled draft'}
              </span>
              {announcement.important && (
                <StatusChip status="failed" label="Important" />
              )}
              {!isProfessor && showNewChip && !announcement.important && (
                <StatusChip status="new" />
              )}
            </div>

            <p className="mt-0.5 truncate text-sm text-ink-soft">
              {announcement.body || 'No message yet'}
            </p>

            <p className="mt-1 truncate text-xs text-ink-soft sm:text-sm">
              {category}
              {dateText
                ? ` · ${
                    announcement.status === 'scheduled' ? 'Scheduled' : 'Posted'
                  } ${dateText}`
                : ''}
              {attachmentName ? ` · ${attachmentName}` : ''}
            </p>

            {isProfessor && announcement.status === 'sent' && (
              <div className="mt-2 space-y-1">
                <p className="text-xs font-semibold text-ink-soft">
                  Opened by {announcement.openedCount} of{' '}
                  {announcement.audienceCount}
                </p>
                <div className="h-px w-full max-w-[220px] bg-line">
                  <div
                    className="h-px bg-ink"
                    style={{ width: `${openPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </button>

        {/* 3. Right side: unread dot (student) or status chip + actions (professor) */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[52px] sm:pl-0">
          {!isProfessor && isUnread && (
            <span className="flex h-6 w-6 items-center justify-center">
              <span
                className="h-2.5 w-2.5 rounded-full bg-ink"
                aria-hidden="true"
              />
              <span className="sr-only">Unread</span>
            </span>
          )}

          {isProfessor && (
            <>
              {announcement.status === 'sent' && (
                <StatusChip status="published" label="Sent" />
              )}
              {announcement.status === 'sending' && (
                <StatusChip status="scheduled" label="Sending" />
              )}
              {announcement.status === 'scheduled' && (
                <StatusChip status="scheduled" />
              )}
              {announcement.status === 'draft' && <StatusChip status="draft" />}
              {professorActions}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MegaphoneFallback(props) {
  return <span {...props} />;
}
