import { useState } from 'react';
import AdminDatabasePage from './AdminDatabasePage.jsx';
import { SOURCES, localPage } from '../services/adminDatabase.js';

// Mock fixtures; never import the real roster or initialize Firebase for this preview.
const members = Array.from({length: 90}, (_,i) => ({ id: `member-${i+1}`, name: `測試班員 ${i+1}`, group: `第${Math.floor(i/12)+1}組` }));
const today = new Date();
const demoDate = i => { const date = new Date(today); date.setDate(date.getDate() - i); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; };
const checkins = Array.from({length: 243}, (_,i) => ({ id:`mock-checkin-${i+1}`, date:demoDate(Math.floor(i/6)), member:members[i%90].name, scripture:'《論語》', reflection:'本機測試心得', time:'08:30', timestamp:today.getTime() }));
const bonuses = Array.from({length: 24}, (_,i) => ({ id:`mock-bonus-${i+1}`, date:demoDate(i), group:members[i].group, member:members[i].name, taskId:'scripture', points:5, revoked:i===3 }));
const fixtures = { checkins, bonuses, localBonuses:bonuses.slice(0,3), roster:members, ownApproval:[{id:'demo-uid',email:'preview@example.invalid',approved:true}] };
const readSource = async (key, filters, mode, cursor) => localPage(fixtures[key] || [], SOURCES.find(s => s.key === key), filters, mode, cursor);

export default function AdminDatabasePreview() {
  const [open, setOpen] = useState(true);
  return <main className="page-shell mx-auto px-4 py-6">
    {open ? <AdminDatabasePage preview readSource={readSource} onBack={() => setOpen(false)}/> : <section className="max-w-2xl mx-auto bg-white p-6 rounded-3xl border border-stone-200 space-y-4"><h1 className="font-serif text-xl font-bold text-sage-800">管理員功能（本機預覽）</h1><label className="block text-sm">管理功能<select value="" className="block w-full border rounded-xl p-3 mt-2" onChange={e => {if (e.target.value === 'database') setOpen(true);}}><option value="">請選擇功能</option><option value="database">資料庫查詢</option></select></label><p className="text-sm text-ink-600">僅使用測試資料，未登入正式系統。</p></section>}
  </main>;
}
