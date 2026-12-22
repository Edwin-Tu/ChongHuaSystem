import { Fragment, useState } from 'react';
import { GROUPS } from '../../constants.js';
import useSmallScreen from '../../utils/useSmallScreen.js';

const DAY_MS = 86400000;
const WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

// Only use the completed, already-filtered range query. No additional Firestore reads.
export default function RangeAttendanceMatrix({ roster, records, bonuses = [], start, end, group, member, showBonus = true }) {
  const [page, setPage] = useState(0);
  const mobile = useSmallScreen();
  const pageSize = mobile ? 7 : 31;
  const first = Date.parse(`${start}T00:00:00Z`);
  const last = Date.parse(`${end}T00:00:00Z`);
  const days = Number.isFinite(first) && Number.isFinite(last) ? Math.max(0, Math.floor((last - first) / DAY_MS) + 1) : 0;
  const pageCount = Math.max(1, Math.ceil(days / pageSize));
  const activePage = Math.min(page, pageCount - 1);
  const offset = activePage * pageSize;
  const dates = Array.from({ length: Math.max(0, Math.min(pageSize, days - offset)) }, (_, index) => {
    const date = new Date(first + (offset + index) * DAY_MS);
    return { key: date.toISOString().slice(0, 10), short: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`, label: WEEKDAYS[date.getUTCDay()] };
  });

  const memberMap = new Map(roster.filter(item => (!group || item.group === group) && (!member || item.name === member))
    .map(item => [item.name, { name: item.name, group: item.group, dates: new Set(), points: 0 }]));
  const bonusGroups = new Map(bonuses.map(item => [item.member, item.group]));
  function getRow(name) {
    if (!memberMap.has(name)) memberMap.set(name, { name, group: bonusGroups.get(name) || '歷史班員', dates: new Set(), points: 0 });
    return memberMap.get(name);
  }
  for (const item of records) getRow(item.member).dates.add(item.date);
  for (const item of bonuses) getRow(item.member).points += item.points;
  const groups = new Map(GROUPS.map(item => [item, []]));
  for (const row of memberMap.values()) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }

  return (
    <section className="weekly-card attendance-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-bold text-sage-800">{showBonus ? '精進與個人累分成果' : '打卡紀錄統計表'}</h3>
          <p className="text-xs text-ink-600 mt-0.5">查詢期間：{start} ～ {end}；{showBonus ? '達成天數與累分均依整段查詢期間統計。' : '依日期顯示每日打卡狀態及達成天數。'}</p>
        </div>
        <span className="text-xs bg-sage-50 text-sage-700 px-2.5 py-1 rounded-xl font-medium border border-sage-200/60">✓ 已打卡 / • 未打卡</span>
      </div>
      {mobile && <p className="text-xs text-ink-600">手機每段最多顯示 7 天，左右滑動表格可查看完整欄位；達成天數與分數仍統計整段查詢期間。</p>}
      {pageCount > 1 && <div className="attendance-pagination flex flex-wrap items-center gap-2 text-sm">
        <button type="button" disabled={activePage === 0} onClick={() => setPage(activePage - 1)} className="rounded-lg border border-stone-200 px-3 py-2 disabled:opacity-40">前一段</button>
        <span className="text-ink-600">顯示日期：{dates[0]?.key} ～ {dates.at(-1)?.key}（{activePage + 1}/{pageCount}）</span>
        <button type="button" disabled={activePage + 1 >= pageCount} onClick={() => setPage(activePage + 1)} className="rounded-lg border border-stone-200 px-3 py-2 disabled:opacity-40">後一段</button>
      </div>}
      <div key={`${mobile}-${activePage}`} className="weekly-scroll attendance-scroll overflow-x-auto" tabIndex={0} role="region" aria-label={showBonus ? '精進與個人累分成果表，可橫向捲動' : '打卡統計表，可橫向捲動'}>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr id="weekly-table-header" className="border-b border-stone-200 text-xs text-ink-600">
              <th scope="col" className="weekly-member-name py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">班員姓名</th>
              {dates.map(date => <th key={date.key} title={date.key} scope="col" className="py-2.5 px-1.5 min-w-[3rem] text-center font-medium whitespace-nowrap"><div>{date.label}</div><div className="text-[10px] text-ink-600 font-normal">{date.short}</div></th>)}
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-ink-900 whitespace-nowrap">達成</th>
              {showBonus && <th scope="col" className="py-2.5 px-2 text-right font-semibold text-sage-800 whitespace-nowrap bg-sage-50 border-l border-sage-200">區間累分</th>}
            </tr>
          </thead>
          <tbody id="weekly-table-body">
            {memberMap.size === 0 ? <tr><td colSpan={dates.length + (showBonus ? 3 : 2)} className="p-4 text-center text-ink-600">沒有符合的班員。</td></tr> : [...groups].filter(([, rows]) => rows.length).map(([label, rows]) => (
              <Fragment key={label}>
                <tr className="bg-sage-50"><th colSpan={dates.length + (showBonus ? 3 : 2)} scope="rowgroup" className="py-2 px-2 text-left font-semibold text-sage-800">{label}</th></tr>
                {rows.map(row => (
                  <tr key={row.name} className="hover:bg-parchment/70 transition">
                    <th scope="row" className="weekly-member-name py-2.5 px-2 text-left font-medium text-ink-900">{row.name}</th>
                    {dates.map(date => <td key={date.key} className="py-2.5 px-1.5 text-center">
                      {row.dates.has(date.key) ? <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-sage-600 text-white text-xs font-bold" aria-label="已打卡">✓</span> : <span className="inline-flex items-center justify-center w-6 h-6 text-stone-400 text-sm" aria-label="未打卡">•</span>}
                    </td>)}
                    <td className={`py-2.5 px-2 text-right text-xs font-semibold tabular-nums whitespace-nowrap ${days > 0 && row.dates.size === days ? 'text-amber-600' : 'text-sage-700'}`}>{row.dates.size}/{days} 天</td>
                    {showBonus && <td className="py-2.5 px-2 text-right font-bold text-sage-800 tabular-nums bg-sage-50/60 border-l border-sage-200 whitespace-nowrap">{row.points} 分</td>}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
