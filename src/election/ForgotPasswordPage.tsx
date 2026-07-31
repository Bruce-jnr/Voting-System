import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CircleHelp,
  KeyRound,
  LoaderCircle,
  MessageSquareText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { PublicHeader } from './ElectionShared';

export default function ForgotPasswordPage() {
  const [indexNumber, setIndexNumber] = useState('');
  const [voterKey, setVoterKey] = useState('');
  const [phoneLastFour, setPhoneLastFour] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requested, setRequested] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!indexNumber.trim() || voterKey.trim().length < 6)
      return setError('Enter your index number and voter key.');
    if (!/^\d{4}$/.test(phoneLastFour))
      return setError('Enter the last four digits of your registered phone number.');
    setBusy(true);
    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          indexNumber: indexNumber.trim(),
          voterKey: voterKey.trim().toUpperCase(),
          phoneLastFour,
        }),
      });
      setRequested(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to request a password reset.',
      );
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
          {requested ? (
            <>
              <div className="login-heading">
                <div className="round-illustration">
                  <CheckCircle2 />
                </div>
                <h1>Check your phone</h1>
                <p>
                  If those details match an eligible voter, an SMS containing
                  a reset link and six-digit OTP has been sent.
                </p>
              </div>
              <div className="security-note">
                <MessageSquareText />
                <span>
                  The reset link is single-use and expires after 15 minutes.
                  You can request another message if it does not arrive.
                </span>
              </div>
              <button
                className="secondary-button full"
                onClick={() => {
                  setRequested(false);
                  setError('');
                }}
              >
                Send another request
              </button>
              <Link className="back-link" to="/">
                <ArrowLeft /> Back to login
              </Link>
            </>
          ) : (
            <>
              <div className="login-heading">
                <div className="round-illustration">
                  <KeyRound />
                </div>
                <h1>Reset your password</h1>
                <p>
                  Verify your election registration to receive a secure reset
                  link.
                </p>
              </div>
              <form onSubmit={submit}>
                <label>
                  Index number
                  <input
                    autoFocus
                    autoComplete="username"
                    value={indexNumber}
                    onChange={(event) => setIndexNumber(event.target.value)}
                    placeholder="e.g. NSC240001"
                  />
                </label>
                <label>
                  Election voter key
                  <input
                    value={voterKey}
                    onChange={(event) =>
                      setVoterKey(event.target.value.toUpperCase())
                    }
                    placeholder="e.g. ABC123"
                  />
                </label>
                <label>
                  Registered phone number
                  <small>Enter only the final four digits.</small>
                  <input
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={4}
                    value={phoneLastFour}
                    onChange={(event) =>
                      setPhoneLastFour(event.target.value.replace(/\D/g, ''))
                    }
                    placeholder="e.g. 1234"
                  />
                </label>
                {error && (
                  <div className="form-error">
                    <CircleHelp />
                    {error}
                  </div>
                )}
                <button className="primary-button full" disabled={busy}>
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" /> Sending
                    </>
                  ) : (
                    <>
                      <MessageSquareText /> Send reset SMS
                    </>
                  )}
                </button>
              </form>
              <Link className="back-link" to="/">
                <ArrowLeft /> Back to login
              </Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
