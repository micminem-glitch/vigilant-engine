import { useState } from 'react'
import { useAuth } from './lib/auth.jsx'
import { SCHOOL } from './config.js'
import { initials } from './lib/supabase.js'
import Icon from './components/Icon.jsx'
import Login from './Login.jsx'
import { AdminOverview } from './pages/Admin.jsx'
import { Students, Teachers } from './pages/People.jsx'
import { Classes, Subjects } from './pages/Academics.jsx'
import { TeacherOverview, Roll } from './pages/Teacher.jsx'
import { StudentOverview, Marks } from './pages/Student.jsx'
import Notices from './pages/Notices.jsx'
import Messages from './pages/Messages.jsx'
import Timetable from './pages/Timetable.jsx'
import Reports from './pages/Reports.jsx'

const NAV = {
  admin: [['overview', 'Dashboard', AdminOverview, 'home'], ['students', 'Students', Students, 'grad'], ['teachers', 'Teachers', Teachers, 'teacher'],
    ['messages', 'Messages', Messages, 'mail'], ['notices', 'Announcements', Notices, 'megaphone'], ['classes', 'Classes', Classes, 'building'],
    ['subjects', 'Subjects', Subjects, 'book'], ['timetable', 'Timetable', Timetable, 'calendar'], ['reports', 'Reports', Reports, 'pie']],
  teacher: [['overview', 'Dashboard', TeacherOverview, 'home'], ['roll', 'Roll call', Roll, 'clipboard'], ['messages', 'Messages', Messages, 'mail'],
    ['timetable', 'Timetable', Timetable, 'calendar'], ['reports', 'Reports', Reports, 'pie'], ['notices', 'Announcements', Notices, 'megaphone']],
  student: [['overview', 'Dashboard', StudentOverview, 'home'], ['marks', 'Marks', Marks, 'award'], ['messages', 'Messages', Messages, 'mail'],
    ['timetable', 'Timetable', Timetable, 'calendar'], ['notices', 'Announcements', Notices, 'megaphone']],
}

export default function App() {
  const { profile, loading, signOut } = useAuth()
  const [page, setPage] = useState('overview')
  if (loading) return <p style={{ padding: 40 }} className="sub">Loading...</p>
  if (!profile) return <Login />
  if (profile.status !== 'active') return (
    <div className="login"><div className="form" style={{ gridColumn: '1 / -1' }}><div className="box"><h2>{profile.status === 'rejected' ? 'Request declined' : 'Waiting for approval'}</h2>
      <p className="sub">{profile.status === 'rejected' ? 'An admin declined this account. Contact the school office.' : 'An admin needs to approve your account before you can use the portal. Check back soon.'}</p>
      <button className="btn full" onClick={signOut}>Sign out</button></div></div></div>
  )
  const nav = NAV[profile.role]
  const cur = nav.find(n => n[0] === page) || nav[0]
  const Page = cur[2]
  const first = (profile.full_name || '').split(' ')[0]
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="shell">
      <aside className="side">
        <div className="mark"><i></i>{SCHOOL}</div>
        <span className="nav-label">Main menu</span>
        <nav>{nav.map(n => <button key={n[0]} className="nav" aria-current={n[0] === cur[0] ? 'page' : undefined} onClick={() => setPage(n[0])}><Icon name={n[3]} />{n[1]}</button>)}</nav>
        <button className="nav out" onClick={signOut}><Icon name="logout" />Sign out</button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div><h1>{cur[0] === 'overview' ? `Welcome back${first ? ', ' + first : ''}` : cur[1]}</h1><span className="sub">{date}</span></div>
          <div className="who"><div><b>{profile.full_name || 'Your account'}</b><span className="sub">{profile.role}</span></div><div className="av">{initials(profile.full_name)}</div></div>
        </header>
        <main className="page"><Page key={cur[0]} /></main>
      </div>
    </div>
  )
}
