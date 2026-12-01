import {
  Patient,
  Appointment,
  TestBooking,
  DiagnosticSample,
  DiagnosticReport,
  DispatchedSms,
  Gender,
  AppointmentStatus,
  PaymentMethod,
  SampleStatus,
  ReportStatus
} from '../types';
import { supabase, isSupabaseConfigured, SUPABASE_PROJECT_ID, SUPABASE_URL } from '../lib/supabaseClient';

export type SupabaseTableName =
  | 'patients'
  | 'appointments'
  | 'bookings'
  | 'samples'
  | 'reports'
  | 'dispatched_sms';

export type SupabaseConnectionState =
  | 'INITIALIZING'
  | 'CONNECTED'
  | 'SYNCING'
  | 'SCHEMA_REQUIRED'
  | 'ERROR';

export interface SupabaseSyncStatus {
  state: SupabaseConnectionState;
  projectId: string;
  url: string;
  lastSyncedAt?: string;
  errorMessage?: string;
  missingTables?: string[];
  remoteCounts?: Record<SupabaseTableName, number>;
}

const isMissingTableError = (error: any): boolean => {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
};

// -------------------- Row Mappers --------------------

export const mapPatientToRow = (p: Patient) => ({
  id: p.id,
  ref_number: p.refNumber,
  name: p.name,
  parent_or_spouse_name: p.parentOrSpouseName ?? null,
  dob: p.dob ?? '',
  age: Number(p.age) || 0,
  gender: p.gender || 'Male',
  mobile: p.mobile || '',
  alt_mobile: p.altMobile ?? null,
  email: p.email ?? null,
  address: p.address ?? '',
  city: p.city ?? '',
  district: p.district ?? '',
  state: p.state ?? '',
  pincode: p.pincode ?? '',
  blood_group: p.bloodGroup ?? null,
  referring_doctor_id: p.referringDoctorId ?? null,
  referring_doctor_name: p.referringDoctorName ?? null,
  registration_date: p.registrationDate || new Date().toISOString(),
  medical_history: p.medicalHistory ?? null,
  special_instructions: p.specialInstructions ?? null,
  selected_test_ids: p.selectedTestIds ?? [],
  selected_test_names: p.selectedTestNames ?? [],
  notes: p.notes ?? null,
  outstanding_balance: Number(p.outstandingBalance) || 0,
  payment_status: p.paymentStatus ?? 'UNPAID',
  appointment_id: p.appointmentId ?? null,
  is_archived: Boolean(p.isArchived),
  archived_at: p.archivedAt ?? null,
  archive_reason: p.archiveReason ?? null,
  updated_at: new Date().toISOString()
});

export const mapRowToPatient = (row: any): Patient => ({
  id: row.id,
  refNumber: row.ref_number,
  name: row.name,
  parentOrSpouseName: row.parent_or_spouse_name ?? undefined,
  dob: row.dob ?? '',
  age: Number(row.age) || 0,
  gender: (row.gender as Gender) || 'Male',
  mobile: row.mobile ?? '',
  altMobile: row.alt_mobile ?? undefined,
  email: row.email ?? undefined,
  address: row.address ?? '',
  city: row.city ?? '',
  district: row.district ?? '',
  state: row.state ?? '',
  pincode: row.pincode ?? '',
  bloodGroup: row.blood_group ?? undefined,
  referringDoctorId: row.referring_doctor_id ?? undefined,
  referringDoctorName: row.referring_doctor_name ?? undefined,
  registrationDate: row.registration_date ?? '',
  medicalHistory: row.medical_history ?? undefined,
  specialInstructions: row.special_instructions ?? undefined,
  selectedTestIds: Array.isArray(row.selected_test_ids) ? row.selected_test_ids : [],
  selectedTestNames: Array.isArray(row.selected_test_names) ? row.selected_test_names : [],
  notes: row.notes ?? undefined,
  outstandingBalance: Number(row.outstanding_balance) || 0,
  paymentStatus: row.payment_status ?? undefined,
  appointmentId: row.appointment_id ?? undefined,
  isArchived: Boolean(row.is_archived),
  archivedAt: row.archived_at ?? undefined,
  archiveReason: row.archive_reason ?? undefined
});

