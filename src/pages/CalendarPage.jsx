import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  Megaphone,
  Pencil,
  Users,
} from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';
import FilePreview from '../components/FilePreview';
import StatusChip from '../components/StatusChip';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { getCalendarNotes, getMonthGridDays, toLocalDateKey } from '../utils/calendar';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const monthTitleFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
});

const fullDayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const NOTE_STYLES = {
  important: {
    label: 'Important',
    icon: AlertTriangle,
    pillClass: 'bg-pink text-ink',
    dotClass: 'bg-pink border-ink',
    prefix: 'Important: ',
  },
  due: {
    label: 'Due',
    icon: CalendarClock,
    pillClass: 'bg-pink text-ink',
    dotClass: 'bg-pink border-ink',
    prefix: 'Due: ',
  },
  scheduled: {
    label: 'Scheduled',
    icon: Clock,
    pillClass: 'bg-yellow text-ink',
    dotClass: 'bg-yellow border-ink',
    prefix: 'Scheduled: ',
  },
  draft: {
    label: 'Draft',
    icon: Pencil,
    pillClass: 'bg-sand text-ink',
    dotClass: 'bg-sand border-ink',
    prefix: 'Draft: ',
  },
  new_material: {
    label: 'New material',
    icon: FileCheck,
    pillClass: 'bg-mint text-ink',
    dotClass: 'bg-mint border-ink',
    prefix: 'New: ',
  },
  announcement: {
    label: 'Announcement',
    icon: Megaphone,
    pillClass: 'bg-page border border-line text-ink',
    dotClass: 'bg-page border-ink',
    prefix: '',
  },
  class: {
    label: 'Class session',
    icon: Users,
    pillClass: 'bg-card border border-line text-ink',
    dotClass: 'bg-card border-ink',
    prefix: '',
  },
};

