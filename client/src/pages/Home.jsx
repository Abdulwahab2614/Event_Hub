import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
export default function Home() {
  const { org } = useAuth();
  return (
    <div className="home">
      <div className="home-in">
        <div className="brand big">EventHub</div>
        <h1>Run your event from one page to the last check-in</h1>
        <p>Create an event, design its landing page, choose what to ask attendees, and watch registrations arrive. No code, no payments to set up.</p>
        <div className="row">
          {org ? <Link className="btn primary" to={org.role === 'admin' ? '/admin' : '/dashboard'}>Open dashboard</Link> : <><Link className="btn primary" to="/signup">Create an organization</Link><Link className="btn" to="/login">Log in</Link></>}
        </div>
      </div>
    </div>
  );
}
