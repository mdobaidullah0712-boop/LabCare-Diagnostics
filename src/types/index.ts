export type Gender = 'Male' | 'Female' | 'Other';

export type UserRole = 
  | 'SUPER_ADMIN'
  | 'LAB_ADMIN'
  | 'PATHOLOGIST'
  | 'TECHNICIAN'
  | 'RECEPTIONIST'
  | 'PHLEBOTOMIST'
  | 'ACCOUNTANT'
  | 'INVENTORY_MANAGER'
  | 'PATIENT';

export interface Patient {
  id: string;
  refNumber: string; // e.g., GC-2026-8812
  name: string;
  parentOrSpouseName?: string;
  dob: string;
  age: number;
  gender: Gender;
  mobile: string;
  altMobile?: string;
  email?: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  bloodGroup?: string;
  referringDoctorId?: string;
  referringDoctorName?: string;
  registrationDate: string;
  medicalHistory?: string;
  specialInstructions?: string;
  selectedTestIds?: string[];
  selectedTestNames?: string[];
  notes?: string;
  outstandingBalance: number;
  paymentStatus?: 'PAID' | 'UNPAID';
  appointmentId?: string; // e.g. APT-1003 fetched from Appointment & Home Collection Management
  isArchived?: boolean;
  archivedAt?: string;
  archiveReason?: string;
}

export interface Doctor {
  id: string;
  name: string;
  qualification: string;
  specialization: string;
  hospital: string;
  mobile: string;
  email: string;
  address: string;
  commissionPercent: number;
  totalReferredCount: number;
  totalRevenueGenerated: number;
  joinedDate?: string;
}

export interface ReferenceRange {
  id: string;
  gender: 'ALL' | 'Male' | 'Female';
  minAgeYears: number;
  maxAgeYears: number;
  normalMin?: number;
  normalMax?: number;
  criticalLow?: number;
  criticalHigh?: number;
  textRange?: string; // For qualitative ranges like "Negative", "Non-reactive", "< 150"
  unit: string;
}

export interface TestParameter {
  id: string;
  name: string;
  code: string;
  unit: string;
  inputType: 'numeric' | 'text' | 'qualitative';
  referenceRanges: ReferenceRange[];
  method?: string;
  defaultValue?: string;
  observedValue?: string;
  referenceRangeText?: string;
  autoFlag?: 'NORMAL' | 'HIGH' | 'LOW' | 'CRITICAL HIGH' | 'CRITICAL LOW' | string;
}

export interface DiagnosticTest {
  id: string;
  code: string;
  name: string;
  category: 
    | 'Hematology'
    | 'Biochemistry'
    | 'Clinical Pathology'
    | 'Microbiology'
    | 'Serology & Immunology'
    | 'Hormones & Endocrine'
    | 'Cardiac Markers'
    | 'Diabetes Profile'
    | 'Urine Examination'
    | 'Radiology & Imaging';
  department: string;
  sampleType: 'Whole Blood' | 'Serum' | 'Plasma' | 'EDTA Blood' | 'Urine' | 'Stool' | 'Swab' | 'Sputum' | 'None';
  containerType: 'Purple EDTA' | 'Red Plain' | 'Gold SST' | 'Grey Fluoride' | 'Sterile Urine Container' | 'NA';
  sampleVolume: string;
  collectionInstructions: string;
  fastingRequired: boolean;
  preparationInstructions?: string;
  processingTimeMinutes: number;
  parameters: TestParameter[];
  price: number;
  discountEligible: boolean;
  active: boolean;
}

export interface TestPackage {
  id: string;
  name: string;
  code: string;
  description: string;
  includedTestIds: string[];
  totalActualPrice: number;
  packagePrice: number;
  discountPercent: number;
  active: boolean;
  idealFor?: string;
}

export type AppointmentStatus = 'BOOKED' | 'WALK_IN' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';

