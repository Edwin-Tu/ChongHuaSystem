import { BONUS_TASKS } from '../constants.js';
import { getWeekDates } from './date.js';

export const bonusTask = id => BONUS_TASKS.find(task => task.id === id);

export const bonusSum = records => records.reduce((sum, record) => sum + record.points, 0);

export const bonusDailyId = (date, member, taskId) => `${date}_${encodeURIComponent(member)}_${taskId}`;

export function validBonus(record) {
  return bonusTask(record.taskId) && typeof record.member === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(record.date) && Number.isInteger(record.points)
    && record.points > 0 && record.points <= 100;
}

// Personal bonus results: entries are counted by the registered date, not the submission timestamp.
export function getPersonalBonusTotals(records, members, referenceDate) {
  const weekDates = new Set(getWeekDates(referenceDate).map(d => d.dateStr));
  const month = referenceDate.slice(0, 7);
  const stats = new Map(members.map(({ name, group }) => [name, { name, group, total: 0, week: 0, month: 0 }]));
  for (const record of records) {
    if (record.revoked === true) continue;
    if (!stats.has(record.member)) {
      stats.set(record.member, { name: record.member, group: record.group || '', total: 0, week: 0, month: 0 });
    }
    const row = stats.get(record.member);
    row.total += record.points;
    if (weekDates.has(record.date)) row.week += record.points;
    if (record.date.slice(0, 7) === month) row.month += record.points;
  }
  return [...stats.values()];
}
