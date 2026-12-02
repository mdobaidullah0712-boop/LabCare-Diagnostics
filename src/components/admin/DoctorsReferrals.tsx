import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { Doctor } from '../../types';
import { printIsolatedContent } from '../../utils/printUtils';
import { escapeHtml } from '../../utils/security';
import { 
  UserPlus, 
  Search, 
  Plus, 
  Phone, 
  Mail, 
  Building, 
  DollarSign, 
  Award, 
  X, 
  RotateCw,
  Edit2,
  Trash2,
  Calendar,
  Percent,
  Printer,
  Download,
  Check,
  AlertCircle,
  MapPin,
  TrendingUp,
  Users,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const DoctorsReferrals: React.FC = () => {
  const { doctors, bookings, addDoctor, updateDoctor, deleteDoctor, settings, refreshData } = useLab();
  
  // Search & Calendar Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add / Edit Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  
  // Form fields (un-prefilled for new registrations)
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [commissionPercent, setCommissionPercent] = useState<number | ''>(10);
  const [joinedDate, setJoinedDate] = useState('');
  const [formError, setFormError] = useState('');

  // Quick % inline edit modal state
  const [quickPercentDoctor, setQuickPercentDoctor] = useState<Doctor | null>(null);
  const [quickPercentValue, setQuickPercentValue] = useState<number | ''>(10);

  // Open "Add New Referral Management" modal (User Request)
  const handleOpenAdd = () => {
    setEditingDoctor(null);
    const nextCode = `DOC-${100 + doctors.length + 1}`;
    setId(nextCode);
    setName('');
    setQualification('');
    setSpecialization('');
    setHospital('');
    setMobile('');
    setEmail('');
    setAddress('');
    setCommissionPercent(10);
    setJoinedDate(new Date().toISOString().split('T')[0]);
    setFormError('');
    setIsModalOpen(true);
  };

  // Open "Edit Referral Management" modal (User Request)
  const handleOpenEdit = (doc: Doctor) => {
    setEditingDoctor(doc);
    setId(doc.id);
    setName(doc.name);
    setQualification(doc.qualification || '');
    setSpecialization(doc.specialization || '');
    setHospital(doc.hospital || '');
    setMobile(doc.mobile || '');
    setEmail(doc.email || '');
    setAddress(doc.address || '');
    setCommissionPercent(doc.commissionPercent !== undefined ? doc.commissionPercent : 10);
    setJoinedDate(doc.joinedDate || '2026-01-15');
    setFormError('');
    setIsModalOpen(true);
  };

  // Delete doctor / referral partner (User Request)
  const handleDelete = (doc: Doctor) => {
    if (confirm(`Are you sure you want to delete referral partner "${doc.name}" (${doc.id})?`)) {
      deleteDoctor(doc.id);
      setToastMsg(`Referral doctor ${doc.name} successfully deleted.`);
      setTimeout(() => setToastMsg(null), 3000);
    }
  };

  // Save Add / Edit
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Doctor Name is required.');
      return;
    }
    const cleanMobile = mobile.replace(/\D/g, '').trim();
    if (cleanMobile && cleanMobile.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const commRate = commissionPercent === '' ? 0 : Number(commissionPercent);
    if (isNaN(commRate) || commRate < 0 || commRate > 100) {
      setFormError('Commission percentage must be a number between 0% and 100%.');
      return;
    }

    const payload = {
      id: id.trim() || `DOC-${100 + doctors.length + 1}`,
      name: name.trim(),
      qualification: qualification.trim(),
      specialization: specialization.trim(),
      hospital: hospital.trim(),
      mobile: cleanMobile || '9820000000',
      email: email.trim(),
      address: address.trim(),
      commissionPercent: commRate,
      joinedDate: joinedDate || new Date().toISOString().split('T')[0],
      totalReferredCount: editingDoctor ? editingDoctor.totalReferredCount : 0,
      totalRevenueGenerated: editingDoctor ? editingDoctor.totalRevenueGenerated : 0
    };

    if (editingDoctor) {
      updateDoctor(editingDoctor.id, payload);
      setToastMsg(`Referral partner ${payload.name} updated successfully.`);
      setTimeout(() => setToastMsg(null), 3000);
      setIsModalOpen(false);
    } else {
      const res = addDoctor(payload);
      if (!res.success) {
        setFormError(res.error || 'Failed to create doctor record.');
        return;
      }
      setToastMsg(`New referral partner ${payload.name} registered successfully.`);
      setTimeout(() => setToastMsg(null), 3000);
      setIsModalOpen(false);
    }
  };

  // Quick % Save
  const handleQuickSavePercent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPercentDoctor) return;
    const newRate = quickPercentValue === '' ? 0 : Number(quickPercentValue);
    if (isNaN(newRate) || newRate < 0 || newRate > 100) {
      alert('Please enter a valid percentage between 0 and 100.');
      return;
    }
    updateDoctor(quickPercentDoctor.id, { commissionPercent: newRate });
    setToastMsg(`Incentive rate for ${quickPercentDoctor.name} updated to ${newRate}%.`);
    setTimeout(() => setToastMsg(null), 3000);
    setQuickPercentDoctor(null);
  };

  // Filter doctors by Search Query and Calendar Range
  const filteredDoctors = doctors.filter(doc => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.id.toLowerCase().includes(q) ||
      doc.hospital.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q) ||
      doc.mobile.includes(q) ||
      doc.email.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    // Calendar Filter (From & To dates)
    if (startDate || endDate) {
      const docDate = doc.joinedDate || '2026-01-15';
      if (startDate && docDate < startDate) return false;
      if (endDate && docDate > endDate) return false;
    }

    return true;
  });

  const totalEntries = filteredDoctors.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedDoctors = filteredDoctors.slice(startIndex, endIndex);

  // Calculate Referral Analytics
  const totalDoctors = filteredDoctors.length;
  const totalPatients = filteredDoctors.reduce((sum, d) => sum + (d.totalReferredCount || 0), 0);
  const totalRevenue = filteredDoctors.reduce((sum, d) => sum + (d.totalRevenueGenerated || 0), 0);
  const totalCommission = filteredDoctors.reduce((sum, d) => {
    const comm = Math.round((d.totalRevenueGenerated || 0) * (d.commissionPercent || 0) / 100);
    return sum + comm;
  }, 0);
  const uniqueHospitals = new Set(filteredDoctors.map(d => d.hospital).filter(Boolean)).size;

  // Print PDF
  const handlePrintPDF = () => {
    const html = `
      <div style="width: 100%; max-width: 1200px; margin: 0 auto; padding: 14px; font-family: -apple-system, sans-serif; color: #0f172a;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)}</p>
            <p style="margin: 1px 0; font-size: 9px; color: #94a3b8;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 13px; font-weight: 800; color: #1e40af; text-transform: uppercase;">CLINICAL REFERRAL NETWORK &amp; DOCTORS MASTER REGISTER</div>
            <div style="font-size: 9px; color: #64748b; margin-top: 2px;">Export Date: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div style="display: flex; gap: 24px; background: #f8fafc; border: 1.5px solid #2563eb; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px;">
          <div><span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold;">TOTAL REFERRAL DOCTORS</span><div style="font-size: 16px; font-weight: 800; color: #0f172a;">${totalDoctors}</div></div>
          <div><span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold;">TOTAL REFERRED PATIENTS</span><div style="font-size: 16px; font-weight: 800; color: #2563eb;">${totalPatients}</div></div>
          <div><span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold;">TOTAL REVENUE GENERATED</span><div style="font-size: 16px; font-weight: 800; color: #059669;">₹${totalRevenue.toLocaleString('en-IN')}</div></div>
          <div><span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold;">TOTAL INCENTIVE PAYABLE</span><div style="font-size: 16px; font-weight: 800; color: #d97706;">₹${totalCommission.toLocaleString('en-IN')}</div></div>
          <div><span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold;">ASSOCIATED CLINICS / HOSPITALS</span><div style="font-size: 16px; font-weight: 800; color: #7c3aed;">${uniqueHospitals}</div></div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 9.5px; line-height: 1.35;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Code</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Doctor Name &amp; Degree</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Specialization</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Hospital / Clinic</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Contact Phone &amp; Email</th>
              <th style="padding: 6px 8px; text-align: center; font-weight: 700;">Incentive Rate (%)</th>
              <th style="padding: 6px 8px; text-align: center; font-weight: 700;">Patients</th>
              <th style="padding: 6px 8px; text-align: right; font-weight: 700;">Revenue Generated</th>
              <th style="padding: 6px 8px; text-align: right; font-weight: 700;">Commission Payable</th>
            </tr>
          </thead>
          <tbody>
            ${filteredDoctors.map((d, i) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${i % 2 === 0 ? '#fff' : '#f8fafc'};">
                <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: #2563eb;">${escapeHtml(d.id)}</td>
                <td style="padding: 6px 8px;">
                  <strong style="color: #0f172a;">${escapeHtml(d.name)}</strong><br/>
                  <span style="color: #64748b; font-size: 8.5px;">${escapeHtml(d.qualification)}</span>
                </td>
                <td style="padding: 6px 8px; color: #0f766e; font-weight: 600;">${escapeHtml(d.specialization)}</td>
                <td style="padding: 6px 8px;">${escapeHtml(d.hospital)}</td>
                <td style="padding: 6px 8px;">
                  <strong>+91 ${escapeHtml(d.mobile)}</strong><br/>
                  <span style="color: #64748b; font-size: 8.5px;">${escapeHtml(d.email)}</span>
                </td>
                <td style="padding: 6px 8px; text-align: center;">
                  <strong style="color: #059669; background: #ecfdf5; padding: 2px 6px; border-radius: 4px; border: 1px solid #a7f3d0;">
                    ${escapeHtml(d.commissionPercent)}%
                  </strong>
                </td>
                <td style="padding: 6px 8px; text-align: center; font-weight: bold; font-family: monospace;">${escapeHtml(d.totalReferredCount)}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; font-weight: bold; color: #2563eb;">₹${d.totalRevenueGenerated.toLocaleString('en-IN')}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; font-weight: bold; color: #d97706;">₹${Math.round(d.totalRevenueGenerated * (d.commissionPercent || 0) / 100).toLocaleString('en-IN')}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; border-top: 2px solid #94a3b8; font-weight: bold;">
              <td colspan="6" style="padding: 8px;">TOTAL CLINICAL REFERRAL NETWORK SUMMARY (${totalDoctors} PARTNERS)</td>
              <td style="padding: 8px; text-align: center; font-family: monospace;">${totalPatients}</td>
              <td style="padding: 8px; text-align: right; font-family: monospace; color: #2563eb;">₹${totalRevenue.toLocaleString('en-IN')}</td>
              <td style="padding: 8px; text-align: right; font-family: monospace; color: #d97706;">₹${totalCommission.toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
    printIsolatedContent(html, { title: 'Doctors & Clinical Referral Register' });
  };

  // Excel / CSV Export
  const handleExportExcel = () => {
    const headers = [
      'Doctor Code',
      'Doctor Name',
      'Qualification',
      'Specialization',
      'Hospital / Clinic',
      'Mobile Number',
      'Email Address',
      'Address',
      'Commission / Incentive Rate (%)',
      'Joined Date',
      'Total Patients Referred',
      'Total Revenue Generated (INR)',
      'Estimated Incentive Payable (INR)'
    ];

    let csv = headers.map(h => `"${h}"`).join(',') + '\n';
    filteredDoctors.forEach(d => {
      const commPayable = Math.round((d.totalRevenueGenerated || 0) * (d.commissionPercent || 0) / 100);
      const row = [
        d.id,
        d.name,
        d.qualification,
        d.specialization,
        d.hospital,
        d.mobile,
        d.email,
        d.address || '',
        d.commissionPercent,
        d.joinedDate || '',
        d.totalReferredCount,
        d.totalRevenueGenerated,
        commPayable
      ];
      csv += row.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    csv += `\n"TOTALS","${filteredDoctors.length} Doctors","","","","","","","","",${totalPatients},${totalRevenue},${totalCommission}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Doctors_Referral_Management_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Clinical Referral Network
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-600" />
            Doctors Referral Management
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
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Doctor Directory"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* PDF Print Button */}
          <button
            type="button"
            onClick={handlePrintPDF}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition"
            title="Print Referral Register"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Print PDF</span>
          </button>

          {/* Excel Export Button */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition"
            title="Download Excel / CSV SpreadSheet"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>

          {/* Add New Referral Management Button (User Request) */}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Referral Management</span>
          </button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Referral Doctors</span>
          <span className="text-xl font-bold text-slate-900 font-mono mt-0.5 block">{totalDoctors}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Referred Patients</span>
          <span className="text-xl font-bold text-blue-700 font-mono mt-0.5 block">{totalPatients}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Revenue Generated</span>
          <span className="text-xl font-bold text-emerald-700 font-mono mt-0.5 block">₹{totalRevenue.toLocaleString('en-IN')}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Estimated Incentives</span>
          <span className="text-xl font-bold text-amber-700 font-mono mt-0.5 block">₹{totalCommission.toLocaleString('en-IN')}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Hospitals & Clinics</span>
          <span className="text-xl font-bold text-purple-700 font-mono mt-0.5 block">{uniqueHospitals}</span>
        </div>
      </div>

      {/* Search & Calendar Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        
        {/* Search Input with Red Cross Button (User Request) */}
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctor, hospital, specialization, mobile, code..."
            className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Calendar Range Filter (User Request) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent border-0 outline-none text-xs font-mono text-slate-700 cursor-pointer"
            />
            <span className="text-[11px] font-semibold text-slate-500 ml-1">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent border-0 outline-none text-xs font-mono text-slate-700 cursor-pointer"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition ml-1"
                title="Clear date filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                !startDate && !endDate ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
                setStartDate(firstDay);
                setEndDate(lastDay);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
            >
              This Month
            </button>
          </div>

          {/* Grid vs Table View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'GRID' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
              title="Cards Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'TABLE' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
              title="Data Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
          <div className="flex items-center gap-2 text-xs text-slate-600 ml-1">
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

      </div>

      {/* No Results Fallback */}
      {filteredDoctors.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Referral Partners Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No doctors match your search or date filter criteria. Try clearing the search query or date range.
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            {(searchQuery || startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStartDate('');
                  setEndDate('');
                }}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Clear All Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
            >
              + Add Referral Management
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE 1: DOCTORS GRID (Matches Screenshot with Edit, Delete & % Manually Add) */}
      {viewMode === 'GRID' && filteredDoctors.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedDoctors.map((doc) => {
            const commissionAmount = Math.round((doc.totalRevenueGenerated || 0) * (doc.commissionPercent || 0) / 100);
            return (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between relative group"
              >
                <div>
                  {/* Top Badge Row */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-100">
                      {doc.id}
                    </span>

                    {/* % Manually Add / Edit Badge (User Request) */}
                    <button
                      type="button"
                      onClick={() => {
                        setQuickPercentDoctor(doc);
                        setQuickPercentValue(doc.commissionPercent);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-2xs transition cursor-pointer"
                      title="Click to manually edit commission percentage"
                    >
                      <Percent className="w-3 h-3 text-emerald-600" />
                      <span>{doc.commissionPercent}% Incentive</span>
                      <Edit2 className="w-2.5 h-2.5 text-emerald-600 ml-0.5 opacity-60 group-hover:opacity-100" />
                    </button>
                  </div>

                  {/* Doctor Info */}
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {doc.name}
                  </h3>
                  <p className="text-xs font-semibold text-teal-700 mt-0.5">
                    {doc.specialization} {doc.qualification ? `(${doc.qualification})` : ''}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{doc.hospital || 'Private Clinical Practice'}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>+91 {doc.mobile}</span>
                    </div>
                    {doc.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="text-slate-500 truncate">{doc.email}</span>
                      </div>
                    )}
                    {doc.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="text-slate-500 truncate">{doc.address}</span>
                      </div>
                    )}
                    {doc.joinedDate && (
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>Registered: {doc.joinedDate}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Metrics + Action Buttons */}
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2 text-center text-xs mb-4">
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 font-semibold block">Total Patients</span>
                      <span className="font-bold text-slate-900 font-mono text-sm mt-0.5 block">{doc.totalReferredCount}</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 font-semibold block">Revenue</span>
                      <span className="font-bold text-blue-700 font-mono text-sm mt-0.5 block">₹{doc.totalRevenueGenerated.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="p-2 bg-emerald-50/70 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-emerald-700 font-semibold block">Incentive ({doc.commissionPercent}%)</span>
                      <span className="font-bold text-emerald-800 font-mono text-sm mt-0.5 block">₹{commissionAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  {/* Card Actions: Edit, Delete, and % Manually Add (User Request) */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickPercentDoctor(doc);
                        setQuickPercentValue(doc.commissionPercent);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-semibold border border-emerald-200 transition"
                      title="Manually set commission percentage"
                    >
                      <Percent className="w-3 h-3 text-emerald-600" />
                      <span>Set %</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(doc)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
                      title="Edit referral details"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(doc)}
                      className="p-1.5 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl text-xs font-semibold border border-slate-200 transition"
                      title="Delete referral partner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW MODE 2: MASTER TABLE VIEW */}
      {viewMode === 'TABLE' && filteredDoctors.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Doctor &amp; Hospital</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4 text-center">Incentive Rate</th>
                  <th className="py-3 px-4 text-center">Patients</th>
                  <th className="py-3 px-4 text-right">Revenue Generated</th>
                  <th className="py-3 px-4 text-right">Commission Payable</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedDoctors.map((doc) => {
                  const comm = Math.round((doc.totalRevenueGenerated || 0) * (doc.commissionPercent || 0) / 100);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">
                        {doc.id}
                        {doc.joinedDate && (
                          <span className="block text-[10px] text-slate-400 font-sans font-normal">{doc.joinedDate}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <strong className="text-slate-900 block">{doc.name}</strong>
                        <span className="text-[10px] text-slate-500 block">{doc.hospital || 'Private Clinic'}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-teal-700 font-semibold block">{doc.specialization}</span>
                        <span className="text-[10px] text-slate-400 block">{doc.qualification}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className="text-slate-800 font-bold block">+91 {doc.mobile}</span>
                        <span className="text-[10px] text-slate-400 font-sans block">{doc.email}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setQuickPercentDoctor(doc);
                            setQuickPercentValue(doc.commissionPercent);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                          title="Click to manually update %"
                        >
                          <Percent className="w-3 h-3 text-emerald-600" />
                          <span>{doc.commissionPercent}%</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-mono">
                        {doc.totalReferredCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-blue-700">
                        ₹{doc.totalRevenueGenerated.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        ₹{comm.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(doc)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition"
                            title="Edit Doctor Details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(doc)}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                            title="Delete Doctor"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Footer */}
      {filteredDoctors.length > 0 && (
        <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            <span>
              Showing <strong className="font-semibold text-slate-900">{startIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{endIndex}</strong> of <strong className="font-semibold text-slate-900">{totalEntries}</strong> entries
              {totalEntries < doctors.length && (
                <span className="text-slate-400 ml-1">(filtered from {doctors.length} total referral partners)</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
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
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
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
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ADD / EDIT REFERRAL MANAGEMENT MODAL (User Request) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-slate-100 my-8">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <UserPlus className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">
                {editingDoctor ? 'Edit Referral Partner Details' : 'Add New Referral Management'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter physician credentials, clinic association, contact details, and manual commission percentage rate.
            </p>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Doctor Code / ID */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Referral Code / ID *</label>
                  <input
                    type="text"
                    required
                    value={id}
                    onChange={(e) => setId(e.target.value.toUpperCase())}
                    placeholder="e.g. DOC-105"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>

                {/* Doctor Full Name */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Doctor Full Name with Title *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dr. Rajesh Sharma"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
                  />
                </div>

                {/* Qualification / Degree */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Qualifications / Degrees</label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g. MBBS, MD (General Medicine), FACC"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Specialization */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Clinical Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Cardiology, Pediatrics, Gynecology"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Hospital / Clinic Association */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hospital / Clinic Association</label>
                  <input
                    type="text"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    placeholder="e.g. Apollo Life Hospital, Mumbai"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Mobile */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">10-Digit Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="98200XXXXX"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="dr.name@hospital.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Association Date (Calendar) */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Association / Registration Date</label>
                  <input
                    type="date"
                    value={joinedDate}
                    onChange={(e) => setJoinedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
                  />
                </div>

                {/* Address */}
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Clinic / Hospital Residential Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Suite 401, Medical Enclave, Street, Area, City"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* % MANUALLY ADD SECTION (User Request) */}
                <div className="sm:col-span-2 p-4 bg-emerald-50/80 border-2 border-emerald-300 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-emerald-600" />
                      <span>Manually Add Referral Commission Rate (%): *</span>
                    </label>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
                      Current: {commissionPercent === '' ? 0 : commissionPercent}%
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        required
                        value={commissionPercent === '' ? '' : commissionPercent}
                        onChange={(e) => setCommissionPercent(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Enter manual percentage (e.g. 10, 12.5, 15)"
                        className="w-full pl-3 pr-8 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm font-bold text-emerald-950 outline-none focus:border-emerald-600 font-mono shadow-inner"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">%</span>
                    </div>

                    {/* Quick rate preset chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[5, 8, 10, 12, 15, 20, 25].map(rate => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setCommissionPercent(rate)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                            commissionPercent === rate
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="text-[11px] text-emerald-700 mt-2 font-medium">
                    Calculated Payout: On a ₹1,000 lab test booking, referring physician earns <strong>₹{((1000 * (Number(commissionPercent) || 0)) / 100).toFixed(0)}</strong> referral incentive.
                  </p>
                </div>

              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  {editingDoctor ? 'Save Changes' : 'Create Referral Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK PERCENTAGE EDIT MODAL (User Request) */}
      {quickPercentDoctor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-3">
              <Percent className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Update Commission Rate
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Manually set the referral incentive percentage for <strong>{quickPercentDoctor.name}</strong> ({quickPercentDoctor.id}).
            </p>

            <form onSubmit={handleQuickSavePercent} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Referral Incentive Rate (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    required
                    value={quickPercentValue === '' ? '' : quickPercentValue}
                    onChange={(e) => setQuickPercentValue(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-emerald-300 rounded-xl focus:bg-white focus:border-emerald-600 outline-none font-mono font-bold text-emerald-950 text-sm"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">%</span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[5, 8, 10, 12, 15, 20, 25].map(rate => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setQuickPercentValue(rate)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition border ${
                      quickPercentValue === rate
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setQuickPercentDoctor(null)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Save Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 border border-slate-700">
          <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

    </div>
  );
};
