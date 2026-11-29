export default function WeekBadge({
  number,
  current = false,
  children,
  className = '',
}) {
  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-extrabold text-ink ${
        current ? 'bg-yellow' : 'bg-sand'
      } ${className}`}
    >
      {number ?? children}
    </div>
  );
}
