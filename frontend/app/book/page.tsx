'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import clsx from 'clsx';

import { get, post, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/ui/Toast';
import type {
  Appointment,
  Clinician,
  PaymentIntentResponse,
  ServiceType,
} from '@/types';

const STEPS = ['Confirm Details', 'Payment', 'Confirmation'] as const;

interface BookingState {
  clinician: Clinician | null;
  service: ServiceType | null;
  loadingDetails: boolean;
  detailsError: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  paymentErrors: Record<string, string>;
  paymentLoading: boolean;
  paymentError: string;
  paymentIntent: PaymentIntentResponse | null;
  bookingLoading: boolean;
  bookingError: string;
  appointment: Appointment | null;
}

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

function validateCard(value: string): string {
  const digits = value.replace(/\s/g, '');
  if (!/^\d{13,19}$/.test(digits)) {
    return 'Enter a valid card number (13-19 digits)';
  }
  return '';
}

function validateExpiry(value: string): string {
  if (!/^\d{2}\/\d{2}$/.test(value)) {
    return 'Enter expiry as MM/YY';
  }
  const [mm, yy] = value.split('/').map(Number);
  if (mm < 1 || mm > 12) {
    return 'Invalid month';
  }
  const now = new Date();
  const expYear = 2000 + yy;
  const expMonth = mm;
  if (
    expYear < now.getFullYear() ||
    (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
  ) {
    return 'Card has expired';
  }
  return '';
}

function validateCvv(value: string): string {
  if (!/^\d{3,4}$/.test(value)) {
    return 'Enter a valid CVV (3-4 digits)';
  }
  return '';
}

function StepIndicator({ currentStep }: { currentStep: number }): JSX.Element {
  return (
    <nav aria-label="Booking progress" className="mb-8">
      <ol className="flex items-center justify-center gap-0">
        {STEPS.map((label, idx) => {
          const isActive = idx === currentStep;
          const isCompleted = idx < currentStep;
          return (
            <li key={label} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={clsx(
                    'flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors duration-200',
                    isCompleted &&
                      'border-primary-600 bg-primary-600 text-white',
                    isActive &&
                      'border-primary-600 bg-white text-primary-600',
                    !isActive &&
                      !isCompleted &&
                      'border-neutral-300 bg-white text-neutral-400'
                  )}
                  aria-current={isActive ? 'step' : undefined}
                >
                  {isCompleted ? (
                    <svg
                      className="h-5 w-5"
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
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </div>
                <span
                  className={clsx(
                    'mt-2 text-xs font-medium',
                    isActive || isCompleted
                      ? 'text-primary-700'
                      : 'text-neutral-400'
                  )}
                >
                  {label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={clsx(
                    'mx-2 h-0.5 w-12 sm:w-20 transition-colors duration-200',
                    idx < currentStep ? 'bg-primary-600' : 'bg-neutral-300'
                  )}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default function BookPage(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { addToast } = useToast();

  const clinicianId = searchParams.get('clinicianId') ?? '';
  const startUtc = searchParams.get('startUtc') ?? '';
  const serviceId = searchParams.get('serviceId') ?? '';

  const [step, setStep] = useState(0);
  const [state, setState] = useState<BookingState>({
    clinician: null,
    service: null,
    loadingDetails: true,
    detailsError: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    paymentErrors: {},
    paymentLoading: false,
    paymentError: '',
    paymentIntent: null,
    bookingLoading: false,
    bookingError: '',
    appointment: null,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!clinicianId || !startUtc) {
      setState((prev) => ({
        ...prev,
        loadingDetails: false,
        detailsError: 'Missing booking parameters. Please select a time slot first.',
      }));
      return;
    }

    let cancelled = false;

    async function fetchDetails(): Promise<void> {
      try {
        const [clinician, services] = await Promise.all([
          get<Clinician>(`/clinicians/${clinicianId}`),
          get<ServiceType[]>(`/clinicians/${clinicianId}/services`),
        ]);

        if (cancelled) return;

        let service: ServiceType | null = null;
        if (serviceId && services.length > 0) {
          service = services.find((s) => s.id === serviceId) ?? services[0];
        } else if (services.length > 0) {
          service = services[0];
        }

        setState((prev) => ({
          ...prev,
          clinician,
          service,
          loadingDetails: false,
          detailsError: '',
        }));
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof ApiError
            ? err.message
            : 'Failed to load booking details';
        setState((prev) => ({
          ...prev,
          loadingDetails: false,
          detailsError: message,
        }));
      }
    }

    fetchDetails();

    return () => {
      cancelled = true;
    };
  }, [clinicianId, startUtc, serviceId]);

  const handlePaymentFieldChange = useCallback(
    (field: 'cardNumber' | 'expiry' | 'cvv', value: string) => {
      setState((prev) => ({
        ...prev,
        [field]: value,
        paymentErrors: { ...prev.paymentErrors, [field]: '' },
        paymentError: '',
      }));
    },
    []
  );

  const validatePaymentForm = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    errors.cardNumber = validateCard(state.cardNumber);
    errors.expiry = validateExpiry(state.expiry);
    errors.cvv = validateCvv(state.cvv);

    const hasErrors = Object.values(errors).some(Boolean);
    setState((prev) => ({ ...prev, paymentErrors: errors }));
    return !hasErrors;
  }, [state.cardNumber, state.expiry, state.cvv]);

  const handleProcessPayment = useCallback(async (): Promise<void> => {
    if (!validatePaymentForm()) return;

    setState((prev) => ({ ...prev, paymentLoading: true, paymentError: '' }));

    try {
      const amount = state.service?.price ?? state.clinician?.consultationFee ?? 0;
      const intent = await post<PaymentIntentResponse>('/payments/intent', {
        appointmentId: 'pending',
        amount,
        currency: 'USD',
      });

      setState((prev) => ({
        ...prev,
        paymentIntent: intent,
        paymentLoading: false,
      }));

      setStep(2);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Payment processing failed';
      setState((prev) => ({
        ...prev,
        paymentLoading: false,
        paymentError: message,
      }));
    }
  }, [validatePaymentForm, state.service, state.clinician]);

  const handleConfirmBooking = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, bookingLoading: true, bookingError: '' }));

    try {
      const appointment = await post<Appointment>('/appointments', {
        clinicianId,
        serviceId: state.service?.id ?? serviceId,
        startUtc,
      });

      setState((prev) => ({
        ...prev,
        appointment,
        bookingLoading: false,
      }));

      addToast('Appointment booked successfully!', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to book appointment';
      setState((prev) => ({
        ...prev,
        bookingLoading: false,
        bookingError: message,
      }));
    }
  }, [clinicianId, serviceId, startUtc, state.service, addToast]);

  useEffect(() => {
    if (step === 2 && !state.appointment && !state.bookingLoading && !state.bookingError) {
      handleConfirmBooking();
    }
  }, [step, state.appointment, state.bookingLoading, state.bookingError, handleConfirmBooking]);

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

  const fee = state.service?.price ?? state.clinician?.consultationFee ?? 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-center text-2xl font-bold text-neutral-900">
        Book Appointment
      </h1>
      <p className="mb-6 text-center text-sm text-neutral-500">
        Complete the steps below to confirm your booking
      </p>

      <StepIndicator currentStep={step} />

      {/* Step 0: Confirm Details */}
      {step === 0 && (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Confirm Details
          </h2>

          {state.loadingDetails && (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          )}

          {state.detailsError && (
            <Alert variant="error" title="Error">
              {state.detailsError}
            </Alert>
          )}

          {!state.loadingDetails && !state.detailsError && (
            <>
              <div className="space-y-4">
                <div className="flex items-start gap-4 rounded-lg border border-neutral-200 p-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700">
                    <svg
                      className="h-6 w-6"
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
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-neutral-500">
                      Clinician
                    </p>
                    <p className="text-base font-semibold text-neutral-900">
                      {state.clinician?.user?.name ?? 'Clinician'}
                    </p>
                    <p className="text-sm text-neutral-500">
                      {state.clinician?.specialty}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-lg border border-neutral-200 p-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 text-secondary-700">
                    <svg
                      className="h-6 w-6"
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
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-neutral-500">
                      Service
                    </p>
                    <p className="text-base font-semibold text-neutral-900">
                      {state.service?.name ?? 'Consultation'}
                    </p>
                    {state.service && (
                      <p className="text-sm text-neutral-500">
                        {state.service.durationMin} min &middot;{' '}
                        {state.service.mode}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-lg border border-neutral-200 p-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                    <svg
                      className="h-6 w-6"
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
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-neutral-500">
                      Date &amp; Time
                    </p>
                    <p className="text-base font-semibold text-neutral-900">
                      {formatDateTime(startUtc)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-primary-50 p-4">
                  <span className="text-sm font-medium text-neutral-700">
                    Consultation Fee
                  </span>
                  <span className="text-xl font-bold text-primary-700">
                    ${fee.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button onClick={() => setStep(1)}>
                  Continue to Payment
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Step 1: Payment */}
      {step === 1 && (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Payment Details
          </h2>

          {state.paymentError && (
            <div className="mb-4">
              <Alert variant="error" title="Payment Error">
                {state.paymentError}
              </Alert>
            </div>
          )}

          <div className="space-y-4">
            <FormField
              label="Card Number"
              name="cardNumber"
              value={state.cardNumber}
              onChange={(e) =>
                handlePaymentFieldChange('cardNumber', e.target.value)
              }
              placeholder="4242 4242 4242 4242"
              error={state.paymentErrors.cardNumber}
              required
              disabled={state.paymentLoading}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="Expiry Date"
                name="expiry"
                value={state.expiry}
                onChange={(e) =>
                  handlePaymentFieldChange('expiry', e.target.value)
                }
                placeholder="MM/YY"
                error={state.paymentErrors.expiry}
                required
                disabled={state.paymentLoading}
              />
              <FormField
                label="CVV"
                name="cvv"
                value={state.cvv}
                onChange={(e) =>
                  handlePaymentFieldChange('cvv', e.target.value)
                }
                placeholder="123"
                error={state.paymentErrors.cvv}
                required
                disabled={state.paymentLoading}
              />
            </div>

            <div className="rounded-lg border border-neutral-200 p-4">
              <h3 className="mb-2 text-sm font-semibold text-neutral-700">
                Payment Summary
              </h3>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-600">
                  {state.service?.name ?? 'Consultation'}
                </span>
                <span className="font-medium text-neutral-900">
                  ${fee.toFixed(2)}
                </span>
              </div>
              <div className="mt-2 border-t border-neutral-200 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-neutral-900">Total</span>
                  <span className="text-lg font-bold text-primary-700">
                    ${fee.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => setStep(0)}
              disabled={state.paymentLoading}
            >
              Back
            </Button>
            <Button
              onClick={handleProcessPayment}
              loading={state.paymentLoading}
              disabled={state.paymentLoading}
            >
              Pay ${fee.toFixed(2)}
            </Button>
          </div>
        </Card>
      )}

      {/* Step 2: Confirmation */}
      {step === 2 && (
        <Card className="p-6">
          {state.bookingLoading && (
            <div className="flex flex-col items-center justify-center py-12">
              <LoadingSpinner size="lg" />
              <p className="mt-4 text-sm text-neutral-500">
                Confirming your appointment...
              </p>
            </div>
          )}

          {state.bookingError && (
            <div className="space-y-4">
              <Alert variant="error" title="Booking Failed">
                {state.bookingError}
              </Alert>
              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={handleConfirmBooking}>Try Again</Button>
              </div>
            </div>
          )}

          {state.appointment && !state.bookingLoading && (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <svg
                  className="h-8 w-8 text-green-600"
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
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>

              <h2 className="mb-2 text-xl font-bold text-neutral-900">
                Appointment Confirmed!
              </h2>
              <p className="mb-6 text-sm text-neutral-500">
                Your appointment has been successfully booked.
              </p>

              <div className="mb-6 space-y-3 rounded-lg border border-neutral-200 p-4 text-left">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Clinician</span>
                  <span className="font-medium text-neutral-900">
                    {state.clinician?.user?.name ?? 'Clinician'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Service</span>
                  <span className="font-medium text-neutral-900">
                    {state.service?.name ?? 'Consultation'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Date &amp; Time</span>
                  <span className="font-medium text-neutral-900">
                    {formatDateTime(state.appointment.startUtc)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Status</span>
                  <span className="font-medium text-green-700">
                    {state.appointment.status}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Amount Paid</span>
                  <span className="font-medium text-neutral-900">
                    ${fee.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link href={`/appointments/${state.appointment.id}`}>
                  <Button>View Appointment</Button>
                </Link>
                <Link href="/appointments">
                  <Button variant="outline">All Appointments</Button>
                </Link>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
