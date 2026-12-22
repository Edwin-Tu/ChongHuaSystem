import { useState, useRef, useEffect } from 'react';
import { PAGE_SIZE, SOURCES } from '../services/adminDatabase.js';
import useSmallScreen from '../utils/useSmallScreen.js';

const button = 'min-h-[2.5rem] px-4 py-2.5 rounded-xl text-sm font-semibold border border-sage-200 text-sage-800 bg-white disabled:opacity-40 disabled:cursor-not-allowed';
const primary = 'min-h-[2.5rem] px-4 py-2.5 rounded-xl text-sm font-semibold bg-sage-700 text-white disabled:opacity-40 disabled:cursor-not-allowed';
const input = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-base sm:text-sm';
function display(value) {
  if (value == null) return '—';
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
function errorMessage(error) {
  if (error.code === 'permission-denied') return '權限不足；請確認管理員核准及 Firestore 安全規則。';
  if (error.code === 'resource-exhausted') return '讀取配額已達上限。';
  if (error.code === 'failed-precondition') return '查詢索引尚未建立或仍在建置中。請確認 Firestore 的 member + date 複合索引。';
  return `查詢失敗：${error.message || error.code || '請稍後再試'}`;
}

export default function AdminDatabasePage({ readSource, onBack, roster = [], preview = false }) {
  const mobile = useSmallScreen();
  const [selected, setSelected] = useState(['checkins']);
  const [filters, setFilters] = useState({ start: '', end: '', scope: 'all', group: '', member: '' });
  const [personChoice, setPersonChoice] = useState('');
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('');
  const [applied, setApplied] = useState(null);
  const requestRef = useRef(0);
  useEffect(() => () => { requestRef.current += 1; }, []);
  const groups = [...new Set(roster.map(person => person.group))];
  const invalidDates = !!(filters.start && filters.end && filters.start > filters.end);
  const invalidScope = (filters.scope === 'group' && !filters.group) || (filters.scope === 'person' && !filters.member.trim());
  const invalid = invalidDates || invalidScope;
  const clear = () => { requestRef.current += 1; setResults({}); setMode(''); setApplied(null); setBusy(false); };
  const toggle = key => { clear(); setSelected(old => old.includes(key) ? old.filter(k => k !== key) : [...old, key]); };
  const changeDate = (key, value) => { clear(); setFilters(old => ({ ...old, [key]: value })); };
  const changeScope = scope => { clear(); setPersonChoice(''); setFilters(old => ({ ...old, scope, group: '', member: '' })); };
  const changePerson = choice => { clear(); setPersonChoice(choice); setFilters(old => ({ ...old, member: choice === '__historical__' ? '' : choice })); };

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
    <div className="bg-white border border-stone-200 rounded-3xl p-4 sm:p-5 zen-shadow space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap"><h3 className="font-semibold text-sage-800">查詢項目</h3><div className="flex gap-2"><button type="button" className={button} onClick={() => {clear();setSelected(SOURCES.map(s => s.key));}}>全選</button><button type="button" className={button} onClick={() => {clear();setSelected([]);}}>取消全選</button></div></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{SOURCES.map(source => <label key={source.key} className={`rounded-xl border p-3 flex items-start gap-3 cursor-pointer ${selected.includes(source.key) ? 'border-sage-400 bg-sage-50' : 'border-stone-200'}`}><input type="checkbox" className="mt-1 accent-sage-700" checked={selected.includes(source.key)} onChange={() => toggle(source.key)}/><span><span className="block font-semibold text-sage-800">{source.label}</span><span className="text-xs text-ink-600">{source.source}</span></span></label>)}</div>
      <fieldset className="space-y-3 border-t border-stone-100 pt-4">
        <legend className="font-semibold text-sage-800 px-1">指定查詢對象</legend>
        <div className="grid grid-cols-2 min-[360px]:grid-cols-3 gap-2">{[['all','所有人'],['group','組別'],['person','個人']].map(([value,label]) => <label key={value} className={`flex items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm cursor-pointer whitespace-nowrap ${filters.scope === value ? 'border-sage-400 bg-sage-50 font-semibold text-sage-800' : 'border-stone-200'}`}><input type="radio" name="database-scope" value={value} checked={filters.scope === value} onChange={() => changeScope(value)} className="accent-sage-700"/>{label}</label>)}</div>
        {filters.scope === 'group' && <label className="block text-sm">選擇組別<select className={input} value={filters.group} onChange={e => changeDate('group',e.target.value)}><option value="">請選擇組別</option>{groups.map(group => <option key={group} value={group}>{group}</option>)}</select></label>}
        {filters.scope === 'person' && <><label className="block text-sm">選擇班員<select className={input} value={personChoice} onChange={e => changePerson(e.target.value)}><option value="">請選擇班員</option>{groups.map(group => <optgroup key={group} label={group}>{roster.filter(p => p.group === group).map((p,index) => <option key={`${p.name}-${index}`} value={p.name}>{p.name}</option>)}</optgroup>)}<option value="__historical__">其他／歷史班員（手動輸入）</option></select></label>{personChoice === '__historical__' && <label className="block text-sm">歷史班員姓名<input className={input} value={filters.member} onChange={e => changeDate('member',e.target.value)} placeholder="輸入完整姓名" maxLength={100}/></label>}</>}
        <p className="text-xs text-ink-600">組別以現行班員名單為準；已離班或不在名單內的歷史班員，可使用個人姓名或所有人查詢。</p>
      </fieldset>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-sm">開始日期（選填）<input className={input} type="date" value={filters.start} onChange={e => changeDate('start', e.target.value)} /></label><label className="text-sm">結束日期（選填）<input className={input} type="date" value={filters.end} onChange={e => changeDate('end', e.target.value)} /></label></div>
      <p className="text-xs text-ink-600">日期留空代表不限期間；日期條件只套用打卡及加分記錄。每頁最多 {PAGE_SIZE} 筆，翻頁才繼續讀取。</p>
      {invalidDates && <p role="alert" className="text-sm text-red-700">結束日期不能早於開始日期。</p>}
      {invalidScope && <p role="alert" className="text-sm text-red-700">請先選擇組別或班員姓名。</p>}
      <div className="admin-database-actions flex flex-wrap gap-2"><button type="button" className={primary} disabled={!selected.length || invalid || busy} onClick={() => run('rows')}>查詢明細</button><button type="button" className={button} disabled={!selected.length || invalid || busy} onClick={() => run('count')}>只統計筆數</button><button type="button" className={button} onClick={() => {clear();setPersonChoice('');setFilters({start:'',end:'',scope:'all',group:'',member:''});}}>重設篩選及結果</button></div>
      <p className="text-xs text-ink-600">雲端查詢會消耗 Firestore 配額；只統計筆數可減少完整文件讀取。不同來源的數量不應相加為全班資料量。</p>
    </div>
    {applied && <p className="text-sm text-ink-600" role="status">查詢對象：{applied.scope === 'group' ? applied.group : applied.scope === 'person' ? applied.member : '所有人'}｜期間：{applied.start || '不限'} ～ {applied.end || '不限'}</p>}
    {!mode && <div className="rounded-2xl border border-stone-200 bg-white text-center p-8 text-sm text-ink-600">尚未查詢，請選擇項目後按下查詢。</div>}
    {SOURCES.filter(s => results[s.key]).map(source => { const result = results[source.key]; return <article key={source.key} className="bg-white border border-stone-200 rounded-3xl p-4 sm:p-5 zen-shadow min-w-0 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2"><h3 className="font-semibold text-sage-800">{source.label} <span className="text-xs font-normal text-ink-600">{source.source}</span></h3>{mode === 'count' && result.count != null && <span className="text-2xl font-bold text-sage-800 tabular-nums">{result.count.toLocaleString()} <span className="text-sm font-normal">筆</span></span>}</div>
      {result.loading && <p role="status" className="text-sm text-ink-600">查詢中…</p>}
      {result.error && <p role="alert" className="text-sm text-red-700 break-words">{result.error}</p>}
      {mode === 'rows' && result.rows && <><p className="text-xs text-ink-600">第 {result.page} 頁・本頁 {result.rows.length} 筆</p>{result.rows.length ? (mobile ? <div className="space-y-3">{result.rows.map((row,index) => <article key={`${row.id}-${index}`} className="rounded-xl border border-stone-200 p-3 space-y-2"><h4 className="font-semibold text-sage-800 break-words">{display(row.member ?? row.name)}</h4><dl className="admin-mobile-fields">{source.columns.filter(([key]) => key !== "member" && key !== "name").map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{display(row[key])}</dd></div>)}</dl><details><summary className="cursor-pointer text-sm font-medium text-sage-700 min-h-[2.75rem] py-3">查看完整文件</summary><pre className="whitespace-pre-wrap break-all text-xs pb-2">{JSON.stringify(row,null,2)}</pre></details></article>)}</div> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`${source.label}查詢結果，可橫向捲動`}><table className={`w-full ${source.columns.length >= 4 ? 'min-w-[48rem]' : ''} text-sm border-collapse text-left`}><thead className="bg-sage-50 text-sage-800"><tr>{source.columns.map(([key,label]) => <th key={key} className="p-3 whitespace-nowrap">{label}</th>)}<th className="p-3 whitespace-nowrap">完整文件</th></tr></thead><tbody>{result.rows.map((row,index) => <tr className="border-b border-stone-100 align-top" key={`${row.id}-${index}`}>{source.columns.map(([key]) => <td key={key} className={`p-3 align-top ${key === 'reflection' ? 'min-w-[14rem] max-w-xs whitespace-normal break-words' : key === 'scripture' ? 'min-w-[8rem] max-w-[16rem] whitespace-normal break-words' : 'whitespace-nowrap'}`}>{display(row[key])}</td>)}<td className="p-3 align-top whitespace-normal"><details><summary className="cursor-pointer text-sage-700">查看欄位</summary><pre className="whitespace-pre-wrap break-all text-xs max-w-[16rem] mt-2">{JSON.stringify(row,null,2)}</pre></details></td></tr>)}</tbody></table></div>) : <p className="text-sm text-ink-600">無符合資料。</p>}<div className="flex flex-wrap justify-end gap-2"><button type="button" className={button} disabled={busy || result.loading || !result.back} onClick={() => setResults(old => ({ ...old, [source.key]: result.back }))}>上一頁</button><button type="button" className={button} disabled={busy || result.loading || result.next == null} onClick={() => nextPage(source.key)}>下一頁</button></div></>}
    </article>; })}
  </section>;
}
