import React from 'react';
import {
  LayoutDashboard,
  Users,
  Calendar,
  FlaskConical,
  Package,
  Receipt,
  TestTube2,
  ClipboardEdit,
  UserCheck,
  FileText,
  UserPlus,
  BadgePercent,
  Boxes,
  Cpu,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Activity,
  DollarSign
} from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { canAccessTab } from '../../utils/rbac';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSwitchToPatientPortal: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export const AdminSidebar: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  onSwitchToPatientPortal,
  isMobileOpen,
  setIsMobileOpen
}) => {
  const { notifications, reports, samples, currentStaffUser, currentRole } = useLab();

  const userRole = currentStaffUser?.role || currentRole;

  const unreadNotifsCount = notifications.filter(n => !n.read).length;
  const pendingVerificationCount = reports.filter(r => r.status === 'AWAITING_VERIFICATION').length;
  const pendingSamplesCount = samples.filter(s => s.status === 'COLLECTION_PENDING' || s.status === 'COLLECTED').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'tests', label: 'Test & Investigations', icon: FlaskConical },
    { id: 'packages', label: 'Test Packages', icon: Package },
    { id: 'booking', label: 'Billing Desk', icon: Receipt },
    { id: 'samples', label: 'Sample Tested & Send For Report Entry', icon: TestTube2, badge: pendingSamplesCount > 0 ? pendingSamplesCount : undefined, badgeColor: 'bg-amber-500' },
    { id: 'result-entry', label: 'Result Entry (Tech)', icon: ClipboardEdit },
    { id: 'verification', label: 'Report Verification', icon: UserCheck, badge: pendingVerificationCount > 0 ? pendingVerificationCount : undefined, badgeColor: 'bg-red-500' },
    { id: 'reports', label: 'Reports Management', icon: FileText },
    { id: 'doctors', label: 'Doctors & Referrals', icon: UserPlus },
    { id: 'admin-staff', label: 'Admin & Stuff Management', icon: ShieldCheck },
    { id: 'salary-management', label: 'Salari Management', icon: DollarSign },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes },
    { id: 'equipment', label: 'Equipment & QC', icon: Cpu },
    { id: 'accounts', label: 'Accounts & Expenses', icon: Wallet },
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifsCount > 0 ? unreadNotifsCount : undefined, badgeColor: 'bg-blue-500' },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  // Role-Based Access Control: Filter navigation items based on current authenticated staff role
  const allowedNavItems = navItems.filter(item => canAccessTab(userRole, item.id));

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden"
        />
      )}

      <aside className={`fixed lg:sticky top-0 bottom-0 left-0 z-50 w-64 h-screen max-h-screen bg-slate-900 text-slate-300 flex flex-col shrink-0 transition-transform duration-200 border-r border-slate-800 select-none ${
        isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        
        {/* Lab Branding Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-teal-500 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-white tracking-tight block">
                LabCare Admin
              </span>
            </div>
          </div>
        </div>

        {/* Navigation list with independent scrollbar */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3 space-y-0.5 sidebar-scrollbar text-xs">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="text-left leading-tight line-clamp-2">{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`text-[10px] font-bold text-white px-1.5 py-0.2 rounded-full ${item.badgeColor || 'bg-blue-600'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Switcher: Jump to Patient Website */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 shrink-0">
          <button
            onClick={onSwitchToPatientPortal}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white transition text-xs font-semibold group"
          >
            <div className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-teal-400" />
              <span>Patient Report Portal</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:translate-x-0.5 transition" />
          </button>
          <div className="text-[10px] text-slate-500 text-center mt-2 font-mono">
            LabCare v2.6
          </div>
        </div>

      </aside>
    </>
  );
};
