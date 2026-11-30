import { formatTime } from './dates.js';
import { meetingsInRange } from './selectors.js';

const TYPE_PRIORITY = {
  important: 0,
  due: 1,
  scheduled: 2,
  draft: 3,
  new_material: 4,
  announcement: 5,
  class: 6,
};

export function toLocalDateKey(dateOrIso) {
  const d = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getMonthGridDays(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const startOffset = firstOfMonth.getDay(); // 0 (Sun) .. 6 (Sat)
  const gridStart = new Date(year, month, 1 - startOffset);
  gridStart.setHours(0, 0, 0, 0);

  const endOffset = 6 - lastOfMonth.getDay();
  const gridEnd = new Date(year, month + 1, endOffset);
  gridEnd.setHours(23, 59, 59, 999);

  const days = [];
  const cursor = new Date(gridStart);
  while (cursor <= gridEnd) {
    const d = new Date(cursor);
    days.push({
      date: d,
      dateKey: toLocalDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === month && d.getFullYear() === year,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return { gridStart, gridEnd, days };
}

export function getCalendarNotes({
  data,
  role,
  classIds,
  monthStart,
  monthEnd,
}) {
  if (!data || !Array.isArray(classIds) || classIds.length === 0) return [];

  const isProfessor = role === 'Professor';
  const startMs = new Date(monthStart).getTime();
  const endMs = new Date(monthEnd).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return [];

  const classSet = new Set(classIds);
  const courseById = new Map(data.courses.map((c) => [c.id, c]));
  const moduleById = new Map(data.modules.map((m) => [m.id, m]));
  const notes = [];

  const inRange = (iso) => {
    if (!iso) return false;
    const ms = new Date(iso).getTime();
    return !Number.isNaN(ms) && ms >= startMs && ms <= endMs;
  };

  // 1. Class sessions from schedule
  for (const course of data.courses) {
    if (!classSet.has(course.id)) continue;
    const sessions = meetingsInRange(course, monthStart, monthEnd);
    for (const session of sessions) {
      const iso = session.start.toISOString();
      const timeStr = formatTime(iso);
      notes.push({
        id: `class-${course.id}-${iso}`,
        dateKey: toLocalDateKey(session.start),
        date: session.start,
        type: 'class',
        typeLabel: 'Class session',
        title: `Class ${timeStr}`,
        classId: course.id,
        classCode: course.code,
        time: `${timeStr}${session.room ? ` · ${session.room}` : ''}`,
        href: '/modules',
        materialId: null,
        announcementId: null,
        status: 'published',
      });
    }
  }

  // 2. Materials (published -> New material on addedAt + Due on neededBy; draft -> Draft for professor only)
  for (const mat of data.materials) {
    if (!classSet.has(mat.courseId)) continue;
    if (mat.uploadState === 'failed') continue;
    const course = courseById.get(mat.courseId);
    const mod = moduleById.get(mat.moduleId);
    if (!course || !mod) continue;
    if (!isProfessor && mod.status !== 'published') continue;

    if (mat.status === 'draft') {
      if (!isProfessor) continue;
      const draftDate = mat.neededBy || mat.addedAt;
      if (inRange(draftDate)) {
        const d = new Date(draftDate);
        notes.push({
          id: `draft-mat-${mat.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: 'draft',
          typeLabel: 'Draft',
          title: mat.title,
          classId: course.id,
          classCode: course.code,
          time: mat.neededBy ? formatTime(mat.neededBy) : '',
          href: '/modules',
          materialId: mat.id,
          announcementId: null,
          status: 'draft',
        });
      }
      continue;
    }

    if (mat.status === 'published' && mat.uploadState === 'ready') {
      if (inRange(mat.addedAt)) {
        const d = new Date(mat.addedAt);
        notes.push({
          id: `new-mat-${mat.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: 'new_material',
          typeLabel: 'New material',
          title: mat.title,
          classId: course.id,
          classCode: course.code,
          time: '',
          href: '/modules',
          materialId: mat.id,
          announcementId: null,
          status: 'published',
        });
      }

      if (mat.neededBy && inRange(mat.neededBy)) {
        const d = new Date(mat.neededBy);
        notes.push({
          id: `due-mat-${mat.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: 'due',
          typeLabel: 'Due',
          title: mat.title,
          classId: course.id,
          classCode: course.code,
          time: formatTime(mat.neededBy),
          href: '/modules',
          materialId: mat.id,
          announcementId: null,
          status: 'published',
        });
      }
    }
  }

  // 3. Announcements (sent -> Important or Announcement; scheduled/draft -> professor only)
  for (const ann of data.announcements) {
    if (!classSet.has(ann.courseId)) continue;
    const course = courseById.get(ann.courseId);
    if (!course) continue;

    if (ann.status === 'sent') {
      const postedIso = ann.sentAt || ann.createdAt;
      if (inRange(postedIso)) {
        const d = new Date(postedIso);
        notes.push({
          id: `ann-${ann.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: ann.important ? 'important' : 'announcement',
          typeLabel: ann.important ? 'Important' : 'Announcement',
          title: ann.title,
          classId: course.id,
          classCode: course.code,
          time: formatTime(postedIso),
          href: `/announcements/${ann.id}`,
          materialId: null,
          announcementId: ann.id,
          status: 'sent',
        });
      }
    } else if (isProfessor && ann.status === 'scheduled') {
      if (inRange(ann.scheduledFor)) {
        const d = new Date(ann.scheduledFor);
        notes.push({
          id: `sched-ann-${ann.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: 'scheduled',
          typeLabel: 'Scheduled',
          title: ann.title,
          classId: course.id,
          classCode: course.code,
          time: formatTime(ann.scheduledFor),
          href: `/announcements/${ann.id}/edit`,
          materialId: null,
          announcementId: ann.id,
          status: 'scheduled',
        });
      }
    } else if (isProfessor && ann.status === 'draft') {
      const draftIso = ann.neededBy || ann.eventAt || ann.createdAt;
      if (inRange(draftIso)) {
        const d = new Date(draftIso);
        notes.push({
          id: `draft-ann-${ann.id}`,
          dateKey: toLocalDateKey(d),
          date: d,
          type: 'draft',
          typeLabel: 'Draft',
          title: ann.title || 'Untitled draft',
          classId: course.id,
          classCode: course.code,
          time: '',
          href: `/announcements/${ann.id}/edit`,
          materialId: null,
          announcementId: ann.id,
          status: 'draft',
        });
      }
    }
  }

  return notes.sort((a, b) => {
    const pDiff = (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9);
    if (pDiff !== 0) return pDiff;
    return a.date.getTime() - b.date.getTime();
  });
}
