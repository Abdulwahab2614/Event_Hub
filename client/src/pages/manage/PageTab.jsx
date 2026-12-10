import { useState } from 'react';
import { api } from '../../lib/api';
import { SECTION_META } from '../../lib/validate.js';
import { ErrorBox, Field } from '../../components/ui.jsx';
import PageView from '../../components/PageView.jsx';
import RegistrationForm from '../../components/RegistrationForm.jsx';

const move = (arr, i, d) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };

function SectionEditor({ s, onChange, onUp, onDown, onRemove, first, last }) {
  const meta = SECTION_META[s.type]; const set = (k, v) => onChange({ ...s, [k]: v });
  const setItem = (i, k, v) => set('items', s.items.map((it, x) => (x === i ? { ...it, [k]: v } : it)));
  return (
    <div className="card stack-s section-ed">
      <div className="row between wrap">
        <label className="row"><input type="checkbox" checked={s.enabled} onChange={(e) => set('enabled', e.target.checked)} /> <strong>{meta.label}</strong></label>
        <div className="row">
          <button type="button" className="btn small" disabled={first} onClick={onUp} aria-label="Move up">Up</button>
          <button type="button" className="btn small" disabled={last} onClick={onDown} aria-label="Move down">Down</button>
          <button type="button" className="btn small ghost danger" onClick={onRemove}>Remove</button>
        </div>
      </div>
      <Field label="Section title"><input value={s.title} onChange={(e) => set('title', e.target.value)} maxLength={100} /></Field>
      {meta.text && <Field label={s.type === 'about' ? 'Text' : 'Details'}><textarea rows={4} value={s.content} onChange={(e) => set('content', e.target.value)} maxLength={5000} /></Field>}
      {meta.labels && (
        <div className="stack-s">
          {s.items.map((it, i) => (
            <div key={i} className="item-ed">
              {Object.entries(meta.labels).map(([k, label]) => (k === 'text'
                ? <textarea key={k} rows={2} placeholder={label} aria-label={label} value={it[k] || ''} onChange={(e) => setItem(i, k, e.target.value)} />
                : <input key={k} placeholder={label} aria-label={label} value={it[k] || ''} onChange={(e) => setItem(i, k, e.target.value)} />))}
              <div className="row"><button type="button" className="btn small" disabled={i === 0} onClick={() => set('items', move(s.items, i, -1))}>Up</button>
                <button type="button" className="btn small" disabled={i === s.items.length - 1} onClick={() => set('items', move(s.items, i, 1))}>Down</button>
                <button type="button" className="btn small ghost danger" onClick={() => set('items', s.items.filter((_, x) => x !== i))}>Delete</button></div>
            </div>
          ))}
          <div><button type="button" className="btn small" onClick={() => set('items', [...s.items, { title: '', subtitle: '', text: '' }])}>Add {s.type === 'faqs' ? 'question' : s.type === 'schedule' ? 'session' : 'entry'}</button></div>
        </div>
      )}
    </div>
  );
}

export default function PageTab({ event, tickets, state, reload, say }) {
  const [page, setPage] = useState(() => structuredClone({ ...event.page, highlights: event.page.highlights || [], sections: event.page.sections || [] }));
  const [preview, setPreview] = useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const setTheme = (k, v) => setPage((p) => ({ ...p, theme: { ...p.theme, [k]: v } }));
  const setSection = (i, s) => setPage((p) => ({ ...p, sections: p.sections.map((x, j) => (j === i ? s : x)) }));
  const addable = Object.keys(SECTION_META);

  const save = async () => {
    setBusy(true); setError('');
    try { await api.put(`/events/${event._id}/page`, { page }); await reload(); say('Landing page saved'); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  if (preview) {
    const preEvent = { ...event, page, org: { name: event.organizerName } };
    return (
      <div className="stack">
        <div className="row between wrap"><div className="alert info">Preview: this is how visitors will see the page (unsaved changes included).</div>
          <div className="row"><button className="btn" onClick={() => setPreview(false)}>Back to editor</button><button className="btn primary" disabled={busy} onClick={save}>Save page</button></div></div>
        <div className="preview-frame"><PageView event={preEvent} tickets={tickets.map((t) => ({ ...t, remaining: t.quantity - t.registered }))} state={state} register={<RegistrationForm fields={event.formFields} tickets={tickets.map((t) => ({ ...t, remaining: t.quantity - t.registered }))} preview />} /></div>
      </div>
    );
  }
  return (
    <div className="stack narrow">
      <ErrorBox error={error} />
      <div className="row between wrap"><p className="muted">Build your page with sections. Save, then publish from the top of this screen.</p>
        <div className="row"><button className="btn" onClick={() => setPreview(true)}>Preview</button><button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save page'}</button></div></div>
      <div className="card stack">
        <h3>Look and feel</h3>
        <div className="grid2">
          <Field label="Template"><select value={page.template} onChange={(e) => setPage({ ...page, template: e.target.value })}><option value="classic">Classic (banner below the title)</option><option value="modern">Modern (full-width banner behind the title)</option></select></Field>
          <Field label="Font"><select value={page.theme.font} onChange={(e) => setTheme('font', e.target.value)}><option value="sans">Sans-serif</option><option value="serif">Serif</option><option value="rounded">Rounded</option><option value="mono">Monospace</option></select></Field>
          <Field label="Accent color"><input type="color" value={page.theme.primary} onChange={(e) => setTheme('primary', e.target.value)} /></Field>
          <Field label="Background color"><input type="color" value={page.theme.background} onChange={(e) => setTheme('background', e.target.value)} /></Field>
          <Field label="Text color"><input type="color" value={page.theme.text} onChange={(e) => setTheme('text', e.target.value)} /></Field>
        </div>
      </div>
      <div className="card stack">
        <h3>Headline</h3>
        <Field label="Page heading"><input value={page.heading || ''} onChange={(e) => setPage({ ...page, heading: e.target.value })} maxLength={150} /></Field>
        <Field label="Tagline"><input value={page.tagline || ''} onChange={(e) => setPage({ ...page, tagline: e.target.value })} maxLength={300} /></Field>
        <Field label="Highlights" hint="One per line"><textarea rows={4} value={page.highlights.join('\n')} onChange={(e) => setPage({ ...page, highlights: e.target.value.split('\n') })} /></Field>
        <p className="muted">Banner and logo are managed in the Details tab.</p>
      </div>
      <h3>Sections</h3>
      {page.sections.length === 0 && <p className="muted">No sections yet. Add one below.</p>}
      {page.sections.map((s, i) => (
        <SectionEditor key={s.id} s={s} first={i === 0} last={i === page.sections.length - 1} onChange={(x) => setSection(i, x)}
          onUp={() => setPage({ ...page, sections: move(page.sections, i, -1) })} onDown={() => setPage({ ...page, sections: move(page.sections, i, 1) })}
          onRemove={() => setPage({ ...page, sections: page.sections.filter((_, j) => j !== i) })} />))}
      <div className="card row wrap"><span>Add section:</span>{addable.map((t) => <button key={t} type="button" className="btn small" onClick={() => setPage({ ...page, sections: [...page.sections, { id: `${t}-${Math.random().toString(36).slice(2, 7)}`, type: t, title: SECTION_META[t].label, content: '', items: [], enabled: true }] })}>{SECTION_META[t].label}</button>)}</div>
    </div>
  );
}
