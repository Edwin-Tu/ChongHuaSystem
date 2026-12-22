import { useApp } from '../context/AppContext.jsx';

export default function TimerCard() {
  const {
    timerDisplay, timerHint, timerToggleLabel, timerToggleClass, toggleTimer, resetTimer,
  } = useApp();

  return (
    <div className="timer-card bg-white rounded-3xl p-5 zen-shadow border border-stone-200/60">
      <div className="timer-layout flex flex-col justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-ink-900 text-base">五分鐘靜心讀經計時器</h2>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 text-ink-600">選用</span>
            </div>
            <p id="timer-hint" className="text-xs text-ink-600 mt-0.5">{timerHint}</p>
          </div>
        </div>

        <div className="timer-controls flex items-center justify-between gap-3 bg-parchment px-3 sm:px-4 py-2.5 rounded-2xl border border-stone-200/60">
          <span id="timer-display" className="font-serif text-2xl font-bold text-sage-800 tabular-nums tracking-wider">
            {timerDisplay}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              id="timer-toggle-btn"
              type="button"
              onClick={toggleTimer}
              className={timerToggleClass}
            >
              {timerToggleLabel}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              title="重設計時器"
              aria-label="重設計時器"
              className="p-2.5 sm:p-2 rounded-xl text-ink-600 hover:bg-stone-200/70 active:scale-95 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
