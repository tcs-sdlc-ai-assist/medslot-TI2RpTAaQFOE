'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { get, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { AuditLog, PaginatedResponse } from '@/types';

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

/* ------------------------------------------------------------------ */
/*  Column definitions                                                */
/* ------------------------------------------------------------------ */

const columns: Column<AuditLog & Record<string, unknown>>[] = [
  { key: 'actorId', label: 'Actor', sortable: true },
  { key: 'action', label: 'Action', sortable: true },
  { key: 'entity', label: 'Entity', sortable: true },
  { key: 'entityId', label: 'Entity ID' },
  {
    key: 'atUtc',
    label: 'Timestamp',
    sortable: true,
    render: (row) => formatTimestamp(row.atUtc as string),
  },
  {
    key: 'details',
    label: 'Details',
    render: (row) => {
      const details = row.details as string | undefined;
      if (!details) return '—';
      return (
        <span className="max-w-xs truncate block" title={details}>
          {details}
        </span>
      );
    },
  },
];

/* ------------------------------------------------------------------ */
/*  Page component                                                    */
/* ------------------------------------------------------------------ */

export default function AuditLogPage(): JSX.Element {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [logs, setLogs] = useState<(AuditLog & Record<string, unknown>)[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ---- Date range filter ---- */
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  /* ---- Sort ---- */
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  /* ---- Redirect unauthenticated ---- */
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ---- Fetch logs ---- */
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      if (dateFrom) params.set('from', dateFrom);
      if (dateTo) params.set('to', dateTo);
      if (sortKey) {
        params.set('sortBy', sortKey);
        params.set('sortDir', sortDir);
      }

      const data = await get<PaginatedResponse<AuditLog>>(`/audit-logs?${params.toString()}`);
      setLogs(data.items as (AuditLog & Record<string, unknown>)[]);
      setTotal(data.total);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load audit logs.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, dateFrom, dateTo, sortKey, sortDir]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'Admin') {
      fetchLogs();
    }
  }, [isAuthenticated, user?.role, fetchLogs]);

  /* ---- Sort handler ---- */
  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    setSortKey(key);
    setSortDir(direction);
    setPage(1);
  };

  /* ---- Page change ---- */
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  /* ---- Filter apply ---- */
  const handleApplyFilter = () => {
    setPage(1);
    fetchLogs();
  };

  const handleClearFilter = () => {
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  /* ---- Auth loading ---- */
  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  /* ---- Unauthorized ---- */
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (user?.role !== 'Admin') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Alert variant="error" title="Unauthorized">
          You do not have permission to view audit logs. This page is restricted to administrators.
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Review system activity and changes made by users.
        </p>
      </div>

      {/* ---- Date range filter ---- */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-from" className="text-sm font-medium text-neutral-700">
              From
            </label>
            <input
              id="filter-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors duration-150 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-to" className="text-sm font-medium text-neutral-700">
              To
            </label>
            <input
              id="filter-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors duration-150 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button variant="primary" size="sm" onClick={handleApplyFilter}>
              Apply Filter
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilter}
              disabled={!dateFrom && !dateTo}
            >
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* ---- Error state ---- */}
      {error && (
        <Alert variant="error" title="Error loading audit logs">
          {error}
        </Alert>
      )}

      {/* ---- Data table ---- */}
      <Card className="overflow-hidden">
        <DataTable<AuditLog & Record<string, unknown>>
          columns={columns}
          data={logs}
          loading={loading}
          emptyMessage="No audit logs found."
          onSort={handleSort}
          error={error ?? undefined}
          onRetry={fetchLogs}
          pagination={{
            page,
            pageSize,
            total,
            onPageChange: handlePageChange,
            onPageSizeChange: handlePageSizeChange,
          }}
        />
      </Card>
    </div>
  );
}
