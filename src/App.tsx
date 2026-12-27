import { AnimatePresence } from 'framer-motion';
import { useApp } from './store/AppContext';
import { TopNav, CoinFlyLayer } from './components/TopNav';
import { AuthModal, OnboardingModal, ReportModal, Toasts, TopUpModal } from './components/Modals';
import { ReviewFormModal } from './components/ReviewForm';
import { UploadWizard } from './components/UploadWizard';
import { DemoControls } from './components/DemoControls';
import { HomePage } from './pages/Home';
import { ActivitiesPage, MediaPage } from './pages/Browse';
import { DetailPage } from './pages/Detail';
import { QAListPage, QAThreadPage } from './pages/QA';
import { MyIdeasPage } from './pages/MyIdeas';
import { MissionsPage } from './pages/Missions';
import { AdminPage, ProfilePage } from './pages/ProfileAdmin';
import { EmptyState, Page } from './components/ui';

function Routes() {
  const { route } = useApp();
  const [p0, p1] = route.parts;
  switch (p0) {
    case undefined: return <HomePage />;
    case 'media': return <MediaPage />;
    case 'activities': return <ActivitiesPage />;
    case 'activity': return <DetailPage id={p1} />;
    case 'qa': return p1 ? <QAThreadPage id={p1} /> : <QAListPage />;
    case 'my': return <MyIdeasPage />;
    case 'missions': return <MissionsPage />;
    case 'profile': return <ProfilePage id={p1} />;
    case 'admin': return <AdminPage />;
    default: return <Page><EmptyState emoji="🧭" title="ไม่พบหน้านี้" action={<a className="btn-primary" href="#/">กลับหน้าแรก</a>} /></Page>;
  }
}

export default function App() {
  const { db, route } = useApp();
  if (!db) return <div className="grid min-h-screen place-items-center font-head text-navy">กำลังโหลด ครูลงมือ...</div>;
  return (
    <>
      <TopNav />
      <AnimatePresence mode="wait">
        <div key={route.path}><Routes /></div>
      </AnimatePresence>
      <footer className="no-print border-t border-navy/5 bg-white/50 py-6 text-center text-xs text-slate-500">
        ครูลงมือ · แพลตฟอร์มแลกเปลี่ยนสื่อการสอนแบบลงมือทำ สำหรับครูประถม · เวอร์ชันจำลอง (ข้อมูลเก็บในเบราว์เซอร์นี้)
      </footer>
      <AuthModal />
      <OnboardingModal />
      <TopUpModal />
      <ReviewFormModal />
      <UploadWizard />
      <ReportModal />
      <DemoControls />
      <Toasts />
      <CoinFlyLayer />
    </>
  );
}
