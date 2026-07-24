import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CircleHelp,
  Download,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  Vote,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, authApi } from '../api';
import type { Category } from './data';
import { Progress, PublicHeader, type Selections } from './ElectionShared';

export default function ConfirmPage({
  categories,
  electionId,
  selections,
  reset,
}: {
  categories:Category[];
  electionId?:number;
  selections: Selections;
  reset: () => void;
}) {
  const navigate = useNavigate(),
    [submitted, setSubmitted] = useState<{
      receiptCode: string;
      submittedAt: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      if(!electionId)throw new Error('Election session is missing');
      const payload=categories.map(category=>{const choice=selections[String(category.id)];return {categoryId:Number(category.id),candidateIds:choice==='abstain'?[]:[Number(choice)],abstain:choice==='abstain'}});
      const result = await api<{ receiptCode: string; submittedAt: string }>(
        `/voter/elections/${electionId}/vote`,
        { method: 'POST', body: JSON.stringify({ selections: payload }) },
      );
      setSubmitted(result);
      reset();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Vote submission failed.',
      );
    } finally {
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
            Your vote has been submitted successfully. You cannot vote again.
          </p>
          <div className="receipt">
            <small>YOUR RECEIPT CODE</small>
            <strong>{submitted.receiptCode}</strong>
            <p>
              This confirms participation only and does not reveal selections.
            </p>
            <button className="secondary-button" onClick={() => window.print()}>
              <Download />
              Download receipt
            </button>
          </div>
          <button
            className="primary-button"
            onClick={async () => {
              await authApi.logout().catch(() => {});
              sessionStorage.clear();
              navigate('/');
            }}
          >
            <LogOut />
            Secure logout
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
          After submission, you cannot change your selections or vote again.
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
          <span>I understand that my ballot is final.</span>
        </label>
        {error && (
          <div className="form-error">
            <CircleHelp />
            {error}
          </div>
        )}
        <div className="confirm-actions">
          <button
            className="secondary-button"
            onClick={() => navigate('/review')}
          >
            <ArrowLeft />
            Go back
          </button>
          <button
            className="primary-button"
            disabled={busy}
            onClick={() =>
              document.querySelector<HTMLInputElement>('#final-check')?.checked
                ? submit()
                : document
                    .querySelector<HTMLInputElement>('#final-check')
                    ?.focus()
            }
          >
            {busy ? (
              <>
                <span className="spinner" />
                Submitting
              </>
            ) : (
              <>
                <LockKeyhole />
                Submit final vote
              </>
            )}
          </button>
        </div>
        <div className="security-note centered">
          <ShieldCheck />
          Protected by anonymous ballot processing.
        </div>
      </main>
    </div>
  );
}
