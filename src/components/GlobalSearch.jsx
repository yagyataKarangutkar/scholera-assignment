import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { BookOpen, Megaphone, Search, X } from 'lucide-react';
import Card from './Card';
import FilePreview from './FilePreview';
import FileTile from './FileTile';
import StatusChip from './StatusChip';
import AskAboutFilePanel from './modules/AskAboutFilePanel';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { DURATION, fadeSlideIn } from '../utils/motion';
import { recordRecentActivity } from '../utils/recentActivity';
import { searchCourse } from '../utils/search';
import { modulesForCourse } from '../utils/selectors';

const KIND_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'files', label: 'Files' },
  { key: 'announcements', label: 'Announcements' },
];

const TYPE_OPTIONS = [
  { key: 'all', label: 'All types' },
  { key: 'pdf', label: 'PDF' },
  { key: 'slides', label: 'Slides' },
  { key: 'video', label: 'Video' },
  { key: 'link', label: 'Link' },
  { key: 'document', label: 'Document' },
];

function BoldMatchedText({ text, query }) {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return text;

  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-extrabold">{text.slice(idx, idx + q.length)}</strong>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function GlobalSearch({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, currentCourse, courseId } = useAppState();
  const { data, markMaterialOpened } = useData();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [askMaterial, setAskMaterial] = useState(null);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);

  const isSearchRoute =
    location.pathname.startsWith('/modules') ||
    location.pathname.startsWith('/announcements');

  // Reset search when switching courses
  useEffect(() => {
    setQuery('');
    setDebouncedQuery('');
    setKindFilter('all');
    setTypeFilter('all');
    setModuleFilter('all');
  }, [courseId]);

  // 150ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  // Desktop "/" shortcut when no input is focused
  useEffect(() => {
    if (!isSearchRoute || !currentCourse) return undefined;

    const handleKeyDown = (e) => {
      if (e.key !== '/' || window.innerWidth < 1024) return;
      const tag = document.activeElement?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (isEditable) return;

      e.preventDefault();
      inputRef.current?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSearchRoute, currentCourse]);

  const courseModules = useMemo(
    () =>
      currentCourse
        ? [...modulesForCourse(data, currentCourse.id, role)].sort(
            (a, b) => b.number - a.number
          )
        : [],
    [data, currentCourse, role]
  );

  const isActive =
    isSearchRoute &&
    Boolean(currentCourse) &&
    (debouncedQuery.trim().length > 0 ||
      kindFilter !== 'all' ||
      typeFilter !== 'all' ||
      moduleFilter !== 'all');

  useGSAP(
    () => {
      if (isActive && resultsRef.current) {
        fadeSlideIn(resultsRef.current, { y: 4, duration: DURATION.fast });
      }
    },
    { dependencies: [isActive] }
  );

  const results = useMemo(() => {
    if (!isActive || !currentCourse) return [];
    return searchCourse({
      data,
      courseId: currentCourse.id,
      role,
      query: debouncedQuery,
      kindFilter,
      typeFilter,
      moduleFilter,
    });
  }, [
    isActive,
    currentCourse,
    data,
    role,
    debouncedQuery,
    kindFilter,
    typeFilter,
    moduleFilter,
  ]);

  if (!isSearchRoute || !currentCourse) {
    return children;
  }

  const courseDisplayName = `${currentCourse.code}${
    currentCourse.section ? ` Section ${currentCourse.section}` : ''
  }`;

  const clearAll = () => {
    setQuery('');
    setDebouncedQuery('');
    setKindFilter('all');
    setTypeFilter('all');
    setModuleFilter('all');
  };

  const handleOpenResult = (res) => {
    if (res.kind === 'material') {
      if (role === 'Student') {
        markMaterialOpened(res.item.id);
      }
      recordRecentActivity(role, currentCourse.id, {
        id: `file-${res.item.id}`,
        kind: 'file',
        targetId: res.item.id,
        title: res.item.title,
        moduleId: res.item.moduleId,
      });
      setPreviewMaterial(res.item);
      return;
    }

    if (res.kind === 'module') {
      clearAll();
      navigate('/modules', { state: { focusModuleId: res.id } });
      return;
    }

    if (res.kind === 'announcement') {
      clearAll();
      if (
        role === 'Professor' &&
        (res.item.status === 'draft' || res.item.status === 'scheduled')
      ) {
        navigate(`/announcements/${res.id}/edit`);
      } else {
        navigate(`/announcements/${res.id}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <label
            htmlFor="global-search-input"
            className="mb-1.5 block text-sm font-semibold text-ink-soft"
          >
            Search files, modules and announcements
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="global-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Searching ${courseDisplayName}`}
              className="min-h-[48px] w-full rounded-xl border border-line-strong bg-card pl-11 pr-12 text-base text-ink placeholder:text-ink-soft"
            />
            {(query ||
              kindFilter !== 'all' ||
              typeFilter !== 'all' ||
              moduleFilter !== 'all') && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={clearAll}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink hover:bg-page"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {KIND_FILTERS.map((f) => {
            const pressed = kindFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={pressed}
                onClick={() => setKindFilter(f.key)}
                className={`min-h-[44px] rounded-full px-4 text-sm font-bold transition-colors ${
                  pressed
                    ? 'bg-ink text-white'
                    : 'border border-line-strong bg-card text-ink hover:bg-page'
                }`}
              >
                {f.label}
              </button>
            );
          })}

          <select
            aria-label="Filter by file type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-line-strong bg-card px-3 text-sm font-semibold text-ink"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by module"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="min-h-[44px] max-w-full rounded-xl border border-line-strong bg-card px-3 text-sm font-semibold text-ink sm:max-w-[240px]"
          >
            <option value="all">All modules</option>
            {courseModules.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.number === 0
                  ? mod.title
                  : `Week ${mod.number}: ${mod.title}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isActive ? (
        <div ref={resultsRef} className="space-y-3">
          <p
            aria-live="polite"
            className="text-sm font-semibold text-ink-soft"
          >
            {results.length} {results.length === 1 ? 'result' : 'results'}
            {debouncedQuery.trim() ? ` for '${debouncedQuery.trim()}'` : ''}
          </p>

          {results.length === 0 ? (
            <Card className="py-8 text-center">
              <p className="text-base text-ink">
                No results for &apos;
                {debouncedQuery.trim() || 'your filters'}
                &apos;. Try a file name or a module.
              </p>
            </Card>
          ) : (
            <Card className="divide-y divide-line p-0">
              {results.map((res) => (
                <button
                  key={`${res.kind}-${res.id}`}
                  type="button"
                  onClick={() => handleOpenResult(res)}
                  className="flex min-h-[64px] w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-page"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {res.kind === 'material' ? (
                      <FileTile type={res.item.type} />
                    ) : res.kind === 'module' ? (
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
                        aria-hidden="true"
                      >
                        <BookOpen className="h-5 w-5" />
                      </div>
                    ) : (
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
                        aria-hidden="true"
                      >
                        <Megaphone className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-base text-ink">
                        <BoldMatchedText
                          text={res.title}
                          query={debouncedQuery}
                        />
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                        <span className="truncate">
                          {res.typeLabel} · {res.moduleTitle}
                        </span>
                        <span className="lg:hidden">
                          <StatusChip status={res.status} label={res.statusLabel} />
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="hidden lg:inline-flex">
                    <StatusChip status={res.status} label={res.statusLabel} />
                  </span>
                </button>
              ))}
            </Card>
          )}
        </div>
      ) : (
        children
      )}

      <FilePreview
        material={previewMaterial}
        moduleTitle={
          previewMaterial
            ? (() => {
                const mod = data.modules.find(
                  (m) => m.id === previewMaterial.moduleId
                );
                if (!mod) return '';
                return mod.number === 0
                  ? mod.title
                  : `Week ${mod.number}: ${mod.title}`;
              })()
            : ''
        }
        onClose={() => setPreviewMaterial(null)}
        onAskAboutFile={
          role === 'Student' ? (mat) => setAskMaterial(mat) : undefined
        }
      />

      {askMaterial && (
        <AskAboutFilePanel
          material={askMaterial}
          onClose={() => setAskMaterial(null)}
        />
      )}
    </div>
  );
}
