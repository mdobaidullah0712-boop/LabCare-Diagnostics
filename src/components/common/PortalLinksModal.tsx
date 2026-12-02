import React, { useState } from 'react';
import { 
  ExternalLink, 
  Copy, 
  Check, 
  Smartphone, 
  ShieldCheck, 
  Globe, 
  Wifi, 
  QrCode, 
  X,
  Share2,
  Lock,
  Layers,
  ArrowRight
} from 'lucide-react';
import { QRCodeDisplay } from './QRCodeDisplay';
import { copyToClipboard } from '../../utils/clipboardUtils';

interface PortalLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (portal: 'PATIENT_PORTAL' | 'ADMIN_PORTAL') => void;
  activePortal: 'PATIENT_PORTAL' | 'ADMIN_PORTAL';
}

export const PortalLinksModal: React.FC<PortalLinksModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  activePortal
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  // Detect current origin
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const port = typeof window !== 'undefined' && window.location.port ? `:${window.location.port}` : ':5173';
  
  // Known local network IP or fallback
  const networkIp = host === 'localhost' || host === '127.0.0.1' ? '10.251.9.231' : host;
  const networkBase = `http://${networkIp}${port}`;

  const adminLocalUrl = `${origin}/admin`;
  const adminNetworkUrl = `${networkBase}/admin`;
  const adminDomainUrl = `https://admin.yourdomain.com`;

  const patientLocalUrl = `${origin}/reports`;
  const patientNetworkUrl = `${networkBase}/reports`;
  const patientDomainUrl = `https://reports.yourdomain.com`;

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Integrated LDMS Links & URLs
                <span className="text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                  Two Connected Websites
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Direct access links for the Laboratory Admin Portal and Patient Report Download Portal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 custom-scrollbar text-slate-700">
          
          {/* Top Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-blue-900">
            <Layers className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Dual-Application Single Backend Architecture:</span>
              <p className="text-slate-600 mt-0.5">
                Both applications share one centralized database and laboratory workflow state. 
                Patients accessing the report portal never have access to administrative dashboards, internal medical history, billing, or staff data.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* CARD 1: PATIENT PORTAL */}
            <div className={`rounded-xl border p-5 transition flex flex-col justify-between ${
              activePortal === 'PATIENT_PORTAL' 
                ? 'border-teal-500 bg-teal-50/20 shadow-md ring-2 ring-teal-500/20' 
                : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
            }`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold tracking-wider uppercase text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded">
                        App 2 • Public Patient Facing
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        Patient Report Portal
                      </h3>
                    </div>
                  </div>
                  {activePortal === 'PATIENT_PORTAL' && (
                    <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                      Currently Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  Simple, secure, mobile-first website for patients to search, verify with OTP, and download diagnostic reports (PDF / Thermal).
                </p>

                {/* URLs */}
                <div className="space-y-2.5 text-xs">
                  {/* Local URL */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Globe className="w-3 h-3 text-teal-600" />
                      Direct Browser Link (Local / Dev)
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-800 bg-white px-2 py-1.5 rounded border border-slate-200">
                      <span className="truncate">{patientLocalUrl}</span>
                      <button
                        onClick={() => handleCopy(patientLocalUrl, 'patient-local')}
                        className="text-slate-500 hover:text-teal-700 p-1 rounded hover:bg-slate-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'patient-local' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Network LAN URL */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Wifi className="w-3 h-3 text-teal-600" />
                      Network Mobile Access (Wi-Fi LAN)
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-800 bg-white px-2 py-1.5 rounded border border-slate-200">
                      <span className="truncate">{patientNetworkUrl}</span>
                      <button
                        onClick={() => handleCopy(patientNetworkUrl, 'patient-network')}
                        className="text-slate-500 hover:text-teal-700 p-1 rounded hover:bg-slate-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'patient-network' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Production Subdomain */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Lock className="w-3 h-3 text-teal-600" />
                      Production Subdomain
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-teal-900 bg-teal-50/60 px-2 py-1.5 rounded border border-teal-200">
                      <span className="font-semibold">{patientDomainUrl}</span>
                      <button
                        onClick={() => handleCopy(patientDomainUrl, 'patient-domain')}
                        className="text-teal-700 hover:text-teal-900 p-1 rounded hover:bg-teal-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'patient-domain' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* QR Code Preview for Mobile */}
                <div className="mt-4 p-3 bg-white border border-slate-200 rounded-lg flex items-center gap-3">
                  <div className="p-1 bg-white border border-slate-200 rounded-md shrink-0">
                    <QRCodeDisplay text={patientNetworkUrl} size={60} label="" />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800 block">Scan with Mobile Camera</span>
                    Scan this QR code from any mobile device connected to the same Wi-Fi to test the patient portal on smartphone!
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center gap-2">
                <a
                  href="/reports"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('PATIENT_PORTAL');
                    onClose();
                  }}
                  className="flex-1 py-2 px-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold text-center transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Switch to Patient Portal</span>
                </a>
                <a
                  href="/reports"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 border border-slate-300 hover:border-slate-400 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                  title="Open in new window / tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* CARD 2: ADMIN LIMS PORTAL */}
            <div className={`rounded-xl border p-5 transition flex flex-col justify-between ${
              activePortal === 'ADMIN_PORTAL' 
                ? 'border-blue-600 bg-blue-50/20 shadow-md ring-2 ring-blue-600/20' 
                : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
            }`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded">
                        App 1 • Internal Staff Only
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        Laboratory Admin LIMS
                      </h3>
                    </div>
                  </div>
                  {activePortal === 'ADMIN_PORTAL' && (
                    <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                      Currently Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  Enterprise LIMS for lab directors, pathologists, technicians, receptionists, and accountants. Complete workflow from registration to NABL report dispatch.
                </p>

                {/* URLs */}
                <div className="space-y-2.5 text-xs">
                  {/* Local URL */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Globe className="w-3 h-3 text-blue-600" />
                      Direct Browser Link (Local / Dev)
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-800 bg-white px-2 py-1.5 rounded border border-slate-200">
                      <span className="truncate">{adminLocalUrl}</span>
                      <button
                        onClick={() => handleCopy(adminLocalUrl, 'admin-local')}
                        className="text-slate-500 hover:text-blue-700 p-1 rounded hover:bg-slate-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'admin-local' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Network LAN URL */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Wifi className="w-3 h-3 text-blue-600" />
                      Network Staff Access (Wi-Fi LAN)
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-800 bg-white px-2 py-1.5 rounded border border-slate-200">
                      <span className="truncate">{adminNetworkUrl}</span>
                      <button
                        onClick={() => handleCopy(adminNetworkUrl, 'admin-network')}
                        className="text-slate-500 hover:text-blue-700 p-1 rounded hover:bg-slate-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'admin-network' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Production Subdomain */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                      <Lock className="w-3 h-3 text-blue-600" />
                      Production Subdomain
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-blue-900 bg-blue-50/60 px-2 py-1.5 rounded border border-blue-200">
                      <span className="font-semibold">{adminDomainUrl}</span>
                      <button
                        onClick={() => handleCopy(adminDomainUrl, 'admin-domain')}
                        className="text-blue-700 hover:text-blue-900 p-1 rounded hover:bg-blue-100 transition shrink-0"
                        title="Copy link"
                      >
                        {copiedKey === 'admin-domain' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Role Switcher Note */}
                <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-800 block mb-0.5">Role-Based Access Included:</span>
                  Super Admin, Pathologist, Technician, Receptionist, Phlebotomist, Accountant, Inventory Manager.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center gap-2">
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('ADMIN_PORTAL');
                    onClose();
                  }}
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold text-center transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Switch to Admin LIMS</span>
                </a>
                <a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 border border-slate-300 hover:border-slate-400 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                  title="Open in new window / tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

          </div>

          {/* Quick Domain Configuration Info */}
          <div className="bg-slate-900 text-slate-200 rounded-xl p-4 text-xs font-mono">
            <div className="text-[11px] text-teal-400 font-bold uppercase tracking-wider mb-2 font-sans flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              Production Subdomain Routing (DNS / Reverse Proxy / Hosts)
            </div>
            <div className="space-y-1 text-slate-300">
              <p># Map to your server IP or CNAME in Cloudflare / Nginx / Apache:</p>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-1 text-emerald-400">
                <div>admin.yourdomain.com  -&gt; Points to Admin LIMS (Loads /admin route)</div>
                <div>reports.yourdomain.com -&gt; Points to Patient Portal (Loads /reports route)</div>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Both portals connect live to the shared Laboratory Context &amp; Mock Database.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
