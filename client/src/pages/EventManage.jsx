import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { Badge, ErrorBox, Spinner, useToast } from '../components/ui.jsx';
import Overview from './manage/Overview.jsx';
import DetailsTab from './manage/DetailsTab.jsx';
import PageTab from './manage/PageTab.jsx';
import FormTab from './manage/FormTab.jsx';
import TicketsTab from './manage/TicketsTab.jsx';
import Participants from './manage/Participants.jsx';

const TABS = [['overview', 'Overview'], ['details', 'Details'], ['page', 'Landing page'], ['form', 'Registration form'], ['tickets', 'Tickets'], ['participants', 'Participants']];

export default function EventManage() {
  const { id } = useParams(); const nav = useNavigate();
  const [sp, setSp] = useSearchParams(); const tab = TABS.some((t) => t[0] === sp.get('tab')) ? sp.get('tab') : 'overview';
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [toast, say] = useToast();
  const load = useCallback(() => api.get(`/events/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);
  if (error) return <div className="stack"><ErrorBox error={error} /><Link to="/events">Back to events</Link></div>;
  if (!data) return <Spinner />;
  const { event, tickets, state } = data;
  const locked = ['cancelled', 'taken_down'].includes(event.status);
  const link = `${window.location.origin}/event/${event.slug}`;

  const act = async (action, confirmMsg, done) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    try { await api.post(`/events/${id}/status`, { action }); await load(); say(done); } catch (e) { say(e.message); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this event and all its registrations? This cannot be undone.')) return;
    try { await api.del(`/events/${id}`); nav('/events'); } catch (e) { say(e.message); }
  };
  const common = { event, tickets, state, reload: load, say };
  const steps = [['Details', true], ['Landing page', (event.page?.sections || []).some((s) => s.enabled)], ['Form', event.formFields.length > 0], ['Tickets', tickets.length > 0], ['Published', event.status === 'published']];

  return (
    <div className="stack">
      {toast}
      <div className="row between wrap">
        <div><Link to="/events" className="muted">← All events</Link><h1>{event.name} <Badge status={event.status} /></h1></div>
        {!locked && (
          <div className="row wrap">
            {event.status === 'published'
              ? <button className="btn" onClick={() => act('unpublish', null, 'Unpublished')}>Unpublish</button>
              : <button className="btn primary" onClick={() => act('publish', null, 'Published')}>Publish</button>}
            {event.status === 'published' && (event.registrationsClosed
              ? <button className="btn" onClick={() => act('reopen', null, 'Registrations reopened')}>Reopen registrations</button>
              : <button className="btn" onClick={() => act('close', 'Stop accepting new registrations?', 'Registrations closed')}>Close registrations</button>)}
            <button className="btn danger" onClick={() => act('cancel', 'Cancel this event? Registrations will close and it will be hidden.', 'Event cancelled')}>Cancel event</button>
          </div>
        )}
        <button className="btn ghost danger" onClick={remove}>Delete</button>
      </div>
      {event.status === 'taken_down' && <div className="alert">The platform admin has taken this event down. Contact support if you think this is a mistake.</div>}
      {event.status === 'published' && <div className="linkbar"><a href={link} target="_blank" rel="noreferrer">{link}</a><button className="btn small" onClick={() => navigator.clipboard?.writeText(link).then(() => say('Link copied'))}>Copy link</button></div>}
      <ol className="steps" aria-label="Setup progress">{steps.map(([n, ok]) => <li key={n} className={ok ? 'done' : ''}>{n}</li>)}</ol>
      <div className="tabs" role="tablist">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setSp({ tab: k })}>{n}</button>)}</div>
      {tab === 'overview' && <Overview {...common} />}
      {tab === 'details' && <DetailsTab {...common} locked={locked} />}
      {tab === 'page' && <PageTab {...common} />}
      {tab === 'form' && <FormTab {...common} />}
      {tab === 'tickets' && <TicketsTab {...common} />}
      {tab === 'participants' && <Participants {...common} />}
    </div>
  );
}
