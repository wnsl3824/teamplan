import { useState } from 'react'
import { supabase } from '../lib/supabase'

const MSG = {
  'Invalid login credentials': '이메일 또는 비밀번호가 맞지 않아요.',
  'User already registered': '이미 가입된 이메일이에요.',
}

export default function Login() {
  const [tab, setTab] = useState('login')
  const [f, setF] = useState({ email: '', password: '', nickname: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const signup = tab === 'signup'
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setErr('')
    const nickname = f.nickname.trim()
    if (signup && (nickname.length < 1 || nickname.length > 20)) return setErr('닉네임은 1–20자로 입력해 주세요.')
    if (f.password.length < 6) return setErr('비밀번호는 6자 이상이에요.')
    setBusy(true)
    const { error } = signup
      ? await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { nickname } } })
      : await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
    setBusy(false)
    if (error) setErr(MSG[error.message] ?? error.message)
    // 성공하면 App이 세션 변화를 받아 next 주소로 보낸다
  }

  const input = 'w-full rounded border border-slate-300 px-3 py-2'
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded-lg bg-white p-6 shadow">
      <div className="flex gap-2">
        {['login', 'signup'].map(t => (
          <button type="button" key={t} onClick={() => { setTab(t); setErr('') }}
            className={`flex-1 rounded py-2 ${tab === t ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>
            {t === 'login' ? '로그인' : '회원가입'}
          </button>
        ))}
      </div>
      <input className={input} type="email" required placeholder="이메일" value={f.email} onChange={set('email')} />
      <input className={input} type="password" required placeholder="비밀번호 (6자 이상)" value={f.password} onChange={set('password')} />
      {signup && <input className={input} maxLength={20} placeholder="닉네임 (팀원에게 보이는 이름)" value={f.nickname} onChange={set('nickname')} />}
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="w-full rounded bg-emerald-600 py-2 text-white disabled:opacity-50">
        {busy ? '처리 중…' : signup ? '가입하기' : '로그인'}
      </button>
    </form>
  )
}
