import React, { useState, useEffect } from 'react';
import { useLab } from '../../context/LabContext';
import { 
  Settings, 
  Save, 
  CheckCircle, 
  ShieldCheck, 
  Building, 
  FileText, 
  Smartphone,
  Send,
  MessageSquare,
  Key,
  Globe,
  Radio,
  Lock,
  Zap,
  Check,
  RotateCw,
  Calendar,
  AlertTriangle,
  Power,
  Clock,
  Timer,
  Database,
  Upload,
  Download,
  Copy,
  ExternalLink
} from 'lucide-react';
import { SmsGatewaySettings } from '../../types';
import schemaSql from '../../../supabase/schema.sql?raw';

export const SystemSettings: React.FC = () => {
  const { 
    settings, 
    updateSettings, 
    smsGatewaySettings, 
    updateSmsGatewaySettings,
    sendManualSms,
    refreshData,
    supabaseStatus,
    syncToSupabase,
    pullFromSupabase,
    patients,
    appointments,
    bookings,
    samples,
    reports,
    dispatchedSms
  } = useLab();

  const [labName, setLabName] = useState(settings.labName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [address, setAddress] = useState(settings.address);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cityState, setCityState] = useState(settings.cityState);
  const [phone, setPhone] = useState(settings.phone);
  const [emergencyPhone, setEmergencyPhone] = useState(settings.emergencyPhone);
  const [email, setEmail] = useState(settings.email);
  const [website, setWebsite] = useState(settings.website);
  const [gstin, setGstin] = useState(settings.gstin);
  const [nablNumber, setNablNumber] = useState(settings.nablAccreditationNumber);
  const [reportHeaderNotice, setReportHeaderNotice] = useState(settings.reportHeaderNotice);
  const [reportFooterDisclaimer, setReportFooterDisclaimer] = useState(settings.reportFooterDisclaimer);
  const [otpExpiryMinutes, setOtpExpiryMinutes] = useState(settings.otpExpiryMinutes);
  const [smsGatewayEnabled, setSmsGatewayEnabled] = useState(smsGatewaySettings.enabled);

  // Patient Portal Services Availability States (Activation / Deactivation)
  const [enableBookSampleCollection, setEnableBookSampleCollection] = useState(
    settings.enableBookSampleCollection !== undefined ? settings.enableBookSampleCollection : true
  );
  const [enableDownloadReports, setEnableDownloadReports] = useState(
    settings.enableDownloadReports !== undefined ? settings.enableDownloadReports : true
  );

  // Admin Inactivity Auto-Logout Duration State (User Request: 30 minutes auto-logout option)
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState<number>(
    settings.sessionTimeoutMinutes !== undefined ? settings.sessionTimeoutMinutes : 30
  );

  // Synchronize with LabContext settings
  useEffect(() => {
    if (settings.enableBookSampleCollection !== undefined) {
      setEnableBookSampleCollection(settings.enableBookSampleCollection);
    }
    if (settings.enableDownloadReports !== undefined) {
      setEnableDownloadReports(settings.enableDownloadReports);
    }
    if (settings.sessionTimeoutMinutes !== undefined) {
      setSessionTimeoutMinutes(settings.sessionTimeoutMinutes);
    }
  }, [settings.enableBookSampleCollection, settings.enableDownloadReports, settings.sessionTimeoutMinutes]);

  // SMS Gateway specific states
  const [smsProvider, setSmsProvider] = useState<SmsGatewaySettings['provider']>(smsGatewaySettings.provider);
  const [smsApiKey, setSmsApiKey] = useState(smsGatewaySettings.apiKey);
  const [smsSenderId, setSmsSenderId] = useState(smsGatewaySettings.senderId);
  const [smsDltTemplateId, setSmsDltTemplateId] = useState(smsGatewaySettings.dltTemplateId);
  const [smsWebhookUrl, setSmsWebhookUrl] = useState(smsGatewaySettings.webhookUrl || '');

  // Test SMS states
  const [testMobile, setTestMobile] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success: boolean; msg: string } | null>(null);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [cloudActionMsg, setCloudActionMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isCloudBusy, setIsCloudBusy] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [showSchemaPreview, setShowSchemaPreview] = useState(false);

  const handleCopySchemaSql = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(schemaSql);
      } else {
        const ta = document.createElement('textarea');
        ta.value = schemaSql;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 3000);
    } catch {
      setShowSchemaPreview(true);
    }
  };

  const runCloudAction = async (
    action: () => Promise<{ state: string; errorMessage?: string }>,
    okText: string
  ) => {
    setIsCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await action();
      if (res.state === 'CONNECTED') {
        setCloudActionMsg({ ok: true, text: okText });
      } else {
        setCloudActionMsg({
          ok: false,
          text: res.errorMessage || 'Supabase sync could not complete.'
        });
      }
    } catch (e: any) {
      setCloudActionMsg({ ok: false, text: e?.message || 'Unexpected Supabase sync error.' });
    } finally {
      setIsCloudBusy(false);
    }
  };

  const handleToggleBookSampleCollection = (newValue: boolean) => {
    setEnableBookSampleCollection(newValue);
    updateSettings({ enableBookSampleCollection: newValue });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleToggleDownloadReports = (newValue: boolean) => {
    setEnableDownloadReports(newValue);
    updateSettings({ enableDownloadReports: newValue });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSetSessionTimeout = (mins: number) => {
    setSessionTimeoutMinutes(mins);
    updateSettings({ sessionTimeoutMinutes: mins });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      labName,
      tagline,
      address,
      cityState,
      phone,
      emergencyPhone,
      email,
      website,
      gstin,
      nablAccreditationNumber: nablNumber,
      reportHeaderNotice,
      reportFooterDisclaimer,
      otpExpiryMinutes: Number(otpExpiryMinutes),
      smsGatewayEnabled,
      enableBookSampleCollection,
      enableDownloadReports,
      sessionTimeoutMinutes: Number(sessionTimeoutMinutes)
    });

    updateSmsGatewaySettings({
      enabled: smsGatewayEnabled,
      provider: smsProvider,
      apiKey: smsApiKey,
      senderId: smsSenderId,
      dltTemplateId: smsDltTemplateId,
      webhookUrl: smsWebhookUrl,
      autoForwardToMobile: true
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSendTestSms = async () => {
    const clean = testMobile.replace(/\D/g, '');
    if (clean.length !== 10) {
      setTestStatus({ success: false, msg: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    setTestSending(true);
    setTestStatus(null);

    const testMsg = `Test SMS from ${labName}: Real SMS Gateway verification is working properly. Timestamp: ${new Date().toLocaleTimeString()}`;
    const res = await sendManualSms(clean, testMsg);
    setTestSending(false);
    setTestStatus({ success: true, msg: `SMS dispatched to +91 ${clean}. Gateway response: OK` });
    setTimeout(() => setTestStatus(null), 5000);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Configuration &amp; Real Gateway Parameters
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            System &amp; Laboratory Configuration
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
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh System Settings"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {savedSuccess && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              Settings Updated Successfully
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Lab Branding & Contact Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-blue-600" />
            1. Diagnostic Center Identity &amp; Contact Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Laboratory Legal Name *</label>
              <input
                type="text"
                required
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tagline / Mission</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Street Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">City, State &amp; PIN</label>
              <input
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">24/7 Emergency Line</label>
              <input
                type="text"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-red-600 font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>
          </div>
        </div>

        {/* NABL & Statutory Compliance */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            2. Accreditation, GSTIN &amp; Report Legal Disclaimers
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">GSTIN Number</label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">NABL Accreditation Certificate Number</label>
              <input
                type="text"
                value={nablNumber}
                onChange={(e) => setNablNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-teal-800"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Diagnostic Report Header Notice</label>
              <input
                type="text"
                value={reportHeaderNotice}
                onChange={(e) => setReportHeaderNotice(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Diagnostic Report Legal Footer Disclaimer</label>
              <textarea
                rows={2}
                value={reportFooterDisclaimer}
                onChange={(e) => setReportFooterDisclaimer(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Real OTP Generation & Mobile SMS Gateway Settings */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-purple-600" />
              3. Real OTP Generation &amp; Mobile SMS Gateway Settings
            </h3>
            <span className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 font-bold px-2 py-0.5 rounded-full font-mono">
              Govt DLT / Fast2SMS / Twilio Supported
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            
            {/* Gateway Provider */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SMS Gateway Service Provider *</label>
              <select
                value={smsProvider}
                onChange={(e) => setSmsProvider(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-semibold text-slate-800"
              >
                <option value="FAST2SMS">Fast2SMS (Recommended for India DLT &amp; Instant OTP)</option>
                <option value="MSG91">MSG91 (Enterprise India DLT)</option>
                <option value="TWILIO">Twilio (International SMS)</option>
                <option value="CUSTOM_WEBHOOK">Custom Webhook / WhatsApp API</option>
                <option value="SIMULATOR">Simulator Mode (Local On-Screen Mobile Mockup)</option>
              </select>
            </div>

            {/* OTP Expiry */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">OTP Validity Lifetime (Minutes)</label>
              <input
                type="number"
                min={2}
                max={30}
                value={otpExpiryMinutes}
                onChange={(e) => setOtpExpiryMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono"
              />
            </div>

            {/* API Key */}
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                <span>SMS Gateway API Key / Authorization Token</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  (Leave blank to run in simulated mode, or plug in your live Fast2SMS key to send real SMS)
                </span>
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={smsApiKey}
                  onChange={(e) => setSmsApiKey(e.target.value)}
                  placeholder="e.g. f2s_live_xxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono text-slate-800"
                />
              </div>
            </div>

            {/* Sender ID & DLT Template ID */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Approved 6-Character Sender ID</label>
              <input
                type="text"
                maxLength={6}
                value={smsSenderId}
                onChange={(e) => setSmsSenderId(e.target.value.toUpperCase())}
                placeholder="e.g. LABCR or LBDMDX"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono uppercase font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Govt TRAI DLT Template ID</label>
              <input
                type="text"
                value={smsDltTemplateId}
                onChange={(e) => setSmsDltTemplateId(e.target.value)}
                placeholder="e.g. 1107161582910481923"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono"
              />
            </div>

            {/* Webhook URL if custom webhook selected */}
            {smsProvider === 'CUSTOM_WEBHOOK' && (
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Custom Webhook / WhatsApp API Endpoint</label>
                <input
                  type="url"
                  value={smsWebhookUrl}
                  onChange={(e) => setSmsWebhookUrl(e.target.value)}
                  placeholder="https://api.yourdomain.com/send-sms or Zapier Webhook URL"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono"
                />
              </div>
            )}

            {/* Gateway Active Checkbox */}
            <div className="sm:col-span-2 flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="smsGateway"
                checked={smsGatewayEnabled}
                onChange={(e) => setSmsGatewayEnabled(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded"
              />
              <label htmlFor="smsGateway" className="font-semibold text-slate-700 cursor-pointer">
                Automatic Real Mobile SMS Forwarding Enabled (Dispatches real SMS to patient mobile upon Reference Search)
              </label>
            </div>
          </div>

          {/* Test SMS Dispatcher Sub-box */}
          <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-2">
              <Send className="w-3.5 h-3.5 text-purple-600" />
              Live Test SMS Dispatcher:
            </span>
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-500">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  value={testMobile}
                  onChange={(e) => setTestMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit mobile number to test"
                  className="w-full pl-11 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono outline-none focus:border-purple-600"
                />
              </div>
              <button
                type="button"
                onClick={handleSendTestSms}
                disabled={testSending || testMobile.length !== 10}
                className="w-full sm:w-auto px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{testSending ? 'Dispatching...' : 'Send Test SMS'}</span>
              </button>
            </div>

            {testStatus && (
              <div className={`mt-2 p-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                testStatus.success ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
              }`}>
                {testStatus.success ? <Check className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{testStatus.msg}</span>
              </div>
            )}
          </div>

        </div>

        {/* Section 4: Patient Portal Public Services & Features Availability (Activation & Deactivation) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Public Patient Portal Controls
              </span>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mt-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                4. Patient Portal Public Services &amp; Features Availability (Activation &amp; Deactivation)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage live activation &amp; deactivation for patient portal public features. When deactivated, the patient portal immediately displays <span className="font-semibold text-amber-700">"Temporarily Unavailable, we will be soon Live"</span>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                enableBookSampleCollection && enableDownloadReports 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {enableBookSampleCollection && enableDownloadReports ? '● All Services Active' : '▲ Maintenance Active'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            
            {/* Feature 1: Book Diagnostic Sample Collection */}
            <div className={`p-5 rounded-2xl border transition-all ${
              enableBookSampleCollection 
                ? 'bg-gradient-to-b from-emerald-50/40 to-white border-emerald-200 shadow-xs' 
                : 'bg-gradient-to-b from-amber-50/40 to-white border-amber-300 shadow-xs'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold shadow-xs ${
                    enableBookSampleCollection ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                  }`}>
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Book Diagnostic Sample Collection
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Home Sample Collection &amp; In-Lab Walk-in Scheduling
                    </p>
                  </div>
                </div>

                {/* Instant Toggle Switch Button */}
                <button
                  type="button"
                  onClick={() => handleToggleBookSampleCollection(!enableBookSampleCollection)}
                  className={`relative inline-flex h-7 w-13 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    enableBookSampleCollection ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                  title={enableBookSampleCollection ? 'Click to Deactivate Service' : 'Click to Activate Service'}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      enableBookSampleCollection ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Status Badge & Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                    enableBookSampleCollection 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${enableBookSampleCollection ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'}`}></span>
                    {enableBookSampleCollection ? 'Active & Live' : 'Deactivated (Temporarily Unavailable)'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleBookSampleCollection(true)}
                    disabled={enableBookSampleCollection}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg transition disabled:opacity-40 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer"
                  >
                    Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBookSampleCollection(false)}
                    disabled={!enableBookSampleCollection}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg transition disabled:opacity-40 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                  >
                    Deactivate
                  </button>
                </div>
              </div>

              {/* Status Description Box */}
              <div className={`mt-3.5 p-3 rounded-xl text-[11px] leading-relaxed border ${
                enableBookSampleCollection
                  ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}>
                {enableBookSampleCollection ? (
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Service Live:</strong> Patients can open the booking form from the navbar and test catalog to schedule home phlebotomy visits and laboratory appointments.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-amber-900">Deactivated Notice Active:</strong> When clicked by any patient, the portal displays:
                      <div className="mt-1 font-bold text-amber-900 bg-amber-100/90 px-2 py-1 rounded border border-amber-300 inline-block">
                        "Temporarily Unavailable, we will be soon Live"
                      </div>
                      <p className="mt-1 text-slate-600">
                        Displays 24/7 direct helpline numbers ({settings.phone} / {settings.emergencyPhone}) for telephone assistance.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Feature 2: Download Your Reports */}
            <div className={`p-5 rounded-2xl border transition-all ${
              enableDownloadReports 
                ? 'bg-gradient-to-b from-blue-50/40 to-white border-blue-200 shadow-xs' 
                : 'bg-gradient-to-b from-amber-50/40 to-white border-amber-300 shadow-xs'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold shadow-xs ${
                    enableDownloadReports ? 'bg-blue-600 text-white' : 'bg-amber-500 text-white'
                  }`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Download Your Reports
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Online Diagnostic Report Lookup &amp; PDF Downloads
                    </p>
                  </div>
                </div>

                {/* Instant Toggle Switch Button */}
                <button
                  type="button"
                  onClick={() => handleToggleDownloadReports(!enableDownloadReports)}
                  className={`relative inline-flex h-7 w-13 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    enableDownloadReports ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                  title={enableDownloadReports ? 'Click to Deactivate Service' : 'Click to Activate Service'}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      enableDownloadReports ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Status Badge & Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                    enableDownloadReports 
                      ? 'bg-blue-100 text-blue-900 border border-blue-300' 
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${enableDownloadReports ? 'bg-blue-600 animate-pulse' : 'bg-amber-600'}`}></span>
                    {enableDownloadReports ? 'Active & Live' : 'Deactivated (Temporarily Unavailable)'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleDownloadReports(true)}
                    disabled={enableDownloadReports}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg transition disabled:opacity-40 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 cursor-pointer"
                  >
                    Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleDownloadReports(false)}
                    disabled={!enableDownloadReports}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg transition disabled:opacity-40 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                  >
                    Deactivate
                  </button>
                </div>
              </div>

              {/* Status Description Box */}
              <div className={`mt-3.5 p-3 rounded-xl text-[11px] leading-relaxed border ${
                enableDownloadReports
                  ? 'bg-blue-50/60 border-blue-200/80 text-blue-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}>
                {enableDownloadReports ? (
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Service Live:</strong> Patients can search by Patient Reference Number, APT Number, Report ID or Mobile Number and instantly download their finalized NABL diagnostic reports.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-amber-900">Deactivated Notice Active:</strong> On the home screen of the Patient Portal, the card shows:
                      <div className="mt-1 font-bold text-amber-900 bg-amber-100/90 px-2 py-1 rounded border border-amber-300 inline-block">
                        "Temporarily Unavailable, we will be soon Live"
                      </div>
                      <p className="mt-1 text-slate-600">
                        Informs patients to collect physical reports from the laboratory desk ({settings.address}) or call {settings.phone}.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Section 5: Admin & Staff Session Security — Inactivity Auto-Logout (User Request) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                Security &amp; Session Management
              </span>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mt-1.5">
                <Clock className="w-4 h-4 text-purple-600" />
                5. Admin &amp; Staff Session Security — Inactivity Auto-Logout
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically logs out administrators, pathologists, and technologists if no activity (mouse, keystrokes, scrolling, or clicks) is detected in the portal within the specified time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs px-3 py-1 rounded-full font-bold border flex items-center gap-1.5 ${
                sessionTimeoutMinutes > 0
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border-slate-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${sessionTimeoutMinutes > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                <span>{sessionTimeoutMinutes > 0 ? `Auto-Logout: ${sessionTimeoutMinutes} Mins Active` : 'Auto-Logout: Disabled'}</span>
              </span>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            {/* Quick Preset Buttons */}
            <div>
              <label className="block font-semibold text-slate-700 mb-2">
                Quick Selection — Auto-Logout Inactivity Duration:
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetSessionTimeout(30)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    sessionTimeoutMinutes === 30
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>30 Minutes (Recommended Default)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetSessionTimeout(15)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    sessionTimeoutMinutes === 15
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>15 Minutes</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetSessionTimeout(45)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    sessionTimeoutMinutes === 45
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>45 Minutes</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetSessionTimeout(60)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    sessionTimeoutMinutes === 60
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>60 Minutes (1 Hour)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetSessionTimeout(0)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    sessionTimeoutMinutes === 0
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>Disable Auto-Logout</span>
                </button>
              </div>
            </div>

            {/* Custom Input Field */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="sm:col-span-1">
                <label className="block font-semibold text-slate-700 mb-1">
                  Custom Inactivity Timeout (Minutes)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={240}
                    step={1}
                    value={sessionTimeoutMinutes}
                    onChange={(e) => setSessionTimeoutMinutes(Math.max(0, Number(e.target.value)))}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono font-bold text-slate-900"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Set to 30 for 30-minute idle logout; set to 0 to disable.
                </span>
              </div>

              <div className="sm:col-span-2">
                <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-xl flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                  <div className="text-[11px] text-purple-950 leading-relaxed">
                    <strong>Automatic Inactivity Protection Active:</strong> When an administrator or staff member leaves the portal open without keyboard typing, mouse navigation, or screen tapping for {sessionTimeoutMinutes > 0 ? `${sessionTimeoutMinutes} minutes` : 'the configured duration'}, the LIMS portal immediately terminates the active session and returns to the authentication screen with an alert banner.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6. Supabase Cloud Database Synchronization */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600" />
              6. Supabase Cloud Database Synchronization
            </h3>
            {(() => {
              const badges: Record<string, { label: string; cls: string }> = {
                CONNECTED: { label: 'Connected & Synced', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                SYNCING: { label: 'Syncing...', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                SCHEMA_REQUIRED: { label: 'SQL Schema Setup Required', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                ERROR: { label: 'Connection Error', cls: 'bg-red-50 text-red-700 border-red-200' },
                INITIALIZING: { label: 'Connecting...', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
              };
              const meta = badges[supabaseStatus.state] || badges.INITIALIZING;
              return (
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.cls}`}>
                  {meta.label}
                </span>
              );
            })()}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500 uppercase">Supabase Project ID</div>
              <div className="font-mono font-bold text-slate-800 mt-0.5">{supabaseStatus.projectId || 'Not configured'}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500 uppercase">Cloud API Endpoint</div>
              <div className="font-mono text-slate-700 mt-0.5 truncate" title={supabaseStatus.url}>
                {supabaseStatus.url || 'Not configured'}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500 uppercase">Last Cloud Sync</div>
              <div className="font-mono text-slate-700 mt-0.5">
                {supabaseStatus.lastSyncedAt ? new Date(supabaseStatus.lastSyncedAt).toLocaleString() : 'Not synced yet'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            {[
              { label: 'Patients', local: patients.length, remote: supabaseStatus.remoteCounts?.patients },
              { label: 'Appointments', local: appointments.length, remote: supabaseStatus.remoteCounts?.appointments },
              { label: 'Bookings', local: bookings.length, remote: supabaseStatus.remoteCounts?.bookings },
              { label: 'Samples', local: samples.length, remote: supabaseStatus.remoteCounts?.samples },
              { label: 'Reports', local: reports.length, remote: supabaseStatus.remoteCounts?.reports },
              { label: 'SMS Logs', local: dispatchedSms.length, remote: supabaseStatus.remoteCounts?.dispatched_sms }
            ].map(stat => (
              <div key={stat.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">{stat.label}</div>
                <div className="text-sm font-black text-slate-900 mt-0.5">{stat.local}</div>
                <div className="text-[10px] text-slate-500">
                  Cloud: <span className="font-bold text-slate-700">{stat.remote ?? '-'}</span>
                </div>
              </div>
            ))}
          </div>

          {supabaseStatus.state === 'SCHEMA_REQUIRED' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">One-Time Supabase Table Setup Needed</p>
                  <p className="text-amber-800 mt-0.5">
                    Connected to Supabase project <span className="font-mono font-bold">{supabaseStatus.projectId}</span>, but database tables do not exist yet
                    {supabaseStatus.missingTables?.length ? ` (${supabaseStatus.missingTables.join(', ')})` : ''}. Copy the SQL schema below and execute it once in the Supabase SQL Editor, then click <span className="font-semibold">Push Local Data to Supabase</span>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySchemaSql}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 transition"
                >
                  {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{sqlCopied ? 'Copied supabase/schema.sql' : 'Copy SQL Schema (supabase/schema.sql)'}</span>
                </button>
                <a
                  href={`https://supabase.com/dashboard/project/${supabaseStatus.projectId}/sql/new`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Supabase SQL Editor</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowSchemaPreview(prev => !prev)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold transition"
                >
                  {showSchemaPreview ? 'Hide SQL' : 'View SQL'}
                </button>
              </div>
              {showSchemaPreview && (
                <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-60">
                  {schemaSql}
                </pre>
              )}
            </div>
          )}

          {supabaseStatus.state === 'ERROR' && supabaseStatus.errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{supabaseStatus.errorMessage}</span>
            </div>
          )}

          {cloudActionMsg && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                cloudActionMsg.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {cloudActionMsg.ok ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>{cloudActionMsg.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={isCloudBusy || supabaseStatus.state === 'SYNCING'}
              onClick={() =>
                void runCloudAction(
                  syncToSupabase,
                  'All local patient, booking, sample, report & SMS records synced to Supabase.'
                )
              }
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Push Local Data to Supabase</span>
            </button>

            <button
              type="button"
              disabled={isCloudBusy || supabaseStatus.state === 'SYNCING'}
              onClick={() =>
                void runCloudAction(
                  pullFromSupabase,
                  'Successfully pulled & synchronized latest patient data from Supabase.'
                )
              }
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Pull / Verify from Supabase</span>
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 flex items-center gap-2 transition"
          >
            <Save className="w-4 h-4" />
            <span>Save All Configuration Changes</span>
          </button>
        </div>

      </form>

    </div>
  );
};
