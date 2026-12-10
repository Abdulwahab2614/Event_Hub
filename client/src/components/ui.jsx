import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export const Spinner = ({ full }) => <div className={full ? 'center-page' : 'spinner-wrap'}><div className="spinner" role="status" aria-label="Loading" /></div>;
export const Empty = ({ title, children }) => <div className="empty"><h3>{title}</h3><p>{children}</p></div>;
export const ErrorBox = ({ error }) => (error ? <div className="alert" role="alert">{error}</div> : null);
export const Badge = ({ status }) => <span className={`badge b-${status}`}>{{ taken_down: 'taken down' }[status] || status}</span>;

export function Field({ label, error, hint, children }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="err">{error}</span>}
    </label>
  );
}

export function ImageInput({ label, value, onChange, error }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setBusy(true); setErr('');
    try { onChange(await api.upload(file)); } catch (x) { setErr(x.message); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="img-input">
        {value ? <img src={value} alt="" /> : <div className="img-ph">No image</div>}
        <div>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={pick} disabled={busy} aria-label={label} />
          {value && <button type="button" className="btn small ghost" onClick={() => onChange('')}>Remove</button>}
          {busy && <span className="hint"> Uploading…</span>}
        </div>
      </div>
      {(err || error) && <span className="err">{err || error}</span>}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h3>{title}</h3><button className="btn small ghost" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </div>
  );
}
export function useToast() {
  const [msg, setMsg] = useState('');
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 3000); return () => clearTimeout(t); }, [msg]);
  return [msg ? <div className="toast" role="status">{msg}</div> : null, setMsg];
}
