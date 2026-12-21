"""Install Google sign-in, manual admin approval and restricted Firestore access.
No live Firebase change is made by this installer.
"""
import argparse
import json
from datetime import datetime
from pathlib import Path
import shutil

HEADER = '''      <!-- Manual administrator approval (admin-access-v1) -->
      <button id="admin-header-btn" onclick="switchTab('dashboard')" class="text-xs sm:text-sm px-3 py-2 rounded-xl bg-sage-50 text-sage-800 font-semibold border border-sage-200 shrink-0">管理員登入</button>
'''
GATE = '''    <section id="view-admin-gate" class="hidden max-w-lg mx-auto bg-white rounded-3xl p-6 zen-shadow border border-stone-200 space-y-4" aria-labelledby="admin-gate-title">
      <h2 id="admin-gate-title" class="font-serif text-xl font-bold text-sage-800">管理員登入</h2>
      <p id="admin-gate-message" class="text-sm leading-relaxed text-ink-600" role="status">請使用 Google 帳號登入，通過人工身分驗證後才能檢視。</p>
      <div id="admin-identity" class="hidden rounded-xl bg-parchment p-3 space-y-2 break-all text-sm">
        <p>Gmail：<strong id="admin-email"></strong></p>
        <p>驗證識別碼（UID）：<span id="admin-uid"></span></p>
      </div>
      <button id="admin-google-btn" onclick="adminGoogleLogin()" class="w-full bg-white border border-sage-200 text-sage-800 font-bold rounded-xl py-3 hover:bg-sage-50">使用 Google 登入</button>
      <button id="admin-retry-btn" onclick="retryAdminHistory()" class="hidden w-full bg-sage-700 text-white font-semibold rounded-xl py-3">重新載入管理資料</button>
      <button id="admin-gate-logout" onclick="adminLogout()" class="hidden w-full border border-stone-200 rounded-xl py-3 text-ink-900">登出 Google 帳號</button>
      <button onclick="switchTab('checkin')" class="w-full rounded-xl bg-parchment p-3 font-medium text-ink-900">返回班員打卡</button>
    </section>

'''
ADMIN_TOOLBAR = '''
      <div class="overview-card bg-white rounded-3xl p-4 zen-shadow border border-stone-200 flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0"><h2 class="font-serif font-bold text-lg text-sage-800">管理員檢視</h2><p id="admin-dashboard-email" class="text-xs text-ink-600 break-all"></p></div>
        <div class="flex flex-wrap gap-2"><button onclick="openMemberModal()" class="px-3 py-2 rounded-xl bg-sage-50 border border-sage-200 font-medium text-sage-800">班員名單管理</button><button onclick="adminLogout()" class="px-3 py-2 rounded-xl border border-stone-200 text-ink-900">登出</button></div>
      </div>
'''

