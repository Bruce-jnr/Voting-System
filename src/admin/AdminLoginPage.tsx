import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CircleHelp,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi, type SessionUser } from '../api';
import { PublicHeader } from '../election/ElectionShared';

export default function AdminLoginPage({
  user,
  onAuthenticated,
}: {
  user: SessionUser | null;
  onAuthenticated: (user: SessionUser) => void;
}) {
  const navigate = useNavigate();
  const [indexNumber, setIndexNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user)
    return (
      <Navigate
        to={user.role === 'VOTER' ? '/welcome' : '/admin'}
        replace
      />
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!indexNumber.trim() || !password)
      return setError('Enter your staff ID and password.');
    setBusy(true);
    setError('');
    try {
      const response = await authApi.login(indexNumber.trim(), password);
      if (response.user.role === 'VOTER')
        throw new Error('Administrator credentials are required.');
      sessionStorage.setItem('election-user', JSON.stringify(response.user));
      onAuthenticated(response.user);
      navigate('/admin', { replace: true });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Administrator login failed.',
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
          <div className="login-heading">
            <div className="round-illustration">
              <ShieldCheck />
            </div>
            <p className="eyebrow">ELECTION MANAGEMENT</p>
            <h1>Administrator login</h1>
            <p>Authorized election officers and administrators only.</p>
          </div>
          <form onSubmit={submit}>
            <label>
              Staff ID
              <input
                autoFocus
                autoComplete="username"
                value={indexNumber}
                onChange={(event) => setIndexNumber(event.target.value)}
                placeholder="Enter your staff ID"
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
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
                  <span className="spinner" /> Verifying
                </>
              ) : (
                <>
                  Sign in to administration <ArrowRight />
                </>
              )}
            </button>
          </form>
          <div className="security-note">
            <LockKeyhole />
            <span>
              Administrative actions are recorded in the election audit log.
            </span>
          </div>
          <Link className="back-link" to="/login">
            Return to voter login
          </Link>
        </section>
      </main>
    </div>
  );
}
