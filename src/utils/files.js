export function typeFromFileName(name) {
  if (!name || typeof name !== 'string') return 'document';
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'ppt' || ext === 'pptx' || ext === 'key') return 'slides';
  if (ext === 'mp4' || ext === 'mov' || ext === 'webm') return 'video';
  return 'document';
}

export function formatSize(kb) {
  if (typeof kb !== 'number' || Number.isNaN(kb) || kb <= 0) return '0 KB';
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
}
