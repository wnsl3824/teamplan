-- CR-03: 확정을 구간 1개(confirmed_day/start/end) → 칸 키 배열(confirmed)로
-- 이미 schema.sql로 만든 DB에 적용. 새로 설치하면 schema.sql만 실행하면 된다.
-- 기존 확정 정보는 사라지고, 확정됐던 모임은 '모집 중'으로 돌아간다 (테스트 데이터만 있는 시점에 적용).

alter table public.meetings
  drop column confirmed_day,      -- 이 칼럼을 쓰던 체크 제약도 함께 삭제된다
  drop column confirmed_start,
  drop column confirmed_end,
  add column confirmed text[] not null default '{}' check (cardinality(confirmed) <= 1488);

update public.meetings set status = 'open' where status = 'confirmed';

alter table public.meetings
  add constraint meetings_status_confirmed check ((status = 'open') = (cardinality(confirmed) = 0));
