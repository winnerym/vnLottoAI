-- dreams: 사용자 꿈 입력 + AI 해몽 저장 (Supabase Auth 연동)
-- 적용: Supabase SQL Editor에서 실행하거나, CLI 마이그레이션으로 포함

create extension if not exists "pgcrypto";

-- updated_at 자동 갱신 (이미 있으면 생략 가능)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.dreams (
  id uuid primary key default gen_random_uuid(),

  -- Auth 사용자와 1:N (계정 삭제 시 꿈 기록도 정리)
  user_id uuid not null references auth.users (id) on delete cascade,

  dream_content text not null,
  interpretation text,
  image_url text,

  -- 꿈해몽 시 선택: 전통복권(traditional) / 추첨방식(draw=Vietlott 스타일 6수)
  recommend_mode text not null default 'draw',
  -- mega645 | power655
  lucky_game_type text,
  draw_numbers integer[],
  traditional_six text,

  -- 해몽 요약 + 추천 근거(목록·검색용, interpretation JSON과 동기)
  dream_summary text,
  reason_ko text,
  reason_vi text,

  -- 타임존 포함(UTC 저장, 클라이언트에서 현지 표시)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- 확장: 복권 모드·모델명·버전 등 스키마 변경 없이 필드 추가 가능
  metadata jsonb not null default '{}'::jsonb
);

comment on table public.dreams is '사용자 꿈 입력 및 Gemini(또는 프록시) 해몽 결과';
comment on column public.dreams.metadata is '예: recommendMode, gameType, fortuneSource, model, locale 등';
comment on column public.dreams.recommend_mode is 'draw=추첨방식(6수), traditional=전통복권(6자리)';
comment on column public.dreams.draw_numbers is '추첨방식일 때 추천 6개 번호';
comment on column public.dreams.traditional_six is '전통복권일 때 6자리 숫자 문자열';
comment on column public.dreams.dream_summary is 'AI 꿈 해몽 요약(dreamSummary)';
comment on column public.dreams.reason_ko is '번호 추천 근거 등 한국어 설명';
comment on column public.dreams.reason_vi is '베트남어 근거 설명';

create index if not exists dreams_user_id_created_at_idx
  on public.dreams (user_id, created_at desc);

create index if not exists dreams_metadata_gin_idx
  on public.dreams using gin (metadata);

drop trigger if exists dreams_set_updated_at on public.dreams;
create trigger dreams_set_updated_at
  before update on public.dreams
  for each row
  execute function public.set_updated_at();

alter table public.dreams enable row level security;

drop policy if exists "dreams_select_own" on public.dreams;
drop policy if exists "dreams_insert_own" on public.dreams;
drop policy if exists "dreams_update_own" on public.dreams;
drop policy if exists "dreams_delete_own" on public.dreams;

-- 본인 행만 조회
create policy "dreams_select_own"
  on public.dreams
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 본인 user_id로만 삽입
create policy "dreams_insert_own"
  on public.dreams
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 본인 행만 수정
create policy "dreams_update_own"
  on public.dreams
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 본인 행만 삭제
create policy "dreams_delete_own"
  on public.dreams
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 기존에 dreams 테이블만 만들어 둔 DB용 마이그레이션 (컬럼이 없을 때만 추가)
-- ---------------------------------------------------------------------------
alter table public.dreams add column if not exists recommend_mode text;
alter table public.dreams add column if not exists lucky_game_type text;
alter table public.dreams add column if not exists draw_numbers integer[];
alter table public.dreams add column if not exists traditional_six text;
alter table public.dreams add column if not exists dream_summary text;
alter table public.dreams add column if not exists reason_ko text;
alter table public.dreams add column if not exists reason_vi text;

update public.dreams
set recommend_mode = coalesce(recommend_mode, metadata ->> 'recommendMode', 'draw')
where recommend_mode is null or recommend_mode = '';

update public.dreams
set recommend_mode = case
  when recommend_mode in ('draw', 'traditional') then recommend_mode
  else 'draw'
end;

alter table public.dreams alter column recommend_mode set default 'draw';
alter table public.dreams
  alter column recommend_mode set not null;
