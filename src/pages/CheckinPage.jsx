import { useRef } from 'react';
import { GROUPS, SCRIPTURES } from '../constants.js';
import { useApp } from '../context/AppContext.jsx';
import TimerCard from '../components/TimerCard.jsx';
import BonusPanel from '../components/BonusPanel.jsx';

export default function CheckinPage({ hidden = false }) {
  const {
    effectiveGroup, effectiveMember, groupMembers, setSelectedGroup,
    setSelectedMember, hasSessionCheckin, scriptureInput, setScriptureInput,
    reflectionInput, setReflectionInput, submitCheckin, submitting,
    switchTab,
  } = useApp();
  const scriptureRef = useRef(null);
  // Keep the visible selection valid even before the roster sync effect runs.
  const validGroup = GROUPS.includes(effectiveGroup) ? effectiveGroup : '';
  const memberPlaceholder = !validGroup
    ? '請先選組別'
    : groupMembers.length === 0
      ? '本組尚無班員'
      : '請選擇姓名';

  const handleGroupChange = (event) => {
    // Changing the group always clears the prior selection to prevent misattribution.
    setSelectedGroup(event.target.value);
    setSelectedMember('');
  };

  const handleSelectScripture = (name) => {
    setScriptureInput(name);
    requestAnimationFrame(() => {
      const input = scriptureRef.current;
      if (!input) return;
      input.focus();
      const len = name.length;
      input.setSelectionRange(len, len);
    });
  };

  return (
    <section id="view-checkin" className={`page-grid checkin-grid${hidden ? ' hidden' : ''}`}>
      {/* Administrator access notice (react-admin-notice-v1) */}
      <aside className="col-span-full rounded-xl border border-sage-200 bg-sage-50 px-3 py-2 text-xs sm:text-sm leading-relaxed text-sage-800">
        因應系統需求調整，敬請需要檢視歷史紀錄的前賢、點傳師，使用
        <button type="button" onClick={() => switchTab('dashboard')} className="font-semibold underline underline-offset-2">管理員登入</button>。
      </aside>

      {/* 5-Minute Mindfulness Timer Card */}
      <TimerCard />

      {/* Check-in Form Card */}
      <div className="form-card responsive-card bg-white rounded-3xl p-6 zen-shadow border border-stone-200/60 space-y-5">
        <div className="border-b border-stone-100 pb-3 flex flex-wrap gap-2 items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-sage-800">填寫今日讀經紀錄</h2>
          <span id="today-form-badge" className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full font-medium border border-amber-200/50">今日打卡</span>
        </div>

        {/* Step 1: Group and member (linked-group-member-v1) */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-2">
              <label htmlFor="member-group-select" className="block text-sm font-semibold text-ink-900">1. 選擇組別</label>
              <select
                id="member-group-select"
                value={validGroup}
                onChange={handleGroupChange}
                className="w-full min-w-0 px-2 sm:px-4 py-3.5 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-base font-medium focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white transition"
              >
                <option value="">請選擇組別</option>
                {GROUPS.map(group => <option key={group} value={group}>{group}</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-2">
              <label htmlFor="member-select" className="block text-sm font-semibold text-ink-900">選擇姓名</label>
              <select
                id="member-select"
                value={effectiveMember}
                onChange={event => setSelectedMember(event.target.value)}
                disabled={groupMembers.length === 0}
                className="w-full min-w-0 px-2 sm:px-4 py-3.5 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-base font-medium focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white disabled:opacity-60 transition"
              >
                <option value="">{memberPlaceholder}</option>
                {groupMembers.map(({ name }) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>
          <span
            id="member-status-hint"
            className={`text-xs text-sage-700 font-medium${hasSessionCheckin ? '' : ' hidden'}`}
          >
            ✓ 本次操作已完成今日打卡
          </span>
        </div>

        {/* Step 2: Scripture Selection (Free Input + Quick Tags) */}
        <div className="space-y-2.5">
          <label htmlFor="scripture-input" className="block text-sm font-semibold text-ink-900">2. 今日閱讀經典（可自由輸入書名、章節或頁數）</label>
          <input
            ref={scriptureRef}
            type="text"
            id="scripture-input"
            maxLength={300}
            value={scriptureInput}
            onChange={event => setScriptureInput(event.target.value)}
            placeholder="例如：《道德經》第8章、《性理題釋》...（可直接打字輸入）"
            className="w-full px-4 py-3.5 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-base font-medium focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white transition"
          />
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-xs text-ink-400 mr-1">崇華班常用快選：</span>
            <div id="scripture-tags" className="flex flex-wrap gap-2">
              {SCRIPTURES.map(name => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleSelectScripture(name)}
                  className="px-3 py-1.5 rounded-xl bg-sage-50 hover:bg-sage-100 active:scale-95 text-sage-800 border border-sage-200/70 text-xs sm:text-sm font-medium transition"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 3: Reflection / Quote */}
        <div className="space-y-2">
          <div className="flex flex-wrap gap-x-3 gap-y-1 items-center justify-between">
            <label htmlFor="reflection-input" className="block text-sm font-semibold text-ink-900">
              3. 今日一句話心得 / 經文摘錄 <span className="text-xs font-normal text-ink-400">（選填）</span>
            </label>
            <span id="char-count" className="text-xs text-ink-400 tabular-nums">{reflectionInput.length} / 120</span>
          </div>
          <textarea
            id="reflection-input"
            rows="2"
            maxLength={120}
            value={reflectionInput}
            onChange={event => setReflectionInput(event.target.value)}
            placeholder="寫下一句最有感的經文，或今日生活體悟（精簡一句話即可）..."
            className="w-full px-4 py-3 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white transition resize-none"
          />
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            id="submit-checkin-btn"
            type="button"
            onClick={submitCheckin}
            disabled={submitting}
            className={`w-full py-4 px-6 rounded-2xl bg-sage-700 hover:bg-sage-800 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-sage-700/20 transition flex items-center justify-center gap-2${submitting ? ' opacity-70' : ''}`}
          >
            <span>✨ 完成今日讀經打卡</span>
          </button>
        </div>

        {/* Optional bonus tasks: original check-in stays unchanged */}
        <BonusPanel />
      </div>
    </section>
  );
}
