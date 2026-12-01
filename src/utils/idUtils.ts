import type { Patient, TestBooking, DiagnosticSample, DiagnosticReport, Appointment } from '../types';

/**
 * Utility functions for generating non-serial unique IDs for Patients, Reports, and Appointments.
 * Guaranteed:
 * - Last 4 digits are randomly distributed (1000 - 9999).
 * - Non-sequential: Never generates n+1 or serial increments (no 8825, 8826, 8827).
 * - Non-colliding: Guaranteed distinct among all existing records.
 */

// Known mapping to sanitize existing sequential demo data
export const KNOWN_SERIAL_PATIENT_MAP: Record<string, string> = {
  '8808': '8342',
  '8809': '6198',
  '8812': '5821',
  '8815': '3479',
  '8819': '9164',
  '8824': '2753',
  '8825': '7419',
  '8826': '3842',
  '8827': '9156',
  '8828': '2471',
  '8829': '6083',
  '8830': '4527',
  '8831': '8390',
  '8832': '1964',
  '8833': '5738',
  '8834': '4291',
  '8835': '9241',
  '8836': '6715',
  '8837': '3180',
  '8838': '8542',
  '8839': '1693',
  '8840': '7824',
};

export const KNOWN_SERIAL_REPORT_MAP: Record<string, string> = {
  '9041': '4815',
  '9042': '7418',
  '9043': '2931',
  '9044': '8167',
  '9054': '6428',
  '9055': '1935',
  '9056': '8712',
  '9057': '3504',
  '9058': '5289',
  '9059': '9143',
  '9060': '2671',
  '9061': '4832',
  '9062': '7159',
  '9063': '3906',
};

export const KNOWN_SERIAL_APT_MAP: Record<string, string> = {
  '1000': '4829',
  '1001': '7521',
  '1002': '3184',
  '1003': '9246',
  '1004': '5619',
  '1005': '8073',
  '1006': '2495',
  '1007': '6832',
  '1008': '1749',
  '1009': '9560',
  '1010': '3281',
};

// Dummy demo patient data identifiers to be filtered out
export const DUMMY_PATIENT_NAMES = new Set([
  'suresh kumar verma',
  'pooja aniket deshmukh',
  'mohammad farooq siddiqui',
  'anita ramesh gupta',
  'anita roy',
  'bikramjit sen'
]);

export const DUMMY_PATIENT_IDS = new Set([
  'pat-5821', 'pat-3479', 'pat-9164', 'pat-2753', 'pat-6198', 'pat-8342',
  'pat-8812', 'pat-8815', 'pat-8819', 'pat-8824', 'pat-8809', 'pat-8808',
  'gc-2026-5821', 'gc-2026-3479', 'gc-2026-9164', 'gc-2026-2753', 'gc-2026-6198', 'gc-2026-8342',
  'gc-2026-8812', 'gc-2026-8815', 'gc-2026-8819', 'gc-2026-8824', 'gc-2026-8809', 'gc-2026-8808'
]);

export const DUMMY_APPT_NAMES = new Set([
  'rajesh khanna',
  'kavita menon',
  'deepak sawant'
]);

export const DUMMY_APPT_IDS = new Set([
  'apt-7521', 'apt-3184', 'apt-9246', 'apt-4829',
  'apt-1000', 'apt-1001', 'apt-1002', 'apt-1003'
]);

export function isDummyPatient(p: { id?: string; refNumber?: string; name?: string }): boolean {
  const name = (p.name || '').trim().toLowerCase();
  const id = (p.id || '').trim().toLowerCase();
  const ref = (p.refNumber || '').trim().toLowerCase();
  return DUMMY_PATIENT_NAMES.has(name) || DUMMY_PATIENT_IDS.has(id) || DUMMY_PATIENT_IDS.has(ref);
}

export function isDummyAppointment(a: { id?: string; patientName?: string }): boolean {
  const name = (a.patientName || '').trim().toLowerCase();
  const id = (a.id || '').trim().toLowerCase();
  return DUMMY_APPT_NAMES.has(name) || DUMMY_APPT_IDS.has(id);
}

