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
import { useAdminModal } from './AdminModal';

type ReadinessReport = {
  ready: boolean;
  checkedAt: string;
  summary: { passed: number; warnings: number; failed: number };
  checks: Array<{
    key: string;
    label: string;
    status: 'PASS' | 'WARN' | 'FAIL';
    message: string;
  }>;
};

export default function Elections({
  onResults,
}: {
  onResults: (id: number) => void;
}) {
  const modal=useAdminModal();
  const [items, setItems] = useState<Election[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [show, setShow] = useState(false),
    [editing, setEditing] = useState<Election | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    academicYear: '2026/2027',
    startAt: '',
    closeAt: '',
    timezone: 'Africa/Accra',
  });
  const load = useCallback(() => {
    setLoading(true);
    api<{ elections: Election[] }>('/admin/elections')
      .then((x) => setItems(x.elections))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(
        editing ? `/admin/elections/${editing.id}` : '/admin/elections',
        {
          method: editing ? 'PATCH' : 'POST',
          body: JSON.stringify(form),
        },
      );
      setShow(false);
      setEditing(null);
      setForm({ ...form, title: '', description: '' });
      load();
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Unable to create election');
    }
  };
  const edit = (election: Election) => {
    setEditing(election);
    setForm({
      title: election.title,
      description: election.description || '',
      academicYear: election.academicYear,
      startAt: election.startAt.slice(0, 16),
      closeAt: election.closeAt.slice(0, 16),
      timezone: election.timezone,
    });
    setShow(true);
    window.scrollTo(0, 0);
  };
  const remove = async (id: number) => {
    if(!(await modal.confirm('Delete election','Permanently delete this election and its related records? For cancelled elections, this also deletes every submitted ballot and selection.','Delete election')))return;
    try {
      await api(`/admin/elections/${id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  const action = async (id: number, name: string) => {
    let body: string | undefined;
    if(name==='cancel'){
      const confirmation=await modal.prompt('Cancel election','This may allow all ballots and election records to be permanently deleted. Type CANCEL to continue.');
      if(confirmation!=='CANCEL'){
        if(confirmation!==null)modal.notice('Cancellation not confirmed','You must type CANCEL exactly.');
        return;
      }
      body=JSON.stringify({confirmation});
    }else if(!(await modal.confirm('Election action',`Confirm election action: ${name}?`,name)))return;
    try {
      await api(`/admin/elections/${id}/${name}`, { method: 'POST',body });
      load();
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Action failed');
    }
  };
  return (
    <main className="admin-content">{modal.element}
      <div className="admin-title">
        <div>
          <h1>Elections</h1>
          <p>Create, configure, schedule, and control elections.</p>
        </div>
        <button
          className="primary-button"
          onClick={() => {
            setEditing(null);
            setShow(true);
          }}
        >
          <Plus />
          New election
        </button>
      </div>
      {error && <ErrorBox message={error} />}
      {show && (
        <form className="panel admin-form" onSubmit={create}>
          <div className="panel-title">
            <h2>{editing ? 'Edit election' : 'Create election'}</h2>
            <button type="button" onClick={() => setShow(false)}>
              <X />
            </button>
          </div>
          <div className="form-grid">
            <Field label="Election title">
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Field>
            <Field label="Academic year">
              <input
                required
                value={form.academicYear}
                onChange={(e) =>
                  setForm({ ...form, academicYear: e.target.value })
                }
              />
            </Field>
            <Field label="Opening date and time">
              <input
                required
                type="datetime-local"
                value={form.startAt}
                onChange={(e) => setForm({ ...form, startAt: e.target.value })}
              />
            </Field>
            <Field label="Closing date and time">
              <input
                required
                type="datetime-local"
                value={form.closeAt}
                onChange={(e) => setForm({ ...form, closeAt: e.target.value })}
              />
            </Field>
            <Field label="Time zone">
              <input
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              />
            </Field>
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </Field>
          </div>
          <button className="primary-button">
            {editing ? 'Save changes' : 'Create election'}
          </button>
        </form>
      )}
      {loading ? (
        <Busy />
      ) : items.length ? (
        <div className="admin-card-list">
          {items.map((e) => (
            <ElectionCard
              key={e.id}
              election={e}
              action={action}
              onResults={onResults}
              refresh={load}
              onEdit={edit}
              onDelete={remove}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="No elections yet"
          body="Create the first election to add categories and candidates."
        />
      )}
    </main>
  );
}

function ElectionCard({
  election,
  action,
  onResults,
  refresh,
  onEdit,
  onDelete,
}: {
  election: Election;
  action: (id: number, a: string) => void;
  onResults: (id: number) => void;
  refresh: () => void;
  onEdit: (election: Election) => void;
  onDelete: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [readiness,setReadiness]=useState<ReadinessReport|null>(null);
  const [testing,setTesting]=useState(false);
  const [readinessError,setReadinessError]=useState('');
  const testReadiness=async()=>{
    setTesting(true);setReadinessError('');
    try{setReadiness(await api<ReadinessReport>(`/admin/elections/${election.id}/readiness`))}
    catch(error){setReadinessError(error instanceof Error?error.message:'Readiness test failed')}
    finally{setTesting(false)}
  };
  return (
    <article className="panel election-card">
      <div className="election-card-main">
        <div>
          <span className={`admin-badge ${election.status.toLowerCase()}`}>
            {election.status}
          </span>
          <h2>{election.title}</h2>
          <p>
            {election.academicYear} {date(election.startAt)} to{' '}
            {date(election.closeAt)}
          </p>
        </div>
        <div className="row-actions">
          <button onClick={() => onEdit(election)}>Edit</button>
          <button onClick={() => onDelete(election.id)}>Delete</button>
          {election.status === 'DRAFT' && (
            <button onClick={() => action(election.id, 'schedule')}>
              <ShieldCheck />
              Schedule
            </button>
          )}
          {['DRAFT', 'SCHEDULED', 'PAUSED'].includes(election.status) && (
            <button
              onClick={() =>
                action(
                  election.id,
                  election.status === 'PAUSED' ? 'resume' : 'open',
                )
              }
            >
              <Play />
              Open
            </button>
          )}
          {election.status === 'OPEN' && (
            <button onClick={() => action(election.id, 'pause')}>
              <Pause />
              Pause
            </button>
          )}
          {['OPEN', 'PAUSED'].includes(election.status) && (
            <button onClick={() => action(election.id, 'close')}>
              <X />
              Close
            </button>
          )}
          {['DRAFT', 'SCHEDULED', 'OPEN', 'PAUSED'].includes(
            election.status,
          ) && (
            <button onClick={() => action(election.id, 'cancel')}>
              <X />
              Cancel
            </button>
          )}
          <button onClick={() => onResults(election.id)}>
            <BarChart3 />
            Results
          </button>
          <button onClick={testReadiness} disabled={testing}>
            {testing ? <LoaderCircle className="spin" /> : <ShieldCheck />}
            {testing ? 'Testing' : 'Readiness test'}
          </button>
          <button onClick={() => setExpanded(!expanded)}>
            Configure
            <ChevronRight />
          </button>
        </div>
      </div>
      {readinessError && <ErrorBox message={readinessError} retry={testReadiness}/>}
      {readiness && (
        <section className={`readiness-report ${readiness.ready?'ready':'not-ready'}`}>
          <header>
            <div>
              {readiness.ready?<CheckCircle2/>:<CircleAlert/>}
              <span><strong>{readiness.ready?'Ready to open':'Not ready to open'}</strong><small>Checked {date(readiness.checkedAt)}</small></span>
            </div>
            <p>{readiness.summary.passed} passed · {readiness.summary.warnings} warnings · {readiness.summary.failed} failed</p>
          </header>
          <div className="readiness-checks">
            {readiness.checks.map(check=>(
              <article key={check.key} className={check.status.toLowerCase()}>
                {check.status==='PASS'?<CheckCircle2/>:<CircleAlert/>}
                <span><strong>{check.label}</strong><small>{check.message}</small></span>
                <b>{check.status}</b>
              </article>
            ))}
          </div>
        </section>
      )}
      {expanded && <ElectionConfig election={election} refresh={refresh} />}
    </article>
  );
}

function ElectionConfig({
  election,
  refresh,
}: {
  election: Election;
  refresh: () => void;
}) {
  const modal=useAdminModal();
  const [cats, setCats] = useState<
      Array<{
        id: number;
        name: string;
        description: string;
        maximum_selections: number;
      }>
    >([]),
    [name, setName] = useState(''),
    [error, setError] = useState('');
  const load = useCallback(
    () =>
      api<{ categories: typeof cats }>(
        `/admin/elections/${election.id}/categories`,
      )
        .then((x) => setCats(x.categories))
        .catch((e) => setError(e.message)),
    [election.id],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await api(`/admin/elections/${election.id}/categories`, {
      method: 'POST',
      body: JSON.stringify({
        name,
        displayOrder: cats.length + 1,
        minimumSelections: 1,
        maximumSelections: 1,
        abstentionAllowed: true,
      }),
    });
    setName('');
    load();
    refresh();
  };
  const editCategory = async (cat: (typeof cats)[number]) => {
    const updated=await modal.prompt('Edit category','Enter the category name.',cat.name);
    if (!updated || updated === cat.name) return;
    try {
      await api(`/admin/categories/${cat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: updated }),
      });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed');
    }
  };
  const deleteCategory = async (cat: (typeof cats)[number]) => {
    if(!(await modal.confirm('Delete category',`Delete category "${cat.name}" and all its candidates?`,'Delete category')))return;
    try {
      await api(`/admin/categories/${cat.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  return (
    <div className="election-config">{modal.element}
      <h3>Ballot categories and candidates</h3>
      {error && <ErrorBox message={error} />}
      <form className="inline-form" onSubmit={add}>
        <input
          required
          placeholder="New category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary-button">
          <Plus />
          Add category
        </button>
      </form>
      {cats.map((cat) => (
        <CandidateManager
          category={cat}
          key={cat.id}
          onEditCategory={() => editCategory(cat)}
          onDeleteCategory={() => deleteCategory(cat)}
        />
      ))}
    </div>
  );
}

function CandidateManager({
  category,
  onEditCategory,
  onDeleteCategory,
}: {
  category: { id: number; name: string };
  onEditCategory: () => void;
  onDeleteCategory: () => void;
}) {
  const modal=useAdminModal();
  const [items, setItems] = useState<
      Array<{
        id: number;
        full_name: string;
        photo_url: string | null;
        ballot_number: number;
        programme: string;
        status: string;
      }>
    >([]),
    [show, setShow] = useState(false),
    [form, setForm] = useState({
      fullName: '',
      ballotNumber: '',
      programme: '',
      level: '',
      slogan: '',
    }),
    [photo, setPhoto] = useState<File | null>(null),
    [error, setError] = useState(''),
    [editingId, setEditingId] = useState<number | null>(null);
  const load = useCallback(
    () =>
      api<{ candidates: typeof items }>(
        `/admin/categories/${category.id}/candidates`,
      ).then((x) => setItems(x.candidates)),
    [category.id],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (
      photo &&
      !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)
    ) {
      setError('Candidate photo must be a JPG, PNG, or WebP image.');
      return;
    }
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    if (photo) body.append('photo', photo);
    try {
      await api(
        editingId
          ? `/admin/candidates/${editingId}`
          : `/admin/categories/${category.id}/candidates`,
        {
          method: editingId ? 'PATCH' : 'POST',
          body,
        },
      );
      setShow(false);
      setForm({
        fullName: '',
        ballotNumber: '',
        programme: '',
        level: '',
        slogan: '',
      });
      setPhoto(null);
      setEditingId(null);
      void load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to add candidate.',
      );
    }
  };
  const editCandidate = (candidate: (typeof items)[number]) => {
    setEditingId(candidate.id);
    setForm({
      fullName: candidate.full_name,
      ballotNumber: String(candidate.ballot_number),
      programme: candidate.programme || '',
      level: (candidate as typeof candidate & { level?: string }).level || '',
      slogan:
        (candidate as typeof candidate & { slogan?: string }).slogan || '',
    });
    setPhoto(null);
    setShow(true);
  };
  const deleteCandidate = async (candidate: (typeof items)[number]) => {
    if(!(await modal.confirm('Delete candidate',`Delete candidate "${candidate.full_name}"?`,'Delete candidate')))return;
    try {
      await api(`/admin/candidates/${candidate.id}`, { method: 'DELETE' });
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  return (
    <div className="category-block">{modal.element}
      <div>
        <strong>{category.name}</strong>
        <span className="table-actions">
          <button onClick={onEditCategory}>Edit category</button>
          <button onClick={onDeleteCategory}>Delete category</button>
        </span>
        <button onClick={() => setShow(!show)}>
          <Plus />
          Candidate
        </button>
      </div>
      {show && (
        <form className="candidate-form" onSubmit={add}>
          {error && (
            <div className="form-error candidate-form-error">
              <CircleAlert />
              {error}
            </div>
          )}
          <input
            required
            placeholder="Full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <input
            required
            type="number"
            min="1"
            placeholder="Ballot #"
            value={form.ballotNumber}
            onChange={(e) => setForm({ ...form, ballotNumber: e.target.value })}
          />
          <input
            placeholder="Programme"
            value={form.programme}
            onChange={(e) => setForm({ ...form, programme: e.target.value })}
          />
          <input
            placeholder="Level"
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
          />
          <input
            placeholder="Slogan"
            value={form.slogan}
            onChange={(e) => setForm({ ...form, slogan: e.target.value })}
          />
          <label className="candidate-photo-field">
            <UploadCloud />
            <span>{photo ? photo.name : 'Upload candidate photograph'}</span>
            <small>JPG, PNG, or WebP maximum configured upload size</small>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </label>
          <button className="primary-button">
            {editingId ? 'Save changes' : 'Save candidate'}
          </button>
        </form>
      )}
      <div className="candidate-chips">
        {items.map((c) => (
          <span key={c.id} className="candidate-chip">
            {c.photo_url ? (
              <img src={c.photo_url} alt={`${c.full_name} portrait`} />
            ) : (
              <b>{c.ballot_number}</b>
            )}
            <span>
              {c.full_name}
              <small>{c.status}</small>
            </span>
            <span className="table-actions">
              <button onClick={() => editCandidate(c)}>Edit</button>
              <button onClick={() => deleteCandidate(c)}>Delete</button>
            </span>
          </span>
        ))}
        {!items.length && <em>No candidates added</em>}
      </div>
    </div>
  );
}
