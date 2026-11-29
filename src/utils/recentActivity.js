const RECENT_STORAGE_KEY = 'scholera.recent.v1';
const MAX_ENTRIES = 10;

function readAll() {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(map) {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('scholera:recent-updated'));
  } catch {
    // Ignore storage errors
  }
}

function bucketKey(role, courseId) {
  return `${role}:${courseId}`;
}

export function getRecentActivity(role, courseId) {
  if (!role || !courseId) return [];
  const all = readAll();
  const list = all[bucketKey(role, courseId)];
  return Array.isArray(list) ? list : [];
}

export function recordRecentActivity(role, courseId, entry) {
  if (!role || !courseId || !entry?.id) return;
  const key = bucketKey(role, courseId);
  const all = readAll();
  const current = Array.isArray(all[key]) ? all[key] : [];
  const filtered = current.filter((item) => item.id !== entry.id);
  const next = [
    { ...entry, timestamp: entry.timestamp || new Date().toISOString() },
    ...filtered,
  ].slice(0, MAX_ENTRIES);
  writeAll({ ...all, [key]: next });
}

export function removeRecentActivity(role, courseId, id) {
  if (!role || !courseId || !id) return;
  const key = bucketKey(role, courseId);
  const all = readAll();
  const current = Array.isArray(all[key]) ? all[key] : [];
  writeAll({ ...all, [key]: current.filter((item) => item.id !== id) });
}

export function clearRecentActivity() {
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('scholera:recent-updated'));
  } catch {
    // Ignore storage errors
  }
}
