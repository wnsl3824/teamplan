# 04. 구현 계획 — 팀플타임

> 공정: 구현 · 입력: `02_design.md`, `03_test_plan.md`
> 단위마다 끝나면 해당 TC 실행 → git 커밋 → prompt_log 기록. 결함은 `05_defects.md`.

| 단위 | 내용 | 완료 기준 | 관련 FR / TC |
|---|---|---|---|
| U1 | Vite+React+Tailwind+router 골격, `.env.example`, `.gitignore` | `npm run dev` 빈 화면 | — |
| U2 | `supabase/schema.sql` (테이블·트리거·RLS) → Supabase SQL Editor 실행 | 테이블 4개, RLS 켜짐 | NFR-01 |
| U3 | `src/lib/slots.js` + `slots.test.js` (TDD) | `npm test` 통과 | FR-02/05/07 · TC-01–10 |
| U4 | 로그인·가입·로그아웃, 보호 라우트, `?next=` 복귀 | TC-17 | FR-01 |
| U5 | 모임 만들기 화면 + 내 모임 목록 | TC-22 | FR-02, 08 |
| U6 | 모임 보드: 참여하기, 표 칠하기(드래그), 저장·되돌림 | TC-18, 19, 23 | FR-03, 04 |
| U7 | 히트맵·명단·실시간 구독 | TC-20 | FR-05 |
| U8 | 추천 Top 3, 확정/취소, 삭제 | TC-21 | FR-06, 07, 09 |
| U9 | `scripts/rls-test.mjs` 권한 테스트 | TC-11–16 거부 확인 | NFR-01 |
| U10 | GitHub push → Vercel 배포, 환경변수 설정, 배포 주소 재확인 | TC-25 | 배포 |
| U11 | README, 보고서용 정리(결함·회고) | 처음 보는 사람이 실행 가능 | — |

**일정(마감 12/20 23:59)**: 12/18 U1–U3 · 12/19 U4–U9 · 12/20 오전 U10, 오후 U11·보고서·ZIP
