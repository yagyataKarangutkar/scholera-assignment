import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import PageHeader from '../PageHeader';
import AddMaterialPanel from './AddMaterialPanel';
import NewModuleDialog from './NewModuleDialog';
import ProfessorModuleCard from './ProfessorModuleCard';
import TriageStrip from './TriageStrip';
import { useData } from '../../hooks/useData';
import { saveFile } from '../../utils/fileStore';
import {
  courseStats,
  currentWeekModule,
  materialsForModule,
  modulesForCourse,
} from '../../utils/selectors';

const PROGRESS_STEPS = [15, 32, 48, 62, 78, 91, 100];
const MAX_UPLOAD_KB = 25 * 1024;

export default function ProfessorModulesView({ course }) {
  const {
    data,
    createModule,
    addMaterial,
    updateMaterial,
    setMaterialStatus,
    deleteMaterial,
  } = useData();

  const modules = useMemo(
    () => [...modulesForCourse(data, course.id, 'Professor')].sort((a, b) => b.number - a.number),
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

  const [expandedIds, setExpandedIds] = useState(() =>
    currentMod ? new Set([currentMod.id]) : new Set()
  );
  const [showAllModules, setShowAllModules] = useState(false);
  const [newModuleOpen, setNewModuleOpen] = useState(false);
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [addTargetModuleId, setAddTargetModuleId] = useState(null);
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [uploadProgressMap, setUploadProgressMap] = useState({});
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const timersRef = useRef(new Map());

  // Reset expanded/collapsed state when switching courses
  useEffect(() => {
    setExpandedIds(currentMod ? new Set([currentMod.id]) : new Set());
    setShowAllModules(false);
  }, [course.id, currentMod?.id]);

  // Clear active upload timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        clearInterval(timerId);
      }
      timers.clear();
    };
  }, []);

  const startSimulatedUpload = (id, title, fileName, sizeKb) => {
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

  const handleSubmitFiles = ({ moduleId, status, items }) => {
    setExpandedIds((prev) => new Set(prev).add(moduleId));
    setAddMaterialOpen(false);

    items.forEach((item) => {
      const id = addMaterial({
        courseId: course.id,
        moduleId,
        title: item.title,
        fileName: item.fileName,
        type: item.type,
        sizeKb: item.sizeKb,
        url: null,
        status,
        hasFile: true,
      });
      saveFile(id, item.file);
      startSimulatedUpload(id, item.title, item.fileName, item.sizeKb);
    });
  };

  const handleSubmitLink = ({ moduleId, status, title, url }) => {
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
      hasFile: false,
    });
    updateMaterial(id, { uploadState: 'ready' });
    setLiveAnnouncement(`${title} added`);
  };

  const handleCreateModule = ({ title, number }) => {
    const newId = createModule({ courseId: course.id, title, number });
    setExpandedIds((prev) => new Set(prev).add(newId));
    setNewModuleOpen(false);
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
            Create the first module for this course, then add your readings,
            slides, and videos.
          </p>
          <div className="mt-6">
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setNewModuleOpen(true)}
            >
              Create module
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

      <TriageStrip stats={stats} />

      <div className="mb-3 flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => setExpandedIds(new Set(modules.map((m) => m.id)))}
          className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
        >
          Expand all
        </button>
        <button
          type="button"
          onClick={() => setExpandedIds(new Set())}
          className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
        >
          Collapse all
        </button>
      </div>

      <div className="space-y-3">
        {visibleModules.map((mod) => {
          const mats = materialsForModule(data, mod.id, 'Professor');
          return (
            <ProfessorModuleCard
              key={mod.id}
              module={mod}
              materials={mats}
              isCurrentWeek={mod.number === course.currentWeek}
              isExpanded={expandedIds.has(mod.id)}
              onToggleExpand={() => {
                setExpandedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(mod.id)) next.delete(mod.id);
                  else next.add(mod.id);
                  return next;
                });
              }}
              uploadProgressMap={uploadProgressMap}
              onPreview={setPreviewMaterial}
              onToggleStatus={setMaterialStatus}
              onDelete={deleteMaterial}
              onRetry={handleRetryUpload}
              onCancelUpload={handleCancelUpload}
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
          modules={modules}
          defaultModuleId={addTargetModuleId ?? currentMod?.id ?? modules[0]?.id}
          onClose={() => setAddMaterialOpen(false)}
          onSubmitFiles={handleSubmitFiles}
          onSubmitLink={handleSubmitLink}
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
