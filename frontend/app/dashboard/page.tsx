'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/lib/auth-context';
import { get } from '@/lib/api';
import { StatCard } from '@/components/dashboard/StatCard';
import { AppointmentCard } from '@/components/appointments/AppointmentCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Appointment, PaginatedResponse } from '@/types';

function formatRelativeDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function PatientDashboardPage(): JSX.Element {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<PaginatedResponse<Appointment>>(
        '/appointments/me?page=1&pageSize=50'
      );
      setAppointments(data.items);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load appointments';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    fetchAppointments();
  }, [authLoading, isAuthenticated, router, fetchAppointments]);

  const now = useMemo(() => new Date(), []);

  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter(
          (a) =>
            (a.status === 'Scheduled' || a.status === 'Confirmed') &&
            new Date(a.startUtc) > now
        )
        .sort(
          (a, b) =>
            new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime()
        ),
    [appointments, now]
  );

  const completedCount = useMemo(
    () => appointments.filter((a) => a.status === 'Completed').length,
    [appointments]
  );

  const cancelledCount = useMemo(
    () => appointments.filter((a) => a.status === 'Cancelled').length,
    [appointments]
  );

  const recentActivity = useMemo(
    () =>
      [...appointments]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5),
    [appointments]
  );

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
          Welcome back, {user?.name ?? 'User'}
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Here&apos;s an overview of your appointments
        </p>
      </div>

      {/* Error state */}
      {error && (
        <Alert variant="error" title="Error loading appointments">
          <div className="flex items-center gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={fetchAppointments}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {/* Loading skeleton */}
      {loading && !error && (
        <div className="space-y-6">
          {/* Stat cards skeleton */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={`stat-skel-${i}`}
                className="h-24 animate-pulse rounded-xl bg-neutral-200"
              />
            ))}
          </div>
          {/* Appointment cards skeleton */}
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={`appt-skel-${i}`}
                className="h-28 animate-pulse rounded-xl bg-neutral-200"
              />
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Upcoming Appointments"
              value={upcomingAppointments.length}
              color="blue"
              icon={
                <svg
                  className="h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
                  />
                </svg>
              }
            />
            <StatCard
              title="Completed"
              value={completedCount}
              color="green"
              icon={
                <svg
                  className="h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              }
            />
            <StatCard
              title="Cancelled"
              value={cancelledCount}
              color="red"
              icon={
                <svg
                  className="h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              }
            />
          </div>

          {/* Upcoming Appointments */}
          <section>
            <h2 className="mb-4 text-lg font-semibold text-neutral-900">
              Upcoming Appointments
            </h2>
            {upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={
                  <svg
                    className="h-12 w-12"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
                    />
                  </svg>
                }
                title="No upcoming appointments"
                description="You don't have any upcoming appointments. Browse clinicians to book one."
              />
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((appt) => (
                  <AppointmentCard key={appt.id} appointment={appt} />
                ))}
              </div>
            )}
          </section>

          {/* Recent Activity */}
          <section>
            <h2 className="mb-4 text-lg font-semibold text-neutral-900">
              Recent Activity
            </h2>
            {recentActivity.length === 0 ? (
              <p className="text-sm text-neutral-500">No recent activity.</p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-card">
                <ul className="divide-y divide-neutral-100">
                  {recentActivity.map((appt) => (
                    <li
                      key={appt.id}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors duration-100 hover:bg-neutral-50"
                    >
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-neutral-100">
                        <svg
                          className="h-4 w-4 text-neutral-500"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-neutral-900">
                          {appt.clinician?.user?.name ?? 'Clinician'}{' '}
                          <span className="font-normal text-neutral-500">
                            — {appt.service?.name ?? 'Consultation'}
                          </span>
                        </p>
                        <p className="text-xs text-neutral-400">
                          {formatRelativeDate(appt.startUtc)}
                        </p>
                      </div>
                      <StatusBadge status={appt.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
