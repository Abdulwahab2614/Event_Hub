import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../../lib/api';
import { fmtDateTime } from '../../lib/validate.js';
import { Empty, ErrorBox, Modal, Spinner } from '../../components/ui.jsx';

export default function Participants({ event, tickets, say }) {
  const [f, setF] = useState({ search: '', ticket: '', from: '', to: '' }); const [page, setPage] = useState(1);
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [sel, setSel] = useState(null);
  const qs = useCallback((extra = {}) => new URLSearchParams(Object.entries({ ...f, ...extra }).filter(([, v]) => v)).toString(), [f]);
  useEffect(() => {
    const t = setTimeout(() => { setError(''); api.get(`/events/${event._id}/registrations?${qs({ page })}`).then(setData).catch((e) => setError(e.message)); }, 250);
    return () => clearTimeout(t);
  }, [event._id, qs, page]);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const exp = async () => { try { await downloadFile(`/events/${event._id}/registrations/export?${qs()}`, `${event.slug}-participants.csv`); } catch (e) { say(e.message); } };
  return (
    <div className="stack">
      <div className="card filters">
        <input placeholder="Search name, email, phone or ID" aria-label="Search" value={f.search} onChange={set('search')} />
        <select aria-label="Ticket category" value={f.ticket} onChange={set('ticket')}><option value="">All tickets</option>{tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select>
        <input type="date" aria-label="From date" value={f.from} onChange={set('from')} /><input type="date" aria-label="To date" value={f.to} onChange={set('to')} />
        <button className="btn" onClick={exp}>Export CSV</button>
      </div>
      <ErrorBox error={error} />
      {!data ? <Spinner /> : data.items.length === 0 ? <Empty title="No participants found">{Object.values(f).some(Boolean) ? 'Try clearing the filters.' : 'Registrations appear here as people sign up.'}</Empty> : (
        <>
          <div className="table-wrap card"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Ticket</th><th>Registered</th><th /></tr></thead>
            <tbody>{data.items.map((r) => <tr key={r._id}><td>{r.name}</td><td>{r.email}</td><td>{r.phone || '—'}</td><td>{r.ticketName}</td><td>{fmtDateTime(r.createdAt)}</td><td><button className="btn small" onClick={() => setSel(r)}>View</button></td></tr>)}</tbody></table></div>
          <div className="row between"><span className="muted">{data.total} participants</span>
            <div className="row"><button className="btn small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data.page} of {data.pages}</span><button className="btn small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div></div>
        </>
      )}
      {sel && (
        <Modal title={sel.name} onClose={() => setSel(null)}>
          <dl className="details"><dt>Registration ID</dt><dd>{sel.registrationId}</dd><dt>Ticket</dt><dd>{sel.ticketName}</dd><dt>Registered</dt><dd>{fmtDateTime(sel.createdAt)}</dd>
            {event.formFields.map((fl) => <div key={fl.key}><dt>{fl.label}</dt><dd>{Array.isArray(sel.answers?.[fl.key]) ? sel.answers[fl.key].join(', ') : String(sel.answers?.[fl.key] ?? '—')}</dd></div>)}</dl>
        </Modal>
      )}
    </div>
  );
}
