import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { fmt, dayLabel, countOverlap, topSlots, toRanges, slotKey, times } from '../lib/slots'
import Grid from '../components/Grid'

const rangeText = r => `${dayLabel(r.day)} ${fmt(r.start)}–${fmt(r.end)}`
const toggled = (set, key, add) => {
  if (set.has(key) === add) return set
  const s = new Set(set)
  add ? s.add(key) : s.delete(key)
  return s
}

export default function Meeting({ user }) {
  const { id } = useParams()
  const nav = useNavigate()
  const me = user.id
  const [state, setState] = useState('loading') // loading | join | notfound | ready
  const [meeting, setMeeting] = useState(null)
  const [members, setMembers] = useState([]) // [{ user_id, nickname }]
  const [avail, setAvail] = useState({}) // user_id → slots[] (서버 값)
  const [mine, setMine] = useState(new Set()) // 내가 칠하는 중인 값
  const [focus, setFocus] = useState(null)
  const [confirmMode, setConfirmMode] = useState(false)
  const [sel, setSel] = useState(null) // 확정 모드에서 고른 칸 키 Set (CR-03: 여러 구간)
  const [toast, setToast] = useState('')
  const drag = useRef(null)
  const mineRef = useRef(mine)
  // 저장 시점에 렌더링을 기다리지 않고 최신 값을 읽도록 ref와 state를 함께 바꾼다
  const setMineNow = s => { mineRef.current = s; setMine(s) }

  const toastTimer = useRef()
  const flash = msg => { clearTimeout(toastTimer.current); setToast(msg); toastTimer.current = setTimeout(() => setToast(''), 3000) }
  const saveChain = useRef(Promise.resolve()) // 저장을 순서대로 보내 늦게 도착한 이전 저장이 최신 값을 덮지 않게 한다
  const wasReady = useRef(false)

  // resetMine=false: 다른 사람이 참여했을 때처럼 내 칠하기 중인 값을 건드리면 안 되는 새로고침
  const load = useCallback(async (resetMine = true) => {
    const { data: m, error } = await supabase.from('meetings').select('*').eq('id', id).maybeSingle()
    if (error) return setState('notfound') // 잘못된 id 형식 등
    // 아직 참여 전이라 RLS가 숨김(또는 없는 모임). 보고 있던 모임이 안 보이면 삭제된 것
    if (!m) return setState(wasReady.current ? 'notfound' : 'join')
    wasReady.current = true
    const [mem, av] = await Promise.all([
      supabase.from('members').select('user_id, profiles(nickname)').eq('meeting_id', id).order('joined_at'),
      supabase.from('availability').select('user_id, slots').eq('meeting_id', id),
    ])
    const map = Object.fromEntries((av.data ?? []).map(a => [a.user_id, a.slots]))
    setMeeting(m)
    setMembers((mem.data ?? []).map(x => ({ user_id: x.user_id, nickname: x.profiles?.nickname ?? '?' })))
    setAvail(map)
    if (resetMine && !drag.current) setMineNow(new Set(map[me] ?? []))
    setState('ready')
  }, [id, me])

  useEffect(() => { load() }, [load])

  // 실시간 (FR-05, FR-06) — RLS를 따르므로 참여자만 이벤트를 받는다
  useEffect(() => {
    if (state !== 'ready') return
    const ch = supabase.channel(`meeting-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'availability', filter: `meeting_id=eq.${id}` }, p => {
        const row = p.new
        if (!row?.user_id) return
        // 내 행의 실시간 이벤트는 내가 보낸 저장의 메아리라 무시한다. 순서가 늦게 오면 최신 칠하기를 되돌리기 때문
        if (row.user_id !== me) setAvail(a => ({ ...a, [row.user_id]: row.slots }))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'members', filter: `meeting_id=eq.${id}` }, () => load(false))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'meetings', filter: `id=eq.${id}` }, p => setMeeting(p.new))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [state, id, me, load])

  async function join() {
    const { error } = await supabase.from('members').insert({ meeting_id: id, user_id: me })
    if (error && error.code !== '23505') { // 23505 = 이미 참여
      if (error.code === '23503') return setState('notfound') // 없는 모임
      return flash('참여하지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
    load()
  }

  // ── 칠하기 (FR-04) / 확정 구간 선택 (FR-06) ──
  const locked = meeting?.status === 'confirmed'
  const isHost = meeting?.host_id === me

  function onDown({ key, touch }) {
    // 터치는 손을 뗄 때(탭) 처리한다. 스크롤로 바뀌면 pointercancel이 와서 버린다
    if (touch) {
      if (locked && !confirmMode) return flash('확정된 모임이라 칠할 수 없어요.')
      drag.current = { tap: key, confirm: confirmMode }
      return
    }
    if (confirmMode) {
      // 확정 선택도 칠하기처럼: 누른 칸의 반대 상태로 드래그한 칸을 더하거나 뺀다
      const add = !sel.has(key)
      drag.current = { confirm: true, add }
      return setSel(s => toggled(s, key, add))
    }
    if (locked) return flash('확정된 모임이라 칠할 수 없어요.')
    const add = !mineRef.current.has(key)
    drag.current = { add }
    setMineNow(toggled(mineRef.current, key, add))
  }

  function onMove({ key }) {
    const d = drag.current
    if (!d || d.tap) return
    if (d.confirm) return setSel(s => toggled(s, key, d.add))
    setMineNow(toggled(mineRef.current, key, d.add))
  }

  useEffect(() => {
    async function up(e) {
      const d = drag.current
      drag.current = null
      if (!d) return
      if (d.tap) {
        if (e.type === 'pointercancel') return // 탭이 아니라 스크롤이었음
        if (d.confirm) return setSel(s => toggled(s, d.tap, !s.has(d.tap)))
        setMineNow(toggled(mineRef.current, d.tap, !mineRef.current.has(d.tap)))
      } else if (d.confirm) return
      const slots = [...mineRef.current].sort()
      saveChain.current = saveChain.current.then(async () => {
        const { error } = await supabase.from('availability')
          .upsert({ meeting_id: id, user_id: me, slots, updated_at: new Date().toISOString() })
        if (error) { flash('저장하지 못했어요. 서버 값으로 되돌렸어요.'); await load() } // NFR-05
        else setAvail(a => ({ ...a, [me]: slots }))
      })
    }
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  }, [id, me, load])

  async function updateMeeting(patch, okMsg) {
    const { data, error } = await supabase.from('meetings').update(patch).eq('id', id).select()
    if (error || !data?.length) return flash('변경하지 못했어요.')
    setMeeting(data[0])
    setConfirmMode(false)
    setSel(null)
    flash(okMsg)
  }
  function confirm() {
    const inRange = new Set(meeting.days.flatMap(d => times(meeting).map(t => slotKey(d, t))))
    const keys = [...sel].filter(k => inRange.has(k)).sort()
    if (!keys.length) return flash('확정할 시간을 골라 주세요.')
    updateMeeting({ status: 'confirmed', confirmed: keys }, locked ? '확정 시간을 바꿨어요.' : '시간을 확정했어요.')
  }
  const unconfirm = () => updateMeeting({ status: 'open', confirmed: [] }, '확정을 취소했어요.')
  const startConfirm = () => { setConfirmMode(true); setSel(new Set(locked ? meeting.confirmed : [])) }
  const stopConfirm = () => { setConfirmMode(false); setSel(null) }
  // 추천 카드 → 그 구간을 선택에 더한다
  const addRange = r => {
    const keys = times({ start_min: r.start, end_min: r.end }).map(t => slotKey(r.day, t))
    setSel(s => new Set([...(confirmMode ? s : locked ? meeting.confirmed : []), ...keys]))
    setConfirmMode(true)
  }

  async function remove() {
    if (!window.confirm('모임을 삭제할까요? 모든 참여자의 기록이 함께 사라지고 되돌릴 수 없어요.')) return
    const { data, error } = await supabase.from('meetings').delete().eq('id', id).select()
    if (error || !data?.length) return flash('삭제하지 못했어요.')
    nav('/')
  }

  async function copyLink() {
    await navigator.clipboard.writeText(`${location.origin}/m/${id}`)
    flash('초대 링크를 복사했어요. 단톡에 붙여넣으세요.')
  }

  // 겹침·추천은 칸이나 참여자가 바뀔 때만 다시 계산한다 (토스트·포커스 변경 때는 재사용)
  const { overlap, top } = useMemo(() => {
    if (!meeting) return { overlap: new Map(), top: [] }
    const all = members.map(m => ({ user_id: m.user_id, slots: m.user_id === me ? [...mine] : (avail[m.user_id] ?? []) }))
    const overlap = countOverlap(meeting, all)
    return { overlap, top: topSlots(meeting, overlap) }
  }, [meeting, members, avail, mine, me])

  // ── 화면 ──
  const Toast = () => toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded bg-slate-800 px-4 py-2 text-sm text-white shadow">{toast}</div>

  if (state === 'loading') return <p className="text-slate-500">불러오는 중…</p>
  if (state === 'notfound') return (
    <div className="space-y-3 text-center"><p>모임을 찾을 수 없어요. 삭제됐거나 링크가 잘못됐어요.</p><Link className="underline" to="/">내 모임으로</Link></div>
  )
  if (state === 'join') return (
    <div className="mx-auto max-w-sm space-y-4 rounded-lg bg-white p-6 text-center shadow">
      <p>초대받은 모임에 참여하시겠어요?</p>
      <button onClick={join} className="w-full rounded bg-emerald-600 py-2 text-white">참여하기</button>
      <Toast />
    </div>
  )

  const name = uid => members.find(m => m.user_id === uid)?.nickname ?? '?'
  const rangesText = keys => toRanges(meeting, keys).map(rangeText).join(', ')
  const focusUsers = focus ? overlap.get(focus) ?? [] : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{meeting.title}</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <button onClick={copyLink} className="rounded bg-slate-200 px-3 py-1">초대 링크 복사</button>
          {isHost && (
            <button onClick={confirmMode ? stopConfirm : startConfirm}
              className={`rounded px-3 py-1 ${confirmMode ? 'bg-amber-500 text-white' : 'bg-amber-100'}`}>
              {confirmMode ? (locked ? '변경 그만두기' : '확정 모드 끄기') : (locked ? '확정 변경' : '시간 확정하기')}
            </button>
          )}
          {isHost && locked && !confirmMode && <button onClick={unconfirm} className="rounded bg-amber-100 px-3 py-1">확정 취소</button>}
          {isHost && <Link to={`/m/${id}/edit`} className="rounded bg-slate-200 px-3 py-1">수정</Link>}
          {isHost && <button onClick={remove} className="rounded bg-red-100 px-3 py-1 text-red-700">삭제</button>}
        </div>
      </div>

      {locked && (
        <div className="rounded-lg bg-amber-100 p-3 text-amber-900">
          📌 확정된 시간: <b>{rangesText(meeting.confirmed)}</b> — 칠하기가 잠겼어요.
        </div>
      )}
      {confirmMode && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 p-3 text-sm">
          {sel?.size ? <>선택: <b>{rangesText([...sel])}</b> <button onClick={confirm} className="rounded bg-amber-500 px-3 py-1 text-white">{locked ? '이대로 변경' : '이 시간들로 확정'}</button></>
            : '확정할 칸을 드래그·클릭(모바일은 탭)하세요. 여러 날, 여러 구간을 고를 수 있고, 추천 시간을 누르면 더해져요.'}
        </div>
      )}
      {!locked && !confirmMode && <p className="text-sm text-slate-500">가능한 시간을 클릭·드래그(모바일은 탭)해서 칠하세요. 파란 테두리가 내 시간, 초록색이 진할수록 많은 사람이 가능해요.</p>}

      {/* 모바일에서는 추천·참여자를 긴 표 위에 둔다 (R2-2) */}
      <div className="flex flex-col-reverse gap-4 lg:flex-row">
        <Grid meeting={meeting} overlap={overlap} total={Math.max(members.length, 1)} mine={mine}
          sel={confirmMode ? sel : null} confirmed={locked && !confirmMode ? new Set(meeting.confirmed) : null} locked={locked && !confirmMode}
          onDown={onDown} onMove={onMove} onFocus={setFocus} />

        <aside className="w-full space-y-4 lg:w-64">
          <section className="rounded-lg bg-white p-3 shadow">
            <h2 className="mb-2 text-sm font-semibold">추천 시간 Top 3</h2>
            {top.length === 0 ? <p className="text-sm text-slate-500">아직 추천할 시간이 없어요.</p> : (
              <ol className="space-y-2">
                {top.map(r => (
                  <li key={`${r.day}${r.start}`}>
                    <button disabled={!isHost}
                      onClick={() => addRange(r)}
                      className="w-full rounded border border-slate-200 p-2 text-left text-sm enabled:hover:bg-amber-50">
                      <b>{rangeText(r)}</b> · {r.count}명
                      <div className="text-xs text-slate-500">{r.users.map(name).join(', ')}</div>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="rounded-lg bg-white p-3 shadow">
            <h2 className="mb-2 text-sm font-semibold">
              {focus ? `${dayLabel(focus.split(' ')[0])} ${focus.split(' ')[1]} 가능 (${focusUsers.length}/${members.length})` : `참여자 (${members.length})`}
            </h2>
            <ul className="space-y-1 text-sm">
              {members.map(m => {
                const ok = !focus || focusUsers.includes(m.user_id)
                return (
                  <li key={m.user_id} className={ok ? '' : 'text-slate-300 line-through'}>
                    {m.nickname}{m.user_id === meeting.host_id && ' 👑'}{m.user_id === me && ' (나)'}
                  </li>
                )
              })}
            </ul>
          </section>
        </aside>
      </div>
      <Toast />
    </div>
  )
}
