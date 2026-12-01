import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import FileTile from '../FileTile';
import PageHeader from '../PageHeader';
import StatusChip from '../StatusChip';
import WeekBadge from '../WeekBadge';
import AskAboutFilePanel from './AskAboutFilePanel';
import PickUpSection from './PickUpSection';
import TypeGroupSection from './TypeGroupSection';
import { groupKeyForMaterialType, groupMaterialsByType } from './moduleGrouping';
import { useData } from '../../hooks/useData';
import {
  formatMonthDay,
  formatNeededByDate,
  formatRelativeDate,
  formatTime,
  formatWeekdayName,
} from '../../utils/dates';
import { recordRecentActivity } from '../../utils/recentActivity';
import { scrollElementIntoView, staggerIn } from '../../utils/motion';
import {
  currentWeekModule,
  isDueSoonUnopened,
  isNewForStudent,
  itemsForNextClass,
  materialsForModule,
  modulesForCourse,
} from '../../utils/selectors';

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

export default function StudentModulesView({ course }) {
  const location = useLocation();
  const { data, markMaterialOpened, toggleMaterialDone } = useData();
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [collapsedGroups, setCollapsedGroups] = useState(new Set());
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [askMaterial, setAskMaterial] = useState(null);
  const modulesListRef = useRef(null);

  useGSAP(
    () => {
      if (!modulesListRef.current) return;
      staggerIn(
        modulesListRef.current.querySelectorAll('[data-student-mod-card]'),
        { y: 8, limit: 8, stagger: 0.04 }
      );
    },
    { scope: modulesListRef, dependencies: [course.id] }
  );

  useEffect(() => {
    setExpandedIds(new Set());
    setCollapsedGroups(new Set());
  }, [course.id]);

  useEffect(() => {
    const focusId = location.state?.focusModuleId;
    const focusMatId = location.state?.focusMaterialId;
    if (!focusId && !focusMatId) return;

    const targetMat = focusMatId
      ? data.materials.find((m) => m.id === focusMatId)
      : null;
    const modId = targetMat?.moduleId || focusId;

    if (modId) {
      setExpandedIds((prev) => new Set(prev).add(modId));
    }
    if (targetMat) {
      const gKey = `${targetMat.moduleId}:${groupKeyForMaterialType(
        targetMat.type
      )}`;
      setCollapsedGroups((prev) => {
        const next = new Set(prev);
        next.delete(gKey);
        return next;
      });
    }
    requestAnimationFrame(() => {
      const targetEl = focusMatId
        ? document.getElementById(`mat-row-${focusMatId}`)
        : document.getElementById(`student-mod-${modId}`);
      scrollElementIntoView(targetEl);
    });
  }, [location.state, data.materials]);

  const modules = useMemo(
    () =>
      [...modulesForCourse(data, course.id, 'Student')].sort(
        (a, b) => b.number - a.number
      ),
    [data, course.id]
  );

  const nextClass = useMemo(
    () => itemsForNextClass(data, course.id, 'Student', data.studentState),
    [data, course.id]
  );

  const currentMod = useMemo(() => {
    const mod = currentWeekModule(data, course.id);
    return mod && mod.status === 'published' ? mod : null;
  }, [data, course.id]);

  const nextClassItems = useMemo(
    () =>
      [...nextClass.items]
        .sort(
          (a, b) =>
            new Date(a.neededBy).getTime() - new Date(b.neededBy).getTime()
        )
        .slice(0, 5),
    [nextClass.items]
  );

  const nextClassIds = useMemo(
    () => new Set(nextClassItems.map((m) => m.id)),
    [nextClassItems]
  );

  const thisWeekMaterials = useMemo(
    () =>
      currentMod
        ? materialsForModule(data, currentMod.id, 'Student').filter(
            (m) => !nextClassIds.has(m.id)
          )
        : [],
    [data, currentMod, nextClassIds]
  );

  const moduleById = useMemo(
    () => new Map(modules.map((m) => [m.id, m])),
    [modules]
  );

  const doneSet = useMemo(
    () => new Set(data.studentState?.doneMaterialIds ?? []),
    [data.studentState]
  );

  const handleOpenMaterial = (material) => {
    markMaterialOpened(material.id);
    recordRecentActivity('Student', course.id, {
      id: `file-${material.id}`,
      kind: 'file',
      targetId: material.id,
      title: material.title,
      moduleId: material.moduleId,
    });
    setPreviewMaterial(material);
  };

  if (modules.length === 0) {
    return (
      <section>
        <PageHeader
          title="Modules"
          subtitle={`${course.code} · ${course.name}`}
        />
        <Card className="mx-auto max-w-lg py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-ink">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-ink">
            Nothing here yet
          </h2>
          <p className="mt-2 text-base text-ink-soft">
            Your professor hasn&apos;t added any course materials yet.
          </p>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Modules"
        subtitle={`${course.code} · ${course.name}`}
      />

      <PickUpSection course={course} onOpenMaterial={handleOpenMaterial} />

      {/* For your next class strip */}
      {nextClass.meeting &&
        (nextClassItems.length > 0 ? (
          <div className="rounded-2xl border border-line bg-yellow-tint p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-ink">
                  For {formatWeekdayName(nextClass.meeting.start)}&apos;s class
                </h2>
                <p className="text-sm font-semibold text-ink-soft">
                  {formatMonthDay(nextClass.meeting.start)} ·{' '}
                  {formatTime(nextClass.meeting.start)}
                  {nextClass.meeting.room ? ` · ${nextClass.meeting.room}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-ink">
                  {nextClass.doneCount} of {nextClass.items.length} done
                </p>
                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-ink transition-all"
                    style={{
                      width: `${Math.round(
                        (nextClass.doneCount / nextClass.items.length) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {nextClassItems.map((mat) => {
                const isDone = doneSet.has(mat.id);
                const dueSoon = isDueSoonUnopened(mat, data.studentState);
                return (
                  <div
                    key={mat.id}
                    className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-3 py-2.5 sm:px-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark ${mat.title} as done`}
                        onClick={() => toggleMaterialDone(mat.id)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${
                            isDone
                              ? 'border-ink bg-ink text-white'
                              : 'border-line-strong bg-card text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </button>
                      <FileTile type={mat.type} />
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-base font-semibold text-ink">
                          {mat.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                          <span>{TYPE_LABELS[mat.type] ?? 'Document'}</span>
                          <span className="lg:hidden">
                            {dueSoon && !isDone && (
                              <StatusChip status="new" label="Due soon" />
                            )}
                            {isDone && (
                              <StatusChip status="published" label="Done" />
                            )}
                          </span>
                        </div>
                        {mat.neededBy && (
                          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                            <Calendar
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              Needed by {formatNeededByDate(mat.neededBy)}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
                      <span className="hidden items-center gap-2 lg:inline-flex">
                        {dueSoon && !isDone && (
                          <StatusChip status="new" label="Due soon" />
                        )}
                        {isDone && <StatusChip status="published" label="Done" />}
                      </span>
                      <Button
                        variant="secondary"
                        icon={MessageSquare}
                        onClick={() => setAskMaterial(mat)}
                      >
                        Ask about this file
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleOpenMaterial(mat)}
                      >
                        Open
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-base text-ink-soft">
            Nothing to prepare for{' '}
            {formatWeekdayName(nextClass.meeting.start)}&apos;s class.
          </p>
        ))}

      {currentMod && thisWeekMaterials.length > 0 && (
        <div className="rounded-2xl border border-line bg-yellow-tint p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-ink">
              This week · Week {currentMod.number}: {currentMod.title}
            </h2>
            <span className="text-sm font-semibold text-ink-soft">
              {thisWeekMaterials.length}{' '}
              {thisWeekMaterials.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="space-y-2.5">
            {thisWeekMaterials.map((mat) => {
              const isNew = isNewForStudent(mat, data.studentState);
              return (
                <div
                  key={mat.id}
                  className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <FileTile type={mat.type} />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-base font-semibold text-ink">
                        {mat.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                        <span>{TYPE_LABELS[mat.type] ?? 'Document'}</span>
                        {isNew && (
                          <span className="lg:hidden">
                            <StatusChip status="new" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
                    {isNew && (
                      <span className="hidden lg:inline-flex">
                        <StatusChip status="new" />
                      </span>
                    )}
                    <Button
                      variant="secondary"
                      icon={MessageSquare}
                      onClick={() => setAskMaterial(mat)}
                    >
                      Ask about this file
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => handleOpenMaterial(mat)}
                    >
                      Open
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div ref={modulesListRef} className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink">All modules</h2>
        {modules.map((mod) => {
          const mats = materialsForModule(data, mod.id, 'Student');
          const isExpanded = expandedIds.has(mod.id);
          const panelId = `student-module-panel-${mod.id}`;
          const heading =
            mod.number === 0 ? mod.title : `Week ${mod.number}: ${mod.title}`;

          return (
            <div key={mod.id} id={`student-mod-${mod.id}`} data-student-mod-card>
              <Card className="overflow-hidden p-0">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => {
                    setExpandedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(mod.id)) next.delete(mod.id);
                      else next.add(mod.id);
                      return next;
                    });
                  }}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 bg-card px-4 py-3.5 text-left transition-colors hover:bg-page"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <WeekBadge
                      number={mod.number}
                      current={mod.number === course.currentWeek}
                    />
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-ink sm:text-lg">
                        {heading}
                      </p>
                      <p className="text-sm text-ink-soft">
                        {mats.length}{' '}
                        {mats.length === 1 ? 'material' : 'materials'}
                      </p>
                    </div>
                  </div>

                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink">
                    <ChevronRight
                      className={`h-5 w-5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                <div
                  id={panelId}
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                    isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-line">
                    {mats.length === 0 ? (
                      <p className="px-4 py-4 text-base text-ink-soft">
                        No materials yet.
                      </p>
                    ) : (
                      groupMaterialsByType(
                        mats,
                        'Student',
                        data.studentState
                      ).map((group) => (
                        <TypeGroupSection
                          key={group.key}
                          moduleId={mod.id}
                          group={group}
                          role="Student"
                          isExpanded={!collapsedGroups.has(`${mod.id}:${group.key}`)}
                          onToggle={() => {
                            const k = `${mod.id}:${group.key}`;
                            setCollapsedGroups((prev) => {
                              const next = new Set(prev);
                              if (next.has(k)) next.delete(k);
                              else next.add(k);
                              return next;
                            });
                          }}
                        >
                          <div className="divide-y divide-line">
                            {group.items.map((mat) => {
                              const isNew = isNewForStudent(
                                mat,
                                data.studentState
                              );
                              const dueSoon = isDueSoonUnopened(
                                mat,
                                data.studentState
                              );
                              return (
                                <div
                                  key={mat.id}
                                  id={`mat-row-${mat.id}`}
                                  className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 px-4 py-3"
                                >
                                  <div className="flex min-w-0 flex-1 items-start gap-3">
                                    <FileTile type={mat.type} />
                                    <div className="min-w-0">
                                      <p className="line-clamp-2 text-base font-semibold text-ink">
                                        {mat.title}
                                      </p>
                                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                                        <span>
                                          {TYPE_LABELS[mat.type] ?? 'Document'} ·{' '}
                                          {formatRelativeDate(mat.addedAt)}
                                        </span>
                                        <span className="lg:hidden">
                                          {dueSoon ? (
                                            <StatusChip
                                              status="new"
                                              label="Due soon"
                                            />
                                          ) : (
                                            isNew && <StatusChip status="new" />
                                          )}
                                        </span>
                                      </div>
                                      {mat.neededBy && (
                                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                                          <Calendar
                                            className="h-3.5 w-3.5 shrink-0"
                                            aria-hidden="true"
                                          />
                                          <span>
                                            Needed by{' '}
                                            {formatNeededByDate(mat.neededBy)}
                                          </span>
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
                                    <span className="hidden lg:inline-flex">
                                      {dueSoon ? (
                                        <StatusChip
                                          status="new"
                                          label="Due soon"
                                        />
                                      ) : (
                                        isNew && <StatusChip status="new" />
                                      )}
                                    </span>
                                    <Button
                                      variant="secondary"
                                      icon={MessageSquare}
                                      onClick={() => setAskMaterial(mat)}
                                    >
                                      Ask about this file
                                    </Button>
                                    <Button
                                      variant="secondary"
                                      onClick={() => handleOpenMaterial(mat)}
                                    >
                                      Open
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </TypeGroupSection>
                      ))
                    )}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </div>

      <FilePreview
        material={previewMaterial}
        moduleTitle={
          previewMaterial
            ? (() => {
                const mod = moduleById.get(previewMaterial.moduleId);
                if (!mod) return '';
                return mod.number === 0
                  ? mod.title
                  : `Week ${mod.number}: ${mod.title}`;
              })()
            : ''
        }
        onClose={() => setPreviewMaterial(null)}
        onAskAboutFile={(mat) => setAskMaterial(mat)}
      />

      {askMaterial && (
        <AskAboutFilePanel
          material={askMaterial}
          onClose={() => setAskMaterial(null)}
        />
      )}
    </section>
  );
}
