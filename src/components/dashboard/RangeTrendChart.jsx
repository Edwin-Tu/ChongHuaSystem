// Range totals use independent scales: check-in records (counts) and bonus points.
export default function RangeTrendChart({ records, bonuses, start, end }) {
  const first = Date.parse(`${start}T00:00:00Z`);
  const last = Date.parse(`${end}T00:00:00Z`);
  const days = Math.floor((last - first) / 86400000) + 1;
  const monthly = days > 62;
  const buckets = new Map();
  const bucket = date => monthly ? date.slice(0, 7) : date;
  const getRow = key => {
    if (!buckets.has(key)) buckets.set(key, { date: key, count: 0, points: 0 });
    return buckets.get(key);
  };
  if (!monthly) {
    for (let i = 0; i < days; i++) getRow(new Date(first + i * 86400000).toISOString().slice(0, 10));
  }
  for (const item of records) getRow(bucket(item.date)).count++;
  for (const item of bonuses) getRow(bucket(item.date)).points += item.points;
  const rows = [...buckets.values()].sort((a, b) => a.date.localeCompare(b.date));
  const maxCount = Math.max(1, ...rows.map(row => row.count));
  const maxPoints = Math.max(1, ...rows.map(row => row.points));
  const bar = (value, max, color) => (
    <div className="flex items-center gap-2 min-w-0">
      <div className="h-3 flex-1 rounded-full bg-stone-100 overflow-hidden" aria-hidden="true">
        <div className={`h-full rounded-full ${color}`} style={{width: `${value / max * 100}%`}} />
      </div>
      <span className="text-xs tabular-nums text-ink-900 min-w-[2rem] text-right">{value}</span>
    </div>
  );
  return (
    <section className="overview-card responsive-card bg-white rounded-3xl p-5 sm:p-6 zen-shadow border border-stone-200/60 space-y-3">
      <h3 className="font-serif text-base font-bold text-sage-800">打卡與加分趨勢</h3>
      <p className="text-xs text-ink-600">{monthly ? '逐月統計（無紀錄月份省略）' : '逐日統計'}；兩項數值採各自的比例尺。</p>
      {!rows.length ? <p className="text-sm text-ink-600">所選範圍沒有紀錄。</p> : (
        <div className="overflow-y-auto max-h-[28rem]" tabIndex={0} role="region" aria-label="打卡及加分趨勢圖">
          <div className="grid grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:gap-3 text-xs font-semibold text-ink-600 sticky top-0 bg-white py-2">
            <span>{monthly ? '月份' : '日期'}</span><span className="min-w-0">打卡筆數（筆）</span><span className="min-w-0">加分（分）</span>
          </div>
          {rows.map(row => <div key={row.date} className="grid grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:gap-3 items-center py-2 border-t border-stone-100">
            <span className="text-xs tabular-nums text-ink-600">{row.date}</span>
            {bar(row.count, maxCount, 'bg-sage-600')}
            {bar(row.points, maxPoints, 'bg-amber-500')}
          </div>)}
        </div>
      )}
    </section>
  );
}
