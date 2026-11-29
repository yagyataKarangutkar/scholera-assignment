import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import FileTile from '../FileTile';
import PageHeader from '../PageHeader';
import StatusChip from '../StatusChip';
import WeekBadge from '../WeekBadge';
import AskAboutFilePanel from './AskAboutFilePanel';
import { useData } from '../../hooks/useData';
import {
  formatMonthDay,
  formatNeededByDate,
  formatRelativeDate,
  formatTime,
  formatWeekdayName,
} from '../../utils/dates';
import {
  courseStats,
  currentWeekModule,
  isDueSoonUnopened,
  isNewForStudent,
  itemsForNextClass,
  materialsForModule,
  modulesForCourse,
  searchMaterials,
} from '../../utils/selectors';

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pdf', label: 'PDF' },
  { key: 'slides', label: 'Slides' },
  { key: 'video', label: 'Video' },
  { key: 'link', label: 'Link' },
  { key: 'document', label: 'Document' },
];

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

function HighlightedText({ text, query }) {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return text;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-yellow-tint px-0.5 text-ink">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function StudentModulesView({ course }) {
  const { data, markMaterialOpened, toggleMaterialDone } = useData();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [askMaterial, setAskMaterial] = useState(null);

  useEffect(() => {
    setQuery('');
    setTypeFilter('all');
    setExpandedIds(new Set());
  }, [course.id]);

  const modules = useMemo(
    () =>
      [...modulesForCourse(data, course.id, 'Student')].sort(
        (a, b) => b.number - a.number
      ),
    [data, course.id]
  );

  const stats = useMemo(
    () => courseStats(data, course.id, 'Student'),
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

  const isSearching = query.trim().length > 0 || typeFilter !== 'all';

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return searchMaterials(data, course.id, query, typeFilter, 'Student');
  }, [data, course.id, query, typeFilter, isSearching]);

  const handleOpenMaterial = (material) => {
    markMaterialOpened(material.id);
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

      {/* Search first */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="student-material-search"
            className="mb-1.5 block text-sm font-semibold text-ink-soft"
          >
            Search materials
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              id="student-material-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${stats.materials} materials`}
              className="min-h-[48px] w-full rounded-xl border border-line-strong bg-card pl-11 pr-11 text-base text-ink placeholder:text-ink-soft"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => setQuery('')}
                className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink hover:bg-page"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {TYPE_FILTERS.map((filter) => {
            const pressed = typeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={pressed}
                onClick={() => setTypeFilter(filter.key)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${
                  pressed
                    ? 'bg-ink text-white'
                    : 'border border-line-strong bg-card text-ink hover:bg-page'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {isSearching ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-soft">
            {searchResults.length}{' '}
            {searchResults.length === 1 ? 'result' : 'results'}
            {query.trim() ? ` for '${query.trim()}'` : ''}
          </p>

          {searchResults.length === 0 ? (
            <Card className="py-8 text-center">
              <p className="text-base font-semibold text-ink">
                No materials match &apos;
                {query.trim() ||
                  TYPE_FILTERS.find((f) => f.key === typeFilter)?.label}
                &apos;
              </p>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('');
                    setTypeFilter('all');
                  }}
                >
                  Clear search
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="divide-y divide-line p-0">
              {searchResults.map((mat) => {
                const mod = moduleById.get(mat.moduleId);
                const modLabel = mod
                  ? mod.number === 0
                    ? mod.title
                    : `Week ${mod.number}: ${mod.title}`
                  : '';
                const isNew = isNewForStudent(mat, data.studentState);
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => handleOpenMaterial(mat)}
                    className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-page"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileTile />
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-ink">
                          <HighlightedText text={mat.title} query={query} />
                        </p>
                        <p className="truncate text-sm text-ink-soft">
                          {modLabel} · {TYPE_LABELS[mat.type] ?? 'Document'} ·{' '}
                          {formatRelativeDate(mat.addedAt)}
                        </p>
                      </div>
                    </div>
                    {isNew && <StatusChip status="new" className="shrink-0" />}
                  </button>
                );
              })}
            </Card>
          )}
        </div>
      ) : (
        <>
          {/* For your next class strip */}
          {nextClass.meeting &&
            (nextClass.items.length > 0 ? (
              <div className="rounded-2xl border border-line bg-yellow-tint p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-ink">
                      For {formatWeekdayName(nextClass.meeting.start)}&apos;s
                      class
                    </h2>
                    <p className="text-sm font-semibold text-ink-soft">
                      {formatMonthDay(nextClass.meeting.start)} ·{' '}
                      {formatTime(nextClass.meeting.start)}
                      {nextClass.meeting.room
                        ? ` · ${nextClass.meeting.room}`
                        : ''}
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
                          <FileTile />
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold text-ink">
                              {mat.title}
                            </p>
                            <p className="text-sm text-ink-soft">
                              {TYPE_LABELS[mat.type] ?? 'Document'}
                            </p>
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

                        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                          {dueSoon && !isDone && (
                            <StatusChip status="new" label="Due soon" />
                          )}
                          {isDone && (
                            <StatusChip status="published" label="Done" />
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
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <FileTile />
                        <div className="min-w-0">
                          <p className="truncate text-base font-semibold text-ink">
                            {mat.title}
                          </p>
                          <p className="text-sm text-ink-soft">
                            {TYPE_LABELS[mat.type] ?? 'Document'}
                          </p>
                        </div>
                      </div>
                      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                        {isNew && <StatusChip status="new" />}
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

          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">All modules</h2>
            {modules.map((mod) => {
              const mats = materialsForModule(data, mod.id, 'Student');
              const isExpanded = expandedIds.has(mod.id);
              const panelId = `student-module-panel-${mod.id}`;
              const heading =
                mod.number === 0
                  ? mod.title
                  : `Week ${mod.number}: ${mod.title}`;

              return (
                <Card key={mod.id} className="overflow-hidden p-0">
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
                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      id={panelId}
                      className="divide-y divide-line border-t border-line"
                    >
                      {mats.length === 0 ? (
                        <p className="px-4 py-4 text-base text-ink-soft">
                          No materials yet.
                        </p>
                      ) : (
                        mats.map((mat) => {
                          const isNew = isNewForStudent(mat, data.studentState);
                          const dueSoon = isDueSoonUnopened(
                            mat,
                            data.studentState
                          );
                          return (
                            <div
                              key={mat.id}
                              className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 px-4 py-3"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <FileTile />
                                <div className="min-w-0">
                                  <p className="truncate text-base font-semibold text-ink">
                                    {mat.title}
                                  </p>
                                  <p className="text-sm text-ink-soft">
                                    {TYPE_LABELS[mat.type] ?? 'Document'} ·{' '}
                                    {formatRelativeDate(mat.addedAt)}
                                  </p>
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
                              <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                                {dueSoon ? (
                                  <StatusChip status="new" label="Due soon" />
                                ) : (
                                  isNew && <StatusChip status="new" />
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
                        })
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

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
