import { api } from '../../lib/api';
import DetailsForm from '../../components/DetailsForm.jsx';

export default function DetailsTab({ event, reload, say, locked }) {
  if (locked) return <p className="muted">This event can no longer be edited.</p>;
  return <div className="narrow"><DetailsForm initial={event} showSlug submitLabel="Save details" onSubmit={async (v) => { await api.put(`/events/${event._id}`, v); await reload(); say('Details saved'); }} /></div>;
}
