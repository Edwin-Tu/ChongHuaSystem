const shortDate = dateStr => `${Number(dateStr.slice(5, 7))}/${Number(dateStr.slice(8, 10))}`;

export default function RangeMemberStats({ rows, bonusReady }) {
  return (
    <div className="weekly-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div>
        <h3 className="font-serif text-base font-bold text-sage-800">查詢統計表</h3>
        <p className="text-xs text-ink-600 mt-0.5">
          查詢期間內各班員的打卡天數、打卡日期與加分合計<span className="sm:hidden">（可左右滑動）</span>
        </p>
      </div>

      <div className="weekly-scroll overflow-x-auto" tabIndex="0" role="region" aria-label="個人查詢統計表，可橫向捲動">
        <table id="range-member-stats" className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs text-ink-600">
              <th scope="col" className="py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">組別</th>
              <th scope="col" className="py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">班員姓名</th>
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-ink-900 whitespace-nowrap">打卡天數</th>
              <th scope="col" className="py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">打卡日期</th>
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-sage-800 whitespace-nowrap bg-sage-50 border-l border-sage-200">加分合計</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.length ? rows.map(row => (
              <tr key={`${row.group}-${row.name}`} className="hover:bg-parchment/70 transition">
                <td className="py-2.5 px-2 text-ink-600 whitespace-nowrap">{row.group}</td>
                <th scope="row" className="py-2.5 px-2 text-left font-medium text-ink-900 whitespace-nowrap">{row.name}</th>
                <td className="py-2.5 px-2 text-right font-semibold tabular-nums text-sage-800 whitespace-nowrap">{row.checkinCount} 天</td>
                <td className="py-2.5 px-2 text-xs text-ink-600 leading-relaxed">
                  {row.dates.length ? row.dates.map(date => <span key={date} title={date} className="inline-block mr-1.5">{shortDate(date)}</span>) : '—'}
                </td>
                <td className="py-2.5 px-2 text-right font-bold text-sage-800 tabular-nums bg-sage-50/60 border-l border-sage-200 whitespace-nowrap">
                  {bonusReady ? `${row.bonus} 分` : '—'}
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={5} className="p-4 text-center text-ink-600">沒有符合查詢條件的班員。</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
