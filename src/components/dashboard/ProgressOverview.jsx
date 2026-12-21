import { useApp } from '../../context/AppContext.jsx';

export default function ProgressOverview() {
  const {
    selectedDate, handleDateChange, shiftSelectedDate, resetToToday,
    roster, checkins, copyLineReport, exportCSV,
    queryAdminHistory, adminCheckinsLoading, adminCheckinsReady, bonusReady, adminHistoryError,
  } = useApp();

  const members = roster.map(({ name }) => name);
  const selectedDayCheckins = checkins.filter(record => record.date === selectedDate);
  const doneMembersSet = new Set(selectedDayCheckins.map(record => record.member));
  const doneCount = members.filter(member => doneMembersSet.has(member)).length;
  const totalMembers = members.length;
  const percent = totalMembers > 0 ? Math.round((doneCount / totalMembers) * 100) : 0;

  return (
    <div className="overview-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-sage-800">每日讀經進度總覽</h2>
          <p className="text-xs text-ink-600 mt-0.5">選擇日期後查詢該日與所在週的紀錄</p>
        </div>

        {/* Date Switcher */}
        <div className="flex items-center gap-1.5 bg-parchment p-1.5 rounded-2xl border border-stone-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => shiftSelectedDate(-1)}
            title="前一天"
            className="p-2 rounded-xl hover:bg-white text-ink-600 hover:text-sage-800 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <input
            type="date"
            id="overview-date-picker"
            value={selectedDate}
            onChange={event => handleDateChange(event.target.value)}
            className="bg-transparent text-sm font-semibold text-ink-900 px-1.5 py-1 focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={() => shiftSelectedDate(1)}
            title="後一天"
            className="p-2 rounded-xl hover:bg-white text-ink-600 hover:text-sage-800 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={resetToToday}
            className="text-xs px-2.5 py-1.5 rounded-xl bg-sage-100 text-sage-800 font-semibold hover:bg-sage-200 transition"
          >
            今天
          </button>
        </div>
      </div>


        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={queryAdminHistory} disabled={adminCheckinsLoading}
            className="px-6 py-3 rounded-xl bg-sage-700 text-white font-bold hover:bg-sage-800 disabled:opacity-50">
            {adminCheckinsLoading ? '查詢中…' : adminCheckinsReady ? '重新查詢' : '查詢'}
          </button>
          <span className="text-sm text-ink-600" role="status">
            {adminHistoryError || (adminCheckinsLoading ? '正在讀取所選日期資料…' : adminCheckinsReady && bonusReady ? '查詢完成；重新查詢可取得最新資料。' : '選擇日期後按查詢，不會自動讀取歷史紀錄。')}
          </span>
        </div>

      {adminCheckinsReady && bonusReady && !adminHistoryError && (<>
      {/* Progress Bar */}
      <div className="bg-parchment rounded-2xl p-4 border border-stone-200/60 space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink-900" id="progress-label">{doneCount} / {totalMembers} 位班員已完成</span>
          <span className="font-serif font-bold text-sage-700" id="progress-percent">{percent}%</span>
        </div>
        <div className="w-full h-3 bg-stone-200/80 rounded-full overflow-hidden">
          <div
            id="progress-bar-fill"
            className="h-full bg-gradient-to-r from-sage-600 to-sage-700 rounded-full transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Primary Action: One-Click Copy LINE Summary */}
      <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={copyLineReport}
          className="flex-1 py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-amber-500/25 transition flex items-center justify-center gap-2"
        >
          <span>📋 一鍵複製今日打卡總表</span>
        </button>
        <button
          type="button"
          onClick={exportCSV}
          className="py-3.5 px-4 rounded-2xl bg-parchment hover:bg-stone-200/70 active:scale-[0.99] border border-stone-200 text-ink-900 font-medium text-sm transition flex items-center justify-center gap-1.5"
        >
          <svg className="w-4 h-4 text-ink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>匯出 CSV 報表</span>
        </button>
      </div>
      <p className="text-xs text-ink-400 text-center sm:text-left">
        ✨ 每天由班長或值日生點一次「一鍵複製今日打卡總表」貼回 LINE 群組，全班零洗版又能一眼看清進度！
      </p>
      </>)}
    </div>
  );
}