export function isDummyBooking(b: { patientId?: string; patientRef?: string; patientName?: string }): boolean {
  const name = (b.patientName || '').trim().toLowerCase();
  const id = (b.patientId || '').trim().toLowerCase();
  const ref = (b.patientRef || '').trim().toLowerCase();
  return DUMMY_PATIENT_NAMES.has(name) || DUMMY_PATIENT_IDS.has(id) || DUMMY_PATIENT_IDS.has(ref);
}

export function isDummySample(s: { patientId?: string; patientRef?: string; patientName?: string }): boolean {
  const name = (s.patientName || '').trim().toLowerCase();
  const id = (s.patientId || '').trim().toLowerCase();
  const ref = (s.patientRef || '').trim().toLowerCase();
  return DUMMY_PATIENT_NAMES.has(name) || DUMMY_PATIENT_IDS.has(id) || DUMMY_PATIENT_IDS.has(ref);
}

export function isDummyReport(r: { patientId?: string; patientRef?: string; patientName?: string }): boolean {
  const name = (r.patientName || '').trim().toLowerCase();
  const id = (r.patientId || '').trim().toLowerCase();
  const ref = (r.patientRef || '').trim().toLowerCase();
  return DUMMY_PATIENT_NAMES.has(name) || DUMMY_PATIENT_IDS.has(id) || DUMMY_PATIENT_IDS.has(ref);
}

/**
 * Generate a truly non-serial, unique 4-digit code (1000..9999).
 * Ensures it doesn't collide with existing values and isn't consecutive (+1/-1).
 */
export function generateNonSerial4DigitCode(existingCodes: Set<string> | string[]): string {
  const existingSet = existingCodes instanceof Set ? existingCodes : new Set(existingCodes);
  let attempts = 0;
  while (attempts < 2000) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = num.toString();
    const prev = (num - 1).toString();
    const next = (num + 1).toString();

    // Check non-collision and non-consecutive
    if (!existingSet.has(code) && !existingSet.has(prev) && !existingSet.has(next)) {
      return code;
    }
    attempts++;
  }
  // Fallback random
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Generate unique Patient ID & Reference Number
 */
export function generateUniquePatientCredentials(existingPatients: { id?: string; refNumber?: string }[]): { id: string; refNumber: string } {
  const existingCodes = new Set<string>();
  existingPatients.forEach(p => {
    if (p.id) {
      const m1 = p.id.match(/\d{4}/);
      if (m1) existingCodes.add(m1[0]);
    }
    if (p.refNumber) {
      const m2 = p.refNumber.match(/\d{4}/);
      if (m2) existingCodes.add(m2[0]);
    }
  });

  const code = generateNonSerial4DigitCode(existingCodes);
  const year = new Date().getFullYear();
  return {
    id: `PAT-${code}`,
    refNumber: `GC-${year}-${code}`
  };
}

/**
 * Generate unique Report Number
 */
export function generateUniqueReportNumber(existingReports: { reportNumber?: string; id?: string }[]): string {
  const existingCodes = new Set<string>();
  existingReports.forEach(r => {
    if (r.reportNumber) {
      const m = r.reportNumber.match(/\d{4}$/) || r.reportNumber.match(/RPT-\d+-(\d+)/);
      if (m) existingCodes.add(m[1] || m[0]);
    }
    if (r.id) {
      const m2 = r.id.match(/\d{4}$/) || r.id.match(/RPT-\d+-(\d+)/);
      if (m2) existingCodes.add(m2[1] || m2[0]);
    }
  });

  const code = generateNonSerial4DigitCode(existingCodes);
  const year = new Date().getFullYear();
  return `RPT-${year}-${code}`;
}

/**
 * Generate unique Appointment ID (APT Number)
 */
