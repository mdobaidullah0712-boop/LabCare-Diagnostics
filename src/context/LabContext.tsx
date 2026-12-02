import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  safeJsonParse,
  safeStorageSetItem,
  migrateStaffRecordSecurity,
  hashPassword,
  verifyStaffPassword,
  validateStrongPassword,
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  clearLoginRateLimit,
  cryptoRandomInt,
  cryptoRandomToken
} from '../utils/security';
import {
  Patient,
  Doctor,
  DiagnosticTest,
  TestPackage,
  Appointment,
  TestBooking,
  DiagnosticSample,
  DiagnosticReport,
  InventoryItem,
  Equipment,
  ExpenseRecord,
  StaffMember,
  NotificationItem,
  LabSettings,
  UserRole,
  ReportStatus,
  SampleStatus,
  TestResultGroup,
  ActiveOtpSession,
  DispatchedSms,
  SmsGatewaySettings,
  BulkSalaryDisbursementVoucher,
  Gender
} from '../types';
import {
  INITIAL_PATIENTS,
  INITIAL_DOCTORS,
  INITIAL_TESTS,
  INITIAL_PACKAGES,
  INITIAL_BOOKINGS,
  INITIAL_SAMPLES,
  INITIAL_REPORTS,
  INITIAL_APPOINTMENTS,
  INITIAL_INVENTORY,
  INITIAL_EQUIPMENT,
  INITIAL_EXPENSES,
  INITIAL_STAFF,
  INITIAL_NOTIFICATIONS,
  INITIAL_LAB_SETTINGS,
  INITIAL_DISPATCHED_SMS,
  INITIAL_SMS_GATEWAY_SETTINGS,
  INITIAL_BULK_SALARY_VOUCHERS,
  DEFAULT_STAFF_SIGNATURES
} from '../data/mockData';
import { generateCryptographicOtp, dispatchOtpSms, sendDirectSms } from '../services/smsService';
import {
  SupabaseSyncStatus,
  SupabaseTableName,
  fetchAllPatientDomainData,
  pushAllPatientDomainDataToSupabase,
  upsertRecordsToSupabase,
  deleteRecordFromSupabase,
  mapPatientToRow,
  mapAppointmentToRow,
  mapBookingToRow,
  mapSampleToRow,
  mapReportToRow,
  mapSmsToRow
} from '../services/supabaseSyncService';
import { SUPABASE_PROJECT_ID, SUPABASE_URL } from '../lib/supabaseClient';
import {
  generateUniquePatientCredentials,
  generateUniqueReportNumber,
  generateUniqueAppointmentId,
  sanitizeAndMigrateSerialData,
  isDummyPatient,
  isDummyAppointment,
  isDummyBooking,
  isDummySample,
  isDummyReport
} from '../utils/idUtils';
import { resolveDiagnosticTestItem } from '../utils/testUtils';

export const EXCLUDED_INVOICE_NUMBERS = ['INV-2026-09046', 'INV-2026-09059', 'INV-2026-09058', 'INV-2026-09060'];
export const EXCLUDED_REPORT_IDS = ['RPT-2026-9041', 'RPT-2026-4815'];

interface LabContextType {
  // Current user & role
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  currentStaffUser: StaffMember | null;
  loginStaffUser: (emailOrMobile: string, password: string) => { success: boolean; staff?: StaffMember; error?: string };
  logoutStaffUser: () => void;
  switchStaffUser: (staffId: string) => void;
  refreshData: () => void;

  // Master State
  patients: Patient[];
  doctors: Doctor[];
  tests: DiagnosticTest[];
  packages: TestPackage[];
  bookings: TestBooking[];
  samples: DiagnosticSample[];
  reports: DiagnosticReport[];
  appointments: Appointment[];
  inventory: InventoryItem[];
  equipment: Equipment[];
  expenses: ExpenseRecord[];
  staff: StaffMember[];
  notifications: NotificationItem[];
  settings: LabSettings;

  // Patient Actions
  addPatient: (patient: Omit<Patient, 'id' | 'refNumber' | 'registrationDate'>) => { success: boolean; patient?: Patient; error?: string };
  updatePatient: (id: string, data: Partial<Patient>) => void;
  deletePatient: (id: string) => void;

  // Appointments
  addAppointment: (apt: Omit<Appointment, 'id' | 'createdAt'>) => Appointment;
  updateAppointment: (id: string, data: Partial<Appointment>) => void;
  deleteAppointment: (id: string) => void;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;

  // Tests & Packages
  addTest: (test: Omit<DiagnosticTest, 'id'>) => void;
  updateTest: (id: string, test: Partial<DiagnosticTest>) => void;
  deleteTest: (id: string) => void;
  addPackage: (pkg: Omit<TestPackage, 'id'>) => void;
  updatePackage: (id: string, pkg: Partial<TestPackage>) => void;
  deletePackage: (id: string) => void;

  // Booking & Billing
  createBooking: (bookingData: {
    patientId: string;
    testIds: string[];
    packageIds: string[];
    discountAmount: number;
    discountPercent: number;
    paidAmount: number;
    paymentMethod: TestBooking['paymentMethod'];
    referringDoctorId?: string;
  }) => { success: boolean; booking?: TestBooking; error?: string };
  payDueBalance: (
    patientId: string,
    amountPaid: number,
    paymentMethod: TestBooking['paymentMethod'],
    notes?: string
  ) => { success: boolean; receiptNumber?: string; previousBalance?: number; newBalance?: number; error?: string };
  updateBooking: (id: string, data: Partial<TestBooking>) => void;
  deleteBooking: (id: string) => void;

  // Sample Management
  addSample: (sampleData: Omit<DiagnosticSample, 'id' | 'barcode'> & { barcode?: string }) => DiagnosticSample;
  updateSample: (id: string, data: Partial<DiagnosticSample>) => void;
  deleteSample: (id: string) => void;
  updateSampleStatus: (sampleId: string, status: SampleStatus, reason?: string) => void;

  // Result & Report Management
  saveResultsDraft: (reportId: string, testGroups: TestResultGroup[], remarks: string, interpretation: string) => void;
  submitForVerification: (reportId: string, testGroups: TestResultGroup[], remarks: string, interpretation: string) => void;
  verifyAndPublishReport: (reportId: string, pathologistName: string, pathologistDesignation: string, remarks?: string, interpretation?: string, pathologistSignatureUrl?: string) => void;
  rejectReport: (reportId: string, remarks: string) => void;
  sendBackForCorrection: (reportId: string, remarks: string) => void;
  recordReportDownload: (reportId: string) => void;
  deleteReport: (reportId: string) => void;
  updateReportDemographics: (reportId: string, demographics: {
    patientName: string;
    age: number;
    gender: Gender;
    mobile: string;
    parentOrSpouseName?: string;
    referringDoctorName?: string;
  }) => void;

  // Inventory & Equipment
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'status'>) => void;
  updateInventoryStock: (id: string, newStock: number) => void;
  updateInventoryItem: (id: string, data: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;
  addEquipment: (eq: Omit<Equipment, 'id'>) => void;
  updateEquipment: (id: string, eq: Partial<Equipment>) => void;
  deleteEquipment: (id: string) => void;

  // Staff & Admin Management
  addStaffMember: (member: Omit<StaffMember, 'id'>) => { success: boolean; error?: string };
  updateStaffMember: (id: string, data: Partial<StaffMember>) => void;
  deleteStaffMember: (id: string) => void;
  resetStaffPassword: (id: string, newPassword: string) => { success: boolean; error?: string };
  changeOwnPassword: (currentPassword: string, newPassword: string) => { success: boolean; error?: string };

  // Doctors & Referral Management
  addDoctor: (doctor: Omit<Doctor, 'id'> & { id?: string }) => { success: boolean; error?: string };
  updateDoctor: (id: string, data: Partial<Doctor>) => void;
  deleteDoctor: (id: string) => void;

  // Accounts & Expenses
  addExpense: (expense: Omit<ExpenseRecord, 'id'>) => void;
  updateExpense: (id: string, data: Partial<ExpenseRecord>) => void;
  deleteExpense: (id: string) => void;

  // Bulk Salary Disbursement Vouchers
  bulkSalaryVouchers: BulkSalaryDisbursementVoucher[];
  addBulkSalaryVoucher: (voucher: Omit<BulkSalaryDisbursementVoucher, 'id' | 'createdAt'>) => BulkSalaryDisbursementVoucher;
  deleteBulkSalaryVoucher: (id: string) => void;

  // Settings & Notifications
  updateSettings: (newSettings: Partial<LabSettings>) => void;
  markNotificationRead: (id: string) => void;
  clearAllNotifications: () => void;
  deleteNotification: (id: string) => void;
  deleteNotifications: (ids: string[]) => void;
  deleteAllNotifications: () => void;
  deleteReadNotifications: () => void;

  // Real OTP & SMS Gateway Dispatch
  dispatchedSms: DispatchedSms[];
  smsGatewaySettings: SmsGatewaySettings;
  latestDispatchedSms: DispatchedSms | null;
  activeOtpSessions: Record<string, ActiveOtpSession>;
  updateSmsGatewaySettings: (settings: Partial<SmsGatewaySettings>) => void;
  dismissLatestSms: () => void;
  clearSmsLogs: () => void;
  sendManualSms: (mobile: string, message: string) => Promise<{ success: boolean; message: string }>;

  // Patient Portal Real OTP Helpers
  requestOtp: (identifier: string) => Promise<{ 
    success: boolean; 
    message: string; 
    maskedMobile?: string; 
    patient?: Patient;
    otpCode?: string;
    smsRecord?: DispatchedSms;
  }>;
  verifyOtp: (identifier: string, enteredOtp: string) => { success: boolean; patient?: Patient; reports?: DiagnosticReport[]; error?: string };

  // Cloud Supabase Sync
  supabaseStatus: SupabaseSyncStatus;
  syncToSupabase: () => Promise<SupabaseSyncStatus>;
  pullFromSupabase: () => Promise<SupabaseSyncStatus>;

  // Reset demo data
  resetAllData: () => void;
}

const LabContext = createContext<LabContextType | undefined>(undefined);

