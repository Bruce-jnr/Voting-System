import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  UploadCloud,
  UserCircle,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { api, type SessionUser } from '../api';
import {
  Busy,
  ErrorBox,
  Empty,
  Field,
  date,
  initials,
  type Dashboard,
  type Election,
  type Page,
  nav,
} from './AdminShared';
export default function Overview() {
  const [data, setData] = useState<Dashboard | null>(null),
    [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    api<Dashboard>('/admin/dashboard')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  if (error)
    return (
      <main className="admin-content">
        <ErrorBox message={error} retry={load} />
      </main>
    );
  if (!data)
    return (
      <main className="admin-content">
        <Busy />
      </main>
    );
  const delivery = data.sms.total
    ? Math.round((data.sms.delivered / data.sms.total) * 100)
    : 0;
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Dashboard overview</h1>
          <p>Live election activity and system health.</p>
        </div>
        <button className="secondary-button" onClick={load}>
          <RefreshCw />
          Refresh
        </button>
      </div>
      {!data.election && (
        <ErrorBox message="No election has been created. Open Elections to create one." />
      )}
      <section className="metric-grid">
        <article>
          <small>REGISTERED VOTERS</small>
          <strong>{Number(data.voters.total).toLocaleString()}</strong>
          <p>{data.voters.active} active accounts</p>
        </article>
        <article>
          <small>VOTES CAST</small>
          <strong>{Number(data.votesCast).toLocaleString()}</strong>
          <p>{data.turnout}% turnout</p>
        </article>
        <article>
          <small>ELIGIBLE VOTERS</small>
          <strong>{Number(data.voters.eligible).toLocaleString()}</strong>
          <p>{data.voters.activated} passwords configured</p>
        </article>
        <article>
          <small>SMS DELIVERY</small>
          <strong>{delivery}%</strong>
          <p>
            {data.sms.failed} failed {data.sms.pending} pending
          </p>
        </article>
      </section>
      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-title">
            <div>
              <h2>Current election</h2>
              <p>Database status and voting window</p>
            </div>
            {data.election && (
              <span
                className={`admin-badge ${data.election.status.toLowerCase()}`}
              >
                {data.election.status}
              </span>
            )}
          </div>
          {data.election ? (
            <div className="election-live">
              <Vote />
              <div>
                <h3>{data.election.title}</h3>
                <p>Opens {date(data.election.startAt)}</p>
                <p>Closes {date(data.election.closeAt)}</p>
              </div>
            </div>
          ) : (
            <Empty
              title="No election"
              body="Create an election to begin configuration."
            />
          )}
        </article>
        <article className="panel">
          <div className="panel-title">
            <div>
              <h2>Recent activity</h2>
              <p>Latest administrative actions</p>
            </div>
          </div>
          {data.activity.length ? (
            data.activity.map((item) => (
              <div className="activity" key={item.id}>
                <span className="activity-icon">
                  <History />
                </span>
                <div>
                  <strong>{item.action.replaceAll('_', ' ')}</strong>
                  <small>
                    {item.actor || 'System'}  {item.entityType || 'SYSTEM'}
                  </small>
                </div>
                <time>{date(item.createdAt)}</time>
              </div>
            ))
          ) : (
            <Empty title="No activity" body="Actions will appear here." />
          )}
        </article>
      </section>
    </main>
  );
}
