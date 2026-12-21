import { formatDisplayDate, getWeekDates } from './date.js';
import { groupedRoster } from './roster.js';

export function buildLineReport({ roster, checkins, selectedDate }) {
  const members = roster.map(({ name }) => name);
  const dayRecords = checkins.filter(record => record.date === selectedDate);
  const doneSet = new Set(dayRecords.map(record => record.member));
  const doneCount = members.filter(member => doneSet.has(member)).length;
  const pendingList = members.filter(member => !doneSet.has(member));

  const lines = [
    '📖 崇華班・每日讀經五分鐘打卡總表',
    `📅 日期：${formatDisplayDate(selectedDate)}`,
    `📊 進度：${doneCount} / ${members.length} 位班員已完成`,
    '',
  ];

  if (dayRecords.length === 0) {
    lines.push('（本日尚無打卡紀錄）');
  } else {
    lines.push('✅ 已完成名單：');
    dayRecords.forEach((rec, idx) => {
      const notePart = rec.reflection ? ` — ${rec.reflection}` : '';
      lines.push(`${idx + 1}. ${rec.member}｜${rec.scripture}${notePart}`);
    });
  }

  if (pendingList.length > 0) {
    lines.push('');
    lines.push(`⏳ 尚未打卡（${pendingList.length}位）：${pendingList.join('、')}`);
  } else {
    lines.push('');
    lines.push('🎉 全班皆已圓滿完成今日讀經！');
  }

  return lines.join('\n');
}

export function buildWeeklyCsvRows({ roster, checkins, selectedDate }) {
  const weekDates = getWeekDates(selectedDate);
  const header = ['組別', '班員姓名', ...weekDates.map(d => `${d.shortDate}(${d.label})`), '本週達成天數'];
  const rows = [header];

  const sortedRoster = groupedRoster(roster).flatMap(({ members }) => members);
  for (const { group, name } of sortedRoster) {
    let count = 0;
    const dayStatuses = weekDates.map(d => {
      const rec = checkins.find(c => c.date === d.dateStr && c.member === name);
      if (rec) {
        count++;
        return `已讀(${rec.scripture})`;
      }
      return '未讀';
    });
    rows.push([group, name, ...dayStatuses, `${count}/7`]);
  }

  return { rows, weekDates };
}

export function rowsToCsv(rows) {
  return '\uFEFF' + rows.map(row => row.map(cell => {
    const text = String(cell);
    const safeText = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  }).join(',')).join('\r\n');
}
