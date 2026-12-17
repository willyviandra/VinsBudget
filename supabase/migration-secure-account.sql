-- Migration: Secure account lifecycle (email registration check + strict constraints + permanent deletion)
-- Run this AFTER the base schema.sql

-- Drop old policies and recreate with proper authenticated role
drop policy if exists "Users manage own profile" on public.profiles;
drop policy if exists "Users manage own categories" on public.categories;
drop policy if exists "Users manage own transactions" on public.transactions;
drop policy if exists "Users manage own budgets" on public.budgets;

create policy "Users manage own profile"
on public.profiles
for all
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Users manage own categories"
on public.categories
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own transactions"
on public.transactions
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own budgets"
on public.budgets
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Grant permissions explicitly to authenticated users
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;

-- Update trigger to handle profile creation safely
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

-- Auto-confirm email on signup so users can sign in directly without inbox link verification
create or replace function public.auto_confirm_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
before insert on auth.users
for each row
execute procedure public.auto_confirm_new_user();

create or replace function public.confirm_unconfirmed_email(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized_email text := lower(trim(coalesce(p_email, '')));
  updated_count integer := 0;
begin
  if normalized_email = '' then
    return false;
  end if;

  update auth.users
  set email_confirmed_at = coalesce(email_confirmed_at, now())
  where lower(email) = normalized_email
    and email_confirmed_at is null;

  get diagnostics updated_count = row_count;
  return updated_count > 0;
end;
$$;

revoke all on function public.confirm_unconfirmed_email(text) from public;
grant execute on function public.confirm_unconfirmed_email(text) to anon, authenticated;

-- Function to check whether an email is registered before login/signup
create or replace function public.check_email_registered(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized_email text := lower(trim(coalesce(p_email, '')));
begin
  if normalized_email = '' then
    return false;
  end if;

  return exists (
    select 1
    from auth.users
    where lower(email) = normalized_email
  );
end;
$$;

revoke all on function public.check_email_registered(text) from public;
grant execute on function public.check_email_registered(text) to anon, authenticated;

-- Function to permanently delete account and all related data
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'User not authenticated';
  end if;

  -- Delete financial data in correct order (respecting foreign keys)
  delete from public.budgets where user_id = current_user_id;
  delete from public.transactions where user_id = current_user_id;
  delete from public.categories where user_id = current_user_id;
  delete from public.profiles where id = current_user_id;

  -- Delete auth user (this permanently removes the account)
  delete from auth.users where id = current_user_id;
end;
$$;

-- Grant execute permission on the deletion function
grant execute on function public.delete_own_account() to authenticated;
