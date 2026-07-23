import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Bell, CheckCircle2, ChevronRight, CircleAlert, FileSpreadsheet, History, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareText, Pause, Play, Plus, RefreshCw, Search, Settings, ShieldCheck, UploadCloud, UserCircle, Users, Vote, X } from 'lucide-react';
import { api, type SessionUser } from '../api';
import { Busy, ErrorBox, Empty, Field, date, initials, type Dashboard, type Election, type Page, nav } from './AdminShared';
export default function Results({
  elections,
  selected,
  setSelected,
}: {
  elections: Election[];
  selected: number | null;
  setSelected: (x: number) => void;
}) {
  const [items, setItems] = useState<
      Array<{
        categoryId: number;
        category: string;
        candidateId: number;
        candidate: string;
        votes: number;
      }>
    >([]),
    [error, setError] = useState('');
  useEffect(() => {
    if (selected)
      api<{ results: typeof items }>(`/admin/elections/${selected}/results`)
        .then((x) => setItems(x.results))
        .catch((e) => setError(e.message));
  }, [selected]);
  const grouped = items.reduce<Record<string, typeof items>>((all, row) => {
    (all[row.category] ??= []).push(row);
    return all;
  }, {});
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Election results</h1>
          <p>Live anonymous vote totals by category.</p>
        </div>
        <select
          value={selected ?? ''}
          onChange={(e) => setSelected(Number(e.target.value))}
        >
          <option value="">Select election</option>
          {elections.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </div>
      {error && <ErrorBox message={error} />}{' '}
      {!selected ? (
        <Empty
          title="Select an election"
          body="Choose an election to view its result totals."
        />
      ) : (
        <div className="results-grid">
          {Object.entries(grouped).map(([category, rows]) => (
            <section className="panel" key={category}>
              <h2>{category}</h2>
              {rows.map((r, index) => (
                <div className="result-row" key={r.candidateId}>
                  <span>{index + 1}</span>
                  <strong>{r.candidate}</strong>
                  <div>
                    <i
                      style={{
                        width: `${rows[0].votes ? Math.round((r.votes / rows[0].votes) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <b>{r.votes} votes</b>
                </div>
              ))}
            </section>
          ))}
          {!items.length && (
            <Empty
              title="No results yet"
              body="Votes will appear after ballots are submitted."
            />
          )}
        </div>
      )}
    </main>
  );
}

