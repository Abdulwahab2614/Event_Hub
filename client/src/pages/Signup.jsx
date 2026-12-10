import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../auth.jsx';
import { EMAIL, PHONE } from '../lib/validate.js';
import { ErrorBox, Field } from '../components/ui.jsx';

export default function Signup() {
  const { login } = useAuth(); const nav = useNavigate();
  const [v, setV] = useState({ name: '', email: '', phone: '', password: '', description: '' }); const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({}); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError('');
    const l = {};
    if (!v.name.trim()) l.name = 'Organization name is required';
    if (!EMAIL.test(v.email)) l.email = 'Enter a valid email';
    if (!PHONE.test(v.phone)) l.phone = 'Enter a valid phone number';
    if (v.password.length < 8 || !/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) l.password = 'Use at least 8 characters with a letter and a number';
    if (logo && logo.size > 3 * 1024 * 1024) l.logo = 'Logo must be under 3 MB';
    setErrors(l); if (Object.keys(l).length) return setError('Please fix the highlighted fields');
    setBusy(true);
    try {
      const f = new FormData(); Object.entries(v).forEach(([k, x]) => f.append(k, x)); if (logo) f.append('logo', logo);
      const r = await api.form('/auth/signup', f); login(r); nav('/dashboard');
    } catch (x) { setErrors(x.errors || {}); setError(x.message); setBusy(false); }
  };
  return (
    <div className="center-page">
      <form className="card auth wide stack" onSubmit={submit} noValidate>
        <Link to="/" className="brand">EventHub</Link><h1>Create your organization</h1>
        <ErrorBox error={error} />
        <Field label="Organization name" error={errors.name}><input value={v.name} onChange={set('name')} maxLength={120} /></Field>
        <div className="grid2">
          <Field label="Email" error={errors.email}><input type="email" autoComplete="email" value={v.email} onChange={set('email')} /></Field>
          <Field label="Phone" error={errors.phone}><input type="tel" value={v.phone} onChange={set('phone')} /></Field>
        </div>
        <Field label="Password" error={errors.password} hint="At least 8 characters, with a letter and a number"><input type="password" autoComplete="new-password" value={v.password} onChange={set('password')} /></Field>
        <Field label="Logo (optional)" error={errors.logo}><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setLogo(e.target.files[0] || null)} /></Field>
        <Field label="Description (optional)"><textarea rows={3} value={v.description} onChange={set('description')} maxLength={1000} /></Field>
        <button className="btn primary" disabled={busy}>{busy ? 'Creating account…' : 'Create organization'}</button>
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
