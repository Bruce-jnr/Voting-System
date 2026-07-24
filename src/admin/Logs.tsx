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
  Pagination,
  type PaginationMeta,
  Field,
  date,
  initials,
  type Dashboard,
  type Election,
  type Page,
  nav,
} from './AdminShared';
export default function Logs({ kind }: { kind: 'sms' | 'audit' }) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [page,setPage]=useState(1),
    [pagination,setPagination]=useState<PaginationMeta>({page:1,limit:25,total:0,totalPages:1});
  const load = useCallback(() => {
    setLoading(true);
    api<{ logs: Array<Record<string, unknown>>; pagination?:PaginationMeta }>(
      kind === 'sms' ? '/admin/sms-logs' : `/admin/audit-logs?page=${page}&limit=25`,
    )
      .then((x) => {setItems(x.logs);if(x.pagination)setPagination(x.pagination)})
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [kind,page]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>{kind === 'sms' ? 'SMS delivery logs' : 'Audit log'}</h1>
          <p>
            {kind === 'sms'
              ? 'Provider delivery attempts and failures.'
              : 'Immutable administrative and security events.'}
          </p>
        </div>
        <button className="secondary-button" onClick={load}>
          <RefreshCw />
          Refresh
        </button>
      </div>
      {error && <ErrorBox message={error} />}{' '}
      {loading ? (
        <Busy />
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                {(kind === 'sms'
                  ? ['VOTER', 'TYPE', 'PHONE', 'STATUS', 'DATE', 'FAILURE']
                  : ['ACTION', 'ACTOR', 'ENTITY', 'IP ADDRESS', 'DATE']
                ).map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((x, i) =>
                kind === 'sms' ? (
                  <tr key={i}>
                    <td>{String(x.voterName || x.indexNumber || 'Unknown')}</td>
                    <td>{String(x.messageType)}</td>
                    <td>{String(x.phoneNumber)}</td>
                    <td>
                      <span
                        className={`admin-badge ${String(x.status).toLowerCase()}`}
                      >
                        {String(x.status)}
                      </span>
                    </td>
                    <td>{date(String(x.sentAt || x.createdAt))}</td>
                    <td>{String(x.failureReason || '')}</td>
                  </tr>
                ) : (
                  <tr key={i}>
                    <td>{String(x.action).replaceAll('_', ' ')}</td>
                    <td>{String(x.actor || 'System')}</td>
                    <td>
                      {String(x.entityType || '')} {String(x.entityId || '')}
                    </td>
                    <td>{String(x.ipAddress || '')}</td>
                    <td>{date(String(x.createdAt))}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
          {!items.length && (
            <Empty
              title="No records"
              body="Records will appear when system actions occur."
            />
          )}
          {kind==='audit'&&<Pagination meta={pagination} onPage={setPage}/>}
        </div>
      )}
    </main>
  );
}
