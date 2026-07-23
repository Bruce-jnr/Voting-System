import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Bell, CheckCircle2, ChevronRight, CircleAlert, FileSpreadsheet, History, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareText, Pause, Play, Plus, RefreshCw, Search, Settings, ShieldCheck, UploadCloud, UserCircle, Users, Vote, X } from 'lucide-react';
import { api, type SessionUser } from '../api';
import { Busy, ErrorBox, Empty, Field, date, initials, type Dashboard, type Election, type Page, nav } from './AdminShared';import Overview from './Overview';
import Elections from './Elections';
import Voters from './Voters';
import ImportVoters from './ImportVoters';
import Results from './Results';
import Logs from './Logs';
export default function AdminShell({
  user,
  onLogout,
}: {
  user: SessionUser;
  onLogout: () => void;
}) {
  const [page, setPage] = useState<Page>('Overview'),
    [mobile, setMobile] = useState(false),
    [elections, setElections] = useState<Election[]>([]),
    [resultElection, setResultElection] = useState<number | null>(null);
  useEffect(() => {
    api<{ elections: Election[] }>('/admin/elections')
      .then((x) => setElections(x.elections))
      .catch(() => {});
  }, [page]);
  const openResults = (id: number) => {
    setResultElection(id);
    setPage('Results');
  };
  return (
    <div className="admin-shell">
      <aside className={mobile ? 'open' : ''}>
        <div className="admin-brand">
          <div className="brand">
            <span className="brand-mark">
              <ShieldCheck />
            </span>
            <span>Election Manager</span>
          </div>
          <button onClick={() => setMobile(false)}>
            <X />
          </button>
        </div>
        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={page === label ? 'active' : ''}
              onClick={() => {
                setPage(label);
                setMobile(false);
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="aside-bottom">
          <button>
            <Settings />
            Settings
          </button>
          <div className="admin-user">
            <span>{initials(user.fullName)}</span>
            <div>
              <strong>{user.fullName}</strong>
              <small>{user.role.replace('_', ' ')}</small>
            </div>
            <button className="admin-logout" onClick={onLogout}>
              <LogOut />
            </button>
          </div>
        </div>
      </aside>
      <section className="admin-main">
        <header>
          <button className="mobile-menu" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <div className="admin-header-title">
            <span>{elections[0]?.title || 'COLLEGE ELECTION SYSTEM'}</span>
            {elections[0] && (
              <strong>
                <i />
                {elections[0].status}
              </strong>
            )}
          </div>
          <div className="admin-tools">
            <button>
              <Search />
            </button>
            <button>
              <Bell />
            </button>
            <span className="header-avatar">{initials(user.fullName)}</span>
          </div>
        </header>
        {page === 'Overview' ? (
          <Overview />
        ) : page === 'Elections' ? (
          <Elections onResults={openResults} />
        ) : page === 'Voters' ? (
          <Voters />
        ) : page === 'Import voters' ? (
          <ImportVoters />
        ) : page === 'Results' ? (
          <Results
            elections={elections}
            selected={resultElection}
            setSelected={setResultElection}
          />
        ) : page === 'SMS logs' ? (
          <Logs kind="sms" />
        ) : (
          <Logs kind="audit" />
        )}
      </section>
    </div>
  );
}
