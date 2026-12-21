import { GROUPS } from '../../constants.js';
import { useApp } from '../../context/AppContext.jsx';
import { bonusSum, bonusTask } from '../../utils/bonus.js';
import { formatDisplayDate, getWeekDates } from '../../utils/date.js';

export default function BonusOverview() {
  const { bonusReady, bonusError, bonusRecords, selectedDate, bonusBusy, revokeBonus } = useApp();
  const activeBonuses = bonusRecords.filter(record => record.revoked !== true);
  const day = activeBonuses.filter(record => record.date === selectedDate);
  const dates = new Set(getWeekDates(selectedDate).map(d => d.dateStr));
  const week = activeBonuses.filter(record => dates.has(record.date));
  const status = bonusError
    || (!bonusReady ? '加分資料連線中…' : `日期：${formatDisplayDate(selectedDate)}；本週為週一至週日。`);
  const rows = [...day].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  return (
    <details className="overview-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60">
      <summary className="cursor-pointer font-serif text-lg font-bold text-sage-800">額外加分統計</summary>
      <div className="space-y-4 pt-4">
        <p id="bonus-overview-status" className="text-sm text-ink-600" role="status">{status}</p>
        <div id="bonus-summary" className="grid gap-2 sm:grid-cols-2">
          {[['所選日期加分', bonusSum(day)], ['本週加分', bonusSum(week)]].map(([label, value]) => (
            <div key={label} className="bg-sage-50 border border-sage-200 rounded-xl p-3">
              <div className="text-sm text-sage-700">{label}</div>
              <strong className="text-2xl text-sage-800">{bonusReady ? value : '—'} 分</strong>
            </div>
          ))}
        </div>
        <div id="bonus-groups" className="grid gap-2 sm:grid-cols-2">
          {bonusReady && GROUPS.map(group => (
            <div key={group} className="bg-parchment rounded-xl p-3 text-sm flex justify-between gap-2">
              <span>{group}</span>
              <strong>
                當日 {bonusSum(day.filter(record => record.group === group))} / 本週 {bonusSum(week.filter(record => record.group === group))} 分
              </strong>
            </div>
          ))}
        </div>
        <h3 className="font-semibold text-sage-800">所選日期加分紀錄</h3>
        <div id="bonus-records" className="space-y-2">
          {bonusReady && (rows.length ? rows.map(record => (
            <div
              key={record.id}
              className="border border-stone-200 rounded-xl p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 break-words">
                <strong>{record.member}</strong>
                <div className="text-sm text-ink-600">
                  {record.group || ''} · {bonusTask(record.taskId).label} · +{record.points} 分
                </div>
              </div>
              <button
                type="button"
                data-bonus-revoke={record.id}
                disabled={bonusBusy}
                onClick={() => revokeBonus(record.id)}
                className="shrink-0 rounded-xl border border-stone-200 p-2 text-sm text-ink-600 hover:text-red-600"
              >
                撤銷
              </button>
            </div>
          )) : <p className="text-sm text-ink-600">這天尚無加分紀錄。</p>)}
        </div>
      </div>
    </details>
  );
}
