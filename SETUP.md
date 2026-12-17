# VinsBudget - Setup Guide

Personal finance management application.

## Prerequisites

- Node.js 20+
- Supabase account

## Setup Steps

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Supabase

Create a Supabase project at [supabase.com](https://supabase.com)

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Add your Supabase credentials to `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Create database schema

Run the SQL from `supabase/schema.sql` in your Supabase SQL Editor.

This creates:
- `profiles` table
- `categories` table
- `transactions` table
- `budgets` table
- Row Level Security policies
- Auto-create profile trigger

### 4. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── (auth)/              # Login and register
│   ├── (dashboard)/         # Protected app pages
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Landing page
├── components/              # Shared UI components
├── lib/
│   ├── supabase.ts          # Supabase clients
│   └── actions.ts           # Server actions
├── types/
│   └── database.ts          # TypeScript types
└── proxy.ts                 # Auth middleware

supabase/
└── schema.sql               # Database schema
```

## Features

- ✅ Authentication (login/register/logout)
- ✅ Protected routes with proxy
- ✅ Dashboard with stats
- ✅ Transaction CRUD
- ✅ Budget tracking
- ✅ Category management
- ✅ Reports and charts
- ✅ Profile management
- ✅ Responsive design
- ✅ Indonesian Rupiah format

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
```

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase (Auth + PostgreSQL)
- Lucide Icons

## Notes

- Database uses Row Level Security (RLS)
- Sessions managed via cookies
- Protected routes redirect to `/login`
- Profile created automatically on signup
- Transactions support income and expense types
