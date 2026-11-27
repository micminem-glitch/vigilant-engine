import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { Empty } from '../components/Charts.jsx'

const CATS = ['All', 'Academics', 'Admissions', 'Sports']
const fmt = d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export function NoticeFeed({ limit, version = 0, onDelete }) {
  const [list, setList] = useState([])
  const [cat, setCat] = useState('All')
  useEffect(() => { supabase.from('announcements').select('*').order('created_at', { ascending: false }).then(({ data }) => setList(data || [])) }, [version])
  const shown = list.filter(n => cat === 'All' || n.category === cat).slice(0, limit || 100)
  return (
    <>
      <div className="tabs" role="tablist">{CATS.map(c => <button key={c} role="tab" aria-selected={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
      {shown.length === 0 && <Empty icon="megaphone" title="No announcements here yet" />}
      {shown.map(n => {
        const fresh = Date.now() - new Date(n.created_at) < 7 * 864e5
        return <article className="note" key={n.id}>
          <div className="note-h"><b>{n.title}</b>{fresh && <span className="chip bad">New</span>}<span className="chip">{n.category}</span>
            {onDelete && <button className="btn ghost sm" onClick={() => onDelete(n.id)}>Delete</button>}</div>
          <small>{fmt(n.created_at)}</small><p>{n.body}</p></article>
      })}
    </>
  )
}

export default function Notices() {
  const { profile } = useAuth()
  const admin = profile.role === 'admin'
  const [v, setV] = useState(0)
  const [f, setF] = useState({ title: '', body: '', category: 'Academics' })
  const [ev, setEv] = useState({ title: '', location: '', starts_at: '' })
  const [msg, setMsg] = useState('')
  const flash = m => { setMsg(m); setTimeout(() => setMsg(''), 2200) }
  async function publish() {
    if (!f.title.trim() || !f.body.trim()) return
    await supabase.from('announcements').insert({ ...f, created_by: profile.id })
    setF({ title: '', body: '', category: 'Academics' }); setV(x => x + 1); flash('Published')
  }
  async function remove(id) { await supabase.from('announcements').delete().eq('id', id); setV(x => x + 1) }
  async function addEvent() {
    if (!ev.title.trim() || !ev.starts_at) return
    await supabase.from('events').insert({ title: ev.title, location: ev.location, starts_at: new Date(ev.starts_at).toISOString(), created_by: profile.id })
    setEv({ title: '', location: '', starts_at: '' }); flash('Added to the schedule')
  }
  return (
    <div className="grid">
      <section className={`p ${admin ? 'w7' : 'w12'}`}><div className="ch"><h2>Announcements</h2></div><NoticeFeed version={v} onDelete={admin ? remove : undefined} /></section>
      {admin && <div className="w5 stack">
        <section className="p"><div className="ch"><h2>New announcement</h2><span role="status" className="sub">{msg}</span></div>
          <label htmlFor="nt">Title</label><input id="nt" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
          <label htmlFor="nc">Category</label><select id="nc" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.slice(1).map(c => <option key={c}>{c}</option>)}</select>
          <label htmlFor="nb">Message</label><textarea id="nb" rows="3" value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
          <button className="btn full" onClick={publish}>Publish</button></section>
        <section className="p"><div className="ch"><h2>Add to the schedule</h2></div>
          <label htmlFor="et">Title</label><input id="et" value={ev.title} onChange={e => setEv({ ...ev, title: e.target.value })} />
          <label htmlFor="el">Location</label><input id="el" value={ev.location} onChange={e => setEv({ ...ev, location: e.target.value })} />
          <label htmlFor="es">Date and time</label><input id="es" type="datetime-local" value={ev.starts_at} onChange={e => setEv({ ...ev, starts_at: e.target.value })} />
          <button className="btn full" onClick={addEvent}>Add event</button></section>
      </div>}
    </div>
  )
}
