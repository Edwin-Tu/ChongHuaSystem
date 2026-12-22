import { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { bonusSum, bonusTask } from '../../utils/bonus.js';
import { formatDisplayDate } from '../../utils/date.js';
import MobileListPager, { useMobileListPage } from './MobileListPager.jsx';

export default function RangeBonusList({ records, bonusReady, bonusError }) {
  const { bonusBusy, revokeBonus, adminApproved } = useApp();
  const detailsRef = useRef(null);
  // Desktop shows both panels by default; mobile retains the original collapsed details.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => { if (detailsRef.current) detailsRef.current.open = media.matches; };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const sortedRecords = [...records].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.timestamp || 0) - (a.timestamp || 0),
  );
  const pagination = useMobileListPage(sortedRecords);
  const status = bonusError
    || (!bonusReady ? '加分資料連線中…' : `共 ${sortedRecords.length} 筆，合計 ${bonusSum(sortedRecords)} 分`);

  return (
    <details ref={detailsRef} className="overview-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60">
      <summary className="cursor-pointer py-1 font-serif text-base font-bold text-sage-800">
        查詢加分紀錄（<span id="range-bonus-count">{bonusReady ? sortedRecords.length : '—'}</span>）
      </summary>
      <div className="space-y-3 pt-4">
        <p id="range-bonus-status" className="text-sm text-ink-600" role="status">{status}</p>
        {bonusReady && (sortedRecords.length ? (
          <><MobileListPager {...pagination}/><div id="range-bonus-records" className="mobile-record-list space-y-2 max-h-[24rem] lg:max-h-[36rem] overflow-y-auto pr-1">
            {pagination.rows.map(record => (
              <div
                key={record.id}
                className="border border-stone-200 rounded-xl p-3 flex items-start sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 break-words">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-lg bg-sage-50 text-sage-800 border border-sage-200/70 text-xs font-semibold whitespace-nowrap">
                      {formatDisplayDate(record.date)}
                    </span>
                    <strong>{record.member}</strong>
                    <span className="text-xs text-ink-400">{record.group || ''}</span>
                  </div>
                  <div className="text-sm text-ink-600 mt-1">
                    {bonusTask(record.taskId).label} · +{record.points} 分
                  </div>
                </div>
                {adminApproved && <button
                  type="button"
                  data-bonus-revoke={record.id}
                  disabled={bonusBusy}
                  onClick={() => revokeBonus(record.id)}
                  className="shrink-0 min-h-[2.5rem] rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink-600 hover:text-red-600"
                >
                  撤銷
                </button>}
              </div>
            ))}
          </div><MobileListPager {...pagination}/></>
        ) : <p className="text-sm text-ink-600">查詢範圍內尚無加分紀錄。</p>)}
      </div>
    </details>
  );
}
