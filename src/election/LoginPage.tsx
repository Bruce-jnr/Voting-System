import { useState } from 'react';
import {
  ArrowRight,
  CircleHelp,
  Eye,
  EyeOff,
  LockKeyhole,
  Vote,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authApi, type SessionUser } from '../api';
import { PublicHeader } from './ElectionShared';

export default function LoginPage({
  onAuthenticated,
}: {
  onAuthenticated: (user: SessionUser) => void;
}) {
  const navigate = useNavigate(),
    [index, setIndex] = useState(''),
    [voterKey, setVoterKey] = useState(''),
    [password, setPassword] = useState(''),
    [show, setShow] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!index.trim() || !password)
      return setError('Enter your index number and password to continue.');
    setBusy(true);
    setError('');
    try {
      const { user } = await authApi.login(index.trim(), password, voterKey.trim() || undefined);
      sessionStorage.setItem('election-user', JSON.stringify(user));
      onAuthenticated(user);
      navigate(user.role === 'VOTER' ? '/welcome' : '/admin', {
        replace: true,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed.');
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
              Election voter key
              <small>Required for voters. Administrators leave this blank.</small>
              <input value={voterKey} onChange={(e)=>setVoterKey(e.target.value.toUpperCase())} placeholder="e.g. ELX-A1B2C3D4E5"/>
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
                <CircleHelp />
                {error}
              </div>
            )}
            <button className="primary-button full" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" />
                  Verifying
                </>
              ) : (
                <>
                  Secure login <ArrowRight />
                </>
              )}
            </button>
          </form>
          <div className="security-note">
            <LockKeyhole />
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
