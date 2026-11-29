export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[34px] font-extrabold leading-[1.1] text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm font-semibold text-ink-soft">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
