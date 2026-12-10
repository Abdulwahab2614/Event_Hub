import { useState } from 'react';
import { api } from '../../lib/api';
import { toLocalInput } from '../../lib/validate.js';
import { ErrorBox, Field } from '../../components/ui.jsx';

export default function TicketsTab({ event, tickets, reload, say }) {
  const [rows, setRows] = useState(tickets.map((t) => ({ _id: t._id, name: t.name, quantity: t.quantity, registered: t.registered })));
  const [max, setMax] = useState(event.maxRegistrations || 0);
  const [start, setStart] = useState(toLocalInput(event.regStart)); const [end, setEnd] = useState(toLocalInput(event.regEnd));
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const upd = (i, p) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const save = async () => {
    setBusy(true); setError('');
    try {
      await api.put(`/events/${event._id}/tickets`, { tickets: rows.map(({ _id, name, quantity }) => ({ _id, name, quantity })), maxRegistrations: max, regStart: start ? new Date(start).toISOString() : null, regEnd: end ? new Date(end).toISOString() : null });
      await reload(); say('Tickets saved');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="stack narrow">
      <ErrorBox error={error} />
      <div className="card stack">
        <h3>Ticket categories</h3><p className="muted">Registration is free. Categories decide who registers and how many seats each group gets.</p>
        {rows.map((r, i) => (
          <div className="ticket-row" key={r._id || i}>
            <Field label="Name"><input value={r.name} onChange={(e) => upd(i, { name: e.target.value })} maxLength={80} /></Field>
            <Field label="Seats" hint={r._id ? `${r.registered} taken` : undefined}><input type="number" min="1" value={r.quantity} onChange={(e) => upd(i, { quantity: e.target.value })} /></Field>
            <button className="btn small ghost danger" disabled={rows.length === 1 || r.registered > 0} title={r.registered > 0 ? 'Has registrations' : ''} onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</button>
          </div>))}
        <div><button className="btn small" onClick={() => setRows([...rows, { name: '', quantity: 50, registered: 0 }])}>Add category</button></div>
      </div>
      <div className="card stack">
        <h3>Limits and dates</h3>
        <Field label="Maximum registrations for the whole event" hint="0 means no overall limit; category seats still apply"><input type="number" min="0" value={max} onChange={(e) => setMax(e.target.value)} /></Field>
        <div className="grid2">
          <Field label="Registration opens"><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Registration closes" hint="Registration stops automatically at this time"><input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        </div>
      </div>
      <div><button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save tickets'}</button></div>
    </div>
  );
}
