import { ChevronRight, Plus } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import StatusChip from '../StatusChip';
import WeekBadge from '../WeekBadge';
import ProfessorMaterialRow from './ProfessorMaterialRow';
import TypeGroupSection from './TypeGroupSection';
import { groupMaterialsByType } from './moduleGrouping';

export default function ProfessorModuleCard({
  module,
  materials,
  isCurrentWeek,
  isExpanded,
  onToggleExpand,
  collapsedGroups,
  onToggleGroup,
  uploadProgressMap,
  onPreview,
  onToggleStatus,
  onDelete,
  onRetry,
  onCancelUpload,
  onChangeDate,
  onAnnounce,
  onAddMaterialToModule,
  cardId,
}) {
  const panelId = `prof-module-panel-${module.id}`;
  const draftCount = materials.filter((m) => m.status === 'draft').length;
  const publishedCount = materials.filter(
    (m) => m.status === 'published' && m.uploadState === 'ready'
  ).length;

  const heading =
    module.number === 0
      ? module.title
      : `Week ${module.number}: ${module.title}`;

  const metaParts = [
    `${materials.length} ${materials.length === 1 ? 'item' : 'items'}`,
  ];
  if (draftCount > 0) metaParts.push(`${draftCount} draft`);
  if (publishedCount > 0 && isExpanded) {
    metaParts.push(`students can see ${publishedCount}`);
  }

  return (
    <div id={cardId}>
      <Card className="overflow-hidden p-0">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={onToggleExpand}
        className={`flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
          isCurrentWeek && isExpanded
            ? 'bg-yellow-tint'
            : 'bg-card hover:bg-page'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <WeekBadge number={module.number} current={isCurrentWeek} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="line-clamp-2 text-base font-extrabold text-ink sm:text-lg">
                {heading}
              </span>
              {module.status === 'draft' && <StatusChip status="draft" />}
            </div>
            <p className="mt-0.5 text-sm text-ink-soft">
              {metaParts.join(' · ')}
            </p>
            {module.copiedFrom && (
              <p className="mt-0.5 text-xs text-ink-soft">
                {module.copiedFrom}
              </p>
            )}
          </div>
        </div>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink">
          <ChevronRight
            className={`h-5 w-5 transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : 'rotate-0'
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isExpanded
            ? 'grid-rows-[1fr] opacity-100'
            : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
        aria-hidden={!isExpanded}
      >
        <div className="overflow-hidden">
          {isExpanded &&
            (materials.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-5">
                <p className="text-base text-ink-soft">No materials yet</p>
                <Button
                  variant="secondary"
                  icon={Plus}
                  onClick={() => onAddMaterialToModule(module.id)}
                >
                  Add material
                </Button>
              </div>
            ) : (
              <div>
                {groupMaterialsByType(materials, 'Professor').map((group) => (
                  <TypeGroupSection
                    key={group.key}
                    moduleId={module.id}
                    group={group}
                    role="Professor"
                    isExpanded={
                      !collapsedGroups.has(`${module.id}:${group.key}`)
                    }
                    onToggle={() => onToggleGroup(module.id, group.key)}
                  >
                    {group.items.map((mat) => (
                      <ProfessorMaterialRow
                        key={mat.id}
                        material={mat}
                        uploadProgress={uploadProgressMap[mat.id] ?? 62}
                        onPreview={onPreview}
                        onToggleStatus={onToggleStatus}
                        onDelete={onDelete}
                        onRetry={onRetry}
                        onCancelUpload={onCancelUpload}
                        onChangeDate={onChangeDate}
                        onAnnounce={onAnnounce}
                      />
                    ))}
                  </TypeGroupSection>
                ))}
              </div>
            ))}
        </div>
      </div>
    </Card>
    </div>
  );
}
