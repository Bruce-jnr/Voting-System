import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Bell, CheckCircle2, ChevronRight, CircleAlert, FileSpreadsheet, History, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareText, Pause, Play, Plus, RefreshCw, Search, Settings, ShieldCheck, UploadCloud, UserCircle, Users, Vote, X } from 'lucide-react';
import { api, type SessionUser } from '../api';
import { Busy, ErrorBox, Empty, Field, date, initials, type Dashboard, type Election, type Page, nav } from './AdminShared';
export default function ImportVoters() {
  const [elections,setElections]=useState<Array<{id:number;title:string}>>([]),[electionId,setElectionId]=useState(0);
  const [file, setFile] = useState<File | null>(null),
    [result, setResult] = useState<{
      total: number;
      successful: number;
      rejected: number;
      smsFailed: number;
      errors: Array<{ row: number; reason: string }>;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const submit = async () => {
    if (!file || !electionId) return;
    setBusy(true);
    setError('');
    const body = new FormData();
    body.append('file', file);
    body.append('electionId',String(electionId));
    try {
      setResult(await api('/admin/voters/import', { method: 'POST', body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };
  useEffect(()=>{api<{elections:Array<{id:number;title:string}>}>('/admin/elections').then(x=>{setElections(x.elections);if(x.elections[0])setElectionId(x.elections[0].id)})},[]);
  return (
    <main className="admin-content">
      <div className="admin-title">
        <div>
          <h1>Import voter records</h1>
          <p>Validate and import CSV or XLSX student records.</p>
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="panel toolbar"><select value={electionId} onChange={e=>setElectionId(Number(e.target.value))}><option value={0}>Select election</option>{elections.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></div>
      <section className="import-grid">
        <div className="panel upload-panel">
          <label className={`dropzone ${file ? 'has-file' : ''}`}>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
              }}
            />
            <UploadCloud />
            <strong>{file?.name || 'Drop your voter list here'}</strong>
            <p>
              {file
                ? `${Math.round(file.size / 1024)} KB  ready to validate`
                : 'CSV or XLSX, maximum 10 MB'}
            </p>
            <span>Browse files</span>
          </label>
          <button
            className="primary-button full"
            disabled={!file || !electionId || busy}
            onClick={submit}
          >
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                Importing
              </>
            ) : (
              <>
                <UploadCloud />
                Validate and import
              </>
            )}
          </button>
        </div>
        <aside className="panel requirements">
          <h2>Required columns</h2>
          {['Index Number', 'Full Name', 'Phone Number'].map((x) => (
            <span className="column" key={x}>
              {x}
              <b>Required</b>
            </span>
          ))}
          <p>
            Duplicate index numbers and phone numbers are rejected. Successful
            records receive password setup SMS messages.
          </p>
        </aside>
      </section>
      {result && (
        <section className="panel import-report">
          <h2>Import result</h2>
          <div className="metric-grid">
            <article>
              <small>TOTAL</small>
              <strong>{result.total}</strong>
            </article>
            <article>
              <small>SUCCESSFUL</small>
              <strong>{result.successful}</strong>
            </article>
            <article>
              <small>REJECTED</small>
              <strong>{result.rejected}</strong>
            </article>
            <article>
              <small>SMS FAILED</small>
              <strong>{result.smsFailed}</strong>
            </article>
          </div>
          {result.errors.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ROW</th>
                    <th>REASON</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((x, i) => (
                    <tr key={i}>
                      <td>{x.row}</td>
                      <td>{x.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

