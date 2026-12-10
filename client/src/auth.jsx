import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './lib/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me').then((r) => setOrg(r.org)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);
  const login = ({ token, org }) => { localStorage.setItem('token', token); setOrg(org); };
  const logout = () => { localStorage.removeItem('token'); setOrg(null); };
  return <Ctx.Provider value={{ org, loading, login, logout }}>{children}</Ctx.Provider>;
}
