# MedSlot - Telemedicine & Appointment Scheduling Platform

## Overview

MedSlot is a full-featured telemedicine and appointment scheduling platform that enables patients to book appointments with healthcare providers, conduct virtual consultations, and manage their medical records. The application consists of a .NET backend API and a Next.js frontend, each running independently.

## Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Backend  | ASP.NET Core Web API (.NET 8)       |
| Frontend | Next.js 14 (TypeScript, App Router) |
| Database | SQLite (development)                |
| Styling  | Tailwind CSS                        |
| Auth     | JWT Bearer tokens (HS256)           |

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/) (includes npm)

## Getting Started

The backend and frontend are independent projects. Run each in its own terminal.

### Backend

```bash
cd backend/MedSlot
dotnet run
```

The API starts at **http://localhost:5000**.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server starts at **http://localhost:3000**.

### Environment Variables

Copy the root `.env.example` to `.env` and adjust values as needed. Each tier also has its own `.env.example` documenting tier-specific variables.

```bash
cp .env.example .env
```

## Dev Credentials

A seeded admin account is available for local development:

| Field    | Value               |
| -------- | ------------------- |
| Email    | admin@medslot.com   |
| Password | Admin123!           |

## API Documentation

Interactive Swagger UI is available when the backend is running in Development mode:

**http://localhost:5000/swagger**

All API routes are prefixed with `/api/v1/`. A health-check endpoint is available at `GET /api/health`.

## Project Structure

```
medslot/
├── backend/              # ASP.NET Core Web API (.NET 8)
│   └── MedSlot/          # Main API project
│       ├── Controllers/  # API controllers
│       ├── Models/       # Entity models
│       ├── DTOs/         # Data transfer objects
│       ├── Services/     # Business logic
│       ├── Data/         # EF Core DbContext & migrations
│       └── Program.cs    # Entry point
├── frontend/             # Next.js 14 TypeScript app
│   ├── src/
│   │   ├── app/          # App Router pages & layouts
│   │   ├── components/   # Reusable UI components
│   │   ├── lib/          # API client, utilities
│   │   └── types/        # Shared TypeScript types
│   ├── public/           # Static assets
│   └── package.json
├── .env.example          # Environment variable template
├── .gitignore
└── README.md
```

## License

This project is **private and proprietary**. All rights reserved. Unauthorized copying, distribution, or modification of this software is strictly prohibited.
