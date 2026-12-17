# VinsBudget

Personal finance management application.

## Quick Start

```bash
npm install
cp .env.example .env.local
# Add Supabase credentials to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

See [SETUP.md](SETUP.md) for complete setup instructions.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Backend**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Icons**: Lucide React

## Features

- Authentication (login/register/logout)
- Dashboard with financial overview
- Transaction tracking (income/expense)
- Budget management
- Category organization
- Financial reports
- Profile settings
- Responsive design
- Indonesian Rupiah currency

## Project Structure

```
src/
├── app/
│   ├── (auth)/              # Login, register
│   ├── (dashboard)/         # Protected pages
│   ├── layout.tsx
│   └── page.tsx
├── components/              # UI components
├── lib/
│   ├── supabase.ts          # Supabase clients
│   └── actions.ts           # Server actions
└── types/                   # TypeScript types

supabase/
└── schema.sql               # Database schema
```

## Development

```bash
npm run dev          # Development server
npm run build        # Production build
npm run lint         # Lint code
```

## Documentation

- [SETUP.md](SETUP.md) - Setup instructions
- [supabase/schema.sql](supabase/schema.sql) - Database schema