export default function CalendarPage() {
  const navigate = useNavigate();
  const { role, courseId, courses, setCourse } = useAppState();
  const { data, markMaterialOpened } = useData();

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [scope, setScope] = useState('all');
  const [previewMaterial, setPreviewMaterial] = useState(null);

  const dayPanelRef = useRef(null);
  const dayRefs = useRef(new Map());

  const isProfessor = role === 'Professor';
  const effectiveScope = !courseId ? 'all' : scope;

  const { gridStart, gridEnd, days } = useMemo(
    () => getMonthGridDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const targetCourseIds = useMemo(() => {
    if (effectiveScope === 'this' && courseId) return [courseId];
    return courses.map((c) => c.id);
  }, [effectiveScope, courseId, courses]);

  const notes = useMemo(
    () =>
      getCalendarNotes({
        data,
        role,
        classIds: targetCourseIds,
        monthStart: gridStart,
        monthEnd: gridEnd,
      }),
    [data, role, targetCourseIds, gridStart, gridEnd]
  );

  const notesByDay = useMemo(() => {
    const map = new Map();
    for (const note of notes) {
      const list = map.get(note.dateKey) ?? [];
      list.push(note);
      map.set(note.dateKey, list);
    }
    return map;
  }, [notes]);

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

  const monthTitle = monthTitleFormatter.format(new Date(viewYear, viewMonth, 1));

  const shiftMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedKey(toLocalDateKey(now));
  };

  const handleSelectDay = (day, scrollOnPhone = false) => {
    setSelectedKey(day.dateKey);
    if (scrollOnPhone && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        dayPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  };

  const handleGridKeyDown = (e, index) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = index + 1;
    else if (e.key === 'ArrowLeft') nextIdx = index - 1;
    else if (e.key === 'ArrowDown') nextIdx = index + 7;
    else if (e.key === 'ArrowUp') nextIdx = index - 7;

    if (nextIdx === null) return;
    e.preventDefault();
    if (nextIdx >= 0 && nextIdx < days.length) {
      const target = days[nextIdx];
      dayRefs.current.get(target.dateKey)?.focus();
    }
  };

  const handleOpenNote = (note) => {
    setCourse(note.classId);
    if (note.materialId) {
      const mat = materialById.get(note.materialId);
      if (mat) {
        if (!isProfessor) {
          markMaterialOpened(mat.id);
        }
        setPreviewMaterial(mat);
        return;
      }
    }
    navigate(note.href);
  };

  const selectedDayObj =
    days.find((d) => d.dateKey === selectedKey) ??
    days.find((d) => d.inCurrentMonth) ??
    days[0];
  const selectedNotes = notesByDay.get(selectedKey) ?? [];

  const legendTypes = isProfessor
    ? [
        'important',
        'due',
        'new_material',
        'scheduled',
        'draft',
        'announcement',
        'class',
      ]
    : ['important', 'due', 'new_material', 'announcement', 'class'];

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <section className="space-y-5">
      <div className="sr-only" aria-live="polite">
        {monthTitle}
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[34px] font-extrabold leading-[1.1] text-ink">
          {monthTitle}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <Button variant="secondary" onClick={handleToday}>
            Today
          </Button>
        </div>
      </div>

      {/* Scope control */}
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
          This class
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
          All my classes
        </button>
      </div>

      {/* Legend */}
      <div
        aria-label="Calendar legend"
        className="flex flex-wrap items-center gap-2"
      >
        {legendTypes.map((typeKey) => {
          const style = NOTE_STYLES[typeKey];
          const Icon = style.icon;
          return (
            <span
              key={typeKey}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold leading-none ${style.pillClass}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{style.label}</span>
            </span>
          );
        })}
      </div>

      {/* Month grid + Day panel */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-line bg-card">
          <div role="grid" aria-label={monthTitle}>
            <div
              role="row"
              className="grid grid-cols-7 border-b border-line bg-page"
            >
              {WEEKDAYS.map((dayName) => (
                <div
                  key={dayName}
                  role="columnheader"
                  className="py-2 text-center text-sm font-bold text-ink-soft"
                >
                  {dayName}
                </div>
              ))}
            </div>

            {weeks.map((week, wIdx) => (
              <div
                key={week[0].dateKey}
                role="row"
                className={`grid grid-cols-7 ${
                  wIdx < weeks.length - 1 ? 'border-b border-line' : ''
                }`}
              >
                {week.map((day, dIdx) => {
                  const globalIdx = wIdx * 7 + dIdx;
                  const dayNotes = notesByDay.get(day.dateKey) ?? [];
                  const isToday = day.dateKey === todayKey;
                  const isSelected = day.dateKey === selectedKey;
                  const dueCount = dayNotes.filter(
                    (n) => n.type === 'due'
                  ).length;

                  const dayAriaLabel = `${fullDayFormatter.format(day.date)}, ${
                    dayNotes.length
                  } ${dayNotes.length === 1 ? 'note' : 'notes'}${
                    dueCount > 0 ? `, including ${dueCount} due` : ''
                  }`;

                  const uniqueDotTypes = [];
                  for (const n of dayNotes) {
                    if (!uniqueDotTypes.includes(n.type)) {
                      uniqueDotTypes.push(n.type);
                    }
                    if (uniqueDotTypes.length >= 3) break;
                  }

                  const visiblePills = dayNotes.slice(0, 3);
                  const extraCount = dayNotes.length - 3;

                  return (
                    <div
                      key={day.dateKey}
                      role="gridcell"
                      aria-selected={isSelected}
                      className={`min-w-0 ${
                        dIdx < 6 ? 'border-r border-line' : ''
                      } ${
                        isSelected ? 'bg-yellow-tint' : 'bg-card'
                      } ${
                        isToday ? 'ring-2 ring-inset ring-ink' : ''
                      }`}
                    >
                      <button
                        ref={(el) => {
                          if (el) dayRefs.current.set(day.dateKey, el);
                          else dayRefs.current.delete(day.dateKey);
                        }}
                        type="button"
                        aria-label={dayAriaLabel}
                        aria-current={isToday ? 'date' : undefined}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectDay(day, true)}
                        onKeyDown={(e) => handleGridKeyDown(e, globalIdx)}
                        className="flex min-h-[48px] w-full flex-col items-start p-1.5 text-left transition-colors hover:bg-page/70 lg:min-h-[112px] lg:p-2"
                      >
                        <span
                          className={`text-sm leading-none ${
                            isToday ? 'font-extrabold' : 'font-semibold'
                          } ${
                            day.inCurrentMonth ? 'text-ink' : 'text-ink-soft'
                          }`}
                        >
                          {day.dayNumber}
                        </span>

                        {/* Mobile dots only */}
                        {uniqueDotTypes.length > 0 && (
                          <div className="mt-2 flex items-center gap-1 lg:hidden">
                            {uniqueDotTypes.map((typeKey) => (
                              <span
                                key={typeKey}
                                className={`h-2.5 w-2.5 rounded-full border ${NOTE_STYLES[typeKey].dotClass}`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        )}

                        {/* Desktop pills (up to 3 + "+N more") */}
                        <div className="mt-1.5 hidden w-full space-y-1 lg:block">
                          {visiblePills.map((note) => {
                            const style = NOTE_STYLES[note.type];
                            const Icon = style.icon;
                            const labelText =
                              effectiveScope === 'all'
                                ? `${note.classCode} · ${style.prefix}${note.title}`
                                : `${style.prefix}${note.title}`;
                            return (
                              <div
                                key={note.id}
                                className={`flex h-6 w-full items-center gap-1 rounded-full px-2 text-[14px] font-semibold leading-none ${style.pillClass}`}
                              >
                                <Icon
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{labelText}</span>
                              </div>
                            );
                          })}
                          {extraCount > 0 && (
                            <p className="px-1 text-xs font-bold text-ink">
                              +{extraCount} more
                            </p>
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Day panel (right on desktop, below grid on phone) */}
        <div ref={dayPanelRef} className="w-full lg:w-[360px] lg:shrink-0">
          <Card className="space-y-4">
            <h2 className="text-xl font-extrabold text-ink">
              {fullDayFormatter.format(selectedDayObj.date)}
            </h2>

            {selectedNotes.length === 0 ? (
              <p className="text-base text-ink-soft">Nothing on this day.</p>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {selectedNotes.map((note) => {
                  const style = NOTE_STYLES[note.type];
                  const Icon = style.icon;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => handleOpenNote(note)}
                      className="flex min-h-[60px] w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:bg-page"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.pillClass}`}
                          aria-hidden="true"
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-bold text-ink">
                            {note.title}
                          </p>
                          <p className="mt-0.5 text-sm text-ink-soft">
                            {style.label} · {note.classCode}
                            {note.time ? ` · ${note.time}` : ''}
                          </p>
                        </div>
                      </div>

                      {isProfessor && note.type === 'draft' && (
                        <StatusChip status="draft" className="shrink-0" />
                      )}
                      {isProfessor && note.type === 'scheduled' && (
                        <StatusChip status="scheduled" className="shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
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
