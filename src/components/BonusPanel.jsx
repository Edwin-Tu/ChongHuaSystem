import { BONUS_TASKS } from '../constants.js';
import { useApp } from '../context/AppContext.jsx';

export default function BonusPanel() {
  const {
    bonusDate, handleBonusDateChange, todayStr, bonusStatus, bonusEntries,
    effectiveMember, publicBonusReady, bonusBusy, addBonus,
  } = useApp();

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(bonusDate) && bonusDate <= todayStr;

  return (
    <details id="bonus-panel" className="border-t border-stone-100 pt-3">
      <summary className="cursor-pointer rounded-xl border border-sage-200 bg-sage-50 p-3 text-base font-semibold text-sage-800">
        ＋ 額外加分任務（選填）
      </summary>
      <div className="space-y-3 pt-3">
        <p className="text-sm text-ink-600">使用上方選取的姓名。加分不影響原本的讀經打卡；正式網站的加分紀錄儲存於 Firestore。本頁僅顯示本次操作已登記的次數；完整紀錄請至紀錄檢視。</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="bonus-date" className="font-medium">登記日期</label>
          <input
            id="bonus-date"
            type="date"
            value={bonusDate}
            max={todayStr}
            onChange={event => handleBonusDateChange(event.target.value)}
            className="min-h-[2.5rem] rounded-xl border border-stone-200 bg-parchment p-2"
          />
        </div>
        <p id="bonus-status" className="text-sm text-ink-600" role="status">{bonusStatus}</p>
        <div id="bonus-actions" className="grid gap-2 sm:grid-cols-2">
          {BONUS_TASKS.map((task) => {
            const n = bonusEntries.filter(record => record.taskId === task.id).length;
            const done = task.daily && n > 0;
            const disabled = !publicBonusReady || !effectiveMember || !validDate || bonusBusy || done;
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => addBonus(task.id)}
                disabled={disabled}
                className="w-full text-left min-h-[90px] rounded-2xl border border-sage-200 bg-sage-50 p-3 disabled:opacity-60 disabled:cursor-not-allowed hover:bg-sage-100"
              >
                <span className="flex items-center justify-between gap-2 font-bold text-base text-sage-800">
                  <span>{task.label}</span>
                  <span>+{task.points}</span>
                </span>
                <span className="block text-sm text-ink-600 mt-1">
                  {done ? '✓ 已完成' : `已登記 ${n} 次 · ${task.daily ? '每日一次' : '可多次登記'}`}
                </span>
                <span className="block text-xs text-ink-600 mt-1">{task.hint}</span>
              </button>
            );
          })}
        </div>
      </div>
    </details>
  );
}
