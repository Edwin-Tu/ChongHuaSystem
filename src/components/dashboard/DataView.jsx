import { useState } from 'react';
import { GROUPS } from '../../constants.js';
import { useApp } from '../../context/AppContext.jsx';
import { bonusSum } from '../../utils/bonus.js';
import { formatDisplayDate, getTodayStr, getWeekDates, rangeDayCount, PUBLIC_MAX_DAYS } from '../../utils/date.js';
import RangeTrendChart from './RangeTrendChart.jsx';
import RangeAttendanceMatrix from './RangeAttendanceMatrix.jsx';
import RangeCheckinList from './RangeCheckinList.jsx';
import RangeBonusList from './RangeBonusList.jsx';
import RangeMemberStats from './RangeMemberStats.jsx';
import RangeScoreSummary from './RangeScoreSummary.jsx';
import RangeReflectionList from './RangeReflectionList.jsx';

export default function DataView() {
  const {
    roster, checkins, bonusRecords, bonusReady, bonusError, adminCheckinsLoading,
    adminApproved,
    adminCheckinsReady, adminHistoryError, queryAdminHistory, setViewRange,
    viewGroupFilter, setViewGroupFilter, viewMemberFilter, setViewMemberFilter, viewStartDate, viewEndDate,
    handleViewStartDateChange, handleViewEndDateChange, resetViewRangeToToday,
  } = useApp();

  const [category, setCategory] = useState('checkins');
  const [lastQuery, setLastQuery] = useState('');
  const publicView = !adminApproved;
  const showCheckins = category === 'checkins';
  const showReflections = category === 'reflections';
  const showScores = category === 'scores';
  const resultReady = publicView ? (showScores ? bonusReady : adminCheckinsReady) : adminCheckinsReady && bonusReady;
  const readCategory = publicView ? (showScores ? 'scores' : 'checkins') : 'all';
  const currentError = lastQuery === readCategory ? adminHistoryError : '';
  const hasResults = resultReady && !currentError;
  const runSearch = () => {
    setLastQuery(readCategory);
    queryAdminHistory(publicView ? category : 'all');
  };
  const choosePreset = preset => {
    const today = getTodayStr();
    if (preset === 'week') {
      const dates = getWeekDates(today);
      setViewRange(dates[0].dateStr, today);
    } else if (preset === 'month') setViewRange(`${today.slice(0, 7)}-01`, today);
    else resetViewRangeToToday();
  };

  const validGroup = GROUPS.includes(viewGroupFilter) ? viewGroupFilter : '';
  const memberOptions = roster.filter(member => !validGroup || member.group === validGroup);
  const memberMatches = name => !viewMemberFilter || name === viewMemberFilter;
  const rangeStart = viewStartDate <= viewEndDate ? viewStartDate : viewEndDate;
  const rangeEnd = viewStartDate <= viewEndDate ? viewEndDate : viewStartDate;

  const rangeDays = rangeDayCount(rangeStart, rangeEnd);
  const validRange = rangeDays > 0 && rangeDays <= PUBLIC_MAX_DAYS;
  const memberGroupMap = new Map(roster.map(member => [member.name, member.group]));
  const groupFor = (name, fallback = '') => memberGroupMap.get(name) || fallback || '';
  const groupMatches = (name, fallback) => !validGroup || groupFor(name, fallback) === validGroup;

  const rangeCheckins = checkins.filter(record =>
    record.date >= rangeStart && record.date <= rangeEnd
    && groupMatches(record.member) && memberMatches(record.member),
  );
  const activeRangeBonuses = bonusRecords.filter(record =>
    record.revoked !== true
    && record.date >= rangeStart && record.date <= rangeEnd
    && groupMatches(record.member, record.group) && memberMatches(record.member),
  );

  const participantCount = new Set(rangeCheckins.map(record => record.member)).size;
  const totalBonus = bonusSum(activeRangeBonuses);

  // Build per-member rows from the already-loaded range data for the score and statistics tables.
  const memberStatsMap = new Map();
  for (const member of roster) {
    if ((!validGroup || member.group === validGroup) && memberMatches(member.name)) {
      memberStatsMap.set(member.name, {
        group: member.group, name: member.name, dates: new Set(), bonus: 0, taskPoints: {},
      });
    }
  }
  const getMemberStats = (name, fallbackGroup = '') => {
    if (memberStatsMap.has(name)) return memberStatsMap.get(name);
    const row = {
      group: memberGroupMap.get(name) || fallbackGroup || '歷史班員',
      name, dates: new Set(), bonus: 0, taskPoints: {},
    };
    memberStatsMap.set(name, row);
    return row;
  };
  for (const record of rangeCheckins) getMemberStats(record.member).dates.add(record.date);
  for (const record of activeRangeBonuses) {
    const row = getMemberStats(record.member, record.group);
    row.bonus += record.points;
    row.taskPoints[record.taskId] = (row.taskPoints[record.taskId] || 0) + record.points;
  }
  const groupOrder = new Map(GROUPS.map((group, index) => [group, index]));
  const rosterOrder = new Map(roster.map((member, index) => [member.name, index]));
  const memberStatsRows = [...memberStatsMap.values()]
    .map(row => ({
      ...row,
      dates: [...row.dates].sort(),
      checkinCount: row.dates.size,
    }))
    .sort((a, b) =>
      (groupOrder.get(a.group) ?? GROUPS.length) - (groupOrder.get(b.group) ?? GROUPS.length)
      || (rosterOrder.get(a.name) ?? Number.MAX_SAFE_INTEGER) - (rosterOrder.get(b.name) ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name, 'zh-Hant'),
    );

  return (
    <div id="view-range-data" className="space-y-4 sm:space-y-5 min-w-0">
      <div className="history-filter-card overview-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-sage-800">資料檢視</h2>
            <p className="text-xs text-ink-600 mt-0.5">免登入查詢，每次最多31天（含起訖日期）；選擇範圍後按搜尋。</p>
          </div>
          <button
            type="button"
            id="view-range-today-btn"
            onClick={resetViewRangeToToday}
            className="text-sm px-3 py-2 min-h-[2.75rem] rounded-xl bg-sage-100 text-sage-800 font-semibold hover:bg-sage-200 transition"
          >
            重設為今日
          </button>
        </div>

        {publicView && <fieldset className="space-y-2" disabled={adminCheckinsLoading}>
          <legend className="text-sm font-semibold text-sage-800 mb-2">檢索內容</legend>
          <div className="history-category-grid grid grid-cols-3 gap-2">
            {[['checkins', '打卡紀錄', '表格統計'], ['reflections', '心得檢視', ''], ['scores', '得分統計', '']].map(([value, label, subtitle]) => (
              <label key={value} className={`history-category-option min-h-[3.5rem] cursor-pointer flex items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 text-center transition ${category === value ? 'border-sage-400 bg-sage-100 text-sage-800 font-semibold' : 'border-stone-200 bg-white text-ink-600'} ${adminCheckinsLoading ? 'opacity-60 cursor-not-allowed' : ''}`}>
                <input type="radio" name="public-history-category" value={value} checked={category === value} onChange={() => setCategory(value)} className="accent-sage-700 shrink-0" />
                <span className="text-sm leading-tight">{label}{subtitle && <span className="block text-xs font-normal">（{subtitle}）</span>}</span>
              </label>
            ))}
          </div>
        </fieldset>}
        <div className="history-presets flex flex-wrap gap-2">
          {[["today", "今日"], ["week", "本週至今"], ["month", "本月至今"]].map(([key, label]) => (
            <button key={key} type="button" onClick={() => choosePreset(key)} className="px-3 py-2 rounded-xl border border-sage-200 bg-sage-50 text-sage-800 text-sm font-medium hover:bg-sage-100">{label}</button>
          ))}
        </div>
        <div className="history-filter-grid grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="view-group-filter" className="block text-sm font-medium text-ink-600">查詢組別</label>
            <select
              id="view-group-filter"
              value={validGroup}
              onChange={event => setViewGroupFilter(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base"
            >
              <option value="">所有組別</option>
              {GROUPS.map(group => <option key={group} value={group}>{group}</option>)}
            </select>
          </div>
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="view-member-filter" className="block text-sm font-medium text-ink-600">查詢姓名</label>
            <select id="view-member-filter" value={viewMemberFilter}
              onChange={event => setViewMemberFilter(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base">
              <option value="">所有人</option>
              {viewMemberFilter && !memberOptions.some(member => member.name === viewMemberFilter) && (
                <option value={viewMemberFilter}>{viewMemberFilter}（歷史班員）</option>
              )}
              {memberOptions.map(member => (
                <option key={member.name} value={member.name}>{validGroup ? member.name : `${member.group}｜${member.name}`}</option>
              ))}
            </select>
          </div>
          <div className="history-date-field min-w-0 space-y-1.5">
            <label htmlFor="view-start-date" className="block text-sm font-medium text-ink-600">起始日期</label>
            <input
              id="view-start-date"
              type="date"
              value={viewStartDate}
              onChange={event => handleViewStartDateChange(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base"
            />
          </div>
          <div className="history-date-field min-w-0 space-y-1.5">
            <label htmlFor="view-end-date" className="block text-sm font-medium text-ink-600">結束日期</label>
            <input
              id="view-end-date"
              type="date"
              value={viewEndDate}
              onChange={event => handleViewEndDateChange(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-2 text-base"
            />
          </div>
        </div>

        <div id="view-range-label" className="history-range-label text-sm text-ink-600">
          <span>查詢期間：{formatDisplayDate(rangeStart)} ～ {formatDisplayDate(rangeEnd)}（{rangeDays} 天）</span><span>組別：{validGroup || '所有組別'}｜姓名：{viewMemberFilter || '所有人'}</span>
        </div>

        <div className="history-search-actions flex flex-wrap items-center gap-3">
          <button type="button" onClick={runSearch} disabled={adminCheckinsLoading || !validRange}
            className="px-6 py-3 rounded-xl bg-sage-700 text-white font-bold hover:bg-sage-800 disabled:opacity-50">
            {adminCheckinsLoading ? '搜尋中…' : resultReady ? '重新搜尋' : '搜尋'}
          </button>
          <span className="text-sm text-ink-600" role="status">
            {!validRange ? '請縮短日期範圍，最多31天。' : currentError || (adminCheckinsLoading ? '正在讀取所選日期資料…' : hasResults ? '查詢完成；重新查詢可取得最新資料。' : '選擇日期後按查詢，不會自動讀取歷史紀錄。')}
          </span>
        </div>

        {hasResults && !publicView && (
        <div id="view-range-summary" className="grid gap-2 sm:grid-cols-3">
          <div className="bg-sage-50 border border-sage-200 rounded-xl p-3">
            <div className="text-sm text-sage-700">打卡筆數</div>
            <strong className="text-2xl text-sage-800">{rangeCheckins.length}</strong>
            <span className="ml-1 text-sm text-sage-700">筆</span>
          </div>
          <div className="bg-sage-50 border border-sage-200 rounded-xl p-3">
            <div className="text-sm text-sage-700">參與人數</div>
            <strong className="text-2xl text-sage-800">{participantCount}</strong>
            <span className="ml-1 text-sm text-sage-700">人</span>
          </div>
          <div className="bg-sage-50 border border-sage-200 rounded-xl p-3">
            <div className="text-sm text-sage-700">加分合計</div>
            <strong className="text-2xl text-sage-800">{bonusReady ? totalBonus : '—'}</strong>
            <span className="ml-1 text-sm text-sage-700">分</span>
          </div>
        </div>)}
      </div>

      {hasResults && publicView && showCheckins && <>
        <div className="history-stat-grid grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white border border-stone-200 p-4"><p className="text-sm text-ink-600">打卡筆數</p><strong className="text-2xl text-sage-800 tabular-nums">{rangeCheckins.length}</strong><span className="ml-1 text-sm text-ink-600">筆</span></div>
          <div className="rounded-2xl bg-white border border-stone-200 p-4"><p className="text-sm text-ink-600">參與人數</p><strong className="text-2xl text-sage-800 tabular-nums">{participantCount}</strong><span className="ml-1 text-sm text-ink-600">人</span></div>
        </div>
        <RangeAttendanceMatrix key={`${rangeStart}_${rangeEnd}_${validGroup}_${viewMemberFilter}`} roster={roster} records={rangeCheckins} start={rangeStart} end={rangeEnd} group={validGroup} member={viewMemberFilter} showBonus={false} />
      </>}
      {hasResults && publicView && showReflections && <RangeReflectionList records={rangeCheckins} />}
      {hasResults && publicView && showScores && <>
        <RangeScoreSummary rows={memberStatsRows} />
        <RangeBonusList records={activeRangeBonuses} bonusReady={bonusReady} bonusError={bonusError} />
      </>}
      {hasResults && !publicView && (<>
        <RangeTrendChart records={rangeCheckins} bonuses={activeRangeBonuses} start={rangeStart} end={rangeEnd} />
        <RangeAttendanceMatrix key={`${rangeStart}_${rangeEnd}_${validGroup}_${viewMemberFilter}`}
          roster={roster} records={rangeCheckins} bonuses={activeRangeBonuses}
          start={rangeStart} end={rangeEnd} group={validGroup} member={viewMemberFilter} />
        <RangeMemberStats rows={memberStatsRows} bonusReady={bonusReady} />
        <RangeScoreSummary rows={memberStatsRows} />
        <RangeReflectionList records={rangeCheckins} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start" id="range-records-layout">
          <div className="min-w-0"><RangeCheckinList records={rangeCheckins} /></div>
          <div className="min-w-0"><RangeBonusList records={activeRangeBonuses} bonusReady={bonusReady} bonusError={bonusError} /></div>
        </div>
      </>)}
    </div>
  );
}
