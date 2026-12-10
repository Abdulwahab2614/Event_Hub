import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import PageView from '../components/PageView.jsx';
import RegistrationForm from '../components/RegistrationForm.jsx';
import { Spinner } from '../components/ui.jsx';

export default function PublicEvent() {
  const { slug } = useParams(); const nav = useNavigate();
  const [data, setData] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get(`/public/events/${slug}`).then((d) => { setData(d); document.title = d.event.name; }).catch((e) => setError(e.message)); }, [slug]);
  if (error) return <div className="center-page"><h1>Event not found</h1><p className="muted">This event does not exist or is not published.</p></div>;
  if (!data) return <Spinner full />;
  const { event, tickets, state } = data;
  const submit = async (payload) => {
    try { const r = await api.post(`/public/events/${slug}/register`, payload); nav(`/registration/${r.registrationId}`); }
    catch (e) { if (e.status === 409) api.get(`/public/events/${slug}`).then(setData).catch(() => {}); throw e; } // refresh seats on conflict
  };
  return <PageView event={event} tickets={tickets} state={state} register={state.open ? <RegistrationForm fields={event.formFields} tickets={tickets} onSubmit={submit} /> : null} />;
}