export const mapAppointmentToRow = (a: Appointment) => ({
  id: a.id,
  patient_id: a.patientId ?? null,
  patient_name: a.patientName,
  parent_or_spouse_name: a.parentOrSpouseName ?? null,
  dob: a.dob ?? null,
  age: a.age !== undefined ? Number(a.age) : null,
  gender: a.gender ?? null,
  mobile: a.mobile || '',
  email: a.email ?? null,
  blood_group: a.bloodGroup ?? null,
  referring_doctor_id: a.referringDoctorId ?? null,
  referring_doctor_name: a.referringDoctorName ?? null,
  city: a.city ?? null,
  pincode: a.pincode ?? null,
  medical_history: a.medicalHistory ?? null,
  date: a.date || '',
  time: a.time || '',
  selected_test_ids: a.selectedTestIds ?? [],
  selected_package_ids: a.selectedPackageIds ?? [],
  is_home_collection: Boolean(a.isHomeCollection),
  collection_address: a.collectionAddress ?? null,
  status: a.status || 'BOOKED',
  notes: a.notes ?? null,
  created_at: a.createdAt || new Date().toISOString(),
  updated_at: new Date().toISOString()
});

export const mapRowToAppointment = (row: any): Appointment => ({
  id: row.id,
  patientId: row.patient_id ?? undefined,
  patientName: row.patient_name,
  parentOrSpouseName: row.parent_or_spouse_name ?? undefined,
  dob: row.dob ?? undefined,
  age: row.age !== null && row.age !== undefined ? Number(row.age) : undefined,
  gender: row.gender ? (row.gender as Gender) : undefined,
  mobile: row.mobile ?? '',
  email: row.email ?? undefined,
  bloodGroup: row.blood_group ?? undefined,
  referringDoctorId: row.referring_doctor_id ?? undefined,
  referringDoctorName: row.referring_doctor_name ?? undefined,
  city: row.city ?? undefined,
  pincode: row.pincode ?? undefined,
  medicalHistory: row.medical_history ?? undefined,
  date: row.date ?? '',
  time: row.time ?? '',
  selectedTestIds: Array.isArray(row.selected_test_ids) ? row.selected_test_ids : [],
  selectedPackageIds: Array.isArray(row.selected_package_ids) ? row.selected_package_ids : [],
  isHomeCollection: Boolean(row.is_home_collection),
  collectionAddress: row.collection_address ?? undefined,
  status: (row.status as AppointmentStatus) || 'BOOKED',
  notes: row.notes ?? undefined,
  createdAt: row.created_at ?? new Date().toISOString()
});

export const mapBookingToRow = (b: TestBooking) => ({
  id: b.id,
  invoice_number: b.invoiceNumber,
  patient_id: b.patientId,
  patient_ref: b.patientRef,
  patient_name: b.patientName,
  patient_age: Number(b.patientAge) || 0,
  patient_gender: b.patientGender || 'Male',
  mobile: b.mobile || '',
  booking_date: b.bookingDate || new Date().toISOString(),
  test_ids: b.testIds ?? [],
  package_ids: b.packageIds ?? [],
  total_amount: Number(b.totalAmount) || 0,
  discount_amount: Number(b.discountAmount) || 0,
  discount_percent: Number(b.discountPercent) || 0,
  net_payable: Number(b.netPayable) || 0,
  paid_amount: Number(b.paidAmount) || 0,
  due_amount: Number(b.dueAmount) || 0,
  payment_method: b.paymentMethod || 'Cash',
  referring_doctor_id: b.referringDoctorId ?? null,
  referring_doctor_name: b.referringDoctorName ?? null,
  status: b.status || 'PENDING_SAMPLE',
  report_id: b.reportId ?? null,
  updated_at: new Date().toISOString()
});

