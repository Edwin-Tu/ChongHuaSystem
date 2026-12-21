import { useApp } from '../context/AppContext.jsx';
import ProgressOverview from '../components/dashboard/ProgressOverview.jsx';
import CheckedInList from '../components/dashboard/CheckedInList.jsx';
import PendingList from '../components/dashboard/PendingList.jsx';
import BonusOverview from '../components/dashboard/BonusOverview.jsx';
import WeeklyMatrix from '../components/dashboard/WeeklyMatrix.jsx';

export default function DashboardPage() {
  const { adminUser, adminLogout, openMemberModal } = useApp();

  return (
    <section id="view-dashboard" className="page-grid dashboard-grid">
      <div className="overview-card bg-white rounded-3xl p-4 zen-shadow border border-stone-200 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif font-bold text-lg text-sage-800">管理員檢視</h2>
          <p id="admin-dashboard-email" className="text-xs text-ink-600 break-all">{adminUser?.email || ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openMemberModal}
            className="px-3 py-2 rounded-xl bg-sage-50 border border-sage-200 font-medium text-sage-800"
          >
            班員名單管理
          </button>
          <button
            type="button"
            onClick={adminLogout}
            className="px-3 py-2 rounded-xl border border-stone-200 text-ink-900"
          >
            登出
          </button>
        </div>
      </div>

      <ProgressOverview />
      <CheckedInList />
      <PendingList />
      <BonusOverview />
      <WeeklyMatrix />
    </section>
  );
}
