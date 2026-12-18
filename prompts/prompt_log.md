# 프롬프트 기록 — 팀플타임

> 사용 도구: Claude Code (Claude 데스크톱 앱 Code 탭) · Claude Opus 5.5
> 안티그래비티 대신 사용한 이유: (직접 작성)
>
> ⚠️ "나의 판단" 칸은 본인이 직접 작성. 아래 `(직접 작성)` 옆 괄호는 쓸 거리 힌트이니 지우고 본인 말로 쓸 것.

## P01 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1 (기획)
- 프롬프트:
  바이브코딩 기말과제를 할건데 바이브코딩 기말과제 문서를 읽고 어떤걸 만들면 좋을지 추천해주고 기획을 짜고 너가 완벽하게 짤 수 있는 정도가 될떄까지 나한테 부족한 부분이나 좀더 보충해야할 부분을 물어보며 다 기회기 되면 그때 코드를 짜자
  그리고 안에 있는 5~8강 ppt나 pdf는 강의시간때 교수님이 강의자료로 쓰신거야
- 결과 요약: 과제 안내문·5–8강 자료를 읽고 마감(12/20) 경고, 평가 비중(과정 75%) 정리. 후보 A(팀플 일정 보드)·B(AI 퀴즈)·C(칸반) 제안, A 추천.
- 나의 판단: (직접 작성 — 세 후보가 흔하다고 느껴 다른 후보를 요청한 이유)
- 관련 산출물: docs/01_requirements.md §6

## P02 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  A안도 나쁘진 않은데 ABC와 다른 주제없을까 전부 어디선가 한번쯤은 봤던 거라 좀 실용성있는걸로..
  일단 A안은 후보에 넣어두자
- 결과 요약: D(알바 근무기록·급여 계산)·E(동아리 장비 대여)·F(자취 공동생활) 제안, D 추천(경계 테스트가 풍부).
- 나의 판단: (직접 작성)
- 관련 산출물: docs/01_requirements.md §6

## P03 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  A와 D를 합쳐서 만들순없을까
- 결과 요약: "소규모 매장 알바 근무표 + 급여 계산" 결합안 제시, 이틀 일정 대비 범위가 크다는 위험과 Won't 후보 제시.
- 나의 판단: (직접 작성 — 결합안을 버리고 A로 간 이유. 예: 범위·마감)
- 관련 산출물: —

## P04 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  아니다 A안으로 짜고 가자
- 결과 요약: A 확정. 일정 유형(특정 날짜 / 매주 반복 / 둘 다) 질문, 특정 날짜 추천.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/01_requirements.md §1

## P05 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  둘다 지원
- 결과 요약: AI 권고(한 유형)와 다르게 둘 다 지원 결정. AI가 칸 키를 하나의 형식으로 통일해 비용을 줄이는 방안 제시.
- 나의 판단: (직접 작성 — AI 추천을 거절하고 둘 다 지원한 이유)
- 관련 산출물: docs/01_requirements.md §6, docs/02_design.md §3

## P06 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  로그인 + 초대 링크
- 결과 요약: 이메일 로그인 + 링크 참여, 권한(내 칸만, 확정·삭제는 방장만) 확정. FR-01~09와 Won't 초안 제시.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/01_requirements.md §3, §5

## P07 · 2026-12-18 · 요구 분석
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  이대로 좋아
- 결과 요약: FR 목록 확정. 기술 스택(React+Vite+Tailwind, Supabase, Vercel) 제시, 계정 준비 질문.
- 나의 판단: (직접 작성 — FR-07·09를 남겨 둔 이유)
- 관련 산출물: docs/01_requirements.md §3

## P08 · 2026-12-18 · 배포 준비
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  깃허브만 있어 나머지 두개 계정만들고 진행할까?
  (이후 Supabase Email 설정 화면 캡처 2회 + "??" / "껏어")
