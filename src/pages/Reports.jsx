import { useEffect, useState } from 'react'
import { supabase, today } from '../lib/supabase.js'
import { TARGET } from '../config.js'
import { useList } from '../lib/hooks.js'
import { Empty } from '../components/Charts.jsx'

const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10) }

export default function Reports() {
  const [classes] = useList('classes')
  const [from, setFrom] = useState(daysAgo(29))
  const [to, setTo] = useState(today())
  const [cls, setCls] = useState('')
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.rpc('attendance_report', { p_from: from, p_to: to, p_class: cls || null })
      .then(({ data, error }) => { setErr(error ? error.message : ''); setRows(data || []) })
  }, [from, to, cls])
  const rate = r => { const t = r.present + r.leave + r.absent; return t ? Math.round(100 * r.present / t) : 0 }
  function csv() {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`
    const body = ['Student,Class,Present,On leave,Absent,Rate'].concat(rows.map(r => [r.full_name, r.class_name, r.present, r.leave, r.absent, rate(r) + '%'].map(q).join(','))).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' })); a.download = `attendance-${from}-to-${to}.csv`; a.click()
  }
  const low = (rows || []).filter(r => rate(r) < TARGET).length
  return (
    <section className="p w12">
      <div className="ch"><h2>Attendance report</h2><button className="btn ghost" onClick={csv} disabled={!rows?.length}>Download CSV</button></div>
      <div className="fg" style={{ marginBottom: 12 }}>
        <div><label htmlFor="rf">From</label><input id="rf" type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div><label htmlFor="rt">To</label><input id="rt" type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        <div><label htmlFor="rc">Class</label><select id="rc" value={cls} onChange={e => setCls(e.target.value)}><option value="">All classes</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <div className="err" role="alert">{err}</div>
      {rows && rows.length === 0 ? <Empty title="No attendance in this period" hint="Try a wider date range, or record a roll call first." /> :
        rows && <><p className="sub">{rows.length} students, {low} below the {TARGET}% target.</p>
          <div className="scroll"><table><thead><tr><th>Student</th><th>Class</th><th>Present</th><th>On leave</th><th>Absent</th><th>Rate</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.student_id}><td><b>{r.full_name}</b></td><td>{r.class_name}</td><td>{r.present}</td><td>{r.leave}</td><td>{r.absent}</td>
              <td><span className={`chip ${rate(r) >= TARGET ? 'ok' : 'bad'}`}>{rate(r)}%</span></td></tr>)}</tbody></table></div></>}
    </section>
  )
}
