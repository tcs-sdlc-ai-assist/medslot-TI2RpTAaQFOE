'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import clsx from 'clsx';

import { get, post, patch, del, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/ui/Toast';
import type { Appointment, Slot, VisitNote, Review } from '@/types';

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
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
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function toDateInputValue(iso: string): string {
  try {
    return new Date(iso).toISOString().split('T')[0];
  } catch {
    return '';
  }
}

const canModify = (status: Appointment['status']): boolean =>
  status === 'Scheduled' || status === 'Confirmed';

function StarRating({
  rating,
  onChange,
  disabled,
}: {
  rating: number;
  onChange?: (r: number) => void;
  disabled?: boolean;
}): JSX.Element {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled || !onChange}
          onClick={() => onChange?.(star)}
          className={clsx(
            'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 rounded',
            onChange && !disabled
              ? 'cursor-pointer hover:scale-110'
              : 'cursor-default'
          )}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
        >
          <svg
            className={clsx(
              'h-6 w-6',
              star <= rating ? 'text-yellow-400' : 'text-neutral-300'
            )}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function AppointmentDetailPage(): JSX.Element {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { addToast } = useToast();

  const appointmentId = params.id as string;

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Reschedule state
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  // Cancel state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Visit note state
  const [existingNote, setExistingNote] = useState<VisitNote | null>(null);
  const [noteBody, setNoteBody] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteError, setNoteError] = useState('');

  // Review state
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const fetchAppointment = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');

    try {
      const data = await get<Appointment>(`/appointments/${appointmentId}`);
      setAppointment(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        try {
          const all = await get<Appointment[]>('/appointments/me');
          const found = all.find((a) => a.id === appointmentId);
          if (found) {
            setAppointment(found);
          } else {
            setError('Appointment not found');
          }
        } catch (innerErr) {
          const message =
            innerErr instanceof ApiError
              ? innerErr.message
              : 'Failed to load appointment';
          setError(message);
        }
      } else {
        const message =
          err instanceof ApiError ? err.message : 'Failed to load appointment';
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAppointment();
    }
  }, [isAuthenticated, fetchAppointment]);

  // Fetch notes and reviews for completed appointments
  useEffect(() => {
    if (!appointment || appointment.status !== 'Completed') return;

    let cancelled = false;

    async function fetchExtras(): Promise<void> {
      try {
        const notes = await get<VisitNote[]>(
          `/appointments/${appointmentId}/notes`
        );
        if (!cancelled && notes.length > 0) {
          setExistingNote(notes[0]);
        }
      } catch {
        // Notes may not exist yet
      }

      try {
        const reviews = await get<Review[]>(
          `/appointments/${appointmentId}/review`
        );
        if (!cancelled && reviews.length > 0) {
          setExistingReview(reviews[0]);
        }
      } catch {
        // Review may not exist yet; also try singular endpoint
        try {
          const review = await get<Review>(
            `/appointments/${appointmentId}/review`
          );
          if (!cancelled && review) {
            setExistingReview(review);
          }
        } catch {
          // No review exists
        }
      }
    }

    fetchExtras();

    return () => {
      cancelled = true;
    };
  }, [appointment, appointmentId]);

  // Fetch slots when reschedule date changes
  useEffect(() => {
    if (!rescheduleDate || !appointment) return;

    let cancelled = false;

    async function fetchSlots(): Promise<void> {
      setSlotsLoading(true);
      setSlots([]);
      setSelectedSlot('');

      try {
        const data = await get<Slot[]>(
          `/clinicians/${appointment!.clinicianId}/slots?date=${rescheduleDate}`
        );
        if (!cancelled) {
          setSlots(data.filter((s) => s.available));
        }
      } catch {
        if (!cancelled) {
          setSlots([]);
        }
      } finally {
        if (!cancelled) {
          setSlotsLoading(false);
        }
      }
    }

    fetchSlots();

    return () => {
      cancelled = true;
    };
  }, [rescheduleDate, appointment]);

  const handleReschedule = useCallback(async (): Promise<void> => {
    if (!selectedSlot) {
      setRescheduleError('Please select a time slot');
      return;
    }

    setRescheduleLoading(true);
    setRescheduleError('');

    try {
      const updated = await patch<Appointment>(
        `/appointments/${appointmentId}`,
        { startUtc: selectedSlot }
      );
      setAppointment(updated);
      setRescheduleDate('');
      setSlots([]);
      setSelectedSlot('');
      addToast('Appointment rescheduled successfully', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to reschedule';
      setRescheduleError(message);
    } finally {
      setRescheduleLoading(false);
    }
  }, [appointmentId, selectedSlot, addToast]);

  const handleCancel = useCallback(async (): Promise<void> => {
    setCancelLoading(true);
    setCancelError('');

    try {
      await del<void>(`/appointments/${appointmentId}`);
      setAppointment((prev) =>
        prev ? { ...prev, status: 'Cancelled' } : prev
      );
      setCancelModalOpen(false);
      addToast('Appointment cancelled', 'info');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to cancel appointment';
      setCancelError(message);
    } finally {
      setCancelLoading(false);
    }
  }, [appointmentId, addToast]);

  const handleSubmitNote = useCallback(async (): Promise<void> => {
    if (!noteBody.trim()) {
      setNoteError('Note body is required');
      return;
    }

    setNoteLoading(true);
    setNoteError('');

    try {
      const note = await post<VisitNote>(
        `/appointments/${appointmentId}/notes`,
        { body: noteBody }
      );
      setExistingNote(note);
      setNoteBody('');
      addToast('Visit note saved', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to save note';
      setNoteError(message);
    } finally {
      setNoteLoading(false);
    }
  }, [appointmentId, noteBody, addToast]);

  const handleSubmitReview = useCallback(async (): Promise<void> => {
    const errors: Record<string, string> = {};
    if (reviewRating < 1 || reviewRating > 5) {
      errors.rating = 'Please select a rating (1-5)';
    }
    if (!reviewComment.trim()) {
      errors.comment = 'Please add a comment';
    }

    if (Object.values(errors).some(Boolean)) {
      setReviewErrors(errors);
      return;
    }

    setReviewLoading(true);
    setReviewError('');
    setReviewErrors({});

    try {
      const review = await post<Review>(
        `/appointments/${appointmentId}/review`,
        { rating: reviewRating, comment: reviewComment }
      );
      setExistingReview(review);
      addToast('Review submitted', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to submit review';
      setReviewError(message);
    } finally {
      setReviewLoading(false);
    }
  }, [appointmentId, reviewRating, reviewComment, addToast]);

  if (authLoading || (!isAuthenticated && !error)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Alert variant="error" title="Error">
          {error}
        </Alert>
        <div className="mt-4">
          <Link href="/appointments">
            <Button variant="outline">Back to Appointments</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Alert variant="error" title="Not Found">
          Appointment not found.
        </Alert>
        <div className="mt-4">
          <Link href="/appointments">
            <Button variant="outline">Back to Appointments</Button>
          </Link>
        </div>
      </div>
    );
  }

  const fee =
    appointment.service?.price ??
    appointment.clinician?.consultationFee ??
    0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/appointments"
            className="mb-2 inline-flex items-center gap-1 text-sm text-primary-600 transition-colors duration-150 hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 rounded"
          >
            <svg
              className="h-4 w-4"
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Appointments
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900">
            Appointment Details
          </h1>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      {/* Appointment Info */}
      <Card className="mb-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Clinician
            </p>
            <p className="mt-1 text-base font-semibold text-neutral-900">
              {appointment.clinician?.user?.name ?? 'Clinician'}
            </p>
            {appointment.clinician?.specialty && (
              <p className="text-sm text-neutral-500">
                {appointment.clinician.specialty}
              </p>
            )}
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Service
            </p>
            <p className="mt-1 text-base font-semibold text-neutral-900">
              {appointment.service?.name ?? 'Consultation'}
            </p>
            {appointment.service && (
              <p className="text-sm text-neutral-500">
                {appointment.service.durationMin} min &middot;{' '}
                {appointment.service.mode}
              </p>
            )}
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Date &amp; Time
            </p>
            <p className="mt-1 text-base font-semibold text-neutral-900">
              {formatDateTime(appointment.startUtc)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Fee
            </p>
            <p className="mt-1 text-base font-semibold text-primary-700">
              ${fee.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Status
            </p>
            <div className="mt-1">
              <StatusBadge status={appointment.status} />
            </div>
          </div>

          {appointment.paymentId && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                Payment
              </p>
              <p className="mt-1 text-sm text-neutral-700">
                ID: {appointment.paymentId}
              </p>
            </div>
          )}

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
              Booked On
            </p>
            <p className="mt-1 text-sm text-neutral-700">
              {formatDate(appointment.createdAt)}
            </p>
          </div>
        </div>
      </Card>

      {/* Reschedule Section */}
      {canModify(appointment.status) && (
        <Card className="mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Reschedule Appointment
          </h2>

          {rescheduleError && (
            <div className="mb-4">
              <Alert variant="error">{rescheduleError}</Alert>
            </div>
          )}

          <div className="space-y-4">
            <FormField
              label="Select New Date"
              name="rescheduleDate"
              type="date"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              disabled={rescheduleLoading}
            />

            {slotsLoading && (
              <div className="flex items-center gap-2 text-sm text-neutral-500">
                <LoadingSpinner size="sm" />
                Loading available slots...
              </div>
            )}

            {!slotsLoading && rescheduleDate && slots.length === 0 && (
              <p className="text-sm text-neutral-500">
                No available slots for this date. Please try another date.
              </p>
            )}

            {slots.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium text-neutral-700">
                  Available Time Slots
                </p>
                <div className="flex flex-wrap gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.startUtc}
                      type="button"
                      onClick={() => setSelectedSlot(slot.startUtc)}
                      disabled={rescheduleLoading}
                      className={clsx(
                        'rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-150',
                        'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                        selectedSlot === slot.startUtc
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:border-primary-400 hover:bg-primary-50'
                      )}
                    >
                      {formatTime(slot.startUtc)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedSlot && (
              <div className="flex justify-end">
                <Button
                  onClick={handleReschedule}
                  loading={rescheduleLoading}
                  disabled={rescheduleLoading}
                >
                  Confirm Reschedule
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Cancel Section */}
      {canModify(appointment.status) && (
        <Card className="mb-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">
                Cancel Appointment
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                This action cannot be undone.
              </p>
            </div>
            <Button
              variant="danger"
              onClick={() => setCancelModalOpen(true)}
            >
              Cancel Appointment
            </Button>
          </div>
        </Card>
      )}

      {/* Visit Note Section */}
      {appointment.status === 'Completed' && (
        <Card className="mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Visit Note
          </h2>

          {existingNote ? (
            <div className="rounded-lg border border-neutral-200 p-4">
              <p className="whitespace-pre-wrap text-sm text-neutral-700">
                {existingNote.body}
              </p>
              <p className="mt-3 text-xs text-neutral-400">
                Added on {formatDate(existingNote.createdAt)}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {noteError && (
                <Alert variant="error">{noteError}</Alert>
              )}

              <FormField
                label="Add Visit Note"
                name="noteBody"
                type="textarea"
                value={noteBody}
                onChange={(e) => {
                  setNoteBody(e.target.value);
                  setNoteError('');
                }}
                placeholder="Enter your visit notes here..."
                disabled={noteLoading}
                required
              />

              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitNote}
                  loading={noteLoading}
                  disabled={noteLoading || !noteBody.trim()}
                >
                  Save Note
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Review Section */}
      {appointment.status === 'Completed' && (
        <Card className="mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Review
          </h2>

          {existingReview ? (
            <div className="rounded-lg border border-neutral-200 p-4">
              <StarRating rating={existingReview.rating} />
              <p className="mt-3 whitespace-pre-wrap text-sm text-neutral-700">
                {existingReview.comment}
              </p>
              <p className="mt-3 text-xs text-neutral-400">
                Submitted on {formatDate(existingReview.createdAt)}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviewError && (
                <Alert variant="error">{reviewError}</Alert>
              )}

              <div>
                <p className="mb-2 text-sm font-medium text-neutral-700">
                  Rating <span className="text-error" aria-hidden="true">*</span>
                </p>
                <StarRating
                  rating={reviewRating}
                  onChange={(r) => {
                    setReviewRating(r);
                    setReviewErrors((prev) => ({ ...prev, rating: '' }));
                  }}
                  disabled={reviewLoading}
                />
                {reviewErrors.rating && (
                  <p role="alert" className="mt-1 text-xs text-error">
                    {reviewErrors.rating}
                  </p>
                )}
              </div>

              <FormField
                label="Comment"
                name="reviewComment"
                type="textarea"
                value={reviewComment}
                onChange={(e) => {
                  setReviewComment(e.target.value);
                  setReviewErrors((prev) => ({ ...prev, comment: '' }));
                }}
                placeholder="Share your experience..."
                error={reviewErrors.comment}
                disabled={reviewLoading}
                required
              />

              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitReview}
                  loading={reviewLoading}
                  disabled={reviewLoading}
                >
                  Submit Review
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={cancelModalOpen}
        onClose={() => {
          setCancelModalOpen(false);
          setCancelError('');
        }}
        title="Cancel Appointment"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Are you sure you want to cancel this appointment with{' '}
            <span className="font-semibold">
              {appointment.clinician?.user?.name ?? 'the clinician'}
            </span>{' '}
            on{' '}
            <span className="font-semibold">
              {formatDateTime(appointment.startUtc)}
            </span>
            ?
          </p>
          <p className="text-sm text-neutral-500">
            This action cannot be undone.
          </p>

          {cancelError && (
            <Alert variant="error">{cancelError}</Alert>
          )}

          <div className="flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setCancelModalOpen(false);
                setCancelError('');
              }}
              disabled={cancelLoading}
            >
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              onClick={handleCancel}
              loading={cancelLoading}
              disabled={cancelLoading}
            >
              Yes, Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
