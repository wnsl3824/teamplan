import { describe, it, expect } from 'vitest'
import { safeNext } from './safeNext.js'
import { buildDays, buildSlots, countOverlap, topSlots, validateMeeting, formFromMeeting, editableFields, toRanges } from './slots.js'

const base = { title: '발표 준비', type: 'dates', from: '2026-12-22', to: '2026-12-26', weekdays: [], start_min: 540, end_min: 1320 }

describe('validateMeeting (FR-02)', () => {
  it('TC-01 제목 0자·51자는 오류, 50자는 통과', () => {
    expect(validateMeeting({ ...base, title: '  ' }).errors.title).toBeTruthy()
    expect(validateMeeting({ ...base, title: 'a'.repeat(51) }).errors.title).toBeTruthy()
    expect(validateMeeting({ ...base, title: 'a'.repeat(50) }).ok).toBe(true)
  })
  it('TC-02 날짜 범위 31일 통과, 32일 오류, 끝<시작 오류 (CR-01)', () => {
    expect(validateMeeting({ ...base, from: '2026-12-01', to: '2026-12-31' }).ok).toBe(true)
    expect(validateMeeting({ ...base, from: '2026-12-01', to: '2027-01-01' }).errors.days).toBeTruthy()
    expect(validateMeeting({ ...base, from: '2026-12-10', to: '2026-12-09' }).errors.days).toBeTruthy()
  })
  it('TC-03 시작=끝, 시작>끝 오류', () => {
    expect(validateMeeting({ ...base, start_min: 600, end_min: 600 }).errors.time).toBeTruthy()
    expect(validateMeeting({ ...base, start_min: 700, end_min: 600 }).errors.time).toBeTruthy()
  })
  it('TC-04 요일 유형 0개 선택 오류, 1개 통과', () => {
    expect(validateMeeting({ ...base, type: 'weekly', weekdays: [] }).errors.days).toBeTruthy()
    expect(validateMeeting({ ...base, type: 'weekly', weekdays: ['FRI'] }).ok).toBe(true)
  })
})

describe('buildDays / buildSlots', () => {
  it('날짜 범위는 월·연도를 넘어 이어진다', () => {
    expect(buildDays({ type: 'dates', from: '2026-12-30', to: '2027-01-02' }))
      .toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  })
  it('TC-05 23:00–24:00은 23:00, 23:30 두 칸이고 24:00 칸은 없다', () => {
    expect(buildSlots({ days: ['MON'], start_min: 1380, end_min: 1440 })).toEqual([['MON 23:00', 'MON 23:30']])
  })
  it('TC-06 요일은 월→일 순서로 정렬된다', () => {
    expect(buildDays({ type: 'weekly', weekdays: ['WED', 'MON'] })).toEqual(['MON', 'WED'])
  })
})

const m = { days: ['2026-12-22', '2026-12-23'], start_min: 1380, end_min: 1440 } // 23:00–24:00, 이틀

describe('countOverlap (FR-05)', () => {
  it('TC-07 모임 범위 밖 키는 무시한다', () => {
    const o = countOverlap(m, [
      { user_id: 'a', slots: ['2026-12-22 23:00', '2026-12-22 22:30', '2026-12-30 23:00'] },
      { user_id: 'b', slots: ['2026-12-22 23:00'] },
    ])
    expect(o.get('2026-12-22 23:00')).toEqual(['a', 'b'])
    expect(o.has('2026-12-22 22:30')).toBe(false)
    expect(o.has('2026-12-30 23:00')).toBe(false)
  })
})

