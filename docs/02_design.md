# 02. 설계 — 팀플타임

> 공정: 설계 · 작성일: 2026-12-18 · 입력: `01_requirements.md` · 관련 프롬프트: P08–P09

## 1. 기술 스택과 선택 이유

| 영역 | 선택 | 이유 |
|---|---|---|
| 프런트 | React + Vite + Tailwind CSS | 6강 실습 구성. 화면 4개 규모에 충분 |
| 라우팅 | react-router | `/m/:id` 초대 링크와 로그인 후 복귀(FR-03) |
| 백엔드 | Supabase (Auth · Postgres · RLS · Realtime) | 8강 실습 구성. 별도 서버 없이 권한을 DB에서 강제(NFR-01) |
| 배포 | Vercel (Hobby) | GitHub push → 자동 배포 |
| 테스트 | Vitest + Node 권한 테스트 스크립트 | 순수 함수 경계값 / RLS 거부 증거 |

## 2. 화면 (라우트)

| 경로 | 화면 | FR | 비로그인 시 |
|---|---|---|---|
| `/login` | 로그인·회원가입 탭 (가입 시 닉네임) | FR-01 | — |
| `/` | 내 모임 목록 | FR-08 | `/login` |
| `/new` | 모임 만들기 | FR-02 | `/login` |
| `/m/:id` | 모임 보드: 참여하기 → 칠하기·히트맵·명단·추천·확정·삭제 | FR-03–07, 09 | `/login?next=/m/:id` |
| `/m/:id/edit` | 모임 수정 (만들기 폼 재사용, 방장만) | FR-10 | `/login?next=/m/:id/edit` |

## 3. 데이터 구조

```
profiles      id uuid PK (= auth.users.id) · nickname text(1–20)
meetings      id uuid PK · title text(1–50) · type 'dates'|'weekly'
              · days text[]        -- dates: ['2026-12-22', ...]  weekly: ['MON','WED', ...]
              · start_min int · end_min int   -- 하루 중 분(0–1440), 30의 배수, start<end
              · host_id uuid → profiles · status 'open'|'confirmed'
              · confirmed text[]   -- 확정된 칸 키 배열 (CR-03, 이전: confirmed_day/start/end 구간 1개)
              · created_at
members       meeting_id → meetings (on delete cascade) · user_id → profiles · PK(meeting_id, user_id)
availability  meeting_id → meetings (on delete cascade) · user_id → profiles
              · slots text[] · updated_at · PK(meeting_id, user_id)
```

**칸 키**: `"<day> <HH:MM>"` — 예) `"2026-12-22 14:00"`, `"MON 14:00"`. 두 유형이 같은 키 형식을 쓰므로 칠하기·겹침·추천·실시간 코드가 하나다.

**사람당 1행(slots 배열)을 고른 이유**: 칸당 1행이면 드래그 한 번에 수십 번 insert/delete가 일어나고 실시간 이벤트도 그만큼 온다. 배열이면 드래그 끝에 upsert 1회, 이벤트 1개. 내 행은 나만 쓰므로 동시 수정 충돌이 없다.

**트리거**
- `auth.users` insert → `profiles` 생성 (가입 시 넘긴 nickname 사용)
- `meetings` insert → 방장을 `members`에 추가

## 4. 권한 (RLS)

`is_member(meeting_id)` = 현재 사용자가 그 모임 members에 있는가 (security definer 함수, RLS 재귀 방지)

| 테이블 | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | 로그인 사용자 | (트리거) | 본인 | — |
| meetings | `is_member` | `host_id = 나` | `host_id = 나` | `host_id = 나` |
| members | `is_member` | `user_id = 나` (링크=초대) | — | — |
| availability | `is_member` | `user_id = 나` AND 모임 `status='open'` AND `is_member` | 같은 조건 | — |

**설계 중 바꾼 결정**: "확정 후 칠하기 잠금"을 처음엔 화면에서만 막으려 했으나, API 직접 호출로 우회 가능하므로 availability의 INSERT/UPDATE 정책에 `status='open'` 조건으로 옮겼다(NFR-01).

**참여 전 모임 정보**: 참여 전에는 `is_member`가 거짓이라 제목을 읽을 수 없다. 화면은 "초대받은 모임에 참여하시겠어요?"만 보여주고, 참여(members insert) 후 데이터를 불러온다.

## 5. 상태 전이

| 현재 | 이벤트 | 주체 | 다음 | 부수 효과 / 강제 위치 |
|---|---|---|---|---|
| open | 칸 칠하기·지우기 | 참여자 | open | 모두의 히트맵 실시간 갱신 |
| open | 확정(선택 칸 1개 이상, 여러 구간 가능) | 방장 | confirmed | 확정 배너(구간 묶음 표시), 칠하기 잠금 / RLS: 방장만 UPDATE / DB: confirmed면 칸 ≥1 |
| confirmed | 확정 변경(칸 더하기·빼기 후 저장) | 방장 | confirmed | 기존 확정 칸이 선택된 채로 확정 모드 시작 |
| open | 확정 | 방장 아님 | open | 거부 (버튼 없음 + RLS) |
| confirmed | 칸 칠하기 | 누구든 | confirmed | 거부 (UI 잠금 + RLS) |
| confirmed | 확정 취소 | 방장 | open | confirmed = '{}', 잠금 해제 |
| open | 수정(제목·기간·시간) | 방장 | open | 범위 밖 칸은 표시·계산 제외(기록은 보존), 모두의 표 실시간 갱신 / RLS: 방장만 UPDATE |
| confirmed | 수정(제목만) | 방장 | confirmed | 기간·시간 입력은 잠금 — 바꾸려면 확정 취소 먼저 (확정 칸이 모임 범위 밖으로 나가는 것 방지 — CR-03 이후 DB 체크 대신 이 규칙이 막음. 이전: DB 제약: 확정 구간은 모임 범위 안) |
| any | 수정 | 방장 아님 | (변화 없음) | 거부 (화면 안내 + RLS) |
| any | 모임 삭제 | 방장 | (삭제) | members·availability cascade 삭제 |

