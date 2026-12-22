import { useApp } from '../context/AppContext.jsx';

export default function Header() {
  const { activeTab, adminApproved, adminUser, headerDate, syncMode, switchTab } = useApp();
  const online = syncMode === 'online';
  const syncLabels = {
    offline: '本機練習模式',
    connecting: '雲端連線中…',
    error: '雲端無法讀取',
  };
  const adminLabel = adminApproved ? '管理員' : adminUser ? '等待驗證' : '管理員登入';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-stone-200/80 sticky top-0 z-30">
      <div className="page-shell mx-auto px-4 py-3 sm:py-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-sage-700 text-amber-100 flex items-center justify-center font-serif text-lg sm:text-xl font-bold shadow-sm shrink-0">
            崇
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-sm sm:text-xl leading-snug sm:leading-normal font-bold text-sage-800 tracking-normal sm:tracking-wide">崇華班・每日讀經五分鐘</h1>
            <div className="text-xs text-ink-600 flex items-center gap-1.5 sm:gap-2 mt-0.5 flex-wrap">
              <span id="header-date">{headerDate}</span>
              <span
                id="sync-badge"
                className={online
                  ? 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200/70'
                  : 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-stone-100 text-ink-600 font-medium border border-stone-200/80'}
              >
                <span
                  id="sync-dot"
                  className={online ? 'w-2 h-2 rounded-full bg-emerald-500' : 'w-2 h-2 rounded-full bg-stone-400'}
                />
                <span id="sync-status">{online ? '即時雲端已連線' : syncLabels[syncMode]}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Manual administrator approval (admin-access-v1) */}
        <button
          id="admin-header-btn"
          onClick={() => switchTab('admin')}
          className="text-xs sm:text-sm px-2.5 sm:px-3 py-2 min-h-[2.5rem] rounded-xl bg-sage-50 text-sage-800 font-semibold border border-sage-200 shrink-0 whitespace-nowrap"
        >
          {adminLabel}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="page-shell mx-auto px-4">
        <nav className="flex gap-1 sm:gap-2">
          <button
            id="tab-btn-checkin"
            onClick={() => switchTab('checkin')}
            aria-current={activeTab === 'checkin' ? 'page' : undefined}
            className={`flex-1 min-w-0 px-1 py-3 text-sm sm:text-base font-semibold border-b-2 transition whitespace-nowrap ${activeTab === 'checkin' ? 'border-sage-700 text-sage-800' : 'border-transparent text-ink-600'}`}
          >
            <span>✍️ 每日讀經打卡</span>
          </button>
          <button id="tab-btn-dashboard" type="button" onClick={() => switchTab('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`flex-1 min-w-0 px-1 py-3 text-sm sm:text-base font-semibold border-b-2 transition whitespace-nowrap ${activeTab === 'dashboard' ? 'border-sage-700 text-sage-800' : 'border-transparent text-ink-600'}`}>
            📊 紀錄檢視
          </button>
          <span id="badge-count" className="hidden" aria-hidden="true" />
        </nav>
      </div>
    </header>
  );
}
