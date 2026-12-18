import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { WEEKDAYS, STEP, fmt, dayLabel, buildDays, validateMeeting } from '../lib/slots'

const kstToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) // YYYY-MM-DD
const plusDays = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
const TIMES = Array.from({ length: 1440 / STEP + 1 }, (_, i) => i * STEP)

export default function NewMeeting({ user }) {
  const nav = useNavigate()
  const today = kstToday()
  const [f, setF] = useState({ title: '', type: 'dates', from: today, to: plusDays(today, 6), weekdays: [], start_min: 540, end_min: 1320 })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const v = validateMeeting(f)
  const set = (k, num) => e => setF({ ...f, [k]: num ? +e.target.value : e.target.value })
  const toggleDay = d => setF({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter(x => x !== d) : [...f.weekdays, d] })

  async function submit(e) {
    e.preventDefault()
    if (!v.ok) return
    setBusy(true)
    // id를 미리 만들어 insert 직후 select 없이 바로 이동한다
    const id = crypto.randomUUID()
    const { error } = await supabase.from('meetings').insert({
      id, title: f.title.trim(), type: f.type, days: buildDays(f), start_min: f.start_min, end_min: f.end_min, host_id: user.id,
    })
    setBusy(false)
    if (error) return setErr('모임을 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
    nav(`/m/${id}`)
  }

  const box = 'rounded border border-slate-300 px-3 py-2'
  const Err = ({ k }) => v.errors[k] ? <p className="text-sm text-red-600">{v.errors[k]}</p> : null
  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-5 rounded-lg bg-white p-6 shadow">
      <h1 className="text-lg font-semibold">새 모임 만들기</h1>
      <label className="block space-y-1">
        <span className="text-sm font-medium">제목</span>
        <input className={`${box} w-full`} maxLength={60} placeholder="예: 캡스톤 발표 준비" value={f.title} onChange={set('title')} />
        <Err k="title" />
      </label>

      <div className="space-y-2">
        <span className="text-sm font-medium">어떤 일정인가요?</span>
        <div className="flex gap-2">
          {[['dates', '특정 날짜 (한 번)'], ['weekly', '매주 반복 (요일)']].map(([t, label]) => (
            <button type="button" key={t} onClick={() => setF({ ...f, type: t })}
              className={`flex-1 rounded py-2 ${f.type === t ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>{label}</button>
          ))}
        </div>
        {f.type === 'dates' ? (
          <div className="flex items-center gap-2">
            <input type="date" className={box} value={f.from} onChange={set('from')} />
            <span>~</span>
            <input type="date" className={box} value={f.to} onChange={set('to')} />
          </div>
        ) : (
          <div className="flex gap-1">
            {WEEKDAYS.map(d => (
              <button type="button" key={d} onClick={() => toggleDay(d)}
                className={`h-10 w-10 rounded-full ${f.weekdays.includes(d) ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>{dayLabel(d)}</button>
            ))}
          </div>
        )}
        <Err k="days" />
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium">하루 중 시간대 (30분 단위)</span>
        <div className="flex items-center gap-2">
          <select className={box} value={f.start_min} onChange={set('start_min', true)}>
            {TIMES.slice(0, -1).map(t => <option key={t} value={t}>{fmt(t)}</option>)}
          </select>
          <span>~</span>
          <select className={box} value={f.end_min} onChange={set('end_min', true)}>
            {TIMES.slice(1).map(t => <option key={t} value={t}>{fmt(t)}</option>)}
          </select>
        </div>
        <Err k="time" />
      </div>

      {err && <p className="text-red-600">{err}</p>}
      <button disabled={!v.ok || busy} className="w-full rounded bg-emerald-600 py-2 text-white disabled:opacity-40">
        {busy ? '만드는 중…' : '모임 만들기'}
      </button>
    </form>
  )
}
