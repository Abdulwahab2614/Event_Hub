import { useState } from 'react';
import { api } from '../../lib/api';
import { CHOICE, FIELD_TYPES } from '../../lib/validate.js';
import { ErrorBox, Field } from '../../components/ui.jsx';

const PRESETS = [
  ['College / university', 'text'], ['Course / branch', 'text'], ['Year of study', 'dropdown', ['1st year', '2nd year', '3rd year', '4th year']],
  ['Company', 'text'], ['Designation', 'text'], ['Age', 'number'], ['Gender', 'radio', ['Female', 'Male', 'Other', 'Prefer not to say']], ['Address', 'textarea'],
];
const move = (arr, i, d) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };

export default function FormTab({ event, reload, say }) {
  const [fields, setFields] = useState(() => structuredClone(event.formFields));
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const upd = (i, patch) => setFields((f) => f.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const add = (label = 'New field', type = 'text', options = []) => setFields((f) => [...f, { label, type, required: false, options, key: undefined }]);
  const save = async () => {
    setBusy(true); setError('');
    try { await api.put(`/events/${event._id}/form`, { fields }); await reload(); say('Form saved'); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="stack narrow">
      <div className="row between wrap"><p className="muted">These fields appear on the public page automatically. An Email field is required.</p><button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save form'}</button></div>
      <ErrorBox error={error} />
      {fields.map((f, i) => (
        <div className="card stack-s" key={f.key || `n${i}`}>
          <div className="grid3">
            <Field label="Label"><input value={f.label} onChange={(e) => upd(i, { label: e.target.value })} maxLength={100} /></Field>
            <Field label="Type"><select value={f.type} onChange={(e) => upd(i, { type: e.target.value })}>{FIELD_TYPES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Field>
            <Field label="Required?"><select value={f.required ? 'y' : 'n'} onChange={(e) => upd(i, { required: e.target.value === 'y' })}><option value="y">Mandatory</option><option value="n">Optional</option></select></Field>
          </div>
          {CHOICE.includes(f.type) && <Field label="Options" hint="One per line"><textarea rows={3} value={(f.options || []).join('\n')} onChange={(e) => upd(i, { options: e.target.value.split('\n') })} /></Field>}
          {['text', 'textarea'].includes(f.type) && <div className="grid2"><Field label="Min length"><input type="number" min="0" value={f.minLength ?? ''} onChange={(e) => upd(i, { minLength: e.target.value })} /></Field><Field label="Max length"><input type="number" min="1" value={f.maxLength ?? ''} onChange={(e) => upd(i, { maxLength: e.target.value })} /></Field></div>}
          {f.type === 'number' && <div className="grid2"><Field label="Minimum"><input type="number" value={f.min ?? ''} onChange={(e) => upd(i, { min: e.target.value })} /></Field><Field label="Maximum"><input type="number" value={f.max ?? ''} onChange={(e) => upd(i, { max: e.target.value })} /></Field></div>}
          <div className="row"><button className="btn small" disabled={i === 0} onClick={() => setFields(move(fields, i, -1))}>Up</button><button className="btn small" disabled={i === fields.length - 1} onClick={() => setFields(move(fields, i, 1))}>Down</button>
            <button className="btn small ghost danger" onClick={() => setFields(fields.filter((_, j) => j !== i))}>Remove field</button></div>
        </div>
      ))}
      <div className="card stack-s"><strong>Add a field</strong>
        <div className="row wrap"><button className="btn small primary" onClick={() => add()}>Custom field</button>{PRESETS.map(([l, t, o]) => <button key={l} className="btn small" onClick={() => add(l, t, o || [])}>{l}</button>)}</div></div>
    </div>
  );
}
