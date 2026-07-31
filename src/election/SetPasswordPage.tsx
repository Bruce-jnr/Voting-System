import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, LoaderCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { PublicHeader } from './ElectionShared';

export default function SetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp)) return setError('Enter the six-digit OTP from the SMS.');
    if (password !== confirmation) return setError('The passwords do not match.');
    setBusy(true);
    try {
      await api('/auth/set-password', {
        method: 'POST',
        body: JSON.stringify({ token, otp, password }),
      });
      setComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password setup failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell">
      <PublicHeader />
      <main className="center-stage">
        <section className="login-card">
          {complete ? (
            <div className="login-heading">
              <div className="round-illustration"><CheckCircle2 /></div>
              <h1>Password updated</h1>
              <p>Your voter account is active. You can now sign in using your index number, voter key, and new password.</p>
              <button className="primary-button full" onClick={() => navigate('/', { replace: true })}>
                Continue to login
              </button>
            </div>
          ) : (
            <>
              <div className="login-heading">
                <div className="round-illustration"><KeyRound /></div>
                <h1>Set a new password</h1>
                <p>Enter the six-digit OTP sent with this link and choose a secure password.</p>
              </div>
              {!token && <div className="form-error">This setup link is incomplete. Request a new SMS from the election administrator.</div>}
              {error && <div className="form-error">{error}</div>}
              <form onSubmit={submit}>
                <label className="login-field">
                  <span>Verification code</span>
                  <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="6-digit OTP" />
                </label>
                <label className="login-field">
                  <span>New password</span>
                  <div className="password-field">
                    <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Toggle password visibility">{showPassword ? <EyeOff /> : <Eye />}</button>
                  </div>
                </label>
                <label className="login-field">
                  <span>Confirm password</span>
                  <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="Repeat your password" />
                </label>
                <p className="password-requirements">Use at least 8 characters with uppercase, lowercase, a number, and a symbol.</p>
                <button className="primary-button full" disabled={busy || !token} type="submit">
                  {busy && <LoaderCircle className="spin" />} Set password
                </button>
              </form>
              <Link className="back-link" to="/">Back to login</Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
