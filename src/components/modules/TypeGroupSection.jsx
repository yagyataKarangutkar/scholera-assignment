import { ChevronDown, ChevronRight } from 'lucide-react';
import StatusChip from '../StatusChip';

export default function TypeGroupSection({
  moduleId,
  group,
  role,
  isExpanded,
  onToggle,
  children,
}) {
  const Icon = group.icon;
  const panelId = `group-panel-${moduleId}-${group.key}`;
  const isProfessor = role === 'Professor';

  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 bg-page px-4 py-2.5 text-left transition-colors hover:bg-sand/40 lg:min-h-[44px]"
      >
        <span className="flex items-center gap-2 text-base font-bold text-ink">
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {group.label} ({group.items.length})
          </span>
        </span>

        <span className="flex flex-wrap items-center gap-1.5">
          {isProfessor ? (
            <>
              {group.failedCount > 0 && (
                <StatusChip
                  status="failed"
                  label={`${group.failedCount} upload failed`}
                />
              )}
              {group.draftCount > 0 && (
                <StatusChip
                  status="draft"
                  label={`${group.draftCount} ${
                    group.draftCount === 1 ? 'draft' : 'drafts'
                  }`}
                />
              )}
              {group.scheduledCount > 0 && (
                <StatusChip
                  status="scheduled"
                  label={`${group.scheduledCount} scheduled`}
                />
              )}
            </>
          ) : (
            group.newCount > 0 && (
              <StatusChip status="new" label={`${group.newCount} New`} />
            )
          )}
        </span>
      </button>

      {isExpanded && (
        <div id={panelId} className="bg-card pl-2">
          {children}
        </div>
      )}
    </div>
  );
}
