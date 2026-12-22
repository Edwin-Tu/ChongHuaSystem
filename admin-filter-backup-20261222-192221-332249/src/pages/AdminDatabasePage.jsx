import { useState, useRef, useEffect } from 'react';
import { PAGE_SIZE, SOURCES } from '../services/adminDatabase.js';

const button = 'px-4 py-2.5 rounded-xl text-sm font-semibold border border-sage-200 text-sage-800 bg-white disabled:opacity-40 disabled:cursor-not-allowed';
const primary = 'px-4 py-2.5 rounded-xl text-sm font-semibold bg-sage-700 text-white disabled:opacity-40 disabled:cursor-not-allowed';
const input = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm';
function display(value) {
  if (value == null) return '—';
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
function errorMessage(error) {
  if (error.code === 'permission-denied') return '權限不足；請確認管理員核准及 Firestore 安全規則。';
  if (error.code === 'resource-exhausted') return '讀取配額已達上限。';
  return `查詢失敗：${error.message || error.code || '請稍後再試'}`;
}

export default function AdminDatabasePage({ readSource, onBack, preview = false }) {
  const [selected, setSelected] = useState(['checkins']);
  const [filters, setFilters] = useState({ start: '', end: '' });
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('');
  const [applied, setApplied] = useState(null);
  const requestRef = useRef(0);
  useEffect(() => () => { requestRef.current += 1; }, []);
  const invalid = !!(filters.start && filters.end && filters.start > filters.end);
  const clear = () => { requestRef.current += 1; setResults({}); setMode(''); setApplied(null); setBusy(false); };
  const toggle = key => { clear(); setSelected(old => old.includes(key) ? old.filter(k => k !== key) : [...old, key]); };
  const changeDate = (key, value) => { clear(); setFilters(old => ({ ...old, [key]: value })); };

  async function run(nextMode) {
    if (!selected.length || invalid || busy) return;
    const token = ++requestRef.current;
    const snapshot = { ...filters };
    setBusy(true); setMode(nextMode); setApplied(snapshot);
    setResults(Object.fromEntries(selected.map(key => [key, { loading: true }])));
    await Promise.all(selected.map(async key => {
      let result;
      try { result = { ...await readSource(key, snapshot, nextMode, null), page: 1 }; }
      catch (error) { result = { error: errorMessage(error) }; }
      if (requestRef.current === token) setResults(old => ({ ...old, [key]: result }));
    }));
    if (requestRef.current === token) setBusy(false);
  }

  async function nextPage(key) {
    const previous = results[key];
    if (!previous || previous.next == null || previous.loading || busy) return;
    const token = requestRef.current;
    setResults(old => ({ ...old, [key]: { ...previous, loading: true } }));
    try {
      const result = await readSource(key, applied, 'rows', previous.next);
      if (requestRef.current === token) setResults(old => ({ ...old, [key]: { ...result, page: previous.page + 1, back: { ...previous, loading: false, error: undefined } } }));
    } catch (error) {
      if (requestRef.current === token) setResults(old => ({ ...old, [key]: { ...previous, loading: false, error: errorMessage(error) } }));
    }
  }

  return <section className="space-y-5" id="admin-database-page">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-serif text-2xl font-bold text-sage-800">資料庫查詢</h2><p className="text-sm text-ink-600 mt-1">選擇資料來源，可查詢不限期間的明細或只統計筆數。</p></div>
      <button type="button" className={button} onClick={onBack}>返回管理員功能</button>
    </div>
    {preview && <p role="status" className="rounded-xl bg-amber-50 text-amber-900 border border-amber-200 p-3 text-sm">本機畫面預覽：僅使用虛構測試資料，不會登入或連線 Firebase。</p>}
    <div className="bg-white border border-stone-200 rounded-3xl p-5 zen-shadow space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap"><h3 className="font-semibold text-sage-800">查詢項目</h3><div className="flex gap-2"><button type="button" className={button} onClick={() => {clear();setSelected(SOURCES.map(s => s.key));}}>全選</button><button type="button" className={button} onClick={() => {clear();setSelected([]);}}>取消全選</button></div></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{SOURCES.map(source => <label key={source.key} className={`rounded-xl border p-3 flex items-start gap-3 cursor-pointer ${selected.includes(source.key) ? 'border-sage-400 bg-sage-50' : 'border-stone-200'}`}><input type="checkbox" className="mt-1 accent-sage-700" checked={selected.includes(source.key)} onChange={() => toggle(source.key)}/><span><span className="block font-semibold text-sage-800">{source.label}</span><span className="text-xs text-ink-600">{source.source}</span></span></label>)}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-sm">開始日期（選填）<input className={input} type="date" value={filters.start} onChange={e => changeDate('start', e.target.value)} /></label><label className="text-sm">結束日期（選填）<input className={input} type="date" value={filters.end} onChange={e => changeDate('end', e.target.value)} /></label></div>
      <p className="text-xs text-ink-600">日期留空代表不限期間；日期條件只套用打卡及加分記錄。每頁最多 {PAGE_SIZE} 筆，翻頁才繼續讀取。</p>
      {invalid && <p role="alert" className="text-sm text-red-700">結束日期不能早於開始日期。</p>}
      <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={!selected.length || invalid || busy} onClick={() => run('rows')}>查詢明細</button><button type="button" className={button} disabled={!selected.length || invalid || busy} onClick={() => run('count')}>只統計筆數</button><button type="button" className={button} onClick={() => {clear();setFilters({start:'',end:''});}}>清除日期及結果</button></div>
      <p className="text-xs text-ink-600">雲端查詢會消耗 Firestore 配額；只統計筆數可減少完整文件讀取。不同來源的數量不應相加為全班資料量。</p>
    </div>
    {!mode && <div className="rounded-2xl border border-stone-200 bg-white text-center p-8 text-sm text-ink-600">尚未查詢，請選擇項目後按下查詢。</div>}
    {SOURCES.filter(s => results[s.key]).map(source => { const result = results[source.key]; return <article key={source.key} className="bg-white border border-stone-200 rounded-3xl p-4 sm:p-5 zen-shadow min-w-0 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2"><h3 className="font-semibold text-sage-800">{source.label} <span className="text-xs font-normal text-ink-600">{source.source}</span></h3>{mode === 'count' && result.count != null && <span className="text-2xl font-bold text-sage-800 tabular-nums">{result.count.toLocaleString()} <span className="text-sm font-normal">筆</span></span>}</div>
      {result.loading && <p role="status" className="text-sm text-ink-600">查詢中…</p>}
      {result.error && <p role="alert" className="text-sm text-red-700 break-words">{result.error}</p>}
      {mode === 'rows' && result.rows && <><p className="text-xs text-ink-600">第 {result.page} 頁・本頁 {result.rows.length} 筆</p>{result.rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm border-collapse text-left whitespace-nowrap"><thead className="bg-sage-50 text-sage-800"><tr>{source.columns.map(([key,label]) => <th key={key} className="p-3">{label}</th>)}<th className="p-3">完整文件</th></tr></thead><tbody>{result.rows.map((row,index) => <tr className="border-b border-stone-100 align-top" key={`${row.id}-${index}`}>{source.columns.map(([key]) => <td key={key} className="p-3 max-w-xs whitespace-normal break-words">{display(row[key])}</td>)}<td className="p-3"><details><summary className="cursor-pointer text-sage-700">查看欄位</summary><pre className="whitespace-pre-wrap break-all text-xs max-w-xs mt-2">{JSON.stringify(row,null,2)}</pre></details></td></tr>)}</tbody></table></div> : <p className="text-sm text-ink-600">無符合資料。</p>}<div className="flex justify-end gap-2"><button type="button" className={button} disabled={busy || result.loading || !result.back} onClick={() => setResults(old => ({ ...old, [source.key]: result.back }))}>上一頁</button><button type="button" className={button} disabled={busy || result.loading || result.next == null} onClick={() => nextPage(source.key)}>下一頁</button></div></>}
    </article>; })}
  </section>;
}
