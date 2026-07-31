import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, authApi, type SessionUser } from '../api';
import type { Category } from './types';
import AdminDashboard from '../admin/AdminDashboard';
import AdminLoginPage from '../admin/AdminLoginPage';
import BallotPage from './BallotPage';
import ConfirmPage from './ConfirmPage';
import ForgotPasswordPage from './ForgotPasswordPage';
import { readSession, RequireRole, type Selections } from './ElectionShared';
import LoginPage from './LoginPage';
import ReviewPage from './ReviewPage';
import SetPasswordPage from './SetPasswordPage';
import WelcomePage from './WelcomePage';

export default function ElectionSystemRoutes() {
  const [user, setUser] = useState<SessionUser | null>(readSession);
  const [categories,setCategories]=useState<Category[]>([]);
  const [ballotLoading,setBallotLoading]=useState(false);
  const [ballotError,setBallotError]=useState('');
  const selectionKey=(session:SessionUser|null)=>session?.role==='VOTER'&&session.electionId?`ballot-selections:${session.id}:${session.electionId}`:'';
  const [selections, setSelections] = useState<Selections>(() => {
    try {
      const key=selectionKey(readSession());
      return JSON.parse((key&&localStorage.getItem(key)) || '{}');
    } catch {
      return {};
    }
  });
  const selectionOwner=useRef(selectionKey(user));
  const navigate = useNavigate();
  useEffect(()=>{
    const key=selectionKey(user);
    if(!key)return;
    if(selectionOwner.current!==key){selectionOwner.current=key;try{setSelections(JSON.parse(localStorage.getItem(key)||'{}'))}catch{setSelections({})}return}
    localStorage.setItem(key,JSON.stringify(selections));
  },[user,selections]);
  const loadBallot=useCallback(async()=>{
    if(user?.role!=='VOTER'||!user.electionId)return;
    setBallotLoading(true);setBallotError('');setCategories([]);
    try{
      const response=await api<{categories:Array<{id:number;title:string;description:string|null;abstentionAllowed:number;candidates:Array<{id:number;name:string;photoUrl?:string;programme:string|null;level:string|null;number:number;slogan:string|null}>}>}>(`/voter/elections/${user.electionId}/ballot`);
      setCategories(response.categories.map(category=>({...category,description:category.description||'',abstain:Boolean(category.abstentionAllowed),candidates:category.candidates.map((candidate,index)=>({...candidate,programme:candidate.programme||'',level:candidate.level||'',slogan:candidate.slogan||undefined,initials:candidate.name.split(' ').filter(Boolean).map(name=>name[0]).join('').slice(0,2),color:['#d8e2fd','#d9f8e9','#fde8cf'][index%3]}))})));
    }catch(error){setBallotError(error instanceof Error?error.message:'Unable to load this election ballot.')}finally{setBallotLoading(false)}
  },[user]);
  useEffect(()=>{void loadBallot()},[loadBallot]);
  const logout = async (destination = '/login') => {
    await authApi.logout().catch(() => {});
    sessionStorage.removeItem('election-user');
    setUser(null);
    navigate(destination, { replace: true });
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
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/login"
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
      <Route
        path="/admin/login"
        element={
          <AdminLoginPage user={user} onAuthenticated={setUser} />
        }
      />
      <Route path="/welcome" element={voter(<WelcomePage user={user!} onLogout={() => logout()} />)} />
      <Route path="/setup-password/:token" element={<SetPasswordPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/ballot"
        element={voter(
          <BallotPage categories={categories} selections={selections} setSelections={setSelections} loading={ballotLoading} error={ballotError} retry={loadBallot} onLogout={() => logout()} />,
        )}
      />
      <Route
        path="/review"
        element={voter(<ReviewPage categories={categories} selections={selections} onLogout={() => logout()} />)}
      />
      <Route
        path="/confirm"
        element={voter(
          <ConfirmPage
            selections={selections}
            categories={categories}
            electionId={user?.electionId}
            reset={() => setSelections({})}
            onLogout={() => logout()}
          />,
        )}
      />
      <Route
        path="/admin"
        element={
          <RequireRole
            user={user}
            allowed={['ADMIN', 'SUPER_ADMIN', 'OFFICER']}
            loginPath="/admin/login"
          >
            <AdminDashboard
              user={user!}
              onLogout={() => logout('/admin/login')}
            />
          </RequireRole>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
