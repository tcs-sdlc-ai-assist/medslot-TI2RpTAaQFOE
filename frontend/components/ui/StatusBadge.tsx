import clsx from 'clsx';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const variantStyles: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-green-100 text-green-800',
  completed: 'bg-primary-100 text-primary-800',
  cancelled: 'bg-red-100 text-red-800',
  pending: 'bg-yellow-100 text-yellow-800',
  succeeded: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

const defaultStyle = 'bg-neutral-100 text-neutral-700';

export function StatusBadge({ status, className }: StatusBadgeProps): JSX.Element {
  const normalized = status.toLowerCase();
  const style = variantStyles[normalized] ?? defaultStyle;

  return (
    <span
      role="status"
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
        style,
        className
      )}
    >
      {status}
    </span>
  );
}
