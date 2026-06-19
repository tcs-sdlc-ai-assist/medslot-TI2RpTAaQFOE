'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';

import { Card } from '@/components/ui/Card';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  color: 'blue' | 'green' | 'red' | 'yellow';
}

const borderColors: Record<StatCardProps['color'], string> = {
  blue: 'border-l-4 border-l-primary-500',
  green: 'border-l-4 border-l-green-500',
  red: 'border-l-4 border-l-red-500',
  yellow: 'border-l-4 border-l-yellow-500',
};

const iconBgColors: Record<StatCardProps['color'], string> = {
  blue: 'bg-primary-100 text-primary-600',
  green: 'bg-green-100 text-green-600',
  red: 'bg-red-100 text-red-600',
  yellow: 'bg-yellow-100 text-yellow-600',
};

export function StatCard({ title, value, icon, color }: StatCardProps): JSX.Element {
  return (
    <Card hover className={clsx('p-5 sm:p-6', borderColors[color])}>
      <div className="flex items-center gap-4">
        <div
          className={clsx(
            'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl transition-colors duration-200',
            iconBgColors[color]
          )}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-bold text-neutral-900 sm:text-3xl">{value}</p>
          <p className="mt-0.5 text-sm font-medium text-neutral-500">{title}</p>
        </div>
      </div>
    </Card>
  );
}
