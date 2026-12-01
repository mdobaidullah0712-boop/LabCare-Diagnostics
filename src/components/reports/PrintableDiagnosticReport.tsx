import React, { useRef } from 'react';
import { DiagnosticReport, LabSettings } from '../../types';
import { useLab } from '../../context/LabContext';
import { DEFAULT_STAFF_SIGNATURES } from '../../data/mockData';
import { BarcodeGenerator } from '../common/BarcodeGenerator';
import { QRCodeDisplay } from '../common/QRCodeDisplay';
import { Printer, Download, X, CheckCircle, ShieldAlert, Award } from 'lucide-react';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateReportSummaryThermal88mmHtml } from '../../utils/printTemplates';
import labcareLogo from '../../assets/labcare-logo.png';

interface Props {
  report: DiagnosticReport;
  settings: LabSettings;
  onClose?: () => void;
  onDownloadLogged?: () => void;
}

export const PrintableDiagnosticReport: React.FC<Props> = ({
  report,
  settings,
  onClose,
  onDownloadLogged
}) => {
  const { staff } = useLab();
  const reportContentRef = useRef<HTMLDivElement>(null);

  // Resolve signatures for technician and pathologist
  const techStaff = staff.find(s => s.role === 'TECHNICIAN' || s.name === report.technicianName);
  const techSig = report.technicianSignatureUrl || techStaff?.signatureUrl || DEFAULT_STAFF_SIGNATURES.TECHNICIAN;

  const pathoStaff = staff.find(s => s.role === 'PATHOLOGIST' || (report.pathologistName && s.name === report.pathologistName));
  const pathoSig = (report.pathologistSignatureUrl && report.pathologistSignatureUrl !== 'verified-digital-signature')
    ? report.pathologistSignatureUrl
    : (pathoStaff?.signatureUrl || DEFAULT_STAFF_SIGNATURES.PATHOLOGIST);

  const handlePrint = () => {
    if (onDownloadLogged) onDownloadLogged();
    if (reportContentRef.current) {
      printIsolatedContent(reportContentRef.current.outerHTML, {
        title: `${report.patientName} - ${report.reportNumber}`
      });
    } else {
      window.print();
    }
  };

  const handlePrintThermal = () => {
    if (onDownloadLogged) onDownloadLogged();
    const html = generateReportSummaryThermal88mmHtml(report, settings);
    printIsolatedContent(html, {
      isThermal: true,
      title: `${report.patientName} - ${report.reportNumber} - Thermal Slip`
    });
  };

  const getFlagBadge = (flag: string) => {
    switch (flag) {
      case 'CRITICAL_HIGH':
      case 'CRITICAL_LOW':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white uppercase animate-pulse">
            Critical {flag.includes('HIGH') ? 'High ▲' : 'Low ▼'}
          </span>
        );
      case 'HIGH':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 uppercase">
            High ▲
          </span>
        );
      case 'LOW':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-300 uppercase">
            Low ▼
          </span>
        );
      case 'ABNORMAL':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300 uppercase">
            Abnormal ⚠
          </span>
        );
      default:
        return (
          <span className="text-slate-400 text-xs">Normal</span>
        );
    }
  };

  return (
    <div className="bg-slate-900/60 fixed inset-0 z-50 overflow-y-auto flex justify-center p-2 sm:p-4 print:p-0 print:static print:bg-white print:z-0">
      <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden my-auto print:shadow-none print:rounded-none print:w-full print:m-0 border border-slate-200">
        
        {/* Modal Top Control Bar (Hidden during Print) */}
        <div className="no-print bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-teal-400" />
            <span className="text-sm font-semibold tracking-wide">
              Official Diagnostic Report — {report.reportNumber}
            </span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
              report.status === 'PUBLISHED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300'
            }`}>
              {report.status.replace('_', ' ')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintThermal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-semibold rounded shadow transition font-mono border border-slate-700"
              title="Print 88mm Thermal POS Slip"
            >
              <Printer className="w-3.5 h-3.5 text-teal-400" />
              88mm Thermal
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF (A4)
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Printable Report Document (A4 format) */}
        <div
          ref={reportContentRef}
          className="report-print-root text-slate-800 bg-white font-sans text-sm overflow-hidden print:overflow-visible flex flex-col min-h-[1060px]"
        >
          <table className="print-layout-table w-full">
            <tbody className="print-layout-tbody">
              <tr className="print-layout-tr">
                <td className="print-layout-td p-0 align-top">
                  {/* Top Decorative Color Accent Strip (Edge-to-Edge) */}
                  <div className="h-2 w-full bg-gradient-to-r from-blue-700 via-teal-500 to-indigo-700"></div>

                  {/* Premium Colored Header - Full Width Edge-to-Edge Fill */}
                  <div className="w-full bg-gradient-to-r from-blue-900 via-blue-800 to-teal-900 text-white p-5 sm:p-6 shadow-md border-b border-blue-950">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="flex flex-col items-start">
                        <img
                          src={labcareLogo}
                          alt={settings.labName}
                          className="h-20 sm:h-28 w-auto object-contain mb-1.5"
                          style={{
                            filter: 'drop-shadow(0 0 1.5px rgba(255, 255, 255, 0.98)) drop-shadow(0 0 4px rgba(255, 255, 255, 0.85))'
                          }}
                        />
                        <p className="text-xs text-teal-300 font-semibold tracking-wide">
                          {settings.tagline}
                        </p>
                        <p className="text-[11px] text-blue-100/90 mt-0.5">
                          {settings.address}, {settings.cityState}
                        </p>
                        <p className="text-[11px] text-blue-200/90 font-mono">
                          Ph: {settings.phone} | Web: {settings.website} | GSTIN: {settings.gstin}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5 bg-teal-500/20 border border-teal-400 text-teal-200 px-3 py-1 rounded-lg text-xs font-bold shadow-xs">
                          <CheckCircle className="w-3.5 h-3.5 text-teal-300" />
                          <span>NABL Accredited: {settings.nablAccreditationNumber}</span>
                        </div>
                        <div className="bg-white p-1.5 rounded-lg shadow-sm">
                          <BarcodeGenerator value={report.patientRef} width={130} height={32} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Header Notice & Patient Demographics Container */}
                  <div className="px-5 sm:px-7 pt-5 sm:pt-7 pb-4 space-y-4">
                    <div className="text-[11px] text-center font-bold bg-gradient-to-r from-blue-50 via-teal-50 to-indigo-50 border border-blue-200 text-blue-950 py-1.5 px-3 rounded-lg shadow-2xs">
                      {settings.reportHeaderNotice}
                    </div>

                    {/* Patient Demographics & Investigation Meta Card */}
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2 gap-x-4">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Patient Name</span>
                          <span className="font-bold text-slate-900 text-sm">{report.patientName}</span>
                          {report.parentOrSpouseName && (
                            <span className="block text-[10px] text-slate-500 font-medium">
                              S/o, D/o, W/o: <strong>{report.parentOrSpouseName}</strong>
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Age / Gender</span>
                          <span className="font-semibold text-slate-800">{report.age} Yrs / {report.gender}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Patient Ref / ID</span>
                          <span className="font-mono font-bold text-blue-700">{report.patientRef}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Contact Mobile</span>
                          <span className="font-mono text-slate-800">+91 {report.mobile}</span>
                        </div>

                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Referring Clinician</span>
                          <span className="font-medium text-slate-800">{report.referringDoctorName || 'Self / General'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Sample Collected</span>
                          <span className="text-slate-700">{report.sampleCollectionDate}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Sample Received</span>
                          <span className="text-slate-700">{report.sampleReceivedDate}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Report Auth Date</span>
                          <span className="font-medium text-slate-900">{report.reportDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>

              {/* Test Parameters Group & Results Tables */}
              {report.testGroups.map((group, gIdx) => (
                <tr key={gIdx} className="test-group-layout-row">
                  <td className="test-group-layout-cell px-5 sm:px-7 pb-5 align-top">
                    <div className="test-group-card border border-slate-200 rounded-lg overflow-hidden">
                      <div className="bg-slate-100/80 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-blue-900 uppercase tracking-wide">
                            {group.testName}
                          </span>
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-medium">
                            {group.category}
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="report-results-table w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-50/70 text-slate-600 font-semibold border-b border-slate-200">
                              <th className="py-2 px-3 w-2/5">Investigation Parameter</th>
                              <th className="py-2 px-3 text-right">Observed Value</th>
                              <th className="py-2 px-3 text-center">Unit</th>
                              <th className="py-2 px-3 text-center">Biological Ref Interval</th>
                              <th className="py-2 px-3 text-center">Flag</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.parameters.map((param, pIdx) => {
                              const isAbnormal = param.flag !== 'NORMAL';
                              return (
                                <tr key={pIdx} className={isAbnormal ? 'bg-amber-50/40' : 'hover:bg-slate-50/50'}>
                                  <td className="py-2 px-3">
                                    <span className="font-medium text-slate-900">{param.parameterName}</span>
                                    {param.method && (
                                      <span className="block text-[10px] text-slate-400 font-mono">
                                        Method: {param.method}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    <span className={`font-mono text-xs font-bold ${
                                      param.flag.includes('CRITICAL') ? 'text-red-600 font-extrabold text-sm' :
                                      param.flag === 'HIGH' ? 'text-amber-800' :
                                      param.flag === 'LOW' ? 'text-blue-700' :
                                      'text-slate-900'
                                    }`}>
                                      {param.observedValue || '—'}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-600">
                                    {param.unit || '—'}
                                  </td>
                                  <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-600">
                                    {param.referenceRangeText || '—'}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    {getFlagBadge(param.flag)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}

              {/* Clinical Remarks & Pathologist Interpretation */}
              {(report.clinicalRemarks || report.interpretation) && (
                <tr className="test-group-layout-row">
                  <td className="test-group-layout-cell px-5 sm:px-7 pb-5 align-top">
                    <div className="p-3.5 bg-blue-50/50 border border-blue-200 rounded-lg text-xs">
                      <h4 className="font-bold text-blue-900 text-xs uppercase mb-1">
                        Clinical Remarks & Interpretation
                      </h4>
                      {report.clinicalRemarks && (
                        <p className="text-slate-700 mb-1 leading-relaxed">
                          <strong className="text-slate-900">Observation:</strong> {report.clinicalRemarks}
                        </p>
                      )}
                      {report.interpretation && (
                        <p className="text-slate-700 leading-relaxed">
                          <strong className="text-slate-900">Interpretation:</strong> {report.interpretation}
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Print-only repeating bottom spacer so page content never collides with the fixed bottom footer on any page */}
            <tfoot className="print-layout-tfoot hidden print:table-footer-group">
              <tr className="print-layout-tr">
                <td className="print-layout-td p-0">
                  <div style={{ height: '52mm', lineHeight: 0, fontSize: 0 }} aria-hidden="true"></div>
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Always-at-Bottom Footer Block (QR + Signatures + Disclaimer Bar) — Repeats on every printed page */}
          <div className="report-fixed-footer mt-auto bg-white">
            {/* Authorization & Signatures Section */}
            <div className="px-5 sm:px-7 border-t border-slate-200 pt-3 pb-2.5 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <QRCodeDisplay text={report.qrCodeVerificationUrl} size={60} label="Scan to verify online" />
                <div className="text-[10px] text-slate-500 leading-tight max-w-[200px]">
                  <p className="font-semibold text-slate-700">Digital Authenticity</p>
                  <p>Verify this report online at gcpathology.in with security token {report.reportNumber}.</p>
                </div>
              </div>

              <div className="flex items-end gap-10 text-center">
                <div>
                  <div className="h-10 flex flex-col items-center justify-end">
                    {techSig ? (
                      <img src={techSig} alt="Technician Digital Signature" className="h-9 max-w-[130px] object-contain mb-0.5" />
                    ) : (
                      <div className="font-serif italic text-slate-600 text-xs mb-1">{report.technicianName}</div>
                    )}
                  </div>
                  <div className="border-t border-slate-300 pt-1">
                    <span className="block font-semibold text-slate-800 text-[11px]">{report.technicianName}</span>
                    <span className="block text-[10px] text-slate-500">Medical Lab Technologist</span>
                  </div>
                </div>

                <div>
                  <div className="h-10 flex flex-col items-center justify-end">
                    {pathoSig ? (
                      <img src={pathoSig} alt="Pathologist Digital Signature" className="h-9 max-w-[140px] object-contain mb-0.5" />
                    ) : (
                      <div className="px-2 py-0.5 bg-emerald-100 border border-emerald-300 rounded text-[10px] font-bold text-emerald-800 flex items-center gap-1 mb-1">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        Digitally Signed
                      </div>
                    )}
                  </div>
                  <div className="border-t border-slate-300 pt-1">
                    <span className="block font-bold text-slate-900 text-[11px]">
                      {report.pathologistName || 'Dr. Ananya Mukherjee, MD'}
                    </span>
                    <span className="block text-[10px] text-slate-600">
                      {report.pathologistDesignation || 'Chief Consultant Pathologist'}
                    </span>
                    <span className="block text-[9px] text-slate-400 font-mono">Reg. No: MCI-2008-4421</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Colored Footer - Full Bleed Edge-to-Edge Fill */}
            <div className="w-full">
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-700 via-teal-500 to-indigo-700"></div>
              <div className="w-full bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-slate-200 px-6 sm:px-8 py-3 text-center space-y-1 shadow-sm border-t border-slate-800">
                <p className="text-[10px] text-teal-300 font-semibold tracking-wide">
                  {settings.reportFooterDisclaimer}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[9px] text-slate-400 font-mono border-t border-slate-800/80 pt-1">
                  <span>End of Diagnostic Report</span>
                  <span>•</span>
                  <span>Report ID: <strong className="text-white">{report.reportNumber}</strong></span>
                  <span>•</span>
                  <span>Auth Date: <strong className="text-white">{report.reportDate}</strong></span>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