export const LabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load and sanitize records ensuring all Patient Ref/IDs, Report Numbers, and APT Numbers are non-serial
  const [sanitizedData] = useState(() => {
    let pList: Patient[] = INITIAL_PATIENTS;
    const savedP = localStorage.getItem('ldms_patients');
    if (savedP) {
      try {
        const parsedP = JSON.parse(savedP);
        if (Array.isArray(parsedP) && parsedP.length > 0) pList = parsedP;
      } catch {}
    }

    let bList: TestBooking[] = INITIAL_BOOKINGS;
    const savedB = localStorage.getItem('ldms_bookings');
    if (savedB) {
      try {
        const rawB: TestBooking[] = JSON.parse(savedB);
        if (Array.isArray(rawB)) {
          bList = rawB.filter(b => !EXCLUDED_INVOICE_NUMBERS.includes(b.invoiceNumber));
        }
      } catch {}
    }

    let sList: DiagnosticSample[] = INITIAL_SAMPLES;
    const savedS = localStorage.getItem('ldms_samples');
    if (savedS) {
      try {
        const parsedS = JSON.parse(savedS);
        if (Array.isArray(parsedS) && parsedS.length > 0) sList = parsedS;
      } catch {}
    }

    let rList: DiagnosticReport[] = INITIAL_REPORTS;
    const savedR = localStorage.getItem('ldms_reports');
    if (savedR) {
      try {
        const rawR: DiagnosticReport[] = JSON.parse(savedR);
        if (Array.isArray(rawR)) {
          rList = rawR.filter(r => !EXCLUDED_REPORT_IDS.includes(r.id) && !EXCLUDED_REPORT_IDS.includes(r.reportNumber));
        }
      } catch {}
    }

    let aList: Appointment[] = INITIAL_APPOINTMENTS;
    const savedA = localStorage.getItem('ldms_appointments');
    if (savedA) {
      try {
        const parsedA = JSON.parse(savedA);
        if (Array.isArray(parsedA) && parsedA.length > 0) aList = parsedA;
      } catch {}
    }

    // Filter out dummy patient and dummy appointment demo data
    pList = pList.filter(p => !isDummyPatient(p));
    aList = aList.filter(a => !isDummyAppointment(a));
    bList = bList.filter(b => !isDummyBooking(b));
    sList = sList.filter(s => !isDummySample(s));
    rList = rList.filter(r => !isDummyReport(r));

    const migrated = sanitizeAndMigrateSerialData(pList, bList, sList, rList, aList);

    try {
      localStorage.setItem('ldms_patients', JSON.stringify(migrated.patients));
      localStorage.setItem('ldms_bookings', JSON.stringify(migrated.bookings));
      localStorage.setItem('ldms_samples', JSON.stringify(migrated.samples));
      localStorage.setItem('ldms_reports', JSON.stringify(migrated.reports));
      localStorage.setItem('ldms_appointments', JSON.stringify(migrated.appointments));
    } catch (err) {
      console.error('Failed to sync migrated non-serial records to localStorage', err);
    }

    return migrated;
  });

  // Safe localStorage reader helper
  const readStoredArray = <T,>(key: string, fallback: T[]): T[] => {
    const parsed = safeJsonParse<T[]>(localStorage.getItem(key), fallback);
    return Array.isArray(parsed) ? parsed : fallback;
  };

  // Current user & role (never elevate to admin before authentication)
  const [patients, setPatients] = useState<Patient[]>(sanitizedData.patients);

  const [doctors, setDoctors] = useState<Doctor[]>(() =>
    readStoredArray('ldms_doctors', INITIAL_DOCTORS)
  );

  const [tests, setTests] = useState<DiagnosticTest[]>(() =>
    readStoredArray('ldms_tests', INITIAL_TESTS)
  );

  const [packages, setPackages] = useState<TestPackage[]>(() =>
    readStoredArray('ldms_packages', INITIAL_PACKAGES)
  );

  const [bookings, setBookings] = useState<TestBooking[]>(sanitizedData.bookings);

  const [samples, setSamples] = useState<DiagnosticSample[]>(sanitizedData.samples);

  const [reports, setReports] = useState<DiagnosticReport[]>(() => {
    return sanitizedData.reports.map(r => ({
      ...r,
      // Cap report portal downloads to maximum 3; if previously inflated > 3 from admin clicks, set to 1 for patient testing
      downloadCount: (r.downloadCount && r.downloadCount > 3) ? 1 : Math.min(3, Math.max(0, r.downloadCount || 0))
    }));
  });

  const [appointments, setAppointments] = useState<Appointment[]>(sanitizedData.appointments);

  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    readStoredArray('ldms_inventory', INITIAL_INVENTORY)
  );

  const [equipment, setEquipment] = useState<Equipment[]>(() =>
    readStoredArray('ldms_equipment', INITIAL_EQUIPMENT)
  );

  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() =>
    readStoredArray('ldms_expenses', INITIAL_EXPENSES)
  );

  const [staff, setStaff] = useState<StaffMember[]>(() => {
    const rawStaff = readStoredArray<StaffMember>('ldms_staff', []);
    const basePool = rawStaff.length > 0 && rawStaff[0].parentsName ? rawStaff : INITIAL_STAFF;
    const migrated = basePool.map((s: StaffMember) => {
      const pf = s.deductionPf !== undefined ? s.deductionPf : Math.round((s.salaryMonthly || 0) * 0.06);
      const pt = s.deductionPt !== undefined ? s.deductionPt : ((s.salaryMonthly || 0) > 15000 ? 200 : 0);
      const tds = s.deductionTds !== undefined ? s.deductionTds : ((s.salaryMonthly || 0) > 100000 ? Math.round((s.salaryMonthly || 0) * 0.05) : 0);
      const other = s.deductionOther !== undefined ? s.deductionOther : 0;
      const total = pf + pt + tds + other;
      const net = Math.max(0, (s.salaryMonthly || 0) - total);
      return migrateStaffRecordSecurity({
        ...s,
        signatureUrl: s.signatureUrl || DEFAULT_STAFF_SIGNATURES[s.role] || '',
        deductionPf: pf,
        deductionPt: pt,
        deductionTds: tds,
        deductionOther: other,
        totalDeductions: total,
        netSalaryMonthly: net
      });
    });
    safeStorageSetItem('ldms_staff', JSON.stringify(migrated));
    return migrated;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStoredArray('ldms_notifications', INITIAL_NOTIFICATIONS)
  );

  const [settings, setSettings] = useState<LabSettings>(() => {
    const parsed = safeJsonParse<Partial<LabSettings> | null>(localStorage.getItem('ldms_settings'), null);
    if (parsed && typeof parsed === 'object') {
      return {
        ...INITIAL_LAB_SETTINGS,
        ...parsed,
        enableBookSampleCollection: parsed.enableBookSampleCollection !== undefined ? parsed.enableBookSampleCollection : true,
        enableDownloadReports: parsed.enableDownloadReports !== undefined ? parsed.enableDownloadReports : true,
        sessionTimeoutMinutes: parsed.sessionTimeoutMinutes !== undefined ? parsed.sessionTimeoutMinutes : 30,
      };
    }
    return INITIAL_LAB_SETTINGS;
  });

  const [currentStaffUser, setCurrentStaffUser] = useState<StaffMember | null>(() => {
    if (typeof window === 'undefined') return null;

    // Clean up any legacy persistent autologin token
    localStorage.removeItem('ldms_current_staff_id');

    const sessionStaffId = sessionStorage.getItem('ldms_active_session_staff_id');
    if (sessionStaffId && sessionStaffId !== 'LOGGED_OUT') {
      // Enforce inactivity timeout across browser reloads
      const lastActivityTs = Number(sessionStorage.getItem('ldms_last_activity_ts') || '0');
      const timeoutMins = settings.sessionTimeoutMinutes ?? 30;
      if (timeoutMins > 0 && lastActivityTs > 0 && Date.now() - lastActivityTs >= timeoutMins * 60 * 1000) {
        sessionStorage.removeItem('ldms_active_session_staff_id');
        sessionStorage.removeItem('ldms_admin_active_tab');
        sessionStorage.setItem('ldms_inactivity_logout', 'true');
        sessionStorage.setItem('ldms_inactivity_timeout_mins', String(timeoutMins));
        return null;
      }

      const match = staff.find(s => s.id === sessionStaffId);
      if (match && match.active !== false) {
        sessionStorage.setItem('ldms_last_activity_ts', String(Date.now()));
        return migrateStaffRecordSecurity(match);
      }
    }

    return null;
  });

  const [currentRole, setCurrentRole] = useState<UserRole>(() =>
    currentStaffUser?.role || 'PATIENT'
  );

  const [dispatchedSms, setDispatchedSms] = useState<DispatchedSms[]>(() =>
    readStoredArray('ldms_dispatched_sms', INITIAL_DISPATCHED_SMS)
  );

  const [smsGatewaySettings, setSmsGatewaySettings] = useState<SmsGatewaySettings>(() => {
    const parsed = safeJsonParse<Partial<SmsGatewaySettings> | null>(
      localStorage.getItem('ldms_sms_gateway_settings'),
      null
    );
    return parsed ? { ...INITIAL_SMS_GATEWAY_SETTINGS, ...parsed } : INITIAL_SMS_GATEWAY_SETTINGS;
  });

  const [bulkSalaryVouchers, setBulkSalaryVouchers] = useState<BulkSalaryDisbursementVoucher[]>(() =>
    readStoredArray('ldms_bulk_salary_vouchers', INITIAL_BULK_SALARY_VOUCHERS)
  );

  const [activeOtpSessions, setActiveOtpSessions] = useState<Record<string, ActiveOtpSession>>({});
  const [latestDispatchedSms, setLatestDispatchedSms] = useState<DispatchedSms | null>(null);

  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseSyncStatus>({
    state: 'INITIALIZING',
    projectId: SUPABASE_PROJECT_ID,
    url: SUPABASE_URL
  });
  const supabaseReadyRef = useRef(false);
  const syncedJsonRef = useRef<Record<SupabaseTableName, string>>({
    patients: '',
    appointments: '',
    bookings: '',
    samples: '',
    reports: '',
    dispatched_sms: ''
  });
  const latestDataRef = useRef({
    patients,
    appointments,
    bookings,
    samples,
    reports,
    dispatchedSms
  });

  // Save to localStorage on state changes safely without crashing or stalling initial mount
  useEffect(() => { safeStorageSetItem('ldms_patients', JSON.stringify(patients)); }, [patients]);
  useEffect(() => { safeStorageSetItem('ldms_doctors', JSON.stringify(doctors)); }, [doctors]);
  useEffect(() => { safeStorageSetItem('ldms_tests', JSON.stringify(tests)); }, [tests]);
  useEffect(() => { safeStorageSetItem('ldms_packages', JSON.stringify(packages)); }, [packages]);
  useEffect(() => { safeStorageSetItem('ldms_bookings', JSON.stringify(bookings)); }, [bookings]);
  useEffect(() => { safeStorageSetItem('ldms_samples', JSON.stringify(samples)); }, [samples]);
  useEffect(() => { safeStorageSetItem('ldms_reports', JSON.stringify(reports)); }, [reports]);
  useEffect(() => { safeStorageSetItem('ldms_appointments', JSON.stringify(appointments)); }, [appointments]);
  useEffect(() => { safeStorageSetItem('ldms_inventory', JSON.stringify(inventory)); }, [inventory]);
  useEffect(() => { safeStorageSetItem('ldms_equipment', JSON.stringify(equipment)); }, [equipment]);
  useEffect(() => { safeStorageSetItem('ldms_expenses', JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { safeStorageSetItem('ldms_staff', JSON.stringify(staff)); }, [staff]);
  useEffect(() => { safeStorageSetItem('ldms_notifications', JSON.stringify(notifications)); }, [notifications]);
  useEffect(() => { safeStorageSetItem('ldms_settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { safeStorageSetItem('ldms_dispatched_sms', JSON.stringify(dispatchedSms)); }, [dispatchedSms]);
  useEffect(() => { safeStorageSetItem('ldms_sms_gateway_settings', JSON.stringify(smsGatewaySettings)); }, [smsGatewaySettings]);
  useEffect(() => { safeStorageSetItem('ldms_bulk_salary_vouchers', JSON.stringify(bulkSalaryVouchers)); }, [bulkSalaryVouchers]);

  const isPullingRef = useRef(false);

  // Synchronize updates across open browser tabs cleanly (debounced to avoid thrashing)
  useEffect(() => {
    let storageTimer: ReturnType<typeof setTimeout> | null = null;
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('ldms_') && !e.key.startsWith('ldms_sec_')) {
        if (storageTimer) clearTimeout(storageTimer);
        storageTimer = setTimeout(() => {
          refreshData();
        }, 150);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => {
      if (storageTimer) clearTimeout(storageTimer);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  // Initial Supabase cloud database hydration / seed
  useEffect(() => {
    let cancelled = false;

    const initSupabase = async () => {
      const res = await fetchAllPatientDomainData();
      if (cancelled) return;

      if (res.status.state !== 'CONNECTED') {
        setSupabaseStatus(res.status);
        return;
      }

      const cleanRemotePatients = res.patients.filter(p => !isDummyPatient(p));
      const cleanRemoteApts = res.appointments.filter(a => !isDummyAppointment(a));
      const cleanRemoteBookings = res.bookings.filter(
        b => !EXCLUDED_INVOICE_NUMBERS.includes(b.invoiceNumber) && !isDummyBooking(b)
      );
      const cleanRemoteSamples = res.samples.filter(s => !isDummySample(s));
      const cleanRemoteReports = res.reports.filter(
        r => !EXCLUDED_REPORT_IDS.includes(r.id) && !EXCLUDED_REPORT_IDS.includes(r.reportNumber) && !isDummyReport(r)
      );

      const totalRemote =
        cleanRemotePatients.length +
        cleanRemoteApts.length +
        cleanRemoteBookings.length +
        cleanRemoteSamples.length +
        cleanRemoteReports.length;

      const localData = latestDataRef.current;
      const totalLocal =
        localData.patients.length +
        localData.appointments.length +
        localData.bookings.length +
        localData.samples.length +
        localData.reports.length;

      if (totalRemote > 0) {
        const isFirstConnect = !localStorage.getItem('ldms_supabase_connected_once');
        const mergeById = <T extends { id: string }>(remoteArr: T[], localArr: T[]): { merged: T[]; localOnly: T[] } => {
          const remoteIds = new Set(remoteArr.map(x => x.id));
          const localOnly = isFirstConnect ? localArr.filter(x => !remoteIds.has(x.id)) : [];
          return { merged: [...remoteArr, ...localOnly], localOnly };
        };

        const pM = mergeById(cleanRemotePatients, localData.patients);
        const aM = mergeById(cleanRemoteApts, localData.appointments);
        const bM = mergeById(cleanRemoteBookings, localData.bookings);
        const sM = mergeById(cleanRemoteSamples, localData.samples);
        const rM = mergeById(cleanRemoteReports, localData.reports);
        const smsM = mergeById(res.dispatchedSms, localData.dispatchedSms);

        syncedJsonRef.current = {
          patients: JSON.stringify(cleanRemotePatients),
          appointments: JSON.stringify(cleanRemoteApts),
          bookings: JSON.stringify(cleanRemoteBookings),
          samples: JSON.stringify(cleanRemoteSamples),
          reports: JSON.stringify(cleanRemoteReports),
          dispatched_sms: JSON.stringify(res.dispatchedSms)
        };

        setPatients(pM.merged);
        setAppointments(aM.merged);
        setBookings(bM.merged);
        setSamples(sM.merged);
        setReports(rM.merged);
        if (smsM.merged.length > 0) {
          setDispatchedSms(smsM.merged);
        }

        localStorage.setItem('ldms_supabase_connected_once', 'true');
        supabaseReadyRef.current = true;

        if (
          pM.localOnly.length ||
          aM.localOnly.length ||
          bM.localOnly.length ||
          sM.localOnly.length ||
          rM.localOnly.length ||
          smsM.localOnly.length
        ) {
          const pushed = await pushAllPatientDomainDataToSupabase({
            patients: pM.merged,
            appointments: aM.merged,
            bookings: bM.merged,
            samples: sM.merged,
            reports: rM.merged,
            dispatchedSms: smsM.merged
          });
          if (!cancelled) {
            if (pushed.state === 'CONNECTED') {
              syncedJsonRef.current = {
                patients: JSON.stringify(pM.merged),
                appointments: JSON.stringify(aM.merged),
                bookings: JSON.stringify(bM.merged),
                samples: JSON.stringify(sM.merged),
                reports: JSON.stringify(rM.merged),
                dispatched_sms: JSON.stringify(smsM.merged)
              };
            }
            setSupabaseStatus(pushed);
          }
        } else {
          setSupabaseStatus(res.status);
        }
      } else if (totalLocal > 0 || localData.dispatchedSms.length > 0) {
        supabaseReadyRef.current = true;
        localStorage.setItem('ldms_supabase_connected_once', 'true');
        const pushed = await pushAllPatientDomainDataToSupabase(localData);
        if (!cancelled) {
          if (pushed.state === 'CONNECTED') {
            syncedJsonRef.current = {
              patients: JSON.stringify(localData.patients),
              appointments: JSON.stringify(localData.appointments),
              bookings: JSON.stringify(localData.bookings),
              samples: JSON.stringify(localData.samples),
              reports: JSON.stringify(localData.reports),
              dispatched_sms: JSON.stringify(localData.dispatchedSms)
            };
          }
          setSupabaseStatus(pushed);
        }
      } else {
        supabaseReadyRef.current = true;
        localStorage.setItem('ldms_supabase_connected_once', 'true');
        setSupabaseStatus(res.status);
      }
    };

    initSupabase();
    return () => {
      cancelled = true;
    };
  }, []);

  // Incremental real-time auto-sync of all patient domain changes to Supabase
  useEffect(() => {
    latestDataRef.current = { patients, appointments, bookings, samples, reports, dispatchedSms };
    if (!supabaseReadyRef.current) return;

    const timer = setTimeout(async () => {
      const tasks: Promise<{ ok: boolean; schemaMissing?: boolean; error?: string }>[] = [];
      const nextHashes = { ...syncedJsonRef.current };

      const queueIfChanged = <T,>(
        table: SupabaseTableName,
        arr: T[],
        mapper: (item: T) => Record<string, any>
      ) => {
        const serialized = JSON.stringify(arr);
        if (serialized !== syncedJsonRef.current[table]) {
          nextHashes[table] = serialized;
          if (arr.length > 0) {
            tasks.push(upsertRecordsToSupabase(table, arr.map(mapper)));
          }
        }
      };

      queueIfChanged('patients', patients, mapPatientToRow);
      queueIfChanged('appointments', appointments, mapAppointmentToRow);
      queueIfChanged('bookings', bookings, mapBookingToRow);
      queueIfChanged('samples', samples, mapSampleToRow);
      queueIfChanged('reports', reports, mapReportToRow);
      queueIfChanged('dispatched_sms', dispatchedSms, mapSmsToRow);

      if (tasks.length === 0) return;

      const results = await Promise.all(tasks);
      const failed = results.find(r => !r.ok);
      if (failed) {
        setSupabaseStatus(prev => ({
          ...prev,
          state: failed.schemaMissing ? 'SCHEMA_REQUIRED' : 'ERROR',
          errorMessage: failed.error
        }));
      } else {
        syncedJsonRef.current = nextHashes;
        setSupabaseStatus({
          state: 'CONNECTED',
          projectId: SUPABASE_PROJECT_ID,
          url: SUPABASE_URL,
          lastSyncedAt: new Date().toISOString(),
          remoteCounts: {
            patients: patients.length,
            appointments: appointments.length,
            bookings: bookings.length,
            samples: samples.length,
            reports: reports.length,
            dispatched_sms: dispatchedSms.length
          }
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [patients, appointments, bookings, samples, reports, dispatchedSms]);

  // Actions
  const addPatient = (patientData: Omit<Patient, 'id' | 'refNumber' | 'registrationDate'>) => {
    // Generate unique, non-serial Patient ID and Patient Ref (no 8825, 8826, 8827)
    const { id: newPatId, refNumber: newRef } = generateUniquePatientCredentials(patients);
    const newPatient: Patient = {
      ...patientData,
      id: newPatId,
      refNumber: newRef,
      registrationDate: new Date().toISOString(),
      outstandingBalance: 0,
      paymentStatus: 'UNPAID'
    };

    setPatients(prev => {
      const updated = [newPatient, ...prev];
      localStorage.setItem('ldms_patients', JSON.stringify(updated));
      return updated;
    });

    // Send notification
    const newNotif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'New Patient Registered',
      message: `${newPatient.name} (Ref: ${newPatient.refNumber}) was registered successfully.`,
      type: 'INFO',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'patients'
    };
    setNotifications(prev => [newNotif, ...prev]);

    return { success: true, patient: newPatient };
  };

  const updatePatient = (id: string, data: Partial<Patient>) => {
    setPatients(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, ...data } : p);
      localStorage.setItem('ldms_patients', JSON.stringify(updated));
      return updated;
    });
  };

  const deletePatient = (id: string) => {
    setPatients(prev => prev.filter(p => p.id !== id));
    void deleteRecordFromSupabase('patients', id);
  };

  const addAppointment = (aptData: Omit<Appointment, 'id' | 'createdAt'>) => {
    // Generate unique, non-serial APT number (no serial increments)
    const newAptId = generateUniqueAppointmentId(appointments, patients);

    const newApt: Appointment = {
      ...aptData,
      id: newAptId,
      createdAt: new Date().toISOString()
    };

    setAppointments(prev => {
      const updated = [newApt, ...prev];
      localStorage.setItem('ldms_appointments', JSON.stringify(updated));
      return updated;
    });

    return newApt;
  };

  const updateAppointment = (id: string, data: Partial<Appointment>) => {
    setAppointments(prev => {
      const updated = prev.map(a => a.id === id ? { ...a, ...data } : a);
      localStorage.setItem('ldms_appointments', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteAppointment = (id: string) => {
    setAppointments(prev => {
      const updated = prev.filter(a => a.id !== id);
      localStorage.setItem('ldms_appointments', JSON.stringify(updated));
      return updated;
    });
    void deleteRecordFromSupabase('appointments', id);
  };

  const updateAppointmentStatus = (id: string, status: Appointment['status']) => {
    setAppointments(prev => {
      const updated = prev.map(a => a.id === id ? { ...a, status } : a);
      localStorage.setItem('ldms_appointments', JSON.stringify(updated));
      return updated;
    });
  };

  const addTest = (testData: Omit<DiagnosticTest, 'id'>) => {
    const newTest: DiagnosticTest = {
      ...testData,
      id: `TEST-${Date.now().toString().slice(-4)}`
    };
    setTests(prev => [...prev, newTest]);
  };

  const updateTest = (id: string, testData: Partial<DiagnosticTest>) => {
    setTests(prev => prev.map(t => t.id === id ? { ...t, ...testData } : t));
  };

  const deleteTest = (id: string) => {
    setTests(prev => prev.filter(t => t.id !== id));
  };

  const addPackage = (pkgData: Omit<TestPackage, 'id'>) => {
    const newPkg: TestPackage = {
      ...pkgData,
      id: `PKG-${Date.now().toString().slice(-4)}`
    };
    setPackages(prev => [...prev, newPkg]);
  };

  const updatePackage = (id: string, pkgData: Partial<TestPackage>) => {
    setPackages(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, ...pkgData } : p);
      localStorage.setItem('ldms_packages', JSON.stringify(updated));
      return updated;
    });
  };

  const deletePackage = (id: string) => {
    setPackages(prev => {
      const updated = prev.filter(p => p.id !== id);
      localStorage.setItem('ldms_packages', JSON.stringify(updated));
      return updated;
    });
  };

  const createBooking = (bookingData: {
    patientId: string;
    testIds: string[];
    packageIds: string[];
    discountAmount: number;
    discountPercent: number;
    paidAmount: number;
    paymentMethod: TestBooking['paymentMethod'];
    referringDoctorId?: string;
  }) => {
    const patient = patients.find(p => p.id === bookingData.patientId);
    if (!patient) return { success: false, error: 'Patient not found' };

    // Calculate total amount (supporting both Master Catalog & Manual Custom tests)
    let subtotal = 0;
    const allSelectedTestNames: string[] = [];

    bookingData.testIds.forEach(tId => {
      const resolved = resolveDiagnosticTestItem(tId, tests);
      subtotal += resolved.price;
      if (!allSelectedTestNames.includes(resolved.name)) {
        allSelectedTestNames.push(resolved.name);
      }
    });

    bookingData.packageIds.forEach(pId => {
      const p = packages.find(item => item.id === pId);
      if (p) {
        subtotal += p.packagePrice;
        if (!allSelectedTestNames.includes(p.name)) {
          allSelectedTestNames.push(p.name);
        }
      }
    });

    const netPayable = Math.max(0, subtotal - bookingData.discountAmount);
    const dueAmount = Math.max(0, netPayable - bookingData.paidAmount);

    const maxBookingNum = bookings.reduce((max, b) => {
      const match = (b.invoiceNumber || '').match(/INV-2026-0?(\d+)/) || (b.id || '').match(/BKG-(\d+)/);
      const val = match ? parseInt(match[1], 10) : 0;
      return val > max ? val : max;
    }, 9061);
    const bookingNum = maxBookingNum + 1;
    const bookingId = `BKG-${bookingNum}`;
    const invoiceNum = `INV-2026-0${bookingNum}`;

    const referringDoc = doctors.find(d => d.id === bookingData.referringDoctorId);

    const newBooking: TestBooking = {
      id: bookingId,
      invoiceNumber: invoiceNum,
      patientId: patient.id,
      patientRef: patient.refNumber,
      patientName: patient.name,
      patientAge: patient.age,
      patientGender: patient.gender,
      mobile: patient.mobile,
      bookingDate: new Date().toISOString(),
      testIds: bookingData.testIds,
      packageIds: bookingData.packageIds,
      totalAmount: subtotal,
      discountAmount: bookingData.discountAmount,
      discountPercent: bookingData.discountPercent,
      netPayable: netPayable,
      paidAmount: bookingData.paidAmount,
      dueAmount: dueAmount,
      paymentMethod: bookingData.paymentMethod,
      referringDoctorId: bookingData.referringDoctorId,
      referringDoctorName: referringDoc ? referringDoc.name : undefined,
      status: 'PENDING_SAMPLE'
    };

    // Sync updated tests, outstanding balance, and payment status back onto patient record
    const syncedTestIds = bookingData.testIds.length > 0 ? bookingData.testIds : (patient.selectedTestIds || []);
    const syncedTestNames = allSelectedTestNames.length > 0 ? allSelectedTestNames : (patient.selectedTestNames || []);

    if (dueAmount > 0) {
      updatePatient(patient.id, { 
        selectedTestIds: syncedTestIds,
        selectedTestNames: syncedTestNames,
        outstandingBalance: (patient.outstandingBalance || 0) + dueAmount,
        paymentStatus: 'UNPAID'
      });
    } else {
      updatePatient(patient.id, { 
        selectedTestIds: syncedTestIds,
        selectedTestNames: syncedTestNames,
        outstandingBalance: 0,
        paymentStatus: 'PAID'
      });
    }

    // Invoice completed - only add to bookings & persist immediately to localStorage
    setBookings(prev => {
      const updated = [newBooking, ...prev];
      localStorage.setItem('ldms_bookings', JSON.stringify(updated));
      return updated;
    });

    // Send in-app notification
    const newNotif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'New Booking & Invoice Generated',
      message: `${invoiceNum} created for ${patient.name}. Collected ₹${bookingData.paidAmount} via ${bookingData.paymentMethod}.`,
      type: 'PAYMENT',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'booking'
    };
    setNotifications(prev => [newNotif, ...prev]);

    return { success: true, booking: newBooking };
  };

  const payDueBalance = (
    patientId: string,
    amountPaid: number,
    paymentMethod: TestBooking['paymentMethod'],
    notes?: string
  ): { success: boolean; receiptNumber?: string; previousBalance?: number; newBalance?: number; error?: string } => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) {
      return { success: false, error: 'Patient record not found.' };
    }

    if (amountPaid <= 0) {
      return { success: false, error: 'Please enter a valid payment amount greater than zero.' };
    }

    const previousBalance = patient.outstandingBalance || 0;
    const newBalance = Math.max(0, previousBalance - amountPaid);
    const receiptNum = `RCP-2026-${10000 + cryptoRandomInt(90000)}`;

    // 1. Update patient outstanding balance and payment status
    updatePatient(patientId, { 
      outstandingBalance: newBalance,
      paymentStatus: newBalance === 0 ? 'PAID' : 'UNPAID'
    });

    // 2. Allocate payment to patient's pending bookings (reducing dueAmount)
    let unallocated = amountPaid;
    setBookings(prev => {
      const updated = prev.map(b => {
        const matchesPatient = b.patientId === patientId ||
          (patient.refNumber && b.patientRef === patient.refNumber) ||
          (b.patientName && patient.name && b.patientName.toLowerCase().trim() === patient.name.toLowerCase().trim());

        if (matchesPatient) {
          if (newBalance === 0) {
            // Patient due balance is fully paid! Clear remaining due
            return {
              ...b,
              paidAmount: b.netPayable,
              dueAmount: 0
            };
          } else if (b.dueAmount > 0 && unallocated > 0) {
            const deduction = Math.min(b.dueAmount, unallocated);
            unallocated -= deduction;
            return {
              ...b,
              paidAmount: b.paidAmount + deduction,
              dueAmount: Math.max(0, b.dueAmount - deduction)
            };
          }
        }
        return b;
      });
      localStorage.setItem('ldms_bookings', JSON.stringify(updated));
      return updated;
    });

    // 3. Add to notification log
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Due Balance Payment Collected',
      message: `Received ₹${amountPaid} via ${paymentMethod} from ${patient.name} (${patient.refNumber}). Remaining Due: ₹${newBalance}. Receipt #${receiptNum}`,
      type: 'PAYMENT',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'booking'
    };
    setNotifications(prev => [notif, ...prev]);

    return {
      success: true,
      receiptNumber: receiptNum,
      previousBalance,
      newBalance
    };
  };

  const updateBooking = (id: string, data: Partial<TestBooking>) => {
    setBookings(prev => {
      const updated = prev.map(b => b.id === id ? { ...b, ...data } : b);
      localStorage.setItem('ldms_bookings', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteBooking = (id: string) => {
    const target = bookings.find(b => b.id === id || b.invoiceNumber === id);
    setBookings(prev => {
      const updated = prev.filter(b => b.id !== id && b.invoiceNumber !== id);
      localStorage.setItem('ldms_bookings', JSON.stringify(updated));
      return updated;
    });
    if (target?.id) {
      void deleteRecordFromSupabase('bookings', target.id);
    }
  };

  const buildTestGroupsFromNames = (testNames: string[]): TestResultGroup[] => {
    const groups: TestResultGroup[] = [];
    const seenTestIds = new Set<string>();
    const seenTestNames = new Set<string>();

    const pushCatalogTest = (matchedTest: DiagnosticTest) => {
      if (seenTestIds.has(matchedTest.id)) return;
      seenTestIds.add(matchedTest.id);
      seenTestNames.add(matchedTest.name.toLowerCase().trim());

      if (matchedTest.parameters && matchedTest.parameters.length > 0) {
        groups.push({
          testId: matchedTest.id,
          testName: matchedTest.name,
          category: matchedTest.category || 'General Pathology',
          parameters: matchedTest.parameters.map(param => {
            const matchingRange = param.referenceRanges?.[0];
            const rangeStr = matchingRange
              ? matchingRange.textRange || `${matchingRange.normalMin} - ${matchingRange.normalMax}`
              : '';
            return {
              parameterId: param.id,
              parameterName: param.name,
              observedValue: '',
              unit: param.unit || '',
              referenceRangeText: rangeStr,
              flag: 'NORMAL',
              method: param.method || ''
            };
          })
        });
      } else {
        groups.push({
          testId: matchedTest.id,
          testName: matchedTest.name,
          category: matchedTest.category || 'General Pathology',
          parameters: [
            {
              parameterId: `PARAM-${Date.now()}-${cryptoRandomToken(3)}`,
              parameterName: matchedTest.name,
              observedValue: '',
              unit: '',
              referenceRangeText: 'Standard',
              flag: 'NORMAL',
              method: 'Automated Analyzer'
            }
          ]
        });
      }
    };

    (testNames || []).forEach(rawName => {
      const cleanName = String(rawName || '').trim();
      if (!cleanName) return;

      // 1. Package match check
      const matchedPkg = packages.find(
        p => p.name.toLowerCase().trim() === cleanName.toLowerCase() || p.id === cleanName
      );
      if (matchedPkg && matchedPkg.includedTestIds?.length) {
        matchedPkg.includedTestIds.forEach(tid => {
          const pkgTest = tests.find(t => t.id === tid);
          if (pkgTest) pushCatalogTest(pkgTest);
        });
        return;
      }

      // 2. Catalog/Custom resolution via shared resolver
      const resolved = resolveDiagnosticTestItem(cleanName, tests);
      const matchedTest =
        tests.find(t => t.id === resolved.id) ||
        tests.find(
          t =>
            t.name.toLowerCase().trim() === cleanName.toLowerCase() ||
            t.code.toLowerCase().trim() === cleanName.toLowerCase() ||
            cleanName.toLowerCase().includes(t.name.toLowerCase()) ||
            t.name.toLowerCase().includes(cleanName.toLowerCase())
        );

      if (matchedTest) {
        pushCatalogTest(matchedTest);
      } else {
        const key = resolved.name.toLowerCase().trim();
        if (seenTestNames.has(key)) return;
        seenTestNames.add(key);
        groups.push({
          testId: `TEST-${Date.now()}-${cryptoRandomToken(3)}`,
          testName: resolved.name,
          category: resolved.category || 'General Pathology',
          parameters: [
            {
              parameterId: `PARAM-${Date.now()}-${cryptoRandomToken(3)}`,
              parameterName: resolved.name,
              observedValue: '',
              unit: '',
              referenceRangeText: 'Standard',
              flag: 'NORMAL',
              method: 'Automated Analyzer'
            }
          ]
        });
      }
    });

    return groups;
  };

  const updateSampleStatus = (sampleId: string, status: SampleStatus, reason?: string) => {
    const targetSample = samples.find(s => s.id === sampleId);

    setSamples(prev => {
      const updated = prev.map(s => {
        if (s.id === sampleId) {
          const clearingRejection = status === 'ACCEPTED' || status === 'PROCESSING' || status === 'COLLECTED';
          return {
            ...s,
            status,
            rejectionReason: clearingRejection ? undefined : (reason || s.rejectionReason),
            acceptedAt: status === 'ACCEPTED' ? new Date().toISOString() : s.acceptedAt,
            testedAt: status === 'PROCESSING' ? (s.testedAt || new Date().toISOString()) : s.testedAt,
            isTestedArchived: status === 'PROCESSING' ? true : s.isTestedArchived
          };
        }
        return s;
      });
      safeStorageSetItem('ldms_samples', JSON.stringify(updated));
      return updated;
    });

    if (!targetSample) return;

    // 1. Also sync booking status
    if (targetSample.bookingId) {
      setBookings(prev => {
        const updated = prev.map(b => {
          if (b.id === targetSample.bookingId) {
            if (status === 'ACCEPTED' || status === 'PROCESSING') {
              return { ...b, status: 'PROCESSING' as const };
            }
            if (status === 'COLLECTED' || status === 'RECEIVED_IN_LAB') {
              return { ...b, status: 'SAMPLE_COLLECTED' as const };
            }
            if (status === 'REJECTED' || status === 'RECOLLECTION_REQUIRED') {
              return { ...b, status: 'PENDING_SAMPLE' as const };
            }
          }
          return b;
        });
        safeStorageSetItem('ldms_bookings', JSON.stringify(updated));
        return updated;
      });
    }

    // 2. When status is 'PROCESSING' (Run Test is clicked):
    // Create or update active unverified DiagnosticReport and pre-select for Result Entry
    if (status === 'PROCESSING') {
      const linkedPatient = patients.find(p =>
        p.id === targetSample.patientId ||
        (targetSample.patientRef && p.refNumber?.toUpperCase() === targetSample.patientRef.toUpperCase())
      );

      // Match only active / unverified reports for this booking or patient so published historical reports aren't reopened
      const existingReport =
        reports.find(r => targetSample.bookingId && r.bookingId === targetSample.bookingId && r.status !== 'PUBLISHED') ||
        reports.find(r =>
          r.status !== 'PUBLISHED' &&
          (
            (targetSample.patientId && r.patientId === targetSample.patientId) ||
            (targetSample.patientRef && r.patientRef?.toUpperCase() === targetSample.patientRef.toUpperCase())
          )
        );

      let reportIdForTech = '';

      if (existingReport) {
        reportIdForTech = existingReport.id;
        const resolvedSampleGroups = buildTestGroupsFromNames(targetSample.testNames || []);
        const existingGroupNames = new Set(
          (existingReport.testGroups || []).map(g => g.testName.toLowerCase().trim())
        );
        const missingGroups = resolvedSampleGroups.filter(
          g => !existingGroupNames.has(g.testName.toLowerCase().trim())
        );

        setReports(prev => {
          const updated: DiagnosticReport[] = prev.map(r => {
            if (r.id === existingReport.id) {
              return {
                ...r,
                status: r.status === 'AWAITING_VERIFICATION' ? r.status : ('PENDING_ENTRY' as const),
                sampleReceivedDate: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                testGroups: missingGroups.length > 0 ? [...r.testGroups, ...missingGroups] : r.testGroups
              };
            }
            return r;
          });
          safeStorageSetItem('ldms_reports', JSON.stringify(updated));
          return updated;
        });
      } else {
        const initialTestGroups = buildTestGroupsFromNames(targetSample.testNames || []);
        const reportNum = generateUniqueReportNumber(reports);
        reportIdForTech = reportNum;

        const newReport: DiagnosticReport = {
          id: reportNum,
          reportNumber: reportNum,
          bookingId: targetSample.bookingId || `BKG-${Date.now().toString().slice(-4)}`,
          patientId: linkedPatient?.id || targetSample.patientId,
          patientRef: linkedPatient?.refNumber || targetSample.patientRef,
          patientName: targetSample.patientName,
          parentOrSpouseName: linkedPatient?.parentOrSpouseName,
          age: linkedPatient?.age || 35,
          gender: linkedPatient?.gender || 'Male',
          mobile: linkedPatient?.mobile || '',
          referringDoctorName: linkedPatient?.referringDoctorName || 'Self / General OPD',
          sampleCollectionDate: targetSample.collectionTime
            ? new Date(targetSample.collectionTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
            : new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          sampleReceivedDate: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          reportDate: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          status: 'PENDING_ENTRY',
          technicianName: currentStaffUser?.name || 'Ramesh Patel, DMLT',
          qrCodeVerificationUrl: `https://labcare-diagnostics.netlify.app/reports?rpt=${reportNum}&auth=${cryptoRandomToken(8)}`,
          version: 1,
          downloadCount: 0,
          clinicalRemarks: '',
          interpretation: '',
          testGroups: initialTestGroups
        };

        setReports(prev => {
          const updated = [newReport, ...prev];
          safeStorageSetItem('ldms_reports', JSON.stringify(updated));
          return updated;
        });
      }

      if (reportIdForTech) {
        try {
          sessionStorage.setItem('ldms_select_report_id', reportIdForTech);
        } catch {}
      }

      const notif: NotificationItem = {
        id: `NOTIF-${Date.now()}`,
        title: 'Specimen Sent to Result Entry',
        message: `Sample ${targetSample.barcode} for ${targetSample.patientName} (${targetSample.patientRef}) sent to Medical Technologist Workstation for result entry.`,
        type: 'SAMPLE',
        timestamp: new Date().toISOString(),
        read: false,
        linkTab: 'result-entry'
      };
      setNotifications(prev => [notif, ...prev]);
    }
  };

  const addSample = (sampleData: Omit<DiagnosticSample, 'id' | 'barcode'> & { barcode?: string }): DiagnosticSample => {
    // Generate next unique barcode sequence
    const maxBarcodeNum = samples.reduce((max, s) => {
      const match = s.barcode.match(/SMP-(\d+)/);
      const val = match ? parseInt(match[1], 10) : 0;
      return val > max ? val : max;
    }, 882194);
    const nextNum = maxBarcodeNum + 1;
    const barcode = sampleData.barcode || `SMP-${nextNum}`;

    const newSample: DiagnosticSample = {
      ...sampleData,
      id: barcode,
      barcode,
      collectionTime: sampleData.collectionTime || new Date().toISOString()
    };

    setSamples(prev => {
      const updated = [newSample, ...prev];
      localStorage.setItem('ldms_samples', JSON.stringify(updated));
      return updated;
    });

    // Send in-app notification
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'New Specimen Accessioned',
      message: `Specimen ${newSample.barcode} for ${newSample.patientName} (${newSample.patientRef}) registered for accessioning.`,
      type: 'SAMPLE',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'samples'
    };
    setNotifications(prev => [notif, ...prev]);

    return newSample;
  };

  const updateSample = (id: string, data: Partial<DiagnosticSample>) => {
    setSamples(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, ...data } : s);
      localStorage.setItem('ldms_samples', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteSample = (id: string) => {
    setSamples(prev => {
      const updated = prev.filter(s => s.id !== id);
      safeStorageSetItem('ldms_samples', JSON.stringify(updated));
      return updated;
    });
    void deleteRecordFromSupabase('samples', id);
  };

  const saveResultsDraft = (reportId: string, testGroups: TestResultGroup[], remarks: string, interpretation: string) => {
    setReports(prev => {
      const updated: DiagnosticReport[] = prev.map(r => {
        if (r.id === reportId) {
          if (r.status === 'PUBLISHED' || r.status === 'AWAITING_VERIFICATION') return r;
          return {
            ...r,
            testGroups,
            clinicalRemarks: remarks,
            interpretation,
            status: 'UNDER_PROCESSING' as const
          };
        }
        return r;
      });
      safeStorageSetItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });
  };

  const submitForVerification = (reportId: string, testGroups: TestResultGroup[], remarks: string, interpretation: string) => {
    const rpt = reports.find(r => r.id === reportId);
    if (!rpt || rpt.status === 'PUBLISHED' || rpt.status === 'AWAITING_VERIFICATION') return;

    const technician = staff.find(s => s.role === 'TECHNICIAN' || (currentStaffUser && s.id === currentStaffUser.id)) || currentStaffUser;
    const techName = currentStaffUser?.name || technician?.name || 'Ramesh Patel, DMLT';
    const techSig = currentStaffUser?.signatureUrl || technician?.signatureUrl || DEFAULT_STAFF_SIGNATURES.TECHNICIAN;

    setReports(prev => {
      const updated = prev.map(r => {
        if (r.id === reportId) {
          if (r.status === 'PUBLISHED' || r.status === 'AWAITING_VERIFICATION') return r;
          return {
            ...r,
            testGroups,
            clinicalRemarks: remarks,
            interpretation,
            status: 'AWAITING_VERIFICATION' as const,
            technicianName: currentStaffUser?.name || r.technicianName || techName,
            technicianSignatureUrl: currentStaffUser?.signatureUrl || r.technicianSignatureUrl || techSig,
            correctionRemarks: undefined,
            reportDate: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
          };
        }
        return r;
      });
      safeStorageSetItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });

    if (rpt) {
      // Sync booking status to READY_FOR_VERIFICATION
      setBookings(prev => {
        const updated = prev.map(b => b.id === rpt.bookingId ? { ...b, status: 'READY_FOR_VERIFICATION' as const } : b);
        safeStorageSetItem('ldms_bookings', JSON.stringify(updated));
        return updated;
      });

      // Transition archived tested sample from PROCESSING -> ACCEPTED (Completed)
      setSamples(prev => {
        const updated = prev.map(s => {
          const matchesReport =
            (rpt.bookingId && s.bookingId === rpt.bookingId) ||
            (rpt.patientId && s.patientId === rpt.patientId) ||
            (rpt.patientRef && s.patientRef?.toUpperCase() === rpt.patientRef.toUpperCase());
          if (matchesReport && s.status === 'PROCESSING') {
            return {
              ...s,
              status: 'ACCEPTED' as const,
              isTestedArchived: true,
              testedAt: s.testedAt || new Date().toISOString()
            };
          }
          return s;
        });
        safeStorageSetItem('ldms_samples', JSON.stringify(updated));
        return updated;
      });
    }

    // Trigger notification for Pathologist
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Report Ready for Verification',
      message: `Report ${reportId} for ${rpt?.patientName || 'Patient'} submitted by technician and moved to Consultant Pathologist Verification Station.`,
      type: 'SAMPLE',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'verification'
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const verifyAndPublishReport = (
    reportId: string,
    pathologistName: string,
    pathologistDesignation: string,
    remarks?: string,
    interpretation?: string,
    pathologistSignatureUrl?: string
  ) => {
    const doctorStaff = staff.find(s => s.role === 'PATHOLOGIST' || s.name === pathologistName);
    const resolvedSignature = pathologistSignatureUrl || currentStaffUser?.signatureUrl || doctorStaff?.signatureUrl || DEFAULT_STAFF_SIGNATURES.PATHOLOGIST;

    setReports(prev => prev.map(r => {
      if (r.id === reportId) {
        return {
          ...r,
          status: 'PUBLISHED',
          pathologistName,
          pathologistDesignation,
          pathologistSignatureUrl: resolvedSignature,
          verifiedAt: new Date().toISOString(),
          publishedAt: new Date().toISOString(),
          clinicalRemarks: remarks !== undefined ? remarks : r.clinicalRemarks,
          interpretation: interpretation !== undefined ? interpretation : r.interpretation
        };
      }
      return r;
    }));

    // Sync booking status to REPORT_PUBLISHED
    const rpt = reports.find(r => r.id === reportId);
    if (rpt) {
      setBookings(prev => prev.map(b => b.id === rpt.bookingId ? { ...b, status: 'REPORT_PUBLISHED' } : b));
    }

    // Trigger notification
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Report Published to Patient Portal',
      message: `Report ${reportId} for ${rpt?.patientName || 'Patient'} has been verified and published. Ready for download.`,
      type: 'REPORT',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'reports'
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const rejectReport = (reportId: string, remarks: string) => {
    const rpt = reports.find(r => r.id === reportId);
    setReports(prev => {
      const updated = prev.map(r => {
        if (r.id === reportId) {
          return {
            ...r,
            status: 'REJECTED' as const,
            clinicalRemarks: remarks
          };
        }
        return r;
      });
      safeStorageSetItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });

    if (rpt) {
      setBookings(prev => {
        const updated = prev.map(b => b.id === rpt.bookingId ? { ...b, status: 'PROCESSING' as const } : b);
        safeStorageSetItem('ldms_bookings', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const sendBackForCorrection = (reportId: string, remarks: string) => {
    const rpt = reports.find(r => r.id === reportId);
    setReports(prev => {
      const updated = prev.map(r => {
        if (r.id === reportId) {
          return {
            ...r,
            status: 'UNDER_PROCESSING' as const, // Returned to Medical Technologist Workstation
            correctionRemarks: remarks,
            clinicalRemarks: remarks || r.clinicalRemarks
          };
        }
        return r;
      });
      safeStorageSetItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });

    if (rpt) {
      setBookings(prev => {
        const updated = prev.map(b => b.id === rpt.bookingId ? { ...b, status: 'PROCESSING' as const } : b);
        safeStorageSetItem('ldms_bookings', JSON.stringify(updated));
        return updated;
      });
    }

    // Trigger notification for Medical Technologist Workstation
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Report Sent Back for Correction',
      message: `Report ${rpt?.reportNumber || reportId} for ${rpt?.patientName || 'Patient'} has been returned by Consultant Pathologist with correction remark: "${remarks}". Please re-validate parameters in Medical Technologist Workstation.`,
      type: 'REPORT',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'result-entry'
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const recordReportDownload = (reportId: string) => {
    setReports(prev => prev.map(r => {
      if (r.id === reportId) {
        const currentCount = r.downloadCount || 0;
        return { ...r, downloadCount: Math.min(3, currentCount + 1) };
      }
      return r;
    }));
  };

  const deleteReport = (reportId: string) => {
    const target = reports.find(r => r.id === reportId || r.reportNumber === reportId);
    setReports(prev => {
      const updated = prev.filter(r => r.id !== reportId && r.reportNumber !== reportId);
      localStorage.setItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });
    void deleteRecordFromSupabase('reports', target?.id ?? reportId);
  };

  const updateReportDemographics = (reportId: string, demographics: {
    patientName: string;
    age: number;
    gender: Gender;
    mobile: string;
    parentOrSpouseName?: string;
    referringDoctorName?: string;
  }) => {
    const targetReport = reports.find(r => r.id === reportId);
    if (!targetReport) return;

    const cleanName = demographics.patientName.trim();
    const cleanAge = demographics.age !== undefined && !isNaN(Number(demographics.age))
      ? Number(demographics.age)
      : targetReport.age;
    const cleanGender = demographics.gender;
    const cleanMobile = demographics.mobile.trim();

    const hasParentInput = demographics.parentOrSpouseName !== undefined;
    const cleanParent = hasParentInput
      ? (demographics.parentOrSpouseName!.trim() || undefined)
      : targetReport.parentOrSpouseName;

    const hasDoctorInput = demographics.referringDoctorName !== undefined;
    const cleanDoctor = hasDoctorInput
      ? (demographics.referringDoctorName!.trim() || 'Self / General OPD')
      : targetReport.referringDoctorName;

    const targetPatId = targetReport.patientId;
    const targetRefUpper = targetReport.patientRef ? targetReport.patientRef.trim().toUpperCase() : '';
    const targetBookingId = targetReport.bookingId;

    const matchedPatients = patients.filter(p =>
      (targetPatId && p.id === targetPatId) ||
      (targetRefUpper && p.refNumber && p.refNumber.trim().toUpperCase() === targetRefUpper)
    );

    const matchedPatientIds = new Set<string>([
      ...(targetPatId ? [targetPatId] : []),
      ...matchedPatients.map(p => p.id)
    ]);

    const matchedAppointmentIds = new Set<string>(
      matchedPatients.map(p => p.appointmentId).filter((id): id is string => Boolean(id))
    );

    const matchedBookingIds = new Set<string>([
      ...(targetBookingId ? [targetBookingId] : []),
      ...bookings
        .filter(b =>
          matchedPatientIds.has(b.patientId) ||
          (targetRefUpper && b.patientRef && b.patientRef.trim().toUpperCase() === targetRefUpper)
        )
        .map(b => b.id)
    ]);

    const oldNamesLower = new Set<string>(
      [targetReport.patientName, ...matchedPatients.map(p => p.name)]
        .filter(Boolean)
        .map(n => n.trim().toLowerCase())
    );
    const oldMobilesClean = new Set<string>(
      [targetReport.mobile, ...matchedPatients.map(p => p.mobile)]
        .filter(Boolean)
        .map(m => m.replace(/\D/g, '').trim())
    );

    const matchedDoctorObj = hasDoctorInput && cleanDoctor
      ? doctors.find(d => d.name.trim().toLowerCase() === cleanDoctor.toLowerCase())
      : undefined;

    // 1. Update ALL reports belonging to this patient / encounter
    setReports(prev => {
      const updated = prev.map(r => {
        const isSameReport = r.id === reportId;
        const isSamePatient =
          matchedPatientIds.has(r.patientId) ||
          (targetRefUpper && r.patientRef && r.patientRef.trim().toUpperCase() === targetRefUpper);
        if (isSameReport || isSamePatient) {
          return {
            ...r,
            patientName: cleanName,
            age: cleanAge,
            gender: cleanGender,
            mobile: cleanMobile,
            ...(hasParentInput ? { parentOrSpouseName: cleanParent } : {}),
            ...((isSameReport || (targetBookingId && r.bookingId === targetBookingId)) && hasDoctorInput
              ? { referringDoctorName: cleanDoctor }
              : {})
          };
        }
        return r;
      });
      localStorage.setItem('ldms_reports', JSON.stringify(updated));
      return updated;
    });

    // 2. Synchronize Patient Registration & Archive records
    setPatients(prev => {
      const updated = prev.map(p => {
        const isMatch =
          matchedPatientIds.has(p.id) ||
          (targetRefUpper && p.refNumber && p.refNumber.trim().toUpperCase() === targetRefUpper);
        if (isMatch) {
          return {
            ...p,
            name: cleanName,
            age: cleanAge,
            gender: cleanGender,
            mobile: cleanMobile,
            ...(hasParentInput ? { parentOrSpouseName: cleanParent } : {}),
            ...(hasDoctorInput
              ? {
                  referringDoctorName: cleanDoctor,
                  referringDoctorId: matchedDoctorObj ? matchedDoctorObj.id : p.referringDoctorId
                }
              : {})
          };
        }
        return p;
      });
      localStorage.setItem('ldms_patients', JSON.stringify(updated));
      return updated;
    });

    // 3. Synchronize ALL linked Billing / Bookings & Analytics Ledger records
    setBookings(prev => {
      const updated = prev.map(b => {
        const isMatch =
          matchedBookingIds.has(b.id) ||
          matchedPatientIds.has(b.patientId) ||
          (targetRefUpper && b.patientRef && b.patientRef.trim().toUpperCase() === targetRefUpper);
        if (isMatch) {
          const isSameBooking = targetBookingId ? b.id === targetBookingId : true;
          return {
            ...b,
            patientName: cleanName,
            patientAge: cleanAge,
            patientGender: cleanGender,
            mobile: cleanMobile,
            ...(isSameBooking && hasDoctorInput
              ? {
                  referringDoctorName: cleanDoctor,
                  referringDoctorId: matchedDoctorObj ? matchedDoctorObj.id : b.referringDoctorId
                }
              : {})
          };
        }
        return b;
      });
      localStorage.setItem('ldms_bookings', JSON.stringify(updated));
      return updated;
    });

    // 4. Synchronize Sample Accessioning & Tested Archive records
    setSamples(prev => {
      const updated = prev.map(s => {
        const isMatch =
          matchedBookingIds.has(s.bookingId) ||
          matchedPatientIds.has(s.patientId) ||
          (targetRefUpper && s.patientRef && s.patientRef.trim().toUpperCase() === targetRefUpper);
        if (isMatch) {
          return {
            ...s,
            patientName: cleanName
          };
        }
        return s;
      });
      localStorage.setItem('ldms_samples', JSON.stringify(updated));
      return updated;
    });

    // 5. Synchronize Appointment & Home Collection (Active & Archive) records
    setAppointments(prev => {
      const updated = prev.map(a => {
        const cleanAptMob = a.mobile ? a.mobile.replace(/\D/g, '').trim() : '';
        const cleanAptName = a.patientName ? a.patientName.trim().toLowerCase() : '';
        const isMatch =
          matchedAppointmentIds.has(a.id) ||
          (a.patientId && matchedPatientIds.has(a.patientId)) ||
          (oldNamesLower.has(cleanAptName) && oldMobilesClean.has(cleanAptMob));
        if (isMatch) {
          return {
            ...a,
            patientName: cleanName,
            age: cleanAge,
            gender: cleanGender,
            mobile: cleanMobile,
            ...(hasParentInput ? { parentOrSpouseName: cleanParent } : {}),
            ...(hasDoctorInput
              ? {
                  referringDoctorName: cleanDoctor,
                  referringDoctorId: matchedDoctorObj ? matchedDoctorObj.id : a.referringDoctorId
                }
              : {})
          };
        }
        return a;
      });
      localStorage.setItem('ldms_appointments', JSON.stringify(updated));
      return updated;
    });

    // 6. Synchronize SMS Dispatch Logs for matching Patient Ref
    setDispatchedSms(prev => {
      const updated = prev.map(sms => {
        const isMatch = Boolean(targetRefUpper && sms.patientRef && sms.patientRef.trim().toUpperCase() === targetRefUpper);
        if (isMatch) {
          return {
            ...sms,
            patientName: cleanName,
            recipientMobile: cleanMobile
          };
        }
        return sms;
      });
      localStorage.setItem('ldms_dispatched_sms', JSON.stringify(updated));
      return updated;
    });
  };

  const triggerOutOfStockNotification = (itemName: string, batchNo: string, supplier: string) => {
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      title: 'CRITICAL: Inventory Out of Stock Alert',
      message: `Warehouse item "${itemName}" (Batch: ${batchNo}) is OUT OF STOCK (0 units remaining). Please place an urgent replenishment order with ${supplier}.`,
      type: 'CRITICAL',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'inventory'
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const addInventoryItem = (itemData: Omit<InventoryItem, 'id' | 'status'>) => {
    const isOut = itemData.currentStock <= 0;
    const isLow = itemData.currentStock <= itemData.minStockAlert;
    const status: InventoryItem['status'] = isOut ? 'Out of Stock' : (isLow ? 'Low Stock' : 'In Stock');

    const newItem: InventoryItem = {
      ...itemData,
      id: `INV-${Date.now().toString().slice(-4)}`,
      status
    };
    setInventory(prev => [newItem, ...prev]);

    if (isOut) {
      triggerOutOfStockNotification(newItem.name, newItem.batchNumber, newItem.supplierName);
    }
  };

  const updateInventoryStock = (id: string, newStock: number) => {
    const finalStock = Math.max(0, newStock);
    setInventory(prev => prev.map(item => {
      if (item.id === id) {
        const isOut = finalStock <= 0;
        const isLow = finalStock <= item.minStockAlert;
        const status: InventoryItem['status'] = isOut ? 'Out of Stock' : (isLow ? 'Low Stock' : 'In Stock');

        if (isOut && item.currentStock > 0) {
          triggerOutOfStockNotification(item.name, item.batchNumber, item.supplierName);
        }

        return {
          ...item,
          currentStock: finalStock,
          status
        };
      }
      return item;
    }));
  };

  const updateInventoryItem = (id: string, data: Partial<InventoryItem>) => {
    setInventory(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, ...data };
        const finalStock = updated.currentStock !== undefined ? Math.max(0, updated.currentStock) : item.currentStock;
        const alertLimit = updated.minStockAlert !== undefined ? updated.minStockAlert : item.minStockAlert;
        const isOut = finalStock <= 0;
        const isLow = finalStock <= alertLimit;
        updated.currentStock = finalStock;
        updated.status = isOut ? 'Out of Stock' : (isLow ? 'Low Stock' : 'In Stock');

        if (isOut && item.currentStock > 0) {
          triggerOutOfStockNotification(updated.name, updated.batchNumber, updated.supplierName);
        }

        return updated;
      }
      return item;
    }));
  };

  const deleteInventoryItem = (id: string) => {
    setInventory(prev => prev.filter(item => item.id !== id));
  };

  const addEquipment = (eqData: Omit<Equipment, 'id'>) => {
    const newEq: Equipment = {
      ...eqData,
      id: `EQP-${Date.now().toString().slice(-4)}`
    };
    setEquipment(prev => [newEq, ...prev]);
  };

  const updateEquipment = (id: string, eqData: Partial<Equipment>) => {
    setEquipment(prev => prev.map(e => e.id === id ? { ...e, ...eqData } : e));
  };

  const deleteEquipment = (id: string) => {
    setEquipment(prev => prev.filter(e => e.id !== id));
  };

  const addExpense = (expenseData: Omit<ExpenseRecord, 'id'>) => {
    const newExp: ExpenseRecord = {
      ...expenseData,
      id: `EXP-${Date.now().toString().slice(-4)}`
    };
    setExpenses(prev => [newExp, ...prev]);
  };

  const updateExpense = (id: string, data: Partial<ExpenseRecord>) => {
    setExpenses(prev => prev.map(e => e.id === id ? { ...e, ...data } : e));
  };

  const deleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const addBulkSalaryVoucher = (voucherData: Omit<BulkSalaryDisbursementVoucher, 'id' | 'createdAt'>) => {
    const newVoucher: BulkSalaryDisbursementVoucher = {
      ...voucherData,
      id: `BSV-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setBulkSalaryVouchers(prev => [newVoucher, ...prev]);
    return newVoucher;
  };

  const deleteBulkSalaryVoucher = (id: string) => {
    setBulkSalaryVouchers(prev => prev.filter(v => v.id !== id));
  };

  const addDoctor = (doctorData: Omit<Doctor, 'id'> & { id?: string }) => {
    const nextId = doctorData.id?.trim() || `DOC-${100 + doctors.length + 1}`;
    if (doctors.some(d => d.id.toLowerCase() === nextId.toLowerCase())) {
      return { success: false, error: `Doctor / Referral Code ${nextId} already exists.` };
    }
    const newDoc: Doctor = {
      ...doctorData,
      id: nextId,
      commissionPercent: Number(doctorData.commissionPercent) || 0,
      totalReferredCount: Number(doctorData.totalReferredCount) || 0,
      totalRevenueGenerated: Number(doctorData.totalRevenueGenerated) || 0,
      joinedDate: doctorData.joinedDate || new Date().toISOString().split('T')[0]
    };
    setDoctors(prev => [newDoc, ...prev]);
    return { success: true };
  };

  const updateDoctor = (id: string, data: Partial<Doctor>) => {
    setDoctors(prev => prev.map(d => d.id === id ? {
      ...d,
      ...data,
      commissionPercent: data.commissionPercent !== undefined ? Number(data.commissionPercent) : d.commissionPercent
    } : d));
  };

  const deleteDoctor = (id: string) => {
    setDoctors(prev => prev.filter(d => d.id !== id));
  };

  const addStaffMember = (memberData: Omit<StaffMember, 'id'>) => {
    const activeRole = currentStaffUser?.role;
    if (!currentStaffUser || (activeRole !== 'SUPER_ADMIN' && activeRole !== 'LAB_ADMIN')) {
      return { success: false, error: 'Unauthorized: Only an authenticated Administrator can create staff accounts.' };
    }
    if (staff.some(s => s.employeeId.toLowerCase() === memberData.employeeId.toLowerCase())) {
      return { success: false, error: `Employee ID ${memberData.employeeId} already exists.` };
    }
    if (staff.some(s => s.email.toLowerCase() === memberData.email.toLowerCase())) {
      return { success: false, error: `Login email ${memberData.email} is already in use.` };
    }
    const pwdCheck = validateStrongPassword(memberData.loginPassword);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }

    const newMember: StaffMember = migrateStaffRecordSecurity({
      ...memberData,
      passwordHash: hashPassword(memberData.loginPassword),
      loginPassword: '',
      signatureUrl: memberData.signatureUrl || DEFAULT_STAFF_SIGNATURES[memberData.role] || '',
      id: `STF-${Date.now().toString().slice(-4)}`
    });
    setStaff(prev => [newMember, ...prev]);

    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'New Staff / Admin Account Created',
      message: `${newMember.name} registered as ${newMember.designation} (${newMember.employeeId}) under encrypted credentials.`,
      type: 'INFO',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'admin-staff'
    };
    setNotifications(prev => [notif, ...prev]);

    return { success: true };
  };

  const updateStaffMember = (id: string, data: Partial<StaffMember>) => {
    if (!currentStaffUser) return;
    const isAdmin = currentStaffUser.role === 'SUPER_ADMIN' || currentStaffUser.role === 'LAB_ADMIN';
    if (!isAdmin && currentStaffUser.id !== id) return;

    const sanitizedData: Partial<StaffMember> = { ...data };
    if (!isAdmin) {
      delete sanitizedData.role;
      delete sanitizedData.active;
      delete sanitizedData.permissions;
    }

    if (sanitizedData.loginPassword && sanitizedData.loginPassword.trim().length > 0) {
      sanitizedData.passwordHash = hashPassword(sanitizedData.loginPassword.trim());
    }
    delete sanitizedData.loginPassword;

    setStaff(prev =>
      prev.map(s =>
        s.id === id
          ? migrateStaffRecordSecurity({
              ...s,
              ...sanitizedData,
              loginPassword: ''
            })
          : s
      )
    );
    if (currentStaffUser?.id === id) {
      setCurrentStaffUser(prev =>
        prev
          ? migrateStaffRecordSecurity({
              ...prev,
              ...sanitizedData,
              loginPassword: ''
            })
          : null
      );
    }
  };

  const deleteStaffMember = (id: string) => {
    const activeRole = currentStaffUser?.role;
    if (!currentStaffUser || (activeRole !== 'SUPER_ADMIN' && activeRole !== 'LAB_ADMIN')) return;
    setStaff(prev => prev.filter(s => s.id !== id));
  };

  const resetStaffPassword = (id: string, newPassword: string) => {
    const activeRole = currentStaffUser?.role;
    if (!currentStaffUser || (activeRole !== 'SUPER_ADMIN' && activeRole !== 'LAB_ADMIN')) {
      return { success: false, error: 'Unauthorized: Only an authenticated Super Admin can reset staff passwords.' };
    }
    const pwdCheck = validateStrongPassword(newPassword);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }

    const nextHash = hashPassword(newPassword.trim());
    const target = staff.find(s => s.id === id);
    if (target) {
      clearLoginRateLimit(target.email);
      clearLoginRateLimit(target.mobile);
    }

    setStaff(prev =>
      prev.map(s => (s.id === id ? { ...s, passwordHash: nextHash, loginPassword: '' } : s))
    );
    if (currentStaffUser?.id === id) {
      setCurrentStaffUser(prev => (prev ? { ...prev, passwordHash: nextHash, loginPassword: '' } : null));
    }
    const notif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Security Alert: Staff Password Reset',
      message: `Password for ${target?.name || id} was updated by ${currentStaffUser.name}.`,
      type: 'INFO',
      timestamp: new Date().toISOString(),
      read: false,
      linkTab: 'admin-staff'
    };
    setNotifications(prev => [notif, ...prev]);
    return { success: true };
  };

  const changeOwnPassword = (currentPassword: string, newPassword: string) => {
    if (!currentStaffUser) {
      return { success: false, error: 'You must be signed in to change your password.' };
    }
    const liveSelf = staff.find(s => s.id === currentStaffUser.id) || currentStaffUser;
    if (!verifyStaffPassword(liveSelf, currentPassword)) {
      return { success: false, error: 'Current password is incorrect.' };
    }
    const pwdCheck = validateStrongPassword(newPassword);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }
    const nextHash = hashPassword(newPassword.trim());
    setStaff(prev =>
      prev.map(s => (s.id === liveSelf.id ? { ...s, passwordHash: nextHash, loginPassword: '' } : s))
    );
    setCurrentStaffUser(prev => (prev ? { ...prev, passwordHash: nextHash, loginPassword: '' } : null));
    clearLoginRateLimit(liveSelf.email);
    clearLoginRateLimit(liveSelf.mobile);
    return { success: true };
  };

  const loginStaffUser = (emailOrMobile: string, pass: string) => {
    const clean = emailOrMobile.trim().toLowerCase();
    const cleanMobile = emailOrMobile.replace(/\D/g, '').slice(-10);

    const rateCheck = checkLoginRateLimit(clean || cleanMobile);
    if (!rateCheck.allowed) {
      const mins = Math.floor(rateCheck.remainingSeconds / 60);
      const secs = rateCheck.remainingSeconds % 60;
      return {
        success: false,
        error: `Security lockout active after repeated failed logins. Try again in ${mins}m ${secs}s.`
      };
    }

    const user = staff.find(s => 
      s.email.toLowerCase() === clean || 
      (cleanMobile.length >= 10 && s.mobile.slice(-10) === cleanMobile)
    );

    if (!user) {
      const failRes = recordFailedLoginAttempt(clean || cleanMobile);
      return {
        success: false,
        error: failRes.locked
          ? 'Too many failed sign-in attempts. Login locked for 5 minutes.'
          : `Invalid login credentials. ${failRes.attemptsRemaining} attempt(s) left before temporary lockout.`
      };
    }

    if (user.active === false) {
      return { success: false, error: 'This personnel account is currently deactivated. Please contact Super Admin.' };
    }

    if (!verifyStaffPassword(user, pass)) {
      const failRes = recordFailedLoginAttempt(clean || cleanMobile);
      if (failRes.locked) {
        const lockNotif: NotificationItem = {
          id: `NOTIF-${Date.now()}`,
          title: 'Security Lockout Triggered',
          message: `5 consecutive failed sign-in attempts detected for ${user.email}. Account login temporarily locked for 5 minutes.`,
          type: 'CRITICAL',
          timestamp: new Date().toISOString(),
          read: false,
          linkTab: 'admin-staff'
        };
        setNotifications(prev => [lockNotif, ...prev]);
      }
      return {
        success: false,
        error: failRes.locked
          ? 'Security lockout activated after 5 failed attempts. Please wait 5 minutes or contact Super Admin.'
          : `Incorrect login password. ${failRes.attemptsRemaining} attempt(s) remaining before security lockout.`
      };
    }

    clearLoginRateLimit(clean || cleanMobile);
    clearLoginRateLimit(user.email);
    const securedUser = migrateStaffRecordSecurity(user);
    if (!user.passwordHash || user.loginPassword) {
      setStaff(prev => prev.map(s => (s.id === user.id ? securedUser : s)));
    }

    setCurrentStaffUser(securedUser);
    setCurrentRole(securedUser.role);
    sessionStorage.setItem('ldms_active_session_staff_id', securedUser.id);
    sessionStorage.setItem('ldms_last_activity_ts', String(Date.now()));
    sessionStorage.removeItem('ldms_admin_active_tab');
    localStorage.removeItem('ldms_current_staff_id');
    return { success: true, staff: securedUser };
  };

  const logoutStaffUser = () => {
    setCurrentStaffUser(null);
    setCurrentRole('PATIENT');
    sessionStorage.removeItem('ldms_active_session_staff_id');
    sessionStorage.removeItem('ldms_admin_active_tab');
    sessionStorage.removeItem('ldms_appointments_subtab');
    sessionStorage.removeItem('ldms_last_activity_ts');
    sessionStorage.setItem('ldms_active_session_staff_id', 'LOGGED_OUT');
    localStorage.removeItem('ldms_current_staff_id');
  };

  const refreshData = () => {
    try {
      const p = safeJsonParse<Patient[] | null>(localStorage.getItem('ldms_patients'), null);
      if (Array.isArray(p)) setPatients(p);
      const d = safeJsonParse<Doctor[] | null>(localStorage.getItem('ldms_doctors'), null);
      if (Array.isArray(d)) setDoctors(d);
      const b = safeJsonParse<TestBooking[] | null>(localStorage.getItem('ldms_bookings'), null);
      if (Array.isArray(b)) {
        setBookings(b.filter(item => !EXCLUDED_INVOICE_NUMBERS.includes(item.invoiceNumber)));
      }
      const s = safeJsonParse<DiagnosticSample[] | null>(localStorage.getItem('ldms_samples'), null);
      if (Array.isArray(s)) setSamples(s);
      const r = safeJsonParse<DiagnosticReport[] | null>(localStorage.getItem('ldms_reports'), null);
      if (Array.isArray(r)) {
        setReports(r.filter(item => !EXCLUDED_REPORT_IDS.includes(item.id) && !EXCLUDED_REPORT_IDS.includes(item.reportNumber)));
      }
      const a = safeJsonParse<Appointment[] | null>(localStorage.getItem('ldms_appointments'), null);
      if (Array.isArray(a)) setAppointments(a);
      const inv = safeJsonParse<InventoryItem[] | null>(localStorage.getItem('ldms_inventory'), null);
      if (Array.isArray(inv)) setInventory(inv);
      const eq = safeJsonParse<Equipment[] | null>(localStorage.getItem('ldms_equipment'), null);
      if (Array.isArray(eq)) setEquipment(eq);
      const exp = safeJsonParse<ExpenseRecord[] | null>(localStorage.getItem('ldms_expenses'), null);
      if (Array.isArray(exp)) setExpenses(exp);
      const bsv = safeJsonParse<BulkSalaryDisbursementVoucher[] | null>(localStorage.getItem('ldms_bulk_salary_vouchers'), null);
      if (Array.isArray(bsv)) setBulkSalaryVouchers(bsv);
      const stf = safeJsonParse<StaffMember[] | null>(localStorage.getItem('ldms_staff'), null);
      if (Array.isArray(stf)) setStaff(stf.map(migrateStaffRecordSecurity));
      const notif = safeJsonParse<NotificationItem[] | null>(localStorage.getItem('ldms_notifications'), null);
      if (Array.isArray(notif)) setNotifications(notif);
      const parsedSet = safeJsonParse<Partial<LabSettings> | null>(localStorage.getItem('ldms_settings'), null);
      if (parsedSet && typeof parsedSet === 'object') {
        setSettings({
          ...INITIAL_LAB_SETTINGS,
          ...parsedSet,
          enableBookSampleCollection: parsedSet.enableBookSampleCollection !== undefined ? parsedSet.enableBookSampleCollection : true,
          enableDownloadReports: parsedSet.enableDownloadReports !== undefined ? parsedSet.enableDownloadReports : true,
        });
      }
    } catch (e) {
      console.error('Error refreshing LDMS master state:', e);
    }
    if (supabaseReadyRef.current && !isPullingRef.current) {
      void pullFromSupabase();
    }
  };

  const syncToSupabase = async (): Promise<SupabaseSyncStatus> => {
    setSupabaseStatus(prev => ({ ...prev, state: 'SYNCING', errorMessage: undefined }));
    const data = latestDataRef.current;
    const status = await pushAllPatientDomainDataToSupabase(data);
    if (status.state === 'CONNECTED') {
      supabaseReadyRef.current = true;
      localStorage.setItem('ldms_supabase_connected_once', 'true');
      syncedJsonRef.current = {
        patients: JSON.stringify(data.patients),
        appointments: JSON.stringify(data.appointments),
        bookings: JSON.stringify(data.bookings),
        samples: JSON.stringify(data.samples),
        reports: JSON.stringify(data.reports),
        dispatched_sms: JSON.stringify(data.dispatchedSms)
      };
    }
    setSupabaseStatus(status);
    return status;
  };

  const pullFromSupabase = async (): Promise<SupabaseSyncStatus> => {
    if (isPullingRef.current) {
      return supabaseStatus;
    }
    isPullingRef.current = true;
    try {
      setSupabaseStatus(prev => ({ ...prev, state: 'SYNCING', errorMessage: undefined }));

      // Flush any unsynced local mutations before pulling so Refresh never drops recent bookings/samples
      if (supabaseReadyRef.current) {
        const localSnapshot = latestDataRef.current;
        const isDirty =
          JSON.stringify(localSnapshot.patients) !== syncedJsonRef.current.patients ||
          JSON.stringify(localSnapshot.appointments) !== syncedJsonRef.current.appointments ||
          JSON.stringify(localSnapshot.bookings) !== syncedJsonRef.current.bookings ||
          JSON.stringify(localSnapshot.samples) !== syncedJsonRef.current.samples ||
          JSON.stringify(localSnapshot.reports) !== syncedJsonRef.current.reports ||
          JSON.stringify(localSnapshot.dispatchedSms) !== syncedJsonRef.current.dispatched_sms;
        if (isDirty) {
          const flushed = await pushAllPatientDomainDataToSupabase(localSnapshot);
          if (flushed.state === 'CONNECTED') {
            syncedJsonRef.current = {
              patients: JSON.stringify(localSnapshot.patients),
              appointments: JSON.stringify(localSnapshot.appointments),
              bookings: JSON.stringify(localSnapshot.bookings),
              samples: JSON.stringify(localSnapshot.samples),
              reports: JSON.stringify(localSnapshot.reports),
              dispatched_sms: JSON.stringify(localSnapshot.dispatchedSms)
            };
          }
        }
      }

      const res = await fetchAllPatientDomainData();
      if (res.status.state !== 'CONNECTED') {
        setSupabaseStatus(res.status);
        return res.status;
      }

      const cleanRemotePatients = res.patients.filter(p => !isDummyPatient(p));
      const cleanRemoteApts = res.appointments.filter(a => !isDummyAppointment(a));
      const cleanRemoteBookings = res.bookings.filter(
        b => !EXCLUDED_INVOICE_NUMBERS.includes(b.invoiceNumber) && !isDummyBooking(b)
      );
      const cleanRemoteSamples = res.samples.filter(s => !isDummySample(s));
      const cleanRemoteReports = res.reports.filter(
        r => !EXCLUDED_REPORT_IDS.includes(r.id) && !EXCLUDED_REPORT_IDS.includes(r.reportNumber) && !isDummyReport(r)
      );

      const totalRemote =
        cleanRemotePatients.length +
        cleanRemoteApts.length +
        cleanRemoteBookings.length +
        cleanRemoteSamples.length +
        cleanRemoteReports.length;

      const localData = latestDataRef.current;
      const totalLocal =
        localData.patients.length +
        localData.appointments.length +
        localData.bookings.length +
        localData.samples.length +
        localData.reports.length;

      if (
        !supabaseReadyRef.current &&
        totalRemote === 0 &&
        res.dispatchedSms.length === 0 &&
        (totalLocal > 0 || localData.dispatchedSms.length > 0)
      ) {
        return await syncToSupabase();
      }

      syncedJsonRef.current = {
        patients: JSON.stringify(cleanRemotePatients),
        appointments: JSON.stringify(cleanRemoteApts),
        bookings: JSON.stringify(cleanRemoteBookings),
        samples: JSON.stringify(cleanRemoteSamples),
        reports: JSON.stringify(cleanRemoteReports),
        dispatched_sms: JSON.stringify(res.dispatchedSms)
      };

      supabaseReadyRef.current = true;
      safeStorageSetItem('ldms_supabase_connected_once', 'true');

      setPatients(cleanRemotePatients);
      setAppointments(cleanRemoteApts);
      setBookings(cleanRemoteBookings);
      setSamples(cleanRemoteSamples);
      setReports(cleanRemoteReports);
      setDispatchedSms(res.dispatchedSms);

      setSupabaseStatus(res.status);
      return res.status;
    } finally {
      isPullingRef.current = false;
    }
  };

  const switchStaffUser = (staffId: string) => {
    const activeRole = currentStaffUser?.role;
    if (!currentStaffUser || (activeRole !== 'SUPER_ADMIN' && activeRole !== 'LAB_ADMIN')) {
      return;
    }
    const match = staff.find(s => s.id === staffId);
    if (match && match.active !== false) {
      const secured = migrateStaffRecordSecurity(match);
      setCurrentStaffUser(secured);
      setCurrentRole(secured.role);
      sessionStorage.setItem('ldms_active_session_staff_id', secured.id);
      sessionStorage.setItem('ldms_last_activity_ts', String(Date.now()));
      sessionStorage.removeItem('ldms_admin_active_tab');
      localStorage.removeItem('ldms_current_staff_id');
    }
  };

  const updateSettings = (newSettings: Partial<LabSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const clearAllNotifications = () => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      localStorage.setItem('ldms_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => {
      const updated = prev.filter(n => n.id !== id);
      localStorage.setItem('ldms_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteNotifications = (ids: string[]) => {
    const idsSet = new Set(ids);
    setNotifications(prev => {
      const updated = prev.filter(n => !idsSet.has(n.id));
      localStorage.setItem('ldms_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteAllNotifications = () => {
    setNotifications([]);
    localStorage.setItem('ldms_notifications', JSON.stringify([]));
  };

  const deleteReadNotifications = () => {
    setNotifications(prev => {
      const updated = prev.filter(n => !n.read);
      localStorage.setItem('ldms_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const updateSmsGatewaySettings = (newSettings: Partial<SmsGatewaySettings>) => {
    setSmsGatewaySettings(prev => ({ ...prev, ...newSettings }));
  };

  const dismissLatestSms = () => {
    setLatestDispatchedSms(null);
  };

  const clearSmsLogs = () => {
    setDispatchedSms([]);
    localStorage.removeItem('ldms_dispatched_sms');
  };

  const sendManualSms = async (mobile: string, message: string) => {
    const res = await sendDirectSms({
      recipientMobile: mobile,
      customMessage: message,
      gatewaySettings: smsGatewaySettings,
      labName: settings.labName
    });

    setDispatchedSms(prev => [res.record, ...prev]);
    return { success: res.success, message: res.message };
  };

  // Real Patient Portal OTP Generation & SMS Forwarding
  const requestOtp = async (identifier: string) => {
    const clean = identifier.trim();
    // Identifier can be either 10-digit mobile or Reference Number (e.g. GC-2026-8812)
    const patient = patients.find(p => 
      p.mobile === clean || 
      p.refNumber.toLowerCase() === clean.toLowerCase() ||
      p.id.toLowerCase() === clean.toLowerCase()
    );

    if (!patient) {
      return {
        success: false,
        message: 'No patient record found matching this Reference Number or Mobile Number. Please verify your receipt or contact the laboratory.'
      };
    }

    // Generate real cryptographic 6-digit random OTP
    const realOtp = generateCryptographicOtp(6);
    const masked = `${patient.mobile.slice(0, 2)}******${patient.mobile.slice(-2)}`;

    // Store active session valid for 5 minutes with 3 security attempts
    const session: ActiveOtpSession = {
      identifier: clean,
      patientId: patient.id,
      patientName: patient.name,
      mobile: patient.mobile,
      otpCode: realOtp,
      createdAt: Date.now(),
      expiresAt: Date.now() + 5 * 60 * 1000,
      attemptsLeft: 3
    };

    setActiveOtpSessions(prev => ({
      ...prev,
      [clean.toLowerCase()]: session,
      [patient.mobile]: session,
      [patient.refNumber.toLowerCase()]: session
    }));

    // Dispatch SMS via configured gateway (Fast2SMS / Twilio / Webhook / Simulator)
    const smsRecord = await dispatchOtpSms({
      recipientMobile: patient.mobile,
      patientName: patient.name,
      patientRef: patient.refNumber,
      otpCode: realOtp,
      gatewaySettings: smsGatewaySettings,
      labName: settings.labName
    });

    // Save to dispatched SMS logs
    setDispatchedSms(prev => [smsRecord, ...prev]);

    // Forward to mobile message section & trigger live notification toast
    setLatestDispatchedSms(smsRecord);

    return {
      success: true,
      message: `A genuine 6-digit verification code has been dispatched via SMS to your registered mobile (+91 ${masked}).`,
      maskedMobile: masked,
      patient,
      otpCode: realOtp,
      smsRecord
    };
  };

  const verifyOtp = (identifier: string, enteredOtp: string) => {
    const clean = identifier.trim();
    const patient = patients.find(p => 
      p.mobile === clean || 
      p.refNumber.toLowerCase() === clean.toLowerCase() ||
      p.id.toLowerCase() === clean.toLowerCase()
    );

    if (!patient) {
      return { success: false, error: 'Patient verification failed. Record not located.' };
    }

    const session = activeOtpSessions[clean.toLowerCase()] || 
                    activeOtpSessions[patient.mobile] || 
                    activeOtpSessions[patient.refNumber.toLowerCase()];

    if (!session) {
      return { 
        success: false, 
        error: 'No active OTP verification code found. Please request a new verification code.' 
      };
    }

    if (Date.now() > session.expiresAt) {
      return { 
        success: false, 
        error: 'This verification code has expired (5-minute security limit). Please request a new OTP.' 
      };
    }

    if (session.attemptsLeft <= 0) {
      return { 
        success: false, 
        error: 'Maximum verification attempts exceeded. For patient data privacy, this OTP has been blocked. Please request a new code.' 
      };
    }

    const enteredClean = enteredOtp.trim();
    if (enteredClean === session.otpCode) {
      // Authenticated successfully! Locate patient's reports
      const patientReports = reports.filter(r => r.patientId === patient.id || r.patientRef === patient.refNumber);
      
      // Clean up session
      setActiveOtpSessions(prev => {
        const copy = { ...prev };
        delete copy[clean.toLowerCase()];
        delete copy[patient.mobile];
        delete copy[patient.refNumber.toLowerCase()];
        return copy;
      });

      // Audit notification
      const notif: NotificationItem = {
        id: `NOTIF-${Date.now()}`,
        title: 'Patient Portal OTP Authenticated',
        message: `${patient.name} (${patient.refNumber}) verified identity via Mobile SMS OTP and accessed reports.`,
        type: 'REPORT',
        timestamp: new Date().toISOString(),
        read: false,
        linkTab: 'reports'
      };
      setNotifications(prev => [notif, ...prev]);

      return {
        success: true,
        patient,
        reports: patientReports
      };
    } else {
      session.attemptsLeft -= 1;
      setActiveOtpSessions(prev => ({
        ...prev,
        [clean.toLowerCase()]: { ...session },
        [patient.mobile]: { ...session },
        [patient.refNumber.toLowerCase()]: { ...session }
      }));

      const remainingMsg = session.attemptsLeft > 0 
        ? `${session.attemptsLeft} attempt(s) remaining.` 
        : 'This OTP has been invalidated for security. Please request a new code.';

      return {
        success: false,
        error: `Incorrect OTP entered. ${remainingMsg}`
      };
    }
  };

  const resetAllData = () => {
    localStorage.removeItem('ldms_patients');
    localStorage.removeItem('ldms_doctors');
    localStorage.removeItem('ldms_tests');
    localStorage.removeItem('ldms_packages');
    localStorage.removeItem('ldms_bookings');
    localStorage.removeItem('ldms_samples');
    localStorage.removeItem('ldms_reports');
    localStorage.removeItem('ldms_appointments');
    localStorage.removeItem('ldms_inventory');
    localStorage.removeItem('ldms_equipment');
    localStorage.removeItem('ldms_expenses');
    localStorage.removeItem('ldms_bulk_salary_vouchers');
    localStorage.removeItem('ldms_staff');
    localStorage.removeItem('ldms_notifications');
    localStorage.removeItem('ldms_settings');
    localStorage.removeItem('ldms_current_staff_id');
    sessionStorage.removeItem('ldms_active_session_staff_id');

    setPatients(INITIAL_PATIENTS);
    setDoctors(INITIAL_DOCTORS);
    setTests(INITIAL_TESTS);
    setPackages(INITIAL_PACKAGES);
    setBookings(INITIAL_BOOKINGS);
    setSamples(INITIAL_SAMPLES);
    setReports(INITIAL_REPORTS.filter(r => !EXCLUDED_REPORT_IDS.includes(r.id) && !EXCLUDED_REPORT_IDS.includes(r.reportNumber)));
    setAppointments(INITIAL_APPOINTMENTS);
    setInventory(INITIAL_INVENTORY);
    setEquipment(INITIAL_EQUIPMENT);
    setExpenses(INITIAL_EXPENSES);
    setBulkSalaryVouchers(INITIAL_BULK_SALARY_VOUCHERS);
    setStaff(INITIAL_STAFF.map(migrateStaffRecordSecurity));
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettings(INITIAL_LAB_SETTINGS);
    setCurrentStaffUser(null);
    setCurrentRole('PATIENT');
  };

  return (
    <LabContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        currentStaffUser,
        loginStaffUser,
        logoutStaffUser,
        switchStaffUser,
        patients,
        doctors,
        tests,
        packages,
        bookings,
        samples,
        reports,
        appointments,
        inventory,
        equipment,
        expenses,
        bulkSalaryVouchers,
        staff,
        notifications,
        settings,
        dispatchedSms,
        smsGatewaySettings,
        latestDispatchedSms,
        activeOtpSessions,

        addPatient,
        updatePatient,
        deletePatient,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        updateAppointmentStatus,
        addTest,
        updateTest,
        deleteTest,
        addPackage,
        updatePackage,
        deletePackage,
        createBooking,
        updateBooking,
        deleteBooking,
        payDueBalance,
        updateSampleStatus,
        addSample,
        updateSample,
        deleteSample,
        saveResultsDraft,
        submitForVerification,
        verifyAndPublishReport,
        rejectReport,
        sendBackForCorrection,
        recordReportDownload,
        deleteReport,
        updateReportDemographics,
        addInventoryItem,
        updateInventoryStock,
        updateInventoryItem,
        deleteInventoryItem,
        addEquipment,
        updateEquipment,
        deleteEquipment,
        addExpense,
        updateExpense,
        deleteExpense,
        addBulkSalaryVoucher,
        deleteBulkSalaryVoucher,
        addDoctor,
        updateDoctor,
        deleteDoctor,
        addStaffMember,
        updateStaffMember,
        deleteStaffMember,
        resetStaffPassword,
        changeOwnPassword,
        updateSettings,
        markNotificationRead,
        clearAllNotifications,
        deleteNotification,
        deleteNotifications,
        deleteAllNotifications,
        deleteReadNotifications,
        requestOtp,
        verifyOtp,
        updateSmsGatewaySettings,
        dismissLatestSms,
        clearSmsLogs,
        sendManualSms,
        refreshData,
        resetAllData,
        supabaseStatus,
        syncToSupabase,
        pullFromSupabase
      }}
    >
      {children}
    </LabContext.Provider>
  );
};

export const useLab = () => {
  const context = useContext(LabContext);
  if (!context) {
    throw new Error('useLab must be used within a LabProvider');
  }
  return context;
};
