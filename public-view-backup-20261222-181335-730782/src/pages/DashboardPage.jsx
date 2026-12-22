import { useApp } from '../context/AppContext.jsx';
import DataView from '../components/dashboard/DataView.jsx';

export default function DashboardPage() {
  const {
    adminUser, adminLogout, openMemberModal, switchTab,
  } = useApp();

  return (
    <section id="view-dashboard" className="page-grid">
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

      <nav className="flex gap-2 bg-white rounded-2xl p-1.5 zen-shadow border border-stone-200" aria-label="管理員功能分頁">
        <button id="admin-tab-checkin" type="button" onClick={() => switchTab('checkin')}
          className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold text-ink-600 hover:bg-sage-50 hover:text-sage-800 transition">
          📝 打卡
        </button>
        <button id="admin-tab-view" type="button" aria-current="page"
          className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold bg-sage-700 text-white shadow-sm">
          🔍 檢視
        </button>
      </nav>

      <DataView />
    </section>
  );
}