export const mapRowToBooking = (row: any): TestBooking => ({
  id: row.id,
  invoiceNumber: row.invoice_number,
  patientId: row.patient_id,
  patientRef: row.patient_ref,
  patientName: row.patient_name,
  patientAge: Number(row.patient_age) || 0,
  patientGender: (row.patient_gender as Gender) || 'Male',
  mobile: row.mobile ?? '',
  bookingDate: row.booking_date ?? '',
  testIds: Array.isArray(row.test_ids) ? row.test_ids : [],
  packageIds: Array.isArray(row.package_ids) ? row.package_ids : [],
  totalAmount: Number(row.total_amount) || 0,
  discountAmount: Number(row.discount_amount) || 0,
  discountPercent: Number(row.discount_percent) || 0,
  netPayable: Number(row.net_payable) || 0,
  paidAmount: Number(row.paid_amount) || 0,
  dueAmount: Number(row.due_amount) || 0,
  paymentMethod: (row.payment_method as PaymentMethod) || 'Cash',
  referringDoctorId: row.referring_doctor_id ?? undefined,
  referringDoctorName: row.referring_doctor_name ?? undefined,
  status: row.status || 'PENDING_SAMPLE',
  reportId: row.report_id ?? undefined
});

export const mapSampleToRow = (s: DiagnosticSample) => ({
  id: s.id,
  barcode: s.barcode,
  booking_id: s.bookingId,
  patient_id: s.patientId,
  patient_ref: s.patientRef,
  patient_name: s.patientName,
  test_names: s.testNames ?? [],
  sample_type: s.sampleType ?? '',
  container_type: s.containerType ?? '',
  collection_time: s.collectionTime ?? null,
  collected_by: s.collectedBy ?? null,
  location: s.location || 'In-Lab',
  status: s.status || 'COLLECTION_PENDING',
  rejection_reason: s.rejectionReason ?? null,
  accepted_at: s.acceptedAt ?? null,
  tested_at: s.testedAt ?? null,
  is_tested_archived: Boolean(s.isTestedArchived),
  updated_at: new Date().toISOString()
});

export const mapRowToSample = (row: any): DiagnosticSample => ({
  id: row.id,
  barcode: row.barcode,
  bookingId: row.booking_id,
  patientId: row.patient_id,
  patientRef: row.patient_ref,
  patientName: row.patient_name,
  testNames: Array.isArray(row.test_names) ? row.test_names : [],
  sampleType: row.sample_type ?? '',
  containerType: row.container_type ?? '',
  collectionTime: row.collection_time ?? undefined,
  collectedBy: row.collected_by ?? undefined,
  location: row.location === 'Home Collection' ? 'Home Collection' : 'In-Lab',
  status: (row.status as SampleStatus) || 'COLLECTION_PENDING',
  rejectionReason: row.rejection_reason ?? undefined,
  acceptedAt: row.accepted_at ?? undefined,
  testedAt: row.tested_at ?? undefined,
  isTestedArchived: Boolean(row.is_tested_archived)
});

export const mapReportToRow = (r: DiagnosticReport) => ({
  id: r.id,
  report_number: r.reportNumber,
  booking_id: r.bookingId,
  patient_id: r.patientId,
  patient_ref: r.patientRef,
  patient_name: r.patientName,
  parent_or_spouse_name: r.parentOrSpouseName ?? null,
  age: Number(r.age) || 0,
  gender: r.gender || 'Male',
  mobile: r.mobile || '',
  referring_doctor_name: r.referringDoctorName ?? '',
  sample_collection_date: r.sampleCollectionDate ?? '',
  sample_received_date: r.sampleReceivedDate ?? '',
  report_date: r.reportDate ?? '',
  test_groups: r.testGroups ?? [],
  clinical_remarks: r.clinicalRemarks ?? '',
  interpretation: r.interpretation ?? '',
  status: r.status || 'PENDING_ENTRY',
  technician_name: r.technicianName ?? '',
  technician_signature_url: r.technicianSignatureUrl ?? null,
  pathologist_name: r.pathologistName ?? null,
  pathologist_designation: r.pathologistDesignation ?? null,
  pathologist_signature_url: r.pathologistSignatureUrl ?? null,
  verified_at: r.verifiedAt ?? null,
  published_at: r.publishedAt ?? null,
  qr_code_verification_url: r.qrCodeVerificationUrl ?? '',
  version: Number(r.version) || 1,
  download_count: Number(r.downloadCount) || 0,
  correction_remarks: r.correctionRemarks ?? null,
  updated_at: new Date().toISOString()
});

