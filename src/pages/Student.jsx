import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'

export function StudentOverview() {
  const { profile } = useAuth()
  const [att, setAtt] = useState([])
  useEffect(() => { supabase.from('attendance').select('date, status').eq('student_id', profile.id).order('date', { ascending: false }).then(({ data }) => setAtt(data || [])) }, [profile.id])
  const pct = att.length ? Math.round(100 * att.filter(a => a.status === 'P').length / att.length) : null
  return (
    <>
      <div className="stats">
        <div className={`st ${pct !== null && pct < 75 ? 'r' : 'g'}`}><b>{pct === null ? '-' : pct + '%'}</b><span className="mute">Attendance (75% minimum)</span></div>
        <div className="st"><b>{att.length}</b><span className="mute">Days recorded</span></div>
      </div>
      <div className="grid"><section className="p w12"><h2>Recent days</h2>
        {att.length === 0 && <p className="mute">No attendance recorded yet.</p>}
        {att.slice(0, 10).map(a => <div className="row" key={a.date}><b className="grow">{a.date}</b>
          <span className={`chip ${a.status === 'P' ? 'ok' : a.status === 'L' ? 'warn' : 'bad'}`}>{{ P: 'Present', L: 'On leave', A: 'Absent' }[a.status]}</span></div>)}
      </section></div>
    </>
  )
}

export function Marks() {
  const { profile } = useAuth()
  const [rows, setRows] = useState([])
  useEffect(() => { supabase.from('marks').select('term, score, subjects(name)').eq('student_id', profile.id).order('term').then(({ data }) => setRows(data || [])) }, [profile.id])
  return (
    <section className="p w12"><h2>Your marks</h2>
      {rows.length === 0 ? <p className="mute">No marks have been entered yet.</p> :
        <div className="scroll"><table><thead><tr><th>Subject</th><th>Term</th><th>Score</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><td>{r.subjects?.name}</td><td>{r.term}</td><td>{r.score}</td></tr>)}</tbody></table></div>}
    </section>
  )
}
