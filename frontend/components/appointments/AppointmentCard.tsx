'use client';

import Link from 'next/link';
import clsx from 'clsx';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Appointment } from '@/types';

interface AppointmentCardProps {
  appointment: Appointment;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointment: Appointment) => void;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

const canModify = (status: Appointment['status']): boolean =>
  status === 'Scheduled' || status === 'Confirmed';

export function AppointmentCard({
  appointment,
  onReschedule,
  onCancel,
}: AppointmentCardProps): JSX.Element {
  const fee =
    appointment.service?.price ??
    appointment.clinician?.consultationFee ??
    0;

  return (
    <Card hover className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        {/* Left: Details */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-neutral-900">
              {appointment.clinician?.user?.name ?? 'Clinician'}
            </h3>
            <StatusBadge status={appointment.status} />
          </div>

          <p className="text-sm text-neutral-600">
            {appointment.service?.name ?? 'Consultation'}
            {appointment.service && (
              <span className="text-neutral-400">
                {' '}
                &middot; {appointment.service.durationMin} min
              </span>
            )}
          </p>

          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <svg
              className="h-4 w-4 flex-shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span>
              {formatDate(appointment.startUtc)} at{' '}
              {formatTime(appointment.startUtc)}
            </span>
          </div>

          {fee > 0 && (
            <p className="text-sm font-medium text-primary-700">
              ${fee.toFixed(2)}
            </p>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
          {canModify(appointment.status) && onReschedule && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReschedule(appointment)}
            >
              Reschedule
            </Button>
          )}
          {canModify(appointment.status) && onCancel && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onCancel(appointment)}
            >
              Cancel
            </Button>
          )}
          <Link href={`/appointments/${appointment.id}`}>
            <Button variant="ghost" size="sm">
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
