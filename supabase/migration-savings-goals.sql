-- Migration: Add savings_goals table for Target Tabungan (/savings)
-- Safe and additive: run in Supabase SQL Editor after schema.sql

create table if not exists public.savings_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 80),
  target_amount numeric(15,2) not null check (target_amount > 0 and target_amount <= 999999999999),
  current_amount numeric(15,2) not null default 0 check (current_amount >= 0 and current_amount <= 999999999999),
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.savings_goals enable row level security;

drop policy if exists "Users manage own savings goals" on public.savings_goals;
create policy "Users manage own savings goals"
on public.savings_goals
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update, delete on public.savings_goals to authenticated;
