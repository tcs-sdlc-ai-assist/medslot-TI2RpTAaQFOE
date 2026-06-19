import clsx from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className, hover = false }: CardProps): JSX.Element {
  return (
    <div
      className={clsx(
        'rounded-xl bg-white shadow-card transition-shadow duration-200',
        hover && 'hover:shadow-card-hover',
        className
      )}
    >
      {children}
    </div>
  );
}
