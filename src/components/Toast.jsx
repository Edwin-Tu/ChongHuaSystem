import { useApp } from '../context/AppContext.jsx';

export default function Toast() {
  const { toastVisible, toastMessage, toastKind } = useApp();

  return (
    <div
      id="toast"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 transform ${
        toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      } w-[92%] max-w-sm`}
    >
      <div className={`${toastKind === 'success' ? 'bg-emerald-700' : 'bg-sage-800'} text-white px-5 py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2.5 text-base font-semibold text-center`}>
        {toastKind === 'success' && <svg className="w-5 h-5 text-amber-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
        </svg>}
        <span id="toast-message">{toastVisible ? toastMessage : ''}</span>
      </div>
    </div>
  );
}
