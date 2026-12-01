import React, { useState } from 'react';
import { 
  Menu, 
  Bell, 
  Search, 
  RotateCcw, 
  Shield, 
  Check, 
  ChevronDown, 
  AlertCircle,
  User,
  Lock,
  LogOut,
  Key,
  Eye,
  EyeOff,
  Copy,
  Printer,
  X,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Building,
  Briefcase,
  Calendar,
  CreditCard,
  DollarSign,
  CheckCircle2,
  Users,
  ShieldCheck,
  RotateCw,
  Globe,
  FileText,
  Clock,
  Trash2
} from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { UserRole, StaffMember } from '../../types';
import { canAccessTab } from '../../utils/rbac';
import { copyToClipboard } from '../../utils/clipboardUtils';
import { printIsolatedContent } from '../../utils/printUtils';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenMobileMenu: () => void;
  onSwitchToPatientPortal: () => void;
}

export const AdminHeader: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  onOpenMobileMenu,
  onSwitchToPatientPortal
}) => {
  const { 
    currentRole, 
    setCurrentRole, 
    currentStaffUser,
    loginStaffUser,
    logoutStaffUser,
    switchStaffUser,
    resetStaffPassword,
    refreshData,
    staff,
    notifications, 
    markNotificationRead, 
    deleteNotification,
    resetAllData,
    settings,
    updateSettings 
  } = useLab();

  // Dropdowns & Modals
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handlePageRefresh = () => {
    setIsRefreshing(true);
    refreshData();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Forgot password form state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  // Copy feedback state
  const [copiedText, setCopiedText] = useState(false);
  const [showDossierPassword, setShowDossierPassword] = useState(false);

  const unreadNotifs = notifications.filter(n => !n.read);

  // Get active staff member or fallback
  const activeUser = currentStaffUser || staff[0];
  const activeUserRole = currentStaffUser?.role || currentRole;
  const isAdmin = activeUserRole === 'SUPER_ADMIN' || activeUserRole === 'LAB_ADMIN';

  const formatRoleBadgeLabel = (role: UserRole) => (role === 'SUPER_ADMIN' ? 'ADMIN' : role);

  const getRoleBadgeStyle = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PATHOLOGIST': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'TECHNICIAN': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'RECEPTIONIST': return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'PHLEBOTOMIST': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'ACCOUNTANT': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier.trim() || !loginPassword.trim()) {
      setLoginError('Please enter both Email/Mobile and Password.');
      return;
    }

    const result = loginStaffUser(loginIdentifier, loginPassword);
    if (result.success) {
      setShowLoginModal(false);
      setLoginIdentifier('');
      setLoginPassword('');
    } else {
      setLoginError(result.error || 'Invalid credentials.');
    }
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess(false);

    const clean = resetIdentifier.trim().toLowerCase();
    const cleanMobile = resetIdentifier.replace(/\D/g, '');
    const targetStaff = staff.find(s => 
      s.email.toLowerCase() === clean || 
      (cleanMobile.length >= 10 && s.mobile === cleanMobile)
    );

    if (!targetStaff) {
      setResetError('No personnel account found with this email or mobile number.');
      return;
    }

    if (!newPassword || newPassword.length < 4) {
      setResetError('New password must be at least 4 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match. Please retype carefully.');
      return;
    }

    resetStaffPassword(targetStaff.id, newPassword);
    setResetSuccess(true);
    setTimeout(() => {
      setShowForgotPasswordModal(false);
      setResetSuccess(false);
      setNewPassword('');
      setConfirmPassword('');
      setResetIdentifier('');
    }, 1800);
  };

  const handleCopyPassword = async (pwd: string) => {
    const success = await copyToClipboard(pwd);
    if (success) {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  const printStaffDossierA4 = (m: StaffMember) => {
    const html = `
      <div style="max-width: 800px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1e3a8a;">${settings.labName}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #64748b;">${settings.tagline} • Ph: ${settings.phone}</p>
          </div>
          <div style="text-align: right;">
            <span style="background: #eff6ff; color: #1d4ed8; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 4px; display: inline-block;">PERSONNEL DOSSIER</span>
            <div style="font-family: monospace; font-size: 13px; font-weight: bold; margin-top: 4px;">${m.employeeId}</div>
          </div>
        </div>

        <div style="display: flex; gap: 16px; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <div style="width: 74px; height: 74px; border-radius: 10px; overflow: hidden; background: #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; color: #475569; flex-shrink: 0;">
            ${m.photoUrl ? `<img src="${m.photoUrl}" style="width: 100%; height: 100%; object-fit: cover;" />` : m.name.charAt(0)}
          </div>
          <div>
            <h2 style="margin: 0; font-size: 18px; font-weight: 800; color: #0f172a;">${m.name}</h2>
            <div style="font-size: 12px; color: #0284c7; font-weight: 600;">${m.designation} (${formatRoleBadgeLabel(m.role)})</div>
            <div style="font-size: 11px; color: #64748b;">Department: ${m.department} | Qualification: ${m.qualification || 'N/A'}</div>
            <div style="font-size: 11px; color: #64748b;">Parents: <strong>${m.parentsName}</strong> | Joined: ${m.joiningDate}</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 11px; margin-bottom: 16px;">
          <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px;">
            <strong style="color: #1e3a8a; display: block; margin-bottom: 4px;">Demographics & Contact</strong>
            <div>Age / Gender: <strong>${m.age} Yrs / ${m.gender}</strong></div>
            <div>Blood Group: <strong>${m.bloodGroup}</strong></div>
            <div>Primary Mobile: <strong>+91 ${m.mobile}</strong></div>
            <div>Login Email: <strong>${m.email}</strong></div>
            <div>Residential Address: ${m.address}, ${m.city} - ${m.pincode}</div>
            <div>Emergency Contact: ${m.emergencyContactName} (${m.emergencyContactRelation}) - ${m.emergencyContactPhone}</div>
          </div>
          <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px;">
            <strong style="color: #1e3a8a; display: block; margin-bottom: 4px;">Duty, Payroll & Banking</strong>
            <div>Duty Schedule: <strong>${m.dutySchedule}</strong></div>
            <div>Employment Status: <strong>${m.designation} (${m.active ? 'ACTIVE' : 'INACTIVE'})</strong></div>
            <div>Monthly Base Salary: <strong>₹${m.salaryMonthly.toLocaleString('en-IN')}</strong></div>
            <div>Bank: ${m.bankName || 'HDFC Bank'}</div>
            <div>Account No: <strong>${m.bankAccountNumber || 'N/A'}</strong></div>
            <div>IFSC: <strong>${m.bankIfsc || 'N/A'}</strong></div>
          </div>
        </div>

        <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; font-size: 11px; margin-bottom: 16px; background: #fafafa;">
          <strong style="color: #1e3a8a; display: block; margin-bottom: 4px;">System Credentials & Permissions</strong>
          <div style="display: flex; justify-content: space-between; font-family: monospace;">
            <span>System Role: <strong>${formatRoleBadgeLabel(m.role)}</strong></span>
            <span>Account Status: <strong>${m.active ? 'Active & Verified' : 'Deactivated'}</strong></span>
          </div>
          <div style="margin-top: 6px; font-size: 10px; color: #475569;">
            Authorized Modules: ${(m.permissions || []).join(', ')}
          </div>
        </div>

        <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; display: flex; justify-content: space-between;">
          <div>Confidential HR & System Security Dossier • Authorized Signatory Record</div>
          <div>Printed: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>
      </div>
    `;
    printIsolatedContent(html, { isThermal: false, title: `${m.name} - Personnel Dossier` });
  };

  const printStaffBadgeThermal = (m: StaffMember) => {
    const html = `
      <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
        <div style="font-size: 13px; font-weight: 900; text-align: center; text-transform: uppercase;">${settings.labName}</div>
        <div style="font-size: 10px; text-align: center;">STAFF BADGE SLIP</div>
        <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
        <div style="display: flex; justify-content: space-between;"><span>EMP ID:</span><span style="font-weight: bold;">${m.employeeId}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>NAME:</span><span style="font-weight: bold;">${m.name.toUpperCase()}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>ROLE:</span><span>${formatRoleBadgeLabel(m.role)}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>DESIGNATION:</span><span>${m.designation}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>DEPT:</span><span>${m.department}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>PHONE:</span><span>+91 ${m.mobile}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>EMAIL:</span><span>${m.email}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>PARENTS:</span><span>${m.parentsName}</span></div>
        <div style="display: flex; justify-content: space-between;"><span>JOINED:</span><span>${m.joiningDate}</span></div>
        <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
        <div style="text-align: center; font-size: 9px;">* Authorized System Personnel *<br />LabCare Security Pass</div>
      </div>
    `;
    printIsolatedContent(html, { isThermal: true, title: `${m.employeeId} - Badge Slip` });
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between shadow-xs shrink-0">
      
      {/* Left: Mobile hamburger */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Right: Actions, Profile Dropdown, Notifications */}
      <div className="flex items-center gap-2 sm:gap-3">
        
        {/* Notifications Dropdown (Admin only) */}
        {isAdmin && (
          <div className="relative">
            <button
              onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg relative transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-slate-900">Lab Notifications ({unreadNotifs.length})</span>
                  {canAccessTab(activeUserRole, 'notifications') && (
                    <button
                      onClick={() => {
                        setActiveTab('notifications');
                        setNotifDropdownOpen(false);
                      }}
                      className="text-[11px] text-blue-600 hover:underline font-medium"
                    >
                      View All
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 hover:bg-slate-50 transition flex items-start justify-between gap-2 ${!n.read ? 'bg-blue-50/40' : ''}`}
                    >
                      <div 
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.linkTab && canAccessTab(activeUserRole, n.linkTab)) {
                            setActiveTab(n.linkTab);
                          }
                          setNotifDropdownOpen(false);
                        }}
                        className="flex items-start gap-2 cursor-pointer flex-1"
                      >
                        <AlertCircle className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${
                          n.type === 'CRITICAL' ? 'text-red-500' :
                          n.type === 'REPORT' ? 'text-emerald-500' : 'text-blue-500'
                        }`} />
                        <div>
                          <div className="font-semibold text-slate-800 text-xs">{n.title}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.message}</div>
                          <div className="text-[9px] text-slate-400 font-mono mt-1">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(n.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer shrink-0"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Patient Portal Public Services Status & 1-Click Toggle Popover (Admin only) */}
        {isAdmin && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setServicesDropdownOpen(!servicesDropdownOpen)}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition shadow-2xs ${
                settings.enableBookSampleCollection !== false && settings.enableDownloadReports !== false
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
              }`}
              title="Public Patient Portal Features Availability"
            >
              <span className={`w-2 h-2 rounded-full ${
                settings.enableBookSampleCollection !== false && settings.enableDownloadReports !== false
                  ? 'bg-emerald-600 animate-pulse'
                  : 'bg-amber-600'
              }`} />
              <span>Portal Services</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${servicesDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {servicesDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 text-xs space-y-3 animate-in fade-in zoom-in-95 duration-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600" />
                    Patient Portal Services
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setServicesDropdownOpen(false);
                    }}
                    className="text-[10px] text-blue-600 font-bold hover:underline"
                  >
                    Manage in Settings
                  </button>
                </div>

                {/* Service 1: Book Diagnostic Sample Collection */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>Book Sample Collection</span>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      settings.enableBookSampleCollection !== false
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      {settings.enableBookSampleCollection !== false ? 'Live' : 'Deactivated'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateSettings({ enableBookSampleCollection: true })}
                      className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition ${
                        settings.enableBookSampleCollection !== false
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ enableBookSampleCollection: false })}
                      className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition ${
                        settings.enableBookSampleCollection === false
                          ? 'bg-amber-600 text-white'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      Deactivate
                    </button>
                  </div>
                </div>

                {/* Service 2: Download Your Reports */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      <span>Download Your Reports</span>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      settings.enableDownloadReports !== false
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      {settings.enableDownloadReports !== false ? 'Live' : 'Deactivated'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateSettings({ enableDownloadReports: true })}
                      className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition ${
                        settings.enableDownloadReports !== false
                          ? 'bg-blue-600 text-white'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ enableDownloadReports: false })}
                      className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition ${
                        settings.enableDownloadReports === false
                          ? 'bg-amber-600 text-white'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      Deactivate
                    </button>
                  </div>
                </div>

                <div className="text-[10px] text-slate-500 text-center pt-1 border-t border-slate-100">
                  Deactivated services show: <span className="font-semibold text-amber-800">"Temporarily Unavailable, we will be soon Live"</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Header Inactivity Auto-Logout Indicator Badge */}
        {canAccessTab(activeUserRole, 'settings') ? (
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs cursor-pointer group"
            title="Inactivity Security: Click to configure session timeout settings"
          >
            <Clock className="w-3.5 h-3.5 text-blue-600 group-hover:scale-110 transition" />
            <span className="text-[11px] text-slate-600">
              Auto-Logout: <strong className="text-slate-900">{settings.sessionTimeoutMinutes === 0 ? 'Off' : `${settings.sessionTimeoutMinutes ?? 30}m`}</strong>
            </span>
          </button>
        ) : (
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 shadow-2xs"
            title="Inactivity Auto-Logout Security Active"
          >
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[11px] text-slate-600">
              Auto-Logout: <strong className="text-slate-900">{settings.sessionTimeoutMinutes === 0 ? 'Off' : `${settings.sessionTimeoutMinutes ?? 30}m`}</strong>
            </span>
          </div>
        )}

        {/* Header Page Refresh Button */}
        <button
          type="button"
          onClick={handlePageRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs"
          title="Refresh Page & Sync Data"
        >
          <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>

        {/* Top-Right Admin & Staff Profile Pill & Menu */}
        <div className="relative">
          {currentStaffUser ? (
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-slate-50/80 transition shadow-xs group"
              title="Admin & Staff Profile"
            >
              {/* Photo Avatar or Initial */}
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-blue-700 to-teal-600 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden flex-shrink-0">
                {currentStaffUser.photoUrl ? (
                  <img src={currentStaffUser.photoUrl} alt={currentStaffUser.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{currentStaffUser.name.charAt(0)}</span>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
              </div>

              {/* Name & Role Text */}
              <div className="text-left hidden sm:block">
                <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition leading-tight truncate max-w-[120px]">
                  {currentStaffUser.name.split(' ')[0]}
                </div>
                <div className="text-[10px] font-medium text-slate-500 leading-tight">
                  {currentStaffUser.role === 'SUPER_ADMIN' ? 'Admin' :
                   currentStaffUser.role === 'PATHOLOGIST' ? 'Pathologist' :
                   currentStaffUser.role === 'TECHNICIAN' ? 'Technologist' :
                   currentStaffUser.role === 'RECEPTIONIST' ? 'Receptionist' :
                   currentStaffUser.role === 'PHLEBOTOMIST' ? 'Phlebotomist' : currentStaffUser.role}
                </div>
              </div>

              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${profileDropdownOpen ? 'rotate-180 text-blue-600' : ''}`} />
            </button>
          ) : (
            <button
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Staff Login</span>
            </button>
          )}

          {/* Profile Dropdown Menu */}
          {profileDropdownOpen && currentStaffUser && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 text-xs">
              
              {/* User Overview Card */}
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 rounded-t-xl">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-700 to-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-md overflow-hidden flex-shrink-0">
                    {currentStaffUser.photoUrl ? (
                      <img src={currentStaffUser.photoUrl} alt={currentStaffUser.name} className="w-full h-full object-cover" />
                    ) : (
                      currentStaffUser.name.charAt(0)
                    )}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="font-extrabold text-slate-900 truncate text-sm">
                      {currentStaffUser.name}
                    </h4>
                    <p className="text-[11px] text-blue-600 font-semibold truncate">
                      {currentStaffUser.designation}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono text-[10px] bg-slate-200/70 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                        {currentStaffUser.employeeId}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${getRoleBadgeStyle(currentStaffUser.role)}`}>
                        {formatRoleBadgeLabel(currentStaffUser.role)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[11px] text-slate-600 space-y-0.5">
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{currentStaffUser.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span>+91 {currentStaffUser.mobile}</span>
                  </div>
                </div>
              </div>

              {/* Actions List */}
              <div className="py-1">
                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full text-left px-4 py-2.5 flex items-center gap-2.5 text-slate-700 hover:bg-blue-50/80 hover:text-blue-700 transition font-medium"
                >
                  <User className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-semibold text-xs">View My Complete Details</div>
                    <div className="text-[10px] text-slate-400">Parents, salary, credentials & full dossier</div>
                  </div>
                </button>

                <div className="my-1 border-t border-slate-100"></div>

                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    logoutStaffUser();
                  }}
                  className="w-full text-left px-4 py-2 flex items-center gap-2.5 text-red-600 hover:bg-red-50 transition font-semibold"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Log Out ({currentStaffUser.name.split(' ')[0]})</span>
                </button>
              </div>

            </div>
          )}
        </div>

      </div>

      {/* MODAL 1: Complete Staff Profile & Dossier */}
      {showProfileModal && activeUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-slate-100 my-8">
            <button
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Top Identity Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-slate-200 pb-4 mb-4 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-tr from-blue-700 to-teal-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-md shadow-blue-500/20 overflow-hidden flex-shrink-0">
                  {activeUser.photoUrl ? (
                    <img src={activeUser.photoUrl} alt={activeUser.name} className="w-full h-full object-cover" />
                  ) : (
                    activeUser.name.charAt(0)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                      {activeUser.employeeId}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded font-semibold ${getRoleBadgeStyle(activeUser.role)}`}>
                      {formatRoleBadgeLabel(activeUser.role)}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {activeUser.name}
                  </h3>
                  <p className="text-xs text-teal-700 font-semibold">
                    {activeUser.designation} • {activeUser.department}
                  </p>
                </div>
              </div>

              {/* Isolated Print Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printStaffDossierA4(activeUser)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" /> Print A4
                </button>

                <button
                  type="button"
                  onClick={() => printStaffBadgeThermal(activeUser)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-semibold shadow-xs transition font-mono border border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-400" /> 88mm Thermal
                </button>
              </div>
            </div>

            {/* Login Credentials Alert Card */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 mb-5 text-xs">
              <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-blue-600" /> System Authentication & Login Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block font-sans">Login Email:</span>
                  <span className="font-bold text-slate-900">{activeUser.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block font-sans">Login Password:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-bold text-slate-900">
                      {showDossierPassword ? activeUser.loginPassword : '••••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDossierPassword(!showDossierPassword)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-blue-100 transition"
                      title={showDossierPassword ? 'Hide password' : 'Show password'}
                    >
                      {showDossierPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyPassword(activeUser.loginPassword)}
                      className={`p-1 rounded transition flex items-center gap-1 ${
                        copiedText ? 'bg-emerald-100 text-emerald-700' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-100'
                      }`}
                      title="Copy password to clipboard"
                    >
                      {copiedText ? (
                        <span className="text-[10px] font-sans font-bold text-emerald-700">Copied!</span>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Personnel & Family Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-5">
              
              {/* Personal & Demographics */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5 text-blue-800">
                  <User className="w-4 h-4" /> Personal & Demographics
                </h4>
                <div className="space-y-1.5 text-slate-600">
                  <div>Parents' Name: <strong className="text-slate-900">{activeUser.parentsName}</strong></div>
                  <div>Age / Gender: <strong className="text-slate-900">{activeUser.age} Yrs / {activeUser.gender}</strong></div>
                  <div>Blood Group: <strong className="text-slate-900">{activeUser.bloodGroup}</strong></div>
                  <div>Date of Birth: <strong className="text-slate-900">{activeUser.dob}</strong></div>
                  <div>National ID / Aadhaar: <strong className="text-slate-900">{activeUser.nationalId || 'N/A'}</strong></div>
                  <div>Primary Mobile: <strong className="text-slate-900 font-mono">+91 {activeUser.mobile}</strong></div>
                  {activeUser.altMobile && <div>Alt Mobile: <strong className="text-slate-900 font-mono">+91 {activeUser.altMobile}</strong></div>}
                </div>
              </div>

              {/* Employment & Payroll */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5 text-blue-800">
                  <Briefcase className="w-4 h-4" /> Employment & Compensation
                </h4>
                <div className="space-y-1.5 text-slate-600">
                  <div>Department: <strong className="text-slate-900">{activeUser.department}</strong></div>
                  <div>Qualification: <strong className="text-slate-900">{activeUser.qualification || 'N/A'}</strong></div>
                  <div>Duty Schedule: <strong className="text-slate-900">{activeUser.dutySchedule}</strong></div>
                  <div>Date of Joining: <strong className="text-slate-900">{activeUser.joiningDate}</strong></div>
                  <div>Monthly Salary: <strong className="text-slate-900 font-mono">₹{activeUser.salaryMonthly?.toLocaleString('en-IN')}</strong></div>
                  <div>Bank Name: <strong className="text-slate-900">{activeUser.bankName || 'HDFC Bank Ltd'}</strong></div>
                  <div>Bank Account: <strong className="text-slate-900 font-mono">{activeUser.bankAccountNumber || '••••••••'}</strong></div>
                  <div>Bank IFSC: <strong className="text-slate-900 font-mono">{activeUser.bankIfsc || 'HDFC0000084'}</strong></div>
                </div>
              </div>

              {/* Residential Address */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5 text-blue-800">
                  <MapPin className="w-4 h-4" /> Residential Address
                </h4>
                <div className="text-slate-700 leading-relaxed">
                  <p className="font-semibold text-slate-900">{activeUser.address}</p>
                  <p>{activeUser.city}, {activeUser.district || activeUser.city}</p>
                  <p>{activeUser.state} - {activeUser.pincode}</p>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5 text-blue-800">
                  <Phone className="w-4 h-4" /> Emergency Contact
                </h4>
                <div className="space-y-1 text-slate-700">
                  <div>Contact Person: <strong className="text-slate-900">{activeUser.emergencyContactName}</strong></div>
                  <div>Relationship: <strong className="text-slate-900">{activeUser.emergencyContactRelation}</strong></div>
                  <div>Emergency Phone: <strong className="text-slate-900 font-mono">+91 {activeUser.emergencyContactPhone}</strong></div>
                </div>
              </div>

            </div>

            {/* Granular Permissions */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 text-xs">
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" /> Authorized Role Permissions & Capabilities
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(activeUser.permissions || []).map((p, idx) => (
                  <span key={idx} className="bg-teal-50 border border-teal-200 text-teal-800 px-2 py-0.5 rounded text-[11px] font-medium">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold shadow-xs transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Staff Sign In */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-7 relative border border-slate-100">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Staff & Admin Sign In
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Enter your registered email address or 10-digit mobile number and password to access the LIMS.
              </p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email or Mobile Number *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="admin@labcare.diagnostics.in or 9820099887"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Login Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setShowForgotPasswordModal(true);
                    }}
                    className="text-[11px] text-blue-600 hover:underline font-semibold"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                    required
                  />
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                Sign In to System
              </button>
            </form>

            {/* Quick Demo Switch Pills */}
            <div className="mt-5 pt-4 border-t border-slate-100 text-xs">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-2">
                Quick One-Click Demo Sign-In
              </span>
              <div className="flex flex-wrap gap-1.5">
                {staff.slice(0, 4).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      loginStaffUser(s.email, s.loginPassword);
                      setShowLoginModal(false);
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-[11px] font-medium border border-slate-200 transition text-left"
                  >
                    {s.name.split(' ')[0]} ({s.role === 'SUPER_ADMIN' ? 'Admin' : s.role})
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 3: Forgot / Change Password */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-7 relative border border-slate-100">
            <button
              onClick={() => setShowForgotPasswordModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs">
                <Key className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Reset / Change Staff Password
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Verify your registered account email or mobile number, then set your new security password.
              </p>
            </div>

            {resetError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            {resetSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Password successfully updated! You can now use your new password.</span>
              </div>
            )}

            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Registered Email or Mobile Number *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="admin@labcare.diagnostics.in or 9820099887"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    required
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter at least 4 characters"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                    required
                  />
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordModal(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5"
                >
                  <Key className="w-3.5 h-3.5" />
                  Save New Password
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </header>
  );
};
