import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Bell, CheckCircle2, ChevronRight, CircleAlert, FileSpreadsheet, History, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareText, Pause, Play, Plus, RefreshCw, Search, Settings, ShieldCheck, UploadCloud, UserCircle, Users, Vote, X } from 'lucide-react';
import { api, type SessionUser } from '../api';
import { Busy, ErrorBox, Empty, Field, date, initials, type Dashboard, type Election, type Page, nav } from './AdminShared';
export default function Voters() {
  const [items, setItems] = useState<
      Array<{
        id: number;
        indexNumber: string;
        fullName: string;
        phoneNumber: string;
        accountStatus: string;
        passwordSetupCompleted: number;
        createdAt: string;
      }>
    >([]),
    [search, setSearch] = useState(''),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const load = useCallback(() => {
    setLoading(true);
    api<{ voters: typeof items }>(
      `/admin/voters?search=${encodeURIComponent(search)}`,
    )
      .then((x) => setItems(x.voters))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search]);
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);
  const status = async (voter: (typeof items)[number]) => {
    await api(`/admin/voters/${voter.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        accountStatus:
          voter.accountStatus === 'DISABLED' ? 'ACTIVE' : 'DISABLED',
      }),
    });
    load();
  };
  const resend = async (id: number) => {
    try {
      await api(`/admin/voters/${id}/resend-setup-sms`, { method: 'POST' });
      alert('A new password setup message was queued.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'SMS failed');
    }
  };
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Voters</h1>
          <p>Search, review, activate, disable, and contact voter accounts.</p>
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="panel toolbar">
        <label>
          <Search />
          <input
            placeholder="Search index number or name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button className="secondary-button" onClick={load}>
          <RefreshCw />
          Refresh
        </button>
      </div>
      {loading ? (
        <Busy />
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>VOTER</th>
                <th>INDEX NUMBER</th>
                <th>PHONE</th>
                <th>PASSWORD</th>
                <th>STATUS</th>
                <th>REGISTERED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v.id}>
                  <td>{v.fullName}</td>
                  <td>{v.indexNumber}</td>
                  <td>{v.phoneNumber}</td>
                  <td>{v.passwordSetupCompleted ? 'Configured' : 'Pending'}</td>
                  <td>
                    <span
                      className={`admin-badge ${v.accountStatus.toLowerCase()}`}
                    >
                      {v.accountStatus}
                    </span>
                  </td>
                  <td>{date(v.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button onClick={() => resend(v.id)}>Resend SMS</button>
                      <button onClick={() => status(v)}>
                        {v.accountStatus === 'DISABLED' ? 'Enable' : 'Disable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && (
            <Empty
              title="No voters found"
              body="Import voters or change the search query."
            />
          )}
        </div>
      )}
    </main>
  );
}

