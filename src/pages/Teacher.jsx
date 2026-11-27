import { useEffect, useState } from 'react'
import { supabase, today, initials } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'

function useMyClasses() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState([])
  useEffect(() => {
    supabase.from('teacher_classes').select('classes(id, name)').eq('teacher_id', profile.id)
      .then(({ data }) => setClasses((data || []).map(r => r.classes)))
  }, [profile.id])
  return classes
}

export function TeacherOverview() {
  const classes = useMyClasses()
  return <div className="stats">
    <div className="st g"><b>{classes.length}</b><span className="mute">Classes you teach</span></div>
    <div className="st"><b>{classes.map(c => c.name).join(', ') || 'None yet'}</b><span className="mute">Ask an admin to assign classes</span></div>
  </div>
}

export function Roll() {
  const { profile } = useAuth()
  const classes = useMyClasses()
  const [classId, setClassId] = useState('')
  const [students, setStudents] = useState([])
  const [marks, setMarks] = useState({})
  const [msg, setMsg] = useState('')

  useEffect(() => { if (!classId && classes[0]) setClassId(classes[0].id) }, [classes])
  useEffect(() => {
    if (!classId) return
    Promise.all([
      supabase.from('profiles').select('id, full_name').eq('role', 'student').eq('class_id', classId).order('full_name'),
      supabase.from('attendance').select('student_id, status').eq('class_id', classId).eq('date', today()),
    ]).then(([s, a]) => {
      setStudents(s.data || [])
      setMarks(Object.fromEntries((a.data || []).map(r => [r.student_id, r.status])))
    })
  }, [classId])

  const set = (id, s) => setMarks(m => ({ ...m, [id]: s }))
  const allPresent = () => setMarks(Object.fromEntries(students.map(s => [s.id, 'P'])))
  async function save() {
    const rows = students.filter(s => marks[s.id]).map(s => ({ student_id: s.id, class_id: classId, date: today(), status: marks[s.id], marked_by: profile.id }))
    const { error } = await supabase.from('attendance').upsert(rows, { onConflict: 'student_id,class_id,date' })
    setMsg(error ? 'Could not save: ' + error.message : 'Attendance saved')
    setTimeout(() => setMsg(''), 2500)
  }
  const n = s => students.filter(x => marks[x.id] === s).length
  return (
    <section className="p w12">
      <h2>Roll call, {today()}</h2>
      <label htmlFor="cl">Class</label>
      <select id="cl" value={classId} onChange={e => setClassId(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <p className="mute">{n('P')} present, {n('L')} on leave, {n('A')} absent</p>
      {students.length === 0 && <p className="mute">No students in this class yet.</p>}
      {students.map(s => <div className="row" key={s.id}><div className="av">{initials(s.full_name)}</div><b className="grow">{s.full_name}</b>
        <div className="seg" role="group" aria-label={s.full_name}>
          {[['P', 'Present'], ['L', 'Leave'], ['A', 'Absent']].map(([k, l]) => <button key={k} data-s={k} className={marks[s.id] === k ? 'on' : ''} aria-pressed={marks[s.id] === k} onClick={() => set(s.id, k)}>{l}</button>)}
        </div></div>)}
      <div style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
        <button className="btn" onClick={save}>Save attendance</button><button className="btn ghost" onClick={allPresent}>Mark all present</button><span role="status" className="mute">{msg}</span>
      </div>
    </section>
  )
}
