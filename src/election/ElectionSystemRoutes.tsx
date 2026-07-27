import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, authApi, type SessionUser } from '../api';
import { categories as fallbackCategories, type Category } from './data';
import AdminDashboard from '../admin/AdminDashboard';
import BallotPage from './BallotPage';
import ConfirmPage from './ConfirmPage';
import { readSession, RequireRole, type Selections } from './ElectionShared';
import LoginPage from './LoginPage';
import ReviewPage from './ReviewPage';
import SetPasswordPage from './SetPasswordPage';
import WelcomePage from './WelcomePage';

export default function ElectionSystemRoutes() {
  const [user, setUser] = useState<SessionUser | null>(readSession);
  const [categories,setCategories]=useState<Category[]>(fallbackCategories);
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
  useEffect(()=>{if(user?.role!=='VOTER'||!user.electionId)return;api<{categories:Array<{id:number;title:string;description:string;abstentionAllowed:number;candidates:Array<{id:number;name:string;programme:string;level:string;number:number;slogan:string}>}>}>(`/voter/elections/${user.electionId}/ballot`).then(x=>setCategories(x.categories.map(g=>({...g,abstain:Boolean(g.abstentionAllowed),candidates:g.candidates.map((c,i)=>({...c,initials:c.name.split(' ').map(n=>n[0]).join('').slice(0,2),color:['#d8e2fd','#d9f8e9','#fde8cf'][i%3]}))})))).catch(()=>{})},[user]);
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
      <Route path="/setup-password/:token" element={<SetPasswordPage />} />
      <Route
        path="/ballot"
        element={voter(
          <BallotPage categories={categories} selections={selections} setSelections={setSelections} />,
        )}
      />
      <Route
        path="/review"
        element={voter(<ReviewPage categories={categories} selections={selections} />)}
      />
      <Route
        path="/confirm"
        element={voter(
          <ConfirmPage
            selections={selections}
            categories={categories}
            electionId={user?.electionId}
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
