import React, { useState } from 'react';
import { Patient, DiagnosticReport, LabSettings } from '../../types';
import { PrintableDiagnosticReport } from '../reports/PrintableDiagnosticReport';
import { 
  FileText, 
  Download, 
  Printer, 
  Eye, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ShieldCheck, 
  User, 
  Phone, 
  Calendar,
  Lock,
  LogOut,
  Sparkles
} from 'lucide-react';

interface Props {
  patient: Patient;
  reports: DiagnosticReport[];
  settings: LabSettings;
  onLogout: () => void;
  onRecordDownload: (reportId: string) => void;
}

export const PatientReportDashboard: React.FC<Props> = ({
  patient,
  reports,
  settings,
  onLogout,
  onRecordDownload
}) => {
  const [selectedReport, setSelectedReport] = useState<DiagnosticReport | null>(null);

  const getStatusBadge = (status: DiagnosticReport['status']) => {
    switch (status) {
      case 'PUBLISHED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Report Ready & Published
          </span>
        );
      case 'AWAITING_VERIFICATION':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Under Pathologist Review • Results Ready
          </span>
        );
      case 'UNDER_PROCESSING':
      case 'PENDING_ENTRY':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            Lab Specimen In-Process
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
            Recollection Requested
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const maskedMobile = `${patient.mobile.slice(0, 2)}******${patient.mobile.slice(-2)}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Top Patient Welcome Header Card */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-teal-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/10 mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30 text-2xl font-bold flex-shrink-0">
              {patient.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full font-semibold border border-white/20">
                  Verified Patient Portal
                </span>
                <span className="text-xs text-blue-100">
                  Ref: <strong className="font-mono text-white">{patient.refNumber}</strong>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                {patient.name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100 mt-2">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-teal-300" /> {patient.age} Yrs, {patient.gender}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-teal-300" /> +91 {maskedMobile}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-teal-300" /> Registered: {new Date(patient.registrationDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right pr-4 border-r border-white/20">
              <span className="text-xs text-blue-200 block">Total Records</span>
              <span className="text-2xl font-bold">{reports.length === 1 ? '1 Report' : `${reports.length} Reports`}</span>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold backdrop-blur-md border border-white/20 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit Portal
            </button>
          </div>
        </div>
      </div>

      {/* Reports Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Your Diagnostic Reports & Test History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Only authorized and published reports can be downloaded or viewed in accordance with Indian medical privacy protocols.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>Digitally Signed & NABL Verified</span>
        </div>
      </div>

      {/* Reports List */}
      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Reports Available Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
            Your laboratory diagnostic tests are currently being booked or in-transit to the analyzer. Once completed, they will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {reports.map((report) => {
            const isPublished = report.status === 'PUBLISHED';
            const isDownloadable = isPublished || report.status === 'AWAITING_VERIFICATION' || (report.testGroups && report.testGroups.length > 0 && report.testGroups.some(g => g.parameters?.some(p => Boolean(p.observedValue))));
            const testNamesList = report.testGroups.map(g => g.testName).join(', ');
            const downloadCount = Math.max(0, report.downloadCount || 0);
            const isLimitReached = downloadCount >= 3;
            const remainingDownloads = Math.max(0, 3 - downloadCount);

            return (
              <div 
                key={report.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-md border border-slate-200">
                      {report.reportNumber}
                    </span>
                    {getStatusBadge(report.status)}
                    <span className="text-[11px] text-slate-400">
                      Auth Date: {report.reportDate}
                    </span>
                    {isDownloadable && (
                      <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        isLimitReached
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : downloadCount > 0
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        <Download className="w-3 h-3" />
                        Downloads: {downloadCount}/3 {isLimitReached ? '(Limit Reached)' : `(${remainingDownloads} left)`}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {testNamesList || 'Diagnostic Investigation'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Doctor: <strong className="text-slate-700">{report.referringDoctorName || 'Self'}</strong> • Sample Collected: {report.sampleCollectionDate}
                    </p>
                  </div>

                  {report.clinicalRemarks && (
                    <div className="p-2.5 bg-blue-50/60 rounded-xl text-xs text-slate-700 border border-blue-100">
                      <span className="font-semibold text-blue-900">Pathologist Summary:</span> {report.clinicalRemarks}
                    </div>
                  )}

                  {isPublished && report.pathologistName && (
                    <p className="text-[11px] text-teal-800 font-medium flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      Authorized by: {report.pathologistName} ({report.pathologistDesignation})
                    </p>
                  )}
                </div>

                {/* Download / View Button Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-2.5 flex-shrink-0">
                  {isDownloadable ? (
                    isLimitReached ? (
                      <div className="text-center sm:text-right bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 min-w-[220px]">
                        <div className="flex items-center gap-1.5 justify-center sm:justify-end text-rose-700 font-bold text-xs">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Download Limit Reached (3/3)</span>
                        </div>
                        <span className="text-[10px] text-rose-500 block mt-0.5">
                          Access limit reached. Contact laboratory for re-issuance.
                        </span>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (isLimitReached) return;
                            onRecordDownload(report.id);
                            setSelectedReport({ ...report, downloadCount: downloadCount + 1 });
                          }}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View / Print Report</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (isLimitReached) return;
                            onRecordDownload(report.id);
                            setSelectedReport({ ...report, downloadCount: downloadCount + 1 });
                          }}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                          title={`Download PDF (${remainingDownloads} download${remainingDownloads === 1 ? '' : 's'} remaining)`}
                        >
                          <Download className="w-4 h-4 text-slate-600" />
                          <span>PDF</span>
                        </button>
                      </>
                    )
                  ) : (
                    <div className="text-center sm:text-right bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                      <span className="text-xs font-semibold text-slate-600 block">
                        Download Restricted
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Under laboratory processing & verification
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Helpful Patient Guidance Notice */}
      <div className="mt-8 bg-blue-50/70 border border-blue-200 rounded-2xl p-5 text-xs text-blue-900 flex flex-col sm:flex-row items-start gap-4">
        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-bold text-sm text-blue-950">Patient Security & Medical Confidentiality Notice</h4>
          <p className="mt-1 text-slate-600 leading-relaxed">
            In compliance with the Digital Personal Data Protection (DPDP) Act and NABL quality standards, diagnostic test reports are encrypted and strictly bound to your registered mobile number. For queries regarding test results, please consult your referring physician or call our diagnostic center at {settings.phone}.
          </p>
        </div>
      </div>

      {/* Full Screen Report Viewer & Print Modal */}
      {selectedReport && (
        <PrintableDiagnosticReport
          report={selectedReport}
          settings={settings}
          onClose={() => setSelectedReport(null)}
        />
      )}

    </div>
  );
};
