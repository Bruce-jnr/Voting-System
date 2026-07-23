import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { authApi, type SessionUser } from '../api';
import AdminDashboard from '../admin/AdminDashboard';
import BallotPage from './BallotPage';
import ConfirmPage from './ConfirmPage';
import { readSession, RequireRole, type Selections } from './ElectionShared';
import LoginPage from './LoginPage';
import ReviewPage from './ReviewPage';
import WelcomePage from './WelcomePage';

export default function ElectionSystemRoutes() {
  const [user, setUser] = useState<SessionUser | null>(readSession);
  const [selections, setSelections] = useState<Selections>(() => {
    try {
      return JSON.parse(localStorage.getItem('ballot-selections') || '{}');
    } catch {
      return {};
    }
  });
  const navigate = useNavigate();
  useEffect(
    () => localStorage.setItem('ballot-selections', JSON.stringify(selections)),
    [selections],
  );
  const logout = async () => {
    await authApi.logout().catch(() => {});
    sessionStorage.removeItem('election-user');
    setUser(null);
    navigate('/', { replace: true });
  };
  const voter = (child: React.ReactNode) => (
    <RequireRole user={user} allowed={['VOTER']}>
      {child}
    </RequireRole>
  );
  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            <Navigate
              to={user.role === 'VOTER' ? '/welcome' : '/admin'}
              replace
            />
          ) : (
            <LoginPage onAuthenticated={setUser} />
          )
        }
      />
      <Route path="/welcome" element={voter(<WelcomePage user={user!} />)} />
      <Route
        path="/ballot"
        element={voter(
          <BallotPage selections={selections} setSelections={setSelections} />,
        )}
      />
      <Route
        path="/review"
        element={voter(<ReviewPage selections={selections} />)}
      />
      <Route
        path="/confirm"
        element={voter(
          <ConfirmPage
            selections={selections}
            reset={() => setSelections({})}
          />,
        )}
      />
      <Route
        path="/admin"
        element={
          <RequireRole
            user={user}
            allowed={['ADMIN', 'SUPER_ADMIN', 'OFFICER']}
          >
            <AdminDashboard user={user!} onLogout={logout} />
          </RequireRole>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