export interface Appointment {
  id: string;
  patientId?: string;
  patientName: string;
  parentOrSpouseName?: string;
  dob?: string;
  age?: number;
  gender?: Gender;
  mobile: string;
  email?: string;
  bloodGroup?: string;
  referringDoctorId?: string;
  referringDoctorName?: string;
  city?: string;
  pincode?: string;
  medicalHistory?: string;
  date: string;
  time: string;
  selectedTestIds: string[];
  selectedPackageIds: string[];
  isHomeCollection: boolean;
  collectionAddress?: string;
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
}

export type PaymentMethod = 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Bank Transfer';

export interface TestBooking {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientRef: string;
  patientName: string;
  patientAge: number;
  patientGender: Gender;
  mobile: string;
  bookingDate: string;
  testIds: string[];
  packageIds: string[];
  totalAmount: number;
  discountAmount: number;
  discountPercent: number;
  netPayable: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  referringDoctorId?: string;
  referringDoctorName?: string;
  status: 'PENDING_SAMPLE' | 'SAMPLE_COLLECTED' | 'PROCESSING' | 'READY_FOR_VERIFICATION' | 'REPORT_PUBLISHED' | 'CANCELLED';
  reportId?: string;
}

export type SampleStatus = 
  | 'COLLECTION_PENDING'
  | 'COLLECTED'
  | 'RECEIVED_IN_LAB'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'RECOLLECTION_REQUIRED'
  | 'PROCESSING';

export interface DiagnosticSample {
  id: string;
  barcode: string; // e.g., SMP-882190
  bookingId: string;
  patientId: string;
  patientRef: string;
  patientName: string;
  testNames: string[];
  sampleType: string;
  containerType: string;
  collectionTime?: string;
  collectedBy?: string;
  location: 'In-Lab' | 'Home Collection';
  status: SampleStatus;
  rejectionReason?: string;
  acceptedAt?: string;
  testedAt?: string;
  isTestedArchived?: boolean;
}

export type ResultFlag = 'NORMAL' | 'LOW' | 'HIGH' | 'CRITICAL_LOW' | 'CRITICAL_HIGH' | 'ABNORMAL';

export interface ParameterResult {
  parameterId: string;
  parameterName: string;
  observedValue: string;
  unit: string;
  referenceRangeText: string;
  flag: ResultFlag;
  method?: string;
  remarks?: string;
}

export interface TestResultGroup {
  testId: string;
  testName: string;
  category: string;
  parameters: ParameterResult[];
}

export type ReportStatus = 
  | 'PENDING_ENTRY'
  | 'UNDER_PROCESSING'
  | 'AWAITING_VERIFICATION'
  | 'VERIFIED'
  | 'PUBLISHED'
  | 'REJECTED';

export interface DiagnosticReport {
  id: string;
  reportNumber: string; // e.g. RPT-2026-9041
  bookingId: string;
  patientId: string;
  patientRef: string;
  patientName: string;
  parentOrSpouseName?: string;
  age: number;
  gender: Gender;
  mobile: string;
  referringDoctorName: string;
  sampleCollectionDate: string;
  sampleReceivedDate: string;
  reportDate: string;
  testGroups: TestResultGroup[];
  clinicalRemarks: string;
  interpretation: string;
  status: ReportStatus;
  technicianName: string;
  technicianSignatureUrl?: string;
  pathologistName?: string;
  pathologistDesignation?: string;
  pathologistSignatureUrl?: string;
  verifiedAt?: string;
  publishedAt?: string;
  qrCodeVerificationUrl: string;
  version: number;
  downloadCount: number;
  correctionRemarks?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Reagents' | 'Collection Tubes' | 'Test Kits' | 'Syringes & Needles' | 'Slides & Glassware' | 'Consumables';
  batchNumber: string;
  currentStock: number;
  minStockAlert: number;
  unit: string;
  unitCost: number;
  expiryDate: string;
  supplierName: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Expired';
}

