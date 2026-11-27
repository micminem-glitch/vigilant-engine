import { useEffect, useState } from 'react'
import { supabase, today } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'

function People({ kind }) {
  const [q, setQ] = useState('')
  const { profile: me } = useAuth()
  const [rows, setRows] = useState([])
  const [classes, setClasses] = useState([])
  const [ta, setTa] = useState({})
  const [tc, setTc] = useState(new Set())
  const [sel, setSel] = useState({})
  const load = () => supabase.from('profiles').select('id, full_name, role, class_id, status, requested_role').order('full_name').then(({ data }) => setRows(data || []))
  useEffect(() => {
    load()
    supabase.from('classes').select('*').order('name').then(({ data }) => setClasses(data || []))
    supabase.from('teacher_attendance').select('teacher_id,status').eq('date', today()).then(({ data }) => setTa(Object.fromEntries((data || []).map(r => [r.teacher_id, r.status]))))
    supabase.from('teacher_classes').select('teacher_id,class_id').then(({ data }) => setTc(new Set((data || []).map(r => r.teacher_id + ':' + r.class_id))))
  }, [])
  const update = async (id, patch) => { await supabase.from('profiles').update(patch).eq('id', id); load() }
  const pending = rows.filter(r => r.status === 'pending')
  const active = rows.filter(r => r.status === 'active' && r.role === kind && (r.full_name || '').toLowerCase().includes(q.toLowerCase()))
  async function mark(id, status) { setTa(t => ({ ...t, [id]: status })); await supabase.from('teacher_attendance').upsert({ teacher_id: id, date: today(), status }, { onConflict: 'teacher_id,date' }) }
  async function toggleClass(tid, cid) {
    const k = tid + ':' + cid, on = tc.has(k), next = new Set(tc)
    if (on) { next.delete(k); await supabase.from('teacher_classes').delete().eq('teacher_id', tid).eq('class_id', cid) }
    else { next.add(k); await supabase.from('teacher_classes').insert({ teacher_id: tid, class_id: cid }) }
    setTc(next)
  }
  const approve = r => update(r.id, { status: 'active', role: sel[r.id] || r.requested_role || 'student' })
  return (
    <>
    {pending.length > 0 && <section className="p w12 pend" style={{ marginBottom: 16 }}>
      <div className="ch"><h2>Waiting for approval ({pending.length})</h2></div>
      {pending.map(r => <div className="row" key={r.id}><div className="grow"><b>{r.full_name || 'No name'}</b><small>Asked to join as {r.requested_role || 'student'}</small></div>
        <select aria-label={`Role for ${r.full_name}`} style={{ width: 'auto' }} value={sel[r.id] || r.requested_role || 'student'} onChange={e => setSel({ ...sel, [r.id]: e.target.value })}>
          <option value="teacher">Teacher</option><option value="student">Student</option>{r.requested_role === 'admin' && <option value="admin">Admin</option>}</select>
        <button className="btn" onClick={() => approve(r)}>Approve</button>
        <button className="btn ghost" onClick={() => update(r.id, { status: 'rejected' })}>Reject</button></div>)}
    </section>}
    <section className="p w12">
      <div className="ch"><h2>{kind === 'student' ? 'Students' : 'Teachers'} ({active.length})</h2><input aria-label="Search by name" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} style={{ width: 220 }} /></div>
      <p className="sub" style={{ marginTop: -8 }}>New people appear above for approval. Students need a class. Teachers need the classes they teach, or their roll call stays empty.</p>
      <div className="scroll"><table>
        <thead><tr><th>Name</th><th>Role</th><th>Access</th>{kind === 'teacher' && <th>Today</th>}</tr></thead>
        <tbody>{active.map(r => <tr key={r.id}>
          <td><b>{r.full_name || 'No name yet'}</b>{r.id === me.id && <span className="sub"> (you)</span>}</td>
          <td>{r.role === 'admin' ? <span className="chip warn">Admin</span> :
            <select aria-label="Role" value={r.role} onChange={e => update(r.id, { role: e.target.value })}><option value="teacher">Teacher</option><option value="student">Student</option></select>}</td>
          <td>{r.role === 'student' && <select aria-label="Class" value={r.class_id || ''} onChange={e => update(r.id, { class_id: e.target.value || null })}><option value="">No class yet</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
            {r.role === 'teacher' && <div className="tabs" style={{ margin: 0 }} role="group" aria-label={`Classes taught by ${r.full_name}`}>{classes.map(c => <button key={c.id} aria-pressed={tc.has(r.id + ':' + c.id)} aria-selected={tc.has(r.id + ':' + c.id)} onClick={() => toggleClass(r.id, c.id)}>{c.name}</button>)}</div>}
            {r.role === 'admin' && <span className="sub">Full access</span>}</td>
          {kind === 'teacher' && <td>{r.role === 'teacher' && <div className="seg" role="group" aria-label={`${r.full_name} today`}>{[['P', 'Present'], ['L', 'Leave'], ['A', 'Absent']].map(([k, l]) => <button key={k} data-s={k} className={ta[r.id] === k ? 'on' : ''} aria-pressed={ta[r.id] === k} onClick={() => mark(r.id, k)}>{l}</button>)}</div>}</td>}
        </tr>)}</tbody></table></div>
    </section>
    </>
  )
}

export const Students = () => <People kind="student" />
export const Teachers = () => <People kind="teacher" />
