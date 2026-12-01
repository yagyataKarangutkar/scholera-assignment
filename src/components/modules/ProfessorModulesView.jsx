import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { BookOpen, Plus, X } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import PageHeader from '../PageHeader';
import StatusChip from '../StatusChip';
import AddMaterialPanel from './AddMaterialPanel';
import ChangeDateDialog from './ChangeDateDialog';
import NewModuleDialog from './NewModuleDialog';
import PickUpSection from './PickUpSection';
import ProfessorModuleCard from './ProfessorModuleCard';
import TriageStrip from './TriageStrip';
import { useData } from '../../hooks/useData';
import {
  formatNeededByDate,
  formatWeekdayName,
  formatWeekdayShortTime,
} from '../../utils/dates';
import { saveFile } from '../../utils/fileStore';
import { scrollElementIntoView, staggerIn } from '../../utils/motion';
import { recordRecentActivity } from '../../utils/recentActivity';
import ReuseTermPanel from './ReuseTermPanel';
import { groupKeyForMaterialType, TYPE_GROUPS } from './moduleGrouping';
import {
  courseStats,
  currentWeekModule,
  itemsForNextClass,
  materialsForModule,
  modulesForCourse,
} from '../../utils/selectors';

const PROGRESS_STEPS = [15, 32, 48, 62, 78, 91, 100];
const MAX_UPLOAD_KB = 25 * 1024;

