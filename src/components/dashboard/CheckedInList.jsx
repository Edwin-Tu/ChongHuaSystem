import { useApp } from '../../context/AppContext.jsx';

export default function CheckedInList() {
  const { selectedDate, checkins, openDeleteModal } = useApp();
  const selectedDayCheckins = checkins.filter(record => record.date === selectedDate);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-3 gap-y-1 items-center justify-between px-1">
        <h3 className="font-serif text-base font-bold text-sage-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sage-600" />
          <span>今日已打卡名單（<span id="checked-list-count">{selectedDayCheckins.length}</span>）</span>
        </h3>
        <span className="text-xs text-ink-400">即時同步顯示</span>
      </div>

      <div id="checked-in-list" className="space-y-3">
        {selectedDayCheckins.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 zen-shadow border border-stone-200/60 text-center space-y-1.5">
            <p className="text-sm font-medium text-ink-600">目前尚無打卡紀錄</p>
            <p className="text-xs text-ink-400">完成今日讀經五分鐘後，趕快搶頭香打卡吧！</p>
          </div>
        ) : selectedDayCheckins.map(item => (
          <div
            key={item.id}
            className="bg-white rounded-2xl p-4 zen-shadow border border-stone-200/60 flex items-start justify-between gap-3"
          >
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-ink-900 text-base">{item.member}</span>
                <span className="px-2.5 py-0.5 rounded-lg bg-sage-50 text-sage-800 border border-sage-200/70 text-xs font-semibold">
                  {item.scripture}
                </span>
                <span className="text-xs text-ink-400 tabular-nums">{item.time || ''}</span>
              </div>
              {item.reflection ? (
                <p className="text-sm text-ink-600 leading-relaxed break-words">「{item.reflection}」</p>
              ) : (
                <p className="text-xs text-ink-400 italic">（完成每日讀經五分鐘）</p>
              )}
            </div>
            <button
              type="button"
              data-checkin-id={item.id}
              title="刪除誤打紀錄"
              onClick={() => openDeleteModal(item.id, item.member)}
              className="p-2 rounded-xl text-ink-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
