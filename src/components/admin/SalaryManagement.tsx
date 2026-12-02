import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { StaffMember, PaymentMethod, BulkSalaryDisbursementVoucher, BulkSalaryDisbursementStaffItem } from '../../types';
import { DEFAULT_STAFF_SIGNATURES } from '../../data/mockData';
import { copyToClipboard } from '../../utils/clipboardUtils';
import { printIsolatedContent } from '../../utils/printUtils';
import { escapeHtml, sanitizeUrl } from '../../utils/security';
import { 
  DollarSign, 
  Search, 
  Calendar, 
  X, 
  Check, 
  Copy, 
  Printer, 
  Download, 
  Edit3, 
  Building2, 
  User, 
  CheckCircle2, 
  RotateCw, 
  Wallet, 
  BadgePercent, 
  TrendingUp, 
  Receipt, 
  Send, 
  Zap, 
  CheckSquare, 
  Square,
  FileCheck,
  Eye,
  Trash2,
  AlertCircle,
  AlertTriangle,
  History,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface BulkPaymentRecord {
  staff: StaffMember;
  gross: number;
  pf: number;
  pt: number;
  tds: number;
  other: number;
  totalDeductions: number;
  netSalary: number;
  subVoucher: string;
}

interface BulkPaymentConfirmationData {
  masterReference: string;
  disbursementDate: string;
  payrollMonth: string;
  paymentMethod: PaymentMethod;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  paidStaff: BulkPaymentRecord[];
}

export const SalaryManagement: React.FC = () => {
  const { 
    staff, 
    updateStaffMember, 
    addExpense, 
    expenses, 
    bulkSalaryVouchers, 
    addBulkSalaryVoucher, 
    deleteBulkSalaryVoucher, 
    settings, 
    refreshData 
  } = useLab();

  // Signatures for official payroll vouchers and PDF registers
  const superAdminMember = staff.find(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN');
  const superAdminSig = superAdminMember?.signatureUrl || DEFAULT_STAFF_SIGNATURES.SUPER_ADMIN;

  const accountantMember = staff.find(s => s.role === 'ACCOUNTANT');
  const accountantSig = accountantMember?.signatureUrl || DEFAULT_STAFF_SIGNATURES.ACCOUNTANT;

  // Search & Filter state for Staff Roster
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search & Filter state for Bulk Salary Payment Confirmation Vouchers (User Request)
  const [voucherSearchQuery, setVoucherSearchQuery] = useState('');
  const [voucherFromDate, setVoucherFromDate] = useState('');
  const [voucherToDate, setVoucherToDate] = useState('');
  const [voucherMonth, setVoucherMonth] = useState('ALL');

  // Modals & Action States
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [editSalaryMonthly, setEditSalaryMonthly] = useState<number | ''>('');
  const [editDeductionPf, setEditDeductionPf] = useState<number | ''>('');
  const [editDeductionPt, setEditDeductionPt] = useState<number | ''>('');
  const [editDeductionTds, setEditDeductionTds] = useState<number | ''>('');
  const [editDeductionOther, setEditDeductionOther] = useState<number | ''>('');
  const [editBankName, setEditBankName] = useState('');
  const [editBankAccountNumber, setEditBankAccountNumber] = useState('');
  const [editBankIfsc, setEditBankIfsc] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editDepartment, setEditDepartment] = useState('');

  // Single Disburse Salary modal
  const [disburseStaff, setDisburseStaff] = useState<StaffMember | null>(null);
  const [disbursePaymentMethod, setDisbursePaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [disburseReference, setDisburseReference] = useState('');
  const [disburseDate, setDisburseDate] = useState(() => new Date().toISOString().split('T')[0]);

  // One-Time Bulk Payment Window for All Active Staff (Excludes deactive staff)
  const [bulkPaymentModalOpen, setBulkPaymentModalOpen] = useState(false);
  const [selectedBulkStaffIds, setSelectedBulkStaffIds] = useState<string[]>([]);
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [bulkBatchRef, setBulkBatchRef] = useState('');
  const [bulkDate, setBulkDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Post-Bulk Payout Confirmation Modal with Landscape PDF generator
  const [bulkConfirmationModalOpen, setBulkConfirmationModalOpen] = useState(false);
  const [bulkConfirmationData, setBulkConfirmationData] = useState<BulkPaymentConfirmationData | null>(null);

  // View Historical Voucher Modal
  const [viewingVoucher, setViewingVoucher] = useState<BulkSalaryDisbursementVoucher | null>(null);

  // Copy & Toast state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopy = async (text: string, key: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedKey(key);
      showToast(`Copied: "${text}"`);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData();
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Salary & Payroll database synchronized!');
    }, 600);
  };

  // Helper to resolve staff deductions & taxes
  const getStaffDeductions = (m: StaffMember) => {
    const gross = m.salaryMonthly || 0;
    const pf = m.deductionPf !== undefined ? m.deductionPf : (gross > 25000 ? Math.round(gross * 0.12 * 0.5) : 0);
    const pt = m.deductionPt !== undefined ? m.deductionPt : (gross > 15000 ? 200 : 0);
    const tds = m.deductionTds !== undefined ? m.deductionTds : 0;
    const other = m.deductionOther !== undefined ? m.deductionOther : 0;
    const totalDeductions = m.totalDeductions !== undefined ? m.totalDeductions : (pf + pt + tds + other);
    const netSalary = m.netSalaryMonthly !== undefined ? m.netSalaryMonthly : Math.max(0, gross - totalDeductions);
    return { pf, pt, tds, other, totalDeductions, netSalary };
  };

  // Active staff only (User requirement: when staff deactive do not show at Salary Management section)
  const allActiveStaff = useMemo(() => {
    return staff.filter(m => m.active !== false);
  }, [staff]);

  // Distinct departments among active staff
  const departments = useMemo(() => {
    const depts = new Set<string>();
    allActiveStaff.forEach(s => {
      if (s.department) depts.add(s.department);
    });
    return Array.from(depts);
  }, [allActiveStaff]);

  // Track already paid staff members for the selected payroll month (User Request: Prevent 2nd time payment for same staff / admin)
  const alreadyPaidStaffIds = useMemo(() => {
    const paidSet = new Set<string>();
    
    // 1. From recorded bulk vouchers
    bulkSalaryVouchers.forEach(v => {
      if (v.payrollMonth === selectedMonth) {
        v.paidStaff.forEach(p => {
          paidSet.add(p.staffId);
        });
      }
    });

    // 2. From recorded salary expenses
    expenses.forEach(exp => {
      if (exp.category === 'Staff Salary' && exp.title.includes(`[${selectedMonth}]`)) {
        const match = allActiveStaff.find(s => 
          (s.employeeId && exp.title.includes(s.employeeId)) || 
          (s.name && exp.vendorName === s.name)
        );
        if (match) {
          paidSet.add(match.id);
        }
      }
    });

    return paidSet;
  }, [bulkSalaryVouchers, expenses, selectedMonth, allActiveStaff]);

  // Unpaid active staff for the selected month
  const unpaidActiveStaff = useMemo(() => {
    return allActiveStaff.filter(s => !alreadyPaidStaffIds.has(s.id));
  }, [allActiveStaff, alreadyPaidStaffIds]);

  // Distinct months present in Bulk Salary Vouchers
  const distinctVoucherMonths = useMemo(() => {
    const months = new Set<string>();
    bulkSalaryVouchers.forEach(v => {
      if (v.payrollMonth) months.add(v.payrollMonth);
    });
    return Array.from(months).sort().reverse();
  }, [bulkSalaryVouchers]);

  // Filtered staff roster (strictly excluding deactivated staff)
  const filteredStaff = useMemo(() => {
    return allActiveStaff.filter(m => {
      if (selectedDept !== 'ALL' && m.department !== selectedDept) return false;
      if (selectedRole !== 'ALL' && m.role !== selectedRole) return false;

      if (fromDate) {
        if (m.joiningDate && m.joiningDate < fromDate) return false;
      }
      if (toDate) {
        if (m.joiningDate && m.joiningDate > toDate) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = m.name?.toLowerCase().includes(q);
        const matchesEmpId = m.employeeId?.toLowerCase().includes(q);
        const matchesParents = m.parentsName?.toLowerCase().includes(q);
        const matchesDesignation = m.designation?.toLowerCase().includes(q);
        const matchesDept = m.department?.toLowerCase().includes(q);
        const matchesMobile = m.mobile?.includes(q) || m.altMobile?.includes(q);
        const matchesNationalId = m.nationalId?.toLowerCase().includes(q);
        const matchesBankName = m.bankName?.toLowerCase().includes(q);
        const matchesBankAcc = m.bankAccountNumber?.toLowerCase().includes(q);
        const matchesIfsc = m.bankIfsc?.toLowerCase().includes(q);
        const matchesAddress = m.address?.toLowerCase().includes(q) || m.city?.toLowerCase().includes(q);

        return (
          matchesName ||
          matchesEmpId ||
          matchesParents ||
          matchesDesignation ||
          matchesDept ||
          matchesMobile ||
          matchesNationalId ||
          matchesBankName ||
          matchesBankAcc ||
          matchesIfsc ||
          matchesAddress
        );
      }

      return true;
    });
  }, [allActiveStaff, selectedDept, selectedRole, fromDate, toDate, searchQuery]);

  // Pagination calculations for Staff Payroll & Bank Remittance Directory
  const totalEntries = filteredStaff.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedStaff = filteredStaff.slice(startIndex, endIndex);

  // Filtered Bulk Salary Payment Confirmation Vouchers (User Request)
  const filteredVouchers = useMemo(() => {
    return bulkSalaryVouchers.filter(v => {
      // Month filter
      if (voucherMonth !== 'ALL' && v.payrollMonth !== voucherMonth) return false;

      // Calendar range filter against disbursementDate
      if (voucherFromDate && v.disbursementDate < voucherFromDate) return false;
      if (voucherToDate && v.disbursementDate > voucherToDate) return false;

      // Search query filter (matches Reference, UTR, Voucher No, Month, Disbursed By, Staff name, payment method)
      if (voucherSearchQuery.trim()) {
        const q = voucherSearchQuery.toLowerCase().trim();
        const matchesRef = v.masterReference.toLowerCase().includes(q);
        const matchesDate = v.disbursementDate.includes(q);
        const matchesMonth = v.payrollMonth.toLowerCase().includes(q);
        const matchesMethod = v.paymentMethod.toLowerCase().includes(q);
        const matchesRecorder = v.recordedBy.toLowerCase().includes(q);
        const matchesStaff = v.paidStaff.some(p => 
          p.name.toLowerCase().includes(q) || 
          p.employeeId.toLowerCase().includes(q) || 
          p.subVoucher.toLowerCase().includes(q)
        );

        return matchesRef || matchesDate || matchesMonth || matchesMethod || matchesRecorder || matchesStaff;
      }

      return true;
    });
  }, [bulkSalaryVouchers, voucherMonth, voucherFromDate, voucherToDate, voucherSearchQuery]);

  // Financial summary metrics (strictly active personnel)
  const totalMonthlyPayroll = useMemo(() => {
    return filteredStaff.reduce((sum, s) => sum + (s.salaryMonthly || 0), 0);
  }, [filteredStaff]);

  const totalMonthlyDeductions = useMemo(() => {
    return filteredStaff.reduce((sum, s) => {
      const { totalDeductions } = getStaffDeductions(s);
      return sum + totalDeductions;
    }, 0);
  }, [filteredStaff]);

  const totalMonthlyNetSalary = useMemo(() => {
    return filteredStaff.reduce((sum, s) => {
      const { netSalary } = getStaffDeductions(s);
      return sum + netSalary;
    }, 0);
  }, [filteredStaff]);

  const avgMonthlySalary = useMemo(() => {
    return filteredStaff.length > 0 ? Math.round(totalMonthlyPayroll / filteredStaff.length) : 0;
  }, [totalMonthlyPayroll, filteredStaff.length]);

  const annualPayrollBudget = totalMonthlyPayroll * 12;

  // Open Edit Salary & Deductions Modal
  const openEditSalaryModal = (s: StaffMember) => {
    const d = getStaffDeductions(s);
    setEditingStaff(s);
    setEditSalaryMonthly(s.salaryMonthly ?? '');
    setEditDeductionPf(s.deductionPf ?? d.pf);
    setEditDeductionPt(s.deductionPt ?? d.pt);
    setEditDeductionTds(s.deductionTds ?? d.tds);
    setEditDeductionOther(s.deductionOther ?? d.other);
    setEditBankName(s.bankName ?? '');
    setEditBankAccountNumber(s.bankAccountNumber ?? '');
    setEditBankIfsc(s.bankIfsc ?? '');
    setEditDesignation(s.designation ?? '');
    setEditDepartment(s.department ?? '');
  };

  const handleSaveEditSalary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    const numSalary = Number(editSalaryMonthly) || 0;
    const numPf = Number(editDeductionPf) || 0;
    const numPt = Number(editDeductionPt) || 0;
    const numTds = Number(editDeductionTds) || 0;
    const numOther = Number(editDeductionOther) || 0;
    const totalDeductions = numPf + numPt + numTds + numOther;
    const netSalaryMonthly = Math.max(0, numSalary - totalDeductions);

    updateStaffMember(editingStaff.id, {
      salaryMonthly: numSalary,
      deductionPf: numPf,
      deductionPt: numPt,
      deductionTds: numTds,
      deductionOther: numOther,
      totalDeductions,
      netSalaryMonthly,
      bankName: editBankName.trim(),
      bankAccountNumber: editBankAccountNumber.trim(),
      bankIfsc: editBankIfsc.trim().toUpperCase(),
      designation: editDesignation.trim(),
      department: editDepartment.trim()
    });

    showToast(`Salary & Deductions updated for ${editingStaff.name}!`);
    setEditingStaff(null);
  };

  // Open Single Disburse Salary Modal
  const openDisburseModal = (s: StaffMember) => {
    if (alreadyPaidStaffIds.has(s.id)) {
      showToast(`Restricted: ${s.name} has already received salary for ${selectedMonth}. Second payment is blocked.`);
      return;
    }
    setDisburseStaff(s);
    setDisbursePaymentMethod('Bank Transfer');
    setDisburseReference(`SAL-${s.employeeId}-${selectedMonth.replace('-', '')}`);
    setDisburseDate(new Date().toISOString().split('T')[0]);
  };

  const handleConfirmDisbursement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseStaff) return;

    if (alreadyPaidStaffIds.has(disburseStaff.id)) {
      showToast(`Second-time payment is restricted for ${disburseStaff.name} in ${selectedMonth}.`);
      setDisburseStaff(null);
      return;
    }

    const { netSalary, totalDeductions } = getStaffDeductions(disburseStaff);
    const grossSalary = disburseStaff.salaryMonthly || 0;

    addExpense({
      date: disburseDate,
      category: 'Staff Salary',
      title: `Salary Disbursed - ${disburseStaff.name} (${disburseStaff.employeeId}) [${selectedMonth}] (Gross: ₹${grossSalary.toLocaleString('en-IN')}, Deductions: ₹${totalDeductions.toLocaleString('en-IN')})`,
      amount: netSalary,
      paymentMethod: disbursePaymentMethod,
      vendorName: disburseStaff.name,
      billNumber: disburseReference || `UTR-${Date.now().toString().slice(-8)}`,
      recordedBy: 'Super Admin (Payroll Desk)'
    });

    showToast(`₹${netSalary.toLocaleString('en-IN')} net salary disbursed for ${disburseStaff.name} and recorded in Accounts Ledger!`);
    setDisburseStaff(null);
  };

  // Open One-Time Bulk Payment Modal for All Active Staff (Excludes deactive staff and pre-selects unpaid staff)
  const openBulkPaymentModal = () => {
    const unpaid = allActiveStaff.filter(s => !alreadyPaidStaffIds.has(s.id));
    setSelectedBulkStaffIds(unpaid.map(s => s.id));
    setBulkPaymentMethod('Bank Transfer');
    setBulkBatchRef(`UTR-SAL-${selectedMonth.replace('-', '')}-${Date.now().toString().slice(-6)}`);
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkPaymentModalOpen(true);
  };

  // Toggle selection for bulk payment (Only for eligible unpaid staff)
  const toggleSelectAllBulk = () => {
    const eligibleUnpaid = allActiveStaff.filter(s => !alreadyPaidStaffIds.has(s.id));
    if (selectedBulkStaffIds.length === eligibleUnpaid.length) {
      setSelectedBulkStaffIds([]);
    } else {
      setSelectedBulkStaffIds(eligibleUnpaid.map(s => s.id));
    }
  };

  const toggleSelectOneBulk = (id: string) => {
    if (alreadyPaidStaffIds.has(id)) {
      // Restricted! Staff member has already received salary for this month
      showToast('Second payment restricted: Personnel already received salary for this month.');
      return;
    }
    setSelectedBulkStaffIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Selected eligible staff for bulk payment (strictly excludes already paid staff to prevent 2nd time payment)
  const selectedBulkStaffList = useMemo(() => {
    return allActiveStaff.filter(s => selectedBulkStaffIds.includes(s.id) && !alreadyPaidStaffIds.has(s.id));
  }, [allActiveStaff, selectedBulkStaffIds, alreadyPaidStaffIds]);

  const bulkCalculations = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let net = 0;

    selectedBulkStaffList.forEach(s => {
      const d = getStaffDeductions(s);
      gross += (s.salaryMonthly || 0);
      deductions += d.totalDeductions;
      net += d.netSalary;
    });

    return { gross, deductions, net };
  }, [selectedBulkStaffList]);

  // Execute One-Time Bulk Payment & Record into Bulk Salary Vouchers & Accounts Ledger
  const handleConfirmBulkDisbursement = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBulkStaffList.length === 0) {
      showToast('Restricted: All selected staff or admin have already received payment for this month.');
      return;
    }

    const masterRef = bulkBatchRef.trim() || `UTR-SAL-${selectedMonth.replace('-', '')}-${Date.now().toString().slice(-6)}`;
    
    let batchTotalGross = 0;
    let batchTotalDeductions = 0;
    let batchTotalNet = 0;

    const paidStaffList: BulkSalaryDisbursementStaffItem[] = selectedBulkStaffList.map((m, index) => {
      const { pf, pt, tds, other, totalDeductions, netSalary } = getStaffDeductions(m);
      const gross = m.salaryMonthly || 0;
      const subVoucher = `${masterRef}-${String(index + 1).padStart(2, '0')}`;

      batchTotalGross += gross;
      batchTotalDeductions += totalDeductions;
      batchTotalNet += netSalary;

      // Add expense record in accounts ledger
      addExpense({
        date: bulkDate,
        category: 'Staff Salary',
        title: `Bulk Monthly Salary - ${m.name} (${m.employeeId}) [${selectedMonth}] (Gross: ₹${gross.toLocaleString('en-IN')}, Deductions: ₹${totalDeductions.toLocaleString('en-IN')})`,
        amount: netSalary,
        paymentMethod: bulkPaymentMethod,
        vendorName: m.name,
        billNumber: subVoucher,
        recordedBy: 'Super Admin (Bulk Payroll Engine)'
      });

      return {
        staffId: m.id,
        employeeId: m.employeeId,
        name: m.name,
        role: m.role,
        designation: m.designation,
        department: m.department,
        parentsName: m.parentsName,
        photoUrl: m.photoUrl,
        bankName: m.bankName,
        bankAccountNumber: m.bankAccountNumber,
        bankIfsc: m.bankIfsc,
        gross,
        pf,
        pt,
        tds,
        other,
        totalDeductions,
        netSalary,
        subVoucher
      };
    });

    // Save official voucher into persistent context & localStorage
    addBulkSalaryVoucher({
      masterReference: masterRef,
      disbursementDate: bulkDate,
      payrollMonth: selectedMonth,
      paymentMethod: bulkPaymentMethod,
      totalGross: batchTotalGross,
      totalDeductions: batchTotalDeductions,
      totalNet: batchTotalNet,
      beneficiariesCount: paidStaffList.length,
      recordedBy: 'Super Admin (Bulk Payroll Engine)',
      status: 'SETTLED',
      paidStaff: paidStaffList
    });

    const confirmationData: BulkPaymentConfirmationData = {
      masterReference: masterRef,
      disbursementDate: bulkDate,
      payrollMonth: selectedMonth,
      paymentMethod: bulkPaymentMethod,
      totalGross: batchTotalGross,
      totalDeductions: batchTotalDeductions,
      totalNet: batchTotalNet,
      paidStaff: selectedBulkStaffList.map((m, index) => {
        const p = paidStaffList[index];
        return {
          staff: m,
          gross: p.gross,
          pf: p.pf,
          pt: p.pt,
          tds: p.tds,
          other: p.other,
          totalDeductions: p.totalDeductions,
          netSalary: p.netSalary,
          subVoucher: p.subVoucher
        };
      })
    };

    setBulkConfirmationData(confirmationData);
    setBulkPaymentModalOpen(false);
    setBulkConfirmationModalOpen(true);
    showToast(`✓ Bulk payment executed and recorded into voucher archives! Reference: ${masterRef}`);
  };

  // Landscape A4 Payment Confirmation PDF Print with Reference / UTR / Voucher No. & Staff Photos
  const handlePrintBulkConfirmationLandscape = (data: BulkPaymentConfirmationData | BulkSalaryDisbursementVoucher) => {
    const isVoucherModel = !('staff' in (data.paidStaff[0] || {}));

    const normalizedStaff = data.paidStaff.map(rec => {
      if ('staff' in rec) {
        return {
          photoUrl: rec.staff.photoUrl,
          name: rec.staff.name,
          employeeId: rec.staff.employeeId,
          parentsName: rec.staff.parentsName,
          designation: rec.staff.designation,
          department: rec.staff.department,
          bankName: rec.staff.bankName,
          bankAccountNumber: rec.staff.bankAccountNumber,
          bankIfsc: rec.staff.bankIfsc,
          gross: rec.gross,
          pf: rec.pf,
          pt: rec.pt,
          tds: rec.tds,
          other: rec.other,
          totalDeductions: rec.totalDeductions,
          netSalary: rec.netSalary,
          subVoucher: rec.subVoucher
        };
      } else {
        return {
          photoUrl: rec.photoUrl,
          name: rec.name,
          employeeId: rec.employeeId,
          parentsName: rec.parentsName,
          designation: rec.designation,
          department: rec.department,
          bankName: rec.bankName,
          bankAccountNumber: rec.bankAccountNumber,
          bankIfsc: rec.bankIfsc,
          gross: rec.gross,
          pf: rec.pf,
          pt: rec.pt,
          tds: rec.tds,
          other: rec.other,
          totalDeductions: rec.totalDeductions,
          netSalary: rec.netSalary,
          subVoucher: rec.subVoucher
        };
      }
    });

    const html = `
      <style>
        @page {
          size: A4 landscape;
          margin: 6mm 8mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      </style>
      <div style="width: 100%; max-width: 1400px; margin: 0 auto; padding: 10px 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Top Laboratory Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #059669; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #065f46;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)} • GSTIN: ${escapeHtml(settings.gstin)}</p>
            <p style="margin: 1px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 13px; font-weight: 900; color: #065f46; text-transform: uppercase; letter-spacing: 0.5px;">BULK SALARY DISBURSEMENT CONFIRMATION</div>
            <div style="font-size: 10px; color: #047857; margin-top: 2px; font-weight: 700;">Official Bank Payment Voucher &amp; Remittance Certificate • Landscape A4</div>
            <div style="font-size: 9px; color: #64748b; margin-top: 1px;">Executed: ${escapeHtml(data.disbursementDate)} • Cycle: ${escapeHtml(data.payrollMonth)}</div>
          </div>
        </div>

        <!-- Master Reference / UTR / Voucher No Banner -->
        <div style="margin: 10px 0 14px 0; padding: 12px 18px; background: linear-gradient(135deg, #ecfdf5, #f0fdf4); border: 2px solid #059669; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 10px; text-transform: uppercase; color: #065f46; font-weight: 800; letter-spacing: 0.5px;">
              MASTER TRANSACTION REFERENCE / UTR / VOUCHER NO.
            </div>
            <div style="font-size: 20px; font-weight: 900; font-family: monospace; color: #064e3b; letter-spacing: 0.8px; margin-top: 2px;">
              ${escapeHtml(data.masterReference)}
            </div>
            <div style="font-size: 10px; color: #047857; margin-top: 3px; font-weight: 600;">
              Settlement Mode: <strong>${escapeHtml(data.paymentMethod)}</strong> • Settlement Status: <span style="background: #10b981; color: #ffffff; padding: 1px 6px; border-radius: 4px; font-weight: 800; font-size: 9px;">TRANSACTION SETTLED</span>
            </div>
          </div>
          <div style="display: flex; gap: 24px; text-align: right;">
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">TOTAL BENEFICIARIES</div>
              <div style="font-size: 16px; font-weight: 800; color: #0f172a; font-family: monospace;">${normalizedStaff.length} Active Staff</div>
              <div style="font-size: 8px; color: #059669; font-weight: bold;">Deactivated Excluded</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">GROSS SALARY COMMITTED</div>
              <div style="font-size: 16px; font-weight: 800; color: #1e3a8a; font-family: monospace;">₹${data.totalGross.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">DEDUCTIONS &amp; TAXES RETAINED</div>
              <div style="font-size: 16px; font-weight: 800; color: #b91c1c; font-family: monospace;">-₹${data.totalDeductions.toLocaleString('en-IN')}</div>
            </div>
            <div style="background: #059669; color: #ffffff; padding: 6px 14px; border-radius: 8px;">
              <div style="font-size: 9px; text-transform: uppercase; color: #a7f3d0; font-weight: 800;">NET BANK REMITTANCE</div>
              <div style="font-size: 18px; font-weight: 900; font-family: monospace; color: #ffffff;">₹${data.totalNet.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>

        <!-- Personnel Disbursement Roster Table with Staff Photos -->
        <table style="width: 100%; border-collapse: collapse; font-size: 9px; line-height: 1.35; margin-top: 6px;">
          <thead>
            <tr style="background: #065f46; color: #ffffff; text-transform: uppercase; font-size: 8.5px; letter-spacing: 0.3px;">
              <th style="padding: 7px 4px; border: 1px solid #047857; text-align: center; width: 44px;">Photo</th>
              <th style="padding: 7px 5px; border: 1px solid #047857; text-align: center; width: 68px;">EMP ID</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: left;">Staff Name &amp; Parents Name</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: left;">Designation &amp; Dept</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: left;">Bank Remittance Info</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: right; width: 85px;">Gross Salary (₹)</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: center; width: 155px;">Deductions &amp; Taxes Amount (₹)<br/><span style="font-size: 7.5px; text-transform: none; color: #a7f3d0;">(PF • PT • TDS • Other)</span></th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: right; width: 95px; background: #047857;">Net Disbursed (₹)</th>
              <th style="padding: 7px 6px; border: 1px solid #047857; text-align: center; width: 110px;">Sub-Voucher Ref</th>
            </tr>
          </thead>
          <tbody>
            ${normalizedStaff.map((rec, idx) => `
              <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; border-bottom: 1px solid #cbd5e1;">
                
                <!-- Staff / Admin Photo -->
                <td style="padding: 5px 3px; border: 1px solid #e2e8f0; text-align: center; vertical-align: middle;">
                  ${sanitizeUrl(rec.photoUrl) ? `
                    <img src="${sanitizeUrl(rec.photoUrl)}" alt="${escapeHtml(rec.name)}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; display: inline-block; border: 1.5px solid #059669;" />
                  ` : `
                    <div style="width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #059669, #0d9488); color: #ffffff; font-weight: 800; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; line-height: 32px; margin: 0 auto; text-align: center;">
                      ${escapeHtml(rec.name.charAt(0))}
                    </div>
                  `}
                </td>

                <td style="padding: 6px 5px; border: 1px solid #e2e8f0; text-align: center; font-weight: bold; font-family: monospace; color: #065f46; vertical-align: middle;">
                  ${escapeHtml(rec.employeeId)}
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                  <div style="font-weight: 800; color: #0f172a;">${escapeHtml(rec.name)}</div>
                  <div style="font-size: 8px; color: #64748b;">Parent: ${escapeHtml(rec.parentsName || 'N/A')}</div>
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                  <div style="font-weight: 700; color: #334155;">${escapeHtml(rec.designation)}</div>
                  <div style="font-size: 8px; color: #059669; font-weight: 600;">${escapeHtml(rec.department)}</div>
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                  <div style="font-weight: 700; color: #1e3a8a;">${escapeHtml(rec.bankName || 'Bank Not Linked')}</div>
                  <div style="font-family: monospace; font-size: 8.5px; color: #0f172a;">A/C: ${escapeHtml(rec.bankAccountNumber || 'N/A')}</div>
                  <div style="font-family: monospace; font-size: 8px; color: #0284c7; font-weight: bold;">IFSC: ${escapeHtml(rec.bankIfsc || 'N/A')}</div>
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: right; font-weight: 700; font-family: monospace; color: #1e3a8a; vertical-align: middle;">
                  ₹${rec.gross.toLocaleString('en-IN')}
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle; text-align: center;">
                  <div style="font-weight: 800; font-family: monospace; color: #b91c1c;">-₹${rec.totalDeductions.toLocaleString('en-IN')}</div>
                  <div style="font-size: 7.5px; color: #64748b; margin-top: 1px;">
                    PF: ₹${rec.pf} • PT: ₹${rec.pt} • TDS: ₹${rec.tds} • Oth: ₹${rec.other}
                  </div>
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: right; font-weight: 900; font-family: monospace; color: #065f46; font-size: 11px; background: #f0fdf4; vertical-align: middle;">
                  ₹${rec.netSalary.toLocaleString('en-IN')}
                </td>

                <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: center; font-family: monospace; font-size: 8px; color: #475569; font-weight: bold; vertical-align: middle;">
                  ${escapeHtml(rec.subVoucher)}
                </td>

              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; font-weight: 900; border-top: 2.5px solid #065f46;">
              <td colspan="5" style="padding: 8px; text-align: right; font-size: 10px; text-transform: uppercase; color: #0f172a;">
                CONSOLIDATED BATCH TOTALS (${normalizedStaff.length} PERSONNEL):
              </td>
              <td style="padding: 8px; text-align: right; font-size: 11px; font-family: monospace; color: #1e3a8a;">
                ₹${data.totalGross.toLocaleString('en-IN')}
              </td>
              <td style="padding: 8px; text-align: center; font-size: 10.5px; font-family: monospace; color: #b91c1c;">
                -₹${data.totalDeductions.toLocaleString('en-IN')}
              </td>
              <td style="padding: 8px; text-align: right; font-size: 12px; font-family: monospace; color: #065f46; font-weight: 900; background: #d1fae5;">
                ₹${data.totalNet.toLocaleString('en-IN')}
              </td>
              <td style="padding: 8px; text-align: center; font-size: 9px; color: #059669;">
                SETTLED
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Remittance Compliance & Signatures -->
        <div style="margin-top: 20px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 12px; border-top: 1.5px dashed #cbd5e1;">
          <div>
            <div style="font-size: 9px; color: #64748b; line-height: 1.45; max-width: 600px;">
              • <strong>Compliance Note:</strong> This document certifies that salary disbursement has been sanctioned and remitted electronically in accordance with labor standards, PF/PT statutory regulations, and internal audit policy.<br/>
              • <strong>Bank Instruction:</strong> Direct Credit to individual verified accounts of active personnel. All deactivated personnel accounts were excluded from this bulk payment schedule.
            </div>
          </div>
          <div style="display: flex; gap: 40px; text-align: center;">
            <div>
              ${sanitizeUrl(accountantSig) ? `<img src="${sanitizeUrl(accountantSig)}" style="height: 36px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 28px;"></div>'}
              <div style="border-top: 1px solid #475569; width: 140px; font-size: 9px; font-weight: bold; color: #334155; padding-top: 3px;">Accounts &amp; Treasury Officer</div>
            </div>
            <div>
              ${sanitizeUrl(superAdminSig) ? `<img src="${sanitizeUrl(superAdminSig)}" style="height: 36px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 28px;"></div>'}
              <div style="border-top: 1px solid #475569; width: 140px; font-size: 9px; font-weight: bold; color: #334155; padding-top: 3px;">Managing Director / Super Admin</div>
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(html, {
      isLandscape: true,
      orientation: 'landscape',
      title: `Bulk_Salary_Payment_Confirmation_${data.masterReference}_${new Date().toISOString().split('T')[0]}`
    });
    showToast(`Printing Bulk Payment Confirmation Voucher in Landscape (${data.masterReference})...`);
  };

  // Export to Excel / CSV with Gross, Deductions, and Net
  const handleExportCSV = () => {
    const headers = [
      'Employee ID',
      'Full Name',
      'Parents Name',
      'Designation / Job Title',
      'Department',
      'Date of Birth',
      'Age',
      'Gender',
      'National ID (Aadhaar / PAN)',
      'Mobile Number',
      'Residential Address',
      'Bank Name',
      'Bank Account Number',
      'Bank IFSC Code',
      'Gross Monthly Salary (INR)',
      'Provident Fund PF (INR)',
      'Professional Tax PT (INR)',
      'TDS Income Tax (INR)',
      'Other Deductions (INR)',
      'Total Deductions (INR)',
      'Net In-Hand Salary (INR)',
      'Annual Salary (INR)',
      'Account Status'
    ];

    const rows = filteredStaff.map(m => {
      const { pf, pt, tds, other, totalDeductions, netSalary } = getStaffDeductions(m);
      return [
        `"${m.employeeId || ''}"`,
        `"${(m.name || '').replace(/"/g, '""')}"`,
        `"${(m.parentsName || '').replace(/"/g, '""')}"`,
        `"${(m.designation || '').replace(/"/g, '""')}"`,
        `"${(m.department || '').replace(/"/g, '""')}"`,
        `"${m.dob || ''}"`,
        m.age || '',
        `"${m.gender || ''}"`,
        `"${m.nationalId || ''}"`,
        `"${m.mobile || ''}"`,
        `"${(m.address || '').replace(/"/g, '""')}"`,
        `"${(m.bankName || '').replace(/"/g, '""')}"`,
        `"${m.bankAccountNumber || ''}"`,
        `"${m.bankIfsc || ''}"`,
        m.salaryMonthly || 0,
        pf,
        pt,
        tds,
        other,
        totalDeductions,
        netSalary,
        (m.salaryMonthly || 0) * 12,
        'Active'
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Salary_Register_Active_Staff_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Salary register exported as CSV/Excel spreadsheet!');
  };

  // Landscape A4 PDF Print - Showing Staff & Admin Photo in Landscape Layout with Deductions & Net Salary
  const handlePrintLandscapePDF = () => {
    const html = `
      <style>
        @page {
          size: A4 landscape;
          margin: 6mm 8mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      </style>
      <div style="width: 100%; max-width: 1400px; margin: 0 auto; padding: 10px 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #2563eb; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)}</p>
            <p style="margin: 1px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 14px; font-weight: 800; color: #1e40af; text-transform: uppercase; letter-spacing: 0.5px;">SALARY &amp; PAYROLL MASTER REGISTER</div>
            <div style="font-size: 10px; color: #475569; margin-top: 2px; font-weight: 600;">Active Personnel Remittance, Deductions &amp; Bank Coordinates Sheet • Landscape</div>
            <div style="font-size: 9px; color: #64748b; margin-top: 1px;">Generated: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Summary Metric Box -->
        <div style="margin: 10px 0 14px 0; padding: 10px 16px; background: #f8fafc; border: 1.5px solid #2563eb; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; gap: 24px;">
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">ACTIVE STAFF ON PAYROLL</div>
              <div style="font-size: 16px; font-weight: 800; color: #0f172a; font-family: monospace;">${filteredStaff.length} Personnel</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">DEACTIVATED STAFF</div>
              <div style="font-size: 16px; font-weight: 800; color: #64748b; font-family: monospace;">0 (Excluded)</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">GROSS MONTHLY OUTFLOW</div>
              <div style="font-size: 16px; font-weight: 800; color: #1e3a8a; font-family: monospace;">₹${totalMonthlyPayroll.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">TOTAL DEDUCTIONS</div>
              <div style="font-size: 16px; font-weight: 800; color: #b91c1c; font-family: monospace;">-₹${totalMonthlyDeductions.toLocaleString('en-IN')}</div>
            </div>
          </div>
          <div style="text-align: right; background: #eff6ff; padding: 6px 14px; border-radius: 6px; border: 1px solid #bfdbfe;">
            <div style="font-size: 9px; text-transform: uppercase; color: #1e40af; font-weight: 800;">NET IN-HAND REMITTANCE OUTFLOW</div>
            <div style="font-size: 18px; font-weight: 900; color: #047857; font-family: monospace;">₹${totalMonthlyNetSalary.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Master Table with Staff & Admin Photo in Landscape Layout -->
        <table style="width: 100%; border-collapse: collapse; font-size: 9px; line-height: 1.35; margin-top: 4px;">
          <thead>
            <tr style="background: #1e3a8a; color: #ffffff; text-transform: uppercase; font-size: 8.5px; letter-spacing: 0.3px;">
              <th style="padding: 7px 4px; border: 1px solid #1e40af; text-align: center; width: 44px;">Photo</th>
              <th style="padding: 7px 5px; border: 1px solid #1e40af; text-align: center; width: 68px;">EMP ID</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: left;">Staff Name &amp; Parents Name</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: left;">Designation &amp; Department</th>
              <th style="padding: 7px 5px; border: 1px solid #1e40af; text-align: center; width: 85px;">DOB / Age</th>
              <th style="padding: 7px 5px; border: 1px solid #1e40af; text-align: center; width: 100px;">National ID</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: left; width: 110px;">Mobile &amp; Email</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: left;">Bank Remittance Info</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: right; width: 85px;">Gross Salary (₹)</th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: center; width: 145px;">Deductions &amp; Taxes Amount (₹)<br/><span style="font-size: 7.5px; text-transform: none; color: #93c5fd;">(PF • PT • TDS • Other)</span></th>
              <th style="padding: 7px 6px; border: 1px solid #1e40af; text-align: right; background: #047857; width: 100px;">Net Payable (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff.map((m, idx) => {
              const { pf, pt, tds, other, totalDeductions, netSalary } = getStaffDeductions(m);
              return `
                <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; border-bottom: 1px solid #cbd5e1;">
                  
                  <!-- Staff / Admin Photo -->
                  <td style="padding: 5px 3px; border: 1px solid #e2e8f0; text-align: center; vertical-align: middle;">
                    ${sanitizeUrl(m.photoUrl) ? `
                      <img src="${sanitizeUrl(m.photoUrl)}" alt="${escapeHtml(m.name)}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; display: inline-block; border: 1.5px solid #2563eb;" />
                    ` : `
                      <div style="width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #1d4ed8, #0d9488); color: #ffffff; font-weight: 800; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; line-height: 32px; margin: 0 auto; text-align: center;">
                        ${escapeHtml(m.name.charAt(0))}
                      </div>
                    `}
                  </td>

                  <td style="padding: 6px 5px; border: 1px solid #e2e8f0; text-align: center; font-weight: bold; font-family: monospace; color: #1e40af; vertical-align: middle;">
                    ${escapeHtml(m.employeeId)}
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                    <div style="font-weight: 800; color: #0f172a;">${escapeHtml(m.name)}</div>
                    <div style="font-size: 8px; color: #64748b;">Parent: ${escapeHtml(m.parentsName || 'N/A')}</div>
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                    <div style="font-weight: 700; color: #334155;">${escapeHtml(m.designation)}</div>
                    <div style="font-size: 8px; color: #2563eb;">${escapeHtml(m.department)}</div>
                  </td>

                  <td style="padding: 6px 5px; border: 1px solid #e2e8f0; text-align: center; vertical-align: middle;">
                    <div style="font-weight: 600;">${escapeHtml(m.dob || 'N/A')}</div>
                    <div style="font-size: 8px; color: #64748b;">${m.age ? `${escapeHtml(m.age)} Yrs` : ''} • ${escapeHtml(m.gender || '')}</div>
                  </td>

                  <td style="padding: 6px 5px; border: 1px solid #e2e8f0; text-align: center; font-family: monospace; font-weight: 700; color: #475569; vertical-align: middle;">
                    ${escapeHtml(m.nationalId || 'N/A')}
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                    <div style="font-family: monospace; font-weight: 700;">+91 ${escapeHtml(m.mobile)}</div>
                    <div style="font-size: 8px; color: #64748b;">${escapeHtml(m.email)}</div>
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; vertical-align: middle;">
                    <div style="font-weight: 700; color: #1e3a8a;">${escapeHtml(m.bankName || 'Bank Not Linked')}</div>
                    <div style="font-family: monospace; font-size: 8.5px; color: #0f172a;">A/C: ${escapeHtml(m.bankAccountNumber || 'N/A')}</div>
                    <div style="font-family: monospace; font-size: 8px; color: #0284c7; font-weight: bold;">IFSC: ${escapeHtml(m.bankIfsc || 'N/A')}</div>
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: right; font-weight: 700; font-family: monospace; color: #1e3a8a; vertical-align: middle;">
                    ₹${(m.salaryMonthly || 0).toLocaleString('en-IN')}
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: center; vertical-align: middle;">
                    <div style="font-weight: 800; font-family: monospace; color: #b91c1c;">-₹${totalDeductions.toLocaleString('en-IN')}</div>
                    <div style="font-size: 7.5px; color: #64748b; margin-top: 1px;">
                      PF: ₹${pf} • PT: ₹${pt} • TDS: ₹${tds} • Oth: ₹${other}
                    </div>
                  </td>

                  <td style="padding: 6px 6px; border: 1px solid #e2e8f0; text-align: right; font-weight: 900; font-family: monospace; color: #047857; font-size: 11px; vertical-align: middle; background: #ecfdf5;">
                    ₹${netSalary.toLocaleString('en-IN')}
                  </td>

                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; font-weight: 900; border-top: 2px solid #0f172a;">
              <td colspan="8" style="padding: 8px; text-align: right; font-size: 10px; text-transform: uppercase;">
                TOTAL CUMULATIVE ACTIVE MONTHLY SALARY OUTFLOW:
              </td>
              <td style="padding: 8px; text-align: right; font-size: 11px; font-family: monospace; color: #1e3a8a;">
                ₹${totalMonthlyPayroll.toLocaleString('en-IN')}
              </td>
              <td style="padding: 8px; text-align: center; font-size: 10.5px; font-family: monospace; color: #b91c1c;">
                -₹${totalMonthlyDeductions.toLocaleString('en-IN')}
              </td>
              <td style="padding: 8px; text-align: right; font-size: 12px; font-family: monospace; color: #047857; font-weight: 900; background: #d1fae5;">
                ₹${totalMonthlyNetSalary.toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Signatures & Legal Disclaimer -->
        <div style="margin-top: 24px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 12px; border-top: 1.5px dashed #cbd5e1;">
          <div>
            <div style="font-size: 9px; color: #64748b; line-height: 1.4;">
              • Confidential payroll remittance register for banking and tax compliance purposes only.<br/>
              • Generated directly from LabCare LIMS Core Database. All bank coordinates verified against staff dossiers. Deactivated staff excluded.
            </div>
          </div>
          <div style="display: flex; gap: 40px; text-align: center;">
            <div>
              ${sanitizeUrl(accountantSig) ? `<img src="${sanitizeUrl(accountantSig)}" style="height: 36px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 30px;"></div>'}
              <div style="border-top: 1px solid #475569; width: 140px; font-size: 9px; font-weight: bold; color: #334155; padding-top: 3px;">Accounts &amp; Treasury Officer</div>
            </div>
            <div>
              ${sanitizeUrl(superAdminSig) ? `<img src="${sanitizeUrl(superAdminSig)}" style="height: 36px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 30px;"></div>'}
              <div style="border-top: 1px solid #475569; width: 140px; font-size: 9px; font-weight: bold; color: #334155; padding-top: 3px;">Managing Director / Super Admin</div>
            </div>
          </div>
        </div>
      </div>
    `;

    printIsolatedContent(html, { 
      isLandscape: true, 
      orientation: 'landscape', 
      title: `Salary_Payroll_Register_Landscape_${new Date().toISOString().split('T')[0]}` 
    });
    showToast('Printing Salary Register in Landscape format with Staff Photos...');
  };

  // Individual Payslip Print with Detailed Deductions
  const handlePrintPayslip = (s: StaffMember) => {
    const { pf, pt, tds, other, totalDeductions, netSalary } = getStaffDeductions(s);
    const gross = s.salaryMonthly || 0;
    const basicSalary = Math.round(gross * 0.50);
    const hra = Math.round(gross * 0.30);
    const specialAllowance = Math.round(gross * 0.15);
    const medicalAllowance = Math.max(0, gross - (basicSalary + hra + specialAllowance));

    const payslipHtml = `
      <div style="width: 100%; max-width: 800px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; border: 1.5px solid #cbd5e1; border-radius: 12px; background: #ffffff;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 3px 0; font-size: 11px; color: #475569;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)} • Ph: ${escapeHtml(settings.phone)}</p>
            <p style="margin: 1px 0; font-size: 10px; color: #64748b;">NABL Accreditation: ${escapeHtml(settings.nablAccreditationNumber)} • GSTIN: ${escapeHtml(settings.gstin)}</p>
          </div>
          <div style="text-align: right;">
            <div style="background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; text-transform: uppercase;">
              SALARY PAYSLIP SLIP
            </div>
            <div style="font-size: 11px; font-weight: 700; color: #334155; margin-top: 4px;">Month: ${escapeHtml(selectedMonth)}</div>
          </div>
        </div>

        <!-- Employee Info Grid -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
          <div style="display: flex; gap: 14px; align-items: center; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0;">
            ${sanitizeUrl(s.photoUrl) ? `
              <img src="${sanitizeUrl(s.photoUrl)}" alt="${escapeHtml(s.name)}" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 1.5px solid #2563eb;" />
            ` : `
              <div style="width: 44px; height: 44px; border-radius: 50%; background: #2563eb; color: #fff; font-weight: bold; font-size: 16px; display: flex; align-items: center; justify-content: center;">${escapeHtml(s.name.charAt(0))}</div>
            `}
            <div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${escapeHtml(s.name)}</div>
              <div style="font-size: 11px; color: #64748b;">${escapeHtml(s.designation)} • <span style="color: #2563eb; font-weight: bold;">${escapeHtml(s.department)}</span></div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 11px;">
            <div><span style="color: #64748b;">Employee ID:</span> <strong style="font-family: monospace; color: #1e40af;">${escapeHtml(s.employeeId)}</strong></div>
            <div><span style="color: #64748b;">Parents Name:</span> <strong>${escapeHtml(s.parentsName || 'N/A')}</strong></div>
            <div><span style="color: #64748b;">Date of Birth / Age:</span> <strong>${escapeHtml(s.dob || 'N/A')} (${escapeHtml(s.age)} Yrs, ${escapeHtml(s.gender)})</strong></div>
            <div><span style="color: #64748b;">National ID (Aadhaar / PAN):</span> <strong style="font-family: monospace;">${escapeHtml(s.nationalId || 'N/A')}</strong></div>
            <div><span style="color: #64748b;">Mobile:</span> <strong style="font-family: monospace;">+91 ${escapeHtml(s.mobile)}</strong></div>
            <div><span style="color: #64748b;">Bank Name:</span> <strong>${escapeHtml(s.bankName || 'N/A')}</strong></div>
            <div><span style="color: #64748b;">Bank Account No:</span> <strong style="font-family: monospace;">${escapeHtml(s.bankAccountNumber || 'N/A')}</strong></div>
            <div><span style="color: #64748b;">Bank IFSC Code:</span> <strong style="font-family: monospace; color: #0284c7;">${escapeHtml(s.bankIfsc || 'N/A')}</strong></div>
            <div style="grid-column: span 2;"><span style="color: #64748b;">Residential Address:</span> <strong>${escapeHtml(s.address)}, ${escapeHtml(s.city)}</strong></div>
          </div>
        </div>

        <!-- Earnings & Deductions Tables -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px;">
          
          <!-- Earnings -->
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; border: 1px solid #cbd5e1;">
            <thead>
              <tr style="background: #f1f5f9; color: #334155; border-bottom: 1.5px solid #cbd5e1;">
                <th style="padding: 6px 10px; text-align: left;">Earnings Components</th>
                <th style="padding: 6px 10px; text-align: right;">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Basic Pay</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${basicSalary.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">House Rent Allowance (HRA)</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${hra.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Special Allowance</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${specialAllowance.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Medical &amp; Utility Allowance</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${medicalAllowance.toLocaleString('en-IN')}</td></tr>
              <tr style="background: #eff6ff; font-weight: bold; border-top: 1.5px solid #93c5fd;">
                <td style="padding: 8px 10px;">Gross Total Earnings</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; color: #1e40af;">₹${gross.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>

          <!-- Deductions -->
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; border: 1px solid #cbd5e1;">
            <thead>
              <tr style="background: #f1f5f9; color: #334155; border-bottom: 1.5px solid #cbd5e1;">
                <th style="padding: 6px 10px; text-align: left;">Deductions &amp; Taxes Amount (₹)</th>
                <th style="padding: 6px 10px; text-align: right;">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Provident Fund (PF)</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${pf.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Professional Tax (PT)</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${pt.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">TDS / Income Tax</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${tds.toLocaleString('en-IN')}</td></tr>
              <tr><td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">Other Deductions</td><td style="padding: 6px 10px; text-align: right; border-bottom: 1px solid #e2e8f0; font-family: monospace;">₹${other.toLocaleString('en-IN')}</td></tr>
              <tr style="background: #fff1f2; font-weight: bold; border-top: 1.5px solid #fecdd3;">
                <td style="padding: 8px 10px; color: #9f1239;">Total Deductions</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; color: #9f1239;">-₹${totalDeductions.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>

        </div>

        <!-- Net Take Home Pay Highlight -->
        <div style="background: #ecfdf5; border: 2px solid #059669; border-radius: 8px; padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <div>
            <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #065f46;">NET SALARY PAYABLE TO BANK ACCOUNT</div>
            <div style="font-size: 11px; color: #047857; margin-top: 2px;">Remitted via Direct Electronic NEFT / IMPS Bank Transfer</div>
          </div>
          <div style="font-size: 24px; font-weight: 900; color: #065f46; font-family: monospace;">
            ₹${netSalary.toLocaleString('en-IN')}
          </div>
        </div>

        <!-- Footer Signatures -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b;">
          <div>This is a computer-generated salary payslip authenticated by LabCare LIMS.</div>
          <div style="display: flex; gap: 36px; text-align: center;">
            <div>
              ${sanitizeUrl(s.signatureUrl) ? `<img src="${sanitizeUrl(s.signatureUrl)}" style="height: 34px; max-width: 130px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 24px;"></div>'}
              <div style="border-top: 1px solid #0f172a; width: 130px; padding-top: 4px; font-weight: bold; color: #0f172a;">Employee Signature</div>
            </div>
            <div>
              ${sanitizeUrl(superAdminSig) ? `<img src="${sanitizeUrl(superAdminSig)}" style="height: 34px; max-width: 130px; object-fit: contain; margin-bottom: 2px;" /><br/>` : '<div style="height: 24px;"></div>'}
              <div style="border-top: 1px solid #0f172a; width: 140px; padding-top: 4px; font-weight: bold; color: #0f172a;">Authorized Signatory</div>
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(payslipHtml, { isThermal: false, title: `Payslip_${s.employeeId}_${selectedMonth}` });
    showToast(`Printing payslip for ${s.name}...`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <DollarSign className="w-6 h-6 text-emerald-600 p-1 bg-emerald-50 rounded-lg border border-emerald-200" />
            Salari Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronized payroll database with Deductions &amp; Taxes. Deactivated staff are automatically excluded.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition cursor-pointer"
            title="Refresh Personnel Data"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-300 transition shadow-2xs cursor-pointer"
            title="Export to Excel / CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          {/* User Request: PDF Print Landscape with Photos */}
          <button
            type="button"
            onClick={handlePrintLandscapePDF}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
            title="Print Salary Master Register in Landscape Format with Staff & Admin Photos"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF (Landscape)</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Monthly Payroll (Gross) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Monthly Payroll</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              ₹{totalMonthlyPayroll.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-[11px] text-blue-700 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Annual: ₹{annualPayrollBudget.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Total Deductions & Taxes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Deductions &amp; Taxes</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-rose-700 font-mono tracking-tight">
              -₹{totalMonthlyDeductions.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-[11px] text-rose-600 font-medium">
            <span>PF, PT, TDS &amp; Other Deductions</span>
          </div>
        </div>

        {/* Net Monthly Bank Outflow */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Net Bank Outflow</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-emerald-800 font-mono tracking-tight">
              ₹{totalMonthlyNetSalary.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Actual net in-hand remittance</span>
          </div>
        </div>

        {/* Staff Enrolled (Strictly Active Personnel) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Staff On Payroll</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {filteredStaff.length}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Active Personnel
            </span>
          </div>
          <div className="mt-2 text-[11px] text-purple-700 font-semibold flex items-center gap-1">
            <BadgePercent className="w-3.5 h-3.5" />
            <span>Avg ₹{avgMonthlySalary.toLocaleString('en-IN')}/employee</span>
          </div>
        </div>

      </div>

      {/* Filter & Search Bar with Red Cross Buttons */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Box with Red Cross (✕) */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Name, Emp ID, Parents Name, Designation, Dept, Mobile, Aadhaar, Bank..."
              className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full bg-red-100 hover:bg-red-200 text-red-600 transition cursor-pointer"
                title="Clear Search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Filters: Department & Role */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            
            {/* Department Dropdown */}
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-600"
            >
              <option value="ALL">All Departments</option>
              {departments.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            {/* Role Dropdown */}
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-600"
            >
              <option value="ALL">All Roles</option>
              <option value="SUPER_ADMIN">Admin</option>
              <option value="PATHOLOGIST">Consultant Pathologist</option>
              <option value="TECHNICIAN">Lab Technologist</option>
              <option value="PHLEBOTOMIST">Phlebotomist</option>
              <option value="RECEPTIONIST">Front Desk &amp; POS</option>
              <option value="ACCOUNTANT">Accountant</option>
            </select>

            {/* Payroll Month Picker */}
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
              />
            </div>

            {/* Calendar From & To with Red Cross Clear */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2 py-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Joined:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
                title="Joining Date From"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
                title="Joining Date To"
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setCurrentPage(1);
                  }}
                  className="w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center ml-1 cursor-pointer"
                  title="Clear Date Filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Main Salary & Payroll Table (Strictly Active Personnel) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900 text-xs sm:text-sm">
              Staff Payroll &amp; Bank Remittance Directory
            </span>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full">
              {filteredStaff.length} Active Records (Deactivated Excluded)
            </span>
            {/* Show entries dropdown */}
            <div className="flex items-center gap-1.5 text-xs text-slate-600 ml-1">
              <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-1 text-xs text-slate-700 outline-none focus:bg-white focus:border-blue-600 transition font-semibold cursor-pointer shadow-2xs"
              >
                {[10, 20, 30, 40, 50, 100].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <span className="font-medium text-slate-500 whitespace-nowrap">entries</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs text-slate-500">
              Net Outflow: <strong className="text-emerald-700 font-mono text-sm">₹{totalMonthlyNetSalary.toLocaleString('en-IN')}</strong>
            </div>

            <button
              type="button"
              onClick={openBulkPaymentModal}
              className="text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Zap className="w-3 h-3 text-emerald-600" />
              <span>One-Time Bulk Payout</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Photo &amp; Employee ID</th>
                <th className="py-3 px-3">Name &amp; Parents Name</th>
                <th className="py-3 px-3">Official Job Title &amp; Dept</th>
                <th className="py-3 px-3">Date of Birth &amp; Age</th>
                <th className="py-3 px-3">National ID (Aadhaar / PAN)</th>
                <th className="py-3 px-3">Mobile &amp; Contact</th>
                <th className="py-3 px-3">Bank Remittance Info</th>
                <th className="py-3 px-3 text-right bg-blue-50/60 text-blue-950">Monthly Gross (₹)</th>
                <th className="py-3 px-3 text-center bg-rose-50/60 text-rose-950 min-w-[170px]">
                  Deductions &amp; Taxes Amount (₹)
                </th>
                <th className="py-3 px-3 text-right bg-emerald-50/70 text-emerald-950">Net In-Hand (₹)</th>
                <th className="py-3 px-3 text-center">Payroll Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">No active staff records match your search or filter.</p>
                    <p className="text-xs mt-1">Deactivated personnel are automatically hidden from this section.</p>
                  </td>
                </tr>
              ) : (
                paginatedStaff.map((m) => {
                  const { pf, pt, tds, other, totalDeductions, netSalary } = getStaffDeductions(m);
                  const isPaidForMonth = alreadyPaidStaffIds.has(m.id);

                  return (
                    <tr key={m.id} className="hover:bg-blue-50/40 transition">
                      
                      {/* Photo & Employee ID */}
                      <td className="py-3 px-3 align-top">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-700 to-teal-600 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden flex-shrink-0 border border-slate-200">
                            {m.photoUrl ? (
                              <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{m.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <span className="font-mono font-bold text-blue-700 text-xs block">
                              {m.employeeId}
                            </span>
                            <span className="inline-block text-[9px] font-bold px-1.5 py-0.2 rounded mt-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Active
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Name & Parents Name */}
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-900 leading-tight">
                          {m.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                          <span className="text-slate-400">Parent:</span>
                          <span className="font-medium text-slate-700">{m.parentsName || '—'}</span>
                        </div>
                      </td>

                      {/* Official Job Title / Designation & Dept */}
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-800 leading-tight">
                          {m.designation}
                        </div>
                        <div className="text-[11px] font-semibold text-blue-700 mt-0.5">
                          {m.department}
                        </div>
                      </td>

                      {/* Date of Birth & Age */}
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-slate-800 flex items-center gap-1 font-mono text-[11px]">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{m.dob || '—'}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {m.age ? `${m.age} Yrs` : ''} {m.gender ? `• ${m.gender}` : ''}
                        </div>
                      </td>

                      {/* National ID / Citizen Card (Aadhaar / PAN) */}
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        {m.nationalId ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                              {m.nationalId}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(m.nationalId!, `nid-${m.id}`, e)}
                              className="text-slate-400 hover:text-blue-600 transition p-1 cursor-pointer"
                              title="Copy National ID"
                            >
                              {copiedKey === `nid-${m.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Mobile & Email */}
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <a 
                            href={`tel:${m.mobile}`} 
                            className="font-mono font-bold text-slate-800 hover:text-blue-600 transition"
                          >
                            +91 {m.mobile}
                          </a>
                          <button
                            type="button"
                            onClick={(e) => handleCopy(m.mobile, `mob-${m.id}`, e)}
                            className="text-slate-400 hover:text-blue-600 transition p-1 cursor-pointer"
                            title="Copy Mobile"
                          >
                            {copiedKey === `mob-${m.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        {m.email && (
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5">
                            {m.email}
                          </div>
                        )}
                      </td>

                      {/* Bank Name, Account Number, Bank IFSC Code */}
                      <td className="py-3 px-3 align-top min-w-[190px]">
                        <div className="font-bold text-blue-900 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-blue-600" />
                          <span>{m.bankName || 'Bank Not Linked'}</span>
                        </div>
                        
                        {m.bankAccountNumber && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-500">A/C:</span>
                            <span className="font-mono font-bold text-slate-800 text-[11px]">
                              {m.bankAccountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(m.bankAccountNumber!, `acc-${m.id}`, e)}
                              className="text-slate-400 hover:text-blue-600 transition p-0.5 cursor-pointer"
                              title="Copy Account Number"
                            >
                              {copiedKey === `acc-${m.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}

                        {m.bankIfsc && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-500">IFSC:</span>
                            <span className="font-mono font-bold text-teal-800 text-[11px] bg-teal-50 px-1 py-0.2 rounded border border-teal-200">
                              {m.bankIfsc}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(m.bankIfsc!, `ifsc-${m.id}`, e)}
                              className="text-slate-400 hover:text-teal-600 transition p-0.5 cursor-pointer"
                              title="Copy IFSC Code"
                            >
                              {copiedKey === `ifsc-${m.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Monthly Gross Salary (₹) */}
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap bg-blue-50/20">
                        <div className="font-mono font-black text-slate-800 text-xs sm:text-sm">
                          ₹{(m.salaryMonthly || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          ₹{((m.salaryMonthly || 0) * 12).toLocaleString('en-IN')} / yr
                        </div>
                      </td>

                      {/* Deductions & Taxes Amount (₹) (User Request) */}
                      <td className="py-3 px-3 align-top bg-rose-50/20">
                        <div className="text-center">
                          <span className="font-mono font-bold text-rose-700 text-xs">
                            -₹{totalDeductions.toLocaleString('en-IN')}
                          </span>
                          <div className="flex flex-wrap items-center justify-center gap-1 mt-1 text-[9px]">
                            <span className="bg-white border border-rose-200 text-slate-700 px-1 rounded font-mono" title="Provident Fund (PF)">
                              PF: ₹{pf}
                            </span>
                            <span className="bg-white border border-rose-200 text-slate-700 px-1 rounded font-mono" title="Professional Tax (PT)">
                              PT: ₹{pt}
                            </span>
                            {tds > 0 && (
                              <span className="bg-white border border-rose-200 text-slate-700 px-1 rounded font-mono" title="TDS / Income Tax">
                                TDS: ₹{tds}
                              </span>
                            )}
                            {other > 0 && (
                              <span className="bg-white border border-rose-200 text-slate-700 px-1 rounded font-mono" title="Other Deductions">
                                Oth: ₹{other}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Net In-Hand Salary (₹) */}
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap bg-emerald-50/40">
                        <div className="font-mono font-black text-emerald-800 text-sm">
                          ₹{netSalary.toLocaleString('en-IN')}
                        </div>
                        <span className="text-[9px] text-emerald-700 font-semibold block">
                          Net In-Hand
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 align-top text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          
                          {/* Print Individual Payslip */}
                          <button
                            type="button"
                            onClick={() => handlePrintPayslip(m)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg border border-blue-200 transition cursor-pointer"
                            title="Print Payslip Slip"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Salary & Bank Information */}
                          <button
                            type="button"
                            onClick={() => openEditSalaryModal(m)}
                            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg border border-amber-200 transition cursor-pointer"
                            title="Edit Salary, Deductions & Bank Coordinates"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Disburse Salary Payment - Restricted if already paid */}
                          {isPaidForMonth ? (
                            <span 
                              className="px-2 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-2xs"
                              title={`Salary already disbursed for ${selectedMonth}. Second-time payout is restricted.`}
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Paid ({selectedMonth})</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDisburseModal(m)}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-2xs transition cursor-pointer"
                              title={`Record Monthly Salary Payout for ${selectedMonth}`}
                            >
                              <Send className="w-2.5 h-2.5" />
                              <span>Pay</span>
                            </button>
                          )}

                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredStaff.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                  <td colSpan={7} className="py-3 px-3 text-right uppercase text-[10px] text-slate-600">
                    Total Payroll Commitments:
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-xs text-slate-900 bg-blue-50/50">
                    ₹{totalMonthlyPayroll.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-xs text-rose-700 bg-rose-50/50">
                    -₹{totalMonthlyDeductions.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-black text-sm text-emerald-900 bg-emerald-100/60">
                    ₹{totalMonthlyNetSalary.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-center text-[10px] text-slate-500">
                    {filteredStaff.length} Active Staff
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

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
      </div>

      {/* USER REQUEST: NEW TABLE "Bulk Salary Payment Confirmation Voucher" */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        {/* Table Banner Header */}
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shadow-2xs">
              <Receipt className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-xs sm:text-sm">
                  Bulk Salary Payment Confirmation Voucher
                </span>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                  {filteredVouchers.length} Vouchers Recorded
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Monthly bulk salary disbursement records, electronic remittance proofs &amp; UTR voucher archive
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setVoucherSearchQuery('');
                setVoucherFromDate('');
                setVoucherToDate('');
                setVoucherMonth('ALL');
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition cursor-pointer"
              title="Reset Voucher Filters"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Filter bar: Search with Red Cross (✕) and Calendar Date Range with Red Cross (✕) */}
        <div className="p-3 bg-white border-b border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs">
          
          {/* Search Box with Red Cross (✕) Button */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={voucherSearchQuery}
              onChange={(e) => setVoucherSearchQuery(e.target.value)}
              placeholder="Search vouchers by Reference, UTR, Voucher No, Month, Disbursed By, Staff name..."
              className="w-full pl-9 pr-9 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white focus:border-emerald-600 transition"
            />
            {voucherSearchQuery && (
              <button
                type="button"
                onClick={() => setVoucherSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center transition cursor-pointer"
                title="Clear Voucher Search"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          {/* Calendar & Month Filters with Red Cross (✕) */}
          <div className="flex items-center flex-wrap gap-2">
            
            {/* Month dropdown */}
            <select
              value={voucherMonth}
              onChange={(e) => setVoucherMonth(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none focus:bg-white focus:border-emerald-600"
            >
              <option value="ALL">All Payroll Months</option>
              {distinctVoucherMonths.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            {/* Calendar From & To with Red Cross (✕) */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-[10px] font-bold text-slate-500 uppercase">Date:</span>
              <input
                type="date"
                value={voucherFromDate}
                onChange={(e) => setVoucherFromDate(e.target.value)}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
                title="Disbursement Date From"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={voucherToDate}
                onChange={(e) => setVoucherToDate(e.target.value)}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
                title="Disbursement Date To"
              />
              {(voucherFromDate || voucherToDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setVoucherFromDate('');
                    setVoucherToDate('');
                  }}
                  className="w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center ml-1 cursor-pointer"
                  title="Clear Date Filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

          </div>

        </div>

        {/* Voucher Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Master Reference / UTR / Voucher No.</th>
                <th className="py-3 px-3">Disbursement Date &amp; Month</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3">Beneficiaries Paid</th>
                <th className="py-3 px-3 text-right">Gross Outflow (₹)</th>
                <th className="py-3 px-3 text-center">Deductions Retained (₹)</th>
                <th className="py-3 px-3 text-right bg-emerald-50/60 text-emerald-950">Net Bank Outflow (₹)</th>
                <th className="py-3 px-3 text-center">Status &amp; Issuer</th>
                <th className="py-3 px-3 text-center">Voucher Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    <History className="w-7 h-7 mx-auto mb-1.5 opacity-40 text-slate-400" />
                    <p className="text-xs font-semibold">No bulk salary disbursement vouchers found matching your filter.</p>
                    <p className="text-[11px] mt-0.5">Use "Pay All Staff (Bulk Payout)" above to generate a new monthly disbursement voucher.</p>
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((v) => {
                  return (
                    <tr key={v.id} className="hover:bg-emerald-50/30 transition">
                      
                      {/* Master Reference / UTR / Voucher No. */}
                      <td className="py-3 px-3 align-middle font-mono font-bold text-emerald-900">
                        <div className="flex items-center gap-1.5">
                          <span>{v.masterReference}</span>
                          <button
                            type="button"
                            onClick={(e) => handleCopy(v.masterReference, `v-${v.id}`, e)}
                            className="text-slate-400 hover:text-emerald-700 p-1 cursor-pointer transition"
                            title="Copy Master Reference / UTR"
                          >
                            {copiedKey === `v-${v.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Date & Payroll Month */}
                      <td className="py-3 px-3 align-middle">
                        <div className="font-semibold text-slate-800">
                          {v.disbursementDate}
                        </div>
                        <div className="text-[10px] text-blue-700 font-bold mt-0.5">
                          Cycle: {v.payrollMonth}
                        </div>
                      </td>

                      {/* Payment Mode */}
                      <td className="py-3 px-3 align-middle">
                        <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-slate-100 text-slate-700 border border-slate-200">
                          {v.paymentMethod}
                        </span>
                      </td>

                      {/* Beneficiaries Count & Avatars */}
                      <td className="py-3 px-3 align-middle">
                        <div className="flex items-center gap-1.5">
                          <div className="flex -space-x-1.5 overflow-hidden">
                            {v.paidStaff.slice(0, 3).map((p, pIdx) => (
                              <div 
                                key={pIdx} 
                                className="w-5 h-5 rounded-full overflow-hidden border border-white bg-blue-100 text-blue-800 text-[9px] font-bold flex items-center justify-center flex-shrink-0"
                                title={p.name}
                              >
                                {p.photoUrl ? (
                                  <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span>{p.name.charAt(0)}</span>
                                )}
                              </div>
                            ))}
                          </div>
                          <span className="font-bold text-slate-800 text-[11px]">
                            {v.beneficiariesCount} Personnel
                          </span>
                        </div>
                      </td>

                      {/* Gross Outflow (₹) */}
                      <td className="py-3 px-3 align-middle text-right font-mono font-bold text-slate-800">
                        ₹{v.totalGross.toLocaleString('en-IN')}
                      </td>

                      {/* Deductions Retained (₹) */}
                      <td className="py-3 px-3 align-middle text-center font-mono font-bold text-rose-700">
                        -₹{v.totalDeductions.toLocaleString('en-IN')}
                      </td>

                      {/* Net Bank Outflow (₹) */}
                      <td className="py-3 px-3 align-middle text-right font-mono font-black text-emerald-800 text-sm bg-emerald-50/40">
                        ₹{v.totalNet.toLocaleString('en-IN')}
                      </td>

                      {/* Status & Issuer */}
                      <td className="py-3 px-3 align-middle text-center">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          ✓ Settled
                        </span>
                        <div className="text-[9px] text-slate-500 mt-0.5">
                          {v.recordedBy.replace(' (Bulk Payroll Engine)', '')}
                        </div>
                      </td>

                      {/* Voucher Actions */}
                      <td className="py-3 px-3 align-middle text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          
                          {/* View Manifest / Details */}
                          <button
                            type="button"
                            onClick={() => setViewingVoucher(v)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 transition cursor-pointer"
                            title="View Voucher Breakdown & Personnel Manifest"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Print Confirmation Landscape PDF */}
                          <button
                            type="button"
                            onClick={() => handlePrintBulkConfirmationLandscape(v)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg border border-blue-200 transition cursor-pointer"
                            title="Print Landscape A4 Confirmation Voucher"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete voucher option */}
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete voucher record ${v.masterReference}?`)) {
                                deleteBulkSalaryVoucher(v.id);
                                showToast(`Voucher ${v.masterReference} deleted from archive.`);
                              }
                            }}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg border border-red-200 transition cursor-pointer"
                            title="Delete Voucher Record"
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
      </div>

      {/* ONE-TIME BULK PAYMENT WINDOW FOR ALL ACTIVE STAFF (User Request: Duplicate Payment Restricted) */}
      {bulkPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 relative border border-slate-100 my-4 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setBulkPaymentModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Zap className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  One-Time Bulk Salary Payment — All Active Staff
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Process monthly compensation in a single batch transaction. Deactivated staff are automatically excluded.
                </p>
              </div>
            </div>

            {/* USER REQUEST RESTRICTION BANNER: If all staff/admin are already paid for this month */}
            {unpaidActiveStaff.length === 0 && (
              <div className="mt-4 p-3.5 bg-amber-50 border-2 border-amber-300 rounded-2xl text-amber-950 flex items-start gap-3 shadow-xs">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold uppercase text-[11px] tracking-wide text-amber-900">
                    Duplicate Payout Restricted for {selectedMonth}
                  </div>
                  <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                    All {allActiveStaff.length} active personnel (including administrators and staff) have already received salary disbursement for <strong>{selectedMonth}</strong>. To prevent double payments, duplicate disbursement for the same staff or admin is strictly restricted.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleConfirmBulkDisbursement} className="space-y-5 mt-4 text-xs">
              
              {/* Batch Configuration Form Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Disbursement Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={bulkDate}
                    onChange={(e) => setBulkDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Payment Method *
                  </label>
                  <select
                    value={bulkPaymentMethod}
                    onChange={(e) => setBulkPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-xs outline-none focus:border-emerald-600"
                  >
                    <option value="Bank Transfer">Bank Transfer (Bulk NEFT / RTGS)</option>
                    <option value="UPI">Direct UPI Corporate Payout</option>
                    <option value="Cheque">Corporate Laboratory Cheque</option>
                    <option value="Cash">Cash Voucher Registry</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Master Reference / UTR / Voucher No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={bulkBatchRef}
                    onChange={(e) => setBulkBatchRef(e.target.value)}
                    placeholder="e.g. UTR-SAL-202611-934579"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs outline-none focus:border-emerald-600 font-bold text-emerald-950"
                  />
                </div>
              </div>

              {/* Total Summary Highlight Banner */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div>
                  <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide">
                    Batch Payroll Outflow Calculation
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Month: <strong>{selectedMonth}</strong> • Selected Unpaid Beneficiaries: <strong>{selectedBulkStaffList.length} of {allActiveStaff.length} Active Staff</strong>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Gross: ₹{bulkCalculations.gross.toLocaleString('en-IN')} • Deductions: -₹{bulkCalculations.deductions.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Net Bank Outflow:</span>
                  <span className="text-2xl font-black font-mono text-emerald-900">
                    ₹{bulkCalculations.net.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Active Staff Selection Table with Already Paid Badges & Disabled Checkboxes */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-800 text-xs">
                    Eligible Active Personnel Roster ({allActiveStaff.length})
                  </span>
                  {unpaidActiveStaff.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleSelectAllBulk}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {selectedBulkStaffIds.length === unpaidActiveStaff.length ? 'Deselect All' : `Select All Unpaid (${unpaidActiveStaff.length})`}
                    </button>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {allActiveStaff.map(s => {
                    const isAlreadyPaid = alreadyPaidStaffIds.has(s.id);
                    const isSelected = selectedBulkStaffIds.includes(s.id) && !isAlreadyPaid;
                    const { totalDeductions, netSalary } = getStaffDeductions(s);

                    return (
                      <div 
                        key={s.id} 
                        onClick={() => {
                          if (!isAlreadyPaid) toggleSelectOneBulk(s.id);
                        }}
                        className={`p-3 flex items-center justify-between gap-3 transition ${
                          isAlreadyPaid 
                            ? 'bg-slate-50/80 opacity-70 cursor-not-allowed' 
                            : isSelected 
                              ? 'bg-emerald-50/40 hover:bg-emerald-50/70 cursor-pointer' 
                              : 'bg-white hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={isAlreadyPaid}
                            className="text-emerald-600 focus:outline-none disabled:cursor-not-allowed"
                          >
                            {isAlreadyPaid ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : isSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300" />
                            )}
                          </button>

                          <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                            {s.photoUrl ? (
                              <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{s.name.charAt(0)}</span>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 leading-tight">
                                {s.name}
                              </span>
                              <span className="font-mono text-[11px] text-blue-700">
                                ({s.employeeId})
                              </span>
                              {isAlreadyPaid && (
                                <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  ✓ Already Paid ({selectedMonth})
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {s.designation} • {s.bankName || 'Bank'} A/C: <span className="font-mono">{s.bankAccountNumber || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono font-bold text-emerald-800 text-xs">
                            ₹{netSalary.toLocaleString('en-IN')}
                          </div>
                          <span className="text-[9px] text-slate-400">
                            Gross: ₹{(s.salaryMonthly || 0).toLocaleString('en-IN')} (Ded: -₹{totalDeductions})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons with Restriction Enforcement */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  {unpaidActiveStaff.length === 0 
                    ? `All active personnel have already been paid for ${selectedMonth}. Second payment is restricted.`
                    : 'After payout, a Landscape Payment Confirmation Voucher PDF with Reference / UTR / Voucher No. is generated.'
                  }
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkPaymentModalOpen(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                  >
                    Cancel
                  </button>

                  {/* RESTRICTED BUTTON: Disabled if 0 eligible staff or all already paid */}
                  <button
                    type="submit"
                    disabled={selectedBulkStaffList.length === 0}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl font-bold transition shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer"
                    title={
                      selectedBulkStaffList.length === 0 
                        ? `Restricted: All active staff and administrators have already been paid for ${selectedMonth}` 
                        : `Disburse to ${selectedBulkStaffList.length} staff`
                    }
                  >
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>
                      {selectedBulkStaffList.length === 0 
                        ? `Already Disbursed for ${selectedMonth} — Second Payment Restricted` 
                        : `Confirm & Disburse All (${selectedBulkStaffList.length} Staff • ₹${bulkCalculations.net.toLocaleString('en-IN')})`
                      }
                    </span>
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* POST-BULK PAYOUT PAYMENT CONFIRMATION MODAL (User Request) */}
      {bulkConfirmationModalOpen && bulkConfirmationData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 relative border border-slate-100 my-4 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setBulkConfirmationModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <FileCheck className="w-7 h-7 text-emerald-600" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                  Payment Payout Succeeded &amp; Recorded
                </span>
                <h3 className="text-base sm:text-xl font-black text-slate-900">
                  Bulk Salary Payment Confirmation Voucher
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Transactions logged into Accounts Ledger &amp; Voucher Archives. Print official landscape payment confirmation with Reference / UTR / Voucher No.
                </p>
              </div>
            </div>

            {/* Reference / UTR / Voucher No Banner */}
            <div className="mt-4 p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-500 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider">
                  Master Transaction Reference / UTR / Voucher No.
                </span>
                <div className="text-xl sm:text-2xl font-black font-mono text-emerald-950 flex items-center gap-2 mt-0.5">
                  <span>{bulkConfirmationData.masterReference}</span>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(bulkConfirmationData.masterReference, 'master-ref', e)}
                    className="p-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 transition cursor-pointer"
                    title="Copy Reference / UTR / Voucher No"
                  >
                    {copiedKey === 'master-ref' ? (
                      <Check className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Copy className="w-4 h-4 text-emerald-700" />
                    )}
                  </button>
                </div>
                <div className="text-xs text-emerald-800 mt-1">
                  Settled on: <strong>{bulkConfirmationData.disbursementDate}</strong> • Mode: <strong>{bulkConfirmationData.paymentMethod}</strong> • Cycle: <strong>{bulkConfirmationData.payrollMonth}</strong>
                </div>
              </div>

              {/* Print Confirmation PDF Button */}
              <div>
                <button
                  type="button"
                  onClick={() => handlePrintBulkConfirmationLandscape(bulkConfirmationData)}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Confirmation (Landscape PDF)</span>
                </button>
              </div>
            </div>

            {/* Payout Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Beneficiaries</span>
                <span className="text-lg font-black font-mono text-slate-900 mt-0.5 block">
                  {bulkConfirmationData.paidStaff.length} Active Staff
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold">Deactivated staff excluded</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Gross Salary Outflow</span>
                <span className="text-lg font-black font-mono text-blue-900 mt-0.5 block">
                  ₹{bulkConfirmationData.totalGross.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-rose-600 font-semibold">
                  Deductions: -₹{bulkConfirmationData.totalDeductions.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Net Bank Outflow</span>
                <span className="text-lg font-black font-mono text-emerald-900 mt-0.5 block">
                  ₹{bulkConfirmationData.totalNet.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold">100% Electronically Remitted</span>
              </div>
            </div>

            {/* Paid Personnel Roster Breakdown */}
            <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-100/70 border-b border-slate-200 font-bold text-slate-800 text-xs">
                Remittance Receipt Manifest ({bulkConfirmationData.paidStaff.length} Personnel)
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                {bulkConfirmationData.paidStaff.map(rec => (
                  <div key={rec.staff.id} className="p-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full overflow-hidden bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs flex-shrink-0">
                        {rec.staff.photoUrl ? (
                          <img src={rec.staff.photoUrl} alt={rec.staff.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{rec.staff.name.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-tight">
                          {rec.staff.name} <span className="font-mono text-[10px] text-blue-700">({rec.staff.employeeId})</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {rec.staff.designation} • {rec.staff.bankName || 'Bank'} A/C: {rec.staff.bankAccountNumber || 'N/A'} • <span className="font-mono text-slate-600">{rec.subVoucher}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-black text-emerald-800 text-xs">
                        ₹{rec.netSalary.toLocaleString('en-IN')}
                      </div>
                      <span className="text-[9px] text-slate-400">
                        Gross: ₹{rec.gross.toLocaleString('en-IN')} (Ded: -₹{rec.totalDeductions})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handlePrintBulkConfirmationLandscape(bulkConfirmationData)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Payment Confirmation (Landscape PDF)</span>
              </button>

              <button
                type="button"
                onClick={() => setBulkConfirmationModalOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

      {/* VIEW HISTORICAL VOUCHER MODAL */}
      {viewingVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 relative border border-slate-100 my-4 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setViewingVoucher(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Receipt className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bulk Salary Payment Confirmation Voucher Details
                </h3>
                <p className="text-xs text-slate-500">
                  Cycle: {viewingVoucher.payrollMonth} • Settled on {viewingVoucher.disbursementDate}
                </p>
              </div>
            </div>

            {/* Reference Banner */}
            <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Master Reference / UTR</span>
                <span className="text-base font-black font-mono text-emerald-950 block mt-0.5">{viewingVoucher.masterReference}</span>
                <span className="text-[10px] text-slate-500">Mode: <strong>{viewingVoucher.paymentMethod}</strong> • Recorded By: {viewingVoucher.recordedBy}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Net Remittance</span>
                <span className="text-xl font-black font-mono text-emerald-700 block mt-0.5">₹{viewingVoucher.totalNet.toLocaleString('en-IN')}</span>
                <span className="text-[10px] text-slate-500">Gross: ₹{viewingVoucher.totalGross.toLocaleString('en-IN')} • Ded: -₹{viewingVoucher.totalDeductions.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Staff Manifest */}
            <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-100/70 border-b border-slate-200 font-bold text-slate-800 text-xs">
                Beneficiaries Manifest ({viewingVoucher.paidStaff.length} Personnel)
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                {viewingVoucher.paidStaff.map((p, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full overflow-hidden bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs flex-shrink-0">
                        {p.photoUrl ? (
                          <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{p.name.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-tight">
                          {p.name} <span className="font-mono text-[10px] text-blue-700">({p.employeeId})</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {p.designation} • {p.bankName || 'Bank'} A/C: {p.bankAccountNumber || 'N/A'} • <span className="font-mono">{p.subVoucher}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-black text-emerald-800 text-xs">
                        ₹{p.netSalary.toLocaleString('en-IN')}
                      </div>
                      <span className="text-[9px] text-slate-400">
                        Gross: ₹{p.gross.toLocaleString('en-IN')} (Ded: -₹{p.totalDeductions})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handlePrintBulkConfirmationLandscape(viewingVoucher)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Confirmation (Landscape PDF)</span>
              </button>

              <button
                type="button"
                onClick={() => setViewingVoucher(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Single Edit Salary, Deductions & Bank Information Modal */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 my-4 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setEditingStaff(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Edit Salary &amp; Deductions Coordinates
                </h3>
                <p className="text-xs text-slate-500">
                  {editingStaff.name} ({editingStaff.employeeId})
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEditSalary} className="space-y-4 mt-4 text-xs">
              
              {/* Monthly Gross Salary */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Monthly Gross Salary (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={500}
                    value={editSalaryMonthly}
                    onChange={(e) => setEditSalaryMonthly(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold font-mono text-sm outline-none focus:bg-white focus:border-amber-600"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Annualized Package: ₹{((Number(editSalaryMonthly) || 0) * 12).toLocaleString('en-IN')} / year
                </p>
              </div>

              {/* User Request: Deductions & Taxes Amount (₹) Section */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-rose-600" />
                    <span>Deductions &amp; Taxes Amount (₹)</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500">
                    Statutory &amp; Company Withholdings
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Provident Fund (PF)
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={editDeductionPf}
                        onChange={(e) => setEditDeductionPf(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full pl-6 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-800 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Professional Tax (PT)
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={editDeductionPt}
                        onChange={(e) => setEditDeductionPt(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full pl-6 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-800 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      TDS / Income Tax
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={editDeductionTds}
                        onChange={(e) => setEditDeductionTds(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full pl-6 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-800 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Other Deductions
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={editDeductionOther}
                        onChange={(e) => setEditDeductionOther(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full pl-6 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-800 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Live total deductions & net calculation banner */}
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 text-[11px]">Total Deductions:</span>
                    <span className="font-mono font-bold text-rose-700 ml-1.5">
                      -₹{((Number(editDeductionPf) || 0) + (Number(editDeductionPt) || 0) + (Number(editDeductionTds) || 0) + (Number(editDeductionOther) || 0)).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Net Payable:</span>
                    <span className="font-mono font-black text-emerald-700 ml-1.5">
                      ₹{Math.max(0, (Number(editSalaryMonthly) || 0) - ((Number(editDeductionPf) || 0) + (Number(editDeductionPt) || 0) + (Number(editDeductionTds) || 0) + (Number(editDeductionOther) || 0))).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold outline-none focus:bg-white focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold outline-none focus:bg-white focus:border-amber-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank, State Bank of India"
                  value={editBankName}
                  onChange={(e) => setEditBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 outline-none focus:bg-white focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50100449102911"
                    value={editBankAccountNumber}
                    onChange={(e) => setEditBankAccountNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 outline-none focus:bg-white focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bank IFSC Code
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. HDFC0000084"
                    value={editBankIfsc}
                    onChange={(e) => setEditBankIfsc(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 uppercase outline-none focus:bg-white focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition shadow-md shadow-amber-600/20 cursor-pointer"
                >
                  Save Salary Changes
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Single Disburse Salary Payout Modal */}
      {disburseStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setDisburseStaff(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Record Salary Disbursement
                </h3>
                <p className="text-xs text-slate-500">
                  Month: {selectedMonth} • {disburseStaff.name}
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmDisbursement} className="space-y-4 mt-4 text-xs">
              
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee ID:</span>
                  <span className="font-mono font-bold text-slate-900">{disburseStaff.employeeId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Beneficiary:</span>
                  <span className="font-bold text-slate-900">{disburseStaff.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bank &amp; Account:</span>
                  <span className="font-mono font-bold text-slate-900">{disburseStaff.bankName || 'N/A'} - {disburseStaff.bankAccountNumber || 'N/A'}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-600 font-medium">Monthly Gross:</span>
                  <span className="font-mono font-bold text-slate-800">
                    ₹{(disburseStaff.salaryMonthly || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rose-600 font-medium">Total Deductions:</span>
                  <span className="font-mono font-bold text-rose-700">
                    -₹{getStaffDeductions(disburseStaff).totalDeductions.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                  <span className="font-bold text-slate-800">Net Salary to Disburse:</span>
                  <span className="font-mono font-black text-sm text-emerald-700">
                    ₹{getStaffDeductions(disburseStaff).netSalary.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Disbursement Date *
                </label>
                <input
                  type="date"
                  required
                  value={disburseDate}
                  onChange={(e) => setDisburseDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 outline-none focus:bg-white focus:border-emerald-600 font-mono cursor-pointer"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Mode *
                </label>
                <select
                  value={disbursePaymentMethod}
                  onChange={(e) => setDisbursePaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold outline-none focus:bg-white focus:border-emerald-600"
                >
                  <option value="Bank Transfer">Bank Transfer (NEFT / RTGS / IMPS)</option>
                  <option value="UPI">UPI Instant Remittance</option>
                  <option value="Cheque">Corporate Laboratory Cheque</option>
                  <option value="Cash">Cash Voucher</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Bank Reference / UTR / Voucher No
                </label>
                <input
                  type="text"
                  required
                  value={disburseReference}
                  onChange={(e) => setDisburseReference(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDisburseStaff(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  Confirm Payout
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};