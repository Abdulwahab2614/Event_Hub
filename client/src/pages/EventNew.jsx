import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import DetailsForm from '../components/DetailsForm.jsx';

export default function EventNew() {
  const nav = useNavigate();
  return (
    <div className="stack narrow">
      <div><h1>Create an event</h1><p className="muted">Step 1 of 5: event details. Next you will design the page, set up the form, add tickets and publish.</p></div>
      <DetailsForm submitLabel="Save and continue" onSubmit={async (v) => { const r = await api.post('/events', v); nav(`/events/${r.event._id}?tab=page`); }} />
    </div>
  );
}
