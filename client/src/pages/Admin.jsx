import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { fmtDate } from '../lib/validate.js';
import { Badge, ErrorBox, Spinner, useToast } from '../components/ui.jsx';

export default function Admin() {
  const [tab, setTab] = useState('orgs'); const [o, setO] = useState(null); const [orgs, setOrgs] = useState(null); const [events, setEvents] = useState(null);
  const [error, setError] = useState(''); const [toast, say] = useToast();
  const load = useCallback(async () => {
    try { const [a, b, c] = await Promise.all([api.get('/admin/overview'), api.get('/admin/orgs'), api.get('/admin/events')]); setO(a); setOrgs(b.orgs); setEvents(c.events); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggleOrg = async (org) => { try { await api.patch(`/admin/orgs/${org._id}/active`, { active: !org.active }); await load(); say(org.active ? 'Organization deactivated' : 'Organization activated'); } catch (e) { say(e.message); } };
  const takedown = async (ev) => {
    const down = ev.status !== 'taken_down';
    if (down && !window.confirm(`Take down "${ev.name}"? It will disappear from the public site.`)) return;
    try { await api.patch(`/admin/events/${ev._id}/takedown`, { takedown: down }); await load(); say(down ? 'Event taken down' : 'Event restored (unpublished)'); } catch (e) { say(e.message); }
  };
  if (error) return <ErrorBox error={error} />;
  if (!o) return <Spinner />;
  return (
    <div className="stack">{toast}
      <h1>Admin panel</h1>
      <div className="stats"><div className="stat"><b>{o.organizations}</b><span>Organizations</span></div><div className="stat"><b>{o.events}</b><span>Events</span></div><div className="stat"><b>{o.registrations}</b><span>Registrations</span></div></div>
      <div className="tabs"><button className={tab === 'orgs' ? 'on' : ''} onClick={() => setTab('orgs')}>Organizations</button><button className={tab === 'events' ? 'on' : ''} onClick={() => setTab('events')}>Events</button></div>
      <div className="card table-wrap">
        {tab === 'orgs' ? (
          <table><thead><tr><th>Name</th><th>Email</th><th>Events</th><th>Registrations</th><th>Status</th><th /></tr></thead>
            <tbody>{orgs.map((x) => <tr key={x._id}><td>{x.name}</td><td>{x.email}</td><td>{x.events}</td><td>{x.registrations}</td><td>{x.active ? 'Active' : 'Deactivated'}</td><td><button className="btn small" onClick={() => toggleOrg(x)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table>
        ) : (
          <table><thead><tr><th>Event</th><th>Organization</th><th>Date</th><th>Registrations</th><th>Status</th><th /></tr></thead>
            <tbody>{events.map((x) => <tr key={x._id}><td>{x.status === 'published' ? <a href={`/event/${x.slug}`} target="_blank" rel="noreferrer">{x.name}</a> : x.name}</td><td>{x.org?.name}</td><td>{fmtDate(x.date)}</td><td>{x.regCount}</td><td><Badge status={x.status} /></td>
              <td><button className="btn small" onClick={() => takedown(x)}>{x.status === 'taken_down' ? 'Restore' : 'Take down'}</button></td></tr>)}</tbody></table>
        )}
      </div>
    </div>
  );
}
