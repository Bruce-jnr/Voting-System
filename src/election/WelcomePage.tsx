import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  History,
  LockKeyhole,
  Vote,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { SessionUser } from '../api';
import { PublicHeader } from './ElectionShared';

export default function WelcomePage({ user,onLogout }: { user: SessionUser;onLogout:()=>void|Promise<void> }) {
  const navigate = useNavigate();
  return (
    <div className="page-shell">
      <PublicHeader onLogout={onLogout} />
      <main className="welcome">
        <section className="welcome-hero">
          <div className="status-pill">
            <BadgeCheck />
            Student authenticated
          </div>
          <h1>Welcome, {user.fullName}</h1>
          <p className="student-id">
            ID: <strong>{user.indexNumber}</strong>
          </p>
          <p className="lead">
            Your voter key is registered only for {user.electionTitle || 'this election'}.
          </p>
        </section>
        <section className="info-grid">
          <article>
            <div className="feature-icon">
              <LockKeyhole />
            </div>
            <h2>Secret ballot</h2>
            <p>
              Your vote is anonymized. Administrators cannot trace your
              selection back to your identity.
            </p>
          </article>
          <article>
            <div className="feature-icon">
              <History />
            </div>
            <h2>Single submission</h2>
            <p>
              Once confirmed, your ballot is final. Youll receive a
              non-identifying receipt code.
            </p>
          </article>
        </section>
        <section className="election-strip">
          <div>
            <span>ELECTION REGISTRATION</span>
            <h2>{user.electionTitle || 'College General Election'}</h2>
            <p>
              <Clock3 />
              Election availability is enforced by the server
            </p>
          </div>
          <div className="seal">
            <Vote />
          </div>
        </section>
        <div className="welcome-action">
          <button
            className="primary-button large"
            onClick={() => navigate('/ballot')}
          >
            Start voting <ArrowRight />
          </button>
          <small>Estimated time to complete: 2 minutes</small>
        </div>
      </main>
    </div>
  );
}
