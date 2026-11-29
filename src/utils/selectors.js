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

export function coursesForRole(data, role) {
  if (!data) return [];
  const ids = data.memberships?.[role] ?? [];
  const byId = new Map(data.courses.map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export function newFilesCount(data, courseId, studentState) {
  if (!data) return 0;
  const publishedModuleIds = new Set(
    modulesForCourse(data, courseId, 'Student').map((m) => m.id)
  );
  return data.materials.filter(
    (mat) =>
      mat.courseId === courseId &&
      publishedModuleIds.has(mat.moduleId) &&
      mat.status === 'published' &&
      mat.uploadState === 'ready' &&
      isNewForStudent(mat, studentState)
  ).length;
}

export function professorCourseSignals(data, courseId) {
  if (!data) {
    return {
      failedUploads: 0,
      uploading: 0,
      draftItems: 0,
      scheduledAnnouncements: 0,
    };
  }

  let failedUploads = 0;
  let uploading = 0;
  let draftMaterials = 0;

  for (const mat of data.materials) {
    if (mat.courseId !== courseId) continue;
    if (mat.uploadState === 'failed') failedUploads += 1;
    else if (mat.uploadState === 'uploading') uploading += 1;
    if (mat.status === 'draft') draftMaterials += 1;
  }

  let draftAnnouncements = 0;
  let scheduledAnnouncements = 0;

  for (const ann of data.announcements) {
    if (ann.courseId !== courseId) continue;
    if (ann.status === 'draft') draftAnnouncements += 1;
    else if (ann.status === 'scheduled') scheduledAnnouncements += 1;
  }

  return {
    failedUploads,
    uploading,
    draftItems: draftMaterials + draftAnnouncements,
    scheduledAnnouncements,
  };
}

const DAY_INDEX = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function parseHourMinute(hhmm) {
  const [h, m] = String(hhmm || '00:00')
    .split(':')
    .map((n) => Number.parseInt(n, 10));
  return {
    hours: Number.isNaN(h) ? 0 : h,
    minutes: Number.isNaN(m) ? 0 : m,
  };
}

export function weekRange(date = new Date()) {
  const base = new Date(date);
  const day = base.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(base);
  start.setDate(base.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export function meetingsInRange(course, startDate, endDate) {
  if (!course || !Array.isArray(course.meetings) || course.meetings.length === 0) {
    return [];
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];

  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);

  const sessions = [];
  while (cursor <= endDay) {
    const dayNum = cursor.getDay();
    for (const meeting of course.meetings) {
      if (DAY_INDEX[meeting.day] !== dayNum) continue;
      const { hours: sh, minutes: sm } = parseHourMinute(meeting.start);
      const { hours: eh, minutes: em } = parseHourMinute(meeting.end);
      const sessionStart = new Date(cursor);
      sessionStart.setHours(sh, sm, 0, 0);
      const sessionEnd = new Date(cursor);
      sessionEnd.setHours(eh, em, 0, 0);

      if (sessionStart >= start && sessionStart <= end) {
        sessions.push({
          start: sessionStart,
          end: sessionEnd,
          room: meeting.room || '',
        });
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return sessions.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function nextMeeting(course, from = new Date()) {
  if (!course || !Array.isArray(course.meetings) || course.meetings.length === 0) {
    return null;
  }
  const start = new Date(from);
  const end = new Date(start);
  end.setDate(start.getDate() + 14);
  const sessions = meetingsInRange(course, start, end);
  return sessions.find((s) => s.start.getTime() > start.getTime()) ?? null;
}

export function upcomingMeetings(course, count = 2, from = new Date()) {
  if (!course || !Array.isArray(course.meetings) || course.meetings.length === 0) {
    return [];
  }
  const start = new Date(from);
  const end = new Date(start);
  end.setDate(start.getDate() + 21);
  return meetingsInRange(course, start, end)
    .filter((s) => s.start.getTime() > start.getTime())
    .slice(0, count);
}

export function itemsForNextClass(data, courseId, role, studentState) {
  if (!data) {
    return {
      meeting: null,
      items: [],
      readyCount: 0,
      draftCount: 0,
      doneCount: 0,
    };
  }

  const course = data.courses.find((c) => c.id === courseId);
  const meeting = nextMeeting(course, new Date());
  if (!meeting) {
    return {
      meeting: null,
      items: [],
      readyCount: 0,
      draftCount: 0,
      doneCount: 0,
    };
  }

  const nowMs = Date.now() - 60 * 1000;
  const meetingStartMs = meeting.start.getTime();

  const items = data.materials.filter((mat) => {
    if (mat.courseId !== courseId || !mat.neededBy) return false;
    if (mat.uploadState === 'failed') return false;
    if (
      role !== 'Professor' &&
      (mat.status !== 'published' || mat.uploadState !== 'ready')
    ) {
      return false;
    }
    const neededMs = new Date(mat.neededBy).getTime();
    if (Number.isNaN(neededMs)) return false;
    return neededMs >= nowMs && neededMs <= meetingStartMs;
  });

  const doneSet = new Set(studentState?.doneMaterialIds ?? []);
  const readyCount = items.filter(
    (m) => m.status === 'published' && m.uploadState === 'ready'
  ).length;
  const draftCount = items.filter((m) => m.status === 'draft').length;
  const doneCount = items.filter((m) => doneSet.has(m.id)).length;

  return {
    meeting,
    items,
    readyCount,
    draftCount,
    doneCount,
  };
}

export function agendaForRange(
  data,
  courseIds,
  startDate,
  endDate,
  role,
  studentState
) {
  if (!data) return [];
  const startMs = new Date(startDate).getTime();
  const endMs = new Date(endDate).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return [];

  const courseSet = new Set(courseIds);
  const doneSet = new Set(studentState?.doneMaterialIds ?? []);
  const items = [];

  for (const course of data.courses) {
    if (!courseSet.has(course.id)) continue;
    const sessions = meetingsInRange(course, startDate, endDate);
    sessions.forEach((session) => {
      const iso = session.start.toISOString();
      items.push({
        id: `class-${course.id}-${iso}`,
        kind: 'class',
        at: iso,
        endAt: session.end.toISOString(),
        room: session.room,
        title: 'Class',
        courseId: course.id,
        status: 'published',
        materialId: null,
        announcementId: null,
        done: false,
      });
    });
  }

  for (const mat of data.materials) {
    if (!courseSet.has(mat.courseId) || !mat.neededBy) continue;
    if (mat.uploadState === 'failed') continue;
    if (
      role !== 'Professor' &&
      (mat.status !== 'published' || mat.uploadState !== 'ready')
    ) {
      continue;
    }
    const ms = new Date(mat.neededBy).getTime();
    if (Number.isNaN(ms) || ms < startMs || ms > endMs) continue;

    items.push({
      id: `mat-${mat.id}`,
      kind: 'material',
      at: mat.neededBy,
      endAt: null,
      room: '',
      title: mat.title,
      courseId: mat.courseId,
      status: mat.status,
      materialId: mat.id,
      announcementId: null,
      done: doneSet.has(mat.id),
    });
  }

  for (const ann of data.announcements) {
    if (!courseSet.has(ann.courseId)) continue;

    if (ann.status === 'sent' && (ann.neededBy || ann.eventAt)) {
      const annDate = ann.neededBy || ann.eventAt;
      const ms = new Date(annDate).getTime();
      if (!Number.isNaN(ms) && ms >= startMs && ms <= endMs) {
        items.push({
          id: `ann-${ann.id}`,
          kind: 'announcement',
          at: annDate,
          endAt: null,
          room: '',
          title: ann.title,
          courseId: ann.courseId,
          status: ann.status,
          materialId: ann.attachedMaterialId ?? null,
          announcementId: ann.id,
          done: false,
        });
      }
    }

    if (role === 'Professor' && ann.status === 'scheduled' && ann.scheduledFor) {
      const ms = new Date(ann.scheduledFor).getTime();
      if (!Number.isNaN(ms) && ms >= startMs && ms <= endMs) {
        items.push({
          id: `send-${ann.id}`,
          kind: 'send',
          at: ann.scheduledFor,
          endAt: null,
          room: '',
          title: ann.title,
          courseId: ann.courseId,
          status: ann.status,
          materialId: ann.attachedMaterialId ?? null,
          announcementId: ann.id,
          audienceCount: ann.audienceCount,
          done: false,
        });
      }
    }
  }

  return items.sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
}

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isDueSoonUnopened(material, studentState) {
  if (!material || material.status !== 'published' || !material.neededBy) {
    return false;
  }
  const opened = studentState?.openedMaterialIds ?? [];
  if (opened.includes(material.id)) return false;

  const neededMs = new Date(material.neededBy).getTime();
  const nowMs = Date.now();
  if (Number.isNaN(neededMs)) return false;
  return neededMs >= nowMs - 60000 && neededMs - nowMs <= TWO_DAYS_MS;
}

function startOfLocalDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function shiftIsoByDays(iso, shiftDays) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + shiftDays);
  return d.toISOString();
}

export function getCopyPreview({
  data,
  sourceClassId,
  targetClassId,
  moduleIds,
  newStartDate,
}) {
  if (!data || !sourceClassId) {
    return {
      sourceModules: [],
      totalModules: 0,
      selectedModulesCount: 0,
      selectedFilesCount: 0,
      alreadyCopied: false,
      shiftDays: 0,
      items: [],
    };
  }

  const sourceModules = modulesForCourse(data, sourceClassId, 'Professor');
  const firstMod = sourceModules[0];
  const sourceStart = firstMod ? startOfLocalDay(firstMod.createdAt) : startOfLocalDay(new Date());
  const targetStart = newStartDate
    ? startOfLocalDay(new Date(`${newStartDate}T00:00:00`))
    : startOfLocalDay(new Date());

  const shiftDays = Number.isNaN(targetStart.getTime())
    ? 0
    : Math.round((targetStart.getTime() - sourceStart.getTime()) / MS_PER_DAY);

  const selectedSet = moduleIds
    ? new Set(moduleIds)
    : new Set(sourceModules.map((m) => m.id));

  const items = sourceModules.map((mod) => {
    const fileCount = data.materials.filter((m) => m.moduleId === mod.id).length;
    return {
      module: mod,
      fileCount,
      oldDate: mod.createdAt,
      newDate: shiftIsoByDays(mod.createdAt, shiftDays),
      selected: selectedSet.has(mod.id),
    };
  });

  const selectedItems = items.filter((item) => item.selected);
  const selectedFilesCount = selectedItems.reduce(
    (sum, item) => sum + item.fileCount,
    0
  );

  const alreadyCopied = Boolean(
    targetClassId &&
      data.modules.some(
        (m) =>
          m.courseId === targetClassId && m.copiedFromCourseId === sourceClassId
      )
  );

  return {
    sourceModules,
    totalModules: sourceModules.length,
    selectedModulesCount: selectedItems.length,
    selectedFilesCount,
    alreadyCopied,
    shiftDays,
    items,
  };
}
