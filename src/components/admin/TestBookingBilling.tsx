import React, { useState, useMemo, useEffect } from 'react';
import { useLab } from '../../context/LabContext';
import { TestBooking, PaymentMethod, Patient } from '../../types';
import { 
  Receipt, 
  Search, 
  Plus, 
  User, 
  CheckCircle, 
  CreditCard, 
  DollarSign, 
  Printer, 
  Trash2, 
  Tag, 
  AlertCircle,
  Clock,
  Sparkles,
  RotateCw,
  X,
  FileText,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PrintableInvoiceReceipt } from '../reports/PrintableInvoiceReceipt';
import { printIsolatedContent } from '../../utils/printUtils';
import { 
  generateInvoiceA4Html, 
  generateInvoiceThermal88mmHtml, 
  generatePatientA4Html,
  generateDuePaymentReceiptA4Html,
  generateDuePaymentReceiptThermal88mmHtml
} from '../../utils/printTemplates';
import { resolveDiagnosticTestItem } from '../../utils/testUtils';
import { ManualTestAdder } from '../common/ManualTestAdder';

interface TestBookingBillingProps {
  onNavigate?: (tab: string) => void;
}

export const TestBookingBilling: React.FC<TestBookingBillingProps> = () => {
  const { 
    patients, 
    tests, 
    packages, 
    doctors, 
    bookings, 
    createBooking, 
    payDueBalance,
    settings,
    refreshData 
  } = useLab();

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selected Booking for Modal Printing
  const [selectedBookingForPrint, setSelectedBookingForPrint] = useState<TestBooking | null>(null);

  // Ledger Pagination State
  const [ledgerPageSize, setLedgerPageSize] = useState<number>(10);
  const [ledgerCurrentPage, setLedgerCurrentPage] = useState<number>(1);

  const totalLedgerEntries = bookings.length;
  const totalLedgerPages = Math.ceil(totalLedgerEntries / ledgerPageSize) || 1;
  const ledgerStartIndex = (ledgerCurrentPage - 1) * ledgerPageSize;
  const ledgerEndIndex = Math.min(ledgerStartIndex + ledgerPageSize, totalLedgerEntries);
  const paginatedBookings = bookings.slice(ledgerStartIndex, ledgerEndIndex);

  // Due Balance Payment State
  const [duePaymentModalOpen, setDuePaymentModalOpen] = useState(false);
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

  // New Booking Form States
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [referringDoctorId, setReferringDoctorId] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<TestBooking | null>(null);

  // Auto-load patient if passed via session storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPatientId = sessionStorage.getItem('ldms_pos_selected_patient_id');
      if (savedPatientId) {
        const found = patients.find(p => p.id === savedPatientId);
        if (found) {
          handleSelectPatient(found);
        }
        sessionStorage.removeItem('ldms_pos_selected_patient_id');
      }
    }
  }, [patients]);

  // Search through patients by Name, Ref / ID, or Mobile number
  const searchedPatients = useMemo(() => {
    const q = patientSearchTerm.trim().toLowerCase();
    if (!q) return patients.slice(0, 10);
    return patients.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.refNumber.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.mobile.includes(q) ||
      (p.parentOrSpouseName && p.parentOrSpouseName.toLowerCase().includes(q))
    );
  }, [patients, patientSearchTerm]);

  const selectedPatient = useMemo(() => {
    return patients.find(p => p.id === selectedPatientId) || null;
  }, [patients, selectedPatientId]);

  // When patient is selected, fetch all data from Patient Management & Registration
  const handleSelectPatient = (p: Patient) => {
    setSelectedPatientId(p.id);
    setPatientSearchTerm(`${p.name} (${p.refNumber})`);
    setShowPatientDropdown(false);
    setReferringDoctorId(p.referringDoctorId || '');

    // Fetch tests from patient registration (Master Catalog & Manual Custom tests)
    if (p.selectedTestIds && p.selectedTestIds.length > 0) {
      setSelectedTestIds(p.selectedTestIds);
    } else if (p.selectedTestNames && p.selectedTestNames.length > 0) {
      const matched = p.selectedTestNames
        .map(name => resolveDiagnosticTestItem(name, tests).id)
        .filter(Boolean);
      setSelectedTestIds(matched);
    } else {
      setSelectedTestIds([]);
    }
    setSelectedPackageIds([]);
  };

  const handleOpenDuePaymentModal = (patient: Patient) => {
    setDueAmountToPay(patient.outstandingBalance || 0);
    setDuePaymentMethod('UPI');
    setDueNotes('');
    setDueError('');
    setDueSuccessData(null);
    setDuePaymentModalOpen(true);
  };

  const handleConfirmDuePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    setDueError('');

    if (dueAmountToPay <= 0) {
      setDueError('Please enter a valid payment amount greater than zero.');
      return;
    }

    const res = payDueBalance(selectedPatient.id, Number(dueAmountToPay), duePaymentMethod, dueNotes);
    if (!res.success) {
      setDueError(res.error || 'Failed to process due payment.');
    } else {
      setDueSuccessData({
        receiptNumber: res.receiptNumber || `RCP-2026-${Date.now().toString().slice(-5)}`,
        previousBalance: res.previousBalance ?? selectedPatient.outstandingBalance,
        newBalance: res.newBalance ?? 0,
        amountPaid: Number(dueAmountToPay),
        paymentMethod: duePaymentMethod
      });
    }
  };

  // Calculate Cart Subtotal (supports Master Catalog & Manual Custom tests)
  const testsSubtotal = selectedTestIds.reduce((sum, id) => {
    return sum + resolveDiagnosticTestItem(id, tests).price;
  }, 0);

  const packagesSubtotal = selectedPackageIds.reduce((sum, id) => {
    const p = packages.find(item => item.id === id);
    return sum + (p ? p.packagePrice : 0);
  }, 0);

  const grossTotal = testsSubtotal + packagesSubtotal;
  const discountAmount = Number(((grossTotal * discountPercent) / 100).toFixed(2));
  const netPayable = Math.max(0, grossTotal - discountAmount);
  const dueAmount = Math.max(0, netPayable - paidAmount);

  // Sync paidAmount with netPayable initially when cart total updates and paidAmount was equal to previous netPayable
  useEffect(() => {
    setPaidAmount(netPayable);
  }, [netPayable]);

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess(null);

    if (!selectedPatientId) {
      setBookingError('Please search and select a registered patient.');
      return;
    }

    if (selectedTestIds.length === 0 && selectedPackageIds.length === 0) {
      setBookingError('Please select at least one diagnostic test or package.');
      return;
    }

    const res = createBooking({
      patientId: selectedPatientId,
      testIds: selectedTestIds,
      packageIds: selectedPackageIds,
      discountAmount,
      discountPercent,
      paidAmount: Number(paidAmount),
      paymentMethod,
      referringDoctorId: referringDoctorId || undefined
    });

    if (!res.success || !res.booking) {
      setBookingError(res.error || 'Booking creation failed.');
    } else {
      setBookingSuccess(res.booking);
      // Reset form
      setSelectedTestIds([]);
      setSelectedPackageIds([]);
      setDiscountPercent(0);
      setPaidAmount(0);
    }
  };

  const toggleTestInCart = (id: string) => {
    setSelectedTestIds(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Billing Desk
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Bookings & Billing Desk"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert with Direct Print Actions */}
      {bookingSuccess && (
        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-emerald-900 animate-in fade-in shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-7 h-7 text-emerald-600 flex-shrink-0" />
            <div>
              <span className="font-bold text-sm block text-emerald-950">
                Invoice Generated: {bookingSuccess.invoiceNumber}
              </span>
              <span>
                Patient: <strong>{bookingSuccess.patientName}</strong> ({bookingSuccess.patientRef}) • Amount Paid: <strong>₹{bookingSuccess.paidAmount}</strong> via {bookingSuccess.paymentMethod}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const pat = patients.find(p => p.id === bookingSuccess.patientId) || selectedPatient;
                if (pat) {
                  printIsolatedContent(generateInvoiceA4Html(bookingSuccess, pat, settings, tests), { title: `${bookingSuccess.invoiceNumber} - Tax Invoice` });
                }
              }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A4 Invoice
            </button>
            <button
              type="button"
              onClick={() => {
                const pat = patients.find(p => p.id === bookingSuccess.patientId) || selectedPatient;
                if (pat) {
                  printIsolatedContent(generateInvoiceThermal88mmHtml(bookingSuccess, pat, settings, tests), { isThermal: true, title: `${bookingSuccess.invoiceNumber} - Thermal Slip` });
                }
              }}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl font-semibold shadow-xs flex items-center gap-1.5 transition font-mono border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5 text-teal-400" />
              88mm Thermal Print
            </button>
            <button
              type="button"
              onClick={() => setBookingSuccess(null)}
              className="px-3 py-2 bg-emerald-200/80 hover:bg-emerald-300 text-emerald-900 rounded-xl font-semibold transition"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* POS Billing Workflow Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Patient Search & Prescribed Investigations */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Step 1: Patient Search (By Name, Patient Ref / ID, or Mobile number) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <span>1. Patient Search & Demographics (Fetched from Patient Registration)</span>
              </h3>
              {selectedPatient && (
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                  ✓ Patient Record Loaded
                </span>
              )}
            </div>

            {/* Search Input: Name, Ref / ID, Mobile number */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={patientSearchTerm}
                onChange={(e) => {
                  setPatientSearchTerm(e.target.value);
                  setShowPatientDropdown(true);
                  if (!e.target.value) {
                    setSelectedPatientId('');
                    setSelectedTestIds([]);
                  }
                }}
                onFocus={() => setShowPatientDropdown(true)}
                placeholder="Search patient by Name, Patient Ref / ID (e.g. GC-2026-8812), or Mobile number..."
                className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none text-xs font-medium text-slate-800"
              />
              {patientSearchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setPatientSearchTerm('');
                    setSelectedPatientId('');
                    setSelectedTestIds([]);
                    setShowPatientDropdown(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/70 transition"
                  title="Clear patient search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Autocomplete Dropdown List */}
              {showPatientDropdown && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {searchedPatients.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">
                      No registered patient found matching "{patientSearchTerm}". Please register patient first under Patients.
                    </div>
                  ) : (
                    searchedPatients.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => handleSelectPatient(p)}
                        className={`p-3 hover:bg-blue-50/80 cursor-pointer transition flex items-center justify-between text-xs ${
                          selectedPatientId === p.id ? 'bg-blue-50 font-semibold' : ''
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{p.name}</span>
                            {p.parentOrSpouseName && (
                              <span className="text-[11px] text-blue-700 font-normal">
                                ({p.parentOrSpouseName})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            Ref: <strong className="text-blue-700">{p.refNumber}</strong> • {p.age} Yrs / {p.gender} • +91 {p.mobile}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Doctor: <strong className="text-slate-600">{p.referringDoctorName || 'Self / General OPD'}</strong> • City: {p.city || 'N/A'}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[10px] shadow-xs">
                            Load Demographics
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Fetched Patient Demographics Card */}
            {selectedPatient ? (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <strong className="text-slate-900 text-sm block">{selectedPatient.name}</strong>
                  {selectedPatient.parentOrSpouseName && (
                    <span className="text-[10px] text-blue-700 block font-medium">Rel: {selectedPatient.parentOrSpouseName}</span>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Ref / UHID</span>
                  <span className="font-mono font-bold text-blue-700 block">{selectedPatient.refNumber}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedPatient.id}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Mobile & Age/Sex</span>
                  <span className="font-mono font-semibold text-slate-800 block">+91 {selectedPatient.mobile}</span>
                  <span className="text-[11px] text-slate-600">{selectedPatient.age} Yrs / {selectedPatient.gender} • {selectedPatient.bloodGroup || 'Blood: N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Referring Clinician</span>
                  <strong className="text-blue-900 block font-semibold">{selectedPatient.referringDoctorName || 'Self / General OPD'}</strong>
                  {selectedPatient.outstandingBalance > 0 ? (
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                        Due: ₹{selectedPatient.outstandingBalance}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenDuePaymentModal(selectedPatient)}
                        className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-[10px] shadow-xs flex items-center gap-1 transition cursor-pointer"
                        title="Collect Due Balance Payment"
                      >
                        <CreditCard className="w-3 h-3" />
                        <span>Pay Due</span>
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-emerald-700 font-semibold mt-0.5 block">Balance: Clear</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-blue-50/50 border border-dashed border-blue-200 rounded-xl text-center text-xs text-blue-700">
                Type above to search patient by Name, Patient Ref / ID, or Mobile number to fetch patient data from Registration.
              </div>
            )}
          </div>

          {/* Step 2: Prescribed Diagnostic Investigations (Fetched from Patient Registration - Red Cross Sections Removed) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>2. Prescribed Diagnostic Investigations (Fetched from Registration)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Investigations automatically loaded from Diagnostic Investigation Master Catalog.
                </p>
              </div>

              {/* Quick Add More Tests Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !selectedTestIds.includes(id)) {
                      setSelectedTestIds(prev => [...prev, id]);
                    }
                    e.target.value = '';
                  }}
                  defaultValue=""
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 rounded-xl text-xs font-semibold outline-none transition cursor-pointer"
                >
                  <option value="" disabled>+ Add Extra Test from Catalog</option>
                  {tests.map(t => (
                    <option key={t.id} value={t.id} disabled={selectedTestIds.includes(t.id)}>
                      [{t.code}] {t.name} (₹{t.price})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* List of Investigations in Cart */}
            {selectedTestIds.length === 0 && selectedPackageIds.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                {selectedPatient ? (
                  <span>No tests were pre-selected for this patient. Use "+ Add Extra Test from Catalog" or add manually below.</span>
                ) : (
                  <span>Select a patient above to view their prescribed investigations and generate bill.</span>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {selectedTestIds.map(tId => {
                    const t = resolveDiagnosticTestItem(tId, tests);
                    return (
                      <div key={t.id} className="p-3 flex items-center justify-between hover:bg-slate-50/70 transition">
                        <div>
                          <div className="font-bold text-slate-900">{t.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            <span className="font-bold text-blue-700">[{t.code}]</span> • {t.category} • Specimen: {t.sampleType}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-900 text-sm">₹{t.price}</span>
                          <button
                            type="button"
                            onClick={() => toggleTestInCart(t.id)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                            title="Remove test"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-3">
              <ManualTestAdder
                accentColor="blue"
                onAddCustomTest={(customId) => setSelectedTestIds(prev => [...prev, customId])}
                placeholder="Manual Test Name (admin custom add)..."
              />
            </div>
          </div>

        </div>

        {/* Right Column: POS Cart Checkout Summary */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs h-fit space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-600" />
              Bill Calculation & Payment
            </h3>
            <span className="text-xs text-slate-400">
              {selectedTestIds.length + selectedPackageIds.length} items in cart
            </span>
          </div>

          {bookingError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{bookingError}</span>
            </div>
          )}

          {/* Outstanding Due Balance Card */}
          {selectedPatient && selectedPatient.outstandingBalance > 0 && (
            <div className="p-3 bg-red-50/80 border border-red-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-red-900 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                  <span>Pending Due Balance:</span>
                </span>
                <span className="font-mono font-bold text-red-700 text-sm">
                  ₹{selectedPatient.outstandingBalance.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleOpenDuePaymentModal(selectedPatient)}
                className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Pay Due Balance (₹{selectedPatient.outstandingBalance})</span>
              </button>
            </div>
          )}

          {/* Pricing calculations */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Gross Subtotal:</span>
              <span className="font-mono font-semibold text-slate-900">₹{grossTotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-600">Discount (%):</span>
              <div className="flex items-center gap-1 w-28">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={discountPercent}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDiscountPercent(val);
                    const newNet = grossTotal - (grossTotal * val) / 100;
                    setPaidAmount(newNet);
                  }}
                  className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-right font-mono outline-none"
                />
                <span className="text-slate-400">%</span>
              </div>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount Savings:</span>
                <span className="font-mono">- ₹{discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between font-bold text-base text-slate-900 border-t border-slate-200 pt-2">
              <span>Net Payable:</span>
              <span className="font-mono text-blue-700">₹{netPayable.toFixed(2)}</span>
            </div>

            {/* Advance / Paid collection */}
            <div className="border-t border-slate-100 pt-2 space-y-2">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Amount Collecting (₹) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={netPayable}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setPaidAmount(netPayable)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 font-bold hover:underline"
                  >
                    Full Pay
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
                >
                  <option value="UPI">UPI / QR Code Scan</option>
                  <option value="Cash">Cash Currency</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Bank Transfer">NEFT / Bank Transfer</option>
                </select>
              </div>

              {dueAmount > 0 && (
                <div className="p-2 bg-red-50 border border-red-200 rounded-xl text-xs flex justify-between font-bold text-red-700">
                  <span>Balance Due:</span>
                  <span className="font-mono">₹{dueAmount.toFixed(2)}</span>
                </div>
              )}
            </div>

          </div>

          <button
            type="button"
            onClick={handleCreateBooking}
            disabled={(selectedTestIds.length === 0 && selectedPackageIds.length === 0) || !selectedPatientId}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Generate Invoice & Barcode</span>
          </button>

        </div>

      </div>

      {/* Invoice Ledger & Recent Encounters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            Recent Diagnostic Invoices & Bookings Ledger
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              Total bookings: {bookings.length}
            </span>
            {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
              <select
                value={ledgerPageSize}
                onChange={(e) => {
                  setLedgerPageSize(Number(e.target.value));
                  setLedgerCurrentPage(1);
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Patient Name & Ref</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Net Billed</th>
                <th className="py-3 px-4 text-right">Collected (Method)</th>
                <th className="py-3 px-4 text-right">Due Balance</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No diagnostic invoice records found.
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-mono font-bold text-blue-700">
                    {b.invoiceNumber}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{b.patientName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{b.patientRef}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {new Date(b.bookingDate).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                    ₹{b.netPayable}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                    ₹{b.paidAmount} <span className="text-[10px] text-slate-400 block font-sans">{b.paymentMethod}</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {(() => {
                      const patientRecord = patients.find(p => p.id === b.patientId || p.refNumber === b.patientRef);
                      const isDuePending = b.dueAmount > 0 && (!patientRecord || patientRecord.outstandingBalance > 0);

                      return isDuePending ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-bold text-red-600">₹{b.dueAmount}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (patientRecord) {
                                handleOpenDuePaymentModal(patientRecord);
                              }
                            }}
                            className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold shadow-xs cursor-pointer transition"
                            title="Pay Due Balance"
                          >
                            Pay
                          </button>
                        </div>
                      ) : (
                        <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px]">
                          Paid
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {b.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => setSelectedBookingForPrint(b)}
                      className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition"
                      title="Print A4 / Thermal Receipt"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalLedgerEntries > 0 ? (
              <span>
                Showing <strong className="font-semibold text-slate-900">{ledgerStartIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{ledgerEndIndex}</strong> of <strong className="font-semibold text-slate-900">{totalLedgerEntries}</strong> entries
              </span>
            ) : (
              <span>Showing 0 entries</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={ledgerCurrentPage <= 1}
              onClick={() => setLedgerCurrentPage(prev => Math.max(1, prev - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalLedgerPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalLedgerPages || Math.abs(p - ledgerCurrentPage) <= 1)
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <React.Fragment key={page}>
                      {prev && page - prev > 1 && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setLedgerCurrentPage(page)}
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
                          ledgerCurrentPage === page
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
              disabled={ledgerCurrentPage >= totalLedgerPages}
              onClick={() => setLedgerCurrentPage(prev => Math.min(totalLedgerPages, prev + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Invoice Printable Receipt Modal */}
      {selectedBookingForPrint && (
        <PrintableInvoiceReceipt
          booking={selectedBookingForPrint}
          settings={settings}
          tests={tests}
          packages={packages}
          onClose={() => setSelectedBookingForPrint(null)}
        />
      )}

      {/* Due Balance Payment & Settlement Modal */}
      {duePaymentModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 sm:p-7 relative border border-slate-100 my-8">
            <button
              onClick={() => {
                setDuePaymentModalOpen(false);
                setDueSuccessData(null);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 border-b border-slate-200 pb-3">
              <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider block">
                Outstanding Balance Settlement
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                Due Balance Payment Desk
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Collect and record pending due payment, settle accounts, and generate official receipt.
              </p>
            </div>

            {dueSuccessData ? (
              <div className="space-y-4 py-2 text-xs">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-950">
                  <CheckCircle className="w-7 h-7 text-emerald-600 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-sm block">
                      Payment Received: {dueSuccessData.receiptNumber}
                    </span>
                    <span className="text-emerald-800">
                      Collected <strong>₹{dueSuccessData.amountPaid}</strong> via {dueSuccessData.paymentMethod} from {selectedPatient.name}. Remaining Due: <strong>₹{dueSuccessData.newBalance}</strong>.
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateDuePaymentReceiptA4Html({
                      receiptNumber: dueSuccessData.receiptNumber,
                      patient: selectedPatient,
                      amountPaid: dueSuccessData.amountPaid,
                      previousBalance: dueSuccessData.previousBalance,
                      newBalance: dueSuccessData.newBalance,
                      paymentMethod: dueSuccessData.paymentMethod
                    }, settings), { title: `${dueSuccessData.receiptNumber} - Due Clearance Receipt` })}
                    className="p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print A4 Due Receipt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => printIsolatedContent(generateDuePaymentReceiptThermal88mmHtml({
                      receiptNumber: dueSuccessData.receiptNumber,
                      patient: selectedPatient,
                      amountPaid: dueSuccessData.amountPaid,
                      previousBalance: dueSuccessData.previousBalance,
                      newBalance: dueSuccessData.newBalance,
                      paymentMethod: dueSuccessData.paymentMethod
                    }, settings), { isThermal: true, title: `${dueSuccessData.receiptNumber} - Thermal Slip` })}
                    className="p-3 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl font-semibold shadow-xs flex items-center justify-center gap-1.5 transition font-mono border border-slate-700"
                  >
                    <Printer className="w-4 h-4 text-teal-400" />
                    <span>88mm Thermal POS</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDuePaymentModalOpen(false);
                      setDueSuccessData(null);
                    }}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmDuePayment} className="space-y-4 text-xs">
                {/* Patient Summary */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">{selectedPatient.name}</span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Ref: <strong className="text-blue-700">{selectedPatient.refNumber}</strong> • +91 {selectedPatient.mobile}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Current Due</span>
                    <span className="font-mono font-bold text-red-600 text-base">₹{selectedPatient.outstandingBalance.toFixed(2)}</span>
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
                        max={selectedPatient.outstandingBalance}
                        value={dueAmountToPay}
                        onChange={(e) => setDueAmountToPay(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 outline-none text-sm"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setDueAmountToPay(selectedPatient.outstandingBalance)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 font-bold hover:underline"
                      >
                        Full Due (₹{selectedPatient.outstandingBalance})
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
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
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
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between font-mono">
                    <span className="text-slate-600">Remaining Due After Payment:</span>
                    <strong className="text-slate-900 text-sm">
                      ₹{Math.max(0, selectedPatient.outstandingBalance - dueAmountToPay).toFixed(2)}
                    </strong>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDuePaymentModalOpen(false)}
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

    </div>
  );
};
