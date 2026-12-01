import { File, FileText, Link, Presentation, Video } from 'lucide-react';

const TYPE_ICONS = {
  pdf: FileText,
  slides: Presentation,
  video: Video,
  link: Link,
  document: File,
};

export default function FileTile({ type = 'pdf', className = '' }) {
  const Icon = TYPE_ICONS[type] ?? File;

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky text-ink ${className}`}
      aria-hidden="true"
    >
      <Icon className="h-5 w-5" />
    </div>
  );
}
