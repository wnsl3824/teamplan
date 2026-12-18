// 권한 테스트 (03_test_plan.md TC-11–16) — 실행: npm run rls-test
// 테스트 전용 가짜 계정(@teamplan.test)을 쓰고, 끝나면 만든 모임을 지운다.
import { createClient } from '@supabase/supabase-js'

const URL = process.env.VITE_SUPABASE_URL, KEY = process.env.VITE_SUPABASE_ANON_KEY
const PW = 'probe-pass-1234' // 테스트 전용 비밀번호
const client = () => createClient(URL, KEY, { auth: { persistSession: false } })

async function login(email, nickname) {
  const sb = client()
  await sb.auth.signUp({ email, password: PW, options: { data: { nickname } } }) // 이미 있으면 무시
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PW })
  if (error) throw new Error(`${email} 로그인 실패: ${error.message}`)
  return { sb, id: data.user.id }
}

let fail = 0
function check(tc, desc, ok, detail) {
  console.log(`${ok ? '✅' : '❌'} ${tc} ${desc}${detail ? ` — ${detail}` : ''}`)
  if (!ok) fail++
}
const denied = r => !!r.error || (Array.isArray(r.data) && r.data.length === 0)
const why = r => r.error ? r.error.code ?? r.error.message : `${r.data?.length ?? 0}행`

const A = await login('probe@teamplan.test', '프로브')     // 방장
const B = await login('probe2@teamplan.test', '프로브2')   // 참여자
const C = await login('probe3@teamplan.test', '프로브3')   // 비참여자
const anon = client()

const mid = crypto.randomUUID()
let r = await A.sb.from('meetings').insert({ id: mid, title: '권한 테스트', type: 'weekly', days: ['MON'], start_min: 600, end_min: 720, host_id: A.id })
check('준비', 'A가 모임 생성', !r.error, r.error?.message)
r = await B.sb.from('members').insert({ meeting_id: mid, user_id: B.id })
check('준비', 'B가 링크로 참여', !r.error, r.error?.message)
r = await A.sb.from('availability').upsert({ meeting_id: mid, user_id: A.id, slots: ['MON 10:00'] }).select()
check('정상', 'A가 자기 칸 칠하기', !r.error, why(r))
r = await B.sb.from('availability').select('user_id').eq('meeting_id', mid)
check('정상', 'B가 같은 모임 칸 읽기', r.data?.length === 1, why(r))

// TC-11 남의 칸 수정
r = await B.sb.from('availability').update({ slots: [] }).eq('meeting_id', mid).eq('user_id', A.id).select()
check('TC-11', 'B가 A의 칸 수정 → 거부', denied(r), why(r))
r = await B.sb.from('availability').upsert({ meeting_id: mid, user_id: A.id, slots: [] }).select()
check('TC-11', 'B가 A 이름으로 upsert → 거부', denied(r), why(r))

// TC-12 참여자가 확정
r = await B.sb.from('meetings').update({ status: 'confirmed', confirmed: ['MON 10:00', 'MON 11:00'] }).eq('id', mid).select()
check('TC-12', 'B(참여자)가 확정 → 거부', denied(r), why(r))

// TC-14 비참여자 읽기
r = await C.sb.from('meetings').select('*').eq('id', mid)
check('TC-14', 'C(비참여자)가 모임 읽기 → 0행', denied(r), why(r))
r = await C.sb.from('availability').select('*').eq('meeting_id', mid)
check('TC-14', 'C(비참여자)가 칸 읽기 → 0행', denied(r), why(r))

// TC-15 참여자가 삭제
r = await B.sb.from('meetings').delete().eq('id', mid).select()
check('TC-15', 'B(참여자)가 모임 삭제 → 거부', denied(r), why(r))

// TC-27 참여자가 수정 (FR-10)
r = await B.sb.from('meetings').update({ title: '남이 바꾼 제목' }).eq('id', mid).select()
check('TC-27', 'B(참여자)가 제목 수정 → 거부', denied(r), why(r))
r = await A.sb.from('meetings').update({ title: '권한 테스트(수정됨)', days: ['MON', 'TUE'] }).eq('id', mid).select()
check('정상', 'A(방장)가 제목·요일 수정', r.data?.length === 1, why(r))

// TC-16 비로그인
r = await anon.from('meetings').select('*')
check('TC-16', '비로그인이 모임 읽기 → 거부', denied(r), why(r))

// TC-13 확정 후 칠하기
r = await A.sb.from('meetings').update({ status: 'confirmed', confirmed: ['MON 10:00', 'MON 11:00'] }).eq('id', mid).select()
check('정상', 'A(방장)가 확정', r.data?.length === 1, why(r))
r = await A.sb.from('meetings').update({ status: 'confirmed', confirmed: [] }).eq('id', mid).select()
check('DB', '확정됨인데 확정 칸 0개 → 거부', denied(r), why(r))
r = await A.sb.from('availability').upsert({ meeting_id: mid, user_id: A.id, slots: [] }).select()
check('TC-13', '확정 후 방장도 칠하기 → 거부', denied(r), why(r))
r = await B.sb.from('availability').upsert({ meeting_id: mid, user_id: B.id, slots: ['MON 11:00'] }).select()
check('TC-13', '확정 후 참여자 칠하기 → 거부', denied(r), why(r))

r = await A.sb.from('meetings').delete().eq('id', mid).select()
check('정리', 'A(방장)가 모임 삭제', r.data?.length === 1, why(r))

console.log(fail ? `\n실패 ${fail}건` : '\n모든 권한 테스트 통과')
process.exit(fail ? 1 : 0)
