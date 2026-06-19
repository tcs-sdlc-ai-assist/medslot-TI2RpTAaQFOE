'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { get, patch, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Alert } from '@/components/ui/Alert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { ClinicConfig } from '@/types';

/* ------------------------------------------------------------------ */
/*  Local types for the parsed settings JSON                          */
/* ------------------------------------------------------------------ */

interface ServiceEntry {
  name: string;
  durationMin: number;
  price: number;
  mode: 'InPerson' | 'Video' | 'Both';
}

interface DayHours {
  start: string;
  end: string;
  enabled: boolean;
}

interface StaffRole {
  name: string;
  role: string;
}

interface ClinicSettings {
  services: ServiceEntry[];
  workingHours: Record<string, DayHours>;
  holidays: string[];
  staffRoles: StaffRole[];
}

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

const MODE_OPTIONS: ServiceEntry['mode'][] = ['InPerson', 'Video', 'Both'];

const DEFAULT_DAY_HOURS: DayHours = { start: '09:00', end: '17:00', enabled: true };

function emptySettings(): ClinicSettings {
  const workingHours: Record<string, DayHours> = {};
  for (const day of DAYS) {
    workingHours[day] = { ...DEFAULT_DAY_HOURS };
  }
  return {
    services: [],
    workingHours,
    holidays: [],
    staffRoles: [],
  };
}

function parseSettings(raw: string): ClinicSettings {
  try {
    const parsed = JSON.parse(raw) as Partial<ClinicSettings>;
    const base = emptySettings();
    return {
      services: Array.isArray(parsed.services) ? parsed.services : base.services,
      workingHours: parsed.workingHours && typeof parsed.workingHours === 'object'
        ? { ...base.workingHours, ...parsed.workingHours }
        : base.workingHours,
      holidays: Array.isArray(parsed.holidays) ? parsed.holidays : base.holidays,
      staffRoles: Array.isArray(parsed.staffRoles) ? parsed.staffRoles : base.staffRoles,
    };
  } catch {
    return emptySettings();
  }
}

/* ------------------------------------------------------------------ */
/*  Page component                                                    */
/* ------------------------------------------------------------------ */

