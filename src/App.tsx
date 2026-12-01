import React, { useState, useEffect } from 'react';
import { LabProvider, useLab } from './context/LabContext';
import { PatientNavbar } from './components/patient-portal/PatientNavbar';
import { PatientHome } from './components/patient-portal/PatientHome';
import { BookHomeCollectionModal } from './components/patient-portal/BookHomeCollectionModal';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminHeader } from './components/admin/AdminHeader';
import { DashboardOverview } from './components/admin/DashboardOverview';
import { PatientManagement } from './components/admin/PatientManagement';
import { AppointmentManagement } from './components/admin/AppointmentManagement';
import { TestCatalogManagement } from './components/admin/TestCatalogManagement';
import { PackageManagement } from './components/admin/PackageManagement';
import { TestBookingBilling } from './components/admin/TestBookingBilling';
import { SampleCollectionTracking } from './components/admin/SampleCollectionTracking';
import { ResultEntry } from './components/admin/ResultEntry';
import { PathologistVerification } from './components/admin/PathologistVerification';
import { ReportsManagement } from './components/admin/ReportsManagement';
import { DoctorsReferrals } from './components/admin/DoctorsReferrals';
import { AdminStaffManagement } from './components/admin/AdminStaffManagement';
import { SalaryManagement } from './components/admin/SalaryManagement';
import { InventoryManagement } from './components/admin/InventoryManagement';
import { EquipmentManagement } from './components/admin/EquipmentManagement';
import { AccountsExpenses } from './components/admin/AccountsExpenses';
import { AnalyticsReporting } from './components/admin/AnalyticsReporting';
import { NotificationCenter } from './components/admin/NotificationCenter';
import { SystemSettings } from './components/admin/SystemSettings';
import { AdminLoginScreen } from './components/admin/AdminLoginScreen';
import { PortalLinksModal } from './components/common/PortalLinksModal';
import { canAccessTab, getRoleDefaultTab } from './utils/rbac';
import { 
  ShieldCheck, 
  ShieldAlert,
  Activity, 
  Smartphone, 
  Share2, 
  Copy, 
  Check, 
  ExternalLink,
  QrCode
} from 'lucide-react';

// Helper to determine portal from URL parameters, pathname, hash, or subdomain
const detectPortalFromUrl = (): 'PATIENT_PORTAL' | 'ADMIN_PORTAL' => {
  if (typeof window === 'undefined') return 'PATIENT_PORTAL';

  const hostname = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  const portalParam = searchParams.get('portal')?.toLowerCase();
  const hash = window.location.hash.toLowerCase();

  // 1. Subdomain check (admin.yourdomain.com vs reports.yourdomain.com)
  if (hostname.startsWith('admin.') || hostname === 'admin') {
    return 'ADMIN_PORTAL';
  }
  if (hostname.startsWith('reports.') || hostname.startsWith('patient.') || hostname === 'reports') {
    return 'PATIENT_PORTAL';
  }

  // 2. Query param check (?portal=admin or ?portal=reports)
  if (portalParam === 'admin') return 'ADMIN_PORTAL';
  if (portalParam === 'reports' || portalParam === 'patient') return 'PATIENT_PORTAL';

  // 3. Path check (/admin or /reports)
  if (pathname.startsWith('/admin')) {
    return 'ADMIN_PORTAL';
  }
  if (pathname.startsWith('/reports') || pathname.startsWith('/patient')) {
    return 'PATIENT_PORTAL';
  }

  // 4. Hash check (#admin or #reports)
  if (hash.includes('admin')) return 'ADMIN_PORTAL';
  if (hash.includes('reports') || hash.includes('patient')) return 'PATIENT_PORTAL';

  // Default to Patient Portal for general public visitors
  return 'PATIENT_PORTAL';
};

