const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

function getMaterialStatusChip(mat) {
  if (mat.uploadState === 'failed') {
    return { status: 'failed', label: 'Upload failed' };
  }
  if (mat.uploadState === 'uploading') {
    return { status: 'scheduled', label: 'Uploading' };
  }
  if (mat.status === 'draft') {
    return { status: 'draft', label: 'Draft' };
  }
  return { status: 'published', label: 'Published' };
}

function getAnnouncementStatusChip(ann) {
  if (ann.status === 'scheduled') {
    return { status: 'scheduled', label: 'Scheduled' };
  }
  if (ann.status === 'draft') {
    return { status: 'draft', label: 'Draft' };
  }
  if (ann.status === 'sending') {
    return { status: 'scheduled', label: 'Sending' };
  }
  return { status: 'published', label: 'Published' };
}

export function searchCourse({
  data,
  courseId,
  role,
  query = '',
  kindFilter = 'all',
  typeFilter = 'all',
  moduleFilter = 'all',
}) {
  if (!data || !courseId) return [];

  const q = query.trim().toLowerCase();
  const isProfessor = role === 'Professor';

  const courseModules = data.modules.filter(
    (m) => m.courseId === courseId && (isProfessor || m.status === 'published')
  );
  const moduleById = new Map(courseModules.map((m) => [m.id, m]));

  const results = [];

  // Modules (only when kindFilter is 'all' and no file-type filter is restricting)
  if (kindFilter === 'all' && typeFilter === 'all') {
    for (const mod of courseModules) {
      if (moduleFilter !== 'all' && mod.id !== moduleFilter) continue;
      const modTitle =
        mod.number === 0 ? mod.title : `Week ${mod.number}: ${mod.title}`;
      const titleMatch = !q || modTitle.toLowerCase().includes(q);
      if (!titleMatch) continue;

      results.push({
        id: mod.id,
        kind: 'module',
        title: modTitle,
        typeLabel: 'Module',
        moduleTitle: mod.number === 0 ? 'Course info' : `Week ${mod.number}`,
        status: mod.status === 'draft' ? 'draft' : 'published',
        statusLabel: mod.status === 'draft' ? 'Draft' : 'Published',
        item: mod,
        moduleId: mod.id,
        rank: 1,
      });
    }
  }

  // Files / Materials
  if (kindFilter === 'all' || kindFilter === 'files') {
    for (const mat of data.materials) {
      if (mat.courseId !== courseId) continue;
      const mod = moduleById.get(mat.moduleId);
      if (!mod) continue;

      if (
        !isProfessor &&
        (mat.status !== 'published' || mat.uploadState !== 'ready')
      ) {
        continue;
      }

      if (typeFilter !== 'all' && mat.type !== typeFilter) continue;
      if (moduleFilter !== 'all' && mat.moduleId !== moduleFilter) continue;

      const modTitle =
        mod.number === 0 ? mod.title : `Week ${mod.number}: ${mod.title}`;
      const titleMatch = !q || mat.title.toLowerCase().includes(q);
      const typeMatch = q && mat.type.toLowerCase().includes(q);
      const moduleMatch = q && modTitle.toLowerCase().includes(q);

      if (!titleMatch && !typeMatch && !moduleMatch) continue;

      const chip = getMaterialStatusChip(mat);
      results.push({
        id: mat.id,
        kind: 'material',
        title: mat.title,
        typeLabel: TYPE_LABELS[mat.type] ?? 'Document',
        moduleTitle: modTitle,
        status: chip.status,
        statusLabel: chip.label,
        item: mat,
        moduleId: mod.id,
        rank: titleMatch ? 0 : 1,
      });
    }
  }

  // Announcements
  if (
    (kindFilter === 'all' || kindFilter === 'announcements') &&
    typeFilter === 'all' &&
    moduleFilter === 'all'
  ) {
    for (const ann of data.announcements) {
      if (ann.courseId !== courseId) continue;
      if (!isProfessor && ann.status !== 'sent') continue;

      const titleMatch = !q || ann.title.toLowerCase().includes(q);
      const typeMatch = q && 'announcement'.includes(q);
      if (!titleMatch && !typeMatch) continue;

      const chip = getAnnouncementStatusChip(ann);
      results.push({
        id: ann.id,
        kind: 'announcement',
        title: ann.title,
        typeLabel: 'Announcement',
        moduleTitle: 'Announcements',
        status: chip.status,
        statusLabel: chip.label,
        item: ann,
        moduleId: null,
        rank: titleMatch ? 0 : 1,
      });
    }
  }

  return results.sort((a, b) => a.rank - b.rank);
}
