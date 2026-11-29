const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function modulesForCourse(data, courseId, role) {
  if (!data) return [];
  return data.modules
    .filter(
      (mod) =>
        mod.courseId === courseId &&
        (role === 'Professor' || mod.status === 'published')
    )
    .sort((a, b) => a.number - b.number);
}

export function materialsForModule(data, moduleId, role) {
  if (!data) return [];
  return data.materials.filter(
    (mat) =>
      mat.moduleId === moduleId &&
      (role === 'Professor' ||
        (mat.status === 'published' && mat.uploadState === 'ready'))
  );
}

export function currentWeekModule(data, courseId) {
  if (!data) return null;
  const course = data.courses.find((c) => c.id === courseId);
  if (!course) return null;
  return (
    data.modules.find(
      (mod) => mod.courseId === courseId && mod.number === course.currentWeek
    ) ?? null
  );
}

export function searchMaterials(data, courseId, query, typeFilter, role) {
  if (!data) return [];
  const normalizedQuery = (query ?? '').trim().toLowerCase();
  const visibleModules = modulesForCourse(data, courseId, role);
  const moduleById = new Map(visibleModules.map((m) => [m.id, m]));

  return data.materials.filter((mat) => {
    if (mat.courseId !== courseId) return false;
    const mod = moduleById.get(mat.moduleId);
    if (!mod) return false;

    if (
      role !== 'Professor' &&
      (mat.status !== 'published' || mat.uploadState !== 'ready')
    ) {
      return false;
    }

    if (typeFilter && typeFilter !== 'all' && mat.type !== typeFilter) {
      return false;
    }

    if (!normalizedQuery) return true;

    return (
      mat.title.toLowerCase().includes(normalizedQuery) ||
      (mat.fileName && mat.fileName.toLowerCase().includes(normalizedQuery)) ||
      mod.title.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function isNewForStudent(material, studentState) {
  if (!material || material.status !== 'published') return false;
  const opened = studentState?.openedMaterialIds ?? [];
  if (opened.includes(material.id)) return false;

  const addedMs = new Date(material.addedAt).getTime();
  if (Number.isNaN(addedMs)) return false;
  return Date.now() - addedMs <= SEVEN_DAYS_MS;
}

export function courseStats(data, courseId, role) {
  if (!data) {
    return {
      modules: 0,
      materials: 0,
      failed: 0,
      uploading: 0,
      draft: 0,
      published: 0,
    };
  }

  const modules = modulesForCourse(data, courseId, role);
  const visibleModuleIds = new Set(modules.map((m) => m.id));
  const materials = data.materials.filter((mat) => {
    if (mat.courseId !== courseId || !visibleModuleIds.has(mat.moduleId)) {
      return false;
    }
    if (role !== 'Professor') {
      return mat.status === 'published' && mat.uploadState === 'ready';
    }
    return true;
  });

  let failed = 0;
  let uploading = 0;
  let draft = 0;
  let published = 0;

  for (const mat of materials) {
    if (mat.uploadState === 'failed') failed += 1;
    else if (mat.uploadState === 'uploading') uploading += 1;
    else if (mat.status === 'draft') draft += 1;
    else if (mat.status === 'published') published += 1;
  }

  return {
    modules: modules.length,
    materials: materials.length,
    failed,
    uploading,
    draft,
    published,
  };
}

export function announcementsForRole(data, courseId, role) {
  if (!data) return [];
  return data.announcements
    .filter(
      (ann) =>
        ann.courseId === courseId &&
        (role === 'Professor' || ann.status === 'sent')
    )
    .sort((a, b) => {
      const aTime = new Date(a.sentAt || a.scheduledFor || a.createdAt).getTime();
      const bTime = new Date(b.sentAt || b.scheduledFor || b.createdAt).getTime();
      return bTime - aTime;
    });
}

export function unreadCount(data, courseId) {
  if (!data) return 0;
  const readSet = new Set(data.studentState?.readAnnouncementIds ?? []);
  return data.announcements.filter(
    (ann) =>
      ann.courseId === courseId &&
      ann.status === 'sent' &&
      !readSet.has(ann.id)
  ).length;
}
