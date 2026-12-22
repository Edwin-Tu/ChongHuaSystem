import { useApp } from '../../context/AppContext.jsx';
import { formatDisplayDate } from '../../utils/date.js';

export default function RangeCheckinList({ records }) {
  const { roster, openDeleteModal, adminApproved } = useApp();
  const memberGroupMap = new Map(roster.map(member => [member.name, member.group]));
  const sortedRecords = [...records].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.timestamp || 0) - (a.timestamp || 0),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-3 gap-y-1 items-center justify-between px-1">
        <h3 className="font-serif text-base font-bold text-sage-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sage-600" />
          <span>查詢打卡紀錄（<span id="range-checkin-count">{sortedRecords.length}</span>）</span>
        </h3>
        <span className="text-xs text-ink-400">依日期由新到舊排列</span>
      </div>

      {sortedRecords.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 zen-shadow border border-stone-200/60 text-center space-y-1.5">
          <p className="text-sm font-medium text-ink-600">查詢範圍內尚無打卡紀錄</p>
          <p className="text-xs text-ink-400">可調整組別或日期範圍後再查詢。</p>
        </div>
      ) : (
        <div id="range-checkin-list" className="space-y-2.5 max-h-[36rem] overflow-y-auto pr-1">
          {sortedRecords.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-4 zen-shadow border border-stone-200/60 flex items-start justify-between gap-2 sm:gap-3"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-lg bg-sage-50 text-sage-800 border border-sage-200/70 text-xs font-semibold whitespace-nowrap">
                    {formatDisplayDate(item.date)}
                  </span>
                  <span className="font-bold text-ink-900 text-base break-words">{item.member}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-parchment text-ink-600 border border-stone-200 text-xs font-medium">
                    {memberGroupMap.get(item.member) || '—'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-sage-50 text-sage-800 border border-sage-200/70 text-xs font-semibold max-w-full break-words">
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
              {adminApproved && <button
                type="button"
                data-checkin-id={item.id}
                title="刪除誤打紀錄"
                onClick={() => openDeleteModal(item.id, item.member)}
                className="p-2.5 sm:p-2 rounded-xl text-ink-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