describe('topSlots (FR-07)', () => {
  it('TC-08 모두 0명이면 빈 배열', () => {
    expect(topSlots(m, countOverlap(m, []))).toEqual([])
  })
  it('TC-09 인원↓ → 길이↓ → 이른 시간 순', () => {
    const mm = { days: ['MON', 'TUE'], start_min: 600, end_min: 780 } // 10:00–13:00
    const o = countOverlap(mm, [
      { user_id: 'a', slots: ['MON 10:00', 'TUE 10:00', 'TUE 10:30', 'TUE 12:00', 'MON 12:30'] },
      { user_id: 'b', slots: ['MON 10:00', 'TUE 12:00', 'MON 12:30'] },
    ])
    const top = topSlots(mm, o)
    // 2명 구간: MON 10:00(30분), MON 12:30(30분), TUE 12:00(30분) → 길이 같음 → 이른 순
    expect(top.map(t => `${t.day} ${t.start}-${t.end} ${t.count}`)).toEqual([
      'MON 600-630 2', 'MON 750-780 2', 'TUE 720-750 2',
    ])
    // n개 잘림 없이 더 요청하면 1명 구간(TUE 10:00–11:00, 60분)이 다음
    expect(topSlots(mm, o, 4)[3]).toMatchObject({ day: 'TUE', start: 600, end: 660, count: 1, users: ['a'] })
  })
  it('TC-10 하루 끝 구간은 다음 날과 이어 붙이지 않는다', () => {
    const o = countOverlap(m, [{ user_id: 'a', slots: ['2026-12-22 23:30', '2026-12-23 23:00'] }])
    expect(topSlots(m, o)).toEqual([
      { day: '2026-12-22', start: 1410, end: 1440, count: 1, users: ['a'] },
      { day: '2026-12-23', start: 1380, end: 1410, count: 1, users: ['a'] },
    ])
  })
  it('같은 인원 수라도 사람이 바뀌면 다른 구간이다', () => {
    const mm = { days: ['MON'], start_min: 600, end_min: 720 }
    const o = countOverlap(mm, [
      { user_id: 'a', slots: ['MON 10:00', 'MON 10:30'] },
      { user_id: 'b', slots: ['MON 11:00', 'MON 11:30'] },
    ])
    expect(topSlots(mm, o).map(t => t.users)).toEqual([['a'], ['b']])
  })
})

describe('safeNext (FR-03 로그인 후 복귀)', () => {
  it('앱 안의 경로만 허용하고 외부 주소는 / 로 바꾼다', () => {
    expect(safeNext('/m/abc')).toBe('/m/abc')
    for (const bad of [null, '', 'https://evil.com', '//evil.com', '/\\evil.com']) expect(safeNext(bad)).toBe('/')
  })
})

describe('모임 수정 (FR-10)', () => {
  it('TC-26 기존 모임 → 폼 → days 왕복이 같다 (날짜·요일)', () => {
    const d = { title: 't', type: 'dates', days: ['2026-12-30', '2026-12-31', '2027-01-01'], start_min: 600, end_min: 720 }
    const w = { title: 't', type: 'weekly', days: ['MON', 'FRI'], start_min: 600, end_min: 720 }
    for (const m of [d, w]) {
      const f = formFromMeeting(m)
      expect(buildDays(f)).toEqual(m.days)
      expect(validateMeeting(f).ok).toBe(true)
    }
  })
  it('TC-26 모집 중이면 전부, 확정되면 제목만 수정 가능', () => {
    expect(editableFields({ status: 'open' })).toEqual({ title: true, range: true })
    expect(editableFields({ status: 'confirmed' })).toEqual({ title: true, range: false })
  })
})

describe('toRanges (FR-06 여러 구간 확정, CR-03)', () => {
  const mm = { days: ['2026-12-21', '2026-12-23'], start_min: 600, end_min: 720 } // 10:00–12:00
  it('TC-29 같은 날 연속 칸은 묶고, 떨어진 칸·다른 날은 나눈다 (순서 무관)', () => {
    expect(toRanges(mm, ['2026-12-23 10:00', '2026-12-21 10:30', '2026-12-21 10:00', '2026-12-21 11:30'])).toEqual([
      { day: '2026-12-21', start: 600, end: 660 },
      { day: '2026-12-21', start: 690, end: 720 },
      { day: '2026-12-23', start: 600, end: 630 },
    ])
  })
  it('TC-29 범위 밖 키는 무시, 빈 배열은 빈 결과', () => {
    expect(toRanges(mm, ['2026-12-21 12:00', '2026-12-22 10:00', 'MON 10:00'])).toEqual([])
    expect(toRanges(mm, [])).toEqual([])
  })
})
