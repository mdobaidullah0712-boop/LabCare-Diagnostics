import React, { useState, useMemo, useEffect } from 'react';
import { useLab } from '../../context/LabContext';
import { Patient, Gender, PaymentMethod, TestBooking, Appointment } from '../../types';
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  FileText, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  AlertCircle, 
  CheckCircle, 
  X,
  CreditCard, 
  Receipt,
  History, 
  Printer, 
  RotateCw, 
  TestTube, 
  Check, 
  Stethoscope, 
  ChevronLeft, 
  ChevronRight,
  IndianRupee,
  Copy,
  Archive,
  RotateCcw,
  Trash2 
} from 'lucide-react';
import { BarcodeGenerator } from '../common/BarcodeGenerator';
import { printIsolatedContent } from '../../utils/printUtils';
import { 
  generatePatientA4Html, 
  generatePatientThermal88mmHtml,
  generateInvoiceA4Html,
  generateInvoiceThermal88mmHtml,
  generateDuePaymentReceiptA4Html,
  generateDuePaymentReceiptThermal88mmHtml
} from '../../utils/printTemplates';
import { resolveDiagnosticTestItem } from '../../utils/testUtils';
import { ManualTestAdder } from '../common/ManualTestAdder';
import { canAccessTab } from '../../utils/rbac';
import { copyToClipboard as robustCopy } from '../../utils/clipboardUtils';
import { safeJsonParse } from '../../utils/security';

interface PatientManagementProps {
  onNavigate?: (tab: string) => void;
  embedded?: boolean;
  onSwitchToAppointments?: () => void;
}

