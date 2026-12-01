import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { ExpenseRecord, PaymentMethod } from '../../types';
import { printIsolatedContent } from '../../utils/printUtils';
import { 
  Wallet, 
  Search, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  CreditCard, 
  TrendingUp, 
  FileText, 
  X,
  CheckCircle,
  RotateCw,
  Printer,
  Download,
  Edit2,
  Trash2,
  Calendar,
  Copy,
  Check,
  AlertCircle,
  Filter,
  DollarSign,
  Receipt,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const AccountsExpenses: React.FC = () => {
  const { expenses, bookings, addExpense, updateExpense, deleteExpense, settings, refreshData } = useLab();

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<ExpenseRecord | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Copy & Toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // New Expense Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseRecord['category']>('Reagent Purchase');
  const [amount, setAmount] = useState(5000);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [vendorName, setVendorName] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Edit Expense Form states
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<ExpenseRecord['category']>('Reagent Purchase');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [editVendorName, setEditVendorName] = useState('');
  const [editBillNumber, setEditBillNumber] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editRecordedBy, setEditRecordedBy] = useState('');

  // 1-Click Copy helper
  const handleCopy = (text: string, key: string, label: string) => {
    if (!text || text === '—') return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
    }

    setCopiedKey(key);
    setToastMsg(`Copied ${label}: ${text}`);
    setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Filtered Expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      // Search query check across title, category, vendor, bill number, payment method, id
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        exp.title.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        (exp.vendorName && exp.vendorName.toLowerCase().includes(q)) ||
        (exp.billNumber && exp.billNumber.toLowerCase().includes(q)) ||
        exp.paymentMethod.toLowerCase().includes(q) ||
        exp.id.toLowerCase().includes(q) ||
        (exp.recordedBy && exp.recordedBy.toLowerCase().includes(q))
      );

      // Category check
      const matchesCategory = selectedCategory === 'ALL' || exp.category === selectedCategory;

      // Calendar Date range check (exp.date is YYYY-MM-DD or ISO string)
      const expDateOnly = exp.date ? exp.date.split('T')[0] : '';
      let matchesDate = true;
      if (fromDate) {
        if (!expDateOnly || expDateOnly < fromDate) matchesDate = false;
      }
      if (toDate) {
        if (!expDateOnly || expDateOnly > toDate) matchesDate = false;
      }

      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [expenses, searchQuery, selectedCategory, fromDate, toDate]);

  // Pagination calculations
  const totalEntries = filteredExpenses.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedExpenses = filteredExpenses.slice(startIndex, endIndex);

  // Financial calculations
  const totalIncome = bookings.reduce((sum, b) => sum + b.paidAmount, 0);
  const totalFilteredExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const overallTotalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalFilteredExpenses;

  // Split by Payment Method
  const upiCollected = bookings.filter(b => b.paymentMethod === 'UPI').reduce((sum, b) => sum + b.paidAmount, 0);
  const cashCollected = bookings.filter(b => b.paymentMethod === 'Cash').reduce((sum, b) => sum + b.paidAmount, 0);
  const cardCollected = bookings.filter(b => b.paymentMethod.includes('Card')).reduce((sum, b) => sum + b.paidAmount, 0);

  // Filtered Expenses Payment Method breakdown
  const expBankTransfer = filteredExpenses.filter(e => e.paymentMethod === 'Bank Transfer').reduce((sum, e) => sum + e.amount, 0);
  const expUpi = filteredExpenses.filter(e => e.paymentMethod === 'UPI').reduce((sum, e) => sum + e.amount, 0);
  const expCash = filteredExpenses.filter(e => e.paymentMethod === 'Cash').reduce((sum, e) => sum + e.amount, 0);
  const expCard = filteredExpenses.filter(e => e.paymentMethod.includes('Card')).reduce((sum, e) => sum + e.amount, 0);

  // Handle Add Expense
  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !amount) return;

    addExpense({
      title,
      category,
      amount: Number(amount),
      paymentMethod,
      vendorName: vendorName.trim() || undefined,
      billNumber: billNumber.trim() || undefined,
      date: date || new Date().toISOString().split('T')[0],
      recordedBy: 'Vikram Joshi (Accountant)'
    });

    setModalOpen(false);
    setTitle('');
    setVendorName('');
    setBillNumber('');
    setAmount(5000);
    setToastMsg(`Recorded expense: "${title}" (₹${amount})`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Open Edit Modal
  const handleOpenEdit = (exp: ExpenseRecord) => {
    setEditingExpense(exp);
    setEditTitle(exp.title);
    setEditCategory(exp.category);
    setEditAmount(exp.amount);
    setEditPaymentMethod(exp.paymentMethod);
    setEditVendorName(exp.vendorName || '');
    setEditBillNumber(exp.billNumber || '');
    setEditDate(exp.date ? exp.date.split('T')[0] : new Date().toISOString().split('T')[0]);
    setEditRecordedBy(exp.recordedBy || 'Accounts Desk');
  };

  // Save Edit
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense || !editTitle.trim()) return;

    updateExpense(editingExpense.id, {
      title: editTitle.trim(),
      category: editCategory,
      amount: Number(editAmount) || 0,
      paymentMethod: editPaymentMethod,
      vendorName: editVendorName.trim() || undefined,
      billNumber: editBillNumber.trim() || undefined,
      date: editDate || editingExpense.date,
      recordedBy: editRecordedBy.trim() || editingExpense.recordedBy
    });

    setEditingExpense(null);
    setToastMsg(`Updated expense: "${editTitle}" successfully!`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Confirm Delete
  const handleConfirmDelete = () => {
    if (!deletingExpense) return;
    deleteExpense(deletingExpense.id);
    setToastMsg(`Deleted expense: "${deletingExpense.title}" (₹${deletingExpense.amount})`);
    setDeletingExpense(null);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // PDF Print with Prominent Total Expenses Box & Bold Table Footer
  const handlePrintA4 = () => {
    const dateRangeLabel = fromDate || toDate
      ? `Audit Range: ${fromDate || 'Start'} to ${toDate || 'Today'}`
      : `Audit Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}`;

    const fullHtml = `
      <div style="max-width: 960px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1e3a8a;">${settings.labName}</h1>
            <p style="margin: 3px 0; font-size: 11px; color: #64748b;">${settings.tagline} • Ph: ${settings.phone} • NABL: ${settings.nablAccreditationNumber}</p>
            <p style="margin: 1px 0; font-size: 10px; color: #94a3b8;">${settings.address}, ${settings.cityState}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 14px; font-weight: 800; color: #dc2626; text-transform: uppercase; letter-spacing: 0.5px;">ACCOUNTS & DISBURSEMENT LEDGER</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px; font-weight: 600;">${dateRangeLabel}</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">Generated on: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Prominent Total Expenses Summary Box (User Request) -->
        <div style="margin: 16px 0 20px 0; padding: 16px 20px; background: #fff5f5; border: 2px solid #dc2626; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 4px rgba(220, 38, 38, 0.05);">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: #991b1b; font-weight: 800; letter-spacing: 0.5px;">
              TOTAL OPERATIONAL DISBURSEMENTS (EXPENSES)
            </div>
            <div style="font-size: 28px; font-weight: 900; color: #b91c1c; font-family: monospace; margin-top: 4px;">
              ₹${totalFilteredExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style="font-size: 11px; color: #7f1d1d; margin-top: 2px;">
              Total Entries: <b>${filteredExpenses.length}</b> records audited
            </div>
          </div>

          <div style="display: flex; gap: 16px; border-left: 1px dashed #fca5a5; padding-left: 20px; text-align: right;">
            <div>
              <div style="font-size: 10px; color: #64748b; font-weight: bold; text-transform: uppercase;">Bank Transfer</div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; font-family: monospace;">₹${expBankTransfer.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #64748b; font-weight: bold; text-transform: uppercase;">UPI Transfer</div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; font-family: monospace;">₹${expUpi.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #64748b; font-weight: bold; text-transform: uppercase;">Cash Currency</div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; font-family: monospace;">₹${expCash.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>

        <!-- Expenses Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Date</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Expense ID</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Expense Title</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Category</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Vendor / Payee & Bill No</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Payment Method</th>
              <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${filteredExpenses.length === 0 ? `
              <tr>
                <td colspan="7" style="padding: 24px; text-align: center; color: #94a3b8; font-style: italic;">
                  No expense records found matching the selected audit criteria.
                </td>
              </tr>
            ` : filteredExpenses.map((exp, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 7px 10px; font-family: monospace; color: #475569;">${exp.date ? exp.date.split('T')[0] : '—'}</td>
                <td style="padding: 7px 10px; font-family: monospace; font-weight: bold; color: #2563eb;">${exp.id}</td>
                <td style="padding: 7px 10px; font-weight: 700; color: #0f172a;">${exp.title}</td>
                <td style="padding: 7px 10px;">
                  <span style="background: #e2e8f0; color: #334155; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 600;">
                    ${exp.category}
                  </span>
                </td>
                <td style="padding: 7px 10px; color: #334155;">
                  ${exp.vendorName || '—'} ${exp.billNumber ? `<span style="font-family: monospace; color: #64748b;">(${exp.billNumber})</span>` : ''}
                </td>
                <td style="padding: 7px 10px; color: #475569;">${exp.paymentMethod}</td>
                <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: #dc2626;">
                  ₹${exp.amount.toFixed(2)}
                </td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #fee2e2; border-top: 2px solid #dc2626; font-weight: 900; color: #991b1b;">
              <td colspan="6" style="padding: 10px 12px; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">
                TOTAL EXPENSES DISBURSED (${filteredExpenses.length} ITEMS)
              </td>
              <td style="padding: 10px 12px; text-align: right; font-family: monospace; font-size: 13px; font-weight: 900; color: #b91c1c;">
                ₹${totalFilteredExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Sign-off & Audit Notice -->
        <div style="margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 16px; border-top: 1px solid #cbd5e1;">
          <div style="font-size: 10px; color: #64748b;">
            <div>Confidential Laboratory Financial Ledger • LDMS Treasury & Disbursement Audit</div>
            <div>Authorized Accounts Officer • All vouchers audited against original vendor tax invoices.</div>
          </div>
          <div style="text-align: center;">
            <div style="font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a; margin-bottom: 4px;">VIKRAM JOSHI</div>
            <div style="border-top: 1px solid #0f172a; width: 140px; margin: 0 auto; padding-top: 2px; font-size: 10px; color: #475569;">
              Chief Financial Officer
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(fullHtml, { isThermal: false, title: 'Disbursement_Expenses_Ledger_Report' });
  };

  // Export to CSV / Excel
  const handleExportCSV = () => {
    let csv = 'Date,Expense ID,Expense Title,Category,Vendor Name,Bill Number,Payment Method,Amount (INR),Recorded By\n';
    
    filteredExpenses.forEach(exp => {
      const dateVal = exp.date ? exp.date.split('T')[0] : '';
      const vName = (exp.vendorName || '').replace(/"/g, '""');
      const bNo = (exp.billNumber || '').replace(/"/g, '""');
      const titleClean = exp.title.replace(/"/g, '""');
      const recBy = (exp.recordedBy || '').replace(/"/g, '""');
      csv += `"${dateVal}","${exp.id}","${titleClean}","${exp.category}","${vName}","${bNo}","${exp.paymentMethod}",${exp.amount.toFixed(2)},"${recBy}"\n`;
    });

    // Add total row
    csv += `\n"TOTAL EXPENSES SUMMARY","","","${filteredExpenses.length} Records","","","",${totalFilteredExpenses.toFixed(2)},""\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `Disbursement_Expenses_Register_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setToastMsg(`Exported ${filteredExpenses.length} expense records to CSV / Excel!`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Categories list for quick filtering
  const categoriesList: ExpenseRecord['category'][] = [
    'Reagent Purchase',
    'Equipment Maintenance',
    'Utilities & Power',
    'Staff Salary',
    'Consumables',
    'Rent',
    'Miscellaneous'
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Treasury, Cash Counter & Expenses
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Accounts & Financial Ledger
          </h2>
        </div>

        {/* Action Buttons: Refresh, PDF Print, Excel Export, Record Expense */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Financial Ledger"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handlePrintA4}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition hover:border-slate-400"
            title="Print PDF Report (A4) with Total Expenses"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Print PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition hover:border-slate-400"
            title="Export Disbursed Expenses to CSV / Excel"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel / CSV</span>
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Record Laboratory Expense</span>
          </button>
        </div>
      </div>

      {/* P&L Financial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        
        {/* Total Collected Inflow */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Collected Inflow</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-emerald-700 mt-3 font-mono">
            ₹{totalIncome.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            UPI: ₹{upiCollected} • Cash: ₹{cashCollected} • Cards: ₹{cardCollected}
          </div>
        </div>

        {/* Operational Outflow (Expenses) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Operational Outflow (Expenses)</span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-red-600 mt-3 font-mono">
            ₹{totalFilteredExpenses.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>{filteredExpenses.length} filtered entries</span>
            {filteredExpenses.length !== expenses.length && (
              <span className="text-[10px] text-slate-400 font-mono">(All: ₹{overallTotalExpenses.toLocaleString('en-IN')})</span>
            )}
          </div>
        </div>

        {/* Net Operating Margin */}
        <div className="bg-gradient-to-br from-blue-700 to-teal-800 text-white p-6 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-blue-100">
            <span>Net Operating Margin</span>
            <TrendingUp className="w-4 h-4 text-teal-300" />
          </div>
          <div className="text-3xl font-extrabold text-white mt-3 font-mono">
            ₹{netProfit.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-teal-200 mt-1">
            Calculated live from database records
          </div>
        </div>

      </div>

      {/* Main Expenses Register Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        {/* Table Title Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Disbursement & Expenses Register
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg border border-slate-200 font-mono">
              Showing: {filteredExpenses.length} / {expenses.length} Entries
            </span>
          </div>
        </div>

        {/* Filter Controls: Search with Red Cross Sign & Calendar Date Pickers */}
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search bar with Red Cross Sign */}
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search expenses, title, category, vendor, bill no..."
              className="w-full pl-9 pr-10 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition shadow-2xs"
            />
            {/* Red Cross Sign to clear search */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Show entries dropdown & Calendar Date Pickers + Category Selector */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            
            {/* Show entries dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-transparent text-slate-700 text-xs font-bold outline-none cursor-pointer"
              >
                {[10, 20, 30, 40, 50, 100].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">entries</span>
            </div>

            {/* Category Dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-slate-700 text-xs font-medium outline-none cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                {categoriesList.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* From Date Picker */}
            <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500">From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
              />
              {fromDate && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setCurrentPage(1);
                  }}
                  className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                  title="Clear from date"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* To Date Picker */}
            <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
              />
              {toDate && (
                <button
                  type="button"
                  onClick={() => {
                    setToDate('');
                    setCurrentPage(1);
                  }}
                  className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                  title="Clear to date"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Reset Dates / Filters Button */}
            {(fromDate || toDate || searchQuery || selectedCategory !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setSearchQuery('');
                  setSelectedCategory('ALL');
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold transition border border-red-200"
                title="Reset all filters"
              >
                Reset Filters
              </button>
            )}

          </div>

        </div>

        {/* Expenses Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense ID</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Vendor & Bill No</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No expense disbursements match your search or filter.</p>
                    <p className="text-[11px] text-slate-400 mt-1">Try clearing your search query or calendar date range.</p>
                  </td>
                </tr>
              ) : (
                paginatedExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition">
                    
                    {/* Date */}
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {exp.date ? exp.date.split('T')[0] : '—'}
                    </td>

                    {/* Expense ID with 1-Click Copy */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-blue-600">
                          {exp.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(exp.id, `exp-id-${exp.id}`, 'Expense ID')}
                          className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition"
                          title="Copy Expense ID"
                        >
                          {copiedKey === `exp-id-${exp.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Title */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {exp.title}
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-medium border border-slate-200">
                        {exp.category}
                      </span>
                    </td>

                    {/* Vendor & Bill No */}
                    <td className="py-3 px-4 text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <span>{exp.vendorName || '—'}</span>
                        {exp.billNumber && (
                          <div className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-600 border border-slate-200">
                            <span>{exp.billNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(exp.billNumber!, `bill-${exp.id}`, 'Bill Number')}
                              className="text-slate-400 hover:text-slate-700 transition"
                              title="Copy Bill Number"
                            >
                              {copiedKey === `bill-${exp.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Method */}
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {exp.paymentMethod}
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-red-600 text-sm">
                      ₹{exp.amount.toFixed(2)}
                    </td>

                    {/* Actions: Edit & Delete (User Request) */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(exp)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Edit Expense"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingExpense(exp)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete Expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

            {/* Total Expenses Summary Footer Row (User Request) */}
            <tfoot className="border-t-2 border-slate-300 bg-slate-100/90 font-bold">
              <tr>
                <td colSpan={6} className="py-3.5 px-4 text-slate-900 uppercase tracking-wide text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-red-600" />
                      TOTAL EXPENSES DISBURSED
                    </span>
                    <span className="text-[11px] font-normal text-slate-500 font-mono">
                      {filteredExpenses.length} Records Calculated
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-mono font-extrabold text-red-600 text-sm">
                  ₹{totalFilteredExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4"></td>
              </tr>
            </tfoot>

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

      {/* Record Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-slate-900">
                Record Operational Expense
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter reagent procurement, utility bill, maintenance, or petty cash expense.
            </p>

            <form onSubmit={handleCreateExpense} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Roche Chemistry Calibrator Pack"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {categoriesList.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Disbursement Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="Bank Transfer">Bank Transfer / NEFT</option>
                    <option value="UPI">UPI Payment</option>
                    <option value="Cash">Cash Currency</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="Vendor company"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice / Bill Number</label>
                  <input
                    type="text"
                    value={billNumber}
                    onChange={(e) => setBillNumber(e.target.value)}
                    placeholder="e.g. BD-88418"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Expense Modal (User Request) */}
      {editingExpense && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Expense Entry
                  </h3>
                  <span className="text-[11px] font-mono text-blue-600">{editingExpense.id}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingExpense(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Update expense description, classification, vendor billing, or disbursed amount.
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {categoriesList.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editAmount}
                    onChange={(e) => setEditAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-red-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="Bank Transfer">Bank Transfer / NEFT</option>
                    <option value="UPI">UPI Payment</option>
                    <option value="Cash">Cash Currency</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    value={editVendorName}
                    onChange={(e) => setEditVendorName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice / Bill Number</label>
                  <input
                    type="text"
                    value={editBillNumber}
                    onChange={(e) => setEditBillNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recorded By</label>
                <input
                  type="text"
                  value={editRecordedBy}
                  onChange={(e) => setEditRecordedBy(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none text-slate-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (User Request) */}
      {deletingExpense && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Expense Entry</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Expense ID:</span>
                <span className="font-mono font-bold text-slate-800">{deletingExpense.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Title:</span>
                <span className="font-semibold text-slate-800 text-right">{deletingExpense.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="text-slate-700">{deletingExpense.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Disbursed Amount:</span>
                <span className="font-mono font-bold text-red-600">₹{deletingExpense.amount.toFixed(2)}</span>
              </div>
              {deletingExpense.vendorName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Vendor:</span>
                  <span className="text-slate-700">{deletingExpense.vendorName}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 mb-5">
              Are you sure you want to permanently remove this expense record from the laboratory financial ledger?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingExpense(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold shadow-xs transition"
              >
                Yes, Delete Expense
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
