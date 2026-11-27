import Icon from './Icon.jsx'

export const Empty = ({ icon = 'chart', title, hint }) => (
  <div className="empty"><Icon name={icon} size={22} /><b>{title}</b>{hint && <span>{hint}</span>}</div>
)

export function TrendChart({ data, target }) {
  const pts = data.map((d, i) => ({ ...d, i })).filter(d => d.v != null)
  if (!pts.length) return <Empty title="No attendance recorded yet" hint="Teachers record it from Roll call. The trend appears after the first day." />
  const W = 640, H = 250, L = 44, R = 16, T = 14, B = 32
  const lo = Math.min(60, Math.floor(Math.min(...pts.map(p => p.v), target) / 10) * 10)
  const x = i => L + i * (W - L - R) / Math.max(data.length - 1, 1)
  const y = v => T + (100 - v) * (H - T - B) / (100 - lo)
  const ticks = []; for (let t = lo; t <= 100; t += 10) ticks.push(t)
  const line = pts.map(p => `${x(p.i)},${y(p.v)}`).join(' ')
  const area = `${x(pts[0].i)},${H - B} ${line} ${x(pts[pts.length - 1].i)},${H - B}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Attendance rate for the last ${data.length} days against a ${target} percent target`}>
      <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity=".28" /><stop offset="1" stopColor="var(--primary)" stopOpacity="0" /></linearGradient></defs>
      {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid-line" /><text x={L - 10} y={y(t) + 4} textAnchor="end">{t}%</text></g>)}
      <line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke="var(--warn)" strokeDasharray="5 5" strokeWidth="1.5" />
      <text x={W - R} y={y(target) - 7} textAnchor="end" style={{ fill: 'var(--warn)' }}>Target {target}%</text>
      <polygon points={area} fill="url(#tg)" />
      <polyline points={line} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map(p => <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r="4" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2"><title>{p.label}: {p.v}%</title></circle>)}
      {data.map((d, i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{d.label}</text>)}
    </svg>
  )
}

export function StackedBars({ rows }) {
  if (!rows.length) return <Empty title="Nothing recorded for today" hint="Bars appear once a teacher saves today's roll call." />
  const W = 640, H = 250, L = 36, R = 8, T = 12, B = 32
  const mx = Math.max(...rows.map(r => r.p + r.l + r.a))
  const top = Math.max(10, Math.ceil(mx / 10) * 10)
  const y = v => T + (top - v) * (H - T - B) / top
  const band = (W - L - R) / rows.length, bw = Math.min(46, band * .55)
  const ticks = [0, 1, 2, 3, 4].map(i => Math.round(top * i / 4))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Today's attendance by class">
      {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid-line" /><text x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
      {rows.map((r, i) => {
        const cx = L + band * i + band / 2; let base = 0
        return <g key={r.name}>
          {[[r.p, 'var(--ok)', 'Present'], [r.l, 'var(--warn)', 'On leave'], [r.a, 'var(--bad)', 'Absent']].map(([n, c, l]) => {
            if (!n) return null; const y1 = y(base + n), h = y(base) - y1; base += n
            return <rect key={l} x={cx - bw / 2} y={y1} width={bw} height={Math.max(h - 1, 1)} rx="3" fill={c}><title>{r.name}, {l}: {n}</title></rect>
          })}
          <text x={cx} y={H - 8} textAnchor="middle">{r.name}</text>
        </g>
      })}
    </svg>
  )
}

export function Donut({ p, l, a }) {
  const tot = p + l + a, r = 62, c = 2 * Math.PI * r
  let off = 0
  const seg = [[p, 'var(--ok)'], [l, 'var(--warn)'], [a, 'var(--bad)']]
  return (
    <svg viewBox="0 0 170 170" role="img" aria-label={`${p} present, ${l} on leave, ${a} absent`} style={{ maxWidth: 210, margin: '0 auto' }}>
      <circle cx="85" cy="85" r={r} fill="none" stroke="var(--raised)" strokeWidth="16" />
      {seg.map(([n, col], i) => { const len = n / tot * c; const el = n ? <circle key={i} cx="85" cy="85" r={r} fill="none" stroke={col} strokeWidth="16" strokeDasharray={`${Math.max(len - 2, 0)} ${c - Math.max(len - 2, 0)}`} strokeDashoffset={-off} transform="rotate(-90 85 85)" /> : null; off += len; return el })}
      <text x="85" y="86" textAnchor="middle" style={{ fill: 'var(--text)', fontSize: 28, fontWeight: 600 }}>{Math.round(100 * p / tot)}%</text>
      <text x="85" y="106" textAnchor="middle">present today</text>
    </svg>
  )
}
