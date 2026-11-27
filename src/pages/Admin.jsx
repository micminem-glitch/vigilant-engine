import { useEffect, useState } from 'react'
import { supabase, today } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { TARGET } from '../config.js'
import Icon from '../components/Icon.jsx'
import { TrendChart, StackedBars, Donut, Empty } from '../components/Charts.jsx'
import { NoticeFeed } from './Notices.jsx'

const iso = d => d.toISOString().slice(0, 10)
const time = d => new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const Kpi = ({ icon, tone, label, value, foot, footTone = '' }) => (
  <div className="kpi"><div className="kpi-top"><span>{label}</span><i className={`ico ${tone}`}><Icon name={icon} /></i></div>
    <b>{value}</b><small className={footTone}>{foot}</small></div>
)

export function AdminOverview() {
  const [d, setD] = useState(null)
  useEffect(() => {
    (async () => {
      const head = { count: 'exact', head: true }
      const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return x })
      const s = new Date(); s.setHours(0, 0, 0, 0); const e = new Date(s); e.setDate(e.getDate() + 1)
      const [st, te, a7, at, ta, ev, nx] = await Promise.all([
        supabase.from('profiles').select('id', head).eq('role', 'student').eq('status', 'active'),
        supabase.from('profiles').select('id', head).eq('role', 'teacher').eq('status', 'active'),
        supabase.from('attendance').select('date,status').gte('date', iso(days[0])),
        supabase.from('attendance').select('status, classes(name)').eq('date', today()),
        supabase.from('teacher_attendance').select('status').eq('date', today()),
        supabase.from('events').select('*').gte('starts_at', s.toISOString()).lt('starts_at', e.toISOString()).order('starts_at'),
        supabase.from('events').select('title,starts_at').gte('starts_at', new Date().toISOString()).order('starts_at').limit(1),
      ])
      const trend = days.map(x => { const r = (a7.data || []).filter(y => y.date === iso(x)); const p = r.filter(y => y.status === 'P').length
        return { label: x.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), v: r.length ? Math.round(100 * p / r.length) : null } })
      const by = {}; (at.data || []).forEach(r => { const n = r.classes?.name || 'Class'; by[n] ||= { name: n, p: 0, l: 0, a: 0 }; by[n][r.status.toLowerCase()]++ })
      const cnt = (rows, k) => (rows || []).filter(r => r.status === k).length
      setD({ students: st.count ?? 0, teachers: te.count ?? 0, trend, bars: Object.values(by).sort((x, y) => x.name.localeCompare(y.name)),
        absent: cnt(at.data, 'A'), rows: (at.data || []).length, present: cnt(at.data, 'P'),
        t: { p: cnt(ta.data, 'P'), l: cnt(ta.data, 'L'), a: cnt(ta.data, 'A') }, events: ev.data || [], next: nx.data?.[0] })
    })()
  }, [])
  if (!d) return <p className="sub">Loading dashboard...</p>
  const rate = d.rows ? Math.round(100 * d.present / d.rows) : null
  const tTot = d.t.p + d.t.l + d.t.a
  return (
    <>
      <div className="kpis">
        <Kpi icon="users" tone="i" label="Students" value={d.students} foot={d.rows ? `${d.absent} absent today` : 'Roll call not taken today'} footTone={d.absent ? 'bad' : ''} />
        <Kpi icon="teacher" tone="a" label="Teachers" value={d.teachers} foot={tTot ? `${d.t.l} on leave today` : 'Not recorded today'} footTone={d.t.l ? 'warn' : ''} />
        <Kpi icon="trend" tone="g" label="Attendance today" value={rate === null ? '-' : rate + '%'} foot={rate === null ? `Target ${TARGET}%` : rate >= TARGET ? `Above the ${TARGET}% target` : `Below the ${TARGET}% target`} footTone={rate === null ? '' : rate >= TARGET ? 'ok' : 'bad'} />
        <Kpi icon="calendar" tone="w" label="Events today" value={d.events.length} foot={d.next ? `Next: ${d.next.title}, ${time(d.next.starts_at)}` : 'Nothing scheduled'} />
      </div>
      <div className="grid">
        <section className="p w8"><div className="ch"><h2>Student attendance trend</h2><span className="sub">Last 7 days</span></div><TrendChart data={d.trend} target={TARGET} /></section>
        <section className="p w4"><div className="ch"><h2>Today's schedule</h2></div>
          {d.events.length === 0 ? <Empty icon="calendar" title="Nothing scheduled" hint="Add events on the Announcements page." /> :
            d.events.map(x => <div className="row" key={x.id}><span className="time">{time(x.starts_at)}</span><div className="grow"><b>{x.title}</b>{x.location && <small><Icon name="pin" size={12} /> {x.location}</small>}</div></div>)}</section>
        <section className="p w8"><div className="ch"><h2>Today's attendance by class</h2>
          <div className="leg"><span><i style={{ background: 'var(--ok)' }} />Present</span><span><i style={{ background: 'var(--warn)' }} />On leave</span><span><i style={{ background: 'var(--bad)' }} />Absent</span></div></div><StackedBars rows={d.bars} /></section>
        <section className="p w4"><div className="ch"><h2>Teacher attendance</h2></div>
          {tTot === 0 ? <Empty icon="teacher" title="Not recorded today" hint="Mark teachers on the Teachers page." /> : <>
            <Donut {...d.t} />
            <div className="leg c"><span><i style={{ background: 'var(--ok)' }} />Present {d.t.p}</span><span><i style={{ background: 'var(--warn)' }} />Leave {d.t.l}</span><span><i style={{ background: 'var(--bad)' }} />Absent {d.t.a}</span></div></>}</section>
        <section className="p w12"><div className="ch"><h2>Announcements</h2></div><NoticeFeed limit={3} /></section>
      </div>
    </>
  )
}
