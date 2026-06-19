import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MedSlot — Find Your Doctor, Book Your Visit',
  description:
    'MedSlot connects patients with trusted clinicians for in-person and video consultations.',
};

const features = [
  {
    title: 'Search Clinicians',
    description:
      'Browse our directory of verified clinicians by specialty, language, and availability.',
    icon: (
      <svg
        className="h-8 w-8"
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
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
    ),
  },
  {
    title: 'Book Appointments',
    description:
      'Schedule visits in seconds — pick a date, choose a time slot, and confirm your booking.',
    icon: (
      <svg
        className="h-8 w-8"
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
    ),
  },
  {
    title: 'Video Consultations',
    description:
      'Connect with your doctor from anywhere through secure, high-quality video calls.',
    icon: (
      <svg
        className="h-8 w-8"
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
          d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25z"
        />
      </svg>
    ),
  },
];

const steps = [
  {
    step: '1',
    title: 'Find a Clinician',
    description: 'Search by specialty, language, or name to find the right doctor for you.',
  },
  {
    step: '2',
    title: 'Pick a Time',
    description: 'View real-time availability and select a slot that fits your schedule.',
  },
  {
    step: '3',
    title: 'Confirm & Visit',
    description: 'Complete your booking, pay securely, and attend your appointment.',
  },
];

export default function HomePage(): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-700 px-4 py-24 text-center text-white sm:py-32 lg:py-40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary-400/20 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Find Your Doctor, Book Your Visit
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-primary-100 sm:text-xl">
            MedSlot connects you with trusted clinicians for in-person and video
            consultations — search, schedule, and manage your healthcare in one place.
          </p>
          <div className="mt-10">
            <Link
              href="/clinicians"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-8 py-3.5 text-base font-semibold text-primary-700 shadow-card transition-all duration-200 hover:bg-primary-50 hover:shadow-card-hover focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-primary-700"
            >
              Browse Clinicians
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
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white px-4 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              Everything You Need
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-neutral-500">
              MedSlot makes healthcare accessible with powerful tools for patients and clinicians.
            </p>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl bg-neutral-50 p-8 shadow-card transition-all duration-200 hover:shadow-card-hover hover:bg-white"
              >
                <div className="mb-5 inline-flex rounded-lg bg-primary-100 p-3 text-primary-600 transition-colors duration-200 group-hover:bg-primary-600 group-hover:text-white">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-neutral-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-neutral-50 px-4 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              How It Works
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-neutral-500">
              Getting started with MedSlot is simple — three easy steps to your next appointment.
            </p>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-3">
            {steps.map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-xl font-bold text-white shadow-card">
                  {item.step}
                </div>
                <h3 className="mt-6 text-lg font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white px-4 py-8">
        <div className="mx-auto max-w-6xl text-center">
          <p className="text-sm text-neutral-500">
            &copy; {new Date().getFullYear()} MedSlot. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
