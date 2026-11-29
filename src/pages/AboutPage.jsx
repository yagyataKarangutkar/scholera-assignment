import { Plus, RotateCcw } from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';
import FileTile from '../components/FileTile';
import PageHeader from '../components/PageHeader';
import StatusChip from '../components/StatusChip';
import WeekBadge from '../components/WeekBadge';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { courseStats, unreadCount } from '../utils/selectors';

export default function AboutPage() {
  const { role, course, courseId } = useAppState();
  const { data, resetData } = useData();

  const stats = courseStats(data, courseId, 'Professor');
  const courseAnnouncements = data.announcements.filter(
    (ann) => ann.courseId === courseId
  );
  const sentCount = courseAnnouncements.filter((a) => a.status === 'sent').length;
  const scheduledCount = courseAnnouncements.filter(
    (a) => a.status === 'scheduled'
  ).length;
  const draftCount = courseAnnouncements.filter(
    (a) => a.status === 'draft'
  ).length;
  const unread = unreadCount(data, courseId);

  return (
    <section className="space-y-6">
      <PageHeader
        title="About this design"
        subtitle={`Temporary component check · Viewing as: ${role} in ${course}`}
        action={
          <Button variant="primary" icon={Plus}>
            Primary action
          </Button>
        }
      />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-ink">
              Data check (temporary)
            </h2>
            <p className="text-sm text-ink-soft">{course}</p>
          </div>
          <Button variant="secondary" icon={RotateCcw} onClick={resetData}>
            Reset demo data
          </Button>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Modules</dt>
            <dd className="text-xl font-extrabold text-ink">{stats.modules}</dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Materials</dt>
            <dd className="text-xl font-extrabold text-ink">
              {stats.materials}
            </dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Sent</dt>
            <dd className="text-xl font-extrabold text-ink">{sentCount}</dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Scheduled</dt>
            <dd className="text-xl font-extrabold text-ink">
              {scheduledCount}
            </dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Draft</dt>
            <dd className="text-xl font-extrabold text-ink">{draftCount}</dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="text-sm text-ink-soft">Unread</dt>
            <dd className="text-xl font-extrabold text-ink">{unread}</dd>
          </div>
        </dl>
      </Card>

      <Card className="space-y-6">
        <div>
          <h2 className="mb-3 text-lg font-extrabold text-ink">Buttons</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" icon={Plus}>
              Primary button
            </Button>
            <Button variant="secondary">Secondary button</Button>
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-extrabold text-ink">Status chips</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusChip status="published" />
            <StatusChip status="new" />
            <StatusChip status="scheduled" />
            <StatusChip status="draft" />
            <StatusChip status="failed" />
          </div>
        </div>

        <div className="flex flex-wrap gap-8">
          <div>
            <h2 className="mb-3 text-lg font-extrabold text-ink">File tile</h2>
            <FileTile />
          </div>

          <div>
            <h2 className="mb-3 text-lg font-extrabold text-ink">Week badges</h2>
            <div className="flex items-center gap-3">
              <WeekBadge number={13} />
              <WeekBadge number={14} current />
            </div>
          </div>
        </div>

        <p className="text-sm text-ink-soft">
          Temporary check page: this will be replaced with research notes and
          design decisions in a later phase.
        </p>
      </Card>
    </section>
  );
}
