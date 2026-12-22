export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  return `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}（${weekdays[dateObj.getDay()]}）`;
}

export function getCurrentTimeStr() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function getWeekDates(baseDateStr) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const day = base.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMon);

  const labels = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
  const week = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const cy = cur.getFullYear();
    const cm = String(cur.getMonth() + 1).padStart(2, '0');
    const cd = String(cur.getDate()).padStart(2, '0');
    week.push({
      dateStr: `${cy}-${cm}-${cd}`,
      shortDate: `${cm}/${cd}`,
      label: labels[i],
    });
  }
  return week;
}

// Inclusive calendar-day count, independent of local timezone and daylight saving.
export const PUBLIC_MAX_DAYS = 31;
export const PUBLIC_QUERY_LIMIT = 5000;
export function rangeDayCount(start, end) {
  if (![start, end].every(value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))) return 0;
  const first = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  if (!Number.isFinite(first.getTime()) || !Number.isFinite(last.getTime())
      || first.toISOString().slice(0, 10) !== start || last.toISOString().slice(0, 10) !== end || first > last) return 0;
  return Math.floor((last - first) / 86400000) + 1;
}