AUTH_STATE = r'''
    // Authentication does not imply approval. Approval documents can only be
    // created by the project operator using the trusted Firebase console.
    let auth = null;
    let adminUser = null;
    let adminApproved = false;
    let adminApprovalState = 'checking';
    let adminApprovalUnsubscribe = null;
    let authGeneration = 0;
    let activeTab = 'checkin';
    let historyGeneration = 0;
    let checkinsUnsubscribe = null;
    let bonusUnsubscribe = null;
    let historyWeek = '';
    let adminCheckinsReady = false;
    let adminHistoryError = '';
    const sessionCheckins = new Set();
    let sessionBonuses = [];

    function clearAdminHistory() {
      historyGeneration++;
      if (checkinsUnsubscribe) checkinsUnsubscribe();
      if (bonusUnsubscribe) bonusUnsubscribe();
      checkinsUnsubscribe = bonusUnsubscribe = null;
      historyWeek = '';
      adminCheckinsReady = false;
      bonusReady = false;
      checkins = []; bonusRecords = [];
      bonusError = ''; adminHistoryError = '';
      for (const id of ['checked-in-list','pending-list','weekly-table-body','bonus-records','bonus-summary','bonus-groups']) {
        document.getElementById(id).innerHTML = '';
      }
      for (const id of ['checked-list-count','pending-list-count','badge-count','progress-label','progress-percent']) document.getElementById(id).textContent = '—';
      document.getElementById('progress-bar-fill').style.width = '0%';
      closeDeleteModal(); closeMemberModal();
    }

    function adminCanView() { return adminApproved && activeTab === 'dashboard'; }
    function currentGoogleGmail(user) {
      return user && user.emailVerified && /^[^@]+@gmail\.com$/i.test(user.email || '') && user.providerData.some(p => p.providerId === 'google.com');
    }
    function renderAdminGate() {
      const wanted = activeTab === 'dashboard';
      const header = document.getElementById('admin-header-btn');
      header.textContent = adminApproved ? '管理員檢視' : adminUser ? '等待驗證' : '管理員登入';
      document.getElementById('view-checkin').classList.toggle('hidden', wanted);
      document.getElementById('view-admin-gate').classList.toggle('hidden', !wanted || (adminApproved && adminCheckinsReady && bonusReady && !adminHistoryError));
      document.getElementById('view-dashboard').classList.toggle('hidden', !wanted || !adminApproved || !adminCheckinsReady || !bonusReady || !!adminHistoryError);
      const gateTitle = document.getElementById('admin-gate-title');
      const message = document.getElementById('admin-gate-message');
      const identity = document.getElementById('admin-identity');
      identity.classList.toggle('hidden', !adminUser);
      document.getElementById('admin-email').textContent = adminUser?.email || '';
      document.getElementById('admin-uid').textContent = adminUser?.uid || '';
      document.getElementById('admin-dashboard-email').textContent = adminApproved ? adminUser?.email || '' : '';
      document.getElementById('admin-google-btn').classList.toggle('hidden', !!adminUser || standalone);
      document.getElementById('admin-gate-logout').classList.toggle('hidden', !adminUser);
      document.getElementById('admin-retry-btn').classList.toggle('hidden', !adminApproved || !adminHistoryError);
      if (standalone) { gateTitle.textContent = '管理員登入'; message.textContent = '本機練習模式不提供管理員登入，請使用 Firebase Hosting 網址。'; }
      else if (!adminUser) { gateTitle.textContent = '管理員登入'; message.textContent = auth ? '請使用 Google 帳號登入，通過人工身分驗證後才能檢視。' : '登入服務尚未連線，請稍後重新載入。'; }
      else if (!adminApproved) {
        gateTitle.textContent = '尚未驗證身分';
        message.textContent = adminApprovalState === 'invalid' ? '請使用已驗證的 Gmail 帳號登入。' : adminApprovalState === 'error' ? '目前無法確認身分，請稍後重新登入。' : adminApprovalState === 'checking' ? '正在確認管理員權限…' : 'Google 登入成功。請將 Gmail 與 UID 提供給負責人進行人工驗證；尚未核准前無法讀取班級歷史資料。';
      } else {
        gateTitle.textContent = '管理員身分已驗證';
        message.textContent = adminHistoryError || '正在載入管理資料…';
        if (wanted && !adminHistoryError) startAdminHistory();
        if (wanted && adminCheckinsReady && bonusReady && !adminHistoryError) renderDashboard();
      }
    }

    function observeAdminIdentity(user) {
      const generation = ++authGeneration;
      if (adminApprovalUnsubscribe) adminApprovalUnsubscribe();
      adminApprovalUnsubscribe = null;
      adminUser = user; adminApproved = false; adminApprovalState = 'checking';
      clearAdminHistory();
      if (!currentGoogleGmail(user)) { adminApprovalState = user ? 'invalid' : 'signed-out'; renderAdminGate(); return; }
      adminApprovalUnsubscribe = onSnapshot(doc(db, 'adminApprovals', user.uid), {includeMetadataChanges:true}, snap => {
        if (generation !== authGeneration) return;
        const data = snap.exists() ? snap.data() : null;
        const approved = !snap.metadata.fromCache && data?.approved === true && data?.email === user.email;
        if (!approved && adminApproved) clearAdminHistory();
        adminApproved = approved;
        adminApprovalState = snap.metadata.fromCache ? 'checking' : approved ? 'approved' : 'pending';
        renderAdminGate();
      }, () => {
        if (generation !== authGeneration) return;
        adminApproved = false; adminApprovalState = 'error'; clearAdminHistory(); renderAdminGate();
      });
      renderAdminGate();
    }

    window.adminGoogleLogin = async function() {
      if (!auth || standalone) { showToast('請使用正式網站登入。'); return; }
      const button = document.getElementById('admin-google-btn');
      button.disabled = true;
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({prompt:'select_account'});
        await signInWithPopup(auth, provider);
      } catch (error) {
        showToast(error.code === 'auth/operation-not-allowed' ? '尚未啟用 Google 登入，請管理員設定 Firebase Authentication。' : error.code === 'auth/unauthorized-domain' ? '此網址尚未獲 Firebase 登入授權。' : '登入尚未成功，請稍後重試。');
      } finally { button.disabled = false; }
    };
    window.adminLogout = async function() {
      if (!auth) return;
      ++authGeneration;
      if (adminApprovalUnsubscribe) adminApprovalUnsubscribe();
      adminApprovalUnsubscribe = null;
      adminApproved = false; clearAdminHistory(); renderAdminGate();
      try { await signOut(auth); switchTab('checkin'); }
      catch (error) { showToast('登出未完成，請重新整理後再試。'); }
    };
    window.retryAdminHistory = function() { if (adminCanView()) { clearAdminHistory(); renderAdminGate(); } };

    function historyFailure(error) {
      clearAdminHistory();
      adminHistoryError = error.code === 'permission-denied' ? '權限不足或規則尚未更新，請確認管理員核准狀態與 Firestore 規則。' : '管理資料讀取失敗，請檢查連線或每日配額。';
      renderAdminGate();
    }
    function startAdminHistory() {
      if (!adminCanView() || !db || adminHistoryError) return;
      refreshAdminCheckins();
      if (bonusUnsubscribe) return;
      const generation = historyGeneration;
      bonusUnsubscribe = onSnapshot(bonusCollection(), {includeMetadataChanges:true}, snap => {
        if (!adminCanView() || generation !== historyGeneration || snap.metadata.fromCache) return;
        bonusRecords = snap.docs.map(d => ({...d.data(), id:d.id})).filter(validBonus);
        bonusReady = true; renderAdminGate();
      }, error => { if (adminCanView() && generation === historyGeneration) historyFailure(error); });
    }
    function refreshAdminCheckins() {
      if (!adminCanView() || !db) return;
      const dates = getWeekDates(selectedDate);
      const start = dates[0].dateStr, end = dates[6].dateStr;
      if (historyWeek === start && checkinsUnsubscribe) return;
      if (checkinsUnsubscribe) checkinsUnsubscribe();
      historyWeek = start; adminCheckinsReady = false; checkins = [];
      const generation = historyGeneration;
      const ref = query(collection(db, 'artifacts', appId, 'public', 'data', 'checkins'), where('date','>=',start), where('date','<=',end));
      checkinsUnsubscribe = onSnapshot(ref, {includeMetadataChanges:true}, snap => {
        if (!adminCanView() || generation !== historyGeneration || historyWeek !== start || snap.metadata.fromCache) return;
        checkins = snap.docs.map(d => {
          const data = d.data();
          return {...data, id:d.id, member:data.member === '曾顯堂' ? '曾顯棠' : data.member};
        }).sort((a,b) => (a.timestamp || 0) - (b.timestamp || 0));
        adminCheckinsReady = true; renderAdminGate();
      }, error => { if (adminCanView() && generation === historyGeneration && historyWeek === start) historyFailure(error); });
    }
'''

