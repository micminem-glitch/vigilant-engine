import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { useDirectory, useList } from '../lib/hooks.js'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const hm = t => (t || '').slice(0, 5)

export default function Timetable() {
  const { profile: me } = useAuth()
  const admin = me.role === 'admin'
  const dir = useDirectory()
  const [classes] = useList('classes')
  const [subjects] = useList('subjects')
  const [slots, setSlots] = useState([])
  const [cls, setCls] = useState('')
  const [f, setF] = useState({ class_id: '', subject_id: '', teacher_id: '', weekday: 1, starts: '08:00', ends: '09:00', room: '' })
  const [err, setErr] = useState('')
  const load = () => supabase.from('timetable').select('*, classes(name), subjects(name)').order('starts').then(({ data }) => setSlots(data || []))
  useEffect(() => { load() }, [])
  useEffect(() => { if (admin && !cls && classes[0]) setCls(classes[0].id) }, [classes])
  const who = id => dir.find(d => d.id === id)?.full_name
  const mine = slots.filter(s => admin ? s.class_id === cls : me.role === 'teacher' ? s.teacher_id === me.id : s.class_id === me.class_id)
  async function add() {
    if (!f.class_id || !f.subject_id) return setErr('Choose a class and a subject.')
    if (f.ends <= f.starts) return setErr('The end time must be after the start time.')
    const { error } = await supabase.from('timetable').insert({ ...f, teacher_id: f.teacher_id || null, weekday: Number(f.weekday) })
    if (error) return setErr(error.message)
    setErr(''); setCls(f.class_id); load()
  }
  const remove = async id => { await supabase.from('timetable').delete().eq('id', id); load() }
  const teachers = dir.filter(d => d.role === 'teacher')
  const title = admin ? 'Weekly timetable' : me.role === 'teacher' ? 'My teaching week' : 'My class timetable'
  return (
    <>
      <section className="p w12"><div className="ch"><h2>{title}</h2>
        {admin && <select aria-label="Class" value={cls} onChange={e => setCls(e.target.value)} style={{ width: 'auto' }}>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</div>
        {!admin && me.role === 'student' && !me.class_id && <p className="sub">You have not been placed in a class yet. Ask an admin.</p>}
        <div className="ttg">{DAYS.map((d, i) => <div key={d}><h3>{d}</h3>
          {mine.filter(s => s.weekday === i + 1).map(s => <div className="slot" key={s.id}>
            <b>{hm(s.starts)} to {hm(s.ends)}</b><div>{s.subjects?.name}</div>
            <small>{[admin ? who(s.teacher_id) : me.role === 'teacher' ? s.classes?.name : who(s.teacher_id), s.room].filter(Boolean).join(', ')}</small>
            {admin && <button className="btn ghost sm" onClick={() => remove(s.id)} style={{ marginTop: 6 }}>Remove</button>}</div>)}
          {mine.filter(s => s.weekday === i + 1).length === 0 && <span className="sub">No lessons</span>}</div>)}</div></section>
      {admin && <section className="p w12" style={{ marginTop: 16 }}><div className="ch"><h2>Add a lesson</h2></div>
        <div className="fg">
          <div><label htmlFor="tc">Class</label><select id="tc" value={f.class_id} onChange={e => setF({ ...f, class_id: e.target.value })}><option value="">Choose</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label htmlFor="ts">Subject</label><select id="ts" value={f.subject_id} onChange={e => setF({ ...f, subject_id: e.target.value })}><option value="">Choose</option>{subjects.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label htmlFor="tt">Teacher</label><select id="tt" value={f.teacher_id} onChange={e => setF({ ...f, teacher_id: e.target.value })}><option value="">Not set</option>{teachers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></div>
          <div><label htmlFor="td">Day</label><select id="td" value={f.weekday} onChange={e => setF({ ...f, weekday: e.target.value })}>{DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select></div>
          <div><label htmlFor="t1">Starts</label><input id="t1" type="time" value={f.starts} onChange={e => setF({ ...f, starts: e.target.value })} /></div>
          <div><label htmlFor="t2">Ends</label><input id="t2" type="time" value={f.ends} onChange={e => setF({ ...f, ends: e.target.value })} /></div>
          <div><label htmlFor="tr">Room</label><input id="tr" value={f.room} onChange={e => setF({ ...f, room: e.target.value })} placeholder="Room 601" /></div>
        </div><div className="err" role="alert">{err}</div><button className="btn" onClick={add}>Add lesson</button></section>}
    </>
  )
}
