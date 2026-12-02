import React, { useState, useEffect, Suspense } from 'react';
import { LabProvider, useLab } from './context/LabContext';
import { PatientNavbar } from './components/patient-portal/PatientNavbar';
import { PatientHome } from './components/patient-portal/PatientHome';
import { BookHomeCollectionModal } from './components/patient-portal/BookHomeCollectionModal';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminHeader } from './components/admin/AdminHeader';
import { AdminLoginScreen } from './components/admin/AdminLoginScreen';
import { PortalLinksModal } from './components/common/PortalLinksModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { canAccessTab, getRoleDefaultTab } from './utils/rbac';
import { ShieldAlert, RotateCw } from 'lucide-react';

// Code-split admin modules so public Patient Portal & initial renders stay fast and smooth
const DashboardOverview = React.lazy(() => import('./components/admin/DashboardOverview').then(m => ({ default: m.DashboardOverview })));
const AppointmentManagement = React.lazy(() => import('./components/admin/AppointmentManagement').then(m => ({ default: m.AppointmentManagement })));
const TestCatalogManagement = React.lazy(() => import('./components/admin/TestCatalogManagement').then(m => ({ default: m.TestCatalogManagement })));
const PackageManagement = React.lazy(() => import('./components/admin/PackageManagement').then(m => ({ default: m.PackageManagement })));
const TestBookingBilling = React.lazy(() => import('./components/admin/TestBookingBilling').then(m => ({ default: m.TestBookingBilling })));
const SampleCollectionTracking = React.lazy(() => import('./components/admin/SampleCollectionTracking').then(m => ({ default: m.SampleCollectionTracking })));
const ResultEntry = React.lazy(() => import('./components/admin/ResultEntry').then(m => ({ default: m.ResultEntry })));
const PathologistVerification = React.lazy(() => import('./components/admin/PathologistVerification').then(m => ({ default: m.PathologistVerification })));
const ReportsManagement = React.lazy(() => import('./components/admin/ReportsManagement').then(m => ({ default: m.ReportsManagement })));
const DoctorsReferrals = React.lazy(() => import('./components/admin/DoctorsReferrals').then(m => ({ default: m.DoctorsReferrals })));
const AdminStaffManagement = React.lazy(() => import('./components/admin/AdminStaffManagement').then(m => ({ default: m.AdminStaffManagement })));
const SalaryManagement = React.lazy(() => import('./components/admin/SalaryManagement').then(m => ({ default: m.SalaryManagement })));
const InventoryManagement = React.lazy(() => import('./components/admin/InventoryManagement').then(m => ({ default: m.InventoryManagement })));
const EquipmentManagement = React.lazy(() => import('./components/admin/EquipmentManagement').then(m => ({ default: m.EquipmentManagement })));
const AccountsExpenses = React.lazy(() => import('./components/admin/AccountsExpenses').then(m => ({ default: m.AccountsExpenses })));
const AnalyticsReporting = React.lazy(() => import('./components/admin/AnalyticsReporting').then(m => ({ default: m.AnalyticsReporting })));
const NotificationCenter = React.lazy(() => import('./components/admin/NotificationCenter').then(m => ({ default: m.NotificationCenter })));
const SystemSettings = React.lazy(() => import('./components/admin/SystemSettings').then(m => ({ default: m.SystemSettings })));

const normalizeAdminTab = (rawTab: string): string => {
  if (rawTab === 'patients') return 'appointments';
  if (rawTab === 'billing') return 'booking';
  if (rawTab === 'results') return 'result-entry';
  return rawTab;
};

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

  // Patient Portal Navigation State
  const [patientSection, setPatientSection] = useState('home');
  const [homeCollectionModalOpen, setHomeCollectionModalOpen] = useState(false);

  // Admin Portal State
  const [adminActiveTab, setAdminActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('ldms_admin_active_tab');
      if (saved && saved !== 'workflow') {
        if (saved === 'patients') {
          sessionStorage.setItem('ldms_appointments_subtab', 'PATIENT_MANAGEMENT');
        }
        return normalizeAdminTab(saved);
      }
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

  const handleAdminNavigate = (requestedTab: string) => {
    if (requestedTab === 'patients') {
      try {
        sessionStorage.setItem('ldms_appointments_subtab', 'PATIENT_MANAGEMENT');
        window.dispatchEvent(new CustomEvent('ldms:appointments-subtab', { detail: 'PATIENT_MANAGEMENT' }));
      } catch {}
    }
    const targetTab = normalizeAdminTab(requestedTab);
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
      const now = Date.now();
      lastActivityTime = now;
      try {
        sessionStorage.setItem('ldms_last_activity_ts', String(now));
      } catch {}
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
    let throttleTimeout: ReturnType<typeof setTimeout> | null = null;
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
                <Suspense
                  fallback={
                    <div className="p-10 flex items-center justify-center">
                      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-xs flex items-center gap-3 text-xs font-semibold text-slate-600">
                        <RotateCw className="w-4 h-4 text-blue-600 animate-spin" />
                        <span>Loading module securely...</span>
                      </div>
                    </div>
                  }
                >
                  {adminActiveTab === 'dashboard' && <DashboardOverview onNavigate={handleAdminNavigate} />}
                  {(adminActiveTab === 'appointments' || adminActiveTab === 'patients') && (
                    <AppointmentManagement onNavigate={handleAdminNavigate} />
                  )}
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
                </Suspense>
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
    <ErrorBoundary>
      <LabProvider>
        <ErrorBoundary>
          <MainAppContent />
        </ErrorBoundary>
      </LabProvider>
    </ErrorBoundary>
  );
}

export default App;