ROSTER_ONLY = r'''    function attachCloudListeners() {
      // The public check-in page reads only this single roster document.
      const membersDoc = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'members');
      onSnapshot(membersDoc, {includeMetadataChanges:true}, snap => {
        if (snap.metadata.fromCache) return;
        const saved = snap.exists() ? snap.data().list : null;
        roster = isGroupedRoster(saved) ? saved : [...DEFAULT_ROSTER];
        isCloudConnected = true; updateSyncStatusUI('online'); showCloudStatus('');
        renderAllViews();
      }, error => {
        isCloudConnected = false; updateSyncStatusUI('error');
        showCloudStatus('無法讀取班員名單，請確認連線及資料庫配額。');
        renderAllViews();
      });
    }

'''

TAB = r'''    window.switchTab = function(tabName) {
      const target = tabName === 'checkin' ? 'checkin' : 'dashboard';
      if (target === 'checkin' && activeTab !== 'checkin') clearAdminHistory();
      activeTab = target;
      document.getElementById('tab-btn-checkin').setAttribute('aria-current', target === 'checkin' ? 'page' : 'false');
      renderAdminGate();
      renderMemberDropdown();
    };

'''

RULE_AUTH = '''    function verifiedGoogleGmail() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email is string
        && request.auth.token.email.matches('[^@]+@gmail[.]com')
        && request.auth.token.firebase.sign_in_provider == 'google.com';
    }

    function isApprovedAdmin() {
      return verifiedGoogleGmail()
        && exists(/databases/$(database)/documents/adminApprovals/$(request.auth.uid))
        && get(/databases/$(database)/documents/adminApprovals/$(request.auth.uid)).data.approved == true
        && get(/databases/$(database)/documents/adminApprovals/$(request.auth.uid)).data.email == request.auth.token.email;
    }

    // Only a trusted Firebase project operator may create approval documents.
    // A signed-in candidate can view only their own approval status.
    match /adminApprovals/{uid} {
      allow get: if verifiedGoogleGmail() && request.auth.uid == uid;
      allow list, create, update, delete: if false;
    }

'''

