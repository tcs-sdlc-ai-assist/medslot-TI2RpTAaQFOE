'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { get } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Alert } from '@/components/ui/Alert';
import type { Clinician, Slot, Review } from '@/types';

function StarRating({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' }): JSX.Element {
  const sizeClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half = !filled && rating >= star - 0.5;
        return (
          <svg
            key={star}
            className={`${sizeClass} ${filled ? 'text-yellow-400' : half ? 'text-yellow-300' : 'text-neutral-300'}`}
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

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/* ---------- Slots Tab ---------- */
function SlotsTab({ clinicianId }: { clinicianId: string }): JSX.Element {
  const router = useRouter();
  const [date, setDate] = useState(getTodayString());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSlots = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    setError(null);

    try {
      const data = await get<Slot[]>(`/clinicians/${clinicianId}/slots?date=${date}`);
      setSlots(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load slots';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [clinicianId, date]);

  useEffect(() => {
    void fetchSlots();
  }, [fetchSlots]);

  const handleSlotClick = (slot: Slot) => {
    const params = new URLSearchParams({
      clinicianId,
      startUtc: slot.startUtc,
    });
    router.push(`/book?${params.toString()}`);
  };

  return (
    <div>
      <div className="mb-6">
        <label htmlFor="slot-date" className="mb-1 block text-sm font-medium text-neutral-700">
          Select Date
        </label>
        <input
          id="slot-date"
          type="date"
          value={date}
          min={getTodayString()}
          onChange={(e) => setDate(e.target.value)}
          className="w-full max-w-xs"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {error && (
        <Alert variant="error" title="Error loading slots">
          {error}
        </Alert>
      )}

      {!loading && !error && slots.length === 0 && (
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
          title="No slots available"
          description="Try selecting a different date."
        />
      )}

      {!loading && !error && slots.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {slots.map((slot) => {
            const timeLabel = formatTime(slot.startUtc);
            return (
              <button
                key={slot.startUtc}
                type="button"
                disabled={!slot.available}
                onClick={() => handleSlotClick(slot)}
                className={`rounded-lg px-4 py-3 text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  slot.available
                    ? 'bg-green-50 text-green-700 border border-green-300 hover:bg-green-100 hover:shadow-card focus:ring-green-500'
                    : 'cursor-not-allowed bg-neutral-100 text-neutral-400 border border-neutral-200'
                }`}
                aria-label={`${timeLabel} — ${slot.available ? 'available' : 'unavailable'}`}
              >
                {timeLabel}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- Reviews Tab ---------- */
function ReviewsTab({ clinicianId }: { clinicianId: string }): JSX.Element {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchReviews() {
      setLoading(true);
      setError(null);

      try {
        const data = await get<Review[]>(`/clinicians/${clinicianId}/reviews`);
        if (!cancelled) {
          setReviews(data);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Failed to load reviews';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchReviews();
    return () => {
      cancelled = true;
    };
  }, [clinicianId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error loading reviews">
        {error}
      </Alert>
    );
  }

  if (reviews.length === 0) {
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
              d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
            />
          </svg>
        }
        title="No reviews yet"
        description="This clinician hasn't received any reviews."
      />
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <Card key={review.id} className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <StarRating rating={review.rating} size="sm" />
              <p className="mt-2 text-sm text-neutral-700">{review.comment}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-neutral-500">
            <span>Patient #{review.patientId.slice(0, 8)}</span>
            <span aria-hidden="true">&middot;</span>
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ---------- Profile Skeleton ---------- */
function ProfileSkeleton(): JSX.Element {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card className="animate-pulse p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="h-24 w-24 rounded-full bg-neutral-200" />
          <div className="flex-1 space-y-3">
            <div className="h-6 w-1/2 rounded bg-neutral-200" />
            <div className="h-4 w-1/3 rounded bg-neutral-200" />
            <div className="h-4 w-full rounded bg-neutral-200" />
            <div className="h-4 w-2/3 rounded bg-neutral-200" />
          </div>
        </div>
      </Card>
      <div className="mt-8 space-y-4">
        <div className="h-10 w-1/4 rounded bg-neutral-200" />
        <div className="h-40 w-full rounded bg-neutral-200" />
      </div>
    </div>
  );
}

/* ---------- Main Page ---------- */
export default function ClinicianDetailPage(): JSX.Element {
  const params = useParams();
  const id = params.id as string;

  const [clinician, setClinician] = useState<Clinician | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchClinician() {
      setLoading(true);
      setError(null);

      try {
        const data = await get<Clinician>(`/clinicians/${id}`);
        if (!cancelled) {
          setClinician(data);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Failed to load clinician';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchClinician();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      </div>
    );
  }

  if (!clinician) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <EmptyState title="Clinician not found" description="The requested clinician does not exist." />
      </div>
    );
  }

  const name = clinician.user?.name ?? 'Unknown Clinician';
  const initials = getInitials(name);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Profile Header */}
      <Card className="p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div
            className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-2xl font-bold text-primary-700"
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-bold text-neutral-900">{name}</h1>
            <p className="mt-1 text-base font-medium text-primary-600">{clinician.specialty}</p>

            {clinician.bio && (
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">{clinician.bio}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm text-neutral-600 sm:justify-start">
              <div className="flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-neutral-400"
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
                <span className="font-medium">${clinician.consultationFee.toFixed(2)}</span>
                <span className="text-neutral-400">per visit</span>
              </div>

              <div className="flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-neutral-400"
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
                <span>{clinician.languages}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 sm:justify-start">
              <StarRating rating={clinician.averageRating} />
              <span className="text-sm text-neutral-500">
                {clinician.averageRating.toFixed(1)} ({clinician.reviewCount} review
                {clinician.reviewCount !== 1 ? 's' : ''})
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="mt-8">
        <Tabs
          tabs={[
            {
              key: 'slots',
              label: 'Available Slots',
              content: <SlotsTab clinicianId={id} />,
            },
            {
              key: 'reviews',
              label: 'Reviews',
              content: <ReviewsTab clinicianId={id} />,
            },
          ]}
          defaultTab="slots"
        />
      </div>
    </div>
  );
}
