import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { Megaphone } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FileTile from '../FileTile';
import StatusChip from '../StatusChip';
import { useAppState } from '../../hooks/useAppState';
import { useData } from '../../hooks/useData';
import { formatAgoLabel } from '../../utils/dates';
import { staggerIn } from '../../utils/motion';
import { getRecentActivity } from '../../utils/recentActivity';

export default function PickUpSection({
  course,
  onOpenMaterial,
  onRetryUpload,
  onFocusModule,
  onReopenAddMaterial,
}) {
  const navigate = useNavigate();
  const { role } = useAppState();
  const { data } = useData();
  const [recentTick, setRecentTick] = useState(0);
  const listRef = useRef(null);

  useGSAP(
    () => {
      if (listRef.current) {
        staggerIn(listRef.current.children, { limit: 8, stagger: 0.04 });
      }
    },
    { scope: listRef }
  );

  useEffect(() => {
    const onUpdate = () => setRecentTick((t) => t + 1);
    window.addEventListener('scholera:recent-updated', onUpdate);
    return () => window.removeEventListener('scholera:recent-updated', onUpdate);
  }, []);

  const recentEntries = useMemo(
    () => getRecentActivity(role, course.id),
    [role, course.id, recentTick]
  );

  const moduleById = useMemo(
    () =>
      new Map(
        data.modules
          .filter((m) => m.courseId === course.id)
          .map((m) => [m.id, m])
      ),
    [data.modules, course.id]
  );

  const materialById = useMemo(
    () =>
      new Map(
        data.materials
          .filter((m) => m.courseId === course.id)
          .map((m) => [m.id, m])
      ),
    [data.materials, course.id]
  );

  const items = useMemo(() => {
    if (role === 'Student') {
      const list = [];
      for (const entry of recentEntries) {
        if (entry.kind !== 'file') continue;
        const mat = materialById.get(entry.targetId);
        if (!mat || mat.status !== 'published' || mat.uploadState !== 'ready') {
          continue;
        }
        const mod = moduleById.get(mat.moduleId);
        if (!mod || mod.status !== 'published') continue;

        const modLabel =
          mod.number === 0 ? mod.title : `Week ${mod.number}: ${mod.title}`;
        const isUpdated = Boolean(
          mat.updatedAt &&
            new Date(mat.updatedAt).getTime() >
              new Date(entry.timestamp).getTime()
        );

        list.push({
          key: entry.id,
          kind: 'file',
          title: mat.title,
          meta: `${modLabel} · ${formatAgoLabel(entry.timestamp)}`,
          updated: isUpdated,
          onClick: () => onOpenMaterial(mat),
        });
        if (list.length >= 3) break;
      }
      return list;
    }

    // Professor: unfinished items first, then recently opened files (max 3)
    const list = [];
    const seenIds = new Set();

    // 1. Failed uploads
    for (const mat of data.materials) {
      if (mat.courseId !== course.id || mat.uploadState !== 'failed') continue;
      seenIds.add(`mat-${mat.id}`);
      list.push({
        key: `failed-${mat.id}`,
        kind: 'material',
        materialType: mat.type,
        title: mat.title,
        meta: formatAgoLabel(mat.addedAt),
        status: 'failed',
        statusLabel: 'Upload failed',
        actionLabel: 'Retry upload',
        onClick: () => onRetryUpload(mat),
      });
      if (list.length >= 3) return list;
    }

    // 2. Unsaved upload panel closure
    for (const entry of recentEntries) {
      if (entry.kind !== 'unsaved-upload') continue;
      list.push({
        key: entry.id,
        kind: 'material',
        title: entry.title,
        meta: formatAgoLabel(entry.timestamp),
        status: 'draft',
        statusLabel: 'Draft',
        actionLabel: 'Continue editing',
        onClick: () => onReopenAddMaterial(entry.moduleId),
      });
      if (list.length >= 3) return list;
    }

    // 3. Draft materials
    for (const mat of data.materials) {
      if (
        mat.courseId !== course.id ||
        mat.status !== 'draft' ||
        mat.uploadState !== 'ready'
      ) {
        continue;
      }
      seenIds.add(`mat-${mat.id}`);
      list.push({
        key: `draft-mat-${mat.id}`,
        kind: 'material',
        materialType: mat.type,
        title: mat.title,
        meta: formatAgoLabel(mat.addedAt),
        status: 'draft',
        statusLabel: 'Draft',
        actionLabel: 'Continue editing',
        onClick: () => onFocusModule(mat.moduleId),
      });
      if (list.length >= 3) return list;
    }

    // 4. Draft announcements
    for (const ann of data.announcements) {
      if (ann.courseId !== course.id || ann.status !== 'draft') continue;
      list.push({
        key: `draft-ann-${ann.id}`,
        kind: 'announcement',
        title: ann.title || 'Untitled announcement',
        meta: formatAgoLabel(ann.createdAt),
        status: 'draft',
        statusLabel: 'Draft',
        actionLabel: 'Finish announcement',
        onClick: () => navigate(`/announcements/${ann.id}/edit`),
      });
      if (list.length >= 3) return list;
    }

    // 5. Recently opened files
    for (const entry of recentEntries) {
      if (entry.kind !== 'file') continue;
      if (seenIds.has(`mat-${entry.targetId}`)) continue;
      const mat = materialById.get(entry.targetId);
      if (!mat) continue;
      const mod = moduleById.get(mat.moduleId);
      const modLabel = mod
        ? mod.number === 0
          ? mod.title
          : `Week ${mod.number}: ${mod.title}`
        : '';

      list.push({
        key: entry.id,
        kind: 'file',
        title: mat.title,
        meta: `${modLabel ? `${modLabel} · ` : ''}${formatAgoLabel(
          entry.timestamp
        )}`,
        status: mat.status === 'draft' ? 'draft' : 'published',
        statusLabel: mat.status === 'draft' ? 'Draft' : 'Published',
        actionLabel: 'Open',
        onClick: () => onOpenMaterial(mat),
      });
      if (list.length >= 3) break;
    }

    return list;
  }, [
    role,
    recentEntries,
    materialById,
    moduleById,
    data.materials,
    data.announcements,
    course.id,
    onOpenMaterial,
    onRetryUpload,
    onFocusModule,
    onReopenAddMaterial,
    navigate,
  ]);

  if (items.length === 0) return null;

  return (
    <section aria-label="Pick up where you left off" className="mb-6 space-y-2.5">
      <h2 className="text-lg font-extrabold text-ink">
        Pick up where you left off
      </h2>
      <Card className="p-0">
        <div ref={listRef} className="divide-y divide-line">
        {items.map((item) => (
          <div
            key={item.key}
            className="flex flex-col gap-3 px-4 py-3 lg:min-h-[60px] lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3 lg:flex-1 lg:items-center">
              {item.kind === 'announcement' ? (
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-ink"
                  aria-hidden="true"
                >
                  <Megaphone className="h-5 w-5" />
                </div>
              ) : (
                <FileTile
                  type={
                    item.materialType ||
                    materialById.get(item.targetId)?.type ||
                    'document'
                  }
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-base font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-0.5 text-sm text-ink-soft">{item.meta}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 lg:hidden">
                  {item.updated && <StatusChip status="new" label="Updated" />}
                  {item.status && (
                    <StatusChip status={item.status} label={item.statusLabel} />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 lg:shrink-0">
              <div className="hidden items-center gap-2 lg:flex">
                {item.updated && <StatusChip status="new" label="Updated" />}
                {item.status && (
                  <StatusChip status={item.status} label={item.statusLabel} />
                )}
              </div>
              <Button
                variant="secondary"
                onClick={item.onClick}
                className="w-full lg:w-auto"
              >
                {item.actionLabel ?? 'Open'}
              </Button>
            </div>
          </div>
        ))}
        </div>
      </Card>
    </section>
  );
}