def transform_html(source):
    if 'admin-access-v1' in source:
        raise ValueError('Admin access already installed.')
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Missing or ambiguous HTML anchor: ' + old[:100])
        source = source.replace(old, new, 1)
    def region(start, end, new):
        nonlocal source
        if source.count(start) != 1 or source.count(end) != 1:
            raise ValueError('Missing or ambiguous HTML region: ' + start)
        a = source.index(start); b = source.index(end,a)
        source = source[:a] + new + source[b:]
    region('      <!-- Member Management Button -->', '    </div>\n\n    <!-- Navigation Tabs -->', HEADER)
    region('        <button id="tab-btn-dashboard"', '      </nav>', '        <span id="badge-count" class="hidden" aria-hidden="true"></span>\n')
    replace('    <!-- ==================== TAB 2: 打卡總覽與檢視 ==================== -->', GATE + '    <!-- ==================== TAB 2: 打卡總覽與檢視 ==================== -->')
    replace('    <section id="view-dashboard" class="page-grid dashboard-grid hidden">', '    <section id="view-dashboard" class="page-grid dashboard-grid hidden">' + ADMIN_TOOLBAR)
    replace('collection, runTransaction } from', 'collection, runTransaction, query, where } from')
    replace('    // ==================== CONSTANTS & DEFAULT DATA', '    import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, setPersistence, browserSessionPersistence } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";\n\n    // ==================== CONSTANTS & DEFAULT DATA')
    replace('    // ==================== OPTIONAL BONUS TASKS', AUTH_STATE + '\n    // ==================== OPTIONAL BONUS TASKS')
    region('    function attachBonusListener() {', '    function renderBonusForm() {', '')
    replace('      const entries = activeBonuses().filter(r => r.member === member && r.date === date);', '      const entries = sessionBonuses.filter(r => r.member === member && r.date === date);\n      const publicReady = standalone || isCloudConnected;')
    replace("bonusError || (!bonusReady ? '加分資料連線中…' : !member ? '請先選擇您的姓名。' : `${member}｜所選日期加分：${bonusSum(entries)} 分`)", "!publicReady ? '班員名單連線中…' : !member ? '請先選擇您的姓名。' : `${member}｜本次操作已登記：${bonusSum(entries)} 分（非歷史總分）`")
    replace('const disabled = !bonusReady || !member', 'const disabled = !publicReady || !member')
    replace('if (!task || !member || !bonusReady || bonusBusy', 'if (!task || !member || (!standalone && !isCloudConnected) || bonusBusy')
    replace('if (task.daily && activeBonuses().some(', 'if (task.daily && sessionBonuses.some(')
    replace('          if (task.daily) {\n            await runTransaction', '          if (task.daily && adminApproved) {\n            await runTransaction')
    replace('bonusRecords = [...bonusRecords.filter(r => r.id !== id), {...data, id}];', 'sessionBonuses = [...sessionBonuses.filter(r => r.id !== id), {...data, id}];')
    replace("error.message === 'already-recorded' ? '這項任務已登記' : '加分未儲存，請確認連線或資料庫規則。'", "error.message === 'already-recorded' ? '這項任務已登記' : error.code === 'permission-denied' && task.daily ? '未能登記：可能今日已完成，或權限不足。請詢問管理員。' : '加分未儲存，請確認連線或資料庫規則。'")
    replace('    function renderBonusDashboard() {', '    function renderBonusDashboard() {\n      if (!adminCanView() || !adminCheckinsReady || !bonusReady) return;')
    replace('    async function revokeBonus(id) {', '    async function revokeBonus(id) {\n      if (!adminCanView()) return;')
    replace("bonusRecords = bonusRecords.map(r => r.id === id ? {...r, revoked:true} : r);", "bonusRecords = bonusRecords.map(r => r.id === id ? {...r, revoked:true} : r);\n        sessionBonuses = sessionBonuses.filter(r => r.id !== id);")
    replace('        attachCloudListeners();\n        attachBonusListener();', '''        attachCloudListeners();
        try {
          auth = getAuth(app);
          await setPersistence(auth, browserSessionPersistence);
          onAuthStateChanged(auth, observeAdminIdentity);
        } catch (authError) { auth = null; console.error('Auth init error:', authError.code); }
        renderAdminGate();''')
    replace("        updateSyncStatusUI('offline');\n        return;", "        updateSyncStatusUI('offline');\n        renderAdminGate();\n        return;")
    region('    function attachCloudListeners() {', '    function isGroupedRoster(list) {', ROSTER_ONLY)
    replace("      const existing = checkins.find(c => c.date === todayStr && c.member === name);", "      const existing = sessionCheckins.has(`${todayStr}_${encodeURIComponent(name)}`);")
    replace('✓ 今日已完成打卡（可更新內容）', '✓ 本次操作已完成今日打卡')
    replace('    function renderDashboard() {', '    function renderDashboard() {\n      if (!adminCanView() || !adminCheckinsReady || !bonusReady) return;')
    replace('    function renderWeeklyMatrix() {', '    function renderWeeklyMatrix() {\n      if (!adminCanView() || !adminCheckinsReady || !bonusReady) return;')
    region('    window.switchTab = function(tabName) {', '    window.selectScripture = function(name) {', TAB)
    replace('    window.quickCheckinFor = function(name) {', '    window.quickCheckinFor = function(name) {\n      if (!adminCanView()) return;')
    replace('      const docId = existing?.id ?? `${todayStr}_${encodeURIComponent(name)}`;', '      const docId = `${todayStr}_${encodeURIComponent(name)}`;\n      if (!adminApproved && sessionCheckins.has(docId)) { showToast(\'本次操作已完成打卡，無需重複送出。\'); return; }')
    replace('        // Clear reflection field for next entry and switch to overview', '        sessionCheckins.add(docId);\n        updateSelectedMemberHint();\n        // Keep members on the check-in page after successful writes')
    replace("        switchTab('dashboard');\n      } catch (err)", "        switchTab('checkin');\n      } catch (err)")
    replace("'打卡未儲存，請確認資料符合 Firestore 規則。'", "'未能登記：可能今日已打卡，或權限不足。如需修改請聯絡管理員。'")
    replace('    window.openDeleteModal = function(id, memberName) {', '    window.openDeleteModal = function(id, memberName) {\n      if (!adminCanView()) return;')
    replace('if (!pendingDeleteId || !canWrite()) return;', 'if (!adminCanView() || !pendingDeleteId || !canWrite()) return;')
    replace('    window.openMemberModal = function() {', '    window.openMemberModal = function() {\n      if (!adminCanView()) return;')
    replace('      if (!canWrite()) return false;', '      if (!adminCanView() || !canWrite()) return false;')
    for name in ['copyLineReport','exportCSV']:
        replace(f'    window.{name} = function() {{', f'    window.{name} = function() {{\n      if (!adminCanView() || !adminCheckinsReady || !bonusReady) return;')
    for name in ['handleDateChange','shiftSelectedDate','resetToToday']:
        start = source.index(f'    window.{name} = function(')
        end = source.index('\n    };', start)
        section = source[start:end]
        if section.count('      renderDashboard();') != 1:
            raise ValueError('Date handler anchor mismatch: ' + name)
        section = section.replace('      renderDashboard();', '      refreshAdminCheckins();\n      renderAdminGate();')
        source = source[:start] + section + source[end:]
    return source

