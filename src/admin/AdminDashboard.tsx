import type { SessionUser } from '../api';
import AdminShell from './AdminShell';

export type AdminDashboardProps = {
  user: SessionUser;
  onLogout: () => void;
};

export default function AdminDashboard(props: AdminDashboardProps) {
  return <AdminShell {...props} />;
}
