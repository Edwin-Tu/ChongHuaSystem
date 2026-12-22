import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import AdminDatabasePage from './AdminDatabasePage.jsx';

export default function AdminToolsPage() {
  const { adminUser, adminLogout, switchTab, queryAdminDatabase, roster } = useApp();
  const [tool, setTool] = useState('');
  if (tool === 'database') return <AdminDatabasePage readSource={queryAdminDatabase} roster={roster} onBack={() => setTool('')}/>;
  return (
    <section className="responsive-card max-w-2xl mx-auto bg-white rounded-3xl p-6 zen-shadow border border-stone-200 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div><h2 className="font-serif text-xl font-bold text-sage-800">管理員功能</h2>
          <p className="text-xs text-sage-700 break-all">✓ 身分已驗證　{adminUser?.email}</p></div>
        <button type="button" onClick={adminLogout} className="px-3 py-2 rounded-xl border border-stone-200">登出</button>
      </div>
      <div><label htmlFor="admin-tool-select" className="text-sm font-medium block mb-2">管理功能</label>
        <select id="admin-tool-select" value={tool} onChange={event => setTool(event.target.value)} className="w-full rounded-xl border border-stone-200 bg-parchment px-3 py-3 text-base sm:text-sm">
          <option value="">請選擇功能</option>
          <option value="database">資料庫查詢</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => switchTab('dashboard')} className="px-4 py-2 rounded-xl bg-parchment border border-stone-200">紀錄檢視</button>
      </div>
    </section>
  );
}
