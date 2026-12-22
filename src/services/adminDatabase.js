import { collection, documentId, getCountFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore';
import { BONUS_COLLECTION, CHECKINS_COLLECTION } from './firebase.js';

export const PAGE_SIZE = 100;
export const SOURCES = [
  { key: 'checkins', label: '打卡紀錄', source: 'Firestore', dated: true, columns: [['date','日期'],['member','姓名'],['scripture','經典'],['reflection','心得'],['time','時間']] },
  { key: 'bonuses', label: '歷史加分紀錄', source: 'Firestore', dated: true, columns: [['date','日期'],['group','組別'],['member','姓名'],['taskId','項目'],['points','分數'],['revoked','撤銷']] },
  { key: 'roster', label: '班員名單', source: '程式預設名單', columns: [['group','組別'],['name','姓名']] },
];

// The existing dashboard already normalizes this historical spelling.
const canonicalName = name => name === '曾顯堂' ? '曾顯棠' : name;
const nameVariants = name => canonicalName(name) === '曾顯棠' ? ['曾顯棠','曾顯堂'] : [name];

export function selectedNames(filters, roster) {
  const scope = filters.scope || 'all';
  if (scope === 'all') return null;
  if (scope === 'person') {
    const name = (filters.member || '').trim();
    if (!name) throw new Error('請輸入或選擇查詢姓名');
    return nameVariants(name);
  }
  if (scope === 'group') {
    if (!filters.group || !roster.some(row => row.group === filters.group)) throw new Error('請選擇有效組別');
    return [...new Set(roster.filter(row => row.group === filters.group).flatMap(row => nameVariants(row.name)))];
  }
  throw new Error('無效的查詢範圍');
}

export function filterLocalRows(rows, source, filters, roster) {
  const names = selectedNames(filters, roster);
  const matches = names == null ? null : new Set(names);
  return rows.filter(row => (source.key === 'roster' && filters.scope === 'group' ? row.group === filters.group : (!matches || matches.has(source.key === 'roster' ? row.name : row.member)))
    && (!source.dated || ((!filters.start || row.date >= filters.start) && (!filters.end || row.date <= filters.end))));
}

export function localPage(rows, source, filters, mode, cursor = 0, roster = rows) {
  const matching = filterLocalRows(rows, source, filters, roster);
  if (mode === 'count') return { count: matching.length, rows: [], next: null };
  const offset = cursor ?? 0;
  const page = matching.slice(offset, offset + PAGE_SIZE);
  return { rows: page, next: offset + PAGE_SIZE < matching.length ? offset + PAGE_SIZE : null };
}

// Keep compound queries beneath the Firestore DNF limits, including both date
// bounds and explicit document-ID ordering. Larger teams use disjoint batches.
export function memberBatches(names) {
  if (names == null) return [null];
  const unique = [...new Set(names)];
  return Array.from({length: Math.ceil(unique.length / 12)}, (_, index) => unique.slice(index * 12, (index + 1) * 12));
}

const utf8 = new TextEncoder();
function compareText(a, b) {
  const x = utf8.encode(String(a)), y = utf8.encode(String(b));
  for (let i = 0; i < Math.min(x.length,y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}
export function compareRows(a,b,dated) {
  return (dated ? compareText(a.date,b.date) : 0) || compareText(a.id,b.id);
}

export async function readAdminDatabase({ db, uid, roster }, key, filters, mode, cursor) {
  const source = SOURCES.find(item => item.key === key);
  if (!source) throw new Error('未知資料來源');
  if (filters.start && filters.end && filters.start > filters.end) throw new Error('結束日期不能早於開始日期');
  if (key === 'roster') return localPage(roster.map((r, i) => ({ ...r, id: String(i + 1) })), source, filters, mode, cursor, roster);
  if (!db || !uid) throw new Error('資料庫尚未連線');
  const ref = collection(db, ...(key === 'bonuses' ? BONUS_COLLECTION : CHECKINS_COLLECTION));
  const batches = memberBatches(selectedNames(filters, roster));
  const dated = Boolean(filters.start || filters.end);
  const conditions = members => {
    const constraints = [];
    if (members?.length === 1) constraints.push(where('member', '==', members[0]));
    else if (members?.length > 1) constraints.push(where('member', 'in', members));
    if (filters.start) constraints.push(where('date', '>=', filters.start));
    if (filters.end) constraints.push(where('date', '<=', filters.end));
    return constraints;
  };
  if (mode === 'count') {
    const totals = await Promise.all(batches.map(members => getCountFromServer(query(ref, ...conditions(members)))));
    return { count: totals.reduce((sum,snap) => sum + snap.data().count,0), rows: [], next: null };
  }

  // Fetch a page from each disjoint stream, then merge without losing or
  // re-reading buffered rows. Every result page is globally ordered and <=100.
  const streams = cursor?.streams ?? batches.map(members => ({ members, rows: [], after: null, exhausted: false }));
  const filled = await Promise.all(streams.map(async stream => {
    const remaining = PAGE_SIZE - stream.rows.length;
    if (stream.exhausted || remaining <= 0) return { ...stream, rows: [...stream.rows] };
    const constraints = conditions(stream.members);
    if (dated) constraints.push(orderBy('date'));
    constraints.push(orderBy(documentId()));
    if (stream.after) constraints.push(startAfter(stream.after));
    constraints.push(limit(remaining));
    const snap = await getDocsFromServer(query(ref, ...constraints));
    return { ...stream, rows: [...stream.rows, ...snap.docs.map(d => ({ ...d.data(), id: d.id }))], after: snap.docs.at(-1) || stream.after, exhausted: snap.size < remaining };
  }));
  const rows = [];
  while (rows.length < PAGE_SIZE) {
    let best = -1;
    for (let i = 0; i < filled.length; i++) if (filled[i].rows.length && (best < 0 || compareRows(filled[i].rows[0], filled[best].rows[0], dated) < 0)) best = i;
    if (best < 0) break;
    rows.push(filled[best].rows.shift());
  }
  const more = filled.some(stream => stream.rows.length || !stream.exhausted);
  return { rows, next: more ? { streams: filled } : null };
}
