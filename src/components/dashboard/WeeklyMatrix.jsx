import { Fragment, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { getPersonalBonusTotals } from '../../utils/bonus.js';
import { getWeekDates } from '../../utils/date.js';
import { groupedRoster } from '../../utils/roster.js';

function WeeklyRow({ member, weekDates, checkins, selectedDate, score, bonusReady }) {
  let weekCount = 0;
  const cells = weekDates.map((d) => {
    const hasChecked = checkins.some(record => record.date === d.dateStr && record.member === member);
    if (hasChecked) weekCount++;
    return (
      <td
        key={d.dateStr}
        className={`py-2.5 px-1.5 text-center ${d.dateStr === selectedDate ? 'bg-sage-50/40' : ''}`}
      >
        {hasChecked ? (
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-sage-600 text-white text-xs font-bold"
            aria-label="已打卡"
          >
            ✓
          </span>
        ) : (
          <span
            className="inline-flex items-center justify-center w-6 h-6 text-stone-400 text-sm"
            aria-label="未打卡"
          >
            •
          </span>
        )}
      </td>
    );
  });
  const points = key => (bonusReady ? (score?.[key] ?? 0) : '—');

  return (
    <tr className="hover:bg-parchment/70 transition">
      <th scope="row" className="weekly-member-name py-2.5 px-2 text-left font-medium text-ink-900">{member}</th>
      {cells}
      <td className={`py-2.5 px-2 text-right text-xs font-semibold tabular-nums whitespace-nowrap ${weekCount === 7 ? 'text-amber-600' : 'text-sage-700'}`}>
        {weekCount}/7 天
      </td>
      <td className="py-2.5 px-2 text-right font-bold text-sage-800 tabular-nums bg-sage-50/60 border-l border-sage-200">{points('total')}</td>
      <td className="py-2.5 px-2 text-right tabular-nums bg-sage-50/60">{points('week')}</td>
      <td className="py-2.5 px-2 text-right tabular-nums bg-sage-50/60">{points('month')}</td>
    </tr>
  );
}

export default function WeeklyMatrix() {
  const { roster, checkins, bonusRecords, bonusReady, bonusError, selectedDate } = useApp();
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('');

  const weekDates = getWeekDates(selectedDate);
  const [year, month] = selectedDate.split('-');
  const rangeLabel = `週期：${weekDates[0].dateStr}（週一）至 ${weekDates[6].dateStr}（週日）`;
  const personalBonusRange = bonusError || (!bonusReady
    ? '加分資料連線中；打卡紀錄仍可檢視。'
    : `加分：總累計為全部歷史；週累計依上方週期；月累計為 ${year} 年 ${Number(month)} 月。單位：分。`);

  const totals = getPersonalBonusTotals(
    bonusRecords.filter(record => record.revoked !== true),
    roster,
    selectedDate,
  );
  const totalsByName = new Map(totals.map(row => [row.name, row]));
  const currentNames = new Set(roster.map(record => record.name));
  const historical = totals.filter(row => !currentNames.has(row.name));
  const groups = [
    ...groupedRoster(roster).map(({ group, members }) => ({ key: group, label: group, members })),
    ...(historical.length
      ? [{ key: '__historical__', label: '歷史班員（未列入目前名單）', members: historical }]
      : []),
  ];
  const validGroupFilter = groups.some(group => group.key === groupFilter) ? groupFilter : '';
  const trimmedQuery = query.trim();
  const visibleGroups = groups
    .filter(group => !validGroupFilter || group.key === validGroupFilter)
    .map(group => ({
      ...group,
      members: group.members.filter(member => !trimmedQuery
        || member.name.includes(trimmedQuery)
        || group.label.includes(trimmedQuery)
        || (member.group || '').includes(trimmedQuery)),
    }))
    .filter(group => group.members.length);
  const columns = weekDates.length + 5;

  return (
    <div className="weekly-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-bold text-sage-800">精進與個人累分成果</h3>
          <p id="weekly-range-label" className="text-xs text-ink-600 mt-0.5">{rangeLabel}</p>
        </div>
        <span className="text-xs bg-sage-50 text-sage-700 px-2.5 py-1 rounded-xl font-medium border border-sage-200/60">✓ 已讀 / • 未讀</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor="personal-bonus-search" className="block text-sm font-medium text-ink-600 mb-1">搜尋班員</label>
          <input
            id="personal-bonus-search"
            type="search"
            placeholder="輸入姓名或組別"
            value={query}
            onChange={event => setQuery(event.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base"
          />
        </div>
        <div className="sm:w-40">
          <label htmlFor="weekly-group-filter" className="block text-sm font-medium text-ink-600 mb-1">分組篩選</label>
          <select
            id="weekly-group-filter"
            value={validGroupFilter}
            onChange={event => setGroupFilter(event.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base"
          >
            <option value="">全部組別</option>
            {groups.map(group => (
              <option key={group.key} value={group.key}>{group.label}</option>
            ))}
          </select>
        </div>
      </div>
      <p id="personal-bonus-range" className="text-sm text-ink-600" role="status">{personalBonusRange}</p>

      <div className="weekly-scroll overflow-x-auto" tabIndex="0" role="region" aria-label="精進與個人累分成果表，可橫向捲動">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr id="weekly-table-header" className="border-b border-stone-200 text-xs text-ink-600">
              <th scope="col" className="weekly-member-name py-2.5 px-2 font-semibold text-ink-900 whitespace-nowrap">班員姓名</th>
              {weekDates.map(d => (
                <th
                  key={d.dateStr}
                  scope="col"
                  className={`py-2.5 px-1.5 text-center font-medium whitespace-nowrap ${d.dateStr === selectedDate ? 'text-sage-800 font-bold bg-sage-50/70 rounded-t-lg' : ''}`}
                >
                  <div>{d.label}</div>
                  <div className="text-[10px] text-ink-600 font-normal">{d.shortDate}</div>
                </th>
              ))}
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-ink-900 whitespace-nowrap">達成</th>
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-sage-800 whitespace-nowrap bg-sage-50 border-l border-sage-200">總累計</th>
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-sage-800 whitespace-nowrap bg-sage-50">週累計</th>
              <th scope="col" className="py-2.5 px-2 text-right font-semibold text-sage-800 whitespace-nowrap bg-sage-50">月累計</th>
            </tr>
          </thead>
          <tbody id="weekly-table-body" className="divide-y divide-stone-100">
            {visibleGroups.length ? visibleGroups.map(group => (
              <Fragment key={group.key}>
                <tr className="bg-sage-50">
                  <th colSpan={columns} scope="rowgroup" className="py-2 px-2 text-left font-semibold text-sage-800">{group.label}</th>
                </tr>
                {group.members.map(({ name }) => (
                  <WeeklyRow
                    key={`${group.key}-${name}`}
                    member={name}
                    weekDates={weekDates}
                    checkins={checkins}
                    selectedDate={selectedDate}
                    score={totalsByName.get(name)}
                    bonusReady={bonusReady}
                  />
                ))}
              </Fragment>
            )) : (
              <tr>
                <td colSpan={columns} className="p-4 text-center text-ink-600">沒有符合的班員。</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
