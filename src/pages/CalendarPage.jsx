import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Clock, Megaphone } from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';
import FilePreview from '../components/FilePreview';
import FileTile from '../components/FileTile';
import PageHeader from '../components/PageHeader';
import StatusChip from '../components/StatusChip';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import {
  formatTime,
  formatWeekdayName,
  formatMonthDay,
  formatWeekRangeLabel,
  isSameCalendarDay,
} from '../utils/dates';
import { agendaForRange, weekRange } from '../utils/selectors';

export default function CalendarPage() {
  const navigate = useNavigate();
  const { role, courseId, courses, setCourse } = useAppState();
  const { data, markMaterialOpened, toggleMaterialDone } = useData();

  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [scope, setScope] = useState(courseId ? 'this' : 'all');
  const [previewMaterial, setPreviewMaterial] = useState(null);

  const effectiveScope = !courseId ? 'all' : scope;

  const { start, end } = useMemo(() => weekRange(anchorDate), [anchorDate]);

  const targetCourseIds = useMemo(() => {
    if (effectiveScope === 'this' && courseId) return [courseId];
    return courses.map((c) => c.id);
  }, [effectiveScope, courseId, courses]);

  const agendaItems = useMemo(
    () =>
      agendaForRange(
        data,
        targetCourseIds,
        start,
        end,
        role,
        data.studentState
      ),
    [data, targetCourseIds, start, end, role, data.studentState]
  );

  const courseById = useMemo(
    () => new Map(data.courses.map((c) => [c.id, c])),
    [data.courses]
  );

  const materialById = useMemo(
    () => new Map(data.materials.map((m) => [m.id, m])),
    [data.materials]
  );

  const moduleTitleById = useMemo(() => {
    const map = new Map();
    data.modules.forEach((m) => {
      map.set(m.id, m.number === 0 ? m.title : `Week ${m.number}: ${m.title}`);
    });
    return map;
  }, [data.modules]);

  const days = useMemo(() => {
    const list = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      list.push(d);
    }
    return list;
  }, [start]);

  const today = new Date();
  const isProfessor = role === 'Professor';

  const shiftWeek = (deltaDays) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + deltaDays);
      return next;
    });
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Calendar"
        subtitle={formatWeekRangeLabel(start, end)}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => shiftWeek(-7)}>
              Previous week
            </Button>
            <Button variant="secondary" onClick={() => setAnchorDate(new Date())}>
              Today
            </Button>
            <Button variant="secondary" onClick={() => shiftWeek(7)}>
              Next week
            </Button>
          </div>
        }
      />

      <div
        role="radiogroup"
        aria-label="Calendar scope"
        className="inline-grid grid-cols-2 rounded-full border border-line-strong bg-card p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={effectiveScope === 'this'}
          disabled={!courseId}
          onClick={() => setScope('this')}
          className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
            effectiveScope === 'this'
              ? 'bg-ink text-white'
              : 'bg-transparent text-ink hover:bg-page'
          }`}
        >
          This course
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={effectiveScope === 'all'}
          onClick={() => setScope('all')}
          className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors ${
            effectiveScope === 'all'
              ? 'bg-ink text-white'
              : 'bg-transparent text-ink hover:bg-page'
          }`}
        >
          All my courses
        </button>
      </div>

      <div className="space-y-4">
        {days.map((dayDate) => {
          const dayItems = agendaItems.filter((item) =>
            isSameCalendarDay(new Date(item.at), dayDate)
          );
          const isToday = isSameCalendarDay(dayDate, today);

          return (
            <Card key={dayDate.toISOString()} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-extrabold text-ink">
                  {formatWeekdayName(dayDate.toISOString())},{' '}
                  {formatMonthDay(dayDate.toISOString())}
                </h2>
                {isToday && (
                  <span className="rounded-full bg-yellow px-3 py-1 text-[13px] font-bold leading-none text-ink">
                    Today
                  </span>
                )}
              </div>

              {dayItems.length === 0 ? (
                <p className="text-sm text-ink-soft">Nothing due</p>
              ) : (
                <div className="divide-y divide-line border-t border-line">
                  {dayItems.map((item) => {
                    const itemCourse = courseById.get(item.courseId);
                    const courseCode = itemCourse?.code ?? '';

                    if (item.kind === 'class') {
                      return (
                        <div
                          key={item.id}
                          className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky text-ink"
                              aria-hidden="true"
                            >
                              <Clock className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-base font-semibold text-ink">
                                Class · {formatTime(item.at)} to{' '}
                                {formatTime(item.endAt)}
                                {item.room ? ` · ${item.room}` : ''}
                              </p>
                              {effectiveScope === 'all' && (
                                <p className="text-sm text-ink-soft">
                                  {courseCode}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (item.kind === 'material') {
                      const mat = materialById.get(item.materialId);
                      const isDraft = item.status === 'draft';
                      return (
                        <div
                          key={item.id}
                          className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {!isProfessor && (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={item.done}
                                aria-label={`Mark ${item.title} as done`}
                                onClick={() =>
                                  toggleMaterialDone(item.materialId)
                                }
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                              >
                                <span
                                  className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${
                                    item.done
                                      ? 'border-ink bg-ink text-white'
                                      : 'border-line-strong bg-card text-transparent'
                                  }`}
                                >
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                </span>
                              </button>
                            )}
                            <FileTile />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (mat) {
                                    if (!isProfessor) {
                                      markMaterialOpened(mat.id);
                                    }
                                    setPreviewMaterial(mat);
                                  }
                                }}
                                className="max-w-full truncate rounded text-left text-base font-semibold text-ink hover:underline"
                              >
                                {item.title}
                              </button>
                              <p className="text-sm text-ink-soft">
                                Needed for class
                                {effectiveScope === 'all'
                                  ? ` · ${courseCode}`
                                  : ''}
                                {isProfessor && isDraft
                                  ? " · Students can't see this yet"
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isProfessor ? (
                              <StatusChip
                                status={isDraft ? 'draft' : 'published'}
                              />
                            ) : (
                              item.done && (
                                <StatusChip status="published" label="Done" />
                              )
                            )}
                          </div>
                        </div>
                      );
                    }

                    if (item.kind === 'announcement') {
                      return (
                        <div
                          key={item.id}
                          className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setCourse(item.courseId);
                              navigate(`/announcements/${item.announcementId}`);
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 rounded text-left"
                          >
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
                              aria-hidden="true"
                            >
                              <Megaphone className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-base font-semibold text-ink hover:underline">
                                {item.title}
                              </p>
                              <p className="text-sm text-ink-soft">
                                Announcement about this day
                                {effectiveScope === 'all'
                                  ? ` · ${courseCode}`
                                  : ''}
                              </p>
                            </div>
                          </button>
                        </div>
                      );
                    }

                    // kind === 'send' (professor only)
                    return (
                      <div
                        key={item.id}
                        className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCourse(item.courseId);
                            navigate(
                              `/announcements/${item.announcementId}/edit`
                            );
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded text-left"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
                            aria-hidden="true"
                          >
                            <Megaphone className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold text-ink hover:underline">
                              {item.title}
                            </p>
                            <p className="text-sm text-ink-soft">
                              Goes out to {item.audienceCount} students
                              {effectiveScope === 'all'
                                ? ` · ${courseCode}`
                                : ''}
                            </p>
                          </div>
                        </button>
                        <StatusChip status="scheduled" />
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <FilePreview
        material={previewMaterial}
        moduleTitle={
          previewMaterial
            ? moduleTitleById.get(previewMaterial.moduleId) ?? ''
            : ''
        }
        onClose={() => setPreviewMaterial(null)}
      />
    </section>
  );
}
