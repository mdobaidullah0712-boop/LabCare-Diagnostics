import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLab } from '../../context/LabContext';
import { DiagnosticSample, SampleStatus, Patient } from '../../types';
import { copyToClipboard } from '../../utils/clipboardUtils';
import { 
  TestTube2, 
  Search, 
  Barcode, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  AlertCircle,
  Clock, 
  MapPin, 
  Printer, 
  Filter,
  Check,
  RotateCw,
  X,
  Edit2,
  Trash2,
  Calendar,
  FileText,
  User,
  ArrowLeftRight,
  CreditCard,
  Copy,
  ChevronLeft,
  ChevronRight,
  Archive,
  ArrowRight,
  FlaskConical
} from 'lucide-react';
import { BarcodeGenerator } from '../common/BarcodeGenerator';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateSampleAccessionCardOnlyHtml } from '../../utils/printTemplates';
import { resolveDiagnosticTestItem } from '../../utils/testUtils';

interface SampleCollectionTrackingProps {
  onNavigate?: (tab: string) => void;
}

export const SampleCollectionTracking: React.FC<SampleCollectionTrackingProps> = ({ onNavigate }) => {
  const { 
    samples, 
    updateSampleStatus, 
    updateSample, 
    deleteSample, 
    settings, 
    patients, 
    tests, 
    bookings, 
    reports,
    createBooking, 
    payDueBalance,
    updatePatient 
  } = useLab();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // ============================================================
  // Archive Tested Samples State & Computed Data (User's Red Box Table)
  // ============================================================
  const [archiveSearchQuery, setArchiveSearchQuery] = useState('');
  const [archiveFromDate, setArchiveFromDate] = useState('');
  const [archiveToDate, setArchiveToDate] = useState('');
  const [archiveFilterStatus, setArchiveFilterStatus] = useState<string>('ALL');
  const [archivePageSize, setArchivePageSize] = useState<number>(10);
  const [archiveCurrentPage, setArchiveCurrentPage] = useState<number>(1);

  // Copied item tracking for clipboard feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modals
  const [rejectModalSample, setRejectModalSample] = useState<DiagnosticSample | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Hemolyzed specimen (RBC lysis)');
  const [printModalSample, setPrintModalSample] = useState<DiagnosticSample | null>(null);
  const [editingSample, setEditingSample] = useState<DiagnosticSample | null>(null);
  const [deletingSample, setDeletingSample] = useState<DiagnosticSample | null>(null);
  const [sendBackModalSample, setSendBackModalSample] = useState<DiagnosticSample | null>(null);

  // Toast notification
  const [sampleToast, setSampleToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSampleToast = (msg: string, duration = 4000) => {
    setSampleToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setSampleToast(null), duration);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Show confirmation toast when patient specimen is forwarded from Patient Management
  useEffect(() => {
    try {
      const forwardedToast = sessionStorage.getItem('ldms_sample_forward_toast');
      if (forwardedToast) {
        sessionStorage.removeItem('ldms_sample_forward_toast');
        showSampleToast(forwardedToast, 6000);
        setFilterStatus('ALL');
        setSearchQuery('');
        setFromDate('');
        setToDate('');
        setCurrentPage(1);
      }
    } catch {}
  }, []);

  // Robust clipboard copy handler using shared LAN-safe utility
  const handleCopyText = async (text: string, label: string, key: string) => {
    await copyToClipboard(text);

    setCopiedKey(key);
    showSampleToast(`Copied ${label}: ${text}`, 3500);
    setTimeout(() => {
      setCopiedKey(prev => (prev === key ? null : prev));
    }, 2000);
  };

  // Extract YYYY-MM-DD from sample collectionTime
  const getSampleDateStr = (timeStr?: string): string => {
    if (!timeStr) return '';
    try {
      const d = new Date(timeStr);
      if (isNaN(d.getTime())) return timeStr.split('T')[0] || '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return timeStr.split('T')[0] || '';
    }
  };

  // Edit sample form fields
  const [editSampleType, setEditSampleType] = useState('');
  const [editContainerType, setEditContainerType] = useState('');
  const [editLocation, setEditLocation] = useState<'In-Lab' | 'Home Collection'>('In-Lab');
  const [editCollectedBy, setEditCollectedBy] = useState('');
  const [editCollectionDate, setEditCollectionDate] = useState('');
  const [editCollectionTime, setEditCollectionTime] = useState('');
  const [editStatus, setEditStatus] = useState<SampleStatus>('COLLECTED');
  const [editTestsText, setEditTestsText] = useState('');

  // O(1) indexed lookups for table rows
  const { patientsById, patientsByRef } = useMemo(() => {
    const byId = new Map<string, Patient>();
    const byRef = new Map<string, Patient>();
    patients.forEach(p => {
      byId.set(p.id, p);
      if (p.refNumber) byRef.set(p.refNumber.toUpperCase(), p);
    });
    return { patientsById: byId, patientsByRef: byRef };
  }, [patients]);

  const getLinkedPatient = (sample: DiagnosticSample): Patient | undefined => {
    return (
      patientsById.get(sample.patientId) ||
      (sample.patientRef ? patientsByRef.get(sample.patientRef.toUpperCase()) : undefined)
    );
  };

  // Helper to determine accurate payment status for a patient
  const getPatientPaymentStatus = (patient: Patient | undefined, sample: DiagnosticSample): 'PAID' | 'UNPAID' | 'DUE' => {
    if (!patient) return 'UNPAID';
    if ((patient.outstandingBalance || 0) > 0) return 'DUE';
    if (patient.paymentStatus === 'PAID') return 'PAID';
    if (patient.paymentStatus === 'UNPAID') return 'UNPAID';

    const patientBookings = bookings.filter(b => 
      b.patientId === patient.id || 
      (patient.refNumber && b.patientRef?.toUpperCase() === patient.refNumber.toUpperCase()) ||
      (sample.bookingId && b.id === sample.bookingId)
    );

    if (patientBookings.length > 0) {
      const totalPaid = patientBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
      const totalDue = patientBookings.reduce((sum, b) => sum + (b.dueAmount || 0), 0);
      if (totalPaid > 0 && totalDue === 0) return 'PAID';
      if (totalDue > 0) return 'DUE';
    }

    return 'UNPAID';
  };

  const filteredSamples = samples.filter(s => {
    // Exclude samples that have run test or are archived in "Archive Tested Sample"
    const isTested = s.isTestedArchived === true || s.status === 'PROCESSING' || Boolean(s.testedAt);
    if (isTested) {
      return false;
    }

    const linked = getLinkedPatient(s);
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      s.patientName.toLowerCase().includes(q) ||
      s.barcode.toLowerCase().includes(q) ||
      s.patientRef.toLowerCase().includes(q) ||
      (s.patientId && s.patientId.toLowerCase().includes(q)) ||
      s.sampleType.toLowerCase().includes(q) ||
      s.containerType.toLowerCase().includes(q) ||
      s.testNames.some(t => t.toLowerCase().includes(q)) ||
      Boolean(linked?.mobile && linked.mobile.includes(q))
    );

    const matchesStatus = filterStatus === 'ALL' || s.status === filterStatus;

    // Date range filter: fromDate to toDate
    const sampleDate = getSampleDateStr(s.collectionTime);
    let matchesDate = true;
    if (fromDate) {
      if (!sampleDate || sampleDate < fromDate) {
        matchesDate = false;
      }
    }
    if (toDate) {
      if (!sampleDate || sampleDate > toDate) {
        matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalEntries = filteredSamples.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedSamples = filteredSamples.slice(startIndex, endIndex);

  // ============================================================
  // Archive Tested Samples Filter & Pagination Logic
  // ============================================================
  const allArchivedTestedSamples = samples.filter(s => 
    s.isTestedArchived === true || Boolean(s.testedAt) || s.status === 'PROCESSING'
  );

  const processingTestedCount = allArchivedTestedSamples.filter(s => s.status === 'PROCESSING').length;
  const completedTestedCount = allArchivedTestedSamples.filter(s => s.status !== 'PROCESSING').length;

  const filteredArchivedTestedSamples = allArchivedTestedSamples.filter(s => {
    const linked = getLinkedPatient(s);
    const q = archiveSearchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      s.patientName.toLowerCase().includes(q) ||
      s.barcode.toLowerCase().includes(q) ||
      (s.patientRef && s.patientRef.toLowerCase().includes(q)) ||
      (s.patientId && s.patientId.toLowerCase().includes(q)) ||
      s.testNames.some(t => t.toLowerCase().includes(q)) ||
      s.sampleType.toLowerCase().includes(q) ||
      s.containerType.toLowerCase().includes(q) ||
      Boolean(linked?.mobile && linked.mobile.includes(q))
    );

    let matchesStatus = true;
    if (archiveFilterStatus === 'PROCESSING') {
      matchesStatus = s.status === 'PROCESSING';
    } else if (archiveFilterStatus === 'COMPLETED') {
      matchesStatus = s.status !== 'PROCESSING';
    }

    const sampleDate = getSampleDateStr(s.testedAt || s.collectionTime);
    let matchesDate = true;
    if (archiveFromDate && (!sampleDate || sampleDate < archiveFromDate)) {
      matchesDate = false;
    }
    if (archiveToDate && (!sampleDate || sampleDate > archiveToDate)) {
      matchesDate = false;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const archiveTotalEntries = filteredArchivedTestedSamples.length;
  const archiveTotalPages = Math.ceil(archiveTotalEntries / archivePageSize) || 1;
  const safeArchiveCurrentPage = Math.min(archiveCurrentPage, archiveTotalPages);
  const archiveStartIndex = (safeArchiveCurrentPage - 1) * archivePageSize;
  const archiveEndIndex = Math.min(archiveStartIndex + archivePageSize, archiveTotalEntries);
  const paginatedArchivedTestedSamples = filteredArchivedTestedSamples.slice(archiveStartIndex, archiveEndIndex);

  const getStatusBadge = (status: SampleStatus) => {
    switch (status) {
      case 'ACCEPTED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">Accepted</span>;
      case 'PROCESSING':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">In Analyzer</span>;
      case 'COLLECTED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">Collected</span>;
      case 'RECEIVED_IN_LAB':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">Received Lab</span>;
      case 'REJECTED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">Rejected</span>;
      case 'RECOLLECTION_REQUIRED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">Recollection</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">Pending</span>;
    }
  };

  const handleConfirmRejection = () => {
    if (rejectModalSample) {
      updateSampleStatus(rejectModalSample.id, 'REJECTED', rejectionReason);
      showSampleToast(`Sample ${rejectModalSample.barcode} rejected (${rejectionReason}).`, 4000);
      setRejectModalSample(null);
    }
  };

  const handleOpenEditModal = (sample: DiagnosticSample) => {
    setEditingSample(sample);
    setEditSampleType(sample.sampleType);
    setEditContainerType(sample.containerType);
    setEditLocation(sample.location);
    setEditCollectedBy(sample.collectedBy || '');
    const d = sample.collectionTime ? new Date(sample.collectionTime) : new Date();
    const validDate = isNaN(d.getTime()) ? new Date() : d;
    const localYear = validDate.getFullYear();
    const localMonth = String(validDate.getMonth() + 1).padStart(2, '0');
    const localDay = String(validDate.getDate()).padStart(2, '0');
    setEditCollectionDate(`${localYear}-${localMonth}-${localDay}`);
    setEditCollectionTime(validDate.toTimeString().slice(0, 5));
    setEditStatus(sample.status);
    setEditTestsText(sample.testNames.join(', '));
  };

  const handleSaveEditSample = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSample) return;

    const testNames = editTestsText
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const collectionIso = editCollectionDate
      ? new Date(`${editCollectionDate}T${editCollectionTime || '10:00'}:00`).toISOString()
      : editingSample.collectionTime;

    const movingToProcessing = editStatus === 'PROCESSING' && editingSample.status !== 'PROCESSING';
    const movingOutOfProcessing = editStatus !== 'PROCESSING' && (editingSample.status === 'PROCESSING' || editingSample.isTestedArchived);

    updateSample(editingSample.id, {
      sampleType: editSampleType.trim() || editingSample.sampleType,
      containerType: editContainerType.trim() || editingSample.containerType,
      location: editLocation,
      collectedBy: editCollectedBy.trim() || undefined,
      collectionTime: collectionIso,
      status: movingToProcessing ? editingSample.status : editStatus,
      testNames: testNames.length > 0 ? testNames : editingSample.testNames,
      ...(movingOutOfProcessing ? { isTestedArchived: false, testedAt: undefined } : {})
    });

    if (movingToProcessing) {
      updateSampleStatus(editingSample.id, 'PROCESSING');
      showSampleToast(`Sample ${editingSample.barcode} updated, archived & sent to Medical Technologist Workstation.`, 5000);
    } else {
      showSampleToast(`Updated specimen details for ${editingSample.barcode}.`, 3000);
    }

    setEditingSample(null);
  };

  const handleConfirmDeleteSample = () => {
    if (deletingSample) {
      const targetBarcode = deletingSample.barcode;
      deleteSample(deletingSample.id);
      setDeletingSample(null);
      showSampleToast(`Deleted sample ${targetBarcode}.`, 3000);
    }
  };

  // Open "Send Back to Patient Management & Registration" modal
  const handleSendBackToPatientManagement = (sample: DiagnosticSample) => {
    setSendBackModalSample(sample);
  };

  // Confirm sending back to Patient Management and opening POS Desk
  const handleConfirmSendBackToRegistration = (sample: DiagnosticSample, linkedPat: Patient | undefined) => {
    const targetPatientId = linkedPat?.id || sample.patientId;
    if (targetPatientId) {
      sessionStorage.setItem('ldms_open_pos_for_patient_id', targetPatientId);
    }
    setSendBackModalSample(null);

    if (onNavigate) {
      onNavigate('patients');
    } else {
      showSampleToast(`Sent ${sample.patientName} back to Patient Management & Registration for billing confirmation.`, 4000);
    }
  };

  // Direct quick confirmation of bill as PAID right at the phlebotomy desk (avoids duplicate bookings when due exists)
  const handleDirectQuickConfirmPaid = (sample: DiagnosticSample, linkedPat: Patient | undefined) => {
    if (linkedPat) {
      const existingBookings = bookings.filter(
        b =>
          b.patientId === linkedPat.id ||
          (linkedPat.refNumber && b.patientRef?.toUpperCase() === linkedPat.refNumber.toUpperCase()) ||
          (sample.bookingId && b.id === sample.bookingId)
      );
      const totalDueInBookings = existingBookings.reduce((sum, b) => sum + (b.dueAmount || 0), 0);
      const dueToClear = Math.max(linkedPat.outstandingBalance || 0, totalDueInBookings);

      if (dueToClear > 0) {
        payDueBalance(linkedPat.id, dueToClear, 'UPI', 'Settled at Phlebotomy Desk');
      } else if (existingBookings.length === 0) {
        const sampleTestIds = sample.testNames
          .map(name => resolveDiagnosticTestItem(name, tests).id)
          .filter((id): id is string => Boolean(id));
        const finalTestIds = sampleTestIds.length > 0 ? sampleTestIds : (linkedPat.selectedTestIds || []);
        const computedTotal = finalTestIds.reduce(
          (sum, id) => sum + resolveDiagnosticTestItem(id, tests).price,
          0
        );

        const res = createBooking({
          patientId: linkedPat.id,
          testIds: finalTestIds,
          packageIds: [],
          discountAmount: 0,
          discountPercent: 0,
          paidAmount: computedTotal,
          paymentMethod: 'UPI',
          referringDoctorId: linkedPat.referringDoctorId || undefined
        });

        if (res.success && res.booking) {
          updateSample(sample.id, { bookingId: res.booking.id });
        }
      }

      updatePatient(linkedPat.id, {
        paymentStatus: 'PAID',
        outstandingBalance: 0
      });
    }

    showSampleToast(`Bill confirmed as PAID for ${sample.patientName} (${sample.patientRef})!`, 4000);
    setSendBackModalSample(null);
  };

  // Open linked report in Result Entry directly from Archive Tested Sample
  const handleOpenResultEntryFromArchive = (sample: DiagnosticSample) => {
    const matchedReport =
      reports.find(r => sample.bookingId && r.bookingId === sample.bookingId && r.status !== 'PUBLISHED') ||
      reports.find(
        r =>
          (sample.patientId && r.patientId === sample.patientId) ||
          (sample.patientRef && r.patientRef?.toUpperCase() === sample.patientRef.toUpperCase())
      );

    if (matchedReport) {
      try {
        sessionStorage.setItem('ldms_select_report_id', matchedReport.id);
      } catch {}
    } else {
      updateSampleStatus(sample.id, 'PROCESSING');
    }

    if (onNavigate) {
      onNavigate('result-entry');
    } else {
      showSampleToast(`Report ready for ${sample.patientName} in Diagnostic Test Result Entry.`, 4000);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {sampleToast && (
        <div className="fixed top-4 right-4 z-50 bg-teal-800 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs font-semibold animate-in slide-in-from-top duration-200 border border-teal-600">
          <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>{sampleToast}</span>
          {sampleToast.includes('Medical Technologist Workstation') && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('result-entry')}
              className="ml-2 px-2.5 py-1 bg-white hover:bg-teal-50 text-teal-800 rounded-lg font-bold text-[11px] shadow-xs transition cursor-pointer shrink-0"
              title="Open Medical Technologist Workstation to enter results"
            >
              Open Result Entry →
            </button>
          )}
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Phlebotomy & Specimen Accessioning
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Sample Tested & Send For Report Entry
          </h2>
        </div>
      </div>

      {/* Filter and Search Bar with Clear Cross button and From-To Date Calendar Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Scan / Search Barcode, Patient, Mobile, Test..."
            className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/70 transition cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Calendar Date Filters: From Date & To Date (User's red box sections) */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* 1. From Date */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300 transition text-xs shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer font-sans"
              title="Filter samples from this collection date"
            />
            {fromDate && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
                title="Clear From Date"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 2. To Date */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300 transition text-xs shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer font-sans"
              title="Filter samples up to this collection date"
            />
            {toDate && (
              <button
                type="button"
                onClick={() => {
                  setToDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
                title="Clear To Date"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Reset Date Filters if any is selected */}
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setCurrentPage(1);
              }}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline px-1.5 cursor-pointer"
              title="Reset Date Filters"
            >
              Reset Dates
            </button>
          )}
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto text-xs font-semibold">
          {['ALL', 'COLLECTION_PENDING', 'COLLECTED', 'RECEIVED_IN_LAB', 'ACCEPTED', 'PROCESSING', 'REJECTED', 'RECOLLECTION_REQUIRED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                if (st === 'PROCESSING') {
                  setArchiveFilterStatus('PROCESSING');
                  setArchiveCurrentPage(1);
                  document.getElementById('archive-tested-sample-section')?.scrollIntoView({ behavior: 'smooth' });
                  showSampleToast('Viewing In-Analyzer tested samples in Archive Tested Sample table.', 3000);
                } else {
                  setFilterStatus(st);
                  setCurrentPage(1);
                }
              }}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition cursor-pointer ${
                filterStatus === st ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:bg-white focus:border-blue-600 transition font-semibold cursor-pointer"
          >
            {[10, 20, 30, 40, 50, 100].map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          <span className="font-medium text-slate-500 whitespace-nowrap">entries</span>
        </div>
      </div>

      {/* Samples Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Sample Barcode</th>
                <th className="py-3 px-4">Patient Ref / ID</th>
                <th className="py-3 px-4">Patient Demographics</th>
                <th className="py-3 px-4">Tests Ordered</th>
                <th className="py-3 px-4">Specimen / Tube</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Phlebotomy Location</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Accessioning Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSamples.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No specimen accession records found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedSamples.map((sample) => {
                  const linkedPatient = getLinkedPatient(sample);
                  const patientPaymentStatus = getPatientPaymentStatus(linkedPatient, sample);

                  return (
                    <tr key={sample.id} className="hover:bg-slate-50/80 transition">
                      {/* 1. Sample Barcode with Copy Option */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900">{sample.barcode}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(sample.barcode, 'Sample Barcode', `barcode-${sample.id}`)}
                            className={`p-1 rounded-md transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold ${
                              copiedKey === `barcode-${sample.id}`
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200'
                            }`}
                            title={`Copy Sample Barcode (${sample.barcode})`}
                          >
                            {copiedKey === `barcode-${sample.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-[9px]">Copied</span>
                              </>
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPrintModalSample(sample)}
                          className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 mt-1 cursor-pointer font-sans"
                        >
                          <Barcode className="w-3 h-3" /> View Sticker
                        </button>
                      </td>

                      {/* 2. Patient Ref / ID with Copy Options */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {(() => {
                          const patientRefVal = sample.patientRef || linkedPatient?.refNumber || 'GC-2026-XXXX';
                          const patientIdVal = sample.patientId || linkedPatient?.id || 'PAT-XXXX';

                          return (
                            <div className="space-y-1">
                              {/* Patient Ref with Copy */}
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-blue-700">
                                  {patientRefVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(patientRefVal, 'Patient Ref', `ref-${sample.id}`)}
                                  className={`p-1 rounded-md transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold ${
                                    copiedKey === `ref-${sample.id}`
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                                  }`}
                                  title={`Copy Patient Ref (${patientRefVal})`}
                                >
                                  {copiedKey === `ref-${sample.id}` ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span className="text-[9px]">Copied</span>
                                    </>
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>

                              {/* Patient ID with Copy */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {patientIdVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(patientIdVal, 'Patient ID', `id-${sample.id}`)}
                                  className={`p-0.5 px-1 rounded transition cursor-pointer flex items-center gap-0.5 text-[9px] font-semibold ${
                                    copiedKey === `id-${sample.id}`
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200'
                                  }`}
                                  title={`Copy Patient ID (${patientIdVal})`}
                                >
                                  {copiedKey === `id-${sample.id}` ? (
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
                          );
                        })()}
                      </td>

                      {/* 3. Patient Demographics */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{sample.patientName}</span>
                        {linkedPatient?.parentOrSpouseName && (
                          <span className="text-[10px] text-blue-700 block font-medium">
                            Rel: {linkedPatient.parentOrSpouseName}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500">
                          {linkedPatient ? `${linkedPatient.age} Yrs / ${linkedPatient.gender}` : '+91 Mobile'}
                        </span>
                      </td>

                      {/* 4. Tests Ordered */}
                      <td className="py-3 px-4 max-w-xs">
                        <span className="font-medium text-slate-800 line-clamp-2">
                          {sample.testNames.join(', ')}
                        </span>
                      </td>

                      {/* 5. Specimen / Tube */}
                      <td className="py-3 px-4">
                        <span className="text-slate-800 font-medium block">{sample.sampleType}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{sample.containerType}</span>
                      </td>

                      {/* 6. Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 block">
                          {sample.collectionTime ? new Date(sample.collectionTime).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          }) : 'Today'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {sample.collectionTime ? new Date(sample.collectionTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          }) : '10:00 AM'}
                        </span>
                      </td>

                      {/* 7. Phlebotomy Location */}
                      <td className="py-3 px-4">
                        <span className="text-slate-700 font-medium block">{sample.location}</span>
                        <span className="text-[10px] text-slate-400 block">{sample.collectedBy || 'Staff Phlebotomist'}</span>
                      </td>

                      {/* 8. Status */}
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(sample.status)}
                        {sample.rejectionReason && (
                          <span className="text-[9px] text-red-600 block mt-0.5 font-semibold">
                            {sample.rejectionReason}
                          </span>
                        )}
                      </td>

                      {/* 9. Accessioning Actions with Send Back to Registration, Print, Edit, Delete */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center gap-1.5 min-w-[170px]">
                          {/* Row 1: Workflow buttons and Action icons */}
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {/* Workflow status buttons */}
                            {sample.status !== 'ACCEPTED' && sample.status !== 'PROCESSING' && (
                              <button
                                type="button"
                                onClick={() => updateSampleStatus(sample.id, 'ACCEPTED')}
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg transition text-[11px] border border-emerald-200 cursor-pointer"
                                title="Accept Specimen"
                              >
                                Accept
                              </button>
                            )}
                            {sample.status === 'ACCEPTED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  updateSampleStatus(sample.id, 'PROCESSING');
                                  showSampleToast(`Sample ${sample.barcode} (${sample.patientName}) moved to Archive & sent to Medical Technologist Workstation for Result Entry.`, 6000);
                                }}
                                className="px-2 py-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg shadow-xs transition text-[11px] cursor-pointer"
                                title="Run Test (Sends sample data to Medical Technologist Workstation for Result Entry & moves to Archive)"
                              >
                                Run Test
                              </button>
                            )}
                            {sample.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => setRejectModalSample(sample)}
                                className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded-lg transition text-[11px] border border-red-200 cursor-pointer"
                                title="Reject Sample"
                              >
                                Reject
                              </button>
                            )}

                            {/* Print Option */}
                            <button
                              type="button"
                              onClick={() => setPrintModalSample(sample)}
                              className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition border border-purple-200 cursor-pointer"
                              title="Print Specimen Slip / Barcode Sticker"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit Option */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(sample)}
                              className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg transition border border-amber-200 cursor-pointer"
                              title="Edit Specimen Details"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Option */}
                            <button
                              type="button"
                              onClick={() => setDeletingSample(sample)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition border border-red-200 cursor-pointer"
                              title="Delete Sample Accession"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Row 2: "Send Back to Patient Management & Registration" Button (User's red box section) */}
                          <button
                            type="button"
                            onClick={() => handleSendBackToPatientManagement(sample)}
                            className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg transition text-[10px] font-bold border cursor-pointer shadow-2xs ${
                              patientPaymentStatus === 'UNPAID'
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                : patientPaymentStatus === 'DUE'
                                ? 'bg-red-50 hover:bg-red-100 text-red-800 border-red-300'
                                : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                            }`}
                            title="Send Back to Patient Management & Registration for unpaid bill to paid confirmation"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">Send Back to Registration</span>
                            {patientPaymentStatus === 'UNPAID' && (
                              <span className="text-[9px] bg-amber-200 text-amber-950 px-1.5 py-0.2 rounded font-extrabold uppercase tracking-wider">Unpaid</span>
                            )}
                            {patientPaymentStatus === 'DUE' && (
                              <span className="text-[9px] bg-red-200 text-red-950 px-1.5 py-0.2 rounded font-extrabold uppercase tracking-wider">Due</span>
                            )}
                            {patientPaymentStatus === 'PAID' && (
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-extrabold uppercase tracking-wider">Paid</span>
                            )}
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

        {/* Pagination Footer */}
        <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalEntries > 0 ? (
              <span>
                Showing <strong className="font-semibold text-slate-900">{startIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{endIndex}</strong> of <strong className="font-semibold text-slate-900">{totalEntries}</strong> entries
                {totalEntries < samples.length && (
                  <span className="text-slate-400 ml-1">(filtered from {samples.length} total entries)</span>
                )}
              </span>
            ) : (
              <span>Showing 0 entries</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 1)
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
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
                          safeCurrentPage === page
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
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
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* Archive Tested Sample Section (User's Red Box Section)       */}
      {/* ============================================================ */}
      <div id="archive-tested-sample-section" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mt-8">
        
        {/* Archive Header */}
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-teal-50 text-teal-700 rounded-lg border border-teal-200">
                <Archive className="w-4 h-4" />
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Archive Tested Sample
              </h3>
              <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full text-xs font-bold border border-teal-200">
                {allArchivedTestedSamples.length} Tested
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
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Tested ({allArchivedTestedSamples.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('PROCESSING');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'PROCESSING'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              ⚙ In Analyzer ({processingTestedCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('COMPLETED');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'COMPLETED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              ✓ Completed ({completedTestedCount})
            </button>
          </div>
        </div>

        {/* Archive Search and Filter Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={archiveSearchQuery}
              onChange={(e) => {
                setArchiveSearchQuery(e.target.value);
                setArchiveCurrentPage(1);
              }}
              placeholder="Search archive by Barcode, Patient, Ref ID, Test..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-teal-600 outline-none font-mono"
            />
            {archiveSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setArchiveSearchQuery('');
                  setArchiveCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition cursor-pointer"
                title="Clear archive search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Archive From Date */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300 transition text-xs shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">From:</span>
              <input
                type="date"
                value={archiveFromDate}
                onChange={(e) => {
                  setArchiveFromDate(e.target.value);
                  setArchiveCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer font-sans"
                title="Filter archived tested samples from this date"
              />
              {archiveFromDate && (
                <button
                  type="button"
                  onClick={() => {
                    setArchiveFromDate('');
                    setArchiveCurrentPage(1);
                  }}
                  className="p-0.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition cursor-pointer"
                  title="Clear from date"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Archive To Date */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300 transition text-xs shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">To:</span>
              <input
                type="date"
                value={archiveToDate}
                onChange={(e) => {
                  setArchiveToDate(e.target.value);
                  setArchiveCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer font-sans"
                title="Filter archived tested samples to this date"
              />
              {archiveToDate && (
                <button
                  type="button"
                  onClick={() => {
                    setArchiveToDate('');
                    setArchiveCurrentPage(1);
                  }}
                  className="p-0.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition cursor-pointer"
                  title="Clear to date"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {(archiveFromDate || archiveToDate) && (
              <button
                type="button"
                onClick={() => {
                  setArchiveFromDate('');
                  setArchiveToDate('');
                  setArchiveCurrentPage(1);
                }}
                className="text-[11px] font-semibold text-teal-600 hover:text-teal-800 hover:underline px-1.5 cursor-pointer"
                title="Reset Archive Date Filters"
              >
                Reset Dates
              </button>
            )}

            {/* Show Entries Dropdown */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
              <select
                value={archivePageSize}
                onChange={(e) => {
                  setArchivePageSize(Number(e.target.value));
                  setArchiveCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-600 outline-none transition cursor-pointer"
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

        {/* Archive Tested Sample Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Sample Barcode</th>
                <th className="py-3 px-4">Patient Ref / ID</th>
                <th className="py-3 px-4">Patient Demographics</th>
                <th className="py-3 px-4">Tests Ordered</th>
                <th className="py-3 px-4">Specimen / Tube</th>
                <th className="py-3 px-4">Tested Timestamp</th>
                <th className="py-3 px-4">Phlebotomy Location</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedArchivedTestedSamples.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No tested samples found in archive matching your criteria. Click "Run Test" on any accepted sample to send to analyzer and archive here.
                  </td>
                </tr>
              ) : (
                paginatedArchivedTestedSamples.map((sample) => {
                  const linkedPatient = getLinkedPatient(sample);

                  return (
                    <tr key={`archive-${sample.id}`} className="hover:bg-slate-50/80 transition">
                      {/* 1. Barcode with Copy */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-xs">
                            {sample.barcode}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(sample.barcode, 'Sample Barcode', `arc-bar-${sample.id}`)}
                            className={`p-1 rounded-md transition cursor-pointer flex items-center gap-0.5 text-[10px] font-semibold ${
                              copiedKey === `arc-bar-${sample.id}`
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200'
                            }`}
                            title={`Copy Barcode (${sample.barcode})`}
                          >
                            {copiedKey === `arc-bar-${sample.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-[9px]">Copied</span>
                              </>
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPrintModalSample(sample)}
                          className="text-[10px] text-teal-700 hover:underline flex items-center gap-1 mt-1 cursor-pointer font-sans font-medium"
                        >
                          <Barcode className="w-3 h-3" /> View Sticker
                        </button>
                      </td>

                      {/* 2. Patient Ref / ID with Copy Options */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {(() => {
                          const patientRefVal = sample.patientRef || linkedPatient?.refNumber || 'GC-2026-XXXX';
                          const patientIdVal = sample.patientId || linkedPatient?.id || 'PAT-XXXX';

                          return (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-blue-700">
                                  {patientRefVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(patientRefVal, 'Patient Ref', `arc-ref-${sample.id}`)}
                                  className={`p-1 rounded-md transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold ${
                                    copiedKey === `arc-ref-${sample.id}`
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                                  }`}
                                  title={`Copy Patient Ref (${patientRefVal})`}
                                >
                                  {copiedKey === `arc-ref-${sample.id}` ? (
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
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {patientIdVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(patientIdVal, 'Patient ID', `arc-id-${sample.id}`)}
                                  className={`p-0.5 px-1 rounded transition cursor-pointer flex items-center gap-0.5 text-[9px] font-semibold ${
                                    copiedKey === `arc-id-${sample.id}`
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200'
                                  }`}
                                  title={`Copy Patient ID (${patientIdVal})`}
                                >
                                  {copiedKey === `arc-id-${sample.id}` ? (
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
                          );
                        })()}
                      </td>

                      {/* 3. Patient Demographics */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{sample.patientName}</span>
                        {linkedPatient?.parentOrSpouseName && (
                          <span className="text-[10px] text-blue-700 block font-medium">
                            Rel: {linkedPatient.parentOrSpouseName}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500">
                          {linkedPatient ? `${linkedPatient.age} Yrs / ${linkedPatient.gender} • +91 ${linkedPatient.mobile}` : '+91 Mobile'}
                        </span>
                      </td>

                      {/* 4. Tests Ordered */}
                      <td className="py-3 px-4 max-w-xs">
                        <span className="font-medium text-slate-800 line-clamp-2">
                          {sample.testNames.join(', ')}
                        </span>
                      </td>

                      {/* 5. Specimen / Tube */}
                      <td className="py-3 px-4">
                        <span className="text-slate-800 font-medium block">{sample.sampleType}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{sample.containerType}</span>
                      </td>

                      {/* 6. Tested Timestamp */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-teal-800 block">
                          {sample.testedAt ? new Date(sample.testedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          }) : (sample.collectionTime ? new Date(sample.collectionTime).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          }) : 'Today')}
                        </span>
                        <span className="text-[10px] text-teal-600 font-mono">
                          {sample.testedAt ? new Date(sample.testedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          }) : (sample.collectionTime ? new Date(sample.collectionTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          }) : '10:00 AM')}
                        </span>
                      </td>

                      {/* 7. Phlebotomy Location */}
                      <td className="py-3 px-4">
                        <span className="text-slate-700 font-medium block">{sample.location}</span>
                        <span className="text-[10px] text-slate-400 block">{sample.collectedBy || 'Staff Phlebotomist'}</span>
                      </td>

                      {/* 8. Status */}
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(sample.status)}
                        <span className="text-[9px] text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded font-bold block mt-1">
                          ✓ Tested
                        </span>
                      </td>

                      {/* 9. Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Direct Open Result Entry */}
                          {onNavigate && (
                            <button
                              type="button"
                              onClick={() => handleOpenResultEntryFromArchive(sample)}
                              className="px-2 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold rounded-lg transition border border-teal-200 cursor-pointer flex items-center gap-1 text-[11px]"
                              title="Open in Diagnostic Test Result Entry"
                            >
                              <FlaskConical className="w-3 h-3" />
                              <span>Result Entry</span>
                            </button>
                          )}

                          {/* Print Option */}
                          <button
                            type="button"
                            onClick={() => setPrintModalSample(sample)}
                            className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition border border-purple-200 cursor-pointer"
                            title="Print Specimen Slip / Barcode Sticker"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {/* Restore to Active Accessioning Table */}
                          <button
                            type="button"
                            onClick={() => {
                              updateSample(sample.id, { 
                                isTestedArchived: false, 
                                testedAt: undefined, 
                                status: 'ACCEPTED' 
                              });
                              showSampleToast(`Sample ${sample.barcode} restored to Active Accessioning table.`, 3500);
                            }}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition border border-blue-200 cursor-pointer"
                            title="Restore to Active Accessioning Table"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>

                          {/* Remove from Archive / Delete Option (via confirmation modal) */}
                          <button
                            type="button"
                            onClick={() => setDeletingSample(sample)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition border border-red-200 cursor-pointer"
                            title="Delete Sample"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
        <div className="bg-slate-50/60 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Showing <span className="font-semibold text-slate-900">{archiveTotalEntries === 0 ? 0 : archiveStartIndex + 1}</span> to{' '}
            <span className="font-semibold text-slate-900">{archiveEndIndex}</span> of{' '}
            <span className="font-semibold text-slate-900">{archiveTotalEntries}</span> entries
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeArchiveCurrentPage <= 1}
              onClick={() => setArchiveCurrentPage(Math.max(1, safeArchiveCurrentPage - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: archiveTotalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === archiveTotalPages || Math.abs(p - safeArchiveCurrentPage) <= 1)
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <React.Fragment key={page}>
                      {prev && page - prev > 1 && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setArchiveCurrentPage(page)}
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
                          safeArchiveCurrentPage === page
                            ? 'bg-teal-600 text-white shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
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
              disabled={safeArchiveCurrentPage >= archiveTotalPages}
              onClick={() => setArchiveCurrentPage(Math.min(archiveTotalPages, safeArchiveCurrentPage + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Send Back to Patient Management & Registration Modal (for unpaid bill to paid confirmation) */}
      {sendBackModalSample && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 relative my-6 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setSendBackModalSample(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-11 h-11 bg-blue-50 border border-blue-200 text-blue-700 rounded-2xl flex items-center justify-center flex-shrink-0">
                <ArrowLeftRight className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Send Back to Patient Management & Registration
                </h3>
                <p className="text-xs text-blue-700 font-semibold">
                  "Unpaid Bill" to "Paid" Confirmation Desk
                </p>
              </div>
            </div>

            {/* Patient & Specimen Info Card */}
            {(() => {
              const linkedPat = patients.find(p => 
                p.id === sendBackModalSample.patientId || 
                (sendBackModalSample.patientRef && p.refNumber.toUpperCase() === sendBackModalSample.patientRef.toUpperCase())
              );
              const payStatus = getPatientPaymentStatus(linkedPat, sendBackModalSample);

              return (
                <div className="space-y-3.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Patient Name</span>
                        <strong className="text-sm text-slate-900 block">{sendBackModalSample.patientName}</strong>
                        <span className="font-mono text-[11px] text-blue-700 font-semibold">{sendBackModalSample.patientRef} &bull; {sendBackModalSample.patientId}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Sample Barcode</span>
                        <span className="font-mono text-xs font-extrabold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200 block">{sendBackModalSample.barcode}</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Diagnostic Tests Ordered</span>
                      <span className="text-slate-700 font-medium line-clamp-2">{sendBackModalSample.testNames.join(', ')}</span>
                    </div>

                    {/* Current Billing Status Display */}
                    <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">Current Bill Status:</span>
                      {payStatus === 'UNPAID' && (
                        <span className="bg-amber-100 text-amber-900 border border-amber-300 font-extrabold px-2.5 py-0.5 rounded-full text-[11px] flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-amber-600" /> Unpaid Bill
                        </span>
                      )}
                      {payStatus === 'DUE' && (
                        <span className="bg-red-100 text-red-900 border border-red-300 font-extrabold px-2.5 py-0.5 rounded-full text-[11px] flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-red-600" /> ₹{linkedPat?.outstandingBalance || 0} Due Balance
                        </span>
                      )}
                      {payStatus === 'PAID' && (
                        <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold px-2.5 py-0.5 rounded-full text-[11px] flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-600" /> Paid (Bill Settled)
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Select an action below to confirm payment and convert this patient's bill from <strong>"Unpaid"</strong> to <strong>"Paid"</strong>:
                  </p>

                  <div className="space-y-2 pt-1">
                    {/* Action 1: Send Back to Registration (Opens POS modal directly in Patient Management) */}
                    <button
                      type="button"
                      onClick={() => handleConfirmSendBackToRegistration(sendBackModalSample, linkedPat)}
                      className="w-full p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Send Back & Open POS Billing Desk</span>
                    </button>

                    {/* Action 2: Direct Quick Confirm as Paid */}
                    <button
                      type="button"
                      onClick={() => handleDirectQuickConfirmPaid(sendBackModalSample, linkedPat)}
                      className="w-full p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Quick Confirm Bill as Paid (Collect Cash/UPI)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSendBackModalSample(null)}
                      className="w-full p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Print Modal: A4 Specimen Sheet & 88mm Thermal Vacutainer Label */}
      {printModalSample && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center border border-slate-100 relative my-6">
            <button
              onClick={() => setPrintModalSample(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 bg-purple-50 border border-purple-200 text-purple-700 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Printer className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-slate-900 mb-1">
              Print Sample Accession & Barcode
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Barcode: <strong className="font-mono text-blue-700">{printModalSample.barcode}</strong> • Patient: <strong>{printModalSample.patientName}</strong>
            </p>

            <div className="border-2 border-dashed border-slate-300 p-4 rounded-xl bg-slate-50 text-left mb-4">
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold mb-1">
                <span>{settings.labName}</span>
                <span>{printModalSample.containerType}</span>
              </div>
              <div className="font-bold text-slate-900 text-xs">
                {printModalSample.patientName}
              </div>
              <div className="text-[10px] text-slate-600 font-mono mb-2">
                Ref: {printModalSample.patientRef} &bull; ID: {printModalSample.patientId}
              </div>
              <div className="flex justify-center my-2">
                <BarcodeGenerator value={printModalSample.barcode} width={180} height={40} />
              </div>
              <div className="text-[9px] text-slate-500 truncate mt-1">
                {printModalSample.testNames.join(', ')}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const html = generateSampleAccessionCardOnlyHtml(printModalSample, settings, false);
                  printIsolatedContent(html, { isThermal: false, title: `Barcode-${printModalSample.barcode}` });
                }}
                className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print A4 Sheet
              </button>

              <button
                type="button"
                onClick={() => {
                  const html = generateSampleAccessionCardOnlyHtml(printModalSample, settings, true);
                  printIsolatedContent(html, { isThermal: true, title: `Barcode-${printModalSample.barcode}` });
                }}
                className="p-2.5 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition font-mono border border-slate-700 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-teal-400" /> 88mm Thermal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Specimen Modal */}
      {editingSample && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 relative my-6 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setEditingSample(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl flex items-center justify-center flex-shrink-0">
                <Edit2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Specimen Sample Details</h3>
                <p className="text-xs text-slate-500 font-mono">
                  Barcode: <strong>{editingSample.barcode}</strong> &bull; Patient: <strong>{editingSample.patientName}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEditSample} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Specimen Type */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Specimen / Sample Type *</label>
                  <input
                    type="text"
                    required
                    list="sample-type-options"
                    value={editSampleType}
                    onChange={(e) => setEditSampleType(e.target.value)}
                    placeholder="e.g. Blood / Serum Specimen"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                  <datalist id="sample-type-options">
                    <option value="Blood / Serum Specimen" />
                    <option value="EDTA Whole Blood" />
                    <option value="Urine Routine Specimen" />
                    <option value="Fluoride Plasma" />
                    <option value="Citrate Plasma" />
                    <option value="Stool Routine Specimen" />
                    <option value="Sputum Specimen" />
                  </datalist>
                </div>

                {/* Vacutainer Container Type */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Container / Vacutainer Type *</label>
                  <input
                    type="text"
                    required
                    list="container-type-options"
                    value={editContainerType}
                    onChange={(e) => setEditContainerType(e.target.value)}
                    placeholder="e.g. Purple EDTA + Gold SST"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                  <datalist id="container-type-options">
                    <option value="Purple EDTA + Gold SST" />
                    <option value="Purple EDTA (K2/K3)" />
                    <option value="Gold Top SST (Gel Separator)" />
                    <option value="Red Plain Vacutainer" />
                    <option value="Grey Sodium Fluoride" />
                    <option value="Light Blue Sodium Citrate" />
                    <option value="Sterile Urine Container" />
                  </datalist>
                </div>

                {/* Phlebotomy Location */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phlebotomy Location</label>
                  <select
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value as 'In-Lab' | 'Home Collection')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="In-Lab">In-Lab</option>
                    <option value="Home Collection">Home Collection</option>
                  </select>
                </div>

                {/* Phlebotomist / Collector */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Collected By (Phlebotomist)</label>
                  <input
                    type="text"
                    value={editCollectedBy}
                    onChange={(e) => setEditCollectedBy(e.target.value)}
                    placeholder="e.g. Sunita Verma (Phlebotomist)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Collection Date */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Collection Date</label>
                  <input
                    type="date"
                    value={editCollectionDate}
                    onChange={(e) => setEditCollectionDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Collection Time */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Collection Time</label>
                  <input
                    type="time"
                    value={editCollectionTime}
                    onChange={(e) => setEditCollectionTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Accessioning Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as SampleStatus)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold"
                >
                  <option value="COLLECTION_PENDING">COLLECTION_PENDING</option>
                  <option value="COLLECTED">COLLECTED</option>
                  <option value="ACCEPTED">ACCEPTED</option>
                  <option value="PROCESSING">PROCESSING (In Analyzer)</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="RECOLLECTION_REQUIRED">RECOLLECTION_REQUIRED</option>
                </select>
              </div>

              {/* Tests Ordered (comma separated) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tests Ordered (comma separated)
                </label>
                <textarea
                  rows={2}
                  value={editTestsText}
                  onChange={(e) => setEditTestsText(e.target.value)}
                  placeholder="Complete Blood Count (CBC), Lipid Profile, HbA1c"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingSample(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Sample Confirmation Modal */}
      {deletingSample && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Delete Specimen Sample Accession?
            </h3>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Are you sure you want to delete Sample <strong className="font-mono text-slate-900">{deletingSample.barcode}</strong> for <strong>{deletingSample.patientName}</strong>? This action cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingSample(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSample}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectModalSample && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Reject Sample: {rejectModalSample.barcode}
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              In compliance with NABL quality standards, indicate the clinical reason for rejection so phlebotomy can schedule recollection.
            </p>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Standard Rejection Reason *</label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-red-600 outline-none"
                >
                  <option value="Hemolyzed specimen (RBC lysis)">Hemolyzed specimen (RBC lysis)</option>
                  <option value="Clotted specimen in EDTA tube">Clotted specimen in EDTA tube</option>
                  <option value="Insufficient sample volume (< 1.0 mL)">Insufficient sample volume (&lt; 1.0 mL)</option>
                  <option value="Grossly Lipemic serum">Grossly Lipemic serum</option>
                  <option value="Incorrect container / anticoagulant used">Incorrect container / anticoagulant used</option>
                  <option value="Sample delayed in transit (> 4 hrs)">Sample delayed in transit (&gt; 4 hrs)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setRejectModalSample(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRejection}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
              >
                Confirm Rejection & Request Recollection
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
