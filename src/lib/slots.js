// 칸 키 = "<day> <HH:MM>"  day: 'YYYY-MM-DD'(dates) | 'MON'..'SUN'(weekly)  → 02_design.md §3
export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const KO = { MON: '월', TUE: '화', WED: '수', THU: '목', FRI: '금', SAT: '토', SUN: '일' }
export const STEP = 30
export const MAX_DAYS = 31 // CR-01 (이전 14)

const pad = n => String(n).padStart(2, '0')
export const fmt = min => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
export const slotKey = (day, min) => `${day} ${fmt(min)}`

// UTC로 계산해 브라우저 시간대와 무관하게 날짜를 센다
const toUTC = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
const dayCount = (from, to) => Math.round((toUTC(to) - toUTC(from)) / 86400000) + 1

export function buildDays({ type, from, to, weekdays = [] }) {
  if (type === 'weekly') return WEEKDAYS.filter(d => weekdays.includes(d))
  const n = dayCount(from, to)
  return Array.from({ length: Math.max(n, 0) }, (_, i) => new Date(toUTC(from) + i * 86400000).toISOString().slice(0, 10))
}

export function times({ start_min, end_min }) {
  const out = []
  for (let t = start_min; t < end_min; t += STEP) out.push(t)
  return out
}

export function buildSlots(meeting) {
  return meeting.days.map(d => times(meeting).map(t => slotKey(d, t)))
}

export function dayLabel(day) {
  if (KO[day]) return KO[day]
  const w = WEEKDAYS[(new Date(toUTC(day)).getUTCDay() + 6) % 7]
  return `${+day.slice(5, 7)}/${+day.slice(8, 10)}(${KO[w]})`
}

// Map<칸 키, user_id[]> — 모임 범위 밖 키는 버린다
export function countOverlap(meeting, availabilities) {
  const map = new Map(buildSlots(meeting).flat().map(k => [k, []]))
  for (const { user_id, slots } of availabilities)
    for (const k of slots) map.get(k)?.push(user_id)
  return map
}

// 하루 안에서 "같은 사람들"이 이어지는 구간. 인원↓ → 길이↓ → 날짜·시각↑
export function topSlots(meeting, overlap, n = 3) {
  const runs = []
  meeting.days.forEach((day, di) => {
    let cur = null
    for (const t of times(meeting)) {
      const users = overlap.get(slotKey(day, t)) ?? []
      const id = [...users].sort().join(',')
      if (cur && cur.id === id) { cur.end = t + STEP; continue }
      if (cur?.users.length) runs.push(cur)
      cur = { di, id, day, start: t, end: t + STEP, users: [...users].sort() }
    }
    if (cur?.users.length) runs.push(cur)
  })
  return runs
    .sort((a, b) => b.users.length - a.users.length || (b.end - b.start) - (a.end - a.start) || a.di - b.di || a.start - b.start)
    .slice(0, n)
    .map(({ day, start, end, users }) => ({ day, start, end, count: users.length, users }))
}

// FR-02 인수 기준
export function validateMeeting(f) {
  const errors = {}
  const title = (f.title ?? '').trim()
  if (title.length < 1 || title.length > 50) errors.title = '제목은 1–50자로 입력해 주세요.'
  if (f.type === 'weekly') {
    if (!f.weekdays?.length) errors.days = '요일을 하나 이상 골라 주세요.'
  } else if (!f.from || !f.to) {
    errors.days = '날짜 범위를 골라 주세요.'
  } else {
    const n = dayCount(f.from, f.to)
    if (n < 1) errors.days = '끝 날짜가 시작 날짜보다 빠를 수 없어요.'
    else if (n > MAX_DAYS) errors.days = `날짜 범위는 최대 ${MAX_DAYS}일이에요.`
  }
  if (!(f.start_min < f.end_min)) errors.time = '끝 시각은 시작 시각보다 늦어야 해요.'
  return { ok: Object.keys(errors).length === 0, errors }
}

// FR-10: 기존 모임을 폼 값으로 (만들기 폼 재사용)
export function formFromMeeting(m) {
  const dates = m.type === 'dates'
  return {
    title: m.title, type: m.type, start_min: m.start_min, end_min: m.end_min,
    from: dates ? m.days[0] : '', to: dates ? m.days.at(-1) : '', weekdays: dates ? [] : m.days,
  }
}

// 확정된 모임은 기간·시간을 바꾸면 확정 구간이 범위 밖이 될 수 있어 제목만 허용
export const editableFields = m => ({ title: true, range: m.status === 'open' })

// CR-03: 칸 키 배열 → 같은 날 연속 칸을 묶은 구간들. 모임 범위 밖 키는 버린다
export function toRanges(meeting, keys) {
  const set = new Set(keys)
  const out = []
  for (const day of meeting.days) {
    let cur = null
    for (const t of times(meeting)) {
      if (!set.has(slotKey(day, t))) { cur = null; continue }
      if (cur) cur.end = t + STEP
      else out.push(cur = { day, start: t, end: t + STEP })
    }
  }
  return out
}
