import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { fmtDate, fmtDateTime } from '../lib/validate.js';
import { Spinner } from '../components/ui.jsx';

export default function Confirmation() {
  const { regId } = useParams(); const [r, setR] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get(`/public/registrations/${regId}`).then(setR).catch((e) => setError(e.message)); }, [regId]);
  if (error) return <div className="center-page"><h1>Registration not found</h1><p className="muted">Check the registration ID in your confirmation email.</p></div>;
  if (!r) return <Spinner full />;
  const ev = r.event;
  return (
    <div className="center-page">
      <div className="card ticket-card stack">
        <div><h1>You're registered, {r.name}</h1><p className="muted">A confirmation email was sent to {r.email}.</p></div>
        <div className="ticket-body">
          <div className="stack-s">
            <strong className="big">{ev.name}</strong>
            <span>{fmtDate(ev.date)}, {ev.startTime} to {ev.endTime}</span>
            <span>{ev.mode === 'online' ? 'Online' : ev.venue}</span>
            <span><b>Ticket:</b> {r.ticketName}</span>
            <span><b>Registration ID:</b> <code>{r.registrationId}</code></span>
            <span className="muted">Registered {fmtDateTime(r.createdAt)}</span>
          </div>
          <img src={r.qr} alt={`QR code for ${r.registrationId}`} className="qr" />
        </div>
        <div className="row wrap no-print">
          <a className="btn primary" href={r.qr} download={`${r.registrationId}-ticket.png`}>Download QR ticket</a>
          <button className="btn" onClick={() => window.print()}>Print ticket</button>
          <Link className="btn ghost" to={`/event/${ev.slug}`}>Back to event page</Link>
        </div>
      </div>
    </div>
  );
}
