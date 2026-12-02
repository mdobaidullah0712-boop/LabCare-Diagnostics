import React, { useState, useRef, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { TestBooking, Patient } from '../../types';
import { 
  BarChart3, 
  Download, 
  FileSpreadsheet, 
  Printer, 
  Calendar, 
  TrendingUp, 
  RotateCw,
  Search,
  X,
  Copy,
  Check,
  Edit2,
  Trash2,
  Plus,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateDailySummaryThermal88mmHtml, generateInvoiceA4Html } from '../../utils/printTemplates';
import { escapeHtml } from '../../utils/security';

export const AnalyticsReporting: React.FC = () => {
  const { 
    patients, 
    bookings, 
    updateBooking, 
    deleteBooking, 
    reports, 
    tests, 
    doctors, 
    expenses, 
    settings, 
    refreshData 
  } = useLab();

  const [selectedReportType, setSelectedReportType] = useState('DAILY_COLLECTION');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const reportPreviewRef = useRef<HTMLDivElement>(null);

  // Search and Calendar Date Range filters
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 1-Click Clipboard copy state & toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals for Edit & Delete
  const [editingBooking, setEditingBooking] = useState<TestBooking | null>(null);
  const [deletingBooking, setDeletingBooking] = useState<TestBooking | null>(null);
  const [isAddingBooking, setIsAddingBooking] = useState(false);

  // Edit Booking Form State
  const [editInvoiceNumber, setEditInvoiceNumber] = useState('');
  const [editPatientName, setEditPatientName] = useState('');
  const [editPatientRef, setEditPatientRef] = useState('');
  const [editPatientId, setEditPatientId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNetBilled, setEditNetBilled] = useState<number | ''>(0);
  const [editPaidAmount, setEditPaidAmount] = useState<number | ''>(0);
  const [editDueAmount, setEditDueAmount] = useState<number | ''>(0);
  const [editPaymentMethod, setEditPaymentMethod] = useState<TestBooking['paymentMethod']>('Cash');
  const [editReferringDoctorName, setEditReferringDoctorName] = useState('');

  // New Ledger Entry Form State
  const [newInvoiceNumber, setNewInvoiceNumber] = useState('');
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientRef, setNewPatientRef] = useState('');
  const [newPatientId, setNewPatientId] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newNetBilled, setNewNetBilled] = useState<number | ''>(1000);
  const [newPaidAmount, setNewPaidAmount] = useState<number | ''>(1000);
  const [newDueAmount, setNewDueAmount] = useState<number | ''>(0);
  const [newPaymentMethod, setNewPaymentMethod] = useState<TestBooking['paymentMethod']>('Cash');
  const [newReferringDoctorName, setNewReferringDoctorName] = useState('Self / Walk-in / OPD');

  // Helper to extract YYYY-MM-DD from ISO or date string
  const getDateStr = (isoDate?: string): string => {
    if (!isoDate) return '';
    try {
      const d = new Date(isoDate);
      if (isNaN(d.getTime())) return isoDate.split('T')[0] || '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return isoDate.split('T')[0] || '';
    }
  };

  // 1-Click Clipboard copy handler with fallback
  const handleCopyText = async (text: string, label: string, key: string) => {
    let success = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
    }

    setCopiedKey(key);
    setToastMsg(`Copied ${label}: ${text}`);
    setTimeout(() => {
      setCopiedKey(prev => (prev === key ? null : prev));
    }, 2000);
    setTimeout(() => {
      setToastMsg(null);
    }, 3500);
  };

  // Filtered Bookings based on search query and From/To Calendar filters
  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        b.invoiceNumber.toLowerCase().includes(q) ||
        b.patientName.toLowerCase().includes(q) ||
        b.patientRef.toLowerCase().includes(q) ||
        (b.patientId && b.patientId.toLowerCase().includes(q)) ||
        b.paymentMethod.toLowerCase().includes(q)
      );

      const dateStr = getDateStr(b.bookingDate);
      let matchesDate = true;
      if (fromDate) {
        if (!dateStr || dateStr < fromDate) matchesDate = false;
      }
      if (toDate) {
        if (!dateStr || dateStr > toDate) matchesDate = false;
      }

      return matchesSearch && matchesDate;
    });
  }, [bookings, searchQuery, fromDate, toDate]);

  // Pagination calculations for Daily Collection
  const totalEntries = filteredBookings.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedBookings = filteredBookings.slice(startIndex, endIndex);

  // Live Totals for Daily Collection Ledger
  const totalNetBilled = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + (b.netPayable || 0), 0);
  }, [filteredBookings]);

  const totalPaidAmount = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  }, [filteredBookings]);

  const totalDueAmount = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + (b.dueAmount || 0), 0);
  }, [filteredBookings]);

  // Open Edit Modal for a booking
  const handleOpenEditBooking = (b: TestBooking) => {
    setEditingBooking(b);
    setEditInvoiceNumber(b.invoiceNumber);
    setEditPatientName(b.patientName);
    setEditPatientRef(b.patientRef);
    setEditPatientId(b.patientId || '');
    setEditDate(getDateStr(b.bookingDate));
    setEditNetBilled(b.netPayable);
    setEditPaidAmount(b.paidAmount);
    setEditDueAmount(b.dueAmount);
    setEditPaymentMethod(b.paymentMethod);
    setEditReferringDoctorName(b.referringDoctorName || '');
  };

  // Save edited booking
  const handleSaveEditBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    const netBilledNum = Number(editNetBilled) || 0;
    const paidAmountNum = Number(editPaidAmount) || 0;
    const dueAmountNum = editDueAmount !== '' ? Number(editDueAmount) : Math.max(0, netBilledNum - paidAmountNum);

    const bookingDateIso = editDate 
      ? new Date(`${editDate}T12:00:00`).toISOString()
      : editingBooking.bookingDate;

    updateBooking(editingBooking.id, {
      invoiceNumber: editInvoiceNumber.trim() || editingBooking.invoiceNumber,
      patientName: editPatientName.trim() || editingBooking.patientName,
      patientRef: editPatientRef.trim() || editingBooking.patientRef,
      patientId: editPatientId.trim() || editingBooking.patientId,
      bookingDate: bookingDateIso,
      totalAmount: netBilledNum,
      netPayable: netBilledNum,
      paidAmount: paidAmountNum,
      dueAmount: dueAmountNum,
      paymentMethod: editPaymentMethod,
      referringDoctorName: editReferringDoctorName.trim() || editingBooking.referringDoctorName
    });

    setEditingBooking(null);
    setToastMsg(`Updated invoice ${editInvoiceNumber || editingBooking.invoiceNumber} successfully!`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Delete confirmed booking
  const handleConfirmDeleteBooking = () => {
    if (!deletingBooking) return;
    deleteBooking(deletingBooking.id);
    setToastMsg(`Deleted invoice ${deletingBooking.invoiceNumber} (${deletingBooking.patientName})`);
    setDeletingBooking(null);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Add new ledger record
  const handleCreateNewBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim()) return;

    const netBilledNum = Number(newNetBilled) || 0;
    const paidAmountNum = Number(newPaidAmount) || 0;
    const dueAmountNum = newDueAmount !== '' ? Number(newDueAmount) : Math.max(0, netBilledNum - paidAmountNum);
    const dateIso = newDate ? new Date(`${newDate}T12:00:00`).toISOString() : new Date().toISOString();
    const invNum = newInvoiceNumber.trim() || `INV-2026-0${Math.floor(1000 + Math.random() * 9000)}`;
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const patId = newPatientId.trim() || `PAT-${randomCode}`;
    const patRef = newPatientRef.trim() || `GC-2026-${randomCode}`;

    const newRec: TestBooking = {
      id: `BKG-${Math.floor(1000 + Math.random() * 9000)}`,
      invoiceNumber: invNum,
      patientId: patId,
      patientRef: patRef,
      patientName: newPatientName.trim(),
      patientAge: 35,
      patientGender: 'Male',
      mobile: '9800000000',
      bookingDate: dateIso,
      testIds: [],
      packageIds: [],
      totalAmount: netBilledNum,
      discountAmount: 0,
      discountPercent: 0,
      netPayable: netBilledNum,
      paidAmount: paidAmountNum,
      dueAmount: dueAmountNum,
      paymentMethod: newPaymentMethod,
      referringDoctorName: newReferringDoctorName.trim() || 'Self / Walk-in / OPD',
      status: 'REPORT_PUBLISHED'
    };

    updateBooking(newRec.id, newRec);
    setIsAddingBooking(false);
    setNewPatientName('');
    setNewInvoiceNumber('');
    setNewPatientRef('');
    setToastMsg(`Added new ledger entry: ${invNum}`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Print PDF (A4) with Prominent Total Amount Summary Box & Bold Table Footer
  const handlePrintA4 = () => {
    const dateRangeLabel = fromDate || toDate
      ? `Audit Range: ${fromDate || 'Start'} to ${toDate || 'Today'}`
      : `Audit Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}`;

    let reportHtml = '';

    if (selectedReportType === 'DAILY_COLLECTION') {
      reportHtml = `
        <!-- Prominent Total Amount Box in PDF (User Request) -->
        <div style="margin: 16px 0; padding: 14px 20px; background: #f8fafc; border: 2px solid #2563eb; border-radius: 12px; display: flex; justify-content: space-around; text-align: center;">
          <div style="flex: 1;">
            <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 0.5px;">Total Records</div>
            <div style="font-size: 19px; font-weight: 800; color: #0f172a; margin-top: 3px;">${filteredBookings.length} Invoices</div>
          </div>
          <div style="flex: 1; border-left: 1px solid #cbd5e1;">
            <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 0.5px;">Total Net Billed</div>
            <div style="font-size: 19px; font-weight: 800; color: #1e3a8a; margin-top: 3px;">₹${totalNetBilled.toLocaleString('en-IN')}</div>
          </div>
          <div style="flex: 1; border-left: 1px solid #cbd5e1;">
            <div style="font-size: 10px; text-transform: uppercase; color: #059669; font-weight: bold; letter-spacing: 0.5px;">Total Paid Amount</div>
            <div style="font-size: 19px; font-weight: 800; color: #059669; margin-top: 3px;">₹${totalPaidAmount.toLocaleString('en-IN')}</div>
          </div>
          <div style="flex: 1; border-left: 1px solid #cbd5e1;">
            <div style="font-size: 10px; text-transform: uppercase; color: #dc2626; font-weight: bold; letter-spacing: 0.5px;">Total Due Balance</div>
            <div style="font-size: 19px; font-weight: 800; color: #dc2626; margin-top: 3px;">₹${totalDueAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 8px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1; text-align: left;">
              <th style="padding: 8px 10px;">Invoice No</th>
              <th style="padding: 8px 10px;">Patient Ref / ID</th>
              <th style="padding: 8px 10px;">Patient Name</th>
              <th style="padding: 8px 10px;">Date & Time</th>
              <th style="padding: 8px 10px; text-align: right;">Net Billed (₹)</th>
              <th style="padding: 8px 10px; text-align: right;">Paid Amount (₹)</th>
              <th style="padding: 8px 10px; text-align: right;">Due (₹)</th>
              <th style="padding: 8px 10px;">Payment Method</th>
            </tr>
          </thead>
          <tbody>
            ${filteredBookings.map((b, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 7px 10px; font-family: monospace; font-weight: bold; color: #2563eb;">${escapeHtml(b.invoiceNumber)}</td>
                <td style="padding: 7px 10px; font-family: monospace; font-weight: bold; color: #1e40af;">${escapeHtml(b.patientRef)}</td>
                <td style="padding: 7px 10px; font-weight: bold; color: #0f172a;">${escapeHtml(b.patientName)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(new Date(b.bookingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }))}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold;">₹${b.netPayable.toLocaleString('en-IN')}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: #059669;">₹${b.paidAmount.toLocaleString('en-IN')}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: ${b.dueAmount > 0 ? '#dc2626' : '#64748b'};">₹${b.dueAmount.toLocaleString('en-IN')}</td>
                <td style="padding: 7px 10px; font-weight: 600;">${escapeHtml(b.paymentMethod)}</td>
              </tr>
            `).join('')}
          </tbody>
          <!-- Bold Total Summary Row at Bottom of Table in PDF -->
          <tfoot>
            <tr style="background: #e2e8f0; border-top: 2px solid #94a3b8; font-weight: bold; font-size: 11px;">
              <td colspan="4" style="padding: 10px; font-weight: 800; color: #0f172a; text-transform: uppercase;">TOTAL AUDIT SUMMARY (${filteredBookings.length} Invoices)</td>
              <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: 800; color: #1e3a8a;">₹${totalNetBilled.toLocaleString('en-IN')}</td>
              <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: 800; color: #059669;">₹${totalPaidAmount.toLocaleString('en-IN')}</td>
              <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: 800; color: #dc2626;">₹${totalDueAmount.toLocaleString('en-IN')}</td>
              <td style="padding: 10px; font-weight: bold; color: #64748b;">—</td>
            </tr>
          </tfoot>
        </table>
      `;
    } else if (selectedReportType === 'DOCTOR_REFERRAL') {
      const totalDocRev = doctors.reduce((sum, d) => sum + d.totalRevenueGenerated, 0);
      const totalPatientsRef = doctors.reduce((sum, d) => sum + d.totalReferredCount, 0);

      reportHtml = `
        <div style="margin: 16px 0; padding: 12px 20px; background: #f8fafc; border: 2px solid #2563eb; border-radius: 12px; display: flex; justify-content: space-around; text-align: center;">
          <div><div style="font-size: 10px; color: #64748b; font-weight: bold;">TOTAL REFERRAL DOCTORS</div><div style="font-size: 18px; font-weight: bold;">${doctors.length}</div></div>
          <div><div style="font-size: 10px; color: #64748b; font-weight: bold;">TOTAL REFERRED PATIENTS</div><div style="font-size: 18px; font-weight: bold; color: #2563eb;">${totalPatientsRef}</div></div>
          <div><div style="font-size: 10px; color: #64748b; font-weight: bold;">TOTAL REVENUE GENERATED</div><div style="font-size: 18px; font-weight: bold; color: #059669;">₹${totalDocRev.toLocaleString('en-IN')}</div></div>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; text-align: left;">Doctor Name</th>
              <th style="padding: 8px 10px; text-align: left;">Specialization</th>
              <th style="padding: 8px 10px; text-align: left;">Hospital / Clinic</th>
              <th style="padding: 8px 10px; text-align: center;">Patients Referred</th>
              <th style="padding: 8px 10px; text-align: right;">Revenue Generated (₹)</th>
              <th style="padding: 8px 10px; text-align: center;">Incentive %</th>
            </tr>
          </thead>
          <tbody>
            ${doctors.map((d, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 7px 10px; font-weight: bold; color: #0f172a;">${escapeHtml(d.name)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(d.specialization)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(d.hospital)}</td>
                <td style="padding: 7px 10px; text-align: center; font-family: monospace; font-weight: bold;">${escapeHtml(d.totalReferredCount)}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: #2563eb;">₹${d.totalRevenueGenerated.toLocaleString('en-IN')}</td>
                <td style="padding: 7px 10px; text-align: center; font-family: monospace; font-weight: bold; color: #059669;">${escapeHtml(d.commissionPercent)}%</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; border-top: 2px solid #94a3b8; font-weight: bold;">
              <td colspan="3" style="padding: 9px; text-transform: uppercase;">TOTAL REFERRAL SUMMARY</td>
              <td style="padding: 9px; text-align: center; font-family: monospace;">${totalPatientsRef}</td>
              <td style="padding: 9px; text-align: right; font-family: monospace; color: #059669;">₹${totalDocRev.toLocaleString('en-IN')}</td>
              <td style="padding: 9px; text-align: center;">—</td>
            </tr>
          </tfoot>
        </table>
      `;
    } else if (selectedReportType === 'TEST_VOLUME') {
      reportHtml = `
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; text-align: left;">Code</th>
              <th style="padding: 8px 10px; text-align: left;">Investigation Name</th>
              <th style="padding: 8px 10px; text-align: left;">Category</th>
              <th style="padding: 8px 10px; text-align: left;">Specimen Type</th>
              <th style="padding: 8px 10px; text-align: center;">TAT</th>
              <th style="padding: 8px 10px; text-align: right;">Standard Price (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${tests.map((t, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 7px 10px; font-family: monospace; font-weight: bold; color: #0f172a;">${escapeHtml(t.code)}</td>
                <td style="padding: 7px 10px; font-weight: bold; color: #0f172a;">${escapeHtml(t.name)}</td>
                <td style="padding: 7px 10px; color: #0f766e;">${escapeHtml(t.category)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(t.sampleType)} (${escapeHtml(t.containerType)})</td>
                <td style="padding: 7px 10px; text-align: center; font-family: monospace;">${escapeHtml(t.processingTimeMinutes)}m</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold;">₹${escapeHtml(t.price)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else {
      // PATIENT_REGISTRATION
      reportHtml = `
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; text-align: left;">Patient Ref / ID</th>
              <th style="padding: 8px 10px; text-align: left;">Patient Name</th>
              <th style="padding: 8px 10px; text-align: left;">Age / Gender</th>
              <th style="padding: 8px 10px; text-align: left;">Mobile & City</th>
              <th style="padding: 8px 10px; text-align: left;">Registration Date</th>
              <th style="padding: 8px 10px; text-align: right;">Outstanding Balance (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${patients.map((p, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 7px 10px; font-family: monospace; font-weight: bold; color: #2563eb;">${escapeHtml(p.refNumber)} &bull; ${escapeHtml(p.id)}</td>
                <td style="padding: 7px 10px; font-weight: bold; color: #0f172a;">${escapeHtml(p.name)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(p.age)} Yrs / ${escapeHtml(p.gender)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(p.mobile)} &bull; ${escapeHtml(p.city)}</td>
                <td style="padding: 7px 10px; color: #475569;">${escapeHtml(new Date(p.registrationDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }))}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: ${p.outstandingBalance > 0 ? '#dc2626' : '#059669'};">₹${escapeHtml(p.outstandingBalance || 0)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    const fullHtml = `
      <div style="max-width: 960px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #64748b;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 13px; font-weight: bold; color: #2563eb; text-transform: uppercase;">${escapeHtml(selectedReportType.replace(/_/g, ' '))} REPORT</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(dateRangeLabel)}</div>
          </div>
        </div>
        ${reportHtml}
        <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; text-align: center;">
          Confidential Laboratory Business Intelligence • LabCare Central LDMS Platform • Audited Record
        </div>
      </div>
    `;

    printIsolatedContent(fullHtml, { isThermal: false, title: `${selectedReportType}_Report` });
  };

  const handlePrintThermal = () => {
    const totalRev = filteredBookings.reduce((sum, b) => sum + b.netPayable, 0);
    const cash = filteredBookings.filter(b => b.paymentMethod === 'Cash').reduce((sum, b) => sum + b.paidAmount, 0);
    const upi = filteredBookings.filter(b => b.paymentMethod === 'UPI').reduce((sum, b) => sum + b.paidAmount, 0);
    const card = filteredBookings.filter(b => b.paymentMethod === 'Debit Card' || b.paymentMethod === 'Credit Card').reduce((sum, b) => sum + b.paidAmount, 0);
    const totalExp = expenses.reduce((sum, e) => sum + e.amount, 0);
    
    const html = generateDailySummaryThermal88mmHtml({
      totalRevenue: totalRev,
      totalPatients: patients.length,
      totalTests: filteredBookings.reduce((sum, b) => sum + b.testIds.length, 0),
      cashAmount: cash,
      upiAmount: upi,
      cardAmount: card,
      totalExpense: totalExp,
      netProfit: totalRev - totalExp
    }, settings);

    printIsolatedContent(html, { isThermal: true, title: `Daily_Summary_Thermal` });
  };

  const handlePrintIndividualBooking = (b: TestBooking) => {
    const foundPatient = patients.find(p => p.id === b.patientId || p.refNumber === b.patientRef);
    const targetPatient: Patient = foundPatient || {
      id: b.patientId || 'PAT-DEMO',
      refNumber: b.patientRef || 'GC-2026-REF',
      name: b.patientName,
      dob: '1995-01-01',
      age: b.patientAge || 30,
      gender: b.patientGender || 'Male',
      mobile: b.mobile || '9876543210',
      email: '',
      address: 'N/A',
      city: 'Kolkata',
      district: 'Kolkata',
      state: 'West Bengal',
      pincode: '700001',
      registrationDate: b.bookingDate,
      outstandingBalance: b.dueAmount,
      referringDoctorName: b.referringDoctorName || 'Self / General OPD',
      selectedTestIds: b.testIds || []
    };

    const patientWithBookingData: Patient = {
      ...targetPatient,
      selectedTestIds: (b.testIds && b.testIds.length > 0) ? b.testIds : (targetPatient.selectedTestIds || [])
    };

    const html = generateInvoiceA4Html(b, patientWithBookingData, settings, tests);
    printIsolatedContent(html, {
      isThermal: false,
      title: `${b.invoiceNumber}_${b.patientName.replace(/\s+/g, '_')}_Diagnostic_Catalog`
    });
  };

  const handleExportCSV = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportCurrentReport = () => {
    if (selectedReportType === 'DAILY_COLLECTION') {
      let csv = 'Invoice Number,Patient Ref,Patient ID,Patient Name,Date,Net Billed,Paid Amount,Due Amount,Payment Method\n';
      filteredBookings.forEach(b => {
        csv += `"${b.invoiceNumber}","${b.patientRef}","${b.patientId || ''}","${b.patientName}","${b.bookingDate}",${b.netPayable},${b.paidAmount},${b.dueAmount},"${b.paymentMethod}"\n`;
      });
      csv += `\n"TOTAL AUDIT SUMMARY","","","",${totalNetBilled},${totalPaidAmount},${totalDueAmount},""\n`;
      handleExportCSV('Daily_Collection_Report', csv);
    } else if (selectedReportType === 'DOCTOR_REFERRAL') {
      let csv = 'Doctor Name,Specialization,Hospital,Total Patients Referred,Revenue Generated (INR),Incentive (%)\n';
      doctors.forEach(d => {
        csv += `"${d.name}","${d.specialization}","${d.hospital}",${d.totalReferredCount},${d.totalRevenueGenerated},${d.commissionPercent}%\n`;
      });
      handleExportCSV('Doctor_Referral_Report', csv);
    } else if (selectedReportType === 'PATIENT_REGISTRATION') {
      let csv = 'Patient Ref,Patient ID,Patient Name,Age,Gender,Mobile,City,Outstanding Balance\n';
      patients.forEach(p => {
        csv += `"${p.refNumber}","${p.id}","${p.name}",${p.age},"${p.gender}","${p.mobile}","${p.city}",${p.outstandingBalance || 0}\n`;
      });
      handleExportCSV('Patient_Demographics_Report', csv);
    } else {
      let csv = 'Test Code,Test Name,Category,Department,Specimen,TAT (Mins),Price (INR)\n';
      tests.forEach(t => {
        csv += `"${t.code}","${t.name}","${t.category}","${t.department}","${t.sampleType}",${t.processingTimeMinutes},${t.price}\n`;
      });
      handleExportCSV('Diagnostic_Investigation_Report', csv);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-top duration-200">
          <CheckCircle className="w-4 h-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Comprehensive Laboratory Analytics & Export
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition cursor-pointer"
            title="Refresh Analytics & Ledger"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handlePrintThermal}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-semibold font-mono border border-slate-700 transition cursor-pointer"
            title="Print 88mm Daily Summary POS Receipt"
          >
            <Printer className="w-3.5 h-3.5 text-teal-400" />
            88mm Thermal
          </button>
          <button
            type="button"
            onClick={handlePrintA4}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            title="Print Report with Total Amount Summary to PDF / A4"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Report (A4)
          </button>
          <button
            onClick={exportCurrentReport}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV / Excel
          </button>
        </div>
      </div>

      {/* Report Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { id: 'DAILY_COLLECTION', label: 'Daily Collection & Financial Ledger' },
          { id: 'DOCTOR_REFERRAL', label: 'Doctor & Referral Performance' },
          { id: 'TEST_VOLUME', label: 'Diagnostic Investigation Frequency' },
          { id: 'PATIENT_REGISTRATION', label: 'Patient Demographics Register' }
        ].map((rep) => (
          <button
            key={rep.id}
            onClick={() => setSelectedReportType(rep.id)}
            className={`px-4 py-2 rounded-xl whitespace-nowrap transition cursor-pointer ${
              selectedReportType === rep.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {rep.label}
          </button>
        ))}
      </div>

      {/* Filter and Date Range Control Bar (User's From to To Calendar request) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search Invoice, Patient, Ref..."
            className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* From Date to To Date Calendar Filters (User Request) */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* From Date */}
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
              title="Filter from this date"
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

          {/* To Date */}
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
              title="Filter up to this date"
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

        {/* Add New Ledger Entry Button */}
        {selectedReportType === 'DAILY_COLLECTION' && (
          <button
            type="button"
            onClick={() => setIsAddingBooking(true)}
            className="flex items-center gap-1 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
            title="Add a manual ledger record / transaction"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Ledger Entry</span>
          </button>
        )}
      </div>

      {/* Live Financial Totals Banner (On-screen & in PDF) */}
      {selectedReportType === 'DAILY_COLLECTION' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Invoices Filtered</span>
            <div className="text-xl font-extrabold text-slate-900 mt-1">{filteredBookings.length}</div>
            <span className="text-[10px] text-slate-400">Total matched orders</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-xs">
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Total Net Billed</span>
            <div className="text-xl font-extrabold text-blue-900 font-mono mt-1">₹{totalNetBilled.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-blue-600">Total invoice value</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-xs">
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Total Paid (Collected)</span>
            <div className="text-xl font-extrabold text-emerald-800 font-mono mt-1">₹{totalPaidAmount.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-emerald-600">Settled collections</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-red-200 bg-red-50/20 shadow-xs">
            <span className="text-[10px] font-bold text-red-700 uppercase tracking-wider block">Total Due Balance</span>
            <div className="text-xl font-extrabold text-red-800 font-mono mt-1">₹{totalDueAmount.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-red-600">Unsettled receivables</span>
          </div>
        </div>
      )}

      {/* Render selected report preview */}
      <div ref={reportPreviewRef} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-slate-900">
              {selectedReportType.replace(/_/g, ' ')} Preview
            </h3>
            {/* Show entries dropdown for DAILY COLLECTION Preview */}
            {selectedReportType === 'DAILY_COLLECTION' && (
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs text-slate-700 outline-none focus:bg-white focus:border-blue-600 transition font-semibold cursor-pointer shadow-2xs"
                >
                  {[10, 20, 30, 40, 50, 100].map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
                <span className="font-medium text-slate-500 whitespace-nowrap">entries</span>
              </div>
            )}
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {fromDate || toDate ? `Showing: ${fromDate || 'Start'} to ${toDate || 'Today'}` : new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}
          </span>
        </div>

        <div className="overflow-x-auto">
          {selectedReportType === 'DAILY_COLLECTION' ? (
            <>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Patient Ref / ID</th>
                  <th className="py-3 px-4">Patient Demographics</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4 text-right">Net Billed (₹)</th>
                  <th className="py-3 px-4 text-right">Paid Amount (₹)</th>
                  <th className="py-3 px-4 text-right">Due (₹)</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No daily collection records found matching your date or search criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition">
                      {/* Column 1: Invoice No with 1-Click Copy */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-blue-700">{b.invoiceNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(b.invoiceNumber, 'Invoice No', `inv-${b.id}`)}
                            className={`p-1 rounded transition cursor-pointer flex items-center ${
                              copiedKey === `inv-${b.id}` 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : 'hover:bg-slate-200 text-slate-500'
                            }`}
                            title={`Copy Invoice No (${b.invoiceNumber})`}
                          >
                            {copiedKey === `inv-${b.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Column 2: Patient Ref / ID with 1-Click Copy (Dedicated Column as requested) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          {/* Patient Ref with Copy */}
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-900">{b.patientRef}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(b.patientRef, 'Patient Ref', `ref-${b.id}`)}
                              className={`p-0.5 rounded transition cursor-pointer flex items-center ${
                                copiedKey === `ref-${b.id}` 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : 'hover:bg-blue-100 text-blue-600'
                              }`}
                              title={`Copy Patient Ref (${b.patientRef})`}
                            >
                              {copiedKey === `ref-${b.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          {/* Patient ID with Copy */}
                          {b.patientId && (
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-[10px] text-slate-400">{b.patientId}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(b.patientId, 'Patient ID', `patid-${b.id}`)}
                                className="p-0.5 text-slate-300 hover:text-slate-600 rounded transition cursor-pointer"
                                title={`Copy Patient ID (${b.patientId})`}
                              >
                                <Copy className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Column 3: Patient Demographics */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{b.patientName}</span>
                        {b.referringDoctorName && (
                          <span className="text-[10px] text-slate-500 block truncate max-w-[180px]">
                            Dr: {b.referringDoctorName}
                          </span>
                        )}
                      </td>

                      {/* Column 4: Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 block">
                          {new Date(b.bookingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(b.bookingDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      {/* Column 5: Net Billed (₹) */}
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        ₹{b.netPayable.toLocaleString('en-IN')}
                      </td>

                      {/* Column 6: Paid Amount (₹) - Red Box Section in User Screenshot */}
                      <td className="py-3 px-4 text-right font-mono text-emerald-700 font-extrabold whitespace-nowrap">
                        <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                          ₹{b.paidAmount.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* Column 7: Due (₹) */}
                      <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                        {b.dueAmount > 0 ? (
                          <span className="text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded border border-red-200">
                            ₹{b.dueAmount.toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">₹0</span>
                        )}
                      </td>

                      {/* Column 8: Payment Method */}
                      <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] border border-slate-200">
                          {b.paymentMethod}
                        </span>
                      </td>

                      {/* Column 9: Actions (Print Individual, Edit & Delete - User Request) */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handlePrintIndividualBooking(b)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg border border-blue-200 transition cursor-pointer"
                            title="Print Individual Invoice & Diagnostic Test Catalog (A4 PDF)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditBooking(b)}
                            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg border border-amber-200 transition cursor-pointer"
                            title="Edit this invoice record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingBooking(b)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg border border-red-200 transition cursor-pointer"
                            title="Delete this invoice record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              {/* Bold Total Summary Row at Bottom of Table (User Request: Show Total Amount in PDF and Table) */}
              {filteredBookings.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 text-slate-900 font-extrabold border-t-2 border-slate-300">
                    <td colSpan={4} className="py-3 px-4 text-xs uppercase tracking-wide">
                      TOTAL SUMMARY ({filteredBookings.length} Invoices)
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-blue-900 font-black">
                      ₹{totalNetBilled.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-emerald-800 font-black">
                      ₹{totalPaidAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-red-700 font-black">
                      ₹{totalDueAmount.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2} className="py-3 px-4 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>

            {/* Pagination Footer */}
            <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div>
                {totalEntries > 0 ? (
                  <span>Showing <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of <strong>{totalEntries}</strong> entries</span>
                ) : (
                  <span>Showing 0 entries</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeCurrentPage <= 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => page === 1 || page === totalPages || Math.abs(page - safeCurrentPage) <= 2)
                    .map((page, idx, arr) => {
                      const prevPage = arr[idx - 1];
                      return (
                        <React.Fragment key={page}>
                          {prevPage && page - prevPage > 1 && (
                            <span className="px-1 text-slate-400">...</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setCurrentPage(page)}
                            className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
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
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            </>
          ) : selectedReportType === 'DOCTOR_REFERRAL' ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Doctor Name</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Hospital / Clinic</th>
                  <th className="py-3 px-4 text-center">Patients Referred</th>
                  <th className="py-3 px-4 text-right">Revenue Generated (₹)</th>
                  <th className="py-3 px-4 text-center">Incentive %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{d.name}</td>
                    <td className="py-3 px-4 text-slate-600">{d.specialization}</td>
                    <td className="py-3 px-4 text-slate-600">{d.hospital}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{d.totalReferredCount}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-700">₹{d.totalRevenueGenerated.toLocaleString()}</td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-emerald-700">{d.commissionPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : selectedReportType === 'PATIENT_REGISTRATION' ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Patient Ref / ID</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Age / Gender</th>
                  <th className="py-3 px-4">Mobile & City</th>
                  <th className="py-3 px-4">Registration Date</th>
                  <th className="py-3 px-4 text-right">Outstanding Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">
                      <div>{p.refNumber}</div>
                      <div className="text-[10px] text-slate-400">{p.id}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                    <td className="py-3 px-4 text-slate-600">{p.age} Yrs / {p.gender}</td>
                    <td className="py-3 px-4 text-slate-600">{p.mobile} &bull; {p.city}</td>
                    <td className="py-3 px-4 text-slate-600">{new Date(p.registrationDate).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span className={p.outstandingBalance > 0 ? 'text-red-600' : 'text-emerald-700'}>
                        ₹{p.outstandingBalance || 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Investigation Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Specimen Type</th>
                  <th className="py-3 px-4 text-center">TAT</th>
                  <th className="py-3 px-4 text-right">Standard Price (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tests.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{t.code}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{t.name}</td>
                    <td className="py-3 px-4 text-teal-800">{t.category}</td>
                    <td className="py-3 px-4 text-slate-700">{t.sampleType} ({t.containerType})</td>
                    <td className="py-3 px-4 text-center font-mono">{t.processingTimeMinutes}m</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">₹{t.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal 1: Edit Ledger Record Modal (Every thing is editable) */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 my-6 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setEditingBooking(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl flex items-center justify-center flex-shrink-0">
                <Edit2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Financial Ledger Record</h3>
                <p className="text-xs text-slate-500">Modify invoice details, amounts, patient reference and payments</p>
              </div>
            </div>

            <form onSubmit={handleSaveEditBooking} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Number *</label>
                  <input
                    type="text"
                    required
                    value={editInvoiceNumber}
                    onChange={(e) => setEditInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Date *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-sans outline-none focus:border-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Patient Name *</label>
                  <input
                    type="text"
                    required
                    value={editPatientName}
                    onChange={(e) => setEditPatientName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Ref *</label>
                  <input
                    type="text"
                    required
                    value={editPatientRef}
                    onChange={(e) => setEditPatientRef(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-blue-700 font-bold outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient ID</label>
                  <input
                    type="text"
                    value={editPatientId}
                    onChange={(e) => setEditPatientId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-700 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Net Billed (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editNetBilled}
                    onChange={(e) => setEditNetBilled(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid Amount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editPaidAmount}
                    onChange={(e) => setEditPaidAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-emerald-700 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editDueAmount}
                    onChange={(e) => setEditDueAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-red-600 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 outline-none focus:border-blue-600"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Referring Doctor</label>
                  <input
                    type="text"
                    value={editReferringDoctorName}
                    onChange={(e) => setEditReferringDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Rajesh Sharma, MD"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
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

      {/* Modal 2: Add New Ledger Entry Modal */}
      {isAddingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 my-6 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setIsAddingBooking(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center justify-center flex-shrink-0">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Add New Financial Ledger Entry</h3>
                <p className="text-xs text-slate-500">Record a new diagnostic payment or offline transaction</p>
              </div>
            </div>

            <form onSubmit={handleCreateNewBooking} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Number</label>
                  <input
                    type="text"
                    value={newInvoiceNumber}
                    onChange={(e) => setNewInvoiceNumber(e.target.value)}
                    placeholder="Auto-generated if blank (e.g. INV-2026-09060)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction Date *</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-sans outline-none focus:border-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    placeholder="Patient Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Ref</label>
                  <input
                    type="text"
                    value={newPatientRef}
                    onChange={(e) => setNewPatientRef(e.target.value)}
                    placeholder="Auto (GC-2026-XXXX)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-blue-700 font-bold outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient ID</label>
                  <input
                    type="text"
                    value={newPatientId}
                    onChange={(e) => setNewPatientId(e.target.value)}
                    placeholder="Auto (PAT-XXXX)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-700 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Net Billed (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newNetBilled}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setNewNetBilled(val);
                      if (val !== '' && newPaidAmount !== '') {
                        setNewDueAmount(Math.max(0, val - Number(newPaidAmount)));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid Amount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newPaidAmount}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setNewPaidAmount(val);
                      if (newNetBilled !== '' && val !== '') {
                        setNewDueAmount(Math.max(0, Number(newNetBilled) - val));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-emerald-700 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={newDueAmount}
                    onChange={(e) => setNewDueAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-red-600 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={newPaymentMethod}
                    onChange={(e) => setNewPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 outline-none focus:border-blue-600"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Referring Doctor</label>
                  <input
                    type="text"
                    value={newReferringDoctorName}
                    onChange={(e) => setNewReferringDoctorName(e.target.value)}
                    placeholder="e.g. Self / Walk-in / Dr. Sharma"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddingBooking(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                >
                  Create Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Delete Confirmation Modal */}
      {deletingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100 relative my-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Delete Ledger Record?</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Are you sure you want to permanently delete invoice <strong>{deletingBooking.invoiceNumber}</strong> for <strong>{deletingBooking.patientName}</strong>?
            </p>
            <div className="flex gap-2 justify-center mt-5">
              <button
                type="button"
                onClick={() => setDeletingBooking(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBooking}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
