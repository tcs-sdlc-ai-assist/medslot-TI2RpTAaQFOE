'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { get } from '@/lib/api';
import { SearchBar } from '@/components/ui/SearchBar';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Alert } from '@/components/ui/Alert';
import type { Clinician, PaginatedResponse } from '@/types';

const SPECIALTIES = [
  'General Practice',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Orthopedics',
  'Neurology',
  'Psychiatry',
] as const;

const LANGUAGES = ['English', 'Spanish', 'French', 'Mandarin'] as const;

function StarRating({ rating }: { rating: number }): JSX.Element {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half = !filled && rating >= star - 0.5;
        return (
          <svg
            key={star}
            className={`h-4 w-4 ${filled ? 'text-yellow-400' : half ? 'text-yellow-300' : 'text-neutral-300'}`}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005z"
              clipRule="evenodd"
            />
          </svg>
        );
      })}
    </div>
  );
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function ClinicianCardSkeleton(): JSX.Element {
  return (
    <Card className="animate-pulse p-6">
      <div className="flex items-start gap-4">
        <div className="h-14 w-14 rounded-full bg-neutral-200" />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-3/4 rounded bg-neutral-200" />
          <div className="h-3 w-1/2 rounded bg-neutral-200" />
          <div className="h-3 w-2/3 rounded bg-neutral-200" />
          <div className="h-3 w-1/3 rounded bg-neutral-200" />
        </div>
      </div>
    </Card>
  );
}

export default function CliniciansPage(): JSX.Element {
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [language, setLanguage] = useState('');
  const [feeMin, setFeeMin] = useState('');
  const [feeMax, setFeeMax] = useState('');
  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClinicians = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (search) params.set('name', search);
      if (specialty) params.set('specialty', specialty);
      if (language) params.set('language', language);
      if (feeMin) params.set('feeMin', feeMin);
      if (feeMax) params.set('feeMax', feeMax);

      const query = params.toString();
      const path = `/clinicians${query ? `?${query}` : ''}`;
      const data = await get<PaginatedResponse<Clinician> | Clinician[]>(path);

      if (Array.isArray(data)) {
        setClinicians(data);
      } else {
        setClinicians(data.items);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load clinicians';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [search, specialty, language, feeMin, feeMax]);

  useEffect(() => {
    void fetchClinicians();
  }, [fetchClinicians]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Find a Clinician
        </h1>
        <p className="mt-2 text-neutral-500">
          Search our directory of trusted healthcare professionals.
        </p>
      </div>

      {/* Search */}
      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search by clinician name..."
        className="mb-6"
      />

      {/* Filters */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="specialty-filter" className="mb-1 block text-sm font-medium text-neutral-700">
            Specialty
          </label>
          <select
            id="specialty-filter"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="w-full"
          >
            <option value="">All Specialties</option>
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="language-filter" className="mb-1 block text-sm font-medium text-neutral-700">
            Language
          </label>
          <select
            id="language-filter"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full"
          >
            <option value="">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="fee-min" className="mb-1 block text-sm font-medium text-neutral-700">
            Min Fee ($)
          </label>
          <input
            id="fee-min"
            type="number"
            min="0"
            placeholder="0"
            value={feeMin}
            onChange={(e) => setFeeMin(e.target.value)}
            className="w-full"
          />
        </div>

        <div>
          <label htmlFor="fee-max" className="mb-1 block text-sm font-medium text-neutral-700">
            Max Fee ($)
          </label>
          <input
            id="fee-max"
            type="number"
            min="0"
            placeholder="Any"
            value={feeMax}
            onChange={(e) => setFeeMax(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <Alert variant="error" title="Error loading clinicians">
          {error}
        </Alert>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ClinicianCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && clinicians.length === 0 && (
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
                d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z"
              />
            </svg>
          }
          title="No clinicians found"
          description="Try adjusting your search or filter criteria."
        />
      )}

      {/* Results grid */}
      {!loading && !error && clinicians.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clinicians.map((clinician) => {
            const name = clinician.user?.name ?? 'Unknown Clinician';
            const initials = getInitials(name);

            return (
              <Card key={clinician.id} hover className="flex flex-col p-6">
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700"
                    aria-hidden="true"
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold text-neutral-900">
                      {name}
                    </h3>
                    <p className="mt-0.5 text-sm text-primary-600">{clinician.specialty}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-neutral-600">
                  <div className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 flex-shrink-0 text-neutral-400"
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
                        d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802"
                      />
                    </svg>
                    <span className="truncate">{clinician.languages}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 flex-shrink-0 text-neutral-400"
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
                        d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>${clinician.consultationFee.toFixed(2)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <StarRating rating={clinician.averageRating} />
                  <span className="text-xs text-neutral-500">
                    ({clinician.reviewCount} review{clinician.reviewCount !== 1 ? 's' : ''})
                  </span>
                </div>

                <div className="mt-auto pt-5">
                  <Link
                    href={`/clinicians/${clinician.id}`}
                    className="inline-flex w-full items-center justify-center rounded-lg border border-primary-600 bg-white px-4 py-2 text-sm font-medium text-primary-600 transition-all duration-150 hover:bg-primary-50 hover:shadow-card focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:ring-offset-2"
                  >
                    View Profile
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