const MainAppContent: React.FC = () => {
  const { settings, addAppointment, currentStaffUser, logoutStaffUser } = useLab();

  // Active Application: 'PATIENT_PORTAL' or 'ADMIN_PORTAL'
  const [activePortal, setActivePortal] = useState<'PATIENT_PORTAL' | 'ADMIN_PORTAL'>(detectPortalFromUrl);
  const [portalLinksModalOpen, setPortalLinksModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // Patient Portal Navigation State
  const [patientSection, setPatientSection] = useState('home');
  const [homeCollectionModalOpen, setHomeCollectionModalOpen] = useState(false);

  // Admin Portal State
  const [adminActiveTab, setAdminActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('ldms_admin_active_tab');
      if (saved && saved !== 'workflow') return saved;
    }
    return 'dashboard';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('ldms_admin_active_tab', adminActiveTab);
    }
  }, [adminActiveTab]);

  const userRole = currentStaffUser?.role;

  // Enforce role-based landing tab and guard whenever role changes or active tab is unauthorized
  useEffect(() => {
    if (userRole && !canAccessTab(userRole, adminActiveTab)) {
      setAdminActiveTab(getRoleDefaultTab(userRole));
    }
  }, [userRole, adminActiveTab]);

  const handleAdminNavigate = (targetTab: string) => {
    if (canAccessTab(userRole, targetTab)) {
      setAdminActiveTab(targetTab);
    } else {
      setAdminActiveTab(getRoleDefaultTab(userRole));
    }
  };

  // Synchronize URL and handle Browser History (pushState / popstate)
  const navigateToPortal = (portal: 'PATIENT_PORTAL' | 'ADMIN_PORTAL', replace = false) => {
    setActivePortal(portal);
    const targetPath = portal === 'ADMIN_PORTAL' ? '/admin' : '/reports';
    
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({ portal }, '', targetPath);
      } else {
        window.history.pushState({ portal }, '', targetPath);
      }
    }
  };

  // Listen to browser Back / Forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const detected = detectPortalFromUrl();
      setActivePortal(detected);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync initial URL if at root '/'
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (currentPath === '/' || currentPath === '') {
        const detected = detectPortalFromUrl();
        const initialPath = detected === 'ADMIN_PORTAL' ? '/admin' : '/reports';
        window.history.replaceState({ portal: detected }, '', initialPath);
      }
    }
  }, []);

  // INACTIVITY AUTO-LOGOUT ENGINE (User Request: 30 minutes auto-logout on idle)
  useEffect(() => {
    if (!currentStaffUser) return;

    // Timeout duration in minutes from settings (default: 30 minutes; 0 disables auto-logout)
    const timeoutMinutes = settings.sessionTimeoutMinutes !== undefined ? settings.sessionTimeoutMinutes : 30;
    if (timeoutMinutes <= 0) return;

    const timeoutMs = timeoutMinutes * 60 * 1000;
    let lastActivityTime = Date.now();

    const updateActivity = () => {
      lastActivityTime = Date.now();
    };

    // User activity events across the application
    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'wheel'
    ];

    // Throttle event handling (update at most once per second)
    let throttleTimeout: any = null;
    const throttledHandler = () => {
      if (!throttleTimeout) {
        throttleTimeout = setTimeout(() => {
          updateActivity();
          throttleTimeout = null;
        }, 1000);
      }
    };

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, throttledHandler, { passive: true });
    });

    // Check inactivity every 5 seconds
    const checkInterval = setInterval(() => {
      const now = Date.now();
      const idleTime = now - lastActivityTime;

      if (idleTime >= timeoutMs) {
        // Record session timeout reason so login screen shows explanation
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('ldms_inactivity_logout', 'true');
          sessionStorage.setItem('ldms_inactivity_timeout_mins', String(timeoutMinutes));
        }
        logoutStaffUser();
      }
    }, 5000);

    // Also check immediately when user switches back to the tab
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const now = Date.now();
        const idleTime = now - lastActivityTime;
        if (idleTime >= timeoutMs) {
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('ldms_inactivity_logout', 'true');
            sessionStorage.setItem('ldms_inactivity_timeout_mins', String(timeoutMinutes));
          }
          logoutStaffUser();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, throttledHandler);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (throttleTimeout) clearTimeout(throttleTimeout);
      clearInterval(checkInterval);
    };
  }, [currentStaffUser, settings.sessionTimeoutMinutes, logoutStaffUser]);

  // Quick copy link helper
  const handleCopyLink = (urlPath: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const fullUrl = `${window.location.origin}${urlPath}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(key);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  return (
    <div className={`bg-slate-50 font-sans text-slate-800 flex flex-col ${
      activePortal === 'PATIENT_PORTAL' || !currentStaffUser ? 'min-h-screen' : 'h-screen max-h-screen overflow-hidden'
    }`}>

      {/* RENDER ACTIVE PORTAL */}
      {activePortal === 'PATIENT_PORTAL' ? (
        /* APPLICATION 2: PATIENT REPORT DOWNLOAD PORTAL (reports.yourdomain.com) */
        <div className="flex-1 flex flex-col">
          <PatientNavbar
            settings={settings}
            activeSection={patientSection}
            setActiveSection={setPatientSection}
            onOpenHomeCollection={() => setHomeCollectionModalOpen(true)}
            onGoToAdmin={() => navigateToPortal('ADMIN_PORTAL')}
          />

          <main className="flex-1">
            <PatientHome
              activeSection={patientSection}
              setActiveSection={setPatientSection}
              onGoToAdmin={() => navigateToPortal('ADMIN_PORTAL')}
            />
          </main>

          {homeCollectionModalOpen && (
            <BookHomeCollectionModal
              settings={settings}
              onBook={(apt) => addAppointment(apt)}
              onClose={() => setHomeCollectionModalOpen(false)}
            />
          )}
        </div>
      ) : !currentStaffUser ? (
        /* APPLICATION 1 AUTHENTICATION: SHOW LOGIN SCREEN WHEN LOGGED OUT */
        <AdminLoginScreen onSwitchToPatientPortal={() => navigateToPortal('PATIENT_PORTAL')} />
      ) : (
        /* APPLICATION 1: LABORATORY MANAGEMENT ADMIN PORTAL (admin.yourdomain.com) */
        <div className="flex-1 flex h-full max-h-screen overflow-hidden">
          <AdminSidebar
            activeTab={adminActiveTab}
            setActiveTab={handleAdminNavigate}
            onSwitchToPatientPortal={() => navigateToPortal('PATIENT_PORTAL')}
            isMobileOpen={isMobileSidebarOpen}
            setIsMobileOpen={setIsMobileSidebarOpen}
          />

          <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
            <AdminHeader
              activeTab={adminActiveTab}
              setActiveTab={handleAdminNavigate}
              onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
              onSwitchToPatientPortal={() => navigateToPortal('PATIENT_PORTAL')}
            />

            <main className="flex-1 overflow-y-auto pb-16 custom-scrollbar">
              {!canAccessTab(userRole, adminActiveTab) ? (
                <div className="p-8 max-w-md mx-auto text-center mt-12 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200 shadow-xs">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Your account role (<strong className="text-slate-800">{currentStaffUser?.designation || userRole}</strong>) is not authorized to access this module.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAdminActiveTab(getRoleDefaultTab(userRole))}
                    className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition cursor-pointer"
                  >
                    Go to Assigned Module
                  </button>
                </div>
              ) : (
                <>
                  {adminActiveTab === 'dashboard' && <DashboardOverview onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'patients' && <PatientManagement onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'appointments' && <AppointmentManagement onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'tests' && <TestCatalogManagement />}
                  {adminActiveTab === 'packages' && <PackageManagement />}
                  {adminActiveTab === 'booking' && <TestBookingBilling onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'samples' && <SampleCollectionTracking onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'result-entry' && <ResultEntry />}
                  {adminActiveTab === 'verification' && <PathologistVerification />}
                  {adminActiveTab === 'reports' && <ReportsManagement />}
                  {adminActiveTab === 'doctors' && <DoctorsReferrals />}
                  {(adminActiveTab === 'admin-staff' || adminActiveTab === 'staff') && <AdminStaffManagement />}
                  {(adminActiveTab === 'salary-management' || adminActiveTab === 'salary') && <SalaryManagement />}
                  {adminActiveTab === 'inventory' && <InventoryManagement />}
                  {adminActiveTab === 'equipment' && <EquipmentManagement />}
                  {adminActiveTab === 'accounts' && <AccountsExpenses />}
                  {adminActiveTab === 'analytics' && <AnalyticsReporting />}
                  {adminActiveTab === 'notifications' && <NotificationCenter onNavigate={handleAdminNavigate} />}
                  {adminActiveTab === 'settings' && <SystemSettings />}
                </>
              )}
            </main>
          </div>
        </div>
      )}

      {/* Two Portal Links & Mobile QR Modal */}
      <PortalLinksModal
        isOpen={portalLinksModalOpen}
        onClose={() => setPortalLinksModalOpen(false)}
        onNavigate={navigateToPortal}
        activePortal={activePortal}
      />

    </div>
  );
};

export function App() {
  return (
    <LabProvider>
      <MainAppContent />
    </LabProvider>
  );
}

export default App;
