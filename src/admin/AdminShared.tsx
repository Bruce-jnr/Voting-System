import {
  BarChart3,
  CircleAlert,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LoaderCircle,
  MessageSquareText,
  Users,
  Vote,
} from 'lucide-react';

export type Page =
  | 'Overview'
  | 'Elections'
  | 'Voters'
  | 'Import voters'
  | 'Results'
  | 'SMS logs'
  | 'Audit log';
export type Election = {
  id: number;
  title: string;
  description?: string;
  academicYear: string;
  startAt: string;
  closeAt: string;
  timezone: string;
  status: string;
};
export type Dashboard = {
  election: {
    id: number;
    title: string;
    status: string;
    startAt: string;
    closeAt: string;
  } | null;
  voters: {
    total: number;
    active: number;
    activated: number;
    eligible: number;
  };
  votesCast: number;
  turnout: number;
  sms: { total: number; delivered: number; pending: number; failed: number };
  activity: Array<{
    id: number;
    action: string;
    entityType: string;
    createdAt: string;
    actor: string | null;
  }>;
};
export type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };
export const nav: Array<[Page, typeof Vote]> = [
  ['Overview', LayoutDashboard],
  ['Elections', Vote],
  ['Voters', Users],
  ['Import voters', FileSpreadsheet],
  ['Results', BarChart3],
  ['SMS logs', MessageSquareText],
  ['Audit log', History],
];
export const initials = (name: string) =>
  name
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
export const date = (value: string) =>
  value ? new Date(value).toLocaleString() : '';
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Busy() {
  return (
    <div className="admin-state">
      <LoaderCircle className="spin" />
      <p>Loading live data</p>
    </div>
  );
}
export function ErrorBox({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="admin-error">
      <CircleAlert />
      <span>{message}</span>
      {retry && <button onClick={retry}>Try again</button>}
    </div>
  );
}
export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="admin-state">
      <div className="feature-icon">
        <Vote />
      </div>
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}
export function Pagination({meta,onPage}:{meta:PaginationMeta;onPage:(page:number)=>void}) {
  return <div className="pagination"><span>Page {meta.page} of {meta.totalPages} ({meta.total} records)</span><div><button disabled={meta.page<=1} onClick={()=>onPage(meta.page-1)}>Previous</button><button disabled={meta.page>=meta.totalPages} onClick={()=>onPage(meta.page+1)}>Next</button></div></div>;
}
