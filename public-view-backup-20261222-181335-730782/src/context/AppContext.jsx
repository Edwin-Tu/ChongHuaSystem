import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection, deleteDoc, doc, getDocsFromServer, onSnapshot, query, runTransaction, setDoc, where,
} from 'firebase/firestore';
import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut,
} from 'firebase/auth';
import * as Tone from 'tone';
import { BONUS_TASKS, DEFAULT_ROSTER, GROUPS, SCRIPTURES } from '../constants.js';
import {
  formatDisplayDate, getCurrentTimeStr, getTodayStr, getWeekDates,
} from '../utils/date.js';
import {
  bonusDailyId, bonusSum, bonusTask, validBonus,
} from '../utils/bonus.js';
import { isGroupedRoster } from '../utils/roster.js';
import { buildLineReport, buildWeeklyCsvRows, rowsToCsv } from '../utils/reports.js';
import {
  BONUS_COLLECTION, CHECKINS_COLLECTION, MEMBERS_DOC, initFirebaseServices,
} from '../services/firebase.js';

const STANDALONE = location.protocol === 'file:';
const AppContext = createContext(null);

function useStateWithRef(initialValue) {
  const [value, setValue] = useState(initialValue);
  const ref = useRef(value);
  const set = useCallback((next) => {
    const resolved = typeof next === 'function' ? next(ref.current) : next;
    ref.current = resolved;
    setValue(resolved);
  }, []);
  return [value, set, ref];
}

function currentGoogleGmail(user) {
  return user && user.emailVerified && /^[^@]+@gmail\.com$/i.test(user.email || '')
    && user.providerData.some(p => p.providerId === 'google.com');
}

const checkinsCollection = db => collection(db, ...CHECKINS_COLLECTION);
const bonusesCollection = db => collection(db, ...BONUS_COLLECTION);
const membersDoc = db => doc(db, ...MEMBERS_DOC);
const checkinDoc = (db, id) => doc(db, ...CHECKINS_COLLECTION, id);
const bonusDoc = (db, id) => doc(db, ...BONUS_COLLECTION, id);

