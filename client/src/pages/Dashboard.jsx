import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { fmtDate, fmtDateTime } from '../lib/validate.js';
import { Badge, Empty, ErrorBox, Spinner } from '../components/ui.jsx';

const EventList = ({ items, empty }) => (items.length ? (
  <ul className="list">{items.map((e) => <li key={e._id}><Link to={`/events/${e._id}`}><strong>{e.name}</strong><span className="muted">{fmtDate(e.date)} · {e.regCount} registered</span></Link><Badge status={e.status} /></li>)}</ul>
) : <Empty title={empty[0]}>{empty[1]}</Empty>);

export default function Dashboard() {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get('/dashboard').then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox error={error} />;
  if (!d) return <Spinner />;
  return (
    <div className="stack">
      <div className="row between"><h1>Dashboard</h1><Link to="/events/new" className="btn primary">Create event</Link></div>
      <div className="stats">
        <div className="stat"><b>{d.totals.events}</b><span>Events created</span></div>
        <div className="stat"><b>{d.totals.active}</b><span>Active events</span></div>
        <div className="stat"><b>{d.totals.registrations}</b><span>Total registrations</span></div>
      </div>
      <div className="grid2">
        <section className="card"><h3>Upcoming events</h3><EventList items={d.upcoming} empty={['No upcoming events', 'Create an event to see it here.']} /></section>
        <section className="card"><h3>Past events</h3><EventList items={d.past} empty={['No past events', 'Events appear here after their date.']} /></section>
      </div>
      <section className="card">
        <h3>Recent registrations</h3>
        {d.recent.length ? (
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Event</th><th>Ticket</th><th>When</th></tr></thead>
            <tbody>{d.recent.map((r) => <tr key={r.id}><td>{r.name}<div className="muted">{r.email}</div></td><td>{r.eventId ? <Link to={`/events/${r.eventId}?tab=participants`}>{r.eventName}</Link> : '—'}</td><td>{r.ticketName}</td><td>{fmtDateTime(r.createdAt)}</td></tr>)}</tbody></table></div>
        ) : <Empty title="No registrations yet">Publish an event and share its link to start collecting registrations.</Empty>}
      </section>
    </div>
  );
}
