-- 팀플타임 스키마 (02_design.md §3–4, §7)
-- Supabase → SQL Editor → New query 에 전체 붙여넣고 Run. 다시 실행해도 되도록 drop부터 한다.

drop table if exists public.availability, public.members, public.meetings, public.profiles cascade;
drop function if exists public.handle_new_user, public.add_host_member, public.is_member cascade;

-- ── 테이블 ───────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20)
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 50),
  type text not null check (type in ('dates', 'weekly')),
  days text[] not null check (cardinality(days) between 1 and 31)  -- CR-01,
  start_min int not null check (start_min >= 0 and start_min % 30 = 0),
  end_min int not null check (end_min <= 1440 and end_min % 30 = 0),
  host_id uuid not null default auth.uid() references public.profiles on delete cascade,
  status text not null default 'open' check (status in ('open', 'confirmed')),
  confirmed_day text,
  confirmed_start int,
  confirmed_end int,
  created_at timestamptz not null default now(),
  check (start_min < end_min),
  -- open이면 확정값 없음 / confirmed면 모임 범위 안의 같은 날 구간
  check (
    (status = 'open' and confirmed_day is null and confirmed_start is null and confirmed_end is null)
    or (status = 'confirmed' and confirmed_day = any(days)
        and confirmed_start >= start_min and confirmed_end <= end_min and confirmed_start < confirmed_end)
  )
);

create table public.members (
  meeting_id uuid references public.meetings on delete cascade,
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

create table public.availability (
  meeting_id uuid,
  user_id uuid default auth.uid(),
  slots text[] not null default '{}' check (cardinality(slots) <= 1488),  -- 31일 × 48칸 (CR-01). 무한히 큰 배열 저장 방지 (R1-6)
  updated_at timestamptz not null default now(),
  primary key (meeting_id, user_id),
  foreign key (meeting_id, user_id) references public.members on delete cascade  -- 참여자만 칠할 수 있다
);

-- ── 트리거 ───────────────────────────────────────────────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), '익명'), 20));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.add_host_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.members (meeting_id, user_id) values (new.id, new.host_id);
  return new;
end $$;
create trigger on_meeting_created after insert on public.meetings
  for each row execute function public.add_host_member();

-- RLS 안에서 members를 다시 조회하면 재귀하므로 security definer 함수로 뺀다
create function public.is_member(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where meeting_id = mid and user_id = auth.uid());
$$;

-- ── RLS ─────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.meetings enable row level security;
alter table public.members enable row level security;
alter table public.availability enable row level security;

create policy "profiles: 로그인 사용자 읽기" on public.profiles for select to authenticated using (true);
create policy "profiles: 본인 수정" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "meetings: 참여자 읽기" on public.meetings for select to authenticated
  using (host_id = auth.uid() or public.is_member(id));
create policy "meetings: 본인이 방장으로 생성" on public.meetings for insert to authenticated
  with check (host_id = auth.uid());
create policy "meetings: 방장만 수정(확정·취소)" on public.meetings for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy "meetings: 방장만 삭제" on public.meetings for delete to authenticated
  using (host_id = auth.uid());

create policy "members: 같은 모임 참여자 읽기" on public.members for select to authenticated
  using (public.is_member(meeting_id));
create policy "members: 본인만 참여(링크=초대)" on public.members for insert to authenticated
  with check (user_id = auth.uid());

create policy "availability: 참여자 읽기" on public.availability for select to authenticated
  using (public.is_member(meeting_id));
create policy "availability: 본인·모집 중일 때만 생성" on public.availability for insert to authenticated
  with check (user_id = auth.uid()
    and exists (select 1 from public.meetings m where m.id = meeting_id and m.status = 'open'));
create policy "availability: 본인·모집 중일 때만 수정" on public.availability for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and exists (select 1 from public.meetings m where m.id = meeting_id and m.status = 'open'));

-- ── API 역할 권한 (D-01) ─────────────────────────────────
-- 새 Supabase 프로젝트는 테이블을 API 역할에 자동 공개하지 않는다. 로그인 사용자에게만 열고, 행 단위 제한은 위 RLS가 맡는다.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.meetings to authenticated;
grant select, insert on public.members to authenticated;
grant select, insert, update on public.availability to authenticated;

-- ── 실시간 ───────────────────────────────────────────────
alter publication supabase_realtime add table public.meetings, public.members, public.availability;
