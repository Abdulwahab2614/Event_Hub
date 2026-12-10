import { useState } from 'react';
import { validateField } from '../lib/validate.js';
import { ErrorBox } from './ui.jsx';

export default function RegistrationForm({ fields, tickets, onSubmit, disabled, preview }) {
  const [vals, setVals] = useState({}); const [ticketId, setTicketId] = useState('');
  const [errors, setErrors] = useState({}); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k, v) => { setVals((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: '' })); };
  const toggle = (k, o) => { const cur = vals[k] || []; set(k, cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]); };

  const submit = async (e) => {
    e.preventDefault(); if (preview || disabled) return;
    const local = {};
    if (!ticketId) local.ticketId = 'Choose a ticket category';
    fields.forEach((f) => { const m = validateField(f, vals[f.key]); if (m) local[f.key] = m; });
    setErrors(local); setError('');
    if (Object.keys(local).length) { setError('Please fix the highlighted fields'); return; }
    setBusy(true);
    try { await onSubmit({ ticketId, answers: vals }); } catch (x) { setErrors(x.errors || {}); setError(x.message); } finally { setBusy(false); }
  };

  return (
    <form className="rf" onSubmit={submit} noValidate>
      <ErrorBox error={error} />
      <fieldset disabled={disabled} className="rf-set">
        <div className="rf-group">
          <div className="rf-label">Ticket category <span className="req">*</span></div>
          <div className="tickets">
            {tickets.map((t) => {
              const out = (t.remaining ?? t.quantity) <= 0;
              return (
                <label key={t._id} className={`ticket ${ticketId === t._id ? 'on' : ''} ${out ? 'out' : ''}`}>
                  <input type="radio" name="ticket" checked={ticketId === t._id} disabled={out} onChange={() => { setTicketId(t._id); setErrors((p) => ({ ...p, ticketId: '' })); }} />
                  <strong>{t.name}</strong><span>{out ? 'Sold out' : `${t.remaining ?? t.quantity} left`}</span>
                </label>
              );
            })}
          </div>
          {errors.ticketId && <span className="err">{errors.ticketId}</span>}
        </div>
        {fields.map((f) => {
          const id = `f-${f.key}`; const val = vals[f.key] ?? '';
          return (
            <div className="rf-group" key={f.key}>
              <label className="rf-label" htmlFor={id}>{f.label} {f.required && <span className="req">*</span>}</label>
              {f.type === 'textarea' && <textarea id={id} rows={4} value={val} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} />}
              {['text', 'email', 'phone', 'number', 'date'].includes(f.type) && <input id={id} type={f.type === 'phone' ? 'tel' : f.type} value={val} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} inputMode={f.type === 'number' ? 'decimal' : undefined} />}
              {f.type === 'dropdown' && <select id={id} value={val} onChange={(e) => set(f.key, e.target.value)}><option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>}
              {f.type === 'radio' && <div className="opts">{f.options.map((o) => <label key={o}><input type="radio" name={f.key} checked={val === o} onChange={() => set(f.key, o)} /> {o}</label>)}</div>}
              {f.type === 'checkbox' && <div className="opts">{f.options.map((o) => <label key={o}><input type="checkbox" checked={(vals[f.key] || []).includes(o)} onChange={() => toggle(f.key, o)} /> {o}</label>)}</div>}
              {errors[f.key] && <span className="err">{errors[f.key]}</span>}
            </div>
          );
        })}
        <button className="lp-btn full" disabled={busy || preview}>{preview ? 'Preview only' : busy ? 'Registering…' : 'Complete registration'}</button>
      </fieldset>
    </form>
  );
}
