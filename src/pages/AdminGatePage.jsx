import { useApp } from '../context/AppContext.jsx';

// Paste the personal LINE add-friend URL here when available.
const LINE_CONTACT_URL = 'https://line.me/ti/p/iu3NI1NkLv';

export default function AdminGatePage() {
  const {
    STANDALONE, adminUser, adminApproved, adminApprovalState, adminLoginBusy,
    authAvailable, adminHistoryError, adminGoogleLogin, adminLogout,
    retryAdminHistory, switchTab,
  } = useApp();

  let title = '管理員登入';
  let message = '請使用 Google 帳號登入，通過人工身分驗證後才能使用管理功能。';

  if (STANDALONE) {
    title = '管理員登入';
    message = '本機練習模式不提供管理員登入，請使用 Firebase Hosting 網址。';
  } else if (!adminUser) {
    title = '管理員登入';
    message = authAvailable
      ? '請使用 Google 帳號登入，通過人工身分驗證後才能使用管理功能。'
      : '登入服務尚未連線，請稍後重新載入。';
  } else if (!adminApproved) {
    title = '尚未驗證身分';
    message = adminApprovalState === 'invalid'
      ? '請使用已驗證的 Gmail 帳號登入。'
      : adminApprovalState === 'error'
        ? '目前無法確認身分，請稍後重新登入。'
        : adminApprovalState === 'checking'
          ? '正在確認管理員權限…'
          : '前賢、點傳師好，請耐心等待管理員進行身分驗證。請透過下方聯絡資訊提供登入使用的 Gmail 與驗證識別碼（UID）；核准後即可使用管理功能。';
  } else {
    title = '管理員身分已驗證';
    message = adminHistoryError || '正在載入管理資料…';
  }

  const showGoogleButton = !adminUser && !STANDALONE;
  const showRetryButton = adminApproved && Boolean(adminHistoryError);
  const showLogoutButton = Boolean(adminUser);
  const showApprovalContact = !STANDALONE && Boolean(adminUser) && !adminApproved && adminApprovalState === 'pending';

  return (
    <section
      id="view-admin-gate"
      className="responsive-card max-w-lg mx-auto bg-white rounded-3xl p-6 zen-shadow border border-stone-200 space-y-4"
      aria-labelledby="admin-gate-title"
    >
      <h2 id="admin-gate-title" className="font-serif text-xl font-bold text-sage-800">{title}</h2>
      <p id="admin-gate-message" className="text-sm leading-relaxed text-ink-600" role="status">{message}</p>
      <div
        id="admin-identity"
        className={`${adminUser ? '' : 'hidden'} rounded-xl bg-parchment p-3 space-y-2 break-all text-sm`}
      >
        <p>Gmail：<strong id="admin-email">{adminUser?.email || ''}</strong></p>
        <p>驗證識別碼（UID）：<span id="admin-uid">{adminUser?.uid || ''}</span></p>
      </div>
      {showApprovalContact && (
        <div className="rounded-xl border border-sage-200 bg-sage-50 px-4 py-3 space-y-2 text-sm leading-relaxed text-ink-900" aria-label="管理員聯絡資訊">
          <h3 className="font-semibold text-sage-800">管理員聯絡資訊</h3>
          <p className="break-words">Gmail：<a href="mailto:hc1053203@gmail.com" className="font-medium text-sage-800 underline underline-offset-2">hc1053203@gmail.com</a></p>
          <p className="break-words">LINE ID： edwin-tu</p>
        </div>
      )}
      <button
        id="admin-google-btn"
        type="button"
        onClick={adminGoogleLogin}
        disabled={adminLoginBusy}
        className={`${showGoogleButton ? '' : 'hidden'} w-full bg-white border border-sage-200 text-sage-800 font-bold rounded-xl py-3 hover:bg-sage-50`}
      >
        使用 Google 登入
      </button>
      <button
        id="admin-retry-btn"
        type="button"
        onClick={retryAdminHistory}
        className={`${showRetryButton ? '' : 'hidden'} w-full bg-sage-700 text-white font-semibold rounded-xl py-3`}
      >
        重新載入管理資料
      </button>
      <button
        id="admin-gate-logout"
        type="button"
        onClick={adminLogout}
        className={`${showLogoutButton ? '' : 'hidden'} w-full border border-stone-200 rounded-xl py-3 text-ink-900`}
      >
        登出 Google 帳號
      </button>
      <button
        type="button"
        onClick={() => switchTab('checkin')}
        className="w-full rounded-xl bg-parchment p-3 font-medium text-ink-900"
      >
        返回班員打卡
      </button>
    </section>
  );
}
