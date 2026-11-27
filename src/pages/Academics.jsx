import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useList } from '../lib/hooks.js'
import { Empty } from '../components/Charts.jsx'

export function Classes() {
  const [cls, reload] = useList('classes')
  const [people, setPeople] = useState([])
  const [tc, setTc] = useState([])
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.from('profiles').select('id, full_name, role, class_id').eq('status', 'active').then(({ data }) => setPeople(data || []))
    supabase.from('teacher_classes').select('teacher_id, class_id').then(({ data }) => setTc(data || []))
  }, [])
  async function add() {
    if (!name.trim()) return
    const { error } = await supabase.from('classes').insert({ name: name.trim() })
    setErr(error ? (error.code === '23505' ? 'That class already exists.' : error.message) : ''); setName(''); reload()
  }
  async function remove(c) {
    const { error } = await supabase.from('classes').delete().eq('id', c.id)
    setErr(error ? `${c.name} has attendance records, so it cannot be deleted.` : ''); reload()
  }
  return (
    <div className="grid">
      <section className="p w8"><div className="ch"><h2>Classes ({cls.length})</h2></div>
        {cls.length === 0 ? <Empty icon="building" title="No classes yet" hint="Add your first class on the right." /> :
          <div className="scroll"><table><thead><tr><th>Class</th><th>Students</th><th>Teachers</th><th></th></tr></thead><tbody>{cls.map(c => {
            const ts = tc.filter(x => x.class_id === c.id).map(x => people.find(p => p.id === x.teacher_id)?.full_name).filter(Boolean)
            return <tr key={c.id}><td><b>{c.name}</b></td><td>{people.filter(p => p.role === 'student' && p.class_id === c.id).length}</td><td>{ts.join(', ') || <span className="sub">None assigned</span>}</td>
              <td><button className="btn ghost sm" onClick={() => remove(c)}>Delete</button></td></tr>
          })}</tbody></table></div>}</section>
      <section className="p w4"><div className="ch"><h2>Add a class</h2></div><label htmlFor="cn">Class name</label>
        <input id="cn" value={name} onChange={e => setName(e.target.value)} placeholder="Grade 8" /><div className="err" role="alert">{err}</div>
        <button className="btn full" onClick={add}>Add class</button></section>
    </div>
  )
}

export function Subjects() {
  const [subs, reload] = useList('subjects')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  async function add() {
    if (!name.trim()) return
    const { error } = await supabase.from('subjects').insert({ name: name.trim() })
    setErr(error ? (error.code === '23505' ? 'That subject already exists.' : error.message) : ''); setName(''); reload()
  }
  async function remove(s) {
    const { error } = await supabase.from('subjects').delete().eq('id', s.id)
    setErr(error ? `${s.name} has marks recorded, so it cannot be deleted.` : ''); reload()
  }
  return (
    <div className="grid">
      <section className="p w8"><div className="ch"><h2>Subjects ({subs.length})</h2></div>
        {subs.length === 0 ? <Empty icon="chart" title="No subjects yet" /> : subs.map(s => <div className="row" key={s.id}><b className="grow">{s.name}</b><button className="btn ghost sm" onClick={() => remove(s)}>Delete</button></div>)}</section>
      <section className="p w4"><div className="ch"><h2>Add a subject</h2></div><label htmlFor="sn">Subject name</label>
        <input id="sn" value={name} onChange={e => setName(e.target.value)} placeholder="Chemistry" /><div className="err" role="alert">{err}</div>
        <button className="btn full" onClick={add}>Add subject</button></section>
    </div>
  )
}
