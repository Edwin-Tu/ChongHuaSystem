import { GROUPS } from '../constants.js';
import { useApp } from '../context/AppContext.jsx';
import { groupedRoster } from '../utils/roster.js';

export default function MemberModal() {
  const {
    memberModalOpen, closeMemberModal, roster, newMemberGroup, setNewMemberGroup,
    newMemberName, setNewMemberName, addNewMember, removeMember, resetDefaultMembers,
  } = useApp();

  return (
    <div
      id="member-modal"
      className={`fixed inset-0 z-50 ${memberModalOpen ? 'flex' : 'hidden'} bg-ink-900/40 backdrop-blur-xs items-center justify-center p-4`}
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 modal-panel shadow-xl border border-stone-200 space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h3 className="font-serif text-lg font-bold text-sage-800">崇華班班員名單管理</h3>
          <button
            type="button"
            onClick={closeMemberModal}
            className="p-2 rounded-xl text-ink-400 hover:bg-stone-100 hover:text-ink-900"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-ink-600">微調名單後會自動同步給全班所有人的手機畫面。</p>

        <div className="flex flex-wrap gap-2">
          <select
            id="new-member-group"
            aria-label="新增班員的組別"
            value={newMemberGroup}
            onChange={event => setNewMemberGroup(event.target.value)}
            className="px-2 py-2 rounded-xl bg-parchment border border-stone-200 text-sm"
          >
            {GROUPS.map(group => <option key={group} value={group}>{group}</option>)}
          </select>
          <input
            type="text"
            id="new-member-name"
            maxLength={100}
            placeholder="輸入新班員姓名..."
            value={newMemberName}
            onChange={event => setNewMemberName(event.target.value)}
            className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl bg-parchment border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-sage-600"
          />
          <button
            type="button"
            onClick={addNewMember}
            className="shrink-0 px-4 py-2.5 rounded-xl bg-sage-700 hover:bg-sage-800 text-white text-sm font-medium transition"
          >
            新增
          </button>
        </div>

        <div id="modal-member-list" className="max-h-60 overflow-y-auto space-y-3 pt-2">
          {groupedRoster(roster).map(({ group, members }) => (
            <section key={group}>
              <h4 className="mb-1.5 text-sm font-semibold text-sage-800">{group}（{members.length} 人）</h4>
              <div className="flex flex-wrap gap-2">
                {members.map(({ name }) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-parchment border border-stone-200 text-sm text-ink-900 font-medium"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      data-remove-member={name}
                      title="移除班員"
                      onClick={() => removeMember(name)}
                      className="text-ink-400 hover:text-red-600 ml-0.5"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetDefaultMembers}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/70 text-xs font-medium transition"
          >
            恢復崇華班預設名單
          </button>
          <button
            type="button"
            onClick={closeMemberModal}
            className="px-5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-ink-900 text-sm font-medium transition"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