export const mapRowToReport = (row: any): DiagnosticReport => ({
  id: row.id,
  reportNumber: row.report_number,
  bookingId: row.booking_id,
  patientId: row.patient_id,
  patientRef: row.patient_ref,
  patientName: row.patient_name,
  parentOrSpouseName: row.parent_or_spouse_name ?? undefined,
  age: Number(row.age) || 0,
  gender: (row.gender as Gender) || 'Male',
  mobile: row.mobile ?? '',
  referringDoctorName: row.referring_doctor_name ?? '',
  sampleCollectionDate: row.sample_collection_date ?? '',
  sampleReceivedDate: row.sample_received_date ?? '',
  reportDate: row.report_date ?? '',
  testGroups: Array.isArray(row.test_groups) ? row.test_groups : [],
  clinicalRemarks: row.clinical_remarks ?? '',
  interpretation: row.interpretation ?? '',
  status: (row.status as ReportStatus) || 'PENDING_ENTRY',
  technicianName: row.technician_name ?? '',
  technicianSignatureUrl: row.technician_signature_url ?? undefined,
  pathologistName: row.pathologist_name ?? undefined,
  pathologistDesignation: row.pathologist_designation ?? undefined,
  pathologistSignatureUrl: row.pathologist_signature_url ?? undefined,
  verifiedAt: row.verified_at ?? undefined,
  publishedAt: row.published_at ?? undefined,
  qrCodeVerificationUrl: row.qr_code_verification_url ?? '',
  version: Number(row.version) || 1,
  downloadCount: Number(row.download_count) || 0,
  correctionRemarks: row.correction_remarks ?? undefined
});

export const mapSmsToRow = (s: DispatchedSms) => ({
  id: s.id,
  recipient_mobile: s.recipientMobile,
  patient_name: s.patientName,
  patient_ref: s.patientRef,
  message_type: s.messageType,
  otp_code: s.otpCode ?? null,
  message_body: s.messageBody,
  status: s.status,
  gateway_provider: s.gatewayProvider,
  sent_at: s.sentAt,
  expires_at: s.expiresAt ?? null,
  delivery_response: s.deliveryResponse ?? null
});

export const mapRowToSms = (row: any): DispatchedSms => ({
  id: row.id,
  recipientMobile: row.recipient_mobile,
  patientName: row.patient_name,
  patientRef: row.patient_ref,
  messageType: row.message_type,
  otpCode: row.otp_code ?? undefined,
  messageBody: row.message_body,
  status: row.status,
  gatewayProvider: row.gateway_provider,
  sentAt: row.sent_at,
  expiresAt: row.expires_at ?? undefined,
  deliveryResponse: row.delivery_response ?? undefined
});

// -------------------- Cloud Operations --------------------

export interface FetchedPatientDomainData {
  status: SupabaseSyncStatus;
  patients: Patient[];
  appointments: Appointment[];
  bookings: TestBooking[];
  samples: DiagnosticSample[];
  reports: DiagnosticReport[];
  dispatchedSms: DispatchedSms[];
}

