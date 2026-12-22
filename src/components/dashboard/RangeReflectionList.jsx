import { useApp } from '../../context/AppContext.jsx';
import { formatDisplayDate } from '../../utils/date.js';
import MobileListPager, { useMobileListPage } from './MobileListPager.jsx';

// Reflections are part of the already-loaded check-in records for the selected range.
export default function RangeReflectionList({ records }) {
  const { roster } = useApp();
  const memberGroupMap = new Map(roster.map(member => [member.name, member.group]));
  const reflections = records
    .filter(item => typeof item.reflection === 'string' && item.reflection.trim())
    .sort((a, b) => b.date.localeCompare(a.date) || (b.timestamp || 0) - (a.timestamp || 0));
  const pagination = useMobileListPage(reflections);

  return (
    <section id="range-reflection-section" className="responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-4">
      <div className="flex flex-wrap gap-x-3 gap-y-1 items-center justify-between">
        <h3 className="font-serif text-base font-bold text-sage-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span>心得紀錄（<span id="range-reflection-count">{reflections.length}</span>）</span>
        </h3>
        <span className="text-xs text-ink-400">依日期由新到舊排列</span>
      </div>

      {reflections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-200 p-6 text-center space-y-1">
          <p className="text-sm font-medium text-ink-600">查詢範圍內尚無心得紀錄</p>
          <p className="text-xs text-ink-400">心得為選填欄位，有填寫的打卡紀錄才會列出。</p>
        </div>
      ) : (
        <><MobileListPager {...pagination}/><div id="range-reflection-list" className="mobile-record-list space-y-2.5 max-h-[32rem] overflow-y-auto pr-1">
          {pagination.rows.map(item => (
            <article key={item.id} className="rounded-2xl border border-stone-200/80 bg-parchment/40 p-4 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-lg bg-white text-sage-800 border border-sage-200/70 text-xs font-semibold whitespace-nowrap">
                  {formatDisplayDate(item.date)}
                </span>
                <strong className="text-ink-900 text-base break-words">{item.member}</strong>
                <span className="px-2 py-0.5 rounded-lg bg-white text-ink-600 border border-stone-200 text-xs font-medium">
                  {memberGroupMap.get(item.member) || '—'}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-sage-50 text-sage-800 border border-sage-200/70 text-xs font-semibold max-w-full break-words">
                  {item.scripture}
                </span>
              </div>
              <p className="text-sm sm:text-base text-ink-900 leading-relaxed break-words whitespace-pre-wrap">
                「{item.reflection.trim()}」
              </p>
            </article>
          ))}
        </div><MobileListPager {...pagination}/></>
      )}
    </section>
  );
}
