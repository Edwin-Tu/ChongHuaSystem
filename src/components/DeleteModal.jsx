import { useApp } from '../context/AppContext.jsx';

export default function DeleteModal() {
  const { deleteTarget, closeDeleteModal, confirmDeleteRecord } = useApp();

  return (
    <div
      id="delete-modal"
      className={`fixed inset-0 z-50 ${deleteTarget ? 'flex' : 'hidden'} bg-ink-900/40 backdrop-blur-xs items-center justify-center p-4`}
    >
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 modal-panel shadow-xl border border-stone-200 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <div>
            <h3 className="font-serif text-base font-bold text-ink-900">刪除誤打紀錄</h3>
            <p id="delete-modal-desc" className="text-xs text-ink-600 mt-0.5">
              {deleteTarget
                ? `確定要刪除「${deleteTarget.member}」的這筆打卡紀錄嗎？`
                : '確定要刪除這筆打卡紀錄嗎？'}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeDeleteModal}
            className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-ink-900 text-sm font-medium transition"
          >
            取消
          </button>
          <button
            type="button"
            onClick={confirmDeleteRecord}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
          >
            確定刪除
          </button>
        </div>
      </div>
    </div>
  );
}
