import { BONUS_TASKS } from '../../constants.js';
import MobileListPager, { useMobileListPage } from './MobileListPager.jsx';

// Score table derived from the already-loaded bonus records for the selected range.
export default function RangeScoreSummary({ rows }) {
  const scoreRows = rows.filter(row => row.bonus > 0);
  const pagination = useMobileListPage(scoreRows, 12);
  const taskTotals = Object.fromEntries(BONUS_TASKS.map(task => [task.id, 0]));
  let totalPoints = 0;
  for (const row of scoreRows) {
    totalPoints += row.bonus;
    for (const task of BONUS_TASKS) {
      taskTotals[task.id] += row.taskPoints[task.id] || 0;
    }
  }

  return (
    <section id="range-score-summary" className="responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-bold text-sage-800">計分表</h3>
          <p className="text-xs text-ink-600 mt-0.5">
            查詢期間內各項加分任務的計分明細
          </p>
        </div>
        <span className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-xl font-medium border border-amber-200/60 whitespace-nowrap">
          合計 {totalPoints} 分
        </span>
      </div>

      {pagination.mobile ? <div className="space-y-3" aria-label="手機計分明細">
        {scoreRows.length > 0 ? <>
          <div className="rounded-2xl border border-amber-200/60 bg-amber-50/50 p-3">
            <h4 className="text-sm font-semibold text-amber-800 mb-2">各任務合計</h4>
            <dl className="score-task-grid">{BONUS_TASKS.map(task => <div key={task.id}><dt>{task.label}</dt><dd>{taskTotals[task.id]} 分</dd></div>)}</dl>
          </div>
          <MobileListPager {...pagination}/>
          {pagination.rows.map(row => <article key={`${row.group}-${row.name}`} className="rounded-2xl border border-stone-200 p-3 space-y-3">
            <div className="flex justify-between items-start gap-2"><div className="min-w-0"><p className="text-xs text-ink-600">{row.group}</p><h4 className="font-bold text-ink-900 break-words">{row.name}</h4></div><span className="font-bold text-amber-700 text-lg tabular-nums shrink-0">{row.bonus} 分</span></div>
            <dl className="score-task-grid">{BONUS_TASKS.map(task => <div key={task.id}><dt>{task.label}</dt><dd>{row.taskPoints[task.id] || 0} 分</dd></div>)}</dl>
          </article>)}
          <MobileListPager {...pagination}/>
        </> : <p className="p-4 text-center text-sm text-ink-600">查詢期間內尚無計分資料。</p>}
      </div> : <div className="responsive-table-scroll overflow-x-auto" tabIndex={0} role="region" aria-label="計分表，可橫向捲動">
        <table id="range-score-table" className="w-full min-w-[48rem] text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs text-ink-600">
              <th scope="col" className="py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">組別</th>
              <th scope="col" className="py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">班員姓名</th>
              {BONUS_TASKS.map(task => (
                <th key={task.id} scope="col" className="py-2.5 px-2 text-right font-semibold text-ink-900 whitespace-nowrap">
                  {task.label}
                </th>
              ))}
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-amber-700 whitespace-nowrap bg-amber-50 border-l border-amber-200">
                加分合計
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {scoreRows.length ? scoreRows.map(row => (
              <tr key={`${row.group}-${row.name}`} className="hover:bg-parchment/70 transition">
                <td className="py-2.5 px-2 text-ink-600 whitespace-nowrap">{row.group}</td>
                <th scope="row" className="py-2.5 px-2 text-left font-medium text-ink-900 whitespace-nowrap">{row.name}</th>
                {BONUS_TASKS.map(task => (
                  <td key={task.id} className="py-2.5 px-2 text-right tabular-nums text-ink-900 whitespace-nowrap">
                    {row.taskPoints[task.id] ? `${row.taskPoints[task.id]} 分` : '—'}
                  </td>
                ))}
                <td className="py-2.5 px-2 text-right font-bold text-amber-700 tabular-nums bg-amber-50/60 border-l border-amber-200 whitespace-nowrap">
                  {row.bonus} 分
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={BONUS_TASKS.length + 3} className="p-4 text-center text-ink-600">查詢期間內尚無計分資料。</td>
              </tr>
            )}
          </tbody>
          {scoreRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-stone-200 bg-parchment/60 font-semibold text-ink-900">
                <th colSpan={2} scope="row" className="py-2.5 px-2 text-left whitespace-nowrap">合計</th>
                {BONUS_TASKS.map(task => (
                  <td key={task.id} className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">{taskTotals[task.id]} 分</td>
                ))}
                <td className="py-2.5 px-2 text-right font-bold text-amber-700 tabular-nums bg-amber-50 border-l border-amber-200 whitespace-nowrap">
                  {totalPoints} 分
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>}
    </section>
  );
}
