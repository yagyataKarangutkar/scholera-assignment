import { FileText, Link, Presentation, Video } from 'lucide-react';
import { isNewForStudent } from '../../utils/selectors';

export const TYPE_GROUPS = [
  {
    key: 'slides',
    label: 'Slides',
    icon: Presentation,
    matches: (type) => type === 'slides',
  },
  {
    key: 'documents',
    label: 'Documents',
    icon: FileText,
    matches: (type) => type === 'pdf' || type === 'document',
  },
  {
    key: 'videos',
    label: 'Videos',
    icon: Video,
    matches: (type) => type === 'video',
  },
  {
    key: 'links',
    label: 'Links',
    icon: Link,
    matches: (type) => type === 'link',
  },
];

export function groupKeyForMaterialType(type) {
  const found = TYPE_GROUPS.find((g) => g.matches(type));
  return found ? found.key : 'documents';
}

function professorRank(mat) {
  if (mat.uploadState === 'failed') return 0;
  if (mat.uploadState === 'uploading') return 1;
  if (mat.status === 'draft') return 2;
  if (mat.status === 'scheduled') return 3;
  return 4;
}

export function groupMaterialsByType(materials, role, studentState) {
  const isProfessor = role === 'Professor';

  return TYPE_GROUPS.map((group) => {
    const items = materials.filter((m) => group.matches(m.type));
    if (items.length === 0) return null;

    const sorted = [...items].sort((a, b) => {
      if (isProfessor) {
        const rDiff = professorRank(a) - professorRank(b);
        if (rDiff !== 0) return rDiff;
      } else {
        const aNew = isNewForStudent(a, studentState) ? 0 : 1;
        const bNew = isNewForStudent(b, studentState) ? 0 : 1;
        if (aNew !== bNew) return aNew - bNew;
      }
      return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    });

    const failedCount = isProfessor
      ? sorted.filter((m) => m.uploadState === 'failed').length
      : 0;
    const draftCount = isProfessor
      ? sorted.filter((m) => m.status === 'draft' && m.uploadState !== 'failed')
          .length
      : 0;
    const scheduledCount = isProfessor
      ? sorted.filter((m) => m.status === 'scheduled').length
      : 0;
    const newCount = !isProfessor
      ? sorted.filter((m) => isNewForStudent(m, studentState)).length
      : 0;

    return {
      key: group.key,
      label: group.label,
      icon: group.icon,
      items: sorted,
      failedCount,
      draftCount,
      scheduledCount,
      newCount,
    };
  }).filter(Boolean);
}