export function AppProvider({ children }) {
  // ==================== DATA STATE ====================
  const [roster, setRoster, rosterRef] = useStateWithRef([...DEFAULT_ROSTER]);
  const [checkins, setCheckins, checkinsRef] = useStateWithRef([]);
  const [bonusRecords, setBonusRecords, bonusRecordsRef] = useStateWithRef([]);
  const [bonusReady, setBonusReady, bonusReadyRef] = useStateWithRef(STANDALONE);
  const [adminCheckinsReady, setAdminCheckinsReady, adminCheckinsReadyRef] = useStateWithRef(false);
  const [adminHistoryError, setAdminHistoryError, adminHistoryErrorRef] = useStateWithRef('');
  const [bonusError, setBonusError] = useStateWithRef('');
  const [isCloudConnected, setIsCloudConnected, isCloudConnectedRef] = useStateWithRef(false);
  const [syncMode, setSyncMode] = useState(STANDALONE ? 'offline' : 'connecting');
  const [cloudStatusMessage, setCloudStatusMessage] = useState('');
  const [sessionBonuses, setSessionBonuses, sessionBonusesRef] = useStateWithRef([]);
  const [sessionCheckins, setSessionCheckins, sessionCheckinsRef] = useStateWithRef(() => new Set());
  const [bonusBusy, setBonusBusy, bonusBusyRef] = useStateWithRef(false);

  // ==================== AUTH / ADMIN STATE ====================
  const [adminUser, setAdminUser, adminUserRef] = useStateWithRef(null);
  const [adminApproved, setAdminApproved, adminApprovedRef] = useStateWithRef(false);
  const [adminApprovalState, setAdminApprovalState] = useStateWithRef('checking');
  const [adminLoginBusy, setAdminLoginBusy] = useState(false);
  const [authAvailable, setAuthAvailable] = useState(false);
  const [activeTab, setActiveTab, activeTabRef] = useStateWithRef('checkin');
  const [adminSection, setAdminSection, adminSectionRef] = useStateWithRef('view');
  const [selectedDate, setSelectedDate, selectedDateRef] = useStateWithRef(getTodayStr);
  const [viewGroupFilter, setViewGroupFilterState] = useState('');
  const [viewMemberFilter, setViewMemberFilterState] = useState('');
  const [viewStartDate, setViewStartDateState, viewStartDateRef] = useStateWithRef(getTodayStr);
  const [viewEndDate, setViewEndDateState, viewEndDateRef] = useStateWithRef(getTodayStr);
  const [adminCheckinsLoading, setAdminCheckinsLoading] = useState(false);

  const dbRef = useRef(null);
  const authRef = useRef(null);
  const authGenerationRef = useRef(0);
  const historyGenerationRef = useRef(0);
  const adminApprovalUnsubRef = useRef(null);

  // ==================== CHECK-IN FORM STATE ====================
  const [selectedGroup, setSelectedGroup, selectedGroupRef] = useStateWithRef('');
  const [selectedMember, setSelectedMember, selectedMemberRef] = useStateWithRef('');
  const [scriptureInput, setScriptureInput, scriptureInputRef] = useStateWithRef('');
  const [reflectionInput, setReflectionInput, reflectionInputRef] = useStateWithRef('');
  const [bonusDate, setBonusDate, bonusDateRef] = useStateWithRef(getTodayStr);
  const [submitting, setSubmitting, submittingRef] = useStateWithRef(false);

  // ==================== MODAL / UI STATE ====================
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget, deleteTargetRef] = useStateWithRef(null);
  const [newMemberGroup, setNewMemberGroup, newMemberGroupRef] = useStateWithRef(GROUPS[0]);
  const [newMemberName, setNewMemberName, newMemberNameRef] = useStateWithRef('');
  const [toastMessage, setToastMessage] = useState('操作成功');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimeoutRef = useRef(null);

  // ==================== TIMER STATE ====================
  const [timerSeconds, setTimerSeconds, timerSecondsRef] = useStateWithRef(300);
  const [timerStatus, setTimerStatus, timerStatusRef] = useStateWithRef('idle');
  const timerIntervalRef = useRef(null);

  // ==================== DERIVED FORM STATE ====================
  const todayStr = getTodayStr();
  const headerDate = useMemo(() => formatDisplayDate(todayStr), []); // eslint-disable-line react-hooks/exhaustive-deps
  const selectedMemberEntry = roster.find(member => member.name === selectedMember);
  const effectiveGroup = selectedMemberEntry
    ? selectedMemberEntry.group
    : (GROUPS.includes(selectedGroup) ? selectedGroup : '');
  const effectiveMember = selectedMemberEntry && selectedMemberEntry.group === effectiveGroup
    ? selectedMember
    : '';
  const effectiveMemberRef = useRef(effectiveMember);
  effectiveMemberRef.current = effectiveMember;
  const groupMembers = GROUPS.includes(effectiveGroup)
    ? roster.filter(member => member.group === effectiveGroup)
    : [];
  const hasSessionCheckin = Boolean(
    effectiveMember && sessionCheckins.has(`${todayStr}_${encodeURIComponent(effectiveMember)}`),
  );
  const publicBonusReady = STANDALONE || isCloudConnected;
  const bonusEntries = sessionBonuses.filter(
    record => record.member === effectiveMember && record.date === bonusDate,
  );
  const bonusStatus = !publicBonusReady
    ? '班員名單連線中…'
    : !effectiveMember
      ? '請先選擇您的姓名。'
      : `${effectiveMember}｜本次操作已登記：${bonusSum(bonusEntries)} 分（非歷史總分）`;

  // ==================== TOAST ====================
  const showToast = useCallback((message) => {
    setToastMessage(message);
    setToastVisible(true);
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastVisible(false), 2800);
  }, []);

  useEffect(() => () => clearTimeout(toastTimeoutRef.current), []);

  // ==================== ADMIN HISTORY (Firestore subscriptions) ====================
  const adminCanView = useCallback(
    () => adminApprovedRef.current && activeTabRef.current === 'dashboard',
    [adminApprovedRef, activeTabRef],
  );

  const clearAdminHistory = useCallback(() => {
    historyGenerationRef.current += 1;
    setAdminCheckinsReady(false);
    setAdminCheckinsLoading(false);
    setBonusReady(false);
    setCheckins([]);
    setBonusRecords([]);
    setBonusError('');
    setAdminHistoryError('');
    setDeleteTarget(null);
    setMemberModalOpen(false);
  }, [
    setAdminCheckinsReady, setBonusReady, setCheckins, setBonusRecords,
    setBonusError, setAdminHistoryError, setDeleteTarget,
  ]);

  const historyFailure = useCallback((error) => {
    clearAdminHistory();
    setAdminHistoryError(error.code === 'permission-denied'
      ? '權限不足或規則尚未更新，請確認管理員核准狀態與 Firestore 規則。'
      : '管理資料讀取失敗，請檢查連線或每日配額。');
  }, [clearAdminHistory, setAdminHistoryError]);

  // Explicit, server-only read of BOTH collections for the selected date range.
  // Generation invalidation prevents results from an old query appearing after logout,
  // changing filters, or leaving the administrator page.
  const queryAdminHistory = useCallback(async () => {
    const db = dbRef.current;
    if (!adminCanView() || !db) return;
    const section = adminSectionRef.current;
    const week = getWeekDates(selectedDateRef.current);
    const start = section === 'view' ? viewStartDateRef.current : week[0].dateStr;
    const end = section === 'view' ? viewEndDateRef.current : week[6].dateStr;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) {
      showToast('請選擇有效的日期範圍');
      return;
    }
    clearAdminHistory();
    const generation = historyGenerationRef.current;
    setAdminCheckinsLoading(true);
    const rangeQuery = ref => query(ref, where('date', '>=', start), where('date', '<=', end));
    try {
      const [checkinSnap, bonusSnap] = await Promise.all([
        getDocsFromServer(rangeQuery(checkinsCollection(db))),
        getDocsFromServer(rangeQuery(bonusesCollection(db))),
      ]);
      if (!adminCanView() || generation !== historyGenerationRef.current) return;
      setCheckins(checkinSnap.docs.map(d => {
        const data = d.data();
        return { ...data, id: d.id, member: data.member === '曾顯堂' ? '曾顯棠' : data.member };
      }).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)));
      setBonusRecords(bonusSnap.docs.map(d => ({ ...d.data(), id: d.id })).filter(validBonus));
      setAdminCheckinsReady(true);
      setBonusReady(true);
      setAdminCheckinsLoading(false);
    } catch (error) {
      if (adminCanView() && generation === historyGenerationRef.current) historyFailure(error);
    }
  }, [adminCanView, adminSectionRef, selectedDateRef, viewStartDateRef, viewEndDateRef,
    clearAdminHistory, historyFailure, showToast, setCheckins, setBonusRecords,
    setAdminCheckinsReady, setBonusReady]);

  // ==================== ADMIN AUTH ACTIONS ====================
  const switchTab = useCallback((tabName) => {
    const target = tabName === 'checkin' ? 'checkin' : 'dashboard';
    if (target === 'checkin' && activeTabRef.current !== 'checkin') clearAdminHistory();
    setActiveTab(target);
  }, [activeTabRef, clearAdminHistory, setActiveTab]);

  const observeAdminIdentity = useCallback((user) => {
    const generation = ++authGenerationRef.current;
    if (adminApprovalUnsubRef.current) adminApprovalUnsubRef.current();
    adminApprovalUnsubRef.current = null;
    setAdminUser(user);
    setAdminApproved(false);
    setAdminApprovalState('checking');
    clearAdminHistory();
    if (!currentGoogleGmail(user)) {
      setAdminApprovalState(user ? 'invalid' : 'signed-out');
      return;
    }
    const db = dbRef.current;
    adminApprovalUnsubRef.current = onSnapshot(
      doc(db, 'adminApprovals', user.uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (generation !== authGenerationRef.current) return;
        const data = snap.exists() ? snap.data() : null;
        const approved = !snap.metadata.fromCache && data?.approved === true && data?.email === user.email;
        if (!approved && adminApprovedRef.current) clearAdminHistory();
        setAdminApproved(approved);
        setAdminApprovalState(snap.metadata.fromCache ? 'checking' : approved ? 'approved' : 'pending');
      },
      () => {
        if (generation !== authGenerationRef.current) return;
        setAdminApproved(false);
        setAdminApprovalState('error');
        clearAdminHistory();
      },
    );
  }, [
    adminApprovedRef, clearAdminHistory, setAdminUser, setAdminApproved, setAdminApprovalState,
  ]);

  const adminGoogleLogin = useCallback(async () => {
    const auth = authRef.current;
    if (!auth || STANDALONE) {
      showToast('請使用正式網站登入。');
      return;
    }
    setAdminLoginBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      showToast(error.code === 'auth/operation-not-allowed'
        ? '尚未啟用 Google 登入，請管理員設定 Firebase Authentication。'
        : error.code === 'auth/unauthorized-domain'
          ? '此網址尚未獲 Firebase 登入授權。'
          : '登入尚未成功，請稍後重試。');
    } finally {
      setAdminLoginBusy(false);
    }
  }, [showToast]);

  const adminLogout = useCallback(async () => {
    const auth = authRef.current;
    if (!auth) return;
    authGenerationRef.current += 1;
    if (adminApprovalUnsubRef.current) adminApprovalUnsubRef.current();
    adminApprovalUnsubRef.current = null;
    setAdminApproved(false);
    setAdminSection('view');
    setViewGroupFilterState('');
    setViewMemberFilterState('');
    const today = getTodayStr();
    setViewStartDateState(today);
    setViewEndDateState(today);
    clearAdminHistory();
    try {
      await signOut(auth);
      switchTab('checkin');
    } catch (error) {
      showToast('登出未完成，請重新整理後再試。');
    }
  }, [
    clearAdminHistory, setAdminApproved, setAdminSection, setViewEndDateState,
    setViewStartDateState, setViewGroupFilterState, showToast, switchTab,
  ]);

  const retryAdminHistory = queryAdminHistory;

  // ==================== FIREBASE INITIALIZATION ====================
  useEffect(() => {
    let cancelled = false;
    let rosterUnsub = null;
    let authUnsub = null;

    if (STANDALONE) {
      setSyncMode('offline');
      return undefined;
    }

    const init = async () => {
      try {
        const { db, auth } = await initFirebaseServices();
        if (cancelled) return;
        dbRef.current = db;
        authRef.current = auth;

        rosterUnsub = onSnapshot(membersDoc(db), { includeMetadataChanges: true }, (snap) => {
          if (cancelled || snap.metadata.fromCache) return;
          const saved = snap.exists() ? snap.data().list : null;
          setRoster(isGroupedRoster(saved) ? saved : [...DEFAULT_ROSTER]);
          setIsCloudConnected(true);
          setSyncMode('online');
          setCloudStatusMessage('');
        }, () => {
          if (cancelled) return;
          setIsCloudConnected(false);
          setSyncMode('error');
          setCloudStatusMessage('無法讀取班員名單，請確認連線及資料庫配額。');
        });

        if (auth) {
          setAuthAvailable(true);
          authUnsub = onAuthStateChanged(auth, (user) => {
            if (!cancelled) observeAdminIdentity(user);
          });
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Firebase init error:', error);
        setBonusError('無法連接加分資料，請確認 Firebase Hosting 設定。');
        setSyncMode('error');
        setCloudStatusMessage('無法載入 Firebase 設定，請確認網址與 Hosting 專案。');
      }
    };
    init();

    return () => {
      cancelled = true;
      if (rosterUnsub) rosterUnsub();
      if (authUnsub) authUnsub();
      if (adminApprovalUnsubRef.current) adminApprovalUnsubRef.current();
      historyGenerationRef.current += 1;
    };
  }, [
    observeAdminIdentity, setBonusError, setIsCloudConnected, setRoster,
  ]);

  // Editing controls never queries Firestore. Old results are cleared immediately.
  const handleDateChange = useCallback((newDate) => {
    if (!newDate || newDate === selectedDateRef.current) return;
    clearAdminHistory();
    setSelectedDate(newDate);
  }, [clearAdminHistory, selectedDateRef, setSelectedDate]);

  const shiftSelectedDate = useCallback((deltaDays) => {
    const [y, m, d] = selectedDateRef.current.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, '0');
    const nd = String(dt.getDate()).padStart(2, '0');
    handleDateChange(`${ny}-${nm}-${nd}`);
  }, [handleDateChange, selectedDateRef]);

  const resetToToday = useCallback(() => handleDateChange(getTodayStr()), [handleDateChange]);

  const selectAdminSection = useCallback((section) => {
    const target = section === 'view' ? 'view' : 'checkin';
    if (adminSectionRef.current === target) return;
    clearAdminHistory();
    setAdminSection(target);
  }, [adminSectionRef, clearAdminHistory, setAdminSection]);

  const setViewGroupFilter = useCallback(value => {
    clearAdminHistory();
    setViewGroupFilterState(value);
    setViewMemberFilterState('');
  }, [clearAdminHistory]);

  const setViewMemberFilter = useCallback(value => {
    clearAdminHistory();
    setViewMemberFilterState(value);
  }, [clearAdminHistory]);

  const handleViewStartDateChange = useCallback(value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return;
    clearAdminHistory();
    setViewStartDateState(value);
    if (value > viewEndDateRef.current) setViewEndDateState(value);
  }, [clearAdminHistory, setViewEndDateState, setViewStartDateState, viewEndDateRef]);

  const handleViewEndDateChange = useCallback(value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return;
    clearAdminHistory();
    setViewEndDateState(value);
    if (value < viewStartDateRef.current) setViewStartDateState(value);
  }, [clearAdminHistory, setViewEndDateState, setViewStartDateState, viewStartDateRef]);

  const setViewRange = useCallback((start, end) => {
    clearAdminHistory();
    setViewStartDateState(start);
    setViewEndDateState(end);
  }, [clearAdminHistory, setViewEndDateState, setViewStartDateState]);

  const resetViewRangeToToday = useCallback(() => {
    const today = getTodayStr();
    setViewRange(today, today);
  }, [setViewRange]);

  // ==================== CHECK-IN ACTIONS ====================
  const canWrite = useCallback(() => {
    if (STANDALONE || isCloudConnectedRef.current) return true;
    showToast('班級資料尚未連線，請查看頁面上的連線狀態。');
    return false;
  }, [isCloudConnectedRef, showToast]);

  const submitCheckin = useCallback(async () => {
    if (!canWrite() || submittingRef.current) return;
    const name = effectiveMemberRef.current.trim();
    const scripture = scriptureInputRef.current.trim();
    const reflection = reflectionInputRef.current.trim();

    if (!name) {
      const groupEl = document.getElementById('member-group-select');
      const memberEl = document.getElementById('member-select');
      const groupHasMembers = rosterRef.current.some(member => member.group === selectedGroupRef.current);
      if (!selectedGroupRef.current || !groupHasMembers) {
        showToast('請先選擇有班員的組別！');
        groupEl?.focus();
      } else {
        showToast('請先選擇您的班員姓名喔！');
        memberEl?.focus();
      }
      return;
    }

    if (!scripture) {
      showToast('請輸入或點選今日閱讀的經典！');
      document.getElementById('scripture-input')?.focus();
      return;
    }

    const today = getTodayStr();
    const docId = `${today}_${encodeURIComponent(name)}`;
    if (!adminApprovedRef.current && sessionCheckinsRef.current.has(docId)) {
      showToast('本次操作已完成打卡，無需重複送出。');
      return;
    }

    const recordData = {
      date: today,
      member: name,
      scripture,
      reflection,
      time: getCurrentTimeStr(),
      timestamp: Date.now(),
    };

    setSubmitting(true);
    try {
      if (!STANDALONE) {
        await setDoc(checkinDoc(dbRef.current, docId), recordData);
      } else {
        setCheckins((previous) => {
          const idx = previous.findIndex(record => record.id === docId);
          if (idx >= 0) {
            const copy = [...previous];
            copy[idx] = { id: docId, ...recordData };
            return copy;
          }
          return [...previous, { id: docId, ...recordData }];
        });
      }
      setSessionCheckins((previous) => {
        const next = new Set(previous);
        next.add(docId);
        return next;
      });
      setReflectionInput('');
      setSelectedDate(getTodayStr());
      showToast(`🙏 感恩 ${name}！今日讀經已打卡完成`);
      switchTab('checkin');
    } catch (err) {
      console.error('Submit checkin error:', err);
      showToast(err.code === 'permission-denied'
        ? '未能登記：可能今日已打卡，或權限不足。如需修改請聯絡管理員。'
        : '打卡儲存時發生異常，請稍後再試。');
    } finally {
      setSubmitting(false);
    }
  }, [
    adminApprovedRef, canWrite, effectiveMemberRef, rosterRef, scriptureInputRef,
    selectedGroupRef, sessionCheckinsRef, setCheckins, setReflectionInput,
    setSelectedDate, setSessionCheckins, setSubmitting, showToast, submittingRef,
    switchTab, reflectionInputRef,
  ]);

  const quickCheckinFor = useCallback((name) => {
    if (!adminCanView()) return;
    const member = rosterRef.current.find(record => record.name === name);
    if (!member) {
      showToast('班員已不在目前名單，請重新選擇。');
      return;
    }
    setSelectedGroup(member.group);
    setSelectedMember(member.name);
    switchTab('checkin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`已帶入「${name}」，請填寫經典後送出`);
  }, [
    adminCanView, rosterRef, setSelectedGroup, setSelectedMember, showToast, switchTab,
  ]);

  // ==================== DELETE CONFIRMATION ====================
  const openDeleteModal = useCallback((id, memberName) => {
    if (!adminCanView()) return;
    setDeleteTarget({ id, member: memberName });
  }, [adminCanView, setDeleteTarget]);

  const closeDeleteModal = useCallback(() => {
    setDeleteTarget(null);
  }, [setDeleteTarget]);

  const confirmDeleteRecord = useCallback(async () => {
    const target = deleteTargetRef.current;
    if (!adminCanView() || !target || !canWrite()) return;
    closeDeleteModal();
    try {
      if (!STANDALONE) {
        await deleteDoc(checkinDoc(dbRef.current, target.id));
      }
      if (adminCanView()) setCheckins(previous => previous.filter(record => record.id !== target.id));
      showToast('已刪除該筆打卡紀錄');
    } catch (err) {
      console.error('Delete error:', err);
      showToast(err.code === 'permission-denied'
        ? 'Firestore 拒絕刪除，請確認目前發布的規則。'
        : '刪除失敗，請稍後再試。');
    }
  }, [
    adminCanView, canWrite, closeDeleteModal, deleteTargetRef, setCheckins, showToast,
  ]);

  // ==================== LINE SUMMARY & CSV EXPORT ====================
  const copyLineReport = useCallback(() => {
    if (!adminCanView() || !adminCheckinsReadyRef.current || !bonusReadyRef.current) return;
    const summaryText = buildLineReport({
      roster: rosterRef.current,
      checkins: checkinsRef.current,
      selectedDate: selectedDateRef.current,
    });

    // Use execCommand('copy') for maximum compatibility inside iframes
    const textarea = document.createElement('textarea');
    textarea.value = summaryText;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast('📋 已複製今日打卡總表！可直接貼上 LINE 群組');
    } catch (err) {
      console.error('Copy failed:', err);
      showToast('複製失敗，請手動選取複製');
    }
    document.body.removeChild(textarea);
  }, [
    adminCanView, adminCheckinsReadyRef, bonusReadyRef, checkinsRef, rosterRef,
    selectedDateRef, showToast,
  ]);

  const exportCSV = useCallback(() => {
    if (!adminCanView() || !adminCheckinsReadyRef.current || !bonusReadyRef.current) return;
    const { rows, weekDates } = buildWeeklyCsvRows({
      roster: rosterRef.current,
      checkins: checkinsRef.current,
      selectedDate: selectedDateRef.current,
    });
    const csvContent = rowsToCsv(rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `崇華班讀經檢視表_${weekDates[0].dateStr}_至_${weekDates[6].dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('已匯出本週精進檢視表 CSV 檔案');
  }, [
    adminCanView, adminCheckinsReadyRef, bonusReadyRef, checkinsRef, rosterRef,
    selectedDateRef, showToast,
  ]);

  // ==================== BONUS TASKS ====================
  const handleBonusDateChange = useCallback((value) => {
    setBonusDate(value || getTodayStr());
  }, [setBonusDate]);

  const addBonus = useCallback(async (taskId) => {
    const task = bonusTask(taskId);
    const member = rosterRef.current.find(record => record.name === effectiveMemberRef.current);
    const date = bonusDateRef.current;
    if (!task || !member || (!STANDALONE && !isCloudConnectedRef.current)
      || bonusBusyRef.current || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > getTodayStr()) return;
    if (task.daily && sessionBonusesRef.current.some(
      record => record.date === date && record.member === member.name && record.taskId === taskId,
    )) {
      showToast('這項任務已登記');
      return;
    }
    if (!task.daily && !window.confirm(`確定為「${member.name}」登記 ${task.label} +${task.points} 分？`)) return;

    setBonusBusy(true);
    const data = {
      date,
      member: member.name,
      group: member.group,
      taskId,
      points: task.points,
      timestamp: Date.now(),
      revoked: false,
    };
    try {
      const id = task.daily
        ? bonusDailyId(date, member.name, taskId)
        : (STANDALONE ? `${Date.now()}_${Math.random().toString(36).slice(2)}` : doc(bonusesCollection(dbRef.current)).id);
      if (!STANDALONE) {
        const ref = bonusDoc(dbRef.current, id);
        if (task.daily && adminApprovedRef.current) {
          await runTransaction(dbRef.current, async (tx) => {
            const existing = await tx.get(ref);
            if (existing.exists() && existing.data().revoked !== true) throw new Error('already-recorded');
            tx.set(ref, data);
          });
        } else {
          await setDoc(ref, data);
        }
      }
      setSessionBonuses(previous => [...previous.filter(record => record.id !== id), { ...data, id }]);
      showToast(`${task.label}登記完成 +${task.points} 分`);
    } catch (error) {
      showToast(error.message === 'already-recorded'
        ? '這項任務已登記'
        : error.code === 'permission-denied' && task.daily
          ? '未能登記：可能今日已完成，或權限不足。請詢問管理員。'
          : '加分未儲存，請確認連線或資料庫規則。');
    } finally {
      setBonusBusy(false);
    }
  }, [
    adminApprovedRef, bonusBusyRef, bonusDateRef, effectiveMemberRef, isCloudConnectedRef,
    rosterRef, sessionBonusesRef, setBonusBusy, setSessionBonuses, showToast,
  ]);

  const revokeBonus = useCallback(async (id) => {
    if (!adminCanView()) return;
    const record = bonusRecordsRef.current
      .filter(item => item.revoked !== true)
      .find(item => item.id === id);
    if (!record || !bonusReadyRef.current || bonusBusyRef.current
      || !window.confirm(`撤銷「${record.member}」的 ${bonusTask(record.taskId).label} +${record.points} 分？`)) return;
    setBonusBusy(true);
    try {
      if (!STANDALONE) {
        await setDoc(bonusDoc(dbRef.current, id), { revoked: true, revokedAt: Date.now() }, { merge: true });
      }
      setBonusRecords(previous => previous.map(item => (item.id === id ? { ...item, revoked: true } : item)));
      setSessionBonuses(previous => previous.filter(item => item.id !== id));
      showToast('已撤銷加分紀錄');
    } catch (e) {
      showToast('撤銷失敗，請確認 Firestore 規則或連線。');
    } finally {
      setBonusBusy(false);
    }
  }, [
    adminCanView, bonusBusyRef, bonusReadyRef, bonusRecordsRef, setBonusBusy,
    setBonusRecords, setSessionBonuses, showToast,
  ]);

  // ==================== MEMBER MANAGEMENT ====================
  const openMemberModal = useCallback(() => {
    if (!adminCanView()) return;
    setMemberModalOpen(true);
  }, [adminCanView]);

  const closeMemberModal = useCallback(() => {
    setMemberModalOpen(false);
  }, []);

  const saveMembersList = useCallback(async (newList) => {
    if (!adminCanView() || !canWrite()) return false;
    if (STANDALONE) {
      setRoster(newList);
      return true;
    }
    try {
      await setDoc(membersDoc(dbRef.current), { list: newList, updatedAt: Date.now() });
      return true;
    } catch (error) {
      console.error('Save members list error:', error.code);
      showToast(error.code === 'permission-denied'
        ? '無法寫入班員名單，請確認資料符合 Firestore 規則。'
        : '無法儲存班員名單，請稍後再試。');
      return false;
    }
  }, [adminCanView, canWrite, setRoster, showToast]);

  const addNewMember = useCallback(async () => {
    const name = newMemberNameRef.current.trim();
    if (!name) return;
    const group = newMemberGroupRef.current;
    if (!GROUPS.includes(group)) return;
    const currentRoster = rosterRef.current;
    if (currentRoster.length >= 100) {
      showToast('班員名單最多 100 人');
      return;
    }
    if (currentRoster.some(member => member.name === name)) {
      showToast('這位班員已經在名單中囉！');
      return;
    }
    if (!(await saveMembersList([...currentRoster, { group, name }]))) return;
    setNewMemberName('');
    showToast(`已新增班員「${name}」`);
  }, [
    newMemberGroupRef, newMemberNameRef, rosterRef, saveMembersList,
    setNewMemberName, showToast,
  ]);

  const removeMember = useCallback(async (name) => {
    const currentRoster = rosterRef.current;
    if (currentRoster.length <= 1) {
      showToast('名單至少需保留一位班員');
      return;
    }
    if (!(await saveMembersList(currentRoster.filter(member => member.name !== name)))) return;
    showToast(`已移除「${name}」`);
  }, [rosterRef, saveMembersList, showToast]);

  const resetDefaultMembers = useCallback(async () => {
    if (!(await saveMembersList([...DEFAULT_ROSTER]))) return;
    showToast(`已恢復崇華班 ${DEFAULT_ROSTER.length} 人預設名單`);
  }, [saveMembersList, showToast]);

  // ==================== 5-MINUTE MINDFULNESS TIMER ====================
  const playGentleChime = useCallback(() => {
    try {
      Tone.start();
      const synth = new Tone.MetalSynth({
        frequency: 280,
        envelope: { attack: 0.005, decay: 2.2, release: 1.5 },
        harmonicity: 5.1,
        modulationIndex: 16,
        resonance: 3500,
        octaves: 1.2,
      }).toDestination();
      synth.volume.value = -10;
      synth.triggerAttackRelease('C5', '2n');
    } catch (e) {
      console.warn('Audio chime skipped:', e);
    }
  }, []);

  const stopTimerInterval = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const toggleTimer = useCallback(() => {
    if (timerStatusRef.current === 'running') {
      stopTimerInterval();
      setTimerStatus('paused');
      return;
    }
    if (timerSecondsRef.current <= 0) setTimerSeconds(300);
    setTimerStatus('running');
    stopTimerInterval();
    timerIntervalRef.current = setInterval(() => {
      const next = timerSecondsRef.current - 1;
      setTimerSeconds(next);
      if (next <= 0) {
        stopTimerInterval();
        setTimerStatus('finished');
        playGentleChime();
        showToast('🙏 五分鐘靜心讀經圓滿！請送出今日打卡');
      }
    }, 1000);
  }, [
    playGentleChime, setTimerSeconds, setTimerStatus, showToast,
    stopTimerInterval, timerSecondsRef, timerStatusRef,
  ]);

  const resetTimer = useCallback(() => {
    stopTimerInterval();
    setTimerStatus('idle');
    setTimerSeconds(300);
  }, [setTimerSeconds, setTimerStatus, stopTimerInterval]);

  useEffect(() => () => stopTimerInterval(), [stopTimerInterval]);

  const timerDisplay = `${String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:${String(timerSeconds % 60).padStart(2, '0')}`;
  const timerHint = {
    idle: '定心平氣，時間到會發出清脆引磬提示音',
    running: '靜心讀經中⋯⋯',
    paused: '計時已暫停，隨時可繼續靜心讀經',
    finished: '🙏 五分鐘圓滿！請填寫下方經典完成打卡',
  }[timerStatus];
  const timerToggleLabel = {
    idle: '開始',
    running: '暫停',
    paused: '繼續',
    finished: '重新開始',
  }[timerStatus];
  const timerToggleClass = timerStatus === 'running'
    ? 'px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-semibold transition shadow-sm'
    : 'px-4 py-2 rounded-xl bg-sage-700 hover:bg-sage-800 active:scale-95 text-white text-xs font-semibold transition shadow-sm';

  // Keep the selected group/member consistent when the roster updates.
  useEffect(() => {
    if (effectiveGroup !== selectedGroup) setSelectedGroup(effectiveGroup);
    if (effectiveMember !== selectedMember) setSelectedMember(effectiveMember);
  }, [effectiveGroup, effectiveMember, selectedGroup, selectedMember, setSelectedGroup, setSelectedMember]);

  const value = {
    // constants
    STANDALONE,
    // data
    roster, checkins, bonusRecords, bonusReady, adminCheckinsReady, adminHistoryError,
    bonusError, bonusBusy, isCloudConnected, syncMode, cloudStatusMessage,
    // auth / navigation
    adminUser, adminApproved, adminApprovalState, adminLoginBusy, authAvailable,
    activeTab, adminSection, selectAdminSection, selectedDate, headerDate, todayStr,
    adminCheckinsLoading,
    viewGroupFilter, setViewGroupFilter, viewMemberFilter, setViewMemberFilter, viewStartDate, viewEndDate,
    handleViewStartDateChange, handleViewEndDateChange, resetViewRangeToToday, setViewRange, queryAdminHistory,
    // check-in form
    sessionCheckins, sessionBonuses, effectiveGroup, effectiveMember, groupMembers,
    hasSessionCheckin, selectedGroup, setSelectedGroup, selectedMember, setSelectedMember,
    scriptureInput, setScriptureInput, reflectionInput, setReflectionInput,
    bonusDate, handleBonusDateChange, bonusEntries, bonusStatus,
    publicBonusReady, submitting,
    // modals / ui
    memberModalOpen, deleteTarget, newMemberGroup, setNewMemberGroup,
    newMemberName, setNewMemberName, toastMessage, toastVisible,
    // timer
    timerSeconds, timerStatus, timerDisplay, timerHint, timerToggleLabel,
    timerToggleClass,
    // actions
    showToast, switchTab, adminGoogleLogin, adminLogout, retryAdminHistory,
    handleDateChange, shiftSelectedDate, resetToToday,
    submitCheckin, quickCheckinFor, addBonus, revokeBonus,
    openDeleteModal, closeDeleteModal, confirmDeleteRecord,
    copyLineReport, exportCSV,
    openMemberModal, closeMemberModal, addNewMember, removeMember, resetDefaultMembers,
    toggleTimer, resetTimer,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}

