import { useApp } from './context/AppContext.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Toast from './components/Toast.jsx';
import DeleteModal from './components/DeleteModal.jsx';
import CheckinPage from './pages/CheckinPage.jsx';
import AdminGatePage from './pages/AdminGatePage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import AdminToolsPage from './pages/AdminToolsPage.jsx';

export default function App() {
  const {
    activeTab, adminApproved,
    cloudStatusMessage,
  } = useApp();

  const showCheckin = activeTab === 'checkin';
  const showAdminGate = activeTab === 'admin' && !adminApproved;
  const showAdminTools = activeTab === 'admin' && adminApproved;
  const showDashboard = activeTab === 'dashboard';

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
        {showAdminTools && <AdminToolsPage />}
      </main>

      <Footer />
      <DeleteModal />
    </>
  );
}
