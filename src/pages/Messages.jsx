import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { useDirectory } from '../lib/hooks.js'
import { Empty } from '../components/Charts.jsx'

const fmt = d => new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function Messages() {
  const { profile: me } = useAuth()
  const dir = useDirectory()
  const [msgs, setMsgs] = useState([])
  const [box, setBox] = useState('inbox')
  const [open, setOpen] = useState(null)
  const [f, setF] = useState({ to: '', subject: '', body: '' })
  const [note, setNote] = useState('')
  const load = () => supabase.from('messages').select('*').order('created_at', { ascending: false }).then(({ data }) => setMsgs(data || []))
  useEffect(() => { load() }, [])
  const name = id => dir.find(d => d.id === id)?.full_name || 'Unknown'
  const inbox = msgs.filter(m => m.recipient_id === me.id)
  const sent = msgs.filter(m => m.sender_id === me.id)
  const unread = inbox.filter(m => !m.read_at).length
  const recipients = dir.filter(d => d.id !== me.id && (me.role !== 'student' || d.role !== 'student'))
  async function openMsg(m) {
    setOpen(open === m.id ? null : m.id)
    if (box === 'inbox' && !m.read_at) { await supabase.rpc('mark_read', { msg: m.id }); load() }
  }
  async function send() {
    if (!f.to || !f.subject.trim() || !f.body.trim()) return setNote('Pick a recipient and fill in the subject and message.')
    const { error } = await supabase.from('messages').insert({ recipient_id: f.to, subject: f.subject, body: f.body })
    if (error) return setNote('Could not send: ' + error.message)
    setF({ to: '', subject: '', body: '' }); setNote(''); load(); setBox('sent')
  }
  const list = box === 'inbox' ? inbox : sent
  return (
    <section className="p w12">
      <div className="ch"><div className="tabs" role="tablist" style={{ margin: 0 }}>
        <button role="tab" aria-selected={box === 'inbox'} onClick={() => setBox('inbox')}>Inbox{unread ? ` (${unread})` : ''}</button>
        <button role="tab" aria-selected={box === 'sent'} onClick={() => setBox('sent')}>Sent</button>
        <button role="tab" aria-selected={box === 'new'} onClick={() => setBox('new')}>New message</button></div></div>
      {box === 'new' ? <div style={{ maxWidth: 560 }}>
        <label htmlFor="mt">To</label><select id="mt" value={f.to} onChange={e => setF({ ...f, to: e.target.value })}><option value="">Choose a person</option>{recipients.map(d => <option key={d.id} value={d.id}>{d.full_name || 'No name'} ({d.role})</option>)}</select>
        <label htmlFor="ms">Subject</label><input id="ms" value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} />
        <label htmlFor="mb">Message</label><textarea id="mb" rows="5" value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
        <div className="err" role="alert">{note}</div><button className="btn" onClick={send}>Send message</button></div>
      : list.length === 0 ? <Empty icon="mail" title={box === 'inbox' ? 'Your inbox is empty' : 'You have not sent anything yet'} />
      : list.map(m => <div key={m.id} className="msg">
        <button className="msg-h" onClick={() => openMsg(m)} aria-expanded={open === m.id}>
          <span className="grow"><b style={{ fontWeight: box === 'inbox' && !m.read_at ? 700 : 500 }}>{box === 'inbox' ? name(m.sender_id) : 'To ' + name(m.recipient_id)}</b><span className="sub"> {m.subject}</span></span>
          {box === 'inbox' && !m.read_at && <span className="chip bad">New</span>}<span className="sub">{fmt(m.created_at)}</span></button>
        {open === m.id && <p className="msg-b">{m.body}</p>}</div>)}
    </section>
  )
}
