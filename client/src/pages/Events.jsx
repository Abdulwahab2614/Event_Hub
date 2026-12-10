import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { fmtDate } from '../lib/validate.js';
import { Badge, Empty, ErrorBox, Spinner } from '../components/ui.jsx';

export default function Events() {
  const [events, setEvents] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get('/events').then((r) => setEvents(r.events)).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox error={error} />;
  if (!events) return <Spinner />;
  return (
    <div className="stack">
      <div className="row between"><h1>Your events</h1><Link to="/events/new" className="btn primary">Create event</Link></div>
      {events.length === 0 ? <Empty title="No events yet">Create your first event and build its landing page in a few steps.</Empty> : (
        <div className="cards">{events.map((e) => (
          <Link key={e._id} to={`/events/${e._id}`} className="card event-card">
            <div className="thumb" style={e.banner ? { backgroundImage: `url(${e.banner})` } : undefined} />
            <div className="stack-s"><div className="row between"><strong>{e.name}</strong><Badge status={e.status} /></div>
              <span className="muted">{fmtDate(e.date)} · {e.startTime}</span><span className="muted">{e.regCount}{e.maxRegistrations ? ` / ${e.maxRegistrations}` : ''} registered</span></div>
          </Link>))}</div>
      )}
    </div>
  );
}
