'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import clsx from 'clsx';

import { useAuth } from '@/lib/auth-context';
import { get } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import type { Column, PaginationConfig } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { Appointment, PaginatedResponse } from '@/types';

type StatusFilter = 'All' | 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled';

const STATUS_FILTERS: StatusFilter[] = [
  'All',
  'Scheduled',
  'Confirmed',
  'Completed',
  'Cancelled',
];

const filterStyles: Record<string, string> = {
  active: 'bg-primary-600 text-white shadow-card hover:bg-primary-700',
  inactive:
    'bg-white text-neutral-600 border border-neutral-300 hover:bg-neutral-50 hover:border-neutral-400',
};

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function ClinicDashboardPage(): JSX.Element {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const fetchAppointments = useCallback(
    async (p: number, ps: number) => {
      setLoading(true);
      setError(null);
      try {
        const data = await get<PaginatedResponse<Appointment>>(
          `/clinic/appointments?page=${p}&pageSize=${ps}`
        );
        setAppointments(data.items);
        setTotal(data.total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load clinic appointments';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    fetchAppointments(page, pageSize);
  }, [authLoading, isAuthenticated, router, fetchAppointments, page, pageSize]);

  const filteredAppointments = useMemo(() => {
    let filtered =
      statusFilter === 'All'
        ? appointments
        : appointments.filter((a) => a.status === statusFilter);

    if (sortKey === 'startUtc') {
      filtered = [...filtered].sort((a, b) => {
        const diff =
          new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime();
        return sortDir === 'asc' ? diff : -diff;
      });
    }

    return filtered;
  }, [appointments, statusFilter, sortKey, sortDir]);

  const handleSort = useCallback((key: string, direction: 'asc' | 'desc') => {
    setSortKey(key);
    setSortDir(direction);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const columns: Column<Appointment>[] = useMemo(
    () => [
      {
        key: 'patientId',
        label: 'Patient',
        render: (row: Appointment) =>
          row.clinician?.user?.name ?? row.patientId.slice(0, 8),
      },
      {
        key: 'clinicianId',
        label: 'Clinician',
        render: (row: Appointment) =>
          row.clinician?.user?.name ?? row.clinicianId.slice(0, 8),
      },
      {
        key: 'serviceId',
        label: 'Service',
        render: (row: Appointment) => row.service?.name ?? 'Consultation',
      },
      {
        key: 'startUtc',
        label: 'Date/Time',
        sortable: true,
        render: (row: Appointment) => formatDateTime(row.startUtc),
      },
      {
        key: 'status',
        label: 'Status',
        render: (row: Appointment) => <StatusBadge status={row.status} />,
      },
      {
        key: 'fee',
        label: 'Fee',
        render: (row: Appointment) => {
          const fee =
            row.service?.price ?? row.clinician?.consultationFee ?? 0;
          return fee > 0 ? `$${fee.toFixed(2)}` : '—';
        },
      },
    ],
    []
  );

  const paginationConfig: PaginationConfig = useMemo(
    () => ({
      page,
      pageSize,
      total: statusFilter === 'All' ? total : filteredAppointments.length,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange,
    }),
    [page, pageSize, total, statusFilter, filteredAppointments.length, handlePageChange, handlePageSizeChange]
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
            Clinic Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage and monitor all clinic appointments
          </p>
        </div>

        {/* Quick links */}
        <div className="flex items-center gap-2">
          <Link href="/dashboard/clinic/config">
            <Button variant="outline" size="sm">
              <svg
                className="h-4 w-4"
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
                  d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Clinic Config
            </Button>
          </Link>
          {user?.role === 'Admin' && (
            <Link href="/dashboard/clinic/audit">
              <Button variant="outline" size="sm">
                <svg
                  className="h-4 w-4"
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
                    d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 012.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"
                  />
                </svg>
                Audit Logs
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Status filter buttons */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => {
              setStatusFilter(filter);
              if (filter !== 'All') setPage(1);
            }}
            className={clsx(
              'rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
              statusFilter === filter
                ? filterStyles.active
                : filterStyles.inactive
            )}
            aria-pressed={statusFilter === filter}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Data Table */}
      <DataTable<Appointment & Record<string, unknown>>
        columns={columns as Column<Appointment & Record<string, unknown>>[]}
        data={filteredAppointments as Array<Appointment & Record<string, unknown>>}
        loading={loading}
        error={error ?? undefined}
        onRetry={() => fetchAppointments(page, pageSize)}
        onSort={handleSort}
        pagination={paginationConfig}
        emptyMessage="No appointments found for the selected filter."
      />
    </div>
  );
}
