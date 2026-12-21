import { useApp } from './context/AppContext.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Toast from './components/Toast.jsx';
import MemberModal from './components/MemberModal.jsx';
import DeleteModal from './components/DeleteModal.jsx';
import CheckinPage from './pages/CheckinPage.jsx';
import AdminGatePage from './pages/AdminGatePage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

export default function App() {
  const {
    activeTab, adminApproved, adminCheckinsReady, bonusReady, adminHistoryError,
    cloudStatusMessage,
  } = useApp();

  const showCheckin = activeTab === 'checkin';
  const dashboardReady = adminApproved && adminCheckinsReady && bonusReady && !adminHistoryError;
  const showAdminGate = !showCheckin && !dashboardReady;
  const showDashboard = !showCheckin && dashboardReady;

  return (
    <>
      <Toast />
      <Header />
      <p
        id="cloud-status"
        className="page-shell w-full mx-auto px-4 text-sm text-ink-600"
        role="status"
        hidden={!cloudStatusMessage}
      >
        {cloudStatusMessage}
      </p>

      <main className="flex-1 page-shell w-full mx-auto px-4 py-5 space-y-5">
        {/* TAB 1: 每日讀經打卡 (kept mounted so the form/timer state persists) */}
        <CheckinPage hidden={!showCheckin} />
        {/* Admin login gate or dashboard, shown only while on the admin tab */}
        {showAdminGate && <AdminGatePage />}
        {showDashboard && <DashboardPage />}
      </main>

      <Footer />
      <MemberModal />
      <DeleteModal />
    </>
  );
}
