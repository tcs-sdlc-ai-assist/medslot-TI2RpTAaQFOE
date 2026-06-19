'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: T) => ReactNode;
}

export interface PaginationConfig {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  pagination?: PaginationConfig;
  error?: string;
  onRetry?: () => void;
  searchTerm?: string;
}

type SortDirection = 'asc' | 'desc' | null;

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  loading = false,
  emptyMessage = 'No data available.',
  onSort,
  pagination,
  error,
  onRetry,
  searchTerm,
}: DataTableProps<T>): JSX.Element {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>(null);

  const handleSort = (key: string) => {
    let nextDir: 'asc' | 'desc' = 'asc';
    if (sortKey === key && sortDir === 'asc') {
      nextDir = 'desc';
    }
    setSortKey(key);
    setSortDir(nextDir);
    onSort?.(key, nextDir);
  };

  const getAriaSortValue = (key: string): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== key || sortDir === null) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  };

  const startIndex = pagination ? (pagination.page - 1) * pagination.pageSize + 1 : 1;
  const endIndex = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : data.length;
  const totalPages = pagination ? Math.ceil(pagination.total / pagination.pageSize) : 1;

  if (error) {
    return (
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
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        }
        title="Something went wrong"
        description={error}
        action={onRetry ? <Button variant="outline" onClick={onRetry}>Retry</Button> : undefined}
      />
    );
  }

  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded-lg border border-neutral-200">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={col.sortable ? getAriaSortValue(col.key) : undefined}
                  className={clsx(
                    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-600',
                    col.sortable && 'cursor-pointer select-none hover:text-neutral-900'
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {col.sortable && (
                      <span className="inline-flex flex-col" aria-hidden="true">
                        <svg
                          className={clsx(
                            'h-3 w-3 -mb-0.5',
                            sortKey === col.key && sortDir === 'asc'
                              ? 'text-primary-600'
                              : 'text-neutral-300'
                          )}
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 5l7 7H5z" />
                        </svg>
                        <svg
                          className={clsx(
                            'h-3 w-3 -mt-0.5',
                            sortKey === col.key && sortDir === 'desc'
                              ? 'text-primary-600'
                              : 'text-neutral-300'
                          )}
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 19l-7-7h14z" />
                        </svg>
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 bg-white">
            {loading
              ? Array.from({ length: pagination?.pageSize ?? 5 }).map((_, rowIdx) => (
                  <tr key={`skeleton-${rowIdx}`}>
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200" />
                      </td>
                    ))}
                  </tr>
                ))
              : data.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className="transition-colors duration-100 hover:bg-neutral-50"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className="whitespace-nowrap px-4 py-3 text-sm text-neutral-700"
                      >
                        {col.render
                          ? col.render(row)
                          : (row[col.key] as ReactNode) ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && data.length === 0 && !error && (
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
                d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
              />
            </svg>
          }
          title={searchTerm ? 'No results found' : 'No data yet'}
          description={
            searchTerm
              ? `No results match "${searchTerm}". Try adjusting your search.`
              : emptyMessage
          }
        />
      )}

      {pagination && !loading && data.length > 0 && (
        <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <span>
              Showing {startIndex}-{endIndex} of {pagination.total}
            </span>
            {pagination.onPageSizeChange && (
              <select
                value={pagination.pageSize}
                onChange={(e) => pagination.onPageSizeChange?.(Number(e.target.value))}
                className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                aria-label="Page size"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <span className="px-3 text-sm text-neutral-600">
              Page {pagination.page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
