import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { DiagnosticReport } from '../../types';
import { 
  UserCheck, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Eye, 
  FileText, 
  ShieldCheck, 
  Send, 
  Award,
  Sparkles,
  Printer,
  RotateCw,
  RotateCcw,
  Clock,
  Search,
  X,
  Filter,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PrintableDiagnosticReport } from '../reports/PrintableDiagnosticReport';

export const PathologistVerification: React.FC = () => {
  const { reports, verifyAndPublishReport, rejectReport, sendBackForCorrection, settings, refreshData, staff, currentStaffUser } = useLab();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Resolve Doctor's official details and uploaded digital signature
  const doctorStaff = staff.find(s => s.role === 'PATHOLOGIST') || currentStaffUser;
  const doctorSig = currentStaffUser?.signatureUrl || doctorStaff?.signatureUrl;

  // Filter tabs: 'AWAITING' (default), 'PUBLISHED', 'ALL'
  const [filterTab, setFilterTab] = useState<'AWAITING' | 'PUBLISHED' | 'ALL'>('AWAITING');
  const [searchQuery, setSearchQuery] = useState('');
  const [queuePageSize, setQueuePageSize] = useState<number>(10);
  const [queueCurrentPage, setQueueCurrentPage] = useState<number>(1);

  // Critical rule: Reports in PENDING_ENTRY or UNDER_PROCESSING must NEVER appear in Pathologist Verification Station!
  // Patient data only moves to this station when "Submit for Pathologist Verification" is clicked.
  const eligibleReports = reports.filter(r => 
    r.status === 'AWAITING_VERIFICATION' || r.status === 'PUBLISHED' || r.status === 'REJECTED'
  );

  const awaitingCount = reports.filter(r => r.status === 'AWAITING_VERIFICATION').length;
  const publishedCount = reports.filter(r => r.status === 'PUBLISHED').length;

  const filteredQueue = eligibleReports.filter(r => {
    const matchesTab = 
      filterTab === 'AWAITING' ? r.status === 'AWAITING_VERIFICATION' :
      filterTab === 'PUBLISHED' ? r.status === 'PUBLISHED' : true;
    
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      r.reportNumber.toLowerCase().includes(q) ||
      r.patientName.toLowerCase().includes(q) ||
      r.patientRef.toLowerCase().includes(q) ||
      (r.mobile && r.mobile.includes(q))
    );

    return matchesTab && matchesSearch;
  });

  const totalQueueEntries = filteredQueue.length;
  const totalQueuePages = Math.ceil(totalQueueEntries / queuePageSize) || 1;
  const queueStartIndex = (queueCurrentPage - 1) * queuePageSize;
  const queueEndIndex = Math.min(queueStartIndex + queuePageSize, totalQueueEntries);
  const paginatedQueue = filteredQueue.slice(queueStartIndex, queueEndIndex);

  const [activeReportId, setActiveReportId] = useState<string>(() => {
    const awaiting = reports.find(r => r.status === 'AWAITING_VERIFICATION');
    return awaiting ? awaiting.id : '';
  });

  const [remarksInput, setRemarksInput] = useState('');
  const [interpretationInput, setInterpretationInput] = useState('');
  const [correctionRemark, setCorrectionRemark] = useState('');
  const [previewModalReport, setPreviewModalReport] = useState<DiagnosticReport | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Selected report from eligible queue (or first available in filtered queue)
  const activeReport = eligibleReports.find(r => r.id === activeReportId) || (filteredQueue[0] || null);

  const handleApproveAndPublish = () => {
    if (!activeReport) return;
    verifyAndPublishReport(
      activeReport.id,
      doctorStaff?.name || 'Dr. Ananya Mukherjee, MD',
      doctorStaff?.designation || 'Chief Consultant Pathologist (Reg No: MCI-2008-4421)',
      remarksInput || activeReport.clinicalRemarks,
      interpretationInput || activeReport.interpretation,
      doctorSig
    );
    setActionNotice(`Report ${activeReport.reportNumber} for ${activeReport.patientName} has been verified, digitally signed with verified doctor signature, and published to the Patient Portal!`);

    // Advance to next awaiting report
    const nextAwaiting = reports.find(r => r.id !== activeReport.id && r.status === 'AWAITING_VERIFICATION');
    if (nextAwaiting) {
      setActiveReportId(nextAwaiting.id);
      setRemarksInput(nextAwaiting.clinicalRemarks || '');
      setInterpretationInput(nextAwaiting.interpretation || '');
    } else {
      setActiveReportId('');
    }
  };

  const handleReject = () => {
    if (!activeReport) return;
    const reason = prompt('Please enter clinical reason for rejection / re-run back to Technologist:');
    if (reason) {
      rejectReport(activeReport.id, reason);
      setActionNotice(`Report ${activeReport.reportNumber} was returned to Medical Technologist Workstation for re-run: "${reason}"`);
      const nextAwaiting = reports.find(r => r.id !== activeReport.id && r.status === 'AWAITING_VERIFICATION');
      if (nextAwaiting) {
        setActiveReportId(nextAwaiting.id);
        setRemarksInput(nextAwaiting.clinicalRemarks || '');
        setInterpretationInput(nextAwaiting.interpretation || '');
      } else {
        setActiveReportId('');
      }
    }
  };

  const handleSendBackForCorrection = () => {
    if (!activeReport) return;
    const remark = correctionRemark.trim();
    if (!remark) {
      alert('Please enter correction remarks before sending back to Medical Technologist Workstation.');
      return;
    }

    sendBackForCorrection(activeReport.id, remark);
    setActionNotice(`Report ${activeReport.reportNumber} for ${activeReport.patientName} was sent back to Medical Technologist Workstation with correction remarks: "${remark}"`);
    setCorrectionRemark('');

    // Advance to next awaiting report in the verification queue
    const nextAwaiting = reports.find(r => r.id !== activeReport.id && r.status === 'AWAITING_VERIFICATION');
    if (nextAwaiting) {
      setActiveReportId(nextAwaiting.id);
      setRemarksInput(nextAwaiting.clinicalRemarks || '');
      setInterpretationInput(nextAwaiting.interpretation || '');
    } else {
      setActiveReportId('');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
            Consultant Pathologist Verification Station
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Diagnostic Report Review & Digital Signature
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authorize finalized diagnostic reports. Once verified, reports immediately unlock on the Patient Download Portal.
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
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition cursor-pointer"
            title="Refresh Verification Station"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
            <span>Awaiting Verification: <strong>{awaitingCount}</strong></span>
          </span>
        </div>
      </div>

      {actionNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Verification Queue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Verification Queue ({filteredQueue.length})
            </h3>
            {awaitingCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 animate-pulse border border-amber-300">
                {awaitingCount} Awaiting
              </span>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => {
                setFilterTab('AWAITING');
                const first = eligibleReports.find(r => r.status === 'AWAITING_VERIFICATION');
                if (first) {
                  setActiveReportId(first.id);
                  setRemarksInput(first.clinicalRemarks || '');
                  setInterpretationInput(first.interpretation || '');
                }
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-center transition ${
                filterTab === 'AWAITING' ? 'bg-white text-purple-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Awaiting ({awaitingCount})
            </button>
            <button
              onClick={() => {
                setFilterTab('PUBLISHED');
                const first = eligibleReports.find(r => r.status === 'PUBLISHED');
                if (first) {
                  setActiveReportId(first.id);
                  setRemarksInput(first.clinicalRemarks || '');
                  setInterpretationInput(first.interpretation || '');
                }
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-center transition ${
                filterTab === 'PUBLISHED' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Verified ({publishedCount})
            </button>
            <button
              onClick={() => setFilterTab('ALL')}
              className={`py-1.5 px-2.5 rounded-lg text-center transition ${
                filterTab === 'ALL' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
          </div>

          {/* Search Input with Red Cross & Show Entries */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setQueueCurrentPage(1);
                }}
                placeholder="Search RPT, Patient, Ref..."
                className="w-full pl-8.5 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-purple-600 outline-none font-mono"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setQueueCurrentPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-red-500 hover:text-red-700 rounded-md hover:bg-red-50 transition cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
            <div className="flex items-center gap-1 text-xs text-slate-600 shrink-0">
              <select
                value={queuePageSize}
                onChange={(e) => {
                  setQueuePageSize(Number(e.target.value));
                  setQueueCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs text-slate-700 outline-none focus:bg-white focus:border-purple-600 transition font-semibold cursor-pointer"
                title="Show entries per page"
              >
                {[10, 20, 30, 40, 50, 100].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Queue Items */}
          <div className="space-y-1.5 max-h-[600px] overflow-y-auto">
            {paginatedQueue.length === 0 ? (
              <div className="py-8 px-3 text-center text-slate-400 text-xs">
                <Clock className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <div className="font-bold text-slate-700 text-xs">Queue is Clear</div>
                <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {filterTab === 'AWAITING' 
                    ? 'No reports currently awaiting doctor verification. When a medical technologist clicks "Submit for Pathologist Verification" in Result Entry, the patient will move here.'
                    : 'No matching records in this queue view.'
                  }
                </div>
              </div>
            ) : (
              paginatedQueue.map((r) => {
                const isSelected = r.id === activeReport?.id;
                const isAwaiting = r.status === 'AWAITING_VERIFICATION';
                return (
                  <div
                    key={r.id}
                    onClick={() => {
                      setActiveReportId(r.id);
                      setRemarksInput(r.clinicalRemarks || '');
                      setInterpretationInput(r.interpretation || '');
                      setActionNotice(null);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition text-xs ${
                      isSelected
                        ? 'bg-purple-50 border-purple-600 text-purple-900 font-semibold shadow-2xs'
                        : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-purple-700">{r.reportNumber}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                        isAwaiting ? 'bg-amber-100 text-amber-800 animate-pulse border border-amber-300' :
                        r.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                        r.status === 'REJECTED' ? 'bg-red-100 text-red-800 border border-red-300' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {r.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-1">{r.patientName}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {r.patientRef} • {r.age}Y/{r.gender}
                    </div>
                    {isAwaiting && (
                      <div className="text-[10px] text-purple-700 font-semibold mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-purple-600" />
                        <span>Ready for Pathologist Signature</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Verification Queue Pagination Footer */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              {totalQueueEntries > 0 ? (
                <>Showing <strong>{queueStartIndex + 1}</strong> to <strong>{queueEndIndex}</strong> of <strong>{totalQueueEntries}</strong></>
              ) : (
                'Showing 0 entries'
              )}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={queueCurrentPage <= 1}
                onClick={() => setQueueCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg border border-slate-200 transition cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-semibold text-slate-700 text-xs px-1">
                {queueCurrentPage} / {totalQueuePages}
              </span>
              <button
                type="button"
                disabled={queueCurrentPage >= totalQueuePages}
                onClick={() => setQueueCurrentPage(prev => Math.min(totalQueuePages, prev + 1))}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg border border-slate-200 transition cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Doctor Verification Review Screen */}
        <div className="lg:col-span-3 space-y-6">
          {activeReport ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
              
              {/* Report Header Metadata */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded border border-purple-200">
                      {activeReport.reportNumber}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{activeReport.patientName}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      activeReport.status === 'AWAITING_VERIFICATION' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                      activeReport.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {activeReport.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Patient Ref: <strong>{activeReport.patientRef}</strong> • Age: <strong>{activeReport.age}Y / {activeReport.gender}</strong> • Tech: <strong>{activeReport.technicianName}</strong> • Doctor: <strong>{activeReport.referringDoctorName}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewModalReport(activeReport)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Full Document Preview
                  </button>
                </div>
              </div>

              {/* Status Notice Banner */}
              {activeReport.status === 'AWAITING_VERIFICATION' ? (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                    <span>Transferred from Medical Technologist Workstation • Awaiting Clinical Verification &amp; Digital Signature</span>
                  </div>
                  <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded font-mono font-bold">
                    Action Required
                  </span>
                </div>
              ) : activeReport.status === 'PUBLISHED' ? (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Verified &amp; Digitally Signed by {activeReport.pathologistName} • Live on Patient Report Download Portal</span>
                  </div>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded font-mono font-bold">
                    Published
                  </span>
                </div>
              ) : null}

              {/* Investigation Result Parameters Table */}
              <div className="space-y-4">
                {activeReport.testGroups.map((group, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                    <div className="bg-slate-100/80 px-4 py-2 text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center justify-between">
                      <span>{group.testName}</span>
                      <span className="text-[10px] text-slate-500 font-normal lowercase">({group.category})</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                            <th className="py-2.5 px-3">Parameter</th>
                            <th className="py-2.5 px-3 text-right">Observed Value</th>
                            <th className="py-2.5 px-3 text-center">Unit</th>
                            <th className="py-2.5 px-3 text-center">Reference Interval</th>
                            <th className="py-2.5 px-3 text-center">Flag</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {group.parameters.map((p, pIdx) => {
                            const isAbnormal = p.flag !== 'NORMAL';
                            return (
                              <tr key={pIdx} className={isAbnormal ? 'bg-amber-50/50' : ''}>
                                <td className="py-2.5 px-3 font-medium text-slate-900">{p.parameterName}</td>
                                <td className={`py-2.5 px-3 text-right font-mono font-bold ${
                                  p.flag.includes('CRITICAL') ? 'text-red-600 text-sm' :
                                  isAbnormal ? 'text-amber-800' : 'text-slate-900'
                                }`}>
                                  {p.observedValue || '—'}
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono text-slate-600">{p.unit || '—'}</td>
                                <td className="py-2.5 px-3 text-center font-mono text-slate-600">{p.referenceRangeText || '—'}</td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    p.flag.includes('CRITICAL') ? 'bg-red-600 text-white animate-pulse' :
                                    p.flag === 'HIGH' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                                    p.flag === 'LOW' ? 'bg-blue-100 text-blue-900 border border-blue-300' :
                                    p.flag === 'ABNORMAL' ? 'bg-rose-100 text-rose-900 border border-rose-300' :
                                    'text-slate-400'
                                  }`}>
                                    {p.flag}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pathologist Clinical Remarks & Interpretation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Doctor's Clinical Observations
                  </label>
                  <textarea
                    rows={3}
                    value={remarksInput || activeReport.clinicalRemarks}
                    onChange={(e) => setRemarksInput(e.target.value)}
                    placeholder="Clinical correlation and microscopic findings..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none"
                    disabled={activeReport.status === 'PUBLISHED'}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Pathologist Diagnostic Interpretation
                  </label>
                  <textarea
                    rows={3}
                    value={interpretationInput || activeReport.interpretation}
                    onChange={(e) => setInterpretationInput(e.target.value)}
                    placeholder="Diagnostic advice, repeat intervals, or specialist referral..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none"
                    disabled={activeReport.status === 'PUBLISHED'}
                  />
                </div>
              </div>

              {/* Pathologist Authorization Bar */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-xs flex-shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {doctorStaff?.name || 'Dr. Ananya Mukherjee, MD (Pathology)'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {doctorStaff?.designation || 'Chief Consultant Pathologist'} • Digital Signature Ready (Reg: {doctorStaff?.medicalRegistrationNumber || 'MCI-2008-4421'})
                    </span>
                  </div>
                </div>

                {/* Doctor's Digital Signature Preview */}
                {doctorSig && (
                  <div className="bg-white border border-emerald-200 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-2xs">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Verified Sign:</span>
                    <img src={doctorSig} alt="Doctor Digital Signature" className="h-8 max-w-[130px] object-contain" />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {activeReport.status === 'AWAITING_VERIFICATION' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleReject}
                        className="px-3.5 py-2 border border-red-300 hover:bg-red-50 text-red-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                        title="Reject report for sample re-run or recollection"
                      >
                        Reject / Re-run
                      </button>
                      <button
                        type="button"
                        onClick={handleApproveAndPublish}
                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-2 transition cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Authorize &amp; Publish to Patient Portal</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>Authorized &amp; Published</span>
                      </span>
                      <button
                        onClick={() => setPreviewModalReport(activeReport)}
                        className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-600" />
                        <span>Print Report</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* User's Red Box Section: "Send Back for Correction" with Add Remark Box */}
              {activeReport.status === 'AWAITING_VERIFICATION' && (
                <div className="p-4 bg-amber-50/70 border-2 border-amber-300 rounded-2xl shadow-xs space-y-3 transition">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
                        <RotateCcw className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <span>Send Back for Correction</span>
                          <span className="text-[10px] font-semibold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-full border border-amber-300">
                            → Medical Technologist Workstation
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Send this diagnostic report back to <strong className="text-slate-700">Medical Technologist Workstation (Diagnostic Test Result Entry &amp; Validation)</strong> with your correction remark.
                        </p>
                      </div>
                    </div>

                    {/* Quick Preset Remark Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        'Please re-check observed value',
                        'Repeat test on secondary analyzer',
                        'Verify abnormal flag & panic value',
                        'Check for clotted / hemolyzed specimen',
                        'Add clinical observation remark'
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCorrectionRemark(preset)}
                          className="text-[10px] px-2 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg transition cursor-pointer font-medium"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Remark Box and Action Button */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-1">
                    <div className="flex-1 space-y-1">
                      <label className="block text-[11px] font-bold text-amber-950 uppercase tracking-wider">
                        Correction Remarks for Medical Technologist *
                      </label>
                      <textarea
                        rows={2}
                        value={correctionRemark}
                        onChange={(e) => setCorrectionRemark(e.target.value)}
                        placeholder="Add remark: Type specific corrections needed (e.g. Please re-run CBC differentials on analyzer, verify platelet count, adjust reference interval)..."
                        className="w-full px-3.5 py-2 text-xs bg-white border border-amber-300 rounded-xl focus:border-amber-600 focus:ring-1 focus:ring-amber-500 outline-none text-slate-800 placeholder:text-slate-400 font-medium"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={!correctionRemark.trim()}
                      onClick={handleSendBackForCorrection}
                      className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer h-fit sm:self-end mb-0.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Send Back for Correction</span>
                    </button>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100 shadow-xs">
                <UserCheck className="w-7 h-7" />
              </div>
              <div className="font-extrabold text-slate-800 text-base">
                No Patient Reports Currently Awaiting Verification
              </div>
              <p className="max-w-md text-slate-500 text-xs leading-relaxed">
                Patient diagnostic data remains in the <strong>Medical Technologist Workstation</strong> during sample testing and parameter entry. Once the technologist clicks <strong>"Submit for Pathologist Verification"</strong>, the patient data will instantly transfer to this station for clinical review and digital signature authorization.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Preview Full Document Modal */}
      {previewModalReport && (
        <PrintableDiagnosticReport
          report={previewModalReport}
          settings={settings}
          onClose={() => setPreviewModalReport(null)}
        />
      )}

    </div>
  );
};
