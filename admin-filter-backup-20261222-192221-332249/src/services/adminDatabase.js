import { collection, doc, documentId, getCountFromServer, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore';
import { BONUS_COLLECTION, CHECKINS_COLLECTION } from './firebase.js';

export const PAGE_SIZE = 100;
export const SOURCES = [
  { key: 'checkins', label: '打卡紀錄', source: 'Firestore', dated: true, columns: [['date','日期'],['member','姓名'],['scripture','經典'],['reflection','心得'],['time','時間']] },
  { key: 'bonuses', label: '歷史加分紀錄', source: 'Firestore', dated: true, columns: [['date','日期'],['group','組別'],['member','姓名'],['taskId','項目'],['points','分數'],['revoked','撤銷']] },
  { key: 'localBonuses', label: '舊版本機加分', source: '目前瀏覽器（未合併至雲端）', dated: true, columns: [['date','日期'],['group','組別'],['member','姓名'],['taskId','項目'],['points','分數'],['revoked','撤銷']] },
  { key: 'roster', label: '班員名單', source: '程式預設名單', columns: [['group','組別'],['name','姓名']] },
  { key: 'ownApproval', label: '我的管理員核准', source: 'Firestore', columns: [['email','Gmail'],['approved','核准']] },
];

export function filterLocalRows(rows, source, filters) {
  if (!source.dated) return rows;
  return rows.filter(row => (!filters.start || row.date >= filters.start) && (!filters.end || row.date <= filters.end));
}

export function localPage(rows, source, filters, mode, cursor = 0) {
  const matching = filterLocalRows(rows, source, filters);
  if (mode === 'count') return { count: matching.length, rows: [], next: null };
  const offset = cursor ?? 0;
  const page = matching.slice(offset, offset + PAGE_SIZE);
  return { rows: page, next: offset + PAGE_SIZE < matching.length ? offset + PAGE_SIZE : null };
}

export async function readAdminDatabase({ db, uid, roster, bonusRecords }, key, filters, mode, cursor) {
  const source = SOURCES.find(item => item.key === key);
  if (!source) throw new Error('未知資料來源');
  if (key === 'roster') return localPage(roster.map((r, i) => ({ ...r, id: String(i + 1) })), source, filters, mode, cursor);
  if (key === 'localBonuses') return localPage(bonusRecords, source, filters, mode, cursor);
  if (!db || !uid) throw new Error('資料庫尚未連線');
  if (key === 'ownApproval') {
    const snap = await getDocFromServer(doc(db, 'adminApprovals', uid));
    const rows = snap.exists() ? [{ ...snap.data(), id: snap.id }] : [];
    return mode === 'count' ? { count: rows.length, rows: [], next: null } : { rows, next: null };
  }
  const ref = collection(db, ...(key === 'bonuses' ? BONUS_COLLECTION : CHECKINS_COLLECTION));
  const constraints = [];
  if (filters.start) constraints.push(where('date', '>=', filters.start));
  if (filters.end) constraints.push(where('date', '<=', filters.end));
  if (mode === 'count') return { count: (await getCountFromServer(query(ref, ...constraints))).data().count, rows: [], next: null };
  if (filters.start || filters.end) constraints.push(orderBy('date'));
  constraints.push(orderBy(documentId()));
  if (cursor) constraints.push(startAfter(cursor));
  constraints.push(limit(PAGE_SIZE));
  const snap = await getDocsFromServer(query(ref, ...constraints));
  return { rows: snap.docs.map(d => ({ ...d.data(), id: d.id })), next: snap.size === PAGE_SIZE ? snap.docs.at(-1) : null };
}
