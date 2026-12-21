import { useApp } from '../../context/AppContext.jsx';
import { groupedRoster } from '../../utils/roster.js';

export default function PendingList() {
  const { roster, selectedDate, checkins, quickCheckinFor } = useApp();
  const members = roster.map(({ name }) => name);
  const doneMembersSet = new Set(
    checkins.filter(record => record.date === selectedDate).map(record => record.member),
  );
  const pendingMembers = members.filter(member => !doneMembersSet.has(member));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-3 gap-y-1 items-center justify-between px-1">
        <h3 className="font-serif text-base font-bold text-ink-600 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span>尚未打卡名單（<span id="pending-list-count">{pendingMembers.length}</span>）</span>
        </h3>
        <span className="text-xs text-ink-400">點擊名字可快速帶入打卡</span>
      </div>

      <div id="pending-list" className="space-y-3 bg-white p-4 rounded-3xl zen-shadow border border-stone-200/60">
        {pendingMembers.length === 0 ? (
          <span className="text-sm text-sage-700 font-semibold py-1">🎉 全班班員皆已完成讀經！</span>
        ) : groupedRoster(roster).map(({ group, members: groupMemberList }) => {
          const pending = groupMemberList.filter(({ name }) => !doneMembersSet.has(name));
          if (!pending.length) return null;
          return (
            <section key={group}>
              <h4 className="mb-1.5 text-sm font-semibold text-sage-800">{group}</h4>
              <div className="flex flex-wrap gap-2">
                {pending.map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    data-checkin-member={name}
                    onClick={() => quickCheckinFor(name)}
                    className="px-3.5 py-2 rounded-xl bg-parchment hover:bg-sage-50 border border-stone-200 hover:border-sage-300 text-sm text-ink-900 font-medium transition active:scale-95"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
