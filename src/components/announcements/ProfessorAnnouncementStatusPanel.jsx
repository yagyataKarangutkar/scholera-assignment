import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import Button from '../Button';
import Card from '../Card';
import StatusChip from '../StatusChip';
import { useAppState } from '../../hooks/useAppState';
import { useData } from '../../hooks/useData';
import { formatRelativeDate } from '../../utils/dates';
import { fadeSlideIn } from '../../utils/motion';

export default function ProfessorAnnouncementStatusPanel({
  announcement,
  onViewAsStudent,
}) {
  const { updateAnnouncement, completeAnnouncement } = useData();
  const { setRole } = useAppState();
  const sentCardRef = useRef(null);

  useGSAP(
    () => {
      if (announcement.status !== 'sent' || !sentCardRef.current) return;
      fadeSlideIn(sentCardRef.current, { y: 8, duration: 0.2 });
    },
    { scope: sentCardRef, dependencies: [announcement.status, announcement.id] }
  );

  const audience = announcement.audienceCount || 0;
  const delivered = announcement.deliveredCount || 0;
  const opened = announcement.openedCount || 0;

  // Stage 2: simulate sending progress over ~3 seconds
  useEffect(() => {
    if (announcement.status !== 'sending') return undefined;

    let current = delivered;
    const step = Math.max(1, Math.ceil(audience / 10));

    const timerId = setInterval(() => {
      current = Math.min(audience, current + step);
      if (current >= audience) {
        clearInterval(timerId);
        completeAnnouncement(announcement.id);
      } else {
        updateAnnouncement(announcement.id, { deliveredCount: current });
      }
    }, 300);

    return () => clearInterval(timerId);
  }, [
    announcement.id,
    announcement.status,
    audience,
    delivered,
    updateAnnouncement,
    completeAnnouncement,
  ]);

  // Stage 3: simulate readers opening the sent announcement up to ~75%
  useEffect(() => {
    if (announcement.status !== 'sent' || audience <= 0) return undefined;

    const targetMax = Math.round(audience * 0.75);
    if (opened >= targetMax) return undefined;

    const timerId = setInterval(() => {
      updateAnnouncement(announcement.id, {
        openedCount: Math.min(targetMax, opened + Math.max(1, Math.round(audience * 0.03))),
      });
    }, 2000);

    return () => clearInterval(timerId);
  }, [
    announcement.id,
    announcement.status,
    audience,
    opened,
    updateAnnouncement,
  ]);

  if (announcement.status === 'sending') {
    const pct = audience > 0 ? Math.round((delivered / audience) * 100) : 100;
    return (
      <Card className="space-y-4">
        <div className="sr-only" aria-live="polite">
          Sending announcement: {delivered} of {audience} sent
        </div>
        <StatusChip status="scheduled" label="Sending" />
        <p className="text-base font-bold text-ink">
          {delivered} of {audience} sent
        </p>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-ink transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>
    );
  }

  const openPct = audience > 0 ? Math.round((opened / audience) * 100) : 0;

  return (
    <div ref={sentCardRef}>
      <Card className="space-y-4">
      <div className="sr-only" aria-live="polite">
        Sent to {audience} students
      </div>

      <StatusChip status="published" label={`Sent to ${audience} students`} />

      <p className="text-sm font-semibold text-ink-soft">
        Sent {formatRelativeDate(announcement.sentAt)}
      </p>

      <div className="space-y-2">
        <p className="text-base font-bold text-ink">
          {opened} of {audience} have opened it
        </p>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-ink transition-[width] duration-300 ease-out"
            style={{ width: `${openPct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 pt-2">
        <Link
          to="/announcements"
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-card px-5 py-2.5 text-base font-bold text-ink transition-colors hover:bg-page"
        >
          Back to announcements
        </Link>
        <Button
          variant="secondary"
          onClick={() => {
            if (onViewAsStudent) {
              onViewAsStudent();
            } else {
              setRole('Student');
            }
          }}
        >
          View announcement
        </Button>
      </div>
    </Card>
    </div>
  );
}
