import { useEffect, useMemo, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gauge,
  HelpCircle,
  History,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  UploadCloud,
  UserCircle,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { activity, categories } from './data';
import { api, authApi, type SessionUser } from './api';

type Selections = Record<string, string>;

const demoUser = { name: 'Ama Mensah', index: 'NSC240001' };

function Brand({ admin = false }: { admin?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <ShieldCheck size={21} />
      </span>
      <span>{admin ? 'Election Manager' : 'Academic Integrity System'}</span>
    </div>
  );
}

function PublicHeader() {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <button className="unstyled" onClick={() => navigate('/')}>
        <Brand />
      </button>
      <button className="icon-button" aria-label="Account">
        <UserCircle />
      </button>
    </header>
  );
}

function Progress({ step }: { step: number }) {
  const labels = ['Vote', 'Review', 'Confirm'];
  return (
    <div className="progress" aria-label={`Step ${step} of 3`}>
      {labels.map((label, index) => (
        <div
          className={`progress-step ${index + 1 <= step ? 'active' : ''}`}
          key={label}
        >
          <span>{index + 1 < step ? <Check size={14} /> : index + 1}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

function Login({ onAuthenticated }: { onAuthenticated: (user: SessionUser) => void }) {
  const navigate = useNavigate();
  const [index, setIndex] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!index.trim() || !password)
      return setError('Enter your index number and password to continue.');
    setError('');
    setBusy(true);
    try {
      const { user } = await authApi.login(index.trim(), password);
      sessionStorage.setItem('election-user', JSON.stringify(user));
      onAuthenticated(user);
      navigate(user.role === 'VOTER' ? '/welcome' : '/admin', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="page-shell">
      <PublicHeader />
      <main className="center-stage">
        <div className="ambient one" />
        <div className="ambient two" />
        <section className="login-card">
          <div className="login-heading">
            <div className="round-illustration">
              <Vote />
            </div>
            <p className="eyebrow">2026 SRC GENERAL ELECTION</p>
            <h1>Secure voter login</h1>
            <p>Access your ballot with your institutional credentials.</p>
          </div>
          <form onSubmit={submit}>
            <label>
              Index number
              <input
                autoFocus
                value={index}
                onChange={(e) => setIndex(e.target.value)}
                placeholder="e.g. NSC240001"
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  type={show ? 'text' : 'password'}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label="Toggle password"
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && (
              <div className="form-error">
                <CircleHelp size={17} />
                {error}
              </div>
            )}
            <button className="primary-button full" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" />
                  Verifying…
                </>
              ) : (
                <>
                  Secure login <ArrowRight size={19} />
                </>
              )}
            </button>
            <button className="text-button" type="button">
              Forgot your password?
            </button>
          </form>
          <div className="security-note">
            <LockKeyhole size={18} />
            <span>
              Your session is encrypted. Ballot choices are never associated
              with your identity.
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

function Welcome({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  return (
    <div className="page-shell">
      <PublicHeader />
      <main className="welcome">
        <section className="welcome-hero">
          <div className="status-pill">
            <BadgeCheck size={17} /> Student authenticated
          </div>
          <h1>Welcome, {user.fullName}</h1>
          <p className="student-id">
            ID: <strong>{user.indexNumber}</strong>
          </p>
          <p className="lead">
            You’re eligible to participate in the 2026 SRC General Election.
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
              Once confirmed, your ballot is final. You’ll receive a
              non-identifying receipt code.
            </p>
          </article>
        </section>
        <section className="election-strip">
          <div>
            <span>NOW OPEN</span>
            <h2>2026 SRC General Election</h2>
            <p>
              <Clock3 size={16} /> Polls close today at 5:00 PM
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

function Ballot({
  selections,
  setSelections,
}: {
  selections: Selections;
  setSelections: (s: Selections) => void;
}) {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const category = categories[current];
  const selected = selections[category.id];
  const choose = (id: string) =>
    setSelections({ ...selections, [category.id]: id });
  const next = () =>
    current < categories.length - 1
      ? (window.scrollTo(0, 0), setCurrent(current + 1))
      : navigate('/review');
  return (
    <div className="page-shell ballot-page">
      <PublicHeader />
      <main className="ballot-container">
        <div className="ballot-top">
          <div>
            <button
              className="back-link"
              onClick={() =>
                current ? setCurrent(current - 1) : navigate('/welcome')
              }
            >
              <ArrowLeft /> Back
            </button>
            <p className="eyebrow">2026 SRC GENERAL ELECTION</p>
            <h1>Your ballot</h1>
          </div>
          <Progress step={1} />
        </div>
        <div className="timebar">
          <div>
            <Clock3 /> Time remaining
          </div>
          <strong>03:42:18</strong>
        </div>
        <section className="category-heading">
          <span>
            Category {current + 1} of {categories.length}
          </span>
          <h2>{category.title}</h2>
          <p>{category.description}</p>
        </section>
        <div className="candidate-list">
          {category.candidates.map((candidate) => (
            <button
              key={candidate.id}
              className={`candidate-card ${selected === candidate.id ? 'selected' : ''}`}
              onClick={() => choose(candidate.id)}
            >
              <span className="ballot-number">{candidate.number}</span>
              <span className="avatar" style={{ background: candidate.color }}>
                {candidate.initials}
              </span>
              <span className="candidate-info">
                <strong>{candidate.name}</strong>
                <small>
                  {candidate.programme} · {candidate.level}
                </small>
                <em>“{candidate.slogan}”</em>
              </span>
              <span className="radio">
                {selected === candidate.id && <Check />}
              </span>
            </button>
          ))}
          {category.abstain && (
            <button
              className={`candidate-card abstain ${selected === 'abstain' ? 'selected' : ''}`}
              onClick={() => choose('abstain')}
            >
              <span className="avatar neutral">
                <X />
              </span>
              <span className="candidate-info">
                <strong>Abstain from this category</strong>
                <small>I choose not to select a candidate</small>
              </span>
              <span className="radio">
                {selected === 'abstain' && <Check />}
              </span>
            </button>
          )}
        </div>
        <div className="ballot-actions">
          <p>
            <ShieldCheck /> Your selection is saved securely on this device.
          </p>
          <button
            disabled={!selected}
            className="primary-button"
            onClick={next}
          >
            {current === categories.length - 1
              ? 'Review ballot'
              : 'Next category'}{' '}
            <ArrowRight />
          </button>
        </div>
      </main>
    </div>
  );
}

function Review({ selections }: { selections: Selections }) {
  const navigate = useNavigate();
  const complete = categories.filter((c) => selections[c.id]).length;
  return (
    <div className="page-shell">
      <PublicHeader />
      <main className="review-container">
        <div className="ballot-top">
          <div>
            <button className="back-link" onClick={() => navigate('/ballot')}>
              <ArrowLeft /> Return to ballot
            </button>
            <p className="eyebrow">FINAL REVIEW</p>
            <h1>Review your ballot</h1>
            <p>Check each selection carefully before continuing.</p>
          </div>
          <Progress step={2} />
        </div>
        <div className="review-summary">
          <CheckCircle2 />
          <div>
            <strong>
              {complete} of {categories.length} categories complete
            </strong>
            <span>Your ballot is ready for confirmation.</span>
          </div>
        </div>
        <section className="review-list">
          {categories.map((category) => {
            const id = selections[category.id];
            const candidate = category.candidates.find((c) => c.id === id);
            return (
              <article key={category.id}>
                <div>
                  <span className="review-label">{category.title}</span>
                  {candidate ? (
                    <div className="review-person">
                      <span
                        className="avatar small"
                        style={{ background: candidate.color }}
                      >
                        {candidate.initials}
                      </span>
                      <div>
                        <h2>{candidate.name}</h2>
                        <p>{candidate.programme}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="review-person">
                      <span className="avatar small neutral">
                        <X />
                      </span>
                      <div>
                        <h2>
                          {id === 'abstain' ? 'Abstained' : 'No selection'}
                        </h2>
                        <p>No candidate selected</p>
                      </div>
                    </div>
                  )}
                </div>
                <button onClick={() => navigate('/ballot')}>Change</button>
              </article>
            );
          })}
        </section>
        <div className="warning-box">
          <ShieldCheck />
          <div>
            <strong>Your vote remains secret</strong>
            <p>
              Your identity is recorded only for turnout. Your selections are
              stored separately and anonymously.
            </p>
          </div>
        </div>
        <div className="review-actions">
          <button
            className="secondary-button"
            onClick={() => navigate('/ballot')}
          >
            <ArrowLeft /> Go back
          </button>
          <button
            className="primary-button"
            disabled={complete < categories.length}
            onClick={() => navigate('/confirm')}
          >
            Continue to confirm <ArrowRight />
          </button>
        </div>
      </main>
    </div>
  );
}

function Confirm({
  selections,
  reset,
}: {
  selections: Selections;
  reset: () => void;
}) {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState<{
    receiptCode: string;
    submittedAt: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const submit = async () => {
    setBusy(true);
    setSubmitError('');
    try {
      const { election } = await api<{ election: { id: number } }>(
        '/voter/elections/current',
      );
      const ballot = await api<{
        categories: Array<{
          id: number;
          title: string;
          candidates: Array<{ id: number; name: string }>;
        }>;
      }>(`/voter/elections/${election.id}/ballot`);
      const payload = ballot.categories.map((dbCategory) => {
        const localCategory = categories.find(
          (item) => item.title.toLowerCase() === dbCategory.title.toLowerCase(),
        );
        const selected = localCategory
          ? selections[localCategory.id]
          : undefined;
        const localCandidate = localCategory?.candidates.find(
          (item) => item.id === selected,
        );
        const candidate = dbCategory.candidates.find(
          (item) =>
            item.name.toLowerCase() === localCandidate?.name.toLowerCase(),
        );
        return {
          categoryId: dbCategory.id,
          candidateIds: candidate ? [candidate.id] : [],
          abstain: selected === 'abstain',
        };
      });
      const result = await api<{ receiptCode: string; submittedAt: string }>(
        `/voter/elections/${election.id}/vote`,
        { method: 'POST', body: JSON.stringify({ selections: payload }) },
      );
      setSubmitted(result);
      setBusy(false);
      reset();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error ? cause.message : 'Vote submission failed.',
      );
      setBusy(false);
    }
  };
  if (submitted)
    return (
      <div className="page-shell">
        <PublicHeader />
        <main className="success-page">
          <div className="success-icon">
            <Check />
          </div>
          <p className="eyebrow">VOTE RECORDED</p>
          <h1>Thank you for voting</h1>
          <p>
            Your vote has been submitted successfully. You cannot vote again in
            this election.
          </p>
          <div className="receipt">
            <small>YOUR RECEIPT CODE</small>
            <strong>{submitted.receiptCode}</strong>
            <p>
              This code confirms participation only. It does not reveal your
              selections.
            </p>
            <button className="secondary-button">
              <Download /> Download receipt
            </button>
          </div>
          <div className="success-meta">
            <span>2026 SRC General Election</span>
            <span>23 July 2026 · 3:48 PM</span>
          </div>
          <button
            className="primary-button"
            onClick={async () => {
              await authApi.logout().catch(() => undefined);
              sessionStorage.clear();
              navigate('/');
            }}
          >
            <LogOut /> Secure logout
          </button>
        </main>
      </div>
    );
  return (
    <div className="page-shell">
      <PublicHeader />
      <main className="confirm-container">
        <Progress step={3} />
        <div className="confirm-icon">
          <LockKeyhole />
        </div>
        <p className="eyebrow">FINAL STEP</p>
        <h1>Confirm your ballot</h1>
        <p>
          You are about to submit your final vote. After submission, you will
          not be able to change your selections or vote again.
        </p>
        <div className="confirmation-count">
          <Vote />
          <span>
            <strong>{Object.keys(selections).length} selections</strong>
            <small>across {categories.length} categories</small>
          </span>
        </div>
        <label className="confirm-check">
          <input type="checkbox" id="final-check" />
          <span>
            I understand that my ballot is final and cannot be changed after
            submission.
          </span>
        </label>
        {submitError && (
          <div className="form-error">
            <CircleHelp />
            {submitError}
          </div>
        )}
        <div className="confirm-actions">
          <button
            className="secondary-button"
            onClick={() => navigate('/review')}
          >
            <ArrowLeft /> Go back
          </button>
          <button
            className="primary-button danger-aware"
            disabled={busy}
            onClick={() => {
              const box =
                document.querySelector<HTMLInputElement>('#final-check');
              if (box?.checked) submit();
              else box?.focus();
            }}
          >
            {busy ? (
              <>
                <span className="spinner" />
                Submitting…
              </>
            ) : (
              <>
                <LockKeyhole /> Submit final vote
              </>
            )}
          </button>
        </div>
        <div className="security-note centered">
          <ShieldCheck />
          <span>Protected by encrypted, anonymous ballot processing.</span>
        </div>
      </main>
    </div>
  );
}

const navItems = [
  [LayoutDashboard, 'Overview'],
  [Vote, 'Elections'],
  [Users, 'Voters'],
  [FileSpreadsheet, 'Import voters'],
  [BarChart3, 'Results'],
  [MessageSquareText, 'SMS logs'],
  [History, 'Audit log'],
] as const;

function AdminLayout({
  page,
  setPage,
  children,
  user,
  onLogout,
}: {
  page: string;
  setPage: (s: string) => void;
  children: React.ReactNode;
  user: SessionUser;
  onLogout: () => void;
}) {
  const [mobile, setMobile] = useState(false);
  return (
    <div className="admin-shell">
      <aside className={mobile ? 'open' : ''}>
        <div className="admin-brand">
          <Brand admin />
          <button onClick={() => setMobile(false)}>
            <X />
          </button>
        </div>
        <nav>
          {navItems.map(([Icon, label]) => (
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
              {label === 'SMS logs' && <b>3</b>}
            </button>
          ))}
        </nav>
        <div className="aside-bottom">
          <button>
            <Settings /> Settings
          </button>
          <div className="admin-user">
            <span>{user.fullName.split(' ').map((name) => name[0]).join('').slice(0, 2)}</span>
            <div>
              <strong>{user.fullName}</strong>
              <small>{user.role.replace('_', ' ').toLowerCase()}</small>
            </div>
            <button className="admin-logout" onClick={onLogout} aria-label="Log out">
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
            <span>2026 SRC GENERAL ELECTION</span>
            <strong>
              <i /> Voting live
            </strong>
          </div>
          <div className="admin-tools">
            <button>
              <Search />
            </button>
            <button className="notification">
              <Bell />
              <i />
            </button>
            <span className="header-avatar">{user.fullName.split(' ').map((name) => name[0]).join('').slice(0, 2)}</span>
          </div>
        </header>
        {children}
      </section>
    </div>
  );
}

function Overview() {
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Dashboard overview</h1>
          <p>Live election activity and system health.</p>
        </div>
        <button className="secondary-button">
          <RefreshCw /> Refresh data
        </button>
      </div>
      <section className="metric-grid">
        <article>
          <span className="metric-icon green">
            <Users />
          </span>
          <small>REGISTERED VOTERS</small>
          <strong>2,840</strong>
          <p>
            <TrendingUp /> 120 added this week
          </p>
        </article>
        <article>
          <span className="metric-icon blue">
            <Vote />
          </span>
          <small>VOTES CAST</small>
          <strong>1,796</strong>
          <p>
            <TrendingUp /> 63.2% turnout
          </p>
        </article>
        <article>
          <span className="metric-icon amber">
            <Clock3 />
          </span>
          <small>TIME REMAINING</small>
          <strong>03:42:18</strong>
          <p>Closes at 5:00 PM</p>
        </article>
        <article>
          <span className="metric-icon purple">
            <Gauge />
          </span>
          <small>SYSTEM STATUS</small>
          <strong>Operational</strong>
          <p className="online">
            <i /> All services healthy
          </p>
        </article>
      </section>
      <section className="dashboard-grid">
        <article className="panel turnout-panel">
          <div className="panel-title">
            <div>
              <h2>Live voter turnout</h2>
              <p>Participation throughout election day</p>
            </div>
            <select>
              <option>Today</option>
            </select>
          </div>
          <div className="turnout-visual">
            <div className="donut">
              <span>
                <strong>63.2%</strong>
                <small>turnout</small>
              </span>
            </div>
            <div className="turnout-stats">
              <div>
                <span>Votes cast</span>
                <strong>1,796</strong>
              </div>
              <div>
                <span>Yet to vote</span>
                <strong>1,044</strong>
              </div>
              <div>
                <span>Total eligible</span>
                <strong>2,840</strong>
              </div>
            </div>
          </div>
          <div className="rate">
            <TrendingUp />
            <span>
              <strong>42 votes</strong> in the last 15 minutes
            </span>
          </div>
        </article>
        <article className="panel sms-panel">
          <div className="panel-title">
            <div>
              <h2>SMS delivery status</h2>
              <p>Password setup messages</p>
            </div>
            <button>
              View logs <ChevronRight />
            </button>
          </div>
          <div className="sms-number">
            <strong>2,806</strong>
            <span>of 2,840 delivered</span>
          </div>
          <div className="stacked">
            <span />
            <i />
            <b />
          </div>
          <div className="legend">
            <span>
              <i className="sent" />
              Delivered <b>98.8%</b>
            </span>
            <span>
              <i className="pending" />
              Pending <b>0.8%</b>
            </span>
            <span>
              <i className="failed" />
              Failed <b>0.4%</b>
            </span>
          </div>
          <button className="secondary-button full">
            <RefreshCw /> Retry 12 failed messages
          </button>
        </article>
        <article className="panel activity-panel">
          <div className="panel-title">
            <div>
              <h2>Recent system activity</h2>
              <p>Latest administrative events</p>
            </div>
            <button>
              View audit log <ChevronRight />
            </button>
          </div>
          {activity.map((a, i) => (
            <div className="activity" key={a[0]}>
              <span className={`activity-icon a${i}`}>
                {i === 0 ? (
                  <Vote />
                ) : i === 1 ? (
                  <UploadCloud />
                ) : (
                  <UserCircle />
                )}
              </span>
              <div>
                <strong>{a[0]}</strong>
                <small>{a[1]}</small>
              </div>
              <time>{a[2]}</time>
            </div>
          ))}
        </article>
        <article className="panel race-panel">
          <div className="panel-title">
            <div>
              <h2>Presidential race</h2>
              <p>Live candidate summary</p>
            </div>
            <button>
              Full results <ChevronRight />
            </button>
          </div>
          <div className="candidate-result">
            <span className="avatar small" style={{ background: '#d9f8e9' }}>
              AO
            </span>
            <div>
              <strong>Ama Owusu</strong>
              <span>
                <i style={{ width: '58%' }} />
              </span>
            </div>
            <b>58%</b>
          </div>
          <div className="candidate-result">
            <span className="avatar small" style={{ background: '#d8e2fd' }}>
              KB
            </span>
            <div>
              <strong>Kwame Boateng</strong>
              <span>
                <i style={{ width: '42%' }} />
              </span>
            </div>
            <b>42%</b>
          </div>
          <p className="results-note">
            <Eye /> Results are visible to administrators only while polls are
            open.
          </p>
        </article>
      </section>
    </main>
  );
}

function ImportVoters() {
  const [file, setFile] = useState<File | null>(null);
  const [done, setDone] = useState(false);
  const process = () => {
    if (file) window.setTimeout(() => setDone(true), 600);
  };
  return (
    <main className="admin-content import-page">
      <button className="back-link">
        <ArrowLeft /> Back to voters
      </button>
      <div className="admin-title">
        <div>
          <h1>Import voter records</h1>
          <p>Upload eligible student records in CSV or Excel format.</p>
        </div>
        <button className="secondary-button">
          <Download /> Download template
        </button>
      </div>
      {done && (
        <div className="import-success">
          <CheckCircle2 />
          <div>
            <strong>Import completed successfully</strong>
            <p>
              248 voter records were validated and added. Password setup
              messages are being queued.
            </p>
          </div>
          <button onClick={() => setDone(false)}>
            <X />
          </button>
        </div>
      )}
      <section className="import-grid">
        <div className="panel upload-panel">
          <div className="step-title">
            <span>1</span>
            <div>
              <h2>Upload voter list</h2>
              <p>Select a completed template from your computer.</p>
            </div>
          </div>
          <label className={`dropzone ${file ? 'has-file' : ''}`}>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setDone(false);
              }}
            />
            {file ? (
              <>
                <FileSpreadsheet />
                <strong>{file.name}</strong>
                <p>{(file.size / 1024).toFixed(1)} KB · Ready to validate</p>
                <span>Choose another file</span>
              </>
            ) : (
              <>
                <UploadCloud />
                <strong>Drag and drop your voter list here</strong>
                <p>or click to browse from your computer</p>
                <span>Browse files</span>
              </>
            )}
          </label>
          {file && (
            <button className="primary-button full" onClick={process}>
              <UploadCloud /> Validate and import records
            </button>
          )}
        </div>
        <aside className="panel requirements">
          <h2>File requirements</h2>
          <ul>
            <li>
              <Check /> CSV, XLS, or XLSX format
            </li>
            <li>
              <Check /> Maximum file size: 10 MB
            </li>
            <li>
              <Check /> First row must contain headers
            </li>
            <li>
              <Check /> One voter per row
            </li>
          </ul>
          <h3>Required columns</h3>
          {['Index Number', 'Full Name', 'Phone Number'].map((x) => (
            <span className="column" key={x}>
              {x}
              <b>Required</b>
            </span>
          ))}
          <div className="tip">
            <CircleHelp />
            <p>
              <strong>Before you upload</strong>Remove duplicates and make sure
              Ghanaian phone numbers begin with 0 or +233.
            </p>
          </div>
        </aside>
      </section>
      <section className="panel recent-imports">
        <div className="panel-title">
          <div>
            <h2>Recent imports</h2>
            <p>Your latest voter record uploads.</p>
          </div>
          <button>
            View all <ChevronRight />
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>FILE NAME</th>
                <th>UPLOADED</th>
                <th>RECORDS</th>
                <th>SUCCESSFUL</th>
                <th>REJECTED</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <FileSpreadsheet /> src_voters_final.xlsx
                </td>
                <td>22 Jul, 10:42 AM</td>
                <td>1,240</td>
                <td className="green-text">1,228</td>
                <td className="red-text">12</td>
                <td>
                  <span className="status-pill small">Completed</span>
                </td>
                <td>
                  <MoreHorizontal />
                </td>
              </tr>
              <tr>
                <td>
                  <FileSpreadsheet /> supplementary_list.csv
                </td>
                <td>20 Jul, 2:15 PM</td>
                <td>86</td>
                <td className="green-text">86</td>
                <td>0</td>
                <td>
                  <span className="status-pill small">Completed</span>
                </td>
                <td>
                  <MoreHorizontal />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function Placeholder({ page }: { page: string }) {
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>{page}</h1>
          <p>Manage election {page.toLowerCase()} and related activity.</p>
        </div>
        <button className="primary-button">
          Create new <ArrowRight />
        </button>
      </div>
      <section className="panel empty-state">
        <div className="feature-icon">
          <Settings />
        </div>
        <h2>{page} workspace</h2>
        <p>This module is ready for your live backend data.</p>
      </section>
    </main>
  );
}

function Admin({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const [page, setPage] = useState('Overview');
  return (
    <AdminLayout page={page} setPage={setPage} user={user} onLogout={onLogout}>
      {page === 'Overview' ? (
        <Overview />
      ) : page === 'Import voters' ? (
        <ImportVoters />
      ) : (
        <Placeholder page={page} />
      )}
    </AdminLayout>
  );
}

function sessionUser(): SessionUser | null {
  try {
    return JSON.parse(sessionStorage.getItem('election-user') || 'null');
  } catch {
    return null;
  }
}

function RequireRole({
  user,
  allowed,
  children,
}: {
  user: SessionUser | null;
  allowed: SessionUser['role'][];
  children: React.ReactNode;
}) {
  if (!user) return <Navigate to="/" replace />;
  if (!allowed.includes(user.role))
    return <Navigate to={user.role === 'VOTER' ? '/welcome' : '/admin'} replace />;
  return children;
}

function App() {
  const [user, setUser] = useState<SessionUser | null>(sessionUser);
  const navigate = useNavigate();
  const logout = async () => {
    await authApi.logout().catch(() => undefined);
    sessionStorage.removeItem('election-user');
    setUser(null);
    navigate('/', { replace: true });
  };
  const [selections, setSelections] = useState<Selections>(() => {
    try {
      return JSON.parse(localStorage.getItem('ballot-selections') || '{}');
    } catch {
      return {};
    }
  });
  useEffect(
    () => localStorage.setItem('ballot-selections', JSON.stringify(selections)),
    [selections],
  );
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'VOTER' ? '/welcome' : '/admin'} replace /> : <Login onAuthenticated={setUser} />} />
      <Route path="/welcome" element={<RequireRole user={user} allowed={['VOTER']}><Welcome user={user!} /></RequireRole>} />
      <Route
        path="/ballot"
        element={
          <RequireRole user={user} allowed={['VOTER']}><Ballot selections={selections} setSelections={setSelections} /></RequireRole>
        }
      />
      <Route path="/review" element={<RequireRole user={user} allowed={['VOTER']}><Review selections={selections} /></RequireRole>} />
      <Route
        path="/confirm"
        element={
          <RequireRole user={user} allowed={['VOTER']}><Confirm selections={selections} reset={() => setSelections({})} /></RequireRole>
        }
      />
      <Route path="/admin" element={<RequireRole user={user} allowed={['ADMIN', 'SUPER_ADMIN', 'OFFICER']}><Admin user={user!} onLogout={logout} /></RequireRole>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;
