import { Calendar, Clock, FileText, Megaphone } from 'lucide-react';
import { isSameCalendarDay } from '../../utils/dates';
import { weekRange } from '../../utils/selectors';

export const ANNOUNCEMENT_CATEGORIES = [
  'Announcement',
  'New material',
  'Schedule change',
  'Reminder',
];

export const CATEGORY_ICONS = {
  Announcement: Megaphone,
  'New material': FileText,
  'Schedule change': Calendar,
  Reminder: Clock,
};

export function resolveCategory(announcement) {
  if (
    announcement?.category &&
    CATEGORY_ICONS[announcement.category]
  ) {
    return announcement.category;
  }
  return announcement?.attachedMaterialId ? 'New material' : 'Announcement';
}

export function groupAnnouncements(list) {
  if (!Array.isArray(list) || list.length === 0) return [];

  const now = new Date();
  const { start: weekStart, end: weekEnd } = weekRange(now);

  const important = [];
  const today = [];
  const thisWeek = [];
  const earlier = [];

  for (const ann of list) {
    if (ann.important && important.length === 0) {
      important.push(ann);
      continue;
    }

    const rawDate = ann.sentAt || ann.scheduledFor || ann.createdAt;
    const d = rawDate ? new Date(rawDate) : null;
    if (!d || Number.isNaN(d.getTime())) {
      earlier.push(ann);
      continue;
    }

    if (isSameCalendarDay(d, now)) {
      today.push(ann);
    } else if (d >= weekStart && d <= weekEnd) {
      thisWeek.push(ann);
    } else {
      earlier.push(ann);
    }
  }

  return [
    { key: 'important', label: 'Important', items: important },
    { key: 'today', label: 'Today', items: today },
    { key: 'this-week', label: 'This week', items: thisWeek },
    { key: 'earlier', label: 'Earlier', items: earlier },
  ].filter((g) => g.items.length > 0);
}
