import { isValidElement } from 'react';

export default function Button({
  variant = 'primary',
  icon,
  children,
  type = 'button',
  className = '',
  ...props
}) {
  const variantClasses =
    variant === 'secondary'
      ? 'border border-line-strong bg-card text-ink hover:bg-page'
      : 'bg-ink text-white hover:bg-ink/90';

  const Icon = icon;
  const renderedIcon = isValidElement(icon) ? (
    icon
  ) : Icon ? (
    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
  ) : null;

  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-base font-bold transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${variantClasses} ${className}`}
      {...props}
    >
      {renderedIcon}
      <span>{children}</span>
    </button>
  );
}
