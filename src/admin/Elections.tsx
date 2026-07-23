import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Bell, CheckCircle2, ChevronRight, CircleAlert, FileSpreadsheet, History, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareText, Pause, Play, Plus, RefreshCw, Search, Settings, ShieldCheck, UploadCloud, UserCircle, Users, Vote, X } from 'lucide-react';
import { api, type SessionUser } from '../api';
import { Busy, ErrorBox, Empty, Field, date, initials, type Dashboard, type Election, type Page, nav } from './AdminShared';
export default function Elections({ onResults }: { onResults: (id: number) => void }) {
  const [items, setItems] = useState<Election[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [show, setShow] = useState(false);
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
      await api('/admin/elections', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShow(false);
      setForm({ ...form, title: '', description: '' });
      load();
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Unable to create election');
    }
  };
  const action = async (id: number, name: string) => {
    if (!confirm(`Confirm election action: ${name}?`)) return;
    try {
      await api(`/admin/elections/${id}/${name}`, { method: 'POST' });
      load();
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Action failed');
    }
  };
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Elections</h1>
          <p>Create, configure, schedule, and control elections.</p>
        </div>
        <button className="primary-button" onClick={() => setShow(true)}>
          <Plus />
          New election
        </button>
      </div>
      {error && <ErrorBox message={error} />}
      {show && (
        <form className="panel admin-form" onSubmit={create}>
          <div className="panel-title">
            <h2>Create election</h2>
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
          <button className="primary-button">Create election</button>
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
}: {
  election: Election;
  action: (id: number, a: string) => void;
  onResults: (id: number) => void;
  refresh: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <article className="panel election-card">
      <div className="election-card-main">
        <div>
          <span className={`admin-badge ${election.status.toLowerCase()}`}>
            {election.status}
          </span>
          <h2>{election.title}</h2>
          <p>
            {election.academicYear} Â· {date(election.startAt)} to{' '}
            {date(election.closeAt)}
          </p>
        </div>
        <div className="row-actions">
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
          <button onClick={() => onResults(election.id)}>
            <BarChart3 />
            Results
          </button>
          <button onClick={() => setExpanded(!expanded)}>
            Configure
            <ChevronRight />
          </button>
        </div>
      </div>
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
  return (
    <div className="election-config">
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
        <CandidateManager category={cat} key={cat.id} />
      ))}
    </div>
  );
}

function CandidateManager({
  category,
}: {
  category: { id: number; name: string };
}) {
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
    [error, setError] = useState('');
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
      await api(`/admin/categories/${category.id}/candidates`, {
        method: 'POST',
        body,
      });
      setShow(false);
      setForm({
        fullName: '',
        ballotNumber: '',
        programme: '',
        level: '',
        slogan: '',
      });
      setPhoto(null);
      void load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to add candidate.',
      );
    }
  };
  return (
    <div className="category-block">
      <div>
        <strong>{category.name}</strong>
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
            <small>JPG, PNG, or WebP Â· maximum configured upload size</small>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </label>
          <button className="primary-button">Save candidate</button>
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
          </span>
        ))}
        {!items.length && <em>No candidates added</em>}
      </div>
    </div>
  );
}

