import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { WEEKDAYS, STEP, MAX_DAYS, fmt, dayLabel, buildDays, validateMeeting, formFromMeeting, editableFields } from '../lib/slots'

const kstToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) // YYYY-MM-DD
const plusDays = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
const TIMES = Array.from({ length: 1440 / STEP + 1 }, (_, i) => i * STEP)

// /new = 만들기 (FR-02), /m/:id/edit = 수정 (FR-10) — 같은 폼, 같은 검증
export default function MeetingForm({ user }) {
  const { id } = useParams()
  const editing = !!id
  const nav = useNavigate()
  const today = kstToday()
  const [f, setF] = useState(editing ? null : { title: '', type: 'dates', from: today, to: plusDays(today, 6), weekdays: [], start_min: 540, end_min: 1320 })
  const [orig, setOrig] = useState(null) // 수정 중인 원래 모임
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!editing) return
    supabase.from('meetings').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (!data) return setErr('모임을 찾을 수 없어요.')
      setOrig(data)
      setF(formFromMeeting(data))
    })
  }, [editing, id])

  if (editing && !orig) return <p className={err ? 'text-red-600' : 'text-slate-500'}>{err || '불러오는 중…'}</p>
  if (editing && orig.host_id !== user.id) return (
    <div className="space-y-3 text-center"><p>방장만 모임을 수정할 수 있어요.</p><Link className="underline" to={`/m/${id}`}>모임으로</Link></div>
  )

  const can = editing ? editableFields(orig) : { title: true, range: true }
  const v = validateMeeting(f)
  const set = (k, num) => e => setF({ ...f, [k]: num ? +e.target.value : e.target.value })
  const toggleDay = d => setF({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter(x => x !== d) : [...f.weekdays, d] })

  async function submit(e) {
    e.preventDefault()
    if (!v.ok) return
    setBusy(true)
    const fields = { title: f.title.trim(), ...(can.range && { days: buildDays(f), start_min: f.start_min, end_min: f.end_min }) }
    let error, newId
    if (editing) {
      const r = await supabase.from('meetings').update(fields).eq('id', id).select()
      error = r.error || (!r.data?.length && { message: 'denied' }) // RLS 거부는 0행으로 온다
    } else {
      // id를 미리 만들어 insert 직후 select 없이 바로 이동한다
      newId = crypto.randomUUID()
      error = (await supabase.from('meetings').insert({ id: newId, type: f.type, host_id: user.id, ...fields })).error
    }
    setBusy(false)
    if (error) return setErr(editing ? '수정하지 못했어요. 확정된 모임이면 확정을 먼저 취소해 주세요.' : '모임을 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
    nav(`/m/${editing ? id : newId}`)
  }

  const box = 'rounded border border-slate-300 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-400'
  const Err = ({ k }) => v.errors[k] ? <p className="text-sm text-red-600">{v.errors[k]}</p> : null
  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-5 rounded-lg bg-white p-6 shadow">
      <h1 className="text-lg font-semibold">{editing ? '모임 수정' : '새 모임 만들기'}</h1>
      <label className="block space-y-1">
        <span className="text-sm font-medium">제목</span>
        <input className={`${box} w-full`} maxLength={60} placeholder="예: 캡스톤 발표 준비" value={f.title} onChange={set('title')} />
        <Err k="title" />
      </label>

      {!can.range && <p className="rounded bg-amber-50 p-3 text-sm text-amber-900">확정된 모임은 제목만 바꿀 수 있어요. 기간·시간을 바꾸려면 모임 화면에서 확정을 먼저 취소하세요.</p>}

      <fieldset disabled={!can.range} className="space-y-5">
        <div className="space-y-2">
          <span className="text-sm font-medium">어떤 일정인가요?{editing && <span className="ml-2 text-xs text-slate-500">(유형은 바꿀 수 없어요)</span>}</span>
          <div className="flex gap-2">
            {[['dates', '특정 날짜 (한 번)'], ['weekly', '매주 반복 (요일)']].map(([t, label]) => (
              <button type="button" key={t} disabled={editing} onClick={() => setF({ ...f, type: t })}
                className={`flex-1 rounded py-2 disabled:opacity-60 ${f.type === t ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>{label}</button>
            ))}
          </div>
          {f.type === 'dates' ? (
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" className={box} value={f.from} onChange={set('from')} />
              <span>~</span>
              <input type="date" className={box} value={f.to} onChange={set('to')} />
              <span className="text-xs text-slate-500">최대 {MAX_DAYS}일</span>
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
      </fieldset>

      {editing && can.range && <p className="text-xs text-slate-500">기간을 줄여도 팀원이 칠한 기록은 지워지지 않아요. 다시 늘리면 되살아나요.</p>}
      {err && <p className="text-red-600">{err}</p>}
      <div className="flex gap-2">
        {editing && <Link to={`/m/${id}`} className="flex-1 rounded bg-slate-100 py-2 text-center">취소</Link>}
        <button disabled={!v.ok || busy} className="flex-1 rounded bg-emerald-600 py-2 text-white disabled:opacity-40">
          {busy ? '저장 중…' : editing ? '수정 저장' : '모임 만들기'}
        </button>
      </div>
    </form>
  )
}
