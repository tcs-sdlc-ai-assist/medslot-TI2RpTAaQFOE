'use client';

import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

interface FormData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(data: FormData): FormErrors {
  const errors: FormErrors = {};

  if (!data.name.trim()) {
    errors.name = 'Name is required.';
  }

  if (!data.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!data.password) {
    errors.password = 'Password is required.';
  } else if (data.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!data.phone.trim()) {
    errors.phone = 'Phone number is required.';
  }

  if (!data.role) {
    errors.role = 'Please select a role.';
  }

  return errors;
}

const roleOptions = [
  { value: '', label: 'Select a role' },
  { value: 'Patient', label: 'Patient' },
  { value: 'Clinician', label: 'Clinician' },
] as const;

export default function RegisterPage(): JSX.Element {
  const router = useRouter();
  const { register, login } = useAuth();

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ): void {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setServerError('');

    const validationErrors = validate(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone: formData.phone.trim(),
        role: formData.role,
      });

      await login(formData.email.trim(), formData.password);
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  const selectId = 'field-role';
  const selectErrorId = `${selectId}-error`;
  const hasRoleError = Boolean(errors.role);

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Branding */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-600 shadow-card">
            <svg
              className="h-8 w-8 text-white"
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
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-neutral-900">MedSlot</h1>
          <p className="text-sm text-neutral-500">
            Create your account
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {serverError && (
            <div className="mb-6">
              <Alert variant="error" onDismiss={() => setServerError('')}>
                {serverError}
              </Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <FormField
              label="Full Name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="John Doe"
              required
              error={errors.name}
              disabled={loading}
            />

            <FormField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              error={errors.email}
              disabled={loading}
            />

            <FormField
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="At least 6 characters"
              required
              error={errors.password}
              disabled={loading}
            />

            <FormField
              label="Phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
              required
              error={errors.phone}
              disabled={loading}
            />

            {/* Role select — FormField only supports input/textarea, so render a styled select */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={selectId}
                className="text-sm font-medium text-neutral-700"
              >
                Role
                <span className="ml-0.5 text-error" aria-hidden="true">
                  *
                </span>
              </label>
              <select
                id={selectId}
                name="role"
                value={formData.role}
                onChange={handleChange}
                disabled={loading}
                aria-required={true}
                aria-invalid={hasRoleError}
                aria-describedby={hasRoleError ? selectErrorId : undefined}
                className={`rounded-md border bg-white px-3 py-2 text-sm text-neutral-900 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 ${
                  hasRoleError
                    ? 'border-error focus:border-error focus:ring-red-500/20'
                    : 'border-neutral-300 focus:border-primary-500 focus:ring-primary-500/20'
                }`}
              >
                {roleOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.value === ''}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {hasRoleError && (
                <p
                  id={selectErrorId}
                  role="alert"
                  className="text-xs text-error"
                >
                  {errors.role}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              className="mt-2 w-full"
            >
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-neutral-500">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-medium text-primary-600 transition-colors duration-150 hover:text-primary-700 focus:outline-none focus:underline"
            >
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