export const PatientManagement: React.FC<PatientManagementProps> = ({
  onNavigate,
  embedded = false
}) => {
  const {
    patients,
    addPatient,
    updatePatient,
    deletePatient,
    doctors,
    bookings,
    reports,
    settings,
    refreshData,
    tests,
    packages,
    createBooking,
    updateBooking,
    deleteBooking,
    payDueBalance,
    addSample,
    appointments,
    samples,
    currentStaffUser,
    currentRole
  } = useLab();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [profileModalPatient, setProfileModalPatient] = useState<Patient | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [formError, setFormError] = useState('');
  const [forwardSampleToast, setForwardSampleToast] = useState<string | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<{ patient: Patient; permanent?: boolean } | null>(null);

  // 1-Click Clipboard Copy State & Toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyToastMsg, setCopyToastMsg] = useState<string | null>(null);

  const handleCopyText = async (text: string, label: string, key: string) => {
    const ok = await robustCopy(text);
    if (ok) {
      setCopiedKey(key);
      setCopyToastMsg(`Copied ${label}: ${text}`);
      setTimeout(() => setCopiedKey(null), 2000);
      setTimeout(() => setCopyToastMsg(null), 3500);
    }
  };

  // Archive Patient Registration State
  const [archiveSearchQuery, setArchiveSearchQuery] = useState('');
  const [archiveFilterStatus, setArchiveFilterStatus] = useState<string>('ALL');
  const [archivePageSize, setArchivePageSize] = useState<number>(10);
  const [archiveCurrentPage, setArchiveCurrentPage] = useState<number>(1);

  // POS Billing & Payment Modal State (for red box payment option)
  const [posModalPatient, setPosModalPatient] = useState<Patient | null>(null);
  const [posSelectedTestIds, setPosSelectedTestIds] = useState<string[]>([]);
  const [posCatalogSearchTerm, setPosCatalogSearchTerm] = useState('');
  const [posDiscountPercent, setPosDiscountPercent] = useState<number>(0);
  const [posPaidAmount, setPosPaidAmount] = useState<number>(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState<PaymentMethod>('UPI');
  const [posError, setPosError] = useState('');
  const [posSuccessBooking, setPosSuccessBooking] = useState<TestBooking | null>(null);

  // Due Balance Payment Modal State
  const [dueModalPatient, setDueModalPatient] = useState<Patient | null>(null);
  const [dueAmountToPay, setDueAmountToPay] = useState<number>(0);
  const [duePaymentMethod, setDuePaymentMethod] = useState<PaymentMethod>('UPI');
  const [dueNotes, setDueNotes] = useState('');
  const [dueError, setDueError] = useState('');
  const [dueSuccessData, setDueSuccessData] = useState<{
    receiptNumber: string;
    previousBalance: number;
    newBalance: number;
    amountPaid: number;
    paymentMethod: string;
  } | null>(null);

  // Form states - Initialized to blank per requirements
  const [name, setName] = useState('');
  const [parentOrSpouseName, setParentOrSpouseName] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState<Gender>('Male');
  const [mobile, setMobile] = useState('');
  const [altMobile, setAltMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [referringDoctorId, setReferringDoctorId] = useState('');
  const [referringDoctorName, setReferringDoctorName] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [forwardedAptId, setForwardedAptId] = useState<string>('');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [testSearchTerm, setTestSearchTerm] = useState('');

  // Search & Filter controls
  const [filterDate, setFilterDate] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Smart 1-to-1 Mapping: Ensures same identity patient gets changed/distinct APT numbers for 2nd, 3rd, and subsequent appointments
  const patientAptMap = useMemo(() => {
    const map = new Map<string, string>();
    const usedAptIds = new Set<string>();

    // 1. Direct explicit link on patient.appointmentId
    patients.forEach(p => {
      if (p.appointmentId) {
        map.set(p.id, p.appointmentId);
        usedAptIds.add(p.appointmentId);
      }
    });

    // 2. Direct explicit link on appointment.patientId
    appointments.forEach(a => {
      if (a.patientId && !map.has(a.patientId)) {
        map.set(a.patientId, a.id);
        usedAptIds.add(a.id);
      }
    });

    // 3. For patient records without an explicit appointmentId, pair with remaining unused appointments
    // of the same identity (matched by phone + name) in chronological order
    const unusedApts = appointments.filter(a => !usedAptIds.has(a.id));
    
    // Group unused appointments by normalized phone + name sorted by date/createdAt ascending
    const aptsByPerson = new Map<string, Appointment[]>();
    [...unusedApts]
      .sort((a, b) => new Date(a.date || a.createdAt).getTime() - new Date(b.date || b.createdAt).getTime())
      .forEach(a => {
        const key = `${(a.mobile || '').replace(/\D/g, '')}::${(a.patientName || '').trim().toLowerCase()}`;
        if (!aptsByPerson.has(key)) aptsByPerson.set(key, []);
        aptsByPerson.get(key)!.push(a);
      });

    // Sort patients needing an APT by registrationDate ascending
    const unmappedPatients = patients.filter(p => !map.has(p.id));
    [...unmappedPatients]
      .sort((a, b) => new Date(a.registrationDate).getTime() - new Date(b.registrationDate).getTime())
      .forEach(p => {
        const key = `${(p.mobile || '').replace(/\D/g, '')}::${(p.name || '').trim().toLowerCase()}`;
        const personApts = aptsByPerson.get(key);
        if (personApts && personApts.length > 0) {
          // Assign the next distinct appointment for this visit encounter
          const nextApt = personApts.shift()!;
          map.set(p.id, nextApt.id);
          usedAptIds.add(nextApt.id);
        }
      });

    return map;
  }, [patients, appointments]);

  const getAptNumberForPatient = (patient: Patient): string | null => {
    return patientAptMap.get(patient.id) || patient.appointmentId || null;
  };

  // Pre-indexed Sample Lookup Map for O(1) rendering performance
  const samplesByPatientKey = useMemo(() => {
    const byId = new Map<string, typeof samples>();
    const byRef = new Map<string, typeof samples>();
    samples.forEach(s => {
      if (s.patientId) {
        const list = byId.get(s.patientId) || [];
        list.push(s);
        byId.set(s.patientId, list);
      }
      if (s.patientRef) {
        const key = s.patientRef.toLowerCase();
        const list = byRef.get(key) || [];
        list.push(s);
        byRef.set(key, list);
      }
    });
    return { byId, byRef };
  }, [samples]);

  // Pre-indexed Bookings Lookup Map for O(1) payment status rendering performance
  const bookingsByPatientKey = useMemo(() => {
    const byId = new Map<string, TestBooking[]>();
    const byRef = new Map<string, TestBooking[]>();
    const byName = new Map<string, TestBooking[]>();
    bookings.forEach(b => {
      if (b.patientId) {
        const list = byId.get(b.patientId) || [];
        list.push(b);
        byId.set(b.patientId, list);
      }
      if (b.patientRef) {
        const rk = b.patientRef.toUpperCase();
        const list = byRef.get(rk) || [];
        list.push(b);
        byRef.set(rk, list);
      }
      if (b.patientName) {
        const nk = b.patientName.toLowerCase().trim();
        const list = byName.get(nk) || [];
        list.push(b);
        byName.set(nk, list);
      }
    });
    return { byId, byRef, byName };
  }, [bookings]);

  // Check if a patient already has an active sample forwarded to Phlebotomy / Lab
  const getPatientSampleStatus = (patient: Patient) => {
    const byIdList = samplesByPatientKey.byId.get(patient.id) || [];
    const byRefList = patient.refNumber
      ? samplesByPatientKey.byRef.get(patient.refNumber.toLowerCase()) || []
      : [];
    const seen = new Set<string>();
    const patientSamples: typeof samples = [];
    for (const s of [...byIdList, ...byRefList]) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        patientSamples.push(s);
      }
    }

    if (patientSamples.length === 0) {
      return { hasSample: false, isRejected: false, activeSample: null, statusText: '' };
    }

    // Active samples are those not rejected
    const activeSample = patientSamples.find(s => s.status !== 'REJECTED');
    if (activeSample) {
      return { 
        hasSample: true, 
        isRejected: false, 
        activeSample,
        statusText: activeSample.status.replace(/_/g, ' ')
      };
    }

    // If all samples were rejected
    const latestRejected = patientSamples[patientSamples.length - 1];
    return { 
      hasSample: true, 
      isRejected: true, 
      activeSample: null,
      rejectedSample: latestRejected,
      statusText: 'REJECTED',
      rejectionReason: latestRejected.rejectionReason || 'Sample rejected by Phlebotomy / Lab'
    };
  };

  const handleArchivePatient = (patient: Patient) => {
    updatePatient(patient.id, {
      ...patient,
      isArchived: true,
      archivedAt: new Date().toISOString()
    });
    setForwardSampleToast(`Patient ${patient.name} (${patient.refNumber}) successfully archived to Archive Patient Registration.`);
    setTimeout(() => setForwardSampleToast(null), 4000);
  };

  const handleRestorePatient = (patient: Patient) => {
    updatePatient(patient.id, {
      ...patient,
      isArchived: false,
      archivedAt: undefined
    });
    setForwardSampleToast(`Patient ${patient.name} (${patient.refNumber}) successfully restored to Active Patient Directory!`);
    setTimeout(() => setForwardSampleToast(null), 4000);
  };

  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      if (p.isArchived) return false; // Exclude archived records from active directory

      const q = searchQuery.toLowerCase().trim();
      const aptNo = getAptNumberForPatient(p);
      const matchesSearch = !q || (
        p.name.toLowerCase().includes(q) ||
        (p.parentOrSpouseName && p.parentOrSpouseName.toLowerCase().includes(q)) ||
        p.refNumber.toLowerCase().includes(q) ||
        (aptNo && aptNo.toLowerCase().includes(q)) ||
        p.mobile.includes(q) ||
        p.city.toLowerCase().includes(q)
      );

      const matchesDate = !filterDate || p.registrationDate.split('T')[0] === filterDate;

      return matchesSearch && matchesDate;
    });
  }, [patients, searchQuery, filterDate, appointments, patientAptMap]);

  const totalEntries = filteredPatients.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedPatients = filteredPatients.slice(startIndex, endIndex);

  // Archive Patient Registrations
  const allArchivedPatients = useMemo(() => {
    return patients.filter(p => p.isArchived);
  }, [patients]);

  const forwardedArchivedCount = useMemo(() => {
    return allArchivedPatients.filter(p => {
      const info = getPatientSampleStatus(p);
      return info.hasSample;
    }).length;
  }, [allArchivedPatients, samples]);

  const manualArchivedCount = useMemo(() => {
    return allArchivedPatients.filter(p => {
      const info = getPatientSampleStatus(p);
      return !info.hasSample;
    }).length;
  }, [allArchivedPatients, samples]);

  const filteredArchivedPatients = useMemo(() => {
    return patients.filter(p => {
      if (!p.isArchived) return false;

      if (archiveFilterStatus === 'FORWARDED') {
        const info = getPatientSampleStatus(p);
        if (!info.hasSample) return false;
      } else if (archiveFilterStatus === 'ARCHIVED') {
        const info = getPatientSampleStatus(p);
        if (info.hasSample) return false;
      }

      if (archiveSearchQuery.trim()) {
        const q = archiveSearchQuery.toLowerCase().trim();
        const aptNo = getAptNumberForPatient(p);
        const match = (
          p.name.toLowerCase().includes(q) ||
          (p.parentOrSpouseName && p.parentOrSpouseName.toLowerCase().includes(q)) ||
          p.refNumber.toLowerCase().includes(q) ||
          (aptNo && aptNo.toLowerCase().includes(q)) ||
          p.mobile.includes(q) ||
          p.city.toLowerCase().includes(q)
        );
        if (!match) return false;
      }

      return true;
    });
  }, [patients, archiveSearchQuery, archiveFilterStatus, patientAptMap, samples]);

  const totalArchiveEntries = filteredArchivedPatients.length;
  const totalArchivePages = Math.ceil(totalArchiveEntries / archivePageSize) || 1;
  const archiveStartIndex = (archiveCurrentPage - 1) * archivePageSize;
  const archiveEndIndex = Math.min(archiveStartIndex + archivePageSize, totalArchiveEntries);
  const paginatedArchivedPatients = filteredArchivedPatients.slice(archiveStartIndex, archiveEndIndex);

  // Search through Master Diagnostic Test Catalog
  const searchedCatalogTests = useMemo(() => {
    const q = testSearchTerm.trim().toLowerCase();
    if (!q) return tests.slice(0, 8);
    return tests.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [tests, testSearchTerm]);

  // Live patient references kept up to date with state after payment/edit/sync
  const liveProfilePatient = useMemo(
    () => (profileModalPatient ? patients.find(p => p.id === profileModalPatient.id) || profileModalPatient : null),
    [profileModalPatient, patients]
  );

  const livePosPatient = useMemo(
    () => (posModalPatient ? patients.find(p => p.id === posModalPatient.id) || posModalPatient : null),
    [posModalPatient, patients]
  );

  const liveDuePatient = useMemo(
    () => (dueModalPatient ? patients.find(p => p.id === dueModalPatient.id) || dueModalPatient : null),
    [dueModalPatient, patients]
  );

  // Search Master Catalog inside POS Billing modal
  const searchedPosCatalogTests = useMemo(() => {
    const q = posCatalogSearchTerm.trim().toLowerCase();
    if (!q) return [];
    return tests
      .filter(
        t =>
          t.name.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [tests, posCatalogSearchTerm]);

  // Total price of selected tests
  const selectedTestsTotalAmount = useMemo(() => {
    return selectedTestIds.reduce((sum, id) => {
      return sum + resolveDiagnosticTestItem(id, tests).price;
    }, 0);
  }, [selectedTestIds, tests]);

  // POS Billing & Payment Calculations
  const posGrossTotal = useMemo(() => {
    return posSelectedTestIds.reduce((sum, id) => {
      return sum + resolveDiagnosticTestItem(id, tests).price;
    }, 0);
  }, [posSelectedTestIds, tests]);

  const posDiscountAmount = Number(((posGrossTotal * posDiscountPercent) / 100).toFixed(2));
  const posNetPayable = Math.max(0, posGrossTotal - posDiscountAmount);
  const posDueAmount = Math.max(0, posNetPayable - posPaidAmount);

  useEffect(() => {
    setPosPaidAmount(posNetPayable);
  }, [posNetPayable]);

  // Check for forward toast from Appointment Management
  useEffect(() => {
    try {
      const toastMsg = sessionStorage.getItem('ldms_forward_toast');
      if (toastMsg) {
        sessionStorage.removeItem('ldms_forward_toast');
        setForwardSampleToast(toastMsg);
        setTimeout(() => setForwardSampleToast(null), 5000);
      }
    } catch (e) {}
  }, []);

  // Handle forwarded patient from Appointment & Home Collection Management
  useEffect(() => {
    try {
      const forwardedDataStr = sessionStorage.getItem('ldms_forward_appointment_to_registration');
      if (forwardedDataStr) {
        sessionStorage.removeItem('ldms_forward_appointment_to_registration');
        const data = safeJsonParse<Record<string, any> | null>(forwardedDataStr, null);
        if (!data) return;
        setEditingPatient(null);
        setName(data.patientName || '');
        setParentOrSpouseName(data.parentOrSpouseName || '');
        setDob(data.dob || '');
        setAge(data.age ? Number(data.age) : '');
        setGender(data.gender || 'Male');
        setMobile(data.mobile ? String(data.mobile).replace(/\D/g, '') : '');
        setAltMobile('');
        setEmail(data.email || '');
        setAddress(data.address || '');
        setCity(data.city || '');
        setDistrict('');
        setState('');
        setPincode(data.pincode || '');
        setBloodGroup(data.bloodGroup || '');
        setReferringDoctorId('');
        setReferringDoctorName(data.referringDoctorName || 'Self / Walk-in / OPD');
        setMedicalHistory(data.medicalHistory || '');
        setSpecialInstructions(data.notes ? `Forwarded from Appointment #${data.appointmentId || ''}: ${data.notes}` : (data.appointmentId ? `Forwarded from Appointment #${data.appointmentId}` : ''));
        setForwardedAptId(data.appointmentId || '');
        setSelectedTestIds(Array.isArray(data.selectedTestIds) ? data.selectedTestIds : []);
        setTestSearchTerm('');
        setFormError('');
        setModalOpen(true);
      }
    } catch (e) {
      console.error('Failed to parse forwarded appointment data', e);
    }
  }, []);

  const handleOpenPosPaymentModal = (patient: Patient) => {
    const fresh = patients.find(p => p.id === patient.id) || patient;
    setPosModalPatient(fresh);
    setPosError('');
    setPosSuccessBooking(null);
    setPosDiscountPercent(0);
    setPosPaymentMethod('UPI');
    setPosCatalogSearchTerm('');

    // Fetch tests from patient registration
    if (fresh.selectedTestIds && fresh.selectedTestIds.length > 0) {
      setPosSelectedTestIds(fresh.selectedTestIds);
    } else if (fresh.selectedTestNames && fresh.selectedTestNames.length > 0) {
      const matched = fresh.selectedTestNames
        .map(name => resolveDiagnosticTestItem(name, tests).id)
        .filter(Boolean);
      setPosSelectedTestIds(matched);
    } else {
      setPosSelectedTestIds([]);
    }
  };

  // Handle open POS request sent back from Sample Collection & Barcode Tracking
  useEffect(() => {
    try {
      const openPosPatientId = sessionStorage.getItem('ldms_open_pos_for_patient_id');
      if (openPosPatientId) {
        sessionStorage.removeItem('ldms_open_pos_for_patient_id');
        const targetPatient = patients.find(p => p.id === openPosPatientId || p.refNumber === openPosPatientId);
        if (targetPatient) {
          handleOpenPosPaymentModal(targetPatient);
          setForwardSampleToast(`Loaded ${targetPatient.name} (${targetPatient.refNumber}) for POS Bill confirmation.`);
          setTimeout(() => setForwardSampleToast(null), 4000);
        }
      }
    } catch (e) {
      console.error('Failed to open POS for patient from Sample Collection', e);
    }
  }, [patients]);

  const handleProcessPosPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPatient = livePosPatient || posModalPatient;
    if (!targetPatient) return;
    setPosError('');

    if (posSelectedTestIds.length === 0) {
      setPosError('Please select at least one diagnostic test to process billing.');
      return;
    }

    const res = createBooking({
      patientId: targetPatient.id,
      testIds: posSelectedTestIds,
      packageIds: [],
      discountAmount: posDiscountAmount,
      discountPercent: posDiscountPercent,
      paidAmount: Number(posPaidAmount),
      paymentMethod: posPaymentMethod,
      referringDoctorId: targetPatient.referringDoctorId || undefined
    });

    if (!res.success || !res.booking) {
      setPosError(res.error || 'Payment processing failed.');
    } else {
      const syncedNames = posSelectedTestIds.map(id => resolveDiagnosticTestItem(id, tests).name);
      setPosModalPatient({
        ...targetPatient,
        selectedTestIds: posSelectedTestIds,
        selectedTestNames: syncedNames,
        outstandingBalance:
          res.booking.dueAmount > 0
            ? (targetPatient.outstandingBalance || 0) + res.booking.dueAmount
            : 0,
        paymentStatus: res.booking.dueAmount > 0 ? 'UNPAID' : 'PAID'
      });
      setPosSuccessBooking(res.booking);
    }
  };

  const handleOpenDuePaymentModal = (patient: Patient) => {
    setDueModalPatient(patient);
    setDueAmountToPay(patient.outstandingBalance || 0);
    setDuePaymentMethod('UPI');
    setDueNotes('');
    setDueError('');
    setDueSuccessData(null);
  };

  const handleConfirmDuePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueModalPatient) return;
    setDueError('');

    if (dueAmountToPay <= 0) {
      setDueError('Please enter a valid amount greater than ₹0.');
      return;
    }

    if (dueAmountToPay > dueModalPatient.outstandingBalance) {
      setDueError(`Amount cannot exceed the total outstanding due of ₹${dueModalPatient.outstandingBalance}.`);
      return;
    }

    const res = payDueBalance(dueModalPatient.id, Number(dueAmountToPay), duePaymentMethod, dueNotes);
    if (!res.success) {
      setDueError(res.error || 'Failed to process due payment.');
    } else {
      setDueSuccessData({
        receiptNumber: res.receiptNumber || `RCP-2026-${Date.now().toString().slice(-5)}`,
        previousBalance: res.previousBalance ?? dueModalPatient.outstandingBalance,
        newBalance: res.newBalance ?? (dueModalPatient.outstandingBalance - Number(dueAmountToPay)),
        amountPaid: Number(dueAmountToPay),
        paymentMethod: duePaymentMethod
      });
    }
  };

  // Helper to determine payment status: 'PAID' | 'UNPAID' | 'DUE'
  const getPatientPaymentStatus = (patient: Patient): 'PAID' | 'UNPAID' | 'DUE' => {
    // 1. If explicit due balance > 0
    if ((patient.outstandingBalance || 0) > 0) {
      return 'DUE';
    }

    // 2. If explicit paymentStatus is set
    if (patient.paymentStatus === 'PAID') {
      return 'PAID';
    }
    if (patient.paymentStatus === 'UNPAID') {
      return 'UNPAID';
    }

    // 3. Fallback: Check pre-indexed bookings for this patient
    const matchedBookingsMap = new Map<string, TestBooking>();
    for (const b of bookingsByPatientKey.byId.get(patient.id) || []) matchedBookingsMap.set(b.id, b);
    if (patient.refNumber) {
      for (const b of bookingsByPatientKey.byRef.get(patient.refNumber.toUpperCase()) || []) {
        matchedBookingsMap.set(b.id, b);
      }
    }
    if (patient.name) {
      for (const b of bookingsByPatientKey.byName.get(patient.name.toLowerCase().trim()) || []) {
        matchedBookingsMap.set(b.id, b);
      }
    }
    const patientBookings = Array.from(matchedBookingsMap.values());

    if (patientBookings.length > 0) {
      const totalPaid = patientBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
      const totalDue = patientBookings.reduce((sum, b) => sum + (b.dueAmount || 0), 0);
      if (totalPaid > 0 && totalDue === 0) {
        return 'PAID';
      }
      if (totalDue > 0) {
        return 'DUE';
      }
    }

    // 4. Otherwise, patient has not made payment via POS Billing Desk yet
    return 'UNPAID';
  };

  const handleForwardToSampleCollection = (inputPatient: Patient) => {
    const patient = patients.find(p => p.id === inputPatient.id) || inputPatient;

    // Check if sample already forwarded and active (not rejected)
    const sampleInfo = getPatientSampleStatus(patient);
    if (sampleInfo.hasSample && !sampleInfo.isRejected) {
      setForwardSampleToast(`Cannot forward duplicate sample: Patient ${patient.name} (${patient.refNumber}) already has an active sample in Phlebotomy (${sampleInfo.activeSample?.barcode} - ${sampleInfo.statusText}). Forwarding is blocked until sample is rejected.`);
      setTimeout(() => setForwardSampleToast(null), 5000);
      return;
    }

    // 1. Resolve test names cleanly from patient registration & POS bookings (including Manual Custom tests)
    const testNames: string[] = [];
    const pushUniqueName = (rawName?: string) => {
      const clean = (rawName || '').trim();
      if (clean && !testNames.includes(clean)) {
        testNames.push(clean);
      }
    };

    if (patient.selectedTestIds && patient.selectedTestIds.length > 0) {
      patient.selectedTestIds.forEach(id => pushUniqueName(resolveDiagnosticTestItem(id, tests).name));
    }
    if (patient.selectedTestNames && patient.selectedTestNames.length > 0) {
      patient.selectedTestNames.forEach(tName => pushUniqueName(resolveDiagnosticTestItem(tName, tests).name));
    }

    const patientBookings = bookings.filter(
      b => b.patientId === patient.id || (patient.refNumber && b.patientRef === patient.refNumber)
    );
    patientBookings.forEach(b => {
      (b.testIds || []).forEach(tId => pushUniqueName(resolveDiagnosticTestItem(tId, tests).name));
      (b.packageIds || []).forEach(pId => {
        const p = packages.find(item => item.id === pId);
        if (p) pushUniqueName(p.name);
      });
    });

    if (testNames.length === 0) {
      testNames.push('Routine Diagnostic Specimen');
    }

    const linkedBooking = patientBookings[0];
    const linkedBookingId = linkedBooking ? linkedBooking.id : `BKG-${Date.now().toString().slice(-4)}`;

    // 2. Add sample accession record to Sample Collection & Barcode Tracking
    const newSample = addSample({
      bookingId: linkedBookingId,
      patientId: patient.id,
      patientRef: patient.refNumber,
      patientName: patient.name,
      testNames,
      sampleType: 'Blood / Serum Specimen',
      containerType: 'Purple EDTA + Gold SST',
      collectionTime: new Date().toISOString(),
      collectedBy: 'Sunita Verma (Phlebotomist)',
      location: 'In-Lab',
      status: 'COLLECTED'
    });

    // Update pending bookings for this patient via LabContext updater (no direct state mutation)
    patientBookings.forEach(b => {
      if (b.status === 'PENDING_SAMPLE') {
        updateBooking(b.id, { status: 'SAMPLE_COLLECTED' });
      }
    });

    // 3. Automatically archive patient registration upon forwarding to Sample Tested
    updatePatient(patient.id, {
      isArchived: true,
      archivedAt: new Date().toISOString()
    });

    // 4. Persist confirmation banner and navigate to Phlebotomy & Specimen Accessioning
    try {
      sessionStorage.setItem(
        'ldms_sample_forward_toast',
        `Specimen ${newSample.barcode} for ${patient.name} (${patient.refNumber}) forwarded to Sample Tested & Send For Report Entry.`
      );
    } catch {}

    const activeRole = currentStaffUser?.role || currentRole;
    if (onNavigate && canAccessTab(activeRole, 'samples')) {
      onNavigate('samples');
    } else {
      setForwardSampleToast(`Patient ${patient.name} (${patient.refNumber}) forwarded to Sample Collection! Barcode: ${newSample.barcode}`);
      setTimeout(() => setForwardSampleToast(null), 5000);
    }
  };

  const handleOpenAddModal = () => {
    setEditingPatient(null);
    setForwardedAptId('');
    setName('');
    setParentOrSpouseName('');
    setDob('');
    setAge('');
    setGender('Male');
    setMobile('');
    setAltMobile('');
    setEmail('');
    setAddress('');
    setCity('');
    setDistrict('');
    setState('');
    setPincode('');
    setBloodGroup('');
    setReferringDoctorId('');
    setReferringDoctorName('');
    setMedicalHistory('');
    setSpecialInstructions('');
    setSelectedTestIds([]);
    setTestSearchTerm('');
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEditModal = (p: Patient) => {
    setEditingPatient(p);
    setForwardedAptId(p.appointmentId || '');
    setName(p.name);
    setParentOrSpouseName(p.parentOrSpouseName || '');
    setDob(p.dob || '');
    setAge(p.age || '');
    setGender(p.gender);
    setMobile(p.mobile);
    setAltMobile(p.altMobile || '');
    setEmail(p.email || '');
    setAddress(p.address || '');
    setCity(p.city || '');
    setDistrict(p.district || '');
    setState(p.state || '');
    setPincode(p.pincode || '');
    setBloodGroup(p.bloodGroup || '');
    setReferringDoctorId(p.referringDoctorId || '');
    setReferringDoctorName(p.referringDoctorName || '');
    setMedicalHistory(p.medicalHistory || '');
    setSpecialInstructions(p.specialInstructions || '');
    setSelectedTestIds(p.selectedTestIds || []);
    setTestSearchTerm('');
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanMobile = mobile.replace(/\D/g, '').trim();
    if (cleanMobile.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    // Determine final referring doctor name (editable)
    const effectiveDoctorName = referringDoctorName.trim() || 
      (referringDoctorId ? doctors.find(d => d.id === referringDoctorId)?.name : 'Self / General OPD');

    const selectedTestNames = selectedTestIds
      .map(id => resolveDiagnosticTestItem(id, tests).name);

    if (editingPatient) {
      updatePatient(editingPatient.id, {
        name,
        parentOrSpouseName: parentOrSpouseName.trim() || undefined,
        dob,
        age: Number(age) || 0,
        gender,
        mobile: cleanMobile,
        altMobile,
        email,
        address,
        city,
        district,
        state,
        pincode,
        bloodGroup,
        referringDoctorId,
        referringDoctorName: effectiveDoctorName,
        medicalHistory,
        specialInstructions: specialInstructions.trim() || undefined,
        selectedTestIds,
        selectedTestNames,
        notes: specialInstructions ? `Special Instructions: ${specialInstructions}` : undefined,
        appointmentId: forwardedAptId.trim() || editingPatient.appointmentId || undefined
      });
      setModalOpen(false);
    } else {
      const res = addPatient({
        name,
        parentOrSpouseName: parentOrSpouseName.trim() || undefined,
        dob,
        age: Number(age) || 0,
        gender,
        mobile: cleanMobile,
        altMobile,
        email,
        address,
        city,
        district,
        state,
        pincode,
        bloodGroup,
        referringDoctorId,
        referringDoctorName: effectiveDoctorName,
        medicalHistory,
        specialInstructions: specialInstructions.trim() || undefined,
        selectedTestIds,
        selectedTestNames,
        notes: specialInstructions ? `Special Instructions: ${specialInstructions}` : undefined,
        appointmentId: forwardedAptId.trim() || undefined,
        outstandingBalance: 0
      });

      if (!res.success) {
        setFormError(res.error || 'Failed to add patient.');
      } else {
        setModalOpen(false);
      }
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'p-4 sm:p-6 lg:p-8 space-y-6'}>
      
      {/* Toast Notification */}
      {forwardSampleToast && (
        <div className="fixed top-4 right-4 z-50 bg-teal-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-top duration-200">
          <CheckCircle className="w-4 h-4" />
          <span>{forwardSampleToast}</span>
        </div>
      )}

      {/* 1-Click Clipboard Toast */}
      {copyToastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-top duration-200 border border-slate-700">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{copyToastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Patient Management & Registration
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Patient Records"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Patient</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search input with clear cross button */}
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by Patient Name, Ref (e.g. GC-2026-8812), or Mobile..."
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/70 transition"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right Controls: Calendar Date Picker & Show Entries */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Calendar Date Picker */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus-within:bg-white focus-within:border-blue-600 transition">
            <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
              title="Filter by Registration Date"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => {
                  setFilterDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition"
                title="Clear date filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Show Entries Dropdown */}
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:border-blue-600 outline-none transition cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
              <option value={40}>40</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="font-medium text-slate-500 whitespace-nowrap">entries</span>
          </div>
        </div>
      </div>

      {/* Patients Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Patient Ref / ID</th>
                <th className="py-3 px-4">APT Number</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Age / Gender</th>
                <th className="py-3 px-4">Mobile & City</th>
                <th className="py-3 px-4">Referring Doctor</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4 text-right">Due Balance</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedPatients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No registered patients found matching your search or date criteria.
                  </td>
                </tr>
              ) : (
                paginatedPatients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/80 transition">
                    {/* 1. Patient Ref / ID with Copy */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-blue-700">
                            {patient.refNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(patient.refNumber, 'Patient Ref', `ref-${patient.id}`)}
                            className={`p-1 rounded-md transition cursor-pointer flex items-center gap-0.5 text-[10px] font-semibold ${
                              copiedKey === `ref-${patient.id}`
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                            }`}
                            title={`Copy Patient Ref (${patient.refNumber})`}
                          >
                            {copiedKey === `ref-${patient.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-[9px]">Copied</span>
                              </>
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-mono">
                            {patient.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(patient.id, 'Patient ID', `id-${patient.id}`)}
                            className={`px-1 py-0.5 rounded text-[9px] font-mono transition cursor-pointer flex items-center gap-0.5 ${
                              copiedKey === `id-${patient.id}`
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                            }`}
                            title={`Copy Patient ID (${patient.id})`}
                          >
                            {copiedKey === `id-${patient.id}` ? (
                              <>
                                <Check className="w-2.5 h-2.5 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-2.5 h-2.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* 2. APT Number with Copy */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {(() => {
                        const aptNo = getAptNumberForPatient(patient);
                        return aptNo ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 text-xs inline-block shadow-2xs">
                              {aptNo}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(aptNo, 'Appointment No', `apt-${patient.id}`)}
                              className={`p-1 rounded-md transition cursor-pointer flex items-center gap-0.5 text-[10px] font-semibold ${
                                copiedKey === `apt-${patient.id}`
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
                              }`}
                              title={`Copy Appointment Number (${aptNo})`}
                            >
                              {copiedKey === `apt-${patient.id}` ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-[9px]">Copied</span>
                                </>
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono text-xs">—</span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{patient.name}</span>
                      {patient.parentOrSpouseName && (
                        <span className="text-[11px] text-blue-700 block font-medium">
                          Parents/Spouse: {patient.parentOrSpouseName}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Blood: {patient.bloodGroup || 'Not specified'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {patient.age} Yrs / {patient.gender}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-800 font-medium block">
                        +91 {patient.mobile}
                      </span>
                      <span className="text-[10px] text-slate-500">{patient.city}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {patient.referringDoctorName || 'Self / General OPD'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 block">
                        {patient.registrationDate ? new Date(patient.registrationDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        }) : 'N/A'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {patient.registrationDate ? new Date(patient.registrationDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {(() => {
                        const status = getPatientPaymentStatus(patient);
                        if (status === 'DUE') {
                          return (
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="font-mono font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs">
                                ₹{patient.outstandingBalance}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenDuePaymentModal(patient)}
                                className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-[10px] shadow-xs transition cursor-pointer flex items-center gap-0.5"
                                title="Pay Due Balance"
                              >
                                <IndianRupee className="w-3 h-3" />
                                Pay
                              </button>
                            </div>
                          );
                        }
                        if (status === 'PAID') {
                          return (
                            <span className="text-emerald-700 font-semibold text-[11px] bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 inline-block">
                              Paid
                            </span>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => handleOpenPosPaymentModal(patient)}
                            className="text-amber-700 hover:text-amber-800 font-semibold text-[11px] bg-amber-50 hover:bg-amber-100 px-2.5 py-0.5 rounded border border-amber-300 transition cursor-pointer shadow-2xs inline-flex items-center gap-1"
                            title="Unpaid - Click to process payment in Point-of-Sale (POS) Billing & Payment Desk"
                          >
                            Unpaid
                          </button>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setProfileModalPatient(patient)}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition"
                          title="View Complete Clinical Profile"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(patient)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition"
                          title="Edit Patient Details"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => printIsolatedContent(generatePatientA4Html(patient, settings, bookings, tests, packages), { title: `${patient.name} - Patient Record` })}
                          className="p-1.5 hover:bg-purple-50 text-purple-600 rounded-lg transition"
                          title="Print A4 Patient Card (Only this area)"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPosPaymentModal(patient)}
                          className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition border border-emerald-200/70 bg-emerald-50/50 cursor-pointer"
                          title="Point-of-Sale (POS) Billing & Payment Desk"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPatient({ patient, permanent: false })}
                          className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition border border-red-200/70 bg-red-50/50 cursor-pointer"
                          title="Delete Patient Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          {totalEntries > 0 ? (
            <span>
              Showing <strong className="font-semibold text-slate-900">{startIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{endIndex}</strong> of <strong className="font-semibold text-slate-900">{totalEntries}</strong> entries
              {totalEntries < patients.length && (
                <span className="text-slate-400 ml-1">(filtered from {patients.length} total entries)</span>
              )}
            </span>
          ) : (
            <span>Showing 0 entries</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          {/* Page numbers */}
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((page, idx, arr) => {
                const prev = arr[idx - 1];
                return (
                  <React.Fragment key={page}>
                    {prev && page - prev > 1 && (
                      <span className="px-1 text-slate-400">...</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition ${
                        currentPage === page
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                );
              })}
          </div>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* Archive Patient Registration Section (Red Mark Box Section)  */}
      {/* ============================================================ */}
      <div id="archive-patient-registration-section" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mt-8">
        
        {/* Archive Header */}
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-200">
                <Archive className="w-4 h-4" />
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Archive Patient Registration
              </h3>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold border border-blue-200">
                {allArchivedPatients.length} Archived
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold flex-wrap">
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('ALL');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Archived ({allArchivedPatients.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('FORWARDED');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'FORWARDED'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              ✓ Sample Forwarded ({forwardedArchivedCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('ARCHIVED');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'ARCHIVED'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Archived Records ({manualArchivedCount})
            </button>
          </div>
        </div>

        {/* Archive Search & Entries Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={archiveSearchQuery}
              onChange={(e) => {
                setArchiveSearchQuery(e.target.value);
                setArchiveCurrentPage(1);
              }}
              placeholder="Search archive by Name, Ref (e.g. GC-2026-8809), Mobile, or APT..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none transition"
            />
            {archiveSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setArchiveSearchQuery('');
                  setArchiveCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="text-slate-500 font-medium">Show</label>
            <select
              value={archivePageSize}
              onChange={(e) => {
                setArchivePageSize(Number(e.target.value));
                setArchiveCurrentPage(1);
              }}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-blue-600 cursor-pointer"
            >
              {[10, 20, 30, 40, 50, 100].map(sz => (
                <option key={sz} value={sz}>{sz} entries</option>
              ))}
            </select>
          </div>
        </div>

        {/* Archive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Patient Ref / ID</th>
                <th className="py-3 px-4">APT Number</th>
                <th className="py-3 px-4">Patient Name & Demographics</th>
                <th className="py-3 px-4">Age / Gender</th>
                <th className="py-3 px-4">Mobile & City</th>
                <th className="py-3 px-4">Referring Doctor</th>
                <th className="py-3 px-4">Sample / Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Registration Date</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedArchivedPatients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Archive className="w-8 h-8 text-slate-300 mx-auto stroke-[1.5]" />
                      <p className="font-semibold text-slate-500">No archived patient registrations found</p>
                      <p className="text-[11px] text-slate-400">
                        {allArchivedPatients.length === 0
                          ? 'When patient records are archived, they will appear here in the archive.'
                          : 'No archived records matched your search filter.'}
                      </p>
                      {archiveSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setArchiveSearchQuery('');
                            setArchiveCurrentPage(1);
                          }}
                          className="text-[11px] text-blue-600 hover:underline font-medium inline-block mt-1"
                        >
                          Clear search filter
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedArchivedPatients.map((patient) => {
                  const sampleInfo = getPatientSampleStatus(patient);
                  const aptNo = getAptNumberForPatient(patient);

                  return (
                    <tr key={patient.id} className="hover:bg-slate-50/80 transition bg-slate-50/20">
                      {/* 1. Patient Ref / ID with Copy */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-700">
                              {patient.refNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(patient.refNumber, 'Patient Ref', `arch-ref-${patient.id}`)}
                              className={`p-1 rounded-md transition cursor-pointer flex items-center gap-0.5 text-[10px] font-semibold ${
                                copiedKey === `arch-ref-${patient.id}`
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                              }`}
                              title={`Copy Patient Ref (${patient.refNumber})`}
                            >
                              {copiedKey === `arch-ref-${patient.id}` ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-[9px]">Copied</span>
                                </>
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-mono">
                              {patient.id}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(patient.id, 'Patient ID', `arch-id-${patient.id}`)}
                              className={`px-1 py-0.5 rounded text-[9px] font-mono transition cursor-pointer flex items-center gap-0.5 ${
                                copiedKey === `arch-id-${patient.id}`
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                              }`}
                              title={`Copy Patient ID (${patient.id})`}
                            >
                              {copiedKey === `arch-id-${patient.id}` ? (
                                <>
                                  <Check className="w-2.5 h-2.5 text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-2.5 h-2.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* 2. APT Number with Copy */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {aptNo ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 text-xs inline-block shadow-2xs">
                              {aptNo}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(aptNo, 'Appointment No', `arch-apt-${patient.id}`)}
                              className={`p-1 rounded-md transition cursor-pointer flex items-center gap-0.5 text-[10px] font-semibold ${
                                copiedKey === `arch-apt-${patient.id}`
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
                              }`}
                              title={`Copy Appointment Number (${aptNo})`}
                            >
                              {copiedKey === `arch-apt-${patient.id}` ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-[9px]">Copied</span>
                                </>
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono text-xs">—</span>
                        )}
                      </td>

                      {/* 3. Patient Name & Demographics */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{patient.name}</span>
                        {patient.parentOrSpouseName && (
                          <span className="text-[11px] text-blue-700 block font-medium">
                            Parents/Spouse: {patient.parentOrSpouseName}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          Blood: {patient.bloodGroup || 'Not specified'}
                        </span>
                      </td>

                      {/* 4. Age / Gender */}
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {patient.age} Yrs / {patient.gender}
                      </td>

                      {/* 5. Mobile & City */}
                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-800 font-medium block">
                          +91 {patient.mobile}
                        </span>
                        <span className="text-[10px] text-slate-500">{patient.city}</span>
                      </td>

                      {/* 6. Referring Doctor */}
                      <td className="py-3 px-4 text-slate-700">
                        {patient.referringDoctorName || 'Self / General OPD'}
                      </td>

                      {/* 7. Sample / Status */}
                      <td className="py-3 px-4">
                        {sampleInfo.hasSample ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 font-mono font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded text-[10px]">
                              <TestTube className="w-3 h-3 text-teal-600" />
                              {sampleInfo.activeSample?.barcode || 'Sample Logged'}
                            </span>
                            <span className="block text-[9px] text-slate-400 font-mono">
                              Status: {sampleInfo.statusText || 'Archived'}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Archived Registration
                          </span>
                        )}
                      </td>

                      {/* 8. Registration Date */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 block">
                          {patient.registrationDate ? new Date(patient.registrationDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          }) : 'N/A'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {patient.archivedAt ? `Archived: ${new Date(patient.archivedAt).toLocaleDateString('en-IN')}` : ''}
                        </span>
                      </td>

                      {/* 9. Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileModalPatient(patient)}
                            className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition cursor-pointer"
                            title="View Complete Clinical Profile"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => printIsolatedContent(generatePatientA4Html(patient, settings, bookings, tests, packages), { title: `${patient.name} - Patient Record` })}
                            className="p-1.5 hover:bg-purple-50 text-purple-600 rounded-lg transition cursor-pointer"
                            title="Print A4 Patient Card"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestorePatient(patient)}
                            className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition border border-emerald-200 bg-emerald-50/50 cursor-pointer"
                            title="Restore Patient to Active Directory"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPatient({ patient, permanent: true })}
                            className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                            title="Permanently Delete Archived Patient"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Archive Pagination Footer */}
        <div className="bg-white px-4 py-3 rounded-b-2xl border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalArchiveEntries > 0 ? (
              <span>
                Showing <strong className="font-semibold text-slate-900">{archiveStartIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{archiveEndIndex}</strong> of <strong className="font-semibold text-slate-900">{totalArchiveEntries}</strong> entries
                {totalArchiveEntries < allArchivedPatients.length && (
                  <span className="text-slate-400 ml-1">(filtered from {allArchivedPatients.length} total archived registrations)</span>
                )}
              </span>
            ) : (
              <span>No archived records to display</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={archiveCurrentPage <= 1}
              onClick={() => setArchiveCurrentPage(prev => Math.max(1, prev - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalArchivePages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalArchivePages || Math.abs(p - archiveCurrentPage) <= 1)
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev && page - prev > 1;

                  return (
                    <React.Fragment key={page}>
                      {showEllipsis && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setArchiveCurrentPage(page)}
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
                          archiveCurrentPage === page
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <button
              type="button"
              disabled={archiveCurrentPage >= totalArchivePages}
              onClick={() => setArchiveCurrentPage(prev => Math.min(totalArchivePages, prev + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Add / Edit Patient Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 relative border border-slate-100 my-8 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {editingPatient ? 'Edit Patient Details' : 'Register New Patient'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter clinical demographics and referral details.
            </p>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="p-2.5 bg-purple-50/60 border border-purple-200 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <label className="block font-bold text-purple-900 text-xs">
                    APT Number (Appointment Reference)
                  </label>
                  <p className="text-[10px] text-slate-500">
                    Auto-generated on appointment booking or manual override. Distinct for every visit.
                  </p>
                </div>
                <input
                  type="text"
                  value={forwardedAptId}
                  onChange={(e) => setForwardedAptId(e.target.value.toUpperCase())}
                  placeholder="e.g. APT-1005"
                  className="w-36 px-2.5 py-1.5 bg-white border border-purple-300 rounded-lg text-xs font-mono font-bold text-purple-700 outline-none focus:border-purple-600 text-center"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter Patient Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parents / Spouse Name</label>
                  <input
                    type="text"
                    value={parentOrSpouseName}
                    onChange={(e) => setParentOrSpouseName(e.target.value)}
                    placeholder="e.g. Father's / Mother's / Spouse's Full Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => {
                      setDob(e.target.value);
                      if (e.target.value) {
                        const birthYear = new Date(e.target.value).getFullYear();
                        const curYear = new Date().getFullYear();
                        setAge(Math.max(0, curYear - birthYear));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Age (Years) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={125}
                      value={age}
                      onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Age"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">10-Digit Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="98200XXXXX"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter Email ID (Optional)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="">Not Known / Blank</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">Referring Doctor</label>
                    <span className="text-[10px] text-blue-600 font-semibold">Editable Name / Direct Type</span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      list="referring-doctors-datalist"
                      value={referringDoctorName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setReferringDoctorName(val);
                        const matched = doctors.find(d => 
                          d.name.toLowerCase() === val.toLowerCase() ||
                          `${d.name} (${d.specialization})`.toLowerCase() === val.toLowerCase()
                        );
                        setReferringDoctorId(matched ? matched.id : '');
                      }}
                      placeholder="Type doctor's name or choose below (e.g. Dr. Rajesh Sharma, MD)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none text-xs"
                    />
                    <datalist id="referring-doctors-datalist">
                      <option value="Self / Walk-in / OPD" />
                      {doctors.map(d => (
                        <option key={d.id} value={`${d.name} (${d.specialization})`} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Residential Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat No, Street, Landmark"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PIN Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="6-digit PIN"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Clinical / Medical History</label>
                  <textarea
                    rows={2}
                    value={medicalHistory}
                    onChange={(e) => setMedicalHistory(e.target.value)}
                    placeholder="e.g. Hypertension x 5 yrs, Diabetic, Stent placed, Drug allergies"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Specific Tests / Special Instructions */}
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Specific Tests / Special Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="e.g. 12-hour overnight fasting required, STAT urgent delivery, patient taking blood thinners, collect EDTA tube first"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Diagnostic Test Selector (Fetched from Master Catalog) */}
                <div className="sm:col-span-2 border-t border-slate-200 pt-3 mt-1">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                        Diagnostic Investigation Master Catalog
                      </span>
                      <label className="text-xs font-bold text-slate-800">
                        Diagnostic Test & Investigation Catalog
                      </label>
                    </div>
                    <span className="text-[11px] text-slate-600 font-medium">
                      {selectedTestIds.length} test{selectedTestIds.length !== 1 ? 's' : ''} selected
                      {selectedTestIds.length > 0 && (
                        <strong className="text-blue-700 ml-1.5 font-bold">
                          (Total: ₹{selectedTestsTotalAmount})
                        </strong>
                      )}
                    </span>
                  </div>

                  {/* Search and Quick Add Bar */}
                  <div className="flex flex-col sm:flex-row gap-2 mb-2.5">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={testSearchTerm}
                        onChange={(e) => setTestSearchTerm(e.target.value)}
                        placeholder="Search master tests by name, code (e.g. CBC, Lipid, Sugar, Thyroid)..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none text-xs"
                      />
                    </div>
                    <select
                      onChange={(e) => {
                        const testId = e.target.value;
                        if (testId && !selectedTestIds.includes(testId)) {
                          setSelectedTestIds(prev => [...prev, testId]);
                        }
                        e.target.value = '';
                      }}
                      defaultValue=""
                      className="px-3 py-2 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-semibold focus:outline-none hover:bg-blue-100 transition cursor-pointer"
                    >
                      <option value="" disabled>+ Quick Select Test</option>
                      {tests.map(t => (
                        <option key={t.id} value={t.id} disabled={selectedTestIds.includes(t.id)}>
                          [{t.code}] {t.name} (₹{t.price})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Live Search Results Dropdown when user types in test search */}
                  {testSearchTerm.trim().length > 0 && (
                    <div className="mb-2.5 bg-white border border-slate-200 rounded-xl shadow-md max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {searchedCatalogTests.length === 0 ? (
                        <div className="p-2.5 text-slate-400 text-center text-xs">
                          No diagnostic tests found in Master Catalog for "{testSearchTerm}"
                        </div>
                      ) : (
                        searchedCatalogTests.map(t => {
                          const isSelected = selectedTestIds.includes(t.id);
                          return (
                            <div
                              key={t.id}
                              onClick={() => {
                                if (!isSelected) {
                                  setSelectedTestIds(prev => [...prev, t.id]);
                                } else {
                                  setSelectedTestIds(prev => prev.filter(id => id !== t.id));
                                }
                              }}
                              className={`p-2.5 flex items-center justify-between cursor-pointer transition ${
                                isSelected ? 'bg-blue-50/80 text-blue-900 font-medium' : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-xs text-blue-700">[{t.code}]</span>
                                <span className="text-xs">{t.name}</span>
                                <span className="text-[10px] text-slate-400">({t.category})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-slate-900 text-xs">₹{t.price}</span>
                                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                                  isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-blue-100 hover:text-blue-800'
                                }`}>
                                  {isSelected ? 'Added ✓' : '+ Add'}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Selected Tests Pills */}
                  {selectedTestIds.length > 0 ? (
                    <div className="flex flex-wrap gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl mb-2.5">
                      {selectedTestIds.map(id => {
                        const t = resolveDiagnosticTestItem(id, tests);
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-blue-200 rounded-lg text-xs font-medium text-slate-800 shadow-2xs"
                          >
                            <span className="font-mono font-bold text-blue-700 text-[11px]">[{t.code}]</span>
                            <span>{t.name}</span>
                            <span className="text-slate-500 font-mono text-[11px]">₹{t.price}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedTestIds(prev => prev.filter(item => item !== id))}
                              className="p-0.5 hover:bg-slate-100 text-slate-400 hover:text-red-600 rounded-full transition ml-1"
                              title="Remove Test"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 italic bg-slate-50 p-2.5 rounded-xl text-center border border-dashed border-slate-200 mb-2.5">
                      No diagnostic tests selected yet. Search above, pick from dropdown, or add manually below.
                    </div>
                  )}

                  {/* Manual Custom Test Adder */}
                  <ManualTestAdder
                    accentColor="blue"
                    onAddCustomTest={(customId) => setSelectedTestIds(prev => [...prev, customId])}
                    placeholder="Manual Test Name (admin custom add)..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  {editingPatient ? 'Save Changes' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Profile & Visit History Modal */}
      {liveProfilePatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-slate-100 my-8">
            <button
              onClick={() => setProfileModalPatient(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-4">
              <div>
                <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  Patient Profile & EHR
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {liveProfilePatient.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Ref: <strong className="text-blue-700">{liveProfilePatient.refNumber}</strong> • Registered on {new Date(liveProfilePatient.registrationDate).toLocaleDateString()}
                </p>
              </div>
              <BarcodeGenerator value={liveProfilePatient.refNumber} width={130} height={32} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 text-[10px] block">Age / Gender</span>
                <strong className="text-slate-800">{liveProfilePatient.age} Yrs / {liveProfilePatient.gender}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Parents / Spouse</span>
                <strong className="text-slate-800">{liveProfilePatient.parentOrSpouseName || 'N/A'}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Mobile</span>
                <strong className="text-slate-800 font-mono">+91 {liveProfilePatient.mobile}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Blood Group</span>
                <strong className="text-slate-800">{liveProfilePatient.bloodGroup || 'N/A'}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">City / Pincode</span>
                <span className="text-slate-700">{liveProfilePatient.city || 'N/A'} - {liveProfilePatient.pincode || ''}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 text-[10px] block">Referring Doctor</span>
                <span className="text-slate-700 font-medium">{liveProfilePatient.referringDoctorName || 'Self / General OPD'}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Outstanding Balance</span>
                <span className={`font-bold font-mono ${liveProfilePatient.outstandingBalance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  ₹{liveProfilePatient.outstandingBalance}
                </span>
              </div>
            </div>

            {liveProfilePatient.specialInstructions && (
              <div className="mb-4 p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs">
                <span className="font-semibold text-teal-900 block mb-0.5">Specific Tests & Special Instructions</span>
                <p className="text-teal-800">{liveProfilePatient.specialInstructions}</p>
              </div>
            )}

            {liveProfilePatient.medicalHistory && (
              <div className="mb-6 p-3 bg-blue-50/60 border border-blue-200 rounded-xl text-xs">
                <span className="font-semibold text-blue-900 block mb-0.5">Medical History & Chronic Conditions</span>
                <p className="text-slate-700">{liveProfilePatient.medicalHistory}</p>
              </div>
            )}

            {/* Previous Test & Reports History */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <History className="w-4 h-4 text-blue-600" />
                Previous Test Encounters & Reports
              </h4>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {bookings
                  .filter(b => (b.patientId === liveProfilePatient.id || b.patientRef === liveProfilePatient.refNumber) && !['INV-2026-09046', 'INV-2026-09059', 'INV-2026-09058', 'INV-2026-09060'].includes(b.invoiceNumber))
                  .map((b) => (
                    <div key={b.id} className="p-3 flex items-center justify-between hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-bold text-slate-800 block">{b.invoiceNumber}</span>
                        <span className="text-[11px] text-slate-500 block">
                          Date: {new Date(b.bookingDate).toLocaleDateString()} • Billed: ₹{b.netPayable} (Paid: ₹{b.paidAmount})
                        </span>
                        {b.testIds && b.testIds.length > 0 && (
                          <span className="text-[10px] text-blue-700 block mt-0.5">
                            Tests: {b.testIds.map(tid => resolveDiagnosticTestItem(tid, tests).name).join(', ')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {b.status.replace('_', ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Remove test encounter & invoice ${b.invoiceNumber}?`)) {
                              deleteBooking(b.id);
                              setForwardSampleToast(`Removed encounter ${b.invoiceNumber}.`);
                              setTimeout(() => setForwardSampleToast(null), 3000);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                          title={`Remove ${b.invoiceNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                {bookings.filter(b => (b.patientId === liveProfilePatient.id || b.patientRef === liveProfilePatient.refNumber) && !['INV-2026-09046', 'INV-2026-09059', 'INV-2026-09058', 'INV-2026-09060'].includes(b.invoiceNumber)).length === 0 && (
                  <div className="p-3 text-center text-slate-400 text-xs">No active test encounters recorded.</div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedContent(generatePatientA4Html(liveProfilePatient, settings, bookings, tests, packages), { title: `${liveProfilePatient.name} - Patient Registration Card` })}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition"
                  title="Print Standard A4 Patient Registration Slip & Clinical EHR (Only this area)"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Patient Card (A4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => printIsolatedContent(generatePatientThermal88mmHtml(liveProfilePatient, settings, bookings, tests, packages), { isThermal: true, title: `${liveProfilePatient.refNumber} - Thermal Slip` })}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition font-mono border border-slate-700"
                  title="Print Compact 88mm Thermal POS Slip (Only this area)"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-400" />
                  <span>88mm Thermal Print</span>
                </button>
                {(() => {
                  const sampleInfo = getPatientSampleStatus(liveProfilePatient);
                  const isBlocked = sampleInfo?.hasSample && !sampleInfo?.isRejected;

                  if (isBlocked) {
                    return (
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          disabled
                          className="px-3.5 py-2 bg-slate-100 text-slate-400 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 border border-slate-200 cursor-not-allowed"
                          title={`Already Forwarded to Phlebotomy (${sampleInfo.activeSample?.barcode || 'Active'} - ${sampleInfo.statusText}). Forwarding is blocked until sample is rejected.`}
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Forwarded to Phlebotomy ({sampleInfo.activeSample?.barcode || 'Active'})</span>
                        </button>
                        <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg font-medium">
                          Sample {sampleInfo.statusText}. Duplicate forwarding blocked until sample is rejected.
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        handleForwardToSampleCollection(liveProfilePatient);
                        setProfileModalPatient(null);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition cursor-pointer ${
                        sampleInfo?.isRejected
                          ? 'bg-amber-600 hover:bg-amber-700 text-white animate-pulse'
                          : 'bg-teal-600 hover:bg-teal-700 text-white'
                      }`}
                      title={sampleInfo?.isRejected ? `Previous sample rejected (${sampleInfo.rejectionReason}). Click to re-forward sample.` : "Forward patient data to Sample Tested & Send For Report Entry"}
                    >
                      <TestTube className="w-3.5 h-3.5" />
                      <span>
                        {sampleInfo?.isRejected
                          ? 'Re-Forward to Sample Tested (Previous Sample Rejected)'
                          : 'Forward to Sample Tested & Send For Report Entry'}
                      </span>
                    </button>
                  );
                })()}
              </div>

              <button
                type="button"
                onClick={() => setProfileModalPatient(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-semibold transition"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POS Billing & Payment Desk Modal (Triggered by red box button in Patient table) */}
      {livePosPatient && (() => {
        const bookingsForPrint =
          posSuccessBooking && !bookings.some(b => b.id === posSuccessBooking.id)
            ? [posSuccessBooking, ...bookings]
            : bookings;

        return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-7 relative border border-slate-100 my-8 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setPosModalPatient(null);
                setPosSuccessBooking(null);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="mb-4 border-b border-slate-200 pb-3">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                Point-of-Sale (POS) & Invoice Generation
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                Point-of-Sale (POS) Billing & Payment Desk
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Process immediate payment, discount calculation, barcode accessioning, and invoice generation.
              </p>
            </div>

            {/* Success screen after payment */}
            {posSuccessBooking ? (
              <div className="space-y-4 py-2">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-950">
                  <CheckCircle className="w-7 h-7 text-emerald-600 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-base block text-emerald-950">
                      Payment Received & Invoice Generated: {posSuccessBooking.invoiceNumber}
                    </span>
                    <span className="text-xs text-emerald-800">
                      Patient: <strong>{posSuccessBooking.patientName}</strong> • Paid: <strong>₹{posSuccessBooking.paidAmount}</strong> via {posSuccessBooking.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateInvoiceA4Html(posSuccessBooking, livePosPatient, settings, tests), { title: `${posSuccessBooking.invoiceNumber} - Tax Invoice` })}
                    className="p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print A4 Invoice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateInvoiceThermal88mmHtml(posSuccessBooking, livePosPatient, settings, tests), { isThermal: true, title: `${posSuccessBooking.invoiceNumber} - Thermal Slip` })}
                    className="p-3 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl font-semibold text-xs shadow-xs flex items-center justify-center gap-1.5 transition font-mono border border-slate-700"
                  >
                    <Printer className="w-4 h-4 text-teal-400" />
                    <span>88mm Thermal POS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generatePatientA4Html(livePosPatient, settings, bookingsForPrint, tests, packages), { title: `${livePosPatient.name} - Patient Record` })}
                    className="p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold text-xs shadow-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Patient Card</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setPosModalPatient(null);
                      setPosSuccessBooking(null);
                    }}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Close Billing Desk
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleProcessPosPayment} className="space-y-4 text-xs">
                {/* Patient Summary Card */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                    <strong className="text-slate-900 text-sm block">{livePosPatient.name}</strong>
                    {livePosPatient.parentOrSpouseName && (
                      <span className="text-[10px] text-blue-700 block font-medium">Rel: {livePosPatient.parentOrSpouseName}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Ref / UHID</span>
                    <span className="font-mono font-bold text-blue-700 block">{livePosPatient.refNumber}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{livePosPatient.id}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Mobile & Age/Sex</span>
                    <span className="font-mono font-semibold text-slate-800 block">+91 {livePosPatient.mobile}</span>
                    <span className="text-[10px] text-slate-600">{livePosPatient.age} Yrs / {livePosPatient.gender}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Referring Doctor</span>
                    <strong className="text-blue-900 block font-semibold">{livePosPatient.referringDoctorName || 'Self / General OPD'}</strong>
                    {livePosPatient.outstandingBalance > 0 ? (
                      <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded">Due: ₹{livePosPatient.outstandingBalance}</span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-semibold">Balance: Clear</span>
                    )}
                  </div>
                </div>

                {/* Error message */}
                {posError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{posError}</span>
                  </div>
                )}

                {/* Prescribed Diagnostic Tests (Fetched from Registration + Search + Manual Admin Add) */}
                <div className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Prescribed Diagnostic Investigations (Master Catalog)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Fetched from patient registration form — search catalog or add tests manually below
                      </span>
                    </div>

                    <select
                      onChange={(e) => {
                        const id = e.target.value;
                        if (id && !posSelectedTestIds.includes(id)) {
                          setPosSelectedTestIds(prev => [...prev, id]);
                        }
                        e.target.value = '';
                      }}
                      defaultValue=""
                      className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 rounded-lg text-xs font-semibold outline-none transition cursor-pointer"
                    >
                      <option value="" disabled>+ Add Catalog Test</option>
                      {tests.map(t => (
                        <option key={t.id} value={t.id} disabled={posSelectedTestIds.includes(t.id)}>
                          [{t.code}] {t.name} (₹{t.price})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Search Catalog Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={posCatalogSearchTerm}
                      onChange={(e) => setPosCatalogSearchTerm(e.target.value)}
                      placeholder="Search Master Catalog tests to add (by name, code, or category)..."
                      className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-blue-600 outline-none"
                    />
                    {posCatalogSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setPosCatalogSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded transition cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {posCatalogSearchTerm.trim().length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-lg shadow-md max-h-40 overflow-y-auto divide-y divide-slate-100">
                      {searchedPosCatalogTests.length === 0 ? (
                        <div className="p-2.5 text-center text-slate-400 text-[11px]">
                          No catalog tests matching &quot;{posCatalogSearchTerm}&quot;. Add manually below.
                        </div>
                      ) : (
                        searchedPosCatalogTests.map(t => {
                          const isAdded = posSelectedTestIds.includes(t.id);
                          return (
                            <div
                              key={t.id}
                              onClick={() => {
                                if (!isAdded) {
                                  setPosSelectedTestIds(prev => [...prev, t.id]);
                                }
                              }}
                              className={`p-2 flex items-center justify-between cursor-pointer transition text-xs ${
                                isAdded ? 'bg-emerald-50 text-emerald-900' : 'hover:bg-blue-50/70'
                              }`}
                            >
                              <div>
                                <span className="font-mono font-bold text-blue-700 mr-1.5">[{t.code}]</span>
                                <span className="font-medium">{t.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold">₹{t.price}</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isAdded ? 'bg-emerald-600 text-white' : 'bg-blue-100 text-blue-800'}`}>
                                  {isAdded ? 'Added ✓' : '+ Add'}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {posSelectedTestIds.length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-center text-slate-500 text-xs">
                      No tests selected. Pick from catalog above or add manually below.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-44 overflow-y-auto">
                      {posSelectedTestIds.map(tId => {
                        const t = resolveDiagnosticTestItem(tId, tests);
                        return (
                          <div key={t.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50/70">
                            <div>
                              <span className="font-bold text-slate-900 block">{t.name}</span>
                              <span className="text-[10px] text-slate-500 font-mono">[{t.code}] • {t.category}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-mono font-bold text-slate-900">₹{t.price}</span>
                              <button
                                type="button"
                                onClick={() => setPosSelectedTestIds(prev => prev.filter(x => x !== t.id))}
                                className="p-1 text-slate-400 hover:text-red-600 rounded transition"
                                title="Remove test"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Admin Manual Test Adder inside POS */}
                  <ManualTestAdder
                    accentColor="emerald"
                    onAddCustomTest={(customId) => setPosSelectedTestIds(prev => [...prev, customId])}
                    placeholder="Manual Test Name (admin custom add)..."
                  />
                </div>

                {/* Billing & Payment Calculations */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Gross Catalog Subtotal:</span>
                    <strong className="font-mono text-slate-900">₹{posGrossTotal.toFixed(2)}</strong>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Discount (%):</span>
                    <div className="flex items-center gap-1 w-28">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={posDiscountPercent}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setPosDiscountPercent(val);
                          const newNet = posGrossTotal - (posGrossTotal * val) / 100;
                          setPosPaidAmount(newNet);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-right font-mono outline-none"
                      />
                      <span className="text-slate-400">%</span>
                    </div>
                  </div>

                  {posDiscountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount Savings:</span>
                      <strong className="font-mono">-₹{posDiscountAmount.toFixed(2)}</strong>
                    </div>
                  )}

                  <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
                    <span>Net Payable Amount:</span>
                    <strong className="font-mono text-blue-700 text-base">₹{posNetPayable.toFixed(2)}</strong>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Amount Collecting (₹) *</label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={posNetPayable}
                          value={posPaidAmount}
                          onChange={(e) => setPosPaidAmount(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 outline-none text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setPosPaidAmount(posNetPayable)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 font-bold hover:underline"
                        >
                          Full Pay
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Payment Method</label>
                      <select
                        value={posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl outline-none font-medium text-xs"
                      >
                        <option value="UPI">UPI / QR Code Scan</option>
                        <option value="Cash">Cash Currency</option>
                        <option value="Debit Card">Debit Card</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Bank Transfer">NEFT / Bank Transfer</option>
                      </select>
                    </div>
                  </div>

                  {posDueAmount > 0 && (
                    <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs flex justify-between font-bold text-red-700">
                      <span>Remaining Balance Due:</span>
                      <span className="font-mono">₹{posDueAmount.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Modal Footer Buttons */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2">
                  {onNavigate ? (
                    <button
                      type="button"
                      onClick={() => {
                        sessionStorage.setItem('ldms_pos_selected_patient_id', livePosPatient.id);
                        setPosModalPatient(null);
                        onNavigate('booking');
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold hover:underline"
                    >
                      → Open in Full POS Billing Desk
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setPosModalPatient(null)}
                      className="flex-1 sm:flex-none px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={posSelectedTestIds.length === 0}
                      className="flex-1 sm:flex-none px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Complete Payment & Generate Invoice</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

          </div>
        </div>
        );
      })()}

      {/* Due Balance Payment & Settlement Modal */}
      {liveDuePatient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-red-600 to-rose-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Pay Outstanding Due Balance</h3>
                  <p className="text-[11px] text-red-100">
                    Settle pending payment for {liveDuePatient.name} ({liveDuePatient.refNumber})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDueModalPatient(null)}
                className="w-7 h-7 rounded-lg hover:bg-white/20 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Success View */}
            {dueSuccessData ? (
              <div className="p-6 space-y-4 text-center">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Due Payment Settled Successfully</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Receipt #{dueSuccessData.receiptNumber} recorded and ledger updated.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Patient:</span>
                    <span className="font-bold text-slate-800">{liveDuePatient.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receipt Number:</span>
                    <span className="font-mono font-bold text-blue-700">{dueSuccessData.receiptNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Amount Paid Now:</span>
                    <span className="font-mono font-bold text-emerald-700">₹{dueSuccessData.amountPaid.toFixed(2)} ({dueSuccessData.paymentMethod})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Previous Due:</span>
                    <span className="font-mono text-slate-600">₹{dueSuccessData.previousBalance.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
                    <span className="text-slate-700">Remaining Due Balance:</span>
                    <span className={`font-mono ${dueSuccessData.newBalance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      ₹{dueSuccessData.newBalance.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateDuePaymentReceiptA4Html({
                      patient: liveDuePatient,
                      receiptNumber: dueSuccessData.receiptNumber,
                      amountPaid: dueSuccessData.amountPaid,
                      paymentMethod: dueSuccessData.paymentMethod,
                      previousBalance: dueSuccessData.previousBalance,
                      newBalance: dueSuccessData.newBalance,
                      notes: dueNotes
                    }, settings), { title: `Receipt-${dueSuccessData.receiptNumber}` })}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print A4 Due Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateDuePaymentReceiptThermal88mmHtml({
                      patient: liveDuePatient,
                      receiptNumber: dueSuccessData.receiptNumber,
                      amountPaid: dueSuccessData.amountPaid,
                      paymentMethod: dueSuccessData.paymentMethod,
                      previousBalance: dueSuccessData.previousBalance,
                      newBalance: dueSuccessData.newBalance
                    }, settings), { isThermal: true, title: `Thermal-${dueSuccessData.receiptNumber}` })}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>88mm Thermal Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueModalPatient(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* Payment Form */
              <form onSubmit={handleConfirmDuePayment} className="p-5 space-y-4 text-xs">
                {/* Patient Summary Card */}
                <div className="p-3 bg-red-50/70 border border-red-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-red-600 font-bold uppercase tracking-wider block">Patient</span>
                    <strong className="text-slate-900 text-sm block">{liveDuePatient.name}</strong>
                    <span className="text-[11px] text-slate-500">{liveDuePatient.refNumber} • +91 {liveDuePatient.mobile}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Current Due</span>
                    <span className="font-mono font-bold text-red-600 text-base">₹{liveDuePatient.outstandingBalance.toFixed(2)}</span>
                  </div>
                </div>

                {dueError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{dueError}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Payment Amount (₹) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={liveDuePatient.outstandingBalance}
                        value={dueAmountToPay}
                        onChange={(e) => setDueAmountToPay(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:border-red-600 outline-none text-sm"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setDueAmountToPay(liveDuePatient.outstandingBalance)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-red-600 font-bold hover:underline"
                      >
                        Full Due (₹{liveDuePatient.outstandingBalance})
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Payment Method *
                    </label>
                    <select
                      value={duePaymentMethod}
                      onChange={(e) => setDuePaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-red-600 outline-none font-medium"
                    >
                      <option value="UPI">UPI / QR Code Scan</option>
                      <option value="Cash">Cash Currency</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Bank Transfer">NEFT / Bank Transfer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Remarks / Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={dueNotes}
                      onChange={(e) => setDueNotes(e.target.value)}
                      placeholder="e.g. Settle remaining balance for past encounters"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-red-600 outline-none"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between font-mono">
                    <span className="text-slate-600">Remaining Due After Payment:</span>
                    <strong className="text-slate-900 text-sm">
                      ₹{Math.max(0, liveDuePatient.outstandingBalance - dueAmountToPay).toFixed(2)}
                    </strong>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDueModalPatient(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Confirm & Pay Due Balance</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">
              {deletingPatient.permanent ? 'Permanently Delete Archived Patient?' : 'Delete Patient Record?'}
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to permanently remove <strong className="text-slate-800">{deletingPatient.patient.name}</strong> (<span className="font-mono">{deletingPatient.patient.refNumber}</span>)?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingPatient(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = deletingPatient.patient;
                  deletePatient(target.id);
                  setForwardSampleToast(
                    deletingPatient.permanent
                      ? `Patient ${target.name} (${target.refNumber}) permanently deleted from archives.`
                      : `Patient ${target.name} (${target.refNumber}) was deleted successfully.`
                  );
                  setTimeout(() => setForwardSampleToast(null), 4000);
                  setDeletingPatient(null);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