- 결과 요약: Supabase(서울 리전)·Vercel 가입 안내, Confirm email 끄기 위치 안내(UI 변경으로 1회 위치 정정).
- 나의 판단: (직접 작성 — 이메일 인증을 끈 이유: 무료 발송 한도)
- 관련 산출물: docs/01_requirements.md §5 (Won't: 이메일 인증)

## P09 · 2026-12-18 · 설계
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  껏어 이제 설계초안보여줘
- 결과 요약: 라우트 4개, 테이블 4개, RLS 권한 표, 상태 전이 표, 순수 함수 3개, 테스트 방향 제시. "확정 후 잠금"을 UI에서 DB 정책으로 옮긴 결정 포함.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/02_design.md

## P10 · 2026-12-18 · 설계
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  설계 확정
- 결과 요약: docs/01_requirements.md, 02_design.md, 03_test_plan.md(FR→TC 추적), 이 기록 초안, 구현 계획 작성.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/01–03, docs/04_impl_plan.md

## P11 · 2026-12-18 · 구현
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  구현 시작
- 결과 요약: U1 골격(Vite+React+Tailwind), U3 slots.js를 테스트 먼저 작성(TDD, 12개 통과), U2 schema.sql(테이블·트리거·RLS·Realtime). topSlots 기준을 "같은 사람들"로 바꾼 결정 기록.
- 나의 판단: (직접 작성 — topSlots 기준 변경에 동의하는지, schema.sql을 읽고 확인한 점)
- 관련 산출물: src/lib/slots.js, src/lib/slots.test.js, supabase/schema.sql, docs/02_design.md §10

## P12 · 2026-12-18 · 구현
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  (Supabase 데이터 API 화면 캡처 첨부) / 확인해봐 / 확인해봐 / 확인해봐
- 결과 요약: .env.local 점검(URL 예시값 남음 지적 → 수정 후 재확인). 연결 시 `42501 permission denied` 발견 → 원인: 새 프로젝트는 테이블 자동 GRANT 없음(D-01). GRANT 추가 후 DB 흐름 스모크 테스트(확정 후 칠하기 거부, 비로그인 거부) 통과.
- 나의 판단: (직접 작성 — GRANT 구문을 직접 SQL Editor에서 실행하며 확인한 점)
- 관련 산출물: supabase/schema.sql, docs/05_defects.md D-01

## P13 · 2026-12-18 · 구현 · 테스트
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1 (P12 이어서, AI가 자체 진행)
- 프롬프트: (사용자 추가 프롬프트 없음 — P11 "구현 시작" 범위 안에서 U4–U9 진행)
- 결과 요약: 로그인·목록·모임 만들기·모임 보드(칠하기·히트맵·실시간·추천·확정·삭제) 구현. 내장 브라우저로 TC-17·19·20·21 확인 중 D-02(드래그 저장 값 되돌아감) 발견·수정. 권한 테스트 스크립트로 TC-11–16 전부 통과.
- 나의 판단: (직접 작성 — 화면을 직접 써 보고 고칠 점)
- 관련 산출물: src/, scripts/rls-test.mjs, docs/03_test_plan.md, docs/05_defects.md D-02

## P14 · 2026-12-18 · 테스트
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  다 하고 나서 코드 재확인 두번 더 해보고 최적화 하고 잘못된 부분 그 과정에서 무엇을 어떻게 고치고 수정했는지 따로 md파일로 보고해줘.
- 결과 요약: GitHub CLI가 없어 배포는 뒤로 미루고 재검토 2회 진행. 1차(정확성·보안) 7건 수정, 2차(최적화·경계) 3건 수정·1건 검증·4건은 이유를 적고 보류. 모바일 스크롤 불가(R2-1)가 가장 큰 발견. 회귀 테스트 전부 통과.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/06_code_review.md, src/pages/Meeting.jsx, src/components/Grid.jsx, src/lib/safeNext.js, supabase/schema.sql

## P15 · 2026-12-18 · 배포 · 회고
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  https://github.com/wnsl3824/teamplan
  (이후) https://teamplan-smoky.vercel.app
- 결과 요약: 비공개 저장소에 push(키 파일 제외 확인). Vercel 배포 안내 → 배포 주소에서 초대 링크 리다이렉트·SPA 새로고침·콘솔 오류 없음 확인. R1-6 제약 미적용 발견(확인 방식 실수로 테스트 데이터 덮어씀 → 정리, 06에 기록). README 작성.
- 나의 판단: (직접 작성)
- 관련 산출물: README.md, docs/03_test_plan.md TC-25, docs/06_code_review.md

## P16 · 2026-12-18 · 요구 분석 (요구 변경)
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  그전에 직접 테스트해보니 수정기능을 추가해서 이미만들어진 모임일정의 기간이나 모임이름등을 수정이 가능하면 좋을것 같다. 그리고 기간은 최대 31까지 가능하게 해줘.
- 결과 요약: AI가 코드 전에 변경 설계를 제시 — 유형 변경 불가, 기간 축소 시 기록 보존, 확정된 모임은 제목만 수정, 칸 상한 1488로 상향.
- 나의 판단: (직접 작성 — 직접 써 보고 이 기능이 필요하다고 느낀 상황)
- 관련 산출물: docs/01_requirements.md §8 CR-01·CR-02

## P17 · 2026-12-18 · 설계 · 구현 · 테스트
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  그렇게 진행
- 결과 요약: 요구·설계·테스트 문서 먼저 수정(FR-10, 상태 전이 3줄, TC-26–28) → 테스트 먼저(TC-02 31일, TC-26) → 만들기 폼을 만들기/수정 공용 `MeetingForm.jsx`로 변경 → 권한 테스트 TC-27 추가. 로컬에서 TC-28과 실시간 수정 반영 확인. 31일 DB 제약은 사용자 SQL 실행 필요.
- 나의 판단: (직접 작성)
- 관련 산출물: src/pages/MeetingForm.jsx, src/lib/slots.js, scripts/rls-test.mjs, supabase/schema.sql

## P18 · 2026-12-18 · 요구 분석 (요구 변경)
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  시간확정을 하게되면 한번의 드래그만 되게 되어 있는데 여러 곳을 확정 가능하게 만들어줘
- 결과 요약: AI가 코드 전에 변경 설계 제시 — 확정 선택을 칠하기와 같은 조작으로, 저장을 칸 키 배열(confirmed text[])로, 확정 변경 버튼 추가. "확정 칸은 모임 범위 안" DB 체크를 잃는 트레이드오프를 명시.
- 나의 판단: (직접 작성)
- 관련 산출물: docs/01_requirements.md CR-03

## P19 · 2026-12-18 · 설계 · 구현 · 테스트
- 도구 · 모델 · 대화 창: Claude Code · Claude Opus 5.5 · 대화 1
- 프롬프트:
  그렇게 진행
- 결과 요약: 문서 먼저(FR-06·07 AC, 상태 전이 "확정 변경", TC-12·21 수정, TC-29) → `toRanges` 테스트 먼저 → 스키마·마이그레이션(003) → 확정 UI 변경 → 권한 테스트에 "확정인데 칸 0개 거부" 추가.
- 나의 판단: (직접 작성)
- 관련 산출물: src/lib/slots.js toRanges, supabase/migrations/003_multi_confirm.sql, src/pages/Meeting.jsx, src/components/Grid.jsx
