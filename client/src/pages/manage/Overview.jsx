import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { ErrorBox, Spinner } from '../../components/ui.jsx';

function Chart({ data }) {
  if (!data.length) return <p className="muted">No registrations yet.</p>;
  const max = Math.max(...data.map((d) => d.count)); const w = 640, h = 160, bw = Math.min(40, (w - 20) / data.length - 6);
  return (
    <div className="table-wrap"><svg viewBox={`0 0 ${w} ${h + 28}`} className="chart" role="img" aria-label="Registrations per day">
      {data.map((d, i) => { const bh = Math.max(3, (d.count / max) * h); const x = 10 + i * ((w - 20) / data.length) + 3;
        return <g key={d.date}><rect x={x} y={h - bh + 4} width={bw} height={bh} rx="3" fill="var(--teal)" /><text x={x + bw / 2} y={h - bh} textAnchor="middle" fontSize="11" fill="currentColor">{d.count}</text><text x={x + bw / 2} y={h + 20} textAnchor="middle" fontSize="10" fill="currentColor">{d.date.slice(5)}</text></g>; })}
    </svg></div>
  );
}
export default function Overview({ event, tickets }) {
  const [s, setS] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get(`/events/${event._id}/stats`).then(setS).catch((e) => setError(e.message)); }, [event._id, event.regCount, tickets]);
  if (error) return <ErrorBox error={error} />;
  if (!s) return <Spinner />;
  return (
    <div className="stack">
      <div className="stats">
        <div className="stat"><b>{s.total}</b><span>Registrations</span></div>
        <div className="stat"><b>{s.seatsRemaining}</b><span>Seats remaining</span></div>
        <div className="stat"><b>{s.maxRegistrations || '∞'}</b><span>Event limit</span></div>
      </div>
      <section className="card"><h3>By ticket category</h3>
        {s.perTicket.map((t) => (
          <div key={t.id} className="bar-row"><div className="row between"><span>{t.name}</span><span className="muted">{t.registered} / {t.quantity}</span></div>
            <div className="bar"><i style={{ width: `${Math.min(100, (t.registered / t.quantity) * 100)}%` }} /></div></div>))}
      </section>
      <section className="card"><h3>Registrations over time</h3><Chart data={s.overTime} /></section>
    </div>
  );
}