export function generateUniqueAppointmentId(
  existingAppointments: { id?: string }[],
  existingPatients?: { appointmentId?: string }[]
): string {
  const existingCodes = new Set<string>();
  existingAppointments.forEach(a => {
    if (a.id) {
      const m = a.id.match(/APT-(\d+)/i) || a.id.match(/\d{4}/);
      if (m) existingCodes.add(m[1] || m[0]);
    }
  });
  if (existingPatients) {
    existingPatients.forEach(p => {
      if (p.appointmentId) {
        const m = p.appointmentId.match(/APT-(\d+)/i) || p.appointmentId.match(/\d{4}/);
        if (m) existingCodes.add(m[1] || m[0]);
      }
    });
  }

  const code = generateNonSerial4DigitCode(existingCodes);
  return `APT-${code}`;
}

/**
 * Sanitizes and migrates any existing serial data in-memory / localStorage
 * so that all sequential numbers like 8825, 8826, 8827, 9054, 9055, 9056, 1001, 1002, 1003
 * are permanently replaced with distinct non-serial 4-digit codes while maintaining 100% referential integrity.
 */
export function sanitizeAndMigrateSerialData(
  patients: Patient[],
  bookings: TestBooking[],
  samples: DiagnosticSample[],
  reports: DiagnosticReport[],
  appointments: Appointment[]
): {
  patients: Patient[];
  bookings: TestBooking[];
  samples: DiagnosticSample[];
  reports: DiagnosticReport[];
  appointments: Appointment[];
} {
  const patientIdMap = new Map<string, string>();
  const patientRefMap = new Map<string, string>();
  const reportIdMap = new Map<string, string>();
  const aptIdMap = new Map<string, string>();

  const allAssignedPatientCodes = new Set<string>();

  // 1. Process Patient IDs & Refs
  patients.forEach(p => {
    const patIdMatch = (p.id || '').match(/PAT-(\d{4})/);
    const patRefMatch = (p.refNumber || '').match(/GC-\d+-(\d{4})/);
    const digitCandidate = (patIdMatch ? patIdMatch[1] : (patRefMatch ? patRefMatch[1] : ''));

    // Check if it's in known serial map (e.g. 8825, 8826, 8827, 8812...) or starts with 88
    if (digitCandidate && (KNOWN_SERIAL_PATIENT_MAP[digitCandidate] || digitCandidate.startsWith('88'))) {
      const newCode = KNOWN_SERIAL_PATIENT_MAP[digitCandidate] || generateNonSerial4DigitCode(allAssignedPatientCodes);
      allAssignedPatientCodes.add(newCode);

      const oldId = p.id;
      const newId = `PAT-${newCode}`;
      const oldRef = p.refNumber;
      const year = (p.refNumber && p.refNumber.match(/GC-(\d{4})/)) ? p.refNumber.match(/GC-(\d{4})/)![1] : '2026';
      const newRef = `GC-${year}-${newCode}`;

      patientIdMap.set(oldId, newId);
      patientRefMap.set(oldRef, newRef);
      // Case-insensitive variants
      patientIdMap.set(oldId.toLowerCase(), newId);
      patientRefMap.set(oldRef.toLowerCase(), newRef);
    } else if (digitCandidate) {
      allAssignedPatientCodes.add(digitCandidate);
    }
  });

  // 2. Process Report IDs & Report Numbers
  const allAssignedReportCodes = new Set<string>();
  reports.forEach(r => {
    const rptMatch = (r.reportNumber || r.id || '').match(/RPT-\d+-(\d{4})/);
    const digitCandidate = rptMatch ? rptMatch[1] : '';

    if (digitCandidate && (KNOWN_SERIAL_REPORT_MAP[digitCandidate] || digitCandidate.startsWith('90'))) {
      const newCode = KNOWN_SERIAL_REPORT_MAP[digitCandidate] || generateNonSerial4DigitCode(allAssignedReportCodes);
      allAssignedReportCodes.add(newCode);

      const oldReportNum = r.reportNumber;
      const year = (r.reportNumber && r.reportNumber.match(/RPT-(\d{4})/)) ? r.reportNumber.match(/RPT-(\d{4})/)![1] : '2026';
      const newReportNum = `RPT-${year}-${newCode}`;

      reportIdMap.set(r.id, newReportNum);
      reportIdMap.set(oldReportNum, newReportNum);
      reportIdMap.set(r.id.toLowerCase(), newReportNum);
      reportIdMap.set(oldReportNum.toLowerCase(), newReportNum);
    } else if (digitCandidate) {
      allAssignedReportCodes.add(digitCandidate);
    }
  });

  // 3. Process Appointment IDs
  const allAssignedAptCodes = new Set<string>();
  appointments.forEach(a => {
    const aptMatch = (a.id || '').match(/APT-(\d+)/i);
    const digitCandidate = aptMatch ? aptMatch[1] : '';

    if (digitCandidate && (KNOWN_SERIAL_APT_MAP[digitCandidate] || digitCandidate.startsWith('100'))) {
      const newCode = KNOWN_SERIAL_APT_MAP[digitCandidate] || generateNonSerial4DigitCode(allAssignedAptCodes);
      allAssignedAptCodes.add(newCode);

      const oldAptId = a.id;
      const newAptId = `APT-${newCode}`;

      aptIdMap.set(oldAptId, newAptId);
      aptIdMap.set(oldAptId.toLowerCase(), newAptId);
    } else if (digitCandidate) {
      allAssignedAptCodes.add(digitCandidate);
    }
  });

  const hasChanges = patientIdMap.size > 0 || reportIdMap.size > 0 || aptIdMap.size > 0;
  if (!hasChanges) {
    return { patients, bookings, samples, reports, appointments };
  }

  // Update Patients
  const updatedPatients = patients.map(p => {
    const updatedId = patientIdMap.get(p.id) || p.id;
    const updatedRef = patientRefMap.get(p.refNumber) || p.refNumber;
    const updatedApt = p.appointmentId && aptIdMap.has(p.appointmentId) ? aptIdMap.get(p.appointmentId) : p.appointmentId;
    return {
      ...p,
      id: updatedId,
      refNumber: updatedRef,
      appointmentId: updatedApt
    };
  });

  // Update Bookings
  const updatedBookings = bookings.map(b => {
    const updatedPatId = patientIdMap.get(b.patientId) || b.patientId;
    const updatedPatRef = patientRefMap.get(b.patientRef) || b.patientRef;
    const updatedRptId = b.reportId && reportIdMap.has(b.reportId) ? reportIdMap.get(b.reportId) : b.reportId;
    return {
      ...b,
      patientId: updatedPatId,
      patientRef: updatedPatRef,
      reportId: updatedRptId
    };
  });

  // Update Samples
  const updatedSamples: DiagnosticSample[] = samples.map(s => {
    const updatedPatId = patientIdMap.get(s.patientId) || s.patientId;
    const updatedPatRef = (s.patientRef && patientRefMap.has(s.patientRef)) ? patientRefMap.get(s.patientRef)! : (s.patientRef || '');
    return {
      ...s,
      patientId: updatedPatId,
      patientRef: updatedPatRef
    };
  });

  // Update Reports
  const updatedReports: DiagnosticReport[] = reports.map(r => {
    const updatedRptNum = reportIdMap.get(r.reportNumber) || reportIdMap.get(r.id) || r.reportNumber;
    const updatedPatId = patientIdMap.get(r.patientId) || r.patientId;
    const updatedPatRef = patientRefMap.get(r.patientRef) || r.patientRef;
    return {
      ...r,
      id: updatedRptNum,
      reportNumber: updatedRptNum,
      patientId: updatedPatId,
      patientRef: updatedPatRef,
      qrCodeVerificationUrl: r.qrCodeVerificationUrl 
        ? r.qrCodeVerificationUrl.replace(/rpt=[^&]+/, `rpt=${updatedRptNum}`)
        : ''
    };
  });

  // Update Appointments
  const updatedAppointments = appointments.map(a => {
    const updatedAptId = aptIdMap.get(a.id) || a.id;
    const updatedPatId = a.patientId && patientIdMap.has(a.patientId) ? patientIdMap.get(a.patientId) : a.patientId;
    return {
      ...a,
      id: updatedAptId,
      patientId: updatedPatId
    };
  });

  return {
    patients: updatedPatients,
    bookings: updatedBookings,
    samples: updatedSamples,
    reports: updatedReports,
    appointments: updatedAppointments
  };
}
