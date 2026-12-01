import React, { useState } from 'react';
import { 
  FileText, 
  Smartphone, 
  Hash, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  PhoneCall, 
  ArrowRight, 
  Sparkles, 
  Award, 
  Lock, 
  HelpCircle,
  Activity,
  CalendarCheck,
  AlertCircle,
  MapPin
} from 'lucide-react';
import { useLab, EXCLUDED_REPORT_IDS } from '../../context/LabContext';
import { Patient, DiagnosticReport } from '../../types';
import { PatientReportDashboard } from './PatientReportDashboard';
import { TestDirectorySection } from './TestDirectorySection';
import { BookHomeCollectionModal } from './BookHomeCollectionModal';
import { FacilitySlideshowBackground } from './FacilitySlideshowBackground';
import { FACILITY_SLIDES } from '../../data/slidesData';
import { CaptchaBox, generateCaptchaCode } from './CaptchaBox';

interface Props {
  activeSection: string;
  setActiveSection: (sec: string) => void;
  onGoToAdmin: () => void;
}

export const PatientHome: React.FC<Props> = ({
  activeSection,
  setActiveSection,
  onGoToAdmin
}) => {
  const { 
    settings, 
    tests, 
    packages, 
    recordReportDownload,
    addAppointment,
    patients,
    reports,
    appointments
  } = useLab();

  // Search Card States
  const [searchMethod, setSearchMethod] = useState<'REF_NUMBER' | 'MOBILE_NUMBER'>('REF_NUMBER');
  const [refNumberInput, setRefNumberInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [searchError, setSearchError] = useState('');

  // Security CAPTCHA State (Alphabet, Numeric, Special Character)
  const [captchaCode, setCaptchaCode] = useState<string>(() => generateCaptchaCode());
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState(false);

  const handleRefreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode());
    setCaptchaInput('');
    setCaptchaError(false);
  };

  // Authenticated Dashboard State
  const [authenticatedPatient, setAuthenticatedPatient] = useState<Patient | null>(null);
  const [patientReports, setPatientReports] = useState<DiagnosticReport[]>([]);

  // Home Collection Modal
  const [homeCollectionModalOpen, setHomeCollectionModalOpen] = useState(false);
  const [initialBookingService, setInitialBookingService] = useState('');

  // Helper to normalize strings for robust matching across dashes, spaces, and casing
  const cleanStr = (s?: string) => (s || '').toUpperCase().replace(/[\s\-_]/g, '');
  const cleanPhone = (s?: string) => (s || '').replace(/\D/g, '').slice(-10);

  // Search Submission Handlers (Direct Instant Report Access by Patient Ref / APT Number / Report ID / Mobile)
  const handleRefSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    setCaptchaError(false);
    const rawInput = refNumberInput.trim();
    if (!rawInput) {
      setSearchError('Please enter your Patient Reference Number, APT Number, Report ID, or registered Mobile Number.');
      return;
    }

    if (!captchaInput.trim()) {
      setSearchError('Please enter the security verification code (CAPTCHA) shown below.');
      setCaptchaError(true);
      return;
    }

    if (captchaInput.trim().toLowerCase() !== captchaCode.toLowerCase()) {
      setSearchError('Security CAPTCHA verification failed. Please enter the characters exactly as shown.');
      setCaptchaError(true);
      handleRefreshCaptcha();
      return;
    }

    const target = rawInput.toUpperCase();
    const cleanTarget = cleanStr(rawInput);
    const cleanDigits = rawInput.replace(/\D/g, '');
    const phone10 = cleanDigits.slice(-10);

    // =========================================================================
    // 1. SEARCH BY MOBILE NUMBER (if user entered a 10-digit phone in this field)
    // =========================================================================
    if (cleanDigits.length >= 10 && phone10.length === 10) {
      const matchedPatients = patients.filter(p => cleanPhone(p.mobile) === phone10);
      const matchedAppointments = appointments.filter(a => cleanPhone(a.mobile) === phone10);
      const candidateReports = reports.filter(r => 
        !EXCLUDED_REPORT_IDS.includes(r.id) &&
        !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
        (
          cleanPhone(r.mobile) === phone10 ||
          matchedPatients.some(p => p.id === r.patientId || cleanStr(p.refNumber) === cleanStr(r.patientRef)) ||
          matchedAppointments.some(a => cleanStr(a.id) === cleanStr(r.patientRef))
        )
      );

      if (candidateReports.length > 0 || matchedPatients.length > 0) {
        const displayPatient: Patient = matchedPatients[0] || (candidateReports.length > 0 ? {
          id: candidateReports[0].patientId || 'PAT-PORTAL',
          refNumber: candidateReports[0].patientRef || 'GC-PORTAL',
          name: candidateReports[0].patientName,
          dob: '',
          age: candidateReports[0].age,
          gender: candidateReports[0].gender,
          mobile: phone10,
          address: '',
          city: '',
          district: '',
          state: '',
          pincode: '',
          registrationDate: candidateReports[0].reportDate,
          outstandingBalance: 0
        } : {
          id: 'PAT-PORTAL',
          refNumber: 'GC-PORTAL',
          name: matchedAppointments[0]?.patientName || 'Registered Patient',
          dob: '',
          age: 30,
          gender: 'Male',
          mobile: phone10,
          address: '',
          city: '',
          district: '',
          state: '',
          pincode: '',
          registrationDate: new Date().toISOString(),
          outstandingBalance: 0
        });

        const matchedReports = candidateReports.filter(r => 
          (displayPatient.id && r.patientId === displayPatient.id) ||
          (displayPatient.refNumber && cleanStr(r.patientRef) === cleanStr(displayPatient.refNumber)) ||
          cleanStr(r.patientName) === cleanStr(displayPatient.name)
        );

        setAuthenticatedPatient(displayPatient);
        setPatientReports(matchedReports.length > 0 ? matchedReports : candidateReports);
        return;
      }
    }

    // =========================================================================
    // 2. SEARCH BY REPORT ID (e.g. "RPT-2026-9053", "9053")
    // =========================================================================
    const exactReport = reports.find(r => 
      !EXCLUDED_REPORT_IDS.includes(r.id) &&
      !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
      (
        r.reportNumber.toUpperCase() === target || 
        r.id.toUpperCase() === target ||
        cleanStr(r.reportNumber) === cleanTarget ||
        cleanStr(r.id) === cleanTarget ||
        (cleanDigits.length >= 4 && r.reportNumber.replace(/\D/g, '').endsWith(cleanDigits))
      )
    );

    if (exactReport || target.startsWith('RPT-') || cleanTarget.startsWith('RPT')) {
      if (!exactReport) {
        setSearchError(`No diagnostic report found matching Report ID "${rawInput}". Please check the ID printed on your receipt.`);
        return;
      }

      // Collect this report and all other reports strictly belonging to this patient
      const patientPhone = cleanPhone(exactReport.mobile);
      const allPatientReports = reports.filter(r => 
        !EXCLUDED_REPORT_IDS.includes(r.id) &&
        !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
        (
          r.id === exactReport.id ||
          (exactReport.patientId && r.patientId === exactReport.patientId) ||
          (exactReport.patientRef && cleanStr(r.patientRef) === cleanStr(exactReport.patientRef)) ||
          (exactReport.patientName && cleanStr(r.patientName) === cleanStr(exactReport.patientName) && cleanPhone(r.mobile) === patientPhone)
        )
      );

      const patient = patients.find(p => 
        (exactReport.patientRef && cleanStr(p.refNumber) === cleanStr(exactReport.patientRef)) || 
        (exactReport.patientId && p.id === exactReport.patientId) ||
        (cleanStr(p.name) === cleanStr(exactReport.patientName) && patientPhone && cleanPhone(p.mobile) === patientPhone)
      ) || {
        id: exactReport.patientId || 'PAT-EXACT',
        refNumber: exactReport.patientRef,
        name: exactReport.patientName,
        dob: '',
        age: exactReport.age,
        gender: exactReport.gender,
        mobile: exactReport.mobile,
        address: '',
        city: '',
        district: '',
        state: '',
        pincode: '',
        registrationDate: exactReport.reportDate,
        outstandingBalance: 0
      };

      setAuthenticatedPatient(patient);
      setPatientReports(allPatientReports.length > 0 ? allPatientReports : [exactReport]);
      return;
    }

    // =========================================================================
    // 3. SEARCH BY APT NUMBER (e.g. "APT-1006", "1006", "APT-1001")
    // =========================================================================
    const exactAppointment = appointments.find(a => 
      a.id.toUpperCase() === target ||
      cleanStr(a.id) === cleanTarget ||
      (cleanDigits.length >= 3 && a.id.replace(/\D/g, '') === cleanDigits)
    );

    if (exactAppointment || target.startsWith('APT') || cleanTarget.startsWith('APT')) {
      const aptId = exactAppointment ? exactAppointment.id : rawInput;
      const aptPhone = exactAppointment ? cleanPhone(exactAppointment.mobile) : '';
      const aptName = exactAppointment ? exactAppointment.patientName.toLowerCase().trim() : '';

      // Find patient registered for this appointment or matching phone/name
      const linkedPatients = patients.filter(p => 
        (p.appointmentId && cleanStr(p.appointmentId) === cleanStr(aptId)) ||
        (exactAppointment && exactAppointment.patientId && p.id === exactAppointment.patientId) ||
        (aptPhone && cleanPhone(p.mobile) === aptPhone && aptName && cleanStr(p.name) === cleanStr(aptName))
      );

      const matchedReports = reports.filter(r => 
        !EXCLUDED_REPORT_IDS.includes(r.id) &&
        !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
        (
          cleanStr(r.patientRef) === cleanStr(aptId) ||
          linkedPatients.some(lp => r.patientId === lp.id || cleanStr(r.patientRef) === cleanStr(lp.refNumber)) ||
          (aptName && cleanStr(r.patientName) === cleanStr(aptName))
        )
      );

      if (exactAppointment || matchedReports.length > 0 || linkedPatients.length > 0) {
        const displayPatient: Patient = linkedPatients[0] || (exactAppointment ? {
          id: exactAppointment.patientId || `PAT-${exactAppointment.id}`,
          refNumber: exactAppointment.id,
          name: exactAppointment.patientName,
          dob: exactAppointment.dob || '',
          age: exactAppointment.age || 30,
          gender: exactAppointment.gender || 'Male',
          mobile: exactAppointment.mobile,
          address: exactAppointment.collectionAddress || '',
          city: exactAppointment.city || '',
          district: '',
          state: '',
          pincode: '',
          registrationDate: exactAppointment.createdAt || exactAppointment.date,
          outstandingBalance: 0,
          appointmentId: exactAppointment.id
        } : {
          id: matchedReports[0]?.patientId || 'PAT-PORTAL',
          refNumber: matchedReports[0]?.patientRef || 'GC-PORTAL',
          name: matchedReports[0]?.patientName || 'Registered Patient',
          dob: '',
          age: 30,
          gender: 'Male',
          mobile: matchedReports[0]?.mobile || '',
          address: '',
          city: '',
          district: '',
          state: '',
          pincode: '',
          registrationDate: new Date().toISOString(),
          outstandingBalance: 0
        });

        setAuthenticatedPatient(displayPatient);
        setPatientReports(matchedReports);
        return;
      }
    }

    // =========================================================================
    // 4. SEARCH BY PATIENT REFERENCE NUMBER / ID (e.g. "GC-2026-8836", "PAT-8836", "8836")
    // =========================================================================
    const exactPatient = patients.find(p => 
      p.refNumber.toUpperCase() === target || 
      p.id.toUpperCase() === target ||
      cleanStr(p.refNumber) === cleanTarget ||
      cleanStr(p.id) === cleanTarget ||
      (cleanDigits.length >= 4 && (p.refNumber.replace(/\D/g, '').endsWith(cleanDigits) || p.id.replace(/\D/g, '').endsWith(cleanDigits)))
    );

    // Also check direct reports matching patientRef or patientId
    const directReportsByRef = reports.filter(r => 
      !EXCLUDED_REPORT_IDS.includes(r.id) &&
      !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
      (
        r.patientRef.toUpperCase() === target ||
        r.patientId.toUpperCase() === target ||
        cleanStr(r.patientRef) === cleanTarget ||
        cleanStr(r.patientId) === cleanTarget ||
        (cleanDigits.length >= 4 && (r.patientRef.replace(/\D/g, '').endsWith(cleanDigits) || r.patientId.replace(/\D/g, '').endsWith(cleanDigits)))
      )
    );

    if (exactPatient || directReportsByRef.length > 0) {
      const patientPhone = exactPatient ? cleanPhone(exactPatient.mobile) : (directReportsByRef[0]?.mobile ? cleanPhone(directReportsByRef[0].mobile) : '');
      const patientName = exactPatient ? exactPatient.name.toLowerCase().trim() : (directReportsByRef[0]?.patientName ? directReportsByRef[0].patientName.toLowerCase().trim() : '');

      const matchedReports = reports.filter(r => 
        !EXCLUDED_REPORT_IDS.includes(r.id) &&
        !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
        (
          (exactPatient && (cleanStr(r.patientRef) === cleanStr(exactPatient.refNumber) || r.patientId === exactPatient.id)) ||
          directReportsByRef.some(dr => dr.id === r.id) ||
          (exactPatient && cleanStr(r.patientName) === cleanStr(exactPatient.name) && cleanPhone(r.mobile) === patientPhone)
        )
      );

      const displayPatient: Patient = exactPatient || {
        id: directReportsByRef[0].patientId || 'PAT-EXACT',
        refNumber: directReportsByRef[0].patientRef,
        name: directReportsByRef[0].patientName,
        dob: '',
        age: directReportsByRef[0].age,
        gender: directReportsByRef[0].gender,
        mobile: directReportsByRef[0].mobile,
        address: '',
        city: '',
        district: '',
        state: '',
        pincode: '',
        registrationDate: directReportsByRef[0].reportDate,
        outstandingBalance: 0
      };

      setAuthenticatedPatient(displayPatient);
      setPatientReports(matchedReports);
      return;
    }

    // =========================================================================
    // 5. FALLBACK SEARCH BY PATIENT NAME (if 3+ characters entered)
    // =========================================================================
    if (rawInput.length >= 3) {
      const matchedPatientsByName = patients.filter(p => 
        p.name.toUpperCase().includes(target) || target.includes(p.name.toUpperCase())
      );
      const matchedReportsByName = reports.filter(r => 
        !EXCLUDED_REPORT_IDS.includes(r.id) &&
        !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
        (
          (matchedPatientsByName.some(p => p.id === r.patientId || cleanStr(p.refNumber) === cleanStr(r.patientRef))) ||
          (cleanStr(r.patientName) === cleanTarget || r.patientName.toUpperCase().includes(target) || target.includes(r.patientName.toUpperCase()))
        )
      );

      if (matchedReportsByName.length > 0 || matchedPatientsByName.length > 0) {
        const displayPatient: Patient = matchedPatientsByName[0] || {
          id: matchedReportsByName[0].patientId || 'PAT-PORTAL',
          refNumber: matchedReportsByName[0].patientRef || 'GC-PORTAL',
          name: matchedReportsByName[0].patientName,
          dob: '',
          age: matchedReportsByName[0].age,
          gender: matchedReportsByName[0].gender,
          mobile: matchedReportsByName[0].mobile,
          address: '',
          city: '',
          district: '',
          state: '',
          pincode: '',
          registrationDate: matchedReportsByName[0].reportDate,
          outstandingBalance: 0
        };

        setAuthenticatedPatient(displayPatient);
        setPatientReports(matchedReportsByName);
        return;
      }
    }

    // Not found in any format
    setSearchError(`No diagnostic record found matching "${rawInput}". Please check your Report Number (e.g. RPT-2026-XXXX), Patient Reference (e.g. GC-2026-XXXX), APT Number (e.g. APT-XXXX), or registered Mobile Number.`);
  };

  const handleMobileSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    setCaptchaError(false);
    const cleanDigits = mobileInput.replace(/\D/g, '').trim();
    const phone10 = cleanDigits.slice(-10);
    if (phone10.length !== 10) {
      setSearchError('Please enter a valid 10-digit registered mobile number.');
      return;
    }

    if (!captchaInput.trim()) {
      setSearchError('Please enter the security verification code (CAPTCHA) shown below.');
      setCaptchaError(true);
      return;
    }

    if (captchaInput.trim().toLowerCase() !== captchaCode.toLowerCase()) {
      setSearchError('Security CAPTCHA verification failed. Please enter the characters exactly as shown.');
      setCaptchaError(true);
      handleRefreshCaptcha();
      return;
    }

    const matchedPatients = patients.filter(p => cleanPhone(p.mobile) === phone10);
    const matchedAppointments = appointments.filter(a => cleanPhone(a.mobile) === phone10);

    const candidateReports = reports.filter(r => 
      !EXCLUDED_REPORT_IDS.includes(r.id) &&
      !EXCLUDED_REPORT_IDS.includes(r.reportNumber) &&
      (
        cleanPhone(r.mobile) === phone10 ||
        matchedPatients.some(p => p.id === r.patientId || cleanStr(p.refNumber) === cleanStr(r.patientRef)) ||
        matchedAppointments.some(a => cleanStr(a.id) === cleanStr(r.patientRef))
      )
    );

    if (matchedPatients.length === 0 && candidateReports.length === 0) {
      setSearchError(`No patient or diagnostic report found matching mobile number +91 ${phone10}. Please verify your registered number.`);
      return;
    }

    const displayPatient: Patient = matchedPatients[0] || (candidateReports.length > 0 ? {
      id: candidateReports[0].patientId || 'PAT-PORTAL',
      refNumber: candidateReports[0].patientRef || 'GC-PORTAL',
      name: candidateReports[0].patientName,
      dob: '',
      age: candidateReports[0].age,
      gender: candidateReports[0].gender,
      mobile: phone10,
      address: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      registrationDate: candidateReports[0].reportDate,
      outstandingBalance: 0
    } : {
      id: 'PAT-PORTAL',
      refNumber: 'GC-PORTAL',
      name: matchedAppointments[0]?.patientName || 'Registered Patient',
      dob: '',
      age: 30,
      gender: 'Male',
      mobile: phone10,
      address: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      registrationDate: new Date().toISOString(),
      outstandingBalance: 0
    });

    const matchedReports = candidateReports.filter(r => 
      (displayPatient.id && r.patientId === displayPatient.id) ||
      (displayPatient.refNumber && cleanStr(r.patientRef) === cleanStr(displayPatient.refNumber)) ||
      cleanStr(r.patientName) === cleanStr(displayPatient.name)
    );

    setAuthenticatedPatient(displayPatient);
    setPatientReports(matchedReports.length > 0 ? matchedReports : candidateReports);
  };

  const handleLogout = () => {
    setAuthenticatedPatient(null);
    setPatientReports([]);
    setRefNumberInput('');
    setMobileInput('');
    handleRefreshCaptcha();
  };

  // Derive live authenticated patient and reports from context so demographic/status edits sync in real time
  const liveAuthenticatedPatient = authenticatedPatient
    ? (patients.find(p =>
        (authenticatedPatient.id && p.id === authenticatedPatient.id) ||
        (authenticatedPatient.refNumber && cleanStr(p.refNumber) === cleanStr(authenticatedPatient.refNumber))
      ) || authenticatedPatient)
    : null;

  const currentPatientReports = liveAuthenticatedPatient
    ? reports.filter(r => {
        if (EXCLUDED_REPORT_IDS.includes(r.id) || EXCLUDED_REPORT_IDS.includes(r.reportNumber)) return false;
        const matchesRef = cleanStr(r.patientRef) === cleanStr(liveAuthenticatedPatient.refNumber);
        const matchesId = Boolean(liveAuthenticatedPatient.id && r.patientId === liveAuthenticatedPatient.id);
        const matchesName = Boolean(liveAuthenticatedPatient.name && r.patientName && cleanStr(r.patientName) === cleanStr(liveAuthenticatedPatient.name));
        const belongsToPatient = matchesRef || matchesId || (matchesName && cleanPhone(r.mobile) === cleanPhone(liveAuthenticatedPatient.mobile));
        return belongsToPatient && patientReports.some(pr => pr.id === r.id);
      })
    : [];

  // If patient has authenticated, show their exclusive report dashboard
  if (liveAuthenticatedPatient) {
    return (
      <PatientReportDashboard
        patient={liveAuthenticatedPatient}
        reports={currentPatientReports.length > 0 ? currentPatientReports : patientReports}
        settings={settings}
        onLogout={handleLogout}
        onRecordDownload={recordReportDownload}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      
      {/* If looking at Tests Directory view */}
      {activeSection === 'tests' ? (
        <TestDirectorySection
          tests={tests}
          packages={packages}
          settings={settings}
          onBookHomeCollection={(name) => {
            setInitialBookingService(name);
            setHomeCollectionModalOpen(true);
          }}
        />
      ) : activeSection === 'contact' ? (
        /* Contact Section */
        <div className="max-w-5xl mx-auto px-4 py-16">
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
              Patient Care & Helpdesk
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-3">
              We're Here to Help with Your Reports
            </h2>
            <p className="text-sm text-slate-500 max-w-xl mx-auto mt-2">
              Have questions regarding fasting instructions, sample recollecting, or downloading your PDF report? Our support team is available 24/7.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 text-left">
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                <PhoneCall className="w-8 h-8 text-blue-600 mb-3" />
                <h3 className="font-bold text-slate-900 text-sm">Call Diagnostic Centre</h3>
                <p className="text-xs text-slate-500 mt-1">Direct support & sample queries</p>
                <p className="text-sm font-bold text-blue-700 font-mono mt-2">{settings.phone}</p>
                <p className="text-xs text-slate-600 font-mono">Emergency: {settings.emergencyPhone}</p>
              </div>

              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                <CalendarCheck className="w-8 h-8 text-teal-600 mb-3" />
                <h3 className="font-bold text-slate-900 text-sm">Laboratory Timings</h3>
                <p className="text-xs text-slate-500 mt-1">Sample collection & reports</p>
                <p className="text-xs font-semibold text-slate-800 mt-2">Mon - Sat: 07:00 AM - 09:00 PM</p>
                <p className="text-xs text-slate-600">Sunday: 07:30 AM - 01:00 PM</p>
              </div>

              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                <ShieldCheck className="w-8 h-8 text-emerald-600 mb-3" />
                <h3 className="font-bold text-slate-900 text-sm">NABL Quality Accreditation</h3>
                <p className="text-xs text-slate-500 mt-1">ISO 15189:2022 Certified</p>
                <p className="text-xs font-mono font-bold text-slate-800 mt-2">Cert: {settings.nablAccreditationNumber}</p>
                <p className="text-[11px] text-slate-500">GSTIN: {settings.gstin}</p>
              </div>
            </div>

            <div className="mt-8 text-center">
              <button
                onClick={() => setActiveSection('download')}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs shadow-md transition"
              >
                Go to Report Search
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Default Home & Report Search Landing Page */
        <>
          {/* Hero Section with 5-Second Laboratory Facility Slideshow Background */}
          <FacilitySlideshowBackground>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
              
              <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
                <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-md">
                  Your Diagnostic Reports,<br />
                  <span className="bg-gradient-to-r from-teal-300 via-sky-300 to-blue-200 bg-clip-text text-transparent">
                    Anytime, Anywhere.
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-slate-200 mt-3 max-w-xl mx-auto leading-relaxed drop-shadow-xs">
                  Access your confidential laboratory test results securely from the comfort of your home.
                </p>
              </div>

              {/* Main Report Search Card (Section 14 & 3) */}
              <div id="download-card" className="max-w-xl mx-auto bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl shadow-black/50 border border-white/40 overflow-hidden">
                
                {/* Search Card Header */}
                <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold">Download Your Reports</h2>
                      <p className="text-[11px] text-slate-400">Enter your details to securely access reports</p>
                    </div>
                  </div>
                  {settings.enableDownloadReports === false && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-950/80 border border-amber-500/50 px-2.5 py-1 rounded-full">
                      Temporarily Unavailable
                    </span>
                  )}
                </div>

                {settings.enableDownloadReports === false ? (
                  <div className="p-6 sm:p-8 space-y-5 text-center bg-white">
                    {/* Warning Icon Badge */}
                    <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-amber-200">
                      <Clock className="w-9 h-9 text-amber-600" />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/90 border border-amber-300 px-3 py-1 rounded-full">
                        Maintenance Update
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-1">
                        Temporarily Unavailable, we will be soon Live
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                        Online report lookup and digital PDF downloading are temporarily offline for routine database optimization and security maintenance. We will be back online shortly.
                      </p>
                    </div>

                    {/* Physical Report Pickup Notice */}
                    <div className="bg-gradient-to-r from-amber-50/70 via-slate-50 to-amber-50/70 border border-amber-200/90 rounded-2xl p-4 sm:p-5 text-left shadow-2xs space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-amber-200/60 pb-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Physical Report Collection Desk is Open</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Patients and attendants may collect physical printed NABL reports with authorized doctor signatures and QR stamps directly from our central counter:
                      </p>
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" />
                          <span>{settings.labName} — Reception &amp; Dispatch Desk</span>
                        </div>
                        <p className="text-slate-600 pl-5">
                          {settings.address}, {settings.cityState}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">Helpline Inquiry</span>
                          <span className="font-bold text-blue-600 font-mono text-xs">{settings.phone}</span>
                        </div>
                        <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">Emergency Lab Desk</span>
                          <span className="font-bold text-red-600 font-mono text-xs">{settings.emergencyPhone}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Tab Switcher: Ref / APT / Report ID vs Mobile No */}
                <div className="p-2 bg-slate-100 flex gap-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchMethod('REF_NUMBER');
                      setSearchError('');
                      setCaptchaError(false);
                      setCaptchaInput('');
                    }}
                    className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition ${
                      searchMethod === 'REF_NUMBER' 
                        ? 'bg-white text-blue-700 shadow-sm' 
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Hash className="w-4 h-4 text-blue-600" />
                    <span>Search by Patient Ref / APT / Report ID</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSearchMethod('MOBILE_NUMBER');
                      setSearchError('');
                      setCaptchaError(false);
                      setCaptchaInput('');
                    }}
                    className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition ${
                      searchMethod === 'MOBILE_NUMBER' 
                        ? 'bg-white text-blue-700 shadow-sm' 
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-teal-600" />
                    <span>Search by Mobile No.</span>
                  </button>
                </div>

                {/* Error Banner */}
                {searchError && (
                  <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{searchError}</span>
                  </div>
                )}

                {/* Search Form */}
                <div className="p-6">
                  {searchMethod === 'REF_NUMBER' ? (
                    <form onSubmit={handleRefSearchSubmit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Patient Reference Number / APT Number / Report ID / Mobile No.
                        </label>
                        <div className="relative">
                          <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={refNumberInput}
                            onChange={(e) => setRefNumberInput(e.target.value.toUpperCase())}
                            placeholder="e.g. GC-2026-7419, APT-3184, RPT-2026-6428, or 8001896444"
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-mono font-semibold text-slate-800 uppercase"
                          />
                        </div>
                      </div>

                      {/* Security Verification CAPTCHA (Alphabet, Numeric, Special Character) */}
                      <CaptchaBox
                        captchaCode={captchaCode}
                        onRefresh={handleRefreshCaptcha}
                        value={captchaInput}
                        onChange={(val) => {
                          setCaptchaInput(val);
                          setCaptchaError(false);
                        }}
                        hasError={captchaError}
                      />

                      <button
                        type="submit"
                        className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition"
                      >
                        <span>Download Diagnostic Reports</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleMobileSearchSubmit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Registered 10-Digit Mobile Number
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-3.5 font-mono text-xs font-semibold text-slate-500">
                            +91
                          </span>
                          <input
                            type="tel"
                            maxLength={10}
                            value={mobileInput}
                            onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter 10-digit number"
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-mono font-semibold text-slate-800"
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Instant access using your registered mobile number from booking.
                        </p>
                      </div>

                      {/* Security Verification CAPTCHA (Alphabet, Numeric, Special Character) */}
                      <CaptchaBox
                        captchaCode={captchaCode}
                        onRefresh={handleRefreshCaptcha}
                        value={captchaInput}
                        onChange={(val) => {
                          setCaptchaInput(val);
                          setCaptchaError(false);
                        }}
                        hasError={captchaError}
                      />

                      <button
                        type="submit"
                        className="w-full py-3.5 px-4 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-xs shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition"
                      >
                        <span>Find &amp; Download My Reports</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                    <span>Instant &amp; Direct Report Access</span>
                  </div>

                </div>
                  </>
                )}
              </div>

            </div>
          </FacilitySlideshowBackground>

          {/* 3 Pillars of Service Feature Grid */}
          <section className="py-16 bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4">
                    <Clock className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">24/7 Online Access</h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    View and print your finalized diagnostic results anytime from any smartphone, tablet, or desktop without traveling to the laboratory.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="w-12 h-12 bg-teal-100 text-teal-700 rounded-xl flex items-center justify-center mb-4">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Secure OTP Verification</h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    Reference numbers alone never disclose patient reports. Authenticated 2-step OTP verification guarantees data privacy compliance under DPDP regulations.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
                    <Award className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">NABL Accredited Accuracy</h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    Every report is verified and digitally signed by certified pathologists and medical laboratory technologists with authentic QR validation codes.
                  </p>
                </div>

              </div>
            </div>
          </section>

          {/* State-of-the-Art Diagnostic Infrastructure & Facility Gallery (7 HD Photos) */}
          <section className="py-16 bg-slate-50 border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-8">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                  Advanced Infrastructure
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
                  Laboratory &amp; Diagnostic Center
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {FACILITY_SLIDES.map((slide, idx) => (
                  <div 
                    key={slide.id}
                    className={`group relative rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:border-teal-500 transition-all duration-300 ${
                      idx === 0 ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="relative aspect-video sm:aspect-auto sm:h-56 overflow-hidden">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                      <div className="absolute top-3 left-3">
                        <span className="text-[10px] font-bold text-teal-300 bg-slate-900/80 backdrop-blur-md border border-teal-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {slide.tag}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <h4 className="text-xs sm:text-sm font-bold leading-snug drop-shadow-sm">
                          {slide.title}
                        </h4>
                        <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 drop-shadow-xs">
                          {slide.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* How It Works 4-Step Guide */}
          <section className="py-16 bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                  Simple 4-Step Workflow
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
                  How to Download Your Report
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
                  Follow these simple steps to access your official laboratory diagnostic reports.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { step: '01', title: 'Enter Reference No.', desc: 'Input your 10-digit mobile number or unique Patient Ref No from your booking slip.' },
                  { step: '02', title: 'Verify via Mobile OTP', desc: 'A secure 6-digit one-time code is dispatched to confirm patient identity.' },
                  { step: '03', title: 'View Report Status', desc: 'See if your report is under processing, awaiting approval, or published.' },
                  { step: '04', title: 'Download & Print PDF', desc: 'Instantly download your NABL digitally signed medical report with QR code.' }
                ].map((item, idx) => (
                  <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative">
                    <span className="text-3xl font-extrabold text-blue-100 font-mono block mb-2">
                      {item.step}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

            </div>
          </section>
        </>
      )}

      {/* Patient Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Activity className="w-5 h-5 text-teal-400" />
                <span>{settings.labName}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {settings.tagline}
              </p>
              <div className="text-[11px] text-slate-500 font-mono">
                NABL Accr: {settings.nablAccreditationNumber} • GSTIN: {settings.gstin}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
                Laboratory Address
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {settings.address}
              </p>
              <p className="text-xs text-slate-400 mt-1 font-semibold text-slate-300">
                {settings.cityState}
              </p>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Ph: {settings.phone}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
                Quick Patient Links
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button onClick={() => setActiveSection('download')} className="hover:text-white transition">
                    Download Diagnostic Reports
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveSection('tests')} className="hover:text-white transition">
                    Test Directory & Packages
                  </button>
                </li>
                <li>
                  <button onClick={() => setHomeCollectionModalOpen(true)} className="hover:text-white transition">
                    Book Home Phlebotomy Visit
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveSection('contact')} className="hover:text-white transition">
                    Center Timings & Contact
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>
              © 2026 {settings.labName}. All rights reserved. Indian DPDP & NABL Compliant.
            </div>
            <div className="flex items-center gap-4">
              <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
              <span>•</span>
              <span className="hover:text-slate-400 cursor-pointer">Terms & Conditions</span>
              <span>•</span>
              <span className="hover:text-slate-400 cursor-pointer">NABL Quality Charter</span>
            </div>
          </div>

        </div>
      </footer>

      {/* Book Home Collection Modal */}
      {homeCollectionModalOpen && (
        <BookHomeCollectionModal
          initialServiceName={initialBookingService}
          settings={settings}
          onBook={(aptData) => {
            return addAppointment(aptData);
          }}
          onClose={() => {
            setHomeCollectionModalOpen(false);
            setInitialBookingService('');
          }}
        />
      )}

    </div>
  );
};
