import { useState } from 'react';
import { Field, ErrorBox, ImageInput } from './ui.jsx';

const CATEGORIES = ['Technology', 'Business', 'Education', 'Music', 'Sports', 'Arts & Culture', 'Health', 'Community', 'Other'];
const blank = { name: '', description: '', category: '', date: '', startTime: '', endTime: '', mode: 'offline', venue: '', onlineLink: '', organizerName: '', contactEmail: '', contactPhone: '', videoUrl: '', banner: '', logo: '', slug: '' };

export default function DetailsForm({ initial, onSubmit, submitLabel = 'Save details', showSlug }) {
  const [v, setV] = useState({ ...blank, ...initial });
  const [errors, setErrors] = useState({}); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    const local = {};
    if (!v.name.trim()) local.name = 'Event name is required';
    if (!v.category) local.category = 'Choose a category';
    if (!v.date) local.date = 'Choose a date';
    if (!v.startTime) local.startTime = 'Choose a start time';
    if (!v.endTime) local.endTime = 'Choose an end time'; else if (v.startTime && v.endTime <= v.startTime) local.endTime = 'End time must be after start time';
    if (v.mode === 'offline' && !v.venue.trim()) local.venue = 'Venue is required for offline events';
    if (!v.organizerName.trim()) local.organizerName = 'Organizer name is required';
    setErrors(local);
    if (Object.keys(local).length) { setBusy(false); setError('Please fix the highlighted fields'); return; }
    try { await onSubmit(v); } catch (x) { setErrors(x.errors || {}); setError(x.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="stack" noValidate>
      <ErrorBox error={error} />
      <div className="card stack">
        <h3>Basics</h3>
        <Field label="Event name" error={errors.name}><input value={v.name} onChange={set('name')} maxLength={150} /></Field>
        <Field label="Description" error={errors.description}><textarea rows={4} value={v.description} onChange={set('description')} maxLength={5000} /></Field>
        <div className="grid2">
          <Field label="Category" error={errors.category}>
            <select value={v.category} onChange={set('category')}><option value="">Select…</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Date" error={errors.date}><input type="date" value={v.date} onChange={set('date')} /></Field>
          <Field label="Start time" error={errors.startTime}><input type="time" value={v.startTime} onChange={set('startTime')} /></Field>
          <Field label="End time" error={errors.endTime}><input type="time" value={v.endTime} onChange={set('endTime')} /></Field>
        </div>
      </div>
      <div className="card stack">
        <h3>Where it happens</h3>
        <div className="seg" role="radiogroup" aria-label="Event mode">
          {['offline', 'online'].map((m) => <button type="button" key={m} role="radio" aria-checked={v.mode === m} className={v.mode === m ? 'on' : ''} onClick={() => set('mode')(m)}>{m === 'offline' ? 'In person' : 'Online'}</button>)}
        </div>
        {v.mode === 'offline'
          ? <Field label="Venue / location" error={errors.venue}><input value={v.venue} onChange={set('venue')} maxLength={300} /></Field>
          : <Field label="Meeting link (optional)" error={errors.onlineLink} hint="Shown on the page, e.g. a Zoom or Meet link"><input value={v.onlineLink} onChange={set('onlineLink')} placeholder="https://" /></Field>}
      </div>
      <div className="card stack">
        <h3>Organizer & contact</h3>
        <div className="grid2">
          <Field label="Organizer name" error={errors.organizerName}><input value={v.organizerName} onChange={set('organizerName')} /></Field>
          <Field label="Contact email" error={errors.contactEmail}><input type="email" value={v.contactEmail} onChange={set('contactEmail')} /></Field>
          <Field label="Contact phone" error={errors.contactPhone}><input value={v.contactPhone} onChange={set('contactPhone')} /></Field>
          <Field label="Promo video link (optional)" error={errors.videoUrl}><input value={v.videoUrl} onChange={set('videoUrl')} placeholder="https://" /></Field>
        </div>
      </div>
      <div className="card stack">
        <h3>Media</h3>
        <div className="grid2">
          <ImageInput label="Event banner" value={v.banner} onChange={set('banner')} error={errors.banner} />
          <ImageInput label="Event logo" value={v.logo} onChange={set('logo')} error={errors.logo} />
        </div>
      </div>
      {showSlug && (
        <div className="card">
          <Field label="Public link" error={errors.slug} hint="Lowercase letters, numbers and hyphens">
            <div className="slug"><span>{window.location.origin}/event/</span><input value={v.slug} onChange={set('slug')} /></div>
          </Field>
        </div>
      )}
      <div><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button></div>
    </form>
  );
}
