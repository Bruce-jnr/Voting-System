import { Check, LogOut, ShieldCheck, UserCircle } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { SessionUser } from '../api';

export type Selections = Record<string, string | number>;

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <ShieldCheck size={21} />
      </span>
      <span>Academic Integrity System</span>
    </div>
  );
}

export function PublicHeader({ onLogout }: { onLogout?: () => void | Promise<void> }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <button className="unstyled" onClick={() => navigate('/')}>
        <Brand />
      </button>
      <button className="icon-button" aria-label={onLogout ? 'Log out' : 'Account'} onClick={onLogout}>
        {onLogout ? <LogOut /> : <UserCircle />}
      </button>
    </header>
  );
}

export function Progress({ step }: { step: number }) {
  return (
    <div className="progress" aria-label={`Step ${step} of 3`}>
      {['Vote', 'Review', 'Confirm'].map((label, index) => (
        <div
          className={`progress-step ${index + 1 <= step ? 'active' : ''}`}
          key={label}
        >
          <span>{index + 1 < step ? <Check size={14} /> : index + 1}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

export function RequireRole({
  user,
  allowed,
  children,
  loginPath = '/',
}: {
  user: SessionUser | null;
  allowed: SessionUser['role'][];
  children: React.ReactNode;
  loginPath?: string;
}) {
  if (!user) return <Navigate to={loginPath} replace />;
  if (!allowed.includes(user.role))
    return (
      <Navigate to={user.role === 'VOTER' ? '/welcome' : '/admin'} replace />
    );
  return children;
}

export function readSession(): SessionUser | null {
  try {
    return JSON.parse(sessionStorage.getItem('election-user') || 'null');
  } catch {
    return null;
  }
}
