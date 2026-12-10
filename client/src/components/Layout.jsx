import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Layout({ children }) {
  const { org, logout } = useAuth(); const nav = useNavigate();
  return (
    <div className="shell">
      <header className="topbar">
        <Link to={org.role === 'admin' ? '/admin' : '/dashboard'} className="brand">EventHub</Link>
        <nav>
          {org.role === 'org' ? (<><NavLink to="/dashboard">Dashboard</NavLink><NavLink to="/events" end>Events</NavLink><NavLink to="/events/new" className="btn small primary">New event</NavLink></>) : <NavLink to="/admin">Admin panel</NavLink>}
        </nav>
        <div className="who">
          {org.logo && <img src={org.logo} alt="" className="avatar" />}
          <span className="who-name">{org.name}</span>
          <button className="btn small ghost" onClick={() => { logout(); nav('/login'); }}>Log out</button>
        </div>
      </header>
      <main className="container">{children}</main>
    </div>
  );
}
