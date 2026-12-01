import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import StatusChip from '../components/StatusChip';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { formatWeekdayShortTime } from '../utils/dates';
import { staggerIn } from '../utils/motion';
import {
  announcementsForRole,
  courseStats,
  itemsForNextClass,
  modulesForCourse,
  newFilesCount,
  professorCourseSignals,
  unreadCount,
} from '../utils/selectors';

export default function CoursesPage() {
  const { role, courses, setCourse } = useAppState();
  const { data } = useData();

  const isProfessor = role === 'Professor';
  const gridRef = useRef(null);

  useGSAP(
    () => {
      if (gridRef.current) {
        staggerIn(gridRef.current.children, { limit: 8, stagger: 0.04 });
      }
    },
    { scope: gridRef }
  );

  return (
    <section>
      <PageHeader
        title={isProfessor ? 'Your classes' : 'Your courses'}
        subtitle="Pick one to open its modules and announcements"
      />

      {courses.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-base text-ink-soft">
            You aren&apos;t enrolled in any courses yet.
          </p>
        </Card>
      ) : (
        <div
          ref={gridRef}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {courses.map((course) => {
            const profHasContent =
              modulesForCourse(data, course.id, 'Professor').length > 0 ||
              announcementsForRole(data, course.id, 'Professor').length > 0;
            const signals = isProfessor
              ? professorCourseSignals(data, course.id)
              : null;

            const studentStats = !isProfessor
              ? courseStats(data, course.id, 'Student')
              : null;
            const studentSentCount = !isProfessor
              ? announcementsForRole(data, course.id, 'Student').length
              : 0;
            const studentHasContent =
              !isProfessor &&
              (studentStats.materials > 0 || studentSentCount > 0);
            const unread = !isProfessor ? unreadCount(data, course.id) : 0;
            const newFiles = !isProfessor
              ? newFilesCount(data, course.id, data.studentState)
              : 0;

            const nextClass = itemsForNextClass(
              data,
              course.id,
              role,
              data.studentState
            );
            const nextClassLine = nextClass.meeting
              ? isProfessor
                ? `Next class: ${formatWeekdayShortTime(
                    nextClass.meeting.start
                  )} · ${nextClass.readyCount} ready · ${
                    nextClass.draftCount
                  } draft`
                : `Next class: ${formatWeekdayShortTime(
                    nextClass.meeting.start
                  )} · ${nextClass.items.length} to prepare`
              : '';

            return (
              <Link
                key={course.id}
                to="/modules"
                aria-label={course.label}
                onClick={() => setCourse(course.id)}
                className="group flex min-h-[180px] flex-col justify-between rounded-2xl border border-line bg-card p-5 transition-colors hover:bg-yellow-tint"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink-soft">
                      {course.code}
                    </span>
                    {course.section && (
                      <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-ink">
                        Section {course.section}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 text-[20px] font-extrabold leading-snug text-ink">
                    {course.name}
                  </h2>

                  <p className="mt-1 text-sm text-ink-soft">
                    {isProfessor
                      ? `${course.studentCount} students · Week ${course.currentWeek}`
                      : `${course.professorName} · Week ${course.currentWeek}`}
                  </p>

                  {nextClassLine && (
                    <p className="mt-1 text-sm font-semibold text-ink">
                      {nextClassLine}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-end justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {isProfessor ? (
                      !profHasContent ? (
                        <p className="text-sm text-ink-soft">
                          No content yet. Add your first module.
                        </p>
                      ) : signals.failedUploads === 0 &&
                        signals.uploading === 0 &&
                        signals.draftItems === 0 &&
                        signals.scheduledAnnouncements === 0 ? (
                        <StatusChip status="published" label="All published" />
                      ) : (
                        <>
                          {signals.failedUploads > 0 && (
                            <StatusChip
                              status="failed"
                              label={`${signals.failedUploads} upload failed`}
                            />
                          )}
                          {signals.uploading > 0 && (
                            <StatusChip
                              status="scheduled"
                              label={`${signals.uploading} uploading`}
                            />
                          )}
                          {signals.draftItems > 0 && (
                            <StatusChip
                              status="draft"
                              label={`${signals.draftItems} ${
                                signals.draftItems === 1 ? 'draft' : 'drafts'
                              }`}
                            />
                          )}
                          {signals.scheduledAnnouncements > 0 && (
                            <StatusChip
                              status="scheduled"
                              label={`${signals.scheduledAnnouncements} scheduled`}
                            />
                          )}
                        </>
                      )
                    ) : !studentHasContent ? (
                      <p className="text-sm text-ink-soft">Nothing added yet</p>
                    ) : unread === 0 && newFiles === 0 ? (
                      <StatusChip status="published" label="All caught up" />
                    ) : (
                      <>
                        {unread > 0 && (
                          <StatusChip
                            status="new"
                            label={`${unread} unread ${
                              unread === 1 ? 'announcement' : 'announcements'
                            }`}
                          />
                        )}
                        {newFiles > 0 && (
                          <StatusChip
                            status="new"
                            label={`${newFiles} new ${
                              newFiles === 1 ? 'file' : 'files'
                            }`}
                          />
                        )}
                      </>
                    )}
                  </div>

                  <ArrowRight
                    className="h-5 w-5 shrink-0 text-ink"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