def transform_rules(source):
    if 'function isApprovedAdmin()' in source:
        raise ValueError('Admin rules already installed.')
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Missing or ambiguous rules anchor: ' + old[:100])
        source = source.replace(old, new, 1)
    replace('    function validCheckin(data) {', RULE_AUTH + '    function validCheckin(data) {')
    replace('    // This class intentionally permits access without authentication.', '    // Public class members can submit new records, not retrieve or change historical records.')
    replace('      allow read, delete: if true;\n      allow create, update: if validCheckin(request.resource.data)\n        && checkinId.matches(request.resource.data.date + \'_.+\');', '''      allow read, delete: if isApprovedAdmin();
      allow create: if validCheckin(request.resource.data)
        && checkinId.matches(request.resource.data.date + '_.+');
      allow update: if isApprovedAdmin() && validCheckin(request.resource.data)
        && checkinId.matches(request.resource.data.date + '_.+');''')
    replace("      allow create, update: if request.resource.data.keys().hasAll(['list', 'updatedAt'])", "      allow create, update: if isApprovedAdmin() && request.resource.data.keys().hasAll(['list', 'updatedAt'])")
    replace('      allow get, list: if true;', '      allow get, list: if isApprovedAdmin();')
    replace('      allow update: if validBonus(request.resource.data)', '      allow update: if isApprovedAdmin() && validBonus(request.resource.data)')
    replace('    // Existing unauthenticated class check-in and roster rules remain unchanged.', '    // Public create-only submissions; approved Google Gmail admins control historical data.')
    replace('      // Compatibility with the existing no-login workflow. These rules restrict\n      // record content, not the identity of the person submitting it.', '      // Public create-only submissions; anonymous members cannot read or modify existing records.')
    return source

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', nargs='?', default=r'C:\WorkPlace\ChongHuaSystem')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    root = Path(args.project).resolve()
    paths = [root/'public/index.html',root/'firestore.rules',root/'firebase.json']
    raw = [p.read_bytes() for p in paths]
    html, rules, config = (b.decode('utf-8-sig').replace('\r\n','\n') for b in raw)
    configuration = json.loads(config)
    configuration.setdefault('firestore', {})['rules'] = 'firestore.rules'
    updated = [transform_html(html), transform_rules(rules), json.dumps(configuration, ensure_ascii=False, indent=2)+'\n']
    if args.check:
        print('Anchor validation passed. No files changed.')
        return
    stamp = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    # Validate all transforms before writing; never upload backup files to Hosting.
    for path, original in zip(paths,raw):
        backup = root / (path.name + '.pre-admin-' + stamp + '.bak')
        backup.write_bytes(original)
    for path, old, content in zip(paths,raw,updated):
        if b'\r\n' in old: content = content.replace('\n','\r\n')
        tmp = path.with_name(path.name + '.admin.tmp')
        tmp.write_bytes(content.encode('utf-8'))
        tmp.replace(path)
        print('Updated:', path)
    print('Not deployed. Enable Google provider, validate rules and deploy hosting + rules together.')

if __name__ == '__main__':
    main()
