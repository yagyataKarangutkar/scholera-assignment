import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
} from 'lucide-react';

const STATUS_CONFIG = {
  published: {
    bg: 'bg-mint',
    icon: CheckCircle2,
    defaultLabel: 'Published',
    filled: false,
  },
  new: {
    bg: 'bg-yellow',
    icon: Circle,
    defaultLabel: 'New',
    filled: true,
  },
  scheduled: {
    bg: 'bg-yellow',
    icon: Clock,
    defaultLabel: 'Scheduled',
    filled: false,
  },
  draft: {
    bg: 'bg-sand',
    icon: Pencil,
    defaultLabel: 'Draft',
    filled: false,
  },
  failed: {
    bg: 'bg-pink',
    icon: AlertTriangle,
    defaultLabel: 'Upload failed',
    filled: false,
  },
};

export default function StatusChip({ status, label, className = '' }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
  const Icon = config.icon;
  const text = label ?? config.defaultLabel;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-bold leading-none text-ink ${config.bg} ${className}`}
    >
      <Icon
        className={config.filled ? 'h-2.5 w-2.5 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
        fill={config.filled ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      <span>{text}</span>
    </span>
  );
}
