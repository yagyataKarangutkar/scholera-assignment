import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { AlertTriangle, CheckCircle2, Clock, Pencil } from 'lucide-react';
import { countUp } from '../../utils/motion';

export default function TriageStrip({ stats }) {
  const numRefs = useRef([]);

  const tiles = [
    {
      label: 'Upload failed',
      count: stats.failed,
      bg: 'bg-pink',
      icon: AlertTriangle,
    },
    {
      label: 'Uploading',
      count: stats.uploading,
      bg: 'bg-yellow',
      icon: Clock,
    },
    {
      label: 'Draft',
      count: stats.draft,
      bg: 'bg-sand',
      icon: Pencil,
    },
    {
      label: 'Published',
      count: stats.published,
      bg: 'bg-mint',
      icon: CheckCircle2,
    },
  ];

  useGSAP(() => {
    tiles.forEach((tile, idx) => {
      if (numRefs.current[idx]) {
        countUp(numRefs.current[idx], tile.count, 0.5);
      }
    });
  }, []);

  return (
    <div
      aria-label="Material status summary"
      className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {tiles.map(({ label, count, bg, icon: Icon }, idx) => (
        <div key={label} className={`rounded-2xl p-4 text-ink ${bg}`}>
          <div
            ref={(el) => {
              numRefs.current[idx] = el;
            }}
            className="text-[28px] font-extrabold leading-none"
          >
            {count}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-sm font-bold">
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