export default function ProfessorModulesView({ course }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    data,
    createModule,
    addMaterial,
    updateMaterial,
    setMaterialStatus,
    deleteMaterial,
    copyClassContent,
  } = useData();

  const modules = useMemo(
    () =>
      [...modulesForCourse(data, course.id, 'Professor')].sort(
        (a, b) => b.number - a.number
      ),
    [data, course.id]
  );

  const stats = useMemo(
    () => courseStats(data, course.id, 'Professor'),
    [data, course.id]
  );

  const currentMod = useMemo(
    () => currentWeekModule(data, course.id),
    [data, course.id]
  );

  const nextClass = useMemo(
    () => itemsForNextClass(data, course.id, 'Professor', data.studentState),
    [data, course.id]
  );

  const [expandedIds, setExpandedIds] = useState(() =>
    currentMod ? new Set([currentMod.id]) : new Set()
  );
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set());
  const [showAllModules, setShowAllModules] = useState(false);
  const [newModuleOpen, setNewModuleOpen] = useState(false);
  const [reusePanelOpen, setReusePanelOpen] = useState(false);
  const [copyBanner, setCopyBanner] = useState(null);
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [addTargetModuleId, setAddTargetModuleId] = useState(null);
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [changeDateMaterial, setChangeDateMaterial] = useState(null);
  const [announceBanner, setAnnounceBanner] = useState(null);
  const [uploadProgressMap, setUploadProgressMap] = useState({});
  const [storageError, setStorageError] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const timersRef = useRef(new Map());
  const modulesListRef = useRef(null);

  useGSAP(
    () => {
      if (modulesListRef.current) {
        staggerIn(modulesListRef.current.children, { limit: 8, stagger: 0.04 });
      }
    },
    { scope: modulesListRef }
  );

  useEffect(() => {
    setExpandedIds(currentMod ? new Set([currentMod.id]) : new Set());
    setCollapsedGroups(new Set());
    setShowAllModules(false);
    setAnnounceBanner(null);
    setCopyBanner(null);
  }, [course.id, currentMod?.id]);

  useEffect(() => {
    const focusId = location.state?.focusModuleId;
    const focusMatId = location.state?.focusMaterialId;
    if (!focusId && !focusMatId) return;

    const targetMat = focusMatId
      ? data.materials.find((m) => m.id === focusMatId)
      : null;
    const modId = targetMat?.moduleId || focusId;

    setShowAllModules(true);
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
        : document.getElementById(`prof-mod-${modId}`);
      scrollElementIntoView(targetEl);
    });
  }, [location.state, data.materials]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        clearInterval(timerId);
      }
      timers.clear();
    };
  }, []);

  const startSimulatedUpload = (
    id,
    title,
    fileName,
    sizeKb,
    onReadyCallback
  ) => {
    if (timersRef.current.has(id)) {
      clearInterval(timersRef.current.get(id));
    }

    let stepIndex = 0;
    setUploadProgressMap((prev) => ({ ...prev, [id]: PROGRESS_STEPS[0] }));

    const timerId = setInterval(() => {
      stepIndex += 1;
      if (stepIndex < PROGRESS_STEPS.length) {
        setUploadProgressMap((prev) => ({
          ...prev,
          [id]: PROGRESS_STEPS[stepIndex],
        }));
        return;
      }

      clearInterval(timerId);
      timersRef.current.delete(id);

      const shouldFail =
        (fileName || '').toLowerCase().includes('fail') ||
        sizeKb > MAX_UPLOAD_KB;

      updateMaterial(id, { uploadState: shouldFail ? 'failed' : 'ready' });
      setUploadProgressMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setLiveAnnouncement(
        shouldFail ? `${title} upload failed` : `${title} uploaded`
      );
      if (!shouldFail && onReadyCallback) {
        onReadyCallback();
      }
    }, 340);

    timersRef.current.set(id, timerId);
  };

  const handleCancelUpload = (id) => {
    if (timersRef.current.has(id)) {
      clearInterval(timersRef.current.get(id));
      timersRef.current.delete(id);
    }
    setUploadProgressMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    deleteMaterial(id);
  };

  const handleRetryUpload = (material) => {
    updateMaterial(material.id, { uploadState: 'uploading' });
    startSimulatedUpload(
      material.id,
      material.title,
      material.fileName,
      material.sizeKb
    );
  };

  const revealMaterialRow = (matId, modId, type) => {
    const gKey = `${modId}:${groupKeyForMaterialType(type)}`;
    setShowAllModules(true);
    setExpandedIds((prev) => new Set(prev).add(modId));
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      next.delete(gKey);
      return next;
    });
    requestAnimationFrame(() => {
      document
        .getElementById(`mat-row-${matId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleSubmitFiles = ({ moduleId, status, neededBy, items }) => {
    setExpandedIds((prev) => new Set(prev).add(moduleId));
    setAddMaterialOpen(false);

    const createdIds = [];
    items.forEach((item, index) => {
      const id = addMaterial({
        courseId: course.id,
        moduleId,
        title: item.title,
        fileName: item.fileName,
        type: item.type,
        sizeKb: item.sizeKb,
        url: null,
        status,
        neededBy,
        hasFile: true,
      });
      createdIds.push({ id, title: item.title });
      if (index === 0) {
        revealMaterialRow(id, moduleId, item.type);
      } else {
        const gKey = `${moduleId}:${groupKeyForMaterialType(item.type)}`;
        setCollapsedGroups((prev) => {
          const next = new Set(prev);
          next.delete(gKey);
          return next;
        });
      }
      saveFile(id, item.file).then((saved) => {
        if (!saved) {
          if (timersRef.current.has(id)) {
            clearInterval(timersRef.current.get(id));
            timersRef.current.delete(id);
          }
          updateMaterial(id, { uploadState: 'failed' });
          setStorageError(
            'Could not save file in browser storage. Check available space or private browsing settings.'
          );
        }
      });

      const onReady =
        status === 'published' && index === 0
          ? () => {
            setAnnounceBanner({
              moduleId,
              files: createdIds,
              count: items.length,
              neededBy,
            });
          }
          : undefined;

      startSimulatedUpload(id, item.title, item.fileName, item.sizeKb, onReady);
    });
  };

  const handleSubmitLink = ({ moduleId, status, neededBy, title, url }) => {
    setExpandedIds((prev) => new Set(prev).add(moduleId));
    setAddMaterialOpen(false);
    const id = addMaterial({
      courseId: course.id,
      moduleId,
      title,
      fileName: '',
      type: 'link',
      sizeKb: 0,
      url,
      status,
      neededBy,
      hasFile: false,
    });
    updateMaterial(id, { uploadState: 'ready' });
    revealMaterialRow(id, moduleId, 'link');
    setLiveAnnouncement(`${title} added`);
    if (status === 'published') {
      setAnnounceBanner({
        moduleId,
        files: [{ id, title }],
        count: 1,
        neededBy,
      });
    }
  };

  const handleCreateModule = ({ title, number }) => {
    const newId = createModule({ courseId: course.id, title, number });
    setExpandedIds((prev) => new Set(prev).add(newId));
    setNewModuleOpen(false);
  };

  const handleConfirmCopy = ({
    sourceClassId,
    targetClassId,
    moduleIds,
    newStartDate,
  }) => {
    const res = copyClassContent({
      sourceClassId,
      targetClassId,
      moduleIds,
      newStartDate,
    });
    setReusePanelOpen(false);
    setShowAllModules(true);
    if (res.firstModuleId) {
      setExpandedIds((prev) => new Set(prev).add(res.firstModuleId));
    }
    setCopyBanner({
      copiedFilesCount: res.copiedFilesCount,
      firstModuleId: res.firstModuleId,
    });
  };

  const handleOpenMaterial = (mat) => {
    recordRecentActivity('Professor', course.id, {
      id: `file-${mat.id}`,
      kind: 'file',
      targetId: mat.id,
      title: mat.title,
      moduleId: mat.moduleId,
    });
    setPreviewMaterial(mat);
  };

  const handleFocusModule = (modId) => {
    setShowAllModules(true);
    setExpandedIds((prev) => new Set(prev).add(modId));
    requestAnimationFrame(() => {
      document
        .getElementById(`prof-mod-${modId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openAnnounceComposer = (filesList, moduleIdOverride) => {
    const picked = (filesList ?? []).slice(0, 5);
    if (picked.length === 0) return;

    const targetModId = moduleIdOverride || picked[0].moduleId;
    const mod = modules.find((m) => m.id === targetModId);
    const weekTitle = mod
      ? mod.number === 0
        ? mod.title
        : `Week ${mod.number}: ${mod.title}`
      : 'this module';

    const nextDateIso =
      picked[0].neededBy ||
      nextClass.meeting?.start.toISOString() ||
      null;
    const nextDateText = nextDateIso
      ? formatNeededByDate(nextDateIso)
      : 'the next class';

    const isMulti = picked.length > 1;
    const title = isMulti
      ? `New materials for ${weekTitle}`
      : `New: ${picked[0].title}`;
    const body = isMulti
      ? `I've added new materials to ${weekTitle}:\n${picked
          .map((f) => `- ${f.title}`)
          .join('\n')}\nPlease read them before ${nextDateText}.`
      : `I've added ${picked[0].title} to ${weekTitle}. Please read it before ${nextDateText}.`;

    navigate('/announcements/new', {
      state: {
        prefill: {
          title,
          body,
          attachments: picked.map((f) => f.id),
          attachedMaterialId: picked[0].id,
          eventAt: nextDateIso,
          category: 'New material',
        },
      },
    });
  };

  const handleAnnounceAdded = () => {
    if (!announceBanner) return;
    openAnnounceComposer(announceBanner.files, announceBanner.moduleId);
  };

  const nextWeekNumber =
    modules.length > 0 ? Math.max(...modules.map((m) => m.number)) + 1 : 1;

  const visibleModules = showAllModules ? modules : modules.slice(0, 4);
  const earlierCount = modules.length - visibleModules.length;

  const moduleTitleById = new Map(
    modules.map((m) => [
      m.id,
      m.number === 0 ? m.title : `Week ${m.number}: ${m.title}`,
    ])
  );

  if (modules.length === 0) {
    return (
      <section>
        <PageHeader title="Modules" subtitle={course.code} />
        <Card className="mx-auto max-w-lg py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-ink">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-ink">
            No modules yet
          </h2>
          <p className="mt-2 text-base text-ink-soft">
            Reuse modules from a previous term as drafts, or create a new module
            from scratch.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              variant="primary"
              onClick={() => setReusePanelOpen(true)}
            >
              Start from a previous term
            </Button>
            <Button
              variant="secondary"
              icon={Plus}
              onClick={() => setNewModuleOpen(true)}
            >
              Create a module
            </Button>
          </div>
        </Card>

        {newModuleOpen && (
          <NewModuleDialog
            isOpen={newModuleOpen}
            defaultNumber={nextWeekNumber}
            onClose={() => setNewModuleOpen(false)}
            onCreate={handleCreateModule}
          />
        )}

        {reusePanelOpen && (
          <ReuseTermPanel
            isOpen={reusePanelOpen}
            data={data}
            targetCourse={course}
            onClose={() => setReusePanelOpen(false)}
            onConfirmCopy={handleConfirmCopy}
          />
        )}
      </section>
    );
  }

  return (
    <section>
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <PageHeader
        title="Modules"
        subtitle={`${course.code} · Week ${course.currentWeek} · ${stats.modules} modules · ${stats.materials} materials`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              onClick={() => setNewModuleOpen(true)}
            >
              New module
            </Button>
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => {
                setAddTargetModuleId(currentMod?.id ?? modules[0]?.id ?? null);
                setAddMaterialOpen(true);
              }}
            >
              Add material
            </Button>
          </div>
        }
      />

      {storageError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-pink px-4 py-3 text-sm font-bold text-ink"
        >
          <span>{storageError}</span>
          <button
            type="button"
            aria-label="Dismiss storage error"
            onClick={() => setStorageError('')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-card"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {copyBanner && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-mint px-4 py-3 text-ink"
        >
          <p className="text-base font-bold">
            {copyBanner.copiedFilesCount} files added as drafts to {course.code}
            {course.section ? ` Section ${course.section}` : ''}. Review them,
            then publish.
          </p>
          <div className="flex items-center gap-3">
            {copyBanner.firstModuleId && (
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById(
                    `prof-mod-${copyBanner.firstModuleId}`
                  );
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="min-h-[44px] text-sm font-bold text-ink underline"
              >
                Go to first copied module
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss copy confirmation"
              onClick={() => setCopyBanner(null)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-card"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {announceBanner && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-yellow-tint px-4 py-3"
        >
          <p className="text-base font-bold text-ink">
            Published. {course.studentCount} students can see it now.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={handleAnnounceAdded}>
              {announceBanner.count > 1
                ? `Announce these ${announceBanner.count} files`
                : 'Announce to students'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setAnnounceBanner(null)}
            >
              Done
            </Button>
          </div>
        </div>
      )}

      {nextClass.meeting && (
        <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 py-3.5">
          {nextClass.items.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-base font-bold text-ink">
                  Next class {formatWeekdayShortTime(nextClass.meeting.start)}:{' '}
                  {nextClass.readyCount}{' '}
                  {nextClass.readyCount === 1 ? 'file' : 'files'} ready,{' '}
                  {nextClass.draftCount} draft. Announcement{' '}
                  {data.announcements.some(
                    (a) =>
                      a.courseId === course.id &&
                      a.status === 'sent' &&
                      (a.neededBy || a.eventAt) ===
                      nextClass.meeting.start.toISOString()
                  )
                    ? 'sent.'
                    : 'not sent.'}
                </span>
              </div>
              <Link
                to="/calendar"
                className="inline-flex min-h-[44px] items-center text-sm font-bold text-ink underline"
              >
                See in calendar
              </Link>
            </>
          ) : (
            <>
              <p className="text-base text-ink-soft">
                Nothing is set for {formatWeekdayName(nextClass.meeting.start)}
                &apos;s class yet.
              </p>
              <Button
                variant="secondary"
                icon={Plus}
                onClick={() => {
                  setAddTargetModuleId(currentMod?.id ?? modules[0]?.id ?? null);
                  setAddMaterialOpen(true);
                }}
              >
                Add material
              </Button>
            </>
          )}
        </Card>
      )}

      <TriageStrip stats={stats} />

      <PickUpSection
        course={course}
        onOpenMaterial={handleOpenMaterial}
        onRetryUpload={handleRetryUpload}
        onFocusModule={handleFocusModule}
        onReopenAddMaterial={(targetModId) => {
          setAddTargetModuleId(targetModId ?? currentMod?.id ?? modules[0]?.id ?? null);
          setAddMaterialOpen(true);
        }}
      />

      <div className="mb-3 flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => {
            setExpandedIds(new Set(modules.map((m) => m.id)));
            setCollapsedGroups(new Set());
          }}
          className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
        >
          Expand all
        </button>
        <button
          type="button"
          onClick={() => {
            setExpandedIds(new Set());
            const allKeys = new Set();
            for (const m of modules) {
              for (const g of TYPE_GROUPS) {
                allKeys.add(`${m.id}:${g.key}`);
              }
            }
            setCollapsedGroups(allKeys);
          }}
          className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
        >
          Collapse all
        </button>
      </div>

      <div ref={modulesListRef} className="space-y-3">
        {visibleModules.map((mod) => {
          const mats = materialsForModule(data, mod.id, 'Professor');
          return (
            <ProfessorModuleCard
              key={mod.id}
              cardId={`prof-mod-${mod.id}`}
              module={mod}
              materials={mats}
              isCurrentWeek={mod.number === course.currentWeek}
              isExpanded={expandedIds.has(mod.id)}
              collapsedGroups={collapsedGroups}
              onToggleGroup={(modId, groupKey) => {
                const k = `${modId}:${groupKey}`;
                setCollapsedGroups((prev) => {
                  const next = new Set(prev);
                  if (next.has(k)) next.delete(k);
                  else next.add(k);
                  return next;
                });
              }}
              onToggleExpand={() => {
                setExpandedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(mod.id)) next.delete(mod.id);
                  else next.add(mod.id);
                  return next;
                });
              }}
              uploadProgressMap={uploadProgressMap}
              onPreview={handleOpenMaterial}
              onToggleStatus={(id, nextStatus) => {
                setMaterialStatus(id, nextStatus);
                if (nextStatus === 'published') {
                  const mat = data.materials.find((m) => m.id === id);
                  if (mat) revealMaterialRow(mat.id, mat.moduleId, mat.type);
                }
              }}
              onDelete={deleteMaterial}
              onRetry={handleRetryUpload}
              onCancelUpload={handleCancelUpload}
              onChangeDate={setChangeDateMaterial}
              onAnnounce={(mat) => openAnnounceComposer([mat], mat.moduleId)}
              onAddMaterialToModule={(targetId) => {
                setAddTargetModuleId(targetId);
                setAddMaterialOpen(true);
              }}
            />
          );
        })}
      </div>

      {earlierCount > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowAllModules(true)}
            className="min-h-[44px] rounded px-1 text-base font-bold text-ink underline"
          >
            Show {earlierCount} earlier modules
          </button>
        </div>
      )}

      {newModuleOpen && (
        <NewModuleDialog
          isOpen={newModuleOpen}
          defaultNumber={nextWeekNumber}
          onClose={() => setNewModuleOpen(false)}
          onCreate={handleCreateModule}
        />
      )}

      {addMaterialOpen && (
        <AddMaterialPanel
          isOpen={addMaterialOpen}
          course={course}
          modules={modules}
          defaultModuleId={addTargetModuleId ?? currentMod?.id ?? modules[0]?.id}
          onClose={() => setAddMaterialOpen(false)}
          onSubmitFiles={handleSubmitFiles}
          onSubmitLink={handleSubmitLink}
        />
      )}

      {changeDateMaterial && (
        <ChangeDateDialog
          material={changeDateMaterial}
          course={course}
          onSave={(id, nextNeededBy) => {
            updateMaterial(id, { neededBy: nextNeededBy });
            setChangeDateMaterial(null);
          }}
          onClose={() => setChangeDateMaterial(null)}
        />
      )}

      <FilePreview
        material={previewMaterial}
        moduleTitle={
          previewMaterial ? moduleTitleById.get(previewMaterial.moduleId) : ''
        }
        onClose={() => setPreviewMaterial(null)}
      />
    </section>
  );
}
