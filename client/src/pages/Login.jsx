import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../auth.jsx';
import { ErrorBox, Field } from '../components/ui.jsx';

export default function Login() {
  const { org, login } = useAuth(); const nav = useNavigate();
  const [v, setV] = useState({ email: '', password: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (org) return <Navigate to={org.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!v.email || !v.password) return setError('Enter your email and password');
    setBusy(true);
    try { const r = await api.post('/auth/login', v); login(r); nav(r.org.role === 'admin' ? '/admin' : '/dashboard'); } catch (x) { setError(x.message); setBusy(false); }
  };
  return (
    <div className="center-page">
      <form className="card auth stack" onSubmit={submit} noValidate>
        <Link to="/" className="brand">EventHub</Link><h1>Log in</h1>
        <ErrorBox error={error} />
        <Field label="Email"><input type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></Field>
        <button className="btn primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="muted">New here? <Link to="/signup">Create an organization</Link></p>
      </form>
    </div>
  );
}