export default function ClinicConfigPage(): JSX.Element {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configId, setConfigId] = useState<string | null>(null);
  const [settings, setSettings] = useState<ClinicSettings>(emptySettings());

  /* ---- Redirect unauthenticated ---- */
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ---- Fetch config ---- */
  const fetchConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<ClinicConfig>('/clinic/config');
      setConfigId(data.id);
      setSettings(parseSettings(data.settings));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load clinic configuration.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchConfig();
    }
  }, [isAuthenticated, fetchConfig]);

  /* ---- Save config ---- */
  const handleSave = async () => {
    setSaving(true);
    try {
      await patch<ClinicConfig>('/clinic/config', {
        id: configId,
        settings: JSON.stringify(settings),
      });
      addToast('Configuration saved successfully.', 'success');
    } catch (err) {
      if (err instanceof ApiError) {
        addToast(err.message, 'error');
      } else {
        addToast('Failed to save configuration.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  /* ---- Service helpers ---- */
  const addService = () => {
    setSettings((prev) => ({
      ...prev,
      services: [...prev.services, { name: '', durationMin: 30, price: 0, mode: 'InPerson' }],
    }));
  };

  const removeService = (idx: number) => {
    setSettings((prev) => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== idx),
    }));
  };

  const updateService = (idx: number, field: keyof ServiceEntry, value: string | number) => {
    setSettings((prev) => {
      const updated = [...prev.services];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, services: updated };
    });
  };

  /* ---- Working hours helpers ---- */
  const updateHours = (day: string, field: keyof DayHours, value: string | boolean) => {
    setSettings((prev) => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [day]: { ...prev.workingHours[day], [field]: value },
      },
    }));
  };

  /* ---- Holiday helpers ---- */
  const [newHoliday, setNewHoliday] = useState('');

  const addHoliday = () => {
    if (!newHoliday) return;
    if (settings.holidays.includes(newHoliday)) {
      addToast('This date is already in the holiday list.', 'warning');
      return;
    }
    setSettings((prev) => ({
      ...prev,
      holidays: [...prev.holidays, newHoliday].sort(),
    }));
    setNewHoliday('');
  };

  const removeHoliday = (date: string) => {
    setSettings((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h !== date),
    }));
  };

  /* ---- Staff role helpers ---- */
  const addStaffRole = () => {
    setSettings((prev) => ({
      ...prev,
      staffRoles: [...prev.staffRoles, { name: '', role: '' }],
    }));
  };

  const removeStaffRole = (idx: number) => {
    setSettings((prev) => ({
      ...prev,
      staffRoles: prev.staffRoles.filter((_, i) => i !== idx),
    }));
  };

  const updateStaffRole = (idx: number, field: keyof StaffRole, value: string) => {
    setSettings((prev) => {
      const updated = [...prev.staffRoles];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, staffRoles: updated };
    });
  };

  /* ---- Render ---- */
  if (authLoading || !isAuthenticated) {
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
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Alert variant="error" title="Error loading configuration">
          {error}
        </Alert>
        <div className="mt-4">
          <Button variant="outline" onClick={fetchConfig}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Clinic Configuration</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage services, working hours, holidays, and staff roles.
          </p>
        </div>
        <Button onClick={handleSave} loading={saving} disabled={saving}>
          Save Changes
        </Button>
      </div>

      {/* ---- Services ---- */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-800">Services</h2>
          <Button variant="outline" size="sm" onClick={addService}>
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Service
          </Button>
        </div>

        {settings.services.length === 0 && (
          <p className="text-sm text-neutral-500">No services configured. Click &quot;Add Service&quot; to begin.</p>
        )}

        <div className="space-y-4">
          {settings.services.map((svc, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-5 sm:items-end"
            >
              <FormField
                label="Name"
                name={`service-name-${idx}`}
                value={svc.name}
                onChange={(e) => updateService(idx, 'name', e.target.value)}
                required
                placeholder="e.g. General Checkup"
              />
              <FormField
                label="Duration (min)"
                name={`service-duration-${idx}`}
                type="number"
                value={String(svc.durationMin)}
                onChange={(e) => updateService(idx, 'durationMin', Number(e.target.value))}
                required
              />
              <FormField
                label="Price"
                name={`service-price-${idx}`}
                type="number"
                value={String(svc.price)}
                onChange={(e) => updateService(idx, 'price', Number(e.target.value))}
                required
              />
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`service-mode-${idx}`}
                  className="text-sm font-medium text-neutral-700"
                >
                  Mode
                </label>
                <select
                  id={`service-mode-${idx}`}
                  value={svc.mode}
                  onChange={(e) => updateService(idx, 'mode', e.target.value)}
                  className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors duration-150 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                >
                  {MODE_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button variant="danger" size="sm" onClick={() => removeService(idx)}>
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
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ---- Working Hours ---- */}
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-neutral-800">Working Hours</h2>
        <div className="space-y-3">
          {DAYS.map((day) => {
            const hours = settings.workingHours[day] ?? DEFAULT_DAY_HOURS;
            return (
              <div
                key={day}
                className="grid grid-cols-1 items-center gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-4"
              >
                <div className="flex items-center gap-3">
                  <input
                    id={`day-enabled-${day}`}
                    type="checkbox"
                    checked={hours.enabled}
                    onChange={(e) => updateHours(day, 'enabled', e.target.checked)}
                    className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    aria-label={`Enable ${day}`}
                  />
                  <label
                    htmlFor={`day-enabled-${day}`}
                    className="text-sm font-medium text-neutral-700"
                  >
                    {day}
                  </label>
                </div>
                <FormField
                  label="Start"
                  name={`hours-start-${day}`}
                  type="time"
                  value={hours.start}
                  onChange={(e) => updateHours(day, 'start', e.target.value)}
                  disabled={!hours.enabled}
                />
                <FormField
                  label="End"
                  name={`hours-end-${day}`}
                  type="time"
                  value={hours.end}
                  onChange={(e) => updateHours(day, 'end', e.target.value)}
                  disabled={!hours.enabled}
                />
                <div />
              </div>
            );
          })}
        </div>
      </Card>

      {/* ---- Holidays ---- */}
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-neutral-800">Holidays</h2>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField
            label="Add Holiday"
            name="new-holiday"
            type="date"
            value={newHoliday}
            onChange={(e) => setNewHoliday(e.target.value)}
            placeholder="Select date"
          />
          <Button variant="outline" size="sm" onClick={addHoliday} disabled={!newHoliday}>
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add
          </Button>
        </div>

        {settings.holidays.length === 0 && (
          <p className="text-sm text-neutral-500">No holidays configured.</p>
        )}

        <div className="flex flex-wrap gap-2">
          {settings.holidays.map((date) => (
            <span
              key={date}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-700"
            >
              {date}
              <button
                type="button"
                onClick={() => removeHoliday(date)}
                className="rounded-full p-0.5 transition-colors duration-150 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1"
                aria-label={`Remove holiday ${date}`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      </Card>

      {/* ---- Staff Roles ---- */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-800">Staff Roles</h2>
          <Button variant="outline" size="sm" onClick={addStaffRole}>
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Staff
          </Button>
        </div>

        {settings.staffRoles.length === 0 && (
          <p className="text-sm text-neutral-500">No staff roles configured.</p>
        )}

        <div className="space-y-3">
          {settings.staffRoles.map((staff, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-3 sm:items-end"
            >
              <FormField
                label="Staff Name"
                name={`staff-name-${idx}`}
                value={staff.name}
                onChange={(e) => updateStaffRole(idx, 'name', e.target.value)}
                required
                placeholder="e.g. Dr. Smith"
              />
              <FormField
                label="Role"
                name={`staff-role-${idx}`}
                value={staff.role}
                onChange={(e) => updateStaffRole(idx, 'role', e.target.value)}
                required
                placeholder="e.g. Clinician"
              />
              <div className="flex items-end">
                <Button variant="danger" size="sm" onClick={() => removeStaffRole(idx)}>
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
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ---- Bottom save ---- */}
      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving} disabled={saving}>
          Save Changes
        </Button>
      </div>
    </div>
  );
}
