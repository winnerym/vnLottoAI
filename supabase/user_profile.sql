-- user_profile: 로그인 사용자 부가 프로필(성별·생년월일·연락처 등)
-- 이메일의 진실 원본(SoT)은 auth.users.email 이다. 여기서는 표시용·동기화용으로만 둔다.
-- 적용: Supabase SQL Editor 또는 CLI 마이그레이션

-- dreams.sql 에서 이미 정의했다면 중복 실행해도 무방
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.user_profile (
  -- 계정당 1행 (auth.users 와 1:1)
  user_id uuid primary key references auth.users (id) on delete cascade,

  -- 표시 이름·아바타 (OAuth 메타와 별도로 앱에서 덮어쓸 수 있게)
  display_name text,
  avatar_url text,

  -- auth.users.email 과 다를 수 있음(비워두면 클라이언트는 auth 이메일 사용 권장)
  profile_email text,

  -- 성별: 확장 시 CHECK 만 수정
  gender text not null default 'unspecified'
    check (gender in ('male', 'female', 'other', 'unspecified')),

  -- 생년월일(날짜만; 타임존 이슈 방지)
  birth_date date,

  -- 국가·로케·타임존(선택)
  country_code text,
  locale text,
  timezone text,

  -- 연락처(선택, E.164 권장 예: +84901234567)
  phone_e164 text,

  -- 약관·마케팅(선택)
  terms_accepted_at timestamptz,
  marketing_opt_in boolean not null default false,

  -- 자유 확장(JSON)
  metadata jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_profile is '사용자 부가 프로필(성별·생일·연락처 등). 이메일 SoT는 auth.users';
comment on column public.user_profile.profile_email is '프로필에 표시할 이메일; 비우면 auth.users.email 사용';
comment on column public.user_profile.gender is 'male|female|other|unspecified';
comment on column public.user_profile.birth_date is '생년월일(날짜만)';
comment on column public.user_profile.metadata is '예: job, city, notes 등 스키마 고정 없이 확장';

create index if not exists user_profile_profile_email_lower_idx
  on public.user_profile (lower(profile_email))
  where profile_email is not null and length(trim(profile_email)) > 0;

create index if not exists user_profile_birth_date_idx
  on public.user_profile (birth_date)
  where birth_date is not null;

drop trigger if exists user_profile_set_updated_at on public.user_profile;
create trigger user_profile_set_updated_at
  before update on public.user_profile
  for each row
  execute function public.set_updated_at();

alter table public.user_profile enable row level security;

drop policy if exists "user_profile_select_own" on public.user_profile;
drop policy if exists "user_profile_insert_own" on public.user_profile;
drop policy if exists "user_profile_update_own" on public.user_profile;
drop policy if exists "user_profile_delete_own" on public.user_profile;

create policy "user_profile_select_own"
  on public.user_profile
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "user_profile_insert_own"
  on public.user_profile
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "user_profile_update_own"
  on public.user_profile
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user_profile_delete_own"
  on public.user_profile
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 선택: 가입 직후 자동 1행 생성 (Supabase Dashboard > Database > Hooks 또는 Edge Function에서도 가능)
-- create or replace function public.handle_new_user_profile()
-- returns trigger
-- language plpgsql
-- security definer
-- set search_path = public
-- as $$
-- begin
--   insert into public.user_profile (user_id)
--   values (new.id)
--   on conflict (user_id) do nothing;
--   return new;
-- end;
-- $$;
-- drop trigger if exists on_auth_user_created_profile on auth.users;
-- create trigger on_auth_user_created_profile
--   after insert on auth.users
--   for each row execute function public.handle_new_user_profile();