export interface Equipment {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  manufacturer: string;
  department: string;
  purchaseDate: string;
  lastCalibrationDate: string;
  nextCalibrationDate: string;
  maintenanceSchedule: string;
  status: 'Operational' | 'Calibration Due' | 'Under Maintenance' | 'Breakdown';
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: 'Reagent Purchase' | 'Equipment Maintenance' | 'Utilities & Power' | 'Staff Salary' | 'Consumables' | 'Rent' | 'Miscellaneous';
  title: string;
  amount: number;
  paymentMethod: PaymentMethod;
  vendorName?: string;
  billNumber?: string;
  recordedBy: string;
}

export interface StaffMember {
  id: string;
  employeeId: string;
  name: string;
  parentsName: string;
  loginPassword: string;
  passwordHash?: string;
  email: string;
  mobile: string;
  altMobile?: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  dob: string;
  age: number;
  gender: Gender;
  bloodGroup?: string;
  nationalId?: string; // Aadhaar / PAN
  role: UserRole;
  designation: string;
  department: string;
  qualification: string;
  medicalRegistrationNumber?: string;
  dutySchedule: string;
  joiningDate: string;
  salaryMonthly: number;
  deductionPf?: number;
  deductionPt?: number;
  deductionTds?: number;
  deductionOther?: number;
  totalDeductions?: number;
  netSalaryMonthly?: number;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  photoUrl?: string;
  signatureUrl?: string; // Digital signature of staff, doctor, or administrator
  permissions?: string[];
  active: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'CRITICAL' | 'REPORT' | 'SAMPLE' | 'PAYMENT' | 'INFO';
  timestamp: string;
  read: boolean;
  linkTab?: string;
}

export interface ActiveOtpSession {
  identifier: string;
  patientId: string;
  patientName: string;
  mobile: string;
  otpCode: string;
  createdAt: number;
  expiresAt: number;
  attemptsLeft: number;
}

export interface DispatchedSms {
  id: string;
  recipientMobile: string;
  patientName: string;
  patientRef: string;
  messageType: 'OTP_VERIFICATION' | 'REPORT_READY' | 'APPOINTMENT_CONFIRMATION' | 'BILL_RECEIPT';
  otpCode?: string;
  messageBody: string;
  status: 'DELIVERED' | 'SENT' | 'FAILED' | 'SIMULATED';
  gatewayProvider: string;
  sentAt: string;
  expiresAt?: string;
  deliveryResponse?: string;
}

export interface SmsGatewaySettings {
  enabled: boolean;
  provider: 'SIMULATOR' | 'FAST2SMS' | 'MSG91' | 'TWILIO' | 'CUSTOM_WEBHOOK';
  apiKey: string;
  apiSecret?: string;
  senderId: string;
  twilioPhone?: string;
  dltTemplateId: string;
  webhookUrl?: string;
  autoForwardToMobile: boolean;
}

export interface BulkSalaryDisbursementStaffItem {
  staffId: string;
  employeeId: string;
  name: string;
  role: string;
  designation: string;
  department: string;
  parentsName?: string;
  photoUrl?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  gross: number;
  pf: number;
  pt: number;
  tds: number;
  other: number;
  totalDeductions: number;
  netSalary: number;
  subVoucher: string;
}

export interface BulkSalaryDisbursementVoucher {
  id: string;
  masterReference: string;
  disbursementDate: string;
  payrollMonth: string; // YYYY-MM
  paymentMethod: PaymentMethod;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  beneficiariesCount: number;
  recordedBy: string;
  status: 'SETTLED' | 'PROCESSED';
  paidStaff: BulkSalaryDisbursementStaffItem[];
  createdAt: string;
}

export interface LabSettings {
  labName: string;
  tagline: string;
  address: string;
  cityState: string;
  phone: string;
  emergencyPhone: string;
  email: string;
  website: string;
  gstin: string;
  nablAccreditationNumber: string;
  reportHeaderNotice: string;
  reportFooterDisclaimer: string;
  currencySymbol: string;
  taxRatePercent: number;
  otpExpiryMinutes: number;
  smsGatewayEnabled: boolean;
  autoPublishEnabled: boolean;
  enableBookSampleCollection: boolean;
  enableDownloadReports: boolean;
  sessionTimeoutMinutes?: number; // Inactivity auto-logout duration (default 30 minutes, 0 to disable)
}
