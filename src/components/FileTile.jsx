import { FileText } from 'lucide-react';

export default function FileTile({ className = '' }) {
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky text-ink ${className}`}
      aria-hidden="true"
    >
      <FileText className="h-5 w-5" />
    </div>
  );
}
