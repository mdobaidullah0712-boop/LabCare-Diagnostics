import { UserRole } from '../types';

/**
 * Strict Role-Based Access Control (RBAC) Module Permissions
 * 
 * 1. INVENTORY MANAGER (Inventory & Consumables Officer):
 *    - Reagents & Consumables Warehouse / Inventory & Stock Management ('inventory')
 *    - Biomedical Instrumentation & Quality Assurance / Laboratory Equipment & Calibration Logs ('equipment')
 * 
 * 2. Accountant (Finance & Accounts Manager):
 *    - Human Resources & Financial Disbursements / Salari Management ('salary-management')
 *    - Treasury, Cash Counter & Expenses / Accounts & Financial Ledger ('accounts')
 *    - Business Intelligence & MIS Reports / Comprehensive Laboratory Analytics & Export ('analytics')
 * 
 * 3. RECEPTIONIST (Front Desk & Patient Care Executive):
 *    - Clinical Demographics & Master Directory / Patient Management & Registration ('patients')
 *    - Point-of-Sale (POS) & Invoice Generation / Diagnostic Test Booking & Billing Desk ('booking')
 * 
 * 4. Phlebotomist (Lead Phlebotomist & Sample Curator):
 *    - Scheduling & Phlebotomy Visits / Appointment & Home Collection Management ('appointments')
 *    - Phlebotomy & Specimen Accessioning / Sample Tested & Send For Report Entry ('samples')
 * 
 * 5. Lab Technologist (Senior Medical Laboratory Technologist):
 *    - Phlebotomy & Specimen Accessioning / Sample Tested & Send For Report Entry ('samples')
 *    - Medical Technologist Workstation / Diagnostic Test Result Entry & Validation ('result-entry')
 * 
 * 6. Consultant Pathologist (Chief Consultant Pathologist & Lab Director):
 *    - Consultant Pathologist Verification Station / Diagnostic Report Review & Digital Signature ('verification')
 * 
 * 7. Super Admin (Chief Technology Officer & System Owner):
 *    - Access All modules ('*')
 */

export const ROLE_ALLOWED_TABS: Record<UserRole, string[]> = {
  INVENTORY_MANAGER: [
    'inventory',
    'equipment'
  ],
  ACCOUNTANT: [
    'salary-management',
    'salary',
    'accounts',
    'analytics'
  ],
  RECEPTIONIST: [
    'appointments',
    'patients',
    'booking'
  ],
  PHLEBOTOMIST: [
    'appointments',
    'samples'
  ],
  TECHNICIAN: [
    'samples',
    'result-entry'
  ],
  PATHOLOGIST: [
    'verification'
  ],
  SUPER_ADMIN: [
    'dashboard',
    'appointments',
    'patients',
    'tests',
    'packages',
    'booking',
    'samples',
    'result-entry',
    'verification',
    'reports',
    'doctors',
    'admin-staff',
    'staff',
    'salary-management',
    'salary',
    'inventory',
    'equipment',
    'accounts',
    'analytics',
    'notifications',
    'settings'
  ],
  LAB_ADMIN: [
    'dashboard',
    'appointments',
    'patients',
    'tests',
    'packages',
    'booking',
    'samples',
    'result-entry',
    'verification',
    'reports',
    'doctors',
    'admin-staff',
    'staff',
    'salary-management',
    'salary',
    'inventory',
    'equipment',
    'accounts',
    'analytics',
    'notifications',
    'settings'
  ],
  PATIENT: []
};

export const ROLE_DEFAULT_TAB: Record<UserRole, string> = {
  INVENTORY_MANAGER: 'inventory',
  ACCOUNTANT: 'salary-management',
  RECEPTIONIST: 'appointments',
  PHLEBOTOMIST: 'appointments',
  TECHNICIAN: 'samples',
  PATHOLOGIST: 'verification',
  SUPER_ADMIN: 'dashboard',
  LAB_ADMIN: 'dashboard',
  PATIENT: 'reports'
};

export const canAccessTab = (role: UserRole | undefined, tabId: string): boolean => {
  if (!role || role === 'PATIENT' || tabId === 'workflow') return false;
  if (role === 'SUPER_ADMIN' || role === 'LAB_ADMIN') return true;
  const allowed = ROLE_ALLOWED_TABS[role] || [];
  if (tabId === 'patients') {
    return allowed.includes('appointments') || allowed.includes('patients');
  }
  if (tabId === 'salary' && allowed.includes('salary-management')) return true;
  if (tabId === 'salary-management' && allowed.includes('salary')) return true;
  if (tabId === 'admin-staff' && allowed.includes('staff')) return true;
  if (tabId === 'staff' && allowed.includes('admin-staff')) return true;
  return allowed.includes(tabId);
};

export const getRoleDefaultTab = (role: UserRole | undefined): string => {
  if (!role) return 'dashboard';
  return ROLE_DEFAULT_TAB[role] || 'dashboard';
};
