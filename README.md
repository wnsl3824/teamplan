# 팀플타임

팀플 조원들이 각자 가능한 시간을 칠하면, 겹치는 시간과 추천 시간을 실시간으로 보여주고 방장이 확정하는 일정 맞추기 서비스.

- 배포 URL: https://teamplan-smoky.vercel.app
- 산출물: [`docs/`](docs/) · 프롬프트 기록: [`prompts/prompt_log.md`](prompts/prompt_log.md)

| 문서 | 내용 |
|---|---|
| [01_requirements.md](docs/01_requirements.md) | 사용자·문제, FR-01–10과 인수 기준, Won't, 요구 변경 기록(CR) |
| [02_design.md](docs/02_design.md) | 화면·데이터·권한(RLS)·상태 전이·핵심 로직, 구현 중 바꾼 결정 |
| [03_test_plan.md](docs/03_test_plan.md) | TC-01–28과 FR 추적 매트릭스, 결과 |
| [04_impl_plan.md](docs/04_impl_plan.md) | 구현 단위 U1–U11 |
| [05_defects.md](docs/05_defects.md) | 결함 기록(원인 공정·재발 방지) |
| [06_code_review.md](docs/06_code_review.md) | 코드 재검토 2회 결과와 수정 내역 |

## 주요 기능

- **FR-01** 이메일·비밀번호 회원가입(닉네임) / 로그인 / 로그아웃
- **FR-02** 모임 만들기: 특정 날짜(최대 31일) 또는 매주 반복(요일), 하루 시간대, 30분 칸
- **FR-03** 초대 링크로 참여 (비로그인 시 로그인 후 그 모임으로 복귀)
- **FR-04·05** 내 시간 칠하기(마우스 드래그 / 모바일 탭) + 겹침 히트맵 실시간 반영, 칸별 가능자 명단
- **FR-06·07** 추천 시간 Top 3, 방장 확정·취소(확정 후 칠하기는 DB가 거부)
- **FR-08·09** 내 모임 목록, 방장만 삭제
- **FR-10** 방장이 모임 수정 (제목·기간·시간대, 확정된 모임은 제목만)

## 실행 방법

필요: Node.js 20 이상, Supabase 무료 프로젝트 1개

1. 압축을 풀고 프로젝트 폴더로 이동: `cd teamplan`
2. `npm install`
3. Supabase 대시보드에서
   - **SQL Editor**에 [`supabase/schema.sql`](supabase/schema.sql) 전체를 붙여넣고 Run (테이블·트리거·RLS·실시간 설정)
   - **Authentication → Sign In / Providers**에서 **Confirm email** 끄기 (테스트 계정 여러 개를 메일 인증 없이 만들기 위함)
4. `.env.example`을 `.env.local`로 복사하고 값 입력 (Project URL, publishable/anon 키 — 값 자체는 저장소에 없음)
5. `npm run dev` → http://localhost:5173

## 테스트

```bash
npm test            # 핵심 로직 단위 테스트 (TC-01–10 + safeNext)
npm run rls-test    # 권한 테스트 (TC-11–16): 테스트 전용 계정 3개로 거부 동작 확인
```

`rls-test`는 `@teamplan.test`(실제로 없는 도메인) 테스트 계정을 만들거나 재사용하고, 끝나면 만든 모임을 지웁니다.

## 기술 스택

React 19 · Vite · Tailwind CSS 4 · React Router · Supabase (Auth, Postgres, RLS, Realtime) · Vercel · Vitest

## 출처 · 라이선스

외부 코드·이미지·글꼴을 가져다 쓰지 않았습니다. 사용한 오픈소스 라이브러리(React, Vite, Tailwind CSS, React Router, supabase-js, Vitest)는 모두 MIT 라이선스입니다.
