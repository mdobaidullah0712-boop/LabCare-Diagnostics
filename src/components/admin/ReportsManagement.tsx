import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { DiagnosticReport, Gender } from '../../types';
import { 
  FileText, 
  Search, 
  Download, 
  Eye, 
  Printer, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  QrCode,
  RotateCcw,
  RotateCw,
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Trash2,
  Pencil
} from 'lucide-react';
import { PrintableDiagnosticReport } from '../reports/PrintableDiagnosticReport';

export const ReportsManagement: React.FC = () => {
  const { reports, patients, settings, deleteReport, updateReportDemographics, refreshData } = useLab();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedReportForPreview, setSelectedReportForPreview] = useState<DiagnosticReport | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  // Patient Demographics Edit Modal State
  const [editingReport, setEditingReport] = useState<DiagnosticReport | null>(null);
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState<number | ''>('');
  const [editGender, setEditGender] = useState<Gender>('Male');
  const [editMobile, setEditMobile] = useState('');
  const [editParentOrSpouse, setEditParentOrSpouse] = useState('');
  const [editReferringDoctor, setEditReferringDoctor] = useState('');

  const handleOpenEditModal = (r: DiagnosticReport) => {
    setEditingReport(r);
    setEditName(r.patientName || '');
    setEditAge(r.age ?? '');
    setEditGender(r.gender || 'Male');
    setEditMobile(r.mobile || '');
    setEditParentOrSpouse(r.parentOrSpouseName || '');
    setEditReferringDoctor(r.referringDoctorName || '');
  };

  const handleSaveDemographics = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    if (!editName.trim()) {
      alert('Patient full name is required.');
      return;
    }
    const cleanMob = editMobile.replace(/\D/g, '').trim();
    if (!cleanMob || cleanMob.length < 10) {
      alert('Valid 10-digit mobile number is required.');
      return;
    }

    updateReportDemographics(editingReport.id, {
      patientName: editName.trim(),
      age: Number(editAge) || 0,
      gender: editGender,
      mobile: cleanMob,
      parentOrSpouseName: editParentOrSpouse.trim(),
      referringDoctorName: editReferringDoctor.trim()
    });

    setCopyToast(`Demographics for ${editName.trim()} updated successfully!`);
    setTimeout(() => setCopyToast(null), 3500);
    setEditingReport(null);
  };

  // Robust clipboard copy handler with fallback for HTTP / non-secure origins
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
    setCopyToast(`Copied ${label}: ${text}`);
    setTimeout(() => {
      setCopiedKey(prev => (prev === key ? null : prev));
    }, 2000);
    setTimeout(() => {
      setCopyToast(null);
    }, 3500);
  };

  const filteredReports = reports.filter(r => {
    const matchesSearch = r.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.reportNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.patientRef.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || r.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalEntries = filteredReports.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedReports = filteredReports.slice(startIndex, endIndex);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Diagnostic Reports Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Full diagnostic reports archive.
          </p>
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
            title="Refresh Diagnostic Reports"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search report number, patient, or Ref ID..."
            className="w-full pl-10 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-red-500 hover:text-red-700 rounded-md hover:bg-red-50 transition cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs font-semibold">
            {['ALL', 'PUBLISHED', 'AWAITING_VERIFICATION', 'UNDER_PROCESSING', 'PENDING_ENTRY'].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setFilterStatus(st);
                  setCurrentPage(1);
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
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Report Number</th>
                <th className="py-3 px-4">Patient Ref / ID</th>
                <th className="py-3 px-4">Patient Demographics</th>
                <th className="py-3 px-4">Test Profile</th>
                <th className="py-3 px-4">Referring Doctor</th>
                <th className="py-3 px-4">Authorizing Pathologist</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Downloads</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedReports.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No diagnostic reports found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedReports.map((r) => {
                const isPublished = r.status === 'PUBLISHED';
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-700 block">{r.reportNumber}</span>
                      <span className="text-[10px] text-slate-400 font-mono">v{r.version}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {(() => {
                        const matchedPatient = patients.find(p => p.id === r.patientId || p.refNumber.toUpperCase() === r.patientRef.toUpperCase());
                        const patientRefVal = r.patientRef || matchedPatient?.refNumber || 'GC-2026-XXXX';
                        const patientIdVal = r.patientId || matchedPatient?.id;

                        return (
                          <div className="space-y-1">
                            {/* Patient Ref with Copy Button */}
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200 text-xs inline-block shadow-2xs">
                                {patientRefVal}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(patientRefVal, 'Patient Ref', `ref-${r.id}`)}
                                className={`p-1 rounded-md transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold ${
                                  copiedKey === `ref-${r.id}`
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                                }`}
                                title={`Copy Patient Ref (${patientRefVal})`}
                              >
                                {copiedKey === `ref-${r.id}` ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-[9px]">Copied</span>
                                  </>
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>

                            {/* Patient ID with Copy Button */}
                            {patientIdVal && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {patientIdVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(patientIdVal, 'Patient ID', `id-${r.id}`)}
                                  className={`p-0.5 px-1 rounded transition cursor-pointer flex items-center gap-0.5 text-[9px] font-semibold ${
                                    copiedKey === `id-${r.id}`
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200'
                                  }`}
                                  title={`Copy Patient ID (${patientIdVal})`}
                                >
                                  {copiedKey === `id-${r.id}` ? (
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
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 block">{r.patientName}</span>
                          <span className="text-[10px] text-slate-500 font-medium block">
                            {r.age} Yrs • {r.gender} • +91 {r.mobile}
                          </span>
                          {r.parentOrSpouseName && (
                            <span className="text-[10px] text-slate-400 block font-normal">
                              Rel: {r.parentOrSpouseName}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(r)}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer flex-shrink-0 shadow-2xs"
                          title={`Edit patient demographics for ${r.patientName}`}
                        >
                          <Pencil className="w-3 h-3 text-amber-600" />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <span className="font-medium text-slate-800 line-clamp-1">
                        {r.testGroups.map(g => g.testName).join(', ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {r.referringDoctorName || 'Self'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-800 font-medium block">
                        {r.pathologistName || 'Awaiting Sign'}
                      </span>
                      <span className="text-[10px] text-slate-400">Tech: {r.technicianName}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' :
                        r.status === 'AWAITING_VERIFICATION' ? 'bg-purple-100 text-purple-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {r.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block font-mono font-bold text-xs px-2.5 py-0.5 rounded-full ${
                        (r.downloadCount || 0) >= 3
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : (r.downloadCount || 0) > 0
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-600'
                      }`} title={`Patient Portal Downloads: ${r.downloadCount || 0} of 3 allowed`}>
                        {r.downloadCount || 0} / 3
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedReportForPreview(r)}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                          title="View / Print Diagnostic Report"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View / Print</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Are you sure you want to permanently delete report ${r.reportNumber} for ${r.patientName}?`)) {
                              deleteReport(r.id);
                              setCopyToast(`Report ${r.reportNumber} deleted successfully.`);
                              setTimeout(() => setCopyToast(null), 3500);
                            }
                          }}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                          title={`Delete report ${r.reportNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalEntries > 0 ? (
              <span>
                Showing <strong className="font-semibold text-slate-900">{startIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{endIndex}</strong> of <strong className="font-semibold text-slate-900">{totalEntries}</strong> entries
                {totalEntries < reports.length && (
                  <span className="text-slate-400 ml-1">(filtered from {reports.length} total entries)</span>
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
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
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
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Full Screen Diagnostic Report Modal */}
      {selectedReportForPreview && (
        <PrintableDiagnosticReport
          report={reports.find(r => r.id === selectedReportForPreview.id) || selectedReportForPreview}
          settings={settings}
          onClose={() => setSelectedReportForPreview(null)}
        />
      )}

      {/* Edit Patient Demographics Modal */}
      {editingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setEditingReport(null)}
              className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center flex-shrink-0">
                <Pencil className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Edit Patient Demographics
                </h3>
                <p className="text-xs text-slate-500">
                  Report: <strong className="font-mono text-blue-700">{editingReport.reportNumber}</strong> • Ref: <strong className="font-mono text-blue-700">{editingReport.patientRef}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveDemographics} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Patient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. Mohammad Farooq Siddiqui"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Age (Years) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={130}
                    value={editAge}
                    onChange={(e) => setEditAge(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 35"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gender *
                  </label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as Gender)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Contact Mobile Number *
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-slate-500 font-mono text-xs">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-r-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Parent / Spouse / Relative Name (Optional)
                </label>
                <input
                  type="text"
                  value={editParentOrSpouse}
                  onChange={(e) => setEditParentOrSpouse(e.target.value)}
                  placeholder="e.g. Md Israfil Sk (Father)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Referring Doctor / Clinician
                </label>
                <input
                  type="text"
                  value={editReferringDoctor}
                  onChange={(e) => setEditReferringDoctor(e.target.value)}
                  placeholder="e.g. Dr. Arvind Mehta, MD or Self / General OPD"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingReport(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Demographics</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification for Clipboard Copy & Report Actions */}
      {copyToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{copyToast}</span>
        </div>
      )}

    </div>
  );
};
