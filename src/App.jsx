import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, Link, useLocation, useSearchParams } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { safeNext } from './lib/safeNext'
import Login from './pages/Login'
import Home from './pages/Home'
import MeetingForm from './pages/MeetingForm'
import Meeting from './pages/Meeting'


function Guard({ user, children }) {
  const loc = useLocation()
  return user ? children : <Navigate replace to={`/login?next=${encodeURIComponent(loc.pathname)}`} />
}

function LoginRoute({ user }) {
  const [q] = useSearchParams()
  return user ? <Navigate replace to={safeNext(q.get('next'))} /> : <Login />
}

export default function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <p className="p-6 text-slate-500">불러오는 중…</p>
  const user = session?.user

  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-emerald-700">팀플타임</Link>
        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span>{user.user_metadata?.nickname ?? user.email}</span>
            <button className="text-slate-500 underline" onClick={() => supabase.auth.signOut()}>로그아웃</button>
          </div>
        )}
      </header>
      <Routes>
        <Route path="/login" element={<LoginRoute user={user} />} />
        <Route path="/" element={<Guard user={user}><Home user={user} /></Guard>} />
        <Route path="/new" element={<Guard user={user}><MeetingForm user={user} /></Guard>} />
        <Route path="/m/:id/edit" element={<Guard user={user}><MeetingForm user={user} /></Guard>} />
        <Route path="/m/:id" element={<Guard user={user}><Meeting user={user} /></Guard>} />
        <Route path="*" element={<Navigate replace to="/" />} />
      </Routes>
    </div>
  )
}
