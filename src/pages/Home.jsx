import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Home({ user }) {
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    // RLS가 내가 참여한 모임만 돌려준다 (FR-08)
    supabase.from('meetings').select('id, title, type, status, host_id, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => { if (error) setErr('목록을 불러오지 못했어요.'); setList(data ?? []) })
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">내 모임</h1>
        <Link to="/new" className="rounded bg-emerald-600 px-4 py-2 text-white">+ 새 모임</Link>
      </div>
      {err && <p className="text-red-600">{err}</p>}
      {list === null ? <p className="text-slate-500">불러오는 중…</p>
        : list.length === 0 ? <p className="text-slate-500">아직 모임이 없어요. 새 모임을 만들거나 받은 초대 링크로 들어오세요.</p>
        : (
          <ul className="space-y-2">
            {list.map(m => (
              <li key={m.id}>
                <Link to={`/m/${m.id}`} className="flex items-center justify-between rounded-lg bg-white p-4 shadow hover:bg-emerald-50">
                  <span className="font-medium">{m.title}</span>
                  <span className="flex gap-2 text-xs">
                    {m.host_id === user.id && <span className="rounded bg-indigo-100 px-2 py-1 text-indigo-700">방장</span>}
                    <span className="rounded bg-slate-100 px-2 py-1">{m.type === 'dates' ? '날짜' : '매주'}</span>
                    <span className={`rounded px-2 py-1 ${m.status === 'confirmed' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {m.status === 'confirmed' ? '확정됨' : '모집 중'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