## 6. 핵심 로직 (`src/lib/slots.js`, 순수 함수)

| 함수 | 입력 → 출력 | 규칙 |
|---|---|---|
| `buildDays(type, input)` | 날짜 범위 또는 요일 선택 → `days[]` | 날짜 범위 최대 31일(CR-01), 요일은 MON–SUN 순서로 정렬 |
| `buildSlots(meeting)` | 모임 → 칸 키 2차원 배열 `[day][time]` | `start_min`부터 `end_min` 미만까지 30분 간격 |
| `countOverlap(meeting, availabilities)` | `[{user_id, slots}]` → `Map<key, user_id[]>` | 모임 범위 밖 키는 무시 |
| `topSlots(meeting, overlap, n=3)` | → `[{day, start, end, count, users}]` | 하루 안에서 **같은 사람들**이 이어지는 구간(→ §10); 정렬: 인원↓ → 길이↓ → 날짜·시각↑; 0명 구간 제외 |
| `toRanges(meeting, keys)` | 칸 키 배열 → `[{day, start, end}]` | 같은 날 연속 칸을 한 구간으로 묶음, 모임 범위 밖 키 무시, 날짜·시각 순 (CR-03) |
| `validateMeeting(form)` | → `{ok, errors}` | FR-02 인수 기준 |

## 7. 실시간

- `/m/:id`에서 채널 1개 구독: `availability`(filter `meeting_id=eq.<id>`), `meetings`(filter `id=eq.<id>`)의 postgres_changes.
- 이벤트 수신 시 해당 행만 로컬 상태에 반영 → 히트맵 재계산.
- Realtime은 RLS를 따르므로 참여자만 이벤트를 받는다.

## 8. 오류 처리

| 상황 | 처리 |
|---|---|
| 저장 실패(네트워크·RLS 거부) | 토스트 "저장하지 못했어요" + 서버 값으로 되돌림 (NFR-05) |
| 확정된 모임에서 칠하기 | 표가 잠금 표시, 클릭 무시 |
| 없는 모임 / 삭제된 모임 | "모임을 찾을 수 없어요" + 목록으로 |
| 세션 만료 | `/login?next=현재경로` |

## 9. 폴더 구조

```
teamplan/
  src/
    lib/supabase.js     클라이언트 생성
    lib/slots.js        순수 로직 (+ slots.test.js)
    pages/Login.jsx · Home.jsx · NewMeeting.jsx · Meeting.jsx
    components/Grid.jsx   (추천 Top 3는 Meeting.jsx 안에 — 20줄 남짓이라 파일 분리 안 함)
    App.jsx · main.jsx
  supabase/schema.sql   테이블·트리거·RLS
  scripts/rls-test.mjs  권한 테스트
  docs/ · prompts/
```

## 10. 구현 중 바꾼 결정

| 날짜 | 바꾼 것 | 이유 | 근거 |
|---|---|---|---|
| 12-18 | `topSlots` 구간 기준: "같은 인원 수" → "같은 사람들" | 테스트를 먼저 쓰다 보니 A(10–11시)·B(11–12시)처럼 인원 수는 1명으로 같아도 사람이 다른 구간이 하나로 합쳐져 명단을 정할 수 없음 | `slots.test.js` "같은 인원 수라도 사람이 바뀌면 다른 구간이다" |
| 12-18 | `countOverlap`에 meeting 인자 추가 | 범위 밖 키를 버리려면(TC-07) 모임 범위가 필요 | TC-07 |
| 12-18 | 모임 SELECT 정책에 `host_id = 나` 추가 | 방 생성 직후 참여 트리거보다 먼저 결과를 읽을 때 방장이 자기 모임을 못 읽는 경우 방지 | `supabase/schema.sql` |
| 12-18 | availability → members 복합 외래키 | "참여자만 칠한다"를 정책이 아닌 구조로 강제 | `supabase/schema.sql` |
| 12-18 | `lib/api.js` 제거 | DB 호출이 화면마다 2–5개뿐이라 한 곳에 모을 이득보다 왔다 갔다 읽는 비용이 큼 | `src/pages/*` |
| 12-18 | 모임 생성 시 id를 브라우저에서 생성(`crypto.randomUUID`) | insert 직후 select 없이 바로 `/m/:id`로 이동 → 참여 트리거와 읽기 정책 순서 문제를 피함 | `NewMeeting.jsx` |
| 12-18 | ~~칸 위에서는 터치 스크롤을 막음~~ → 터치는 탭으로 칠하기, 스크롤 허용 | 처음 결정은 모바일에서 표를 넘길 수 없는 문제를 만듦(재검토 R2-1) | `Grid.jsx`, `06_code_review.md` R2-1 |
| 12-18 | 내 행의 실시간 이벤트 무시, 저장 직렬화 | 저장 메아리·순서 역전이 최신 칠하기를 되돌림(재검토 R1-1·R1-2) | `06_code_review.md` |
| 12-18 | 확정을 구간 1개 → 칸 키 배열로 (CR-03) | 여러 구간 확정 요구. 칠하기와 같은 형식이라 Grid·선택 코드 재사용 | `01_requirements.md` CR-03, `supabase/migrations/003_multi_confirm.sql` |
