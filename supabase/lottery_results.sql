create table if not exists public.lottery_results (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  draw_date date not null,
  result_type text not null check (result_type in (
    'traditional',
    'mega645',
    'power655',
    'keno',
    'max3d',
    'max3dpro'
  )),
  region_key text not null default '',
  province text not null default '',

  prizes jsonb not null default '{}'::jsonb,
  draw_numbers text[] not null default '{}',
  draw_number_sets jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,

  source text not null default 'minhngoc.net.vn',
  source_url text not null,

  constraint lottery_results_unique_draw
    unique (draw_date, result_type, region_key, province)
);

create index if not exists idx_lottery_results_draw_date
  on public.lottery_results (draw_date desc);

create index if not exists idx_lottery_results_type_region
  on public.lottery_results (result_type, region_key);

create or replace function public.set_lottery_results_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_lottery_results_updated_at on public.lottery_results;
create trigger trg_lottery_results_updated_at
before update on public.lottery_results
for each row execute function public.set_lottery_results_updated_at();

alter table public.lottery_results enable row level security;

create policy "Allow anon read lottery results"
on public.lottery_results
for select
to anon
using (true);

-- 로그인(authenticated) 클라이언트는 anon 역할이 아니므로 별도 정책 필요. 없으면 SELECT 시 403.
create policy "Allow authenticated read lottery results"
on public.lottery_results
for select
to authenticated
using (true);

create policy "Allow service role write lottery results"
on public.lottery_results
for all
to service_role
using (true)
with check (true);