export async function fetchAllPatientDomainData(): Promise<FetchedPatientDomainData> {
  if (!isSupabaseConfigured) {
    return {
      status: {
        state: 'ERROR',
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        errorMessage: 'Supabase credentials are not configured.'
      },
      patients: [],
      appointments: [],
      bookings: [],
      samples: [],
      reports: [],
      dispatchedSms: []
    };
  }

  const [pRes, aRes, bRes, sRes, rRes, smsRes] = await Promise.all([
    supabase.from('patients').select('*'),
    supabase.from('appointments').select('*'),
    supabase.from('bookings').select('*'),
    supabase.from('samples').select('*'),
    supabase.from('reports').select('*'),
    supabase.from('dispatched_sms').select('*')
  ]);

  const tableResults: { name: SupabaseTableName; res: any }[] = [
    { name: 'patients', res: pRes },
    { name: 'appointments', res: aRes },
    { name: 'bookings', res: bRes },
    { name: 'samples', res: sRes },
    { name: 'reports', res: rRes },
    { name: 'dispatched_sms', res: smsRes }
  ];

  const missingTables = tableResults
    .filter(t => isMissingTableError(t.res.error))
    .map(t => t.name);

  if (missingTables.length > 0) {
    return {
      status: {
        state: 'SCHEMA_REQUIRED',
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        missingTables,
        errorMessage: `Connected to Supabase project ${SUPABASE_PROJECT_ID}, but table(s) need setup: ${missingTables.join(', ')}. Run supabase/schema.sql in Supabase SQL Editor.`
      },
      patients: [],
      appointments: [],
      bookings: [],
      samples: [],
      reports: [],
      dispatchedSms: []
    };
  }

  const firstError = tableResults.find(t => t.res.error)?.res.error;
  if (firstError) {
    return {
      status: {
        state: 'ERROR',
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        errorMessage: firstError.message || 'Failed querying Supabase tables.'
      },
      patients: [],
      appointments: [],
      bookings: [],
      samples: [],
      reports: [],
      dispatchedSms: []
    };
  }

  const patients = (pRes.data || []).map(mapRowToPatient);
  const appointments = (aRes.data || []).map(mapRowToAppointment);
  const bookings = (bRes.data || []).map(mapRowToBooking);
  const samples = (sRes.data || []).map(mapRowToSample);
  const reports = (rRes.data || []).map(mapRowToReport);
  const dispatchedSms = (smsRes.data || []).map(mapRowToSms);

  return {
    status: {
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
    },
    patients,
    appointments,
    bookings,
    samples,
    reports,
    dispatchedSms
  };
}

export async function upsertRecordsToSupabase(
  table: SupabaseTableName,
  rows: Record<string, any>[]
): Promise<{ ok: boolean; schemaMissing?: boolean; error?: string }> {
  if (!isSupabaseConfigured || rows.length === 0) {
    return { ok: true };
  }

  // Chunk upserts into batches of 100 rows to avoid payload limits
  const chunkSize = 100;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        schemaMissing: isMissingTableError(error),
        error: error.message
      };
    }
  }

  return { ok: true };
}

export async function deleteRecordFromSupabase(
  table: SupabaseTableName,
  id: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !id) return { ok: true };
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function pushAllPatientDomainDataToSupabase(payload: {
  patients: Patient[];
  appointments: Appointment[];
  bookings: TestBooking[];
  samples: DiagnosticSample[];
  reports: DiagnosticReport[];
  dispatchedSms: DispatchedSms[];
}): Promise<SupabaseSyncStatus> {
  const operations: { table: SupabaseTableName; rows: Record<string, any>[] }[] = [
    { table: 'patients', rows: payload.patients.map(mapPatientToRow) },
    { table: 'appointments', rows: payload.appointments.map(mapAppointmentToRow) },
    { table: 'bookings', rows: payload.bookings.map(mapBookingToRow) },
    { table: 'samples', rows: payload.samples.map(mapSampleToRow) },
    { table: 'reports', rows: payload.reports.map(mapReportToRow) },
    { table: 'dispatched_sms', rows: payload.dispatchedSms.map(mapSmsToRow) }
  ];

  const missingTables: string[] = [];
  let errorMsg: string | undefined;

  for (const op of operations) {
    const res = await upsertRecordsToSupabase(op.table, op.rows);
    if (!res.ok) {
      if (res.schemaMissing) {
        missingTables.push(op.table);
      } else if (!errorMsg) {
        errorMsg = res.error;
      }
    }
  }

  if (missingTables.length > 0) {
    return {
      state: 'SCHEMA_REQUIRED',
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      missingTables,
      errorMessage: `Tables missing in Supabase: ${missingTables.join(', ')}. Please execute supabase/schema.sql in Supabase SQL Editor.`
    };
  }

  if (errorMsg) {
    return {
      state: 'ERROR',
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      errorMessage: errorMsg
    };
  }

  return {
    state: 'CONNECTED',
    projectId: SUPABASE_PROJECT_ID,
    url: SUPABASE_URL,
    lastSyncedAt: new Date().toISOString(),
    remoteCounts: {
      patients: payload.patients.length,
      appointments: payload.appointments.length,
      bookings: payload.bookings.length,
      samples: payload.samples.length,
      reports: payload.reports.length,
      dispatched_sms: payload.dispatchedSms.length
    }
  };
}
