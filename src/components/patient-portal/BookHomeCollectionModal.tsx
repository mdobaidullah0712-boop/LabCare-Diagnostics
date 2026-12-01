import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  CheckCircle, 
  X, 
  Mail, 
  FileText, 
  AlertCircle, 
  Search, 
  Stethoscope,
  TestTube,
  Copy,
  Check,
  Printer
} from 'lucide-react';
import { Appointment, LabSettings, Gender } from '../../types';
import { useLab } from '../../context/LabContext';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateAppointmentA4Html } from '../../utils/printTemplates';
import { generateUniqueAppointmentId } from '../../utils/idUtils';

interface Props {
  initialServiceName?: string;
  settings: LabSettings;
  onBook: (data: Omit<Appointment, 'id' | 'createdAt'>) => Appointment | void;
  onClose: () => void;
}

export const BookHomeCollectionModal: React.FC<Props> = ({
  initialServiceName = '',
  settings,
  onBook,
  onClose
}) => {
  const { tests, packages, doctors, addPatient, patients, appointments } = useLab();

  // Mode Selection: Home Collection vs In-Lab Walk In
  const [isHomeCollection, setIsHomeCollection] = useState(true);

  // Form states copied from Register New Patient (3rd Screenshot)
  const [patientName, setPatientName] = useState('');
  const [parentOrSpouseName, setParentOrSpouseName] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState<Gender>('Male');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [referringDoctorName, setReferringDoctorName] = useState('Self / Walk-in / OPD');
  const [referringDoctorId, setReferringDoctorId] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState(
    initialServiceName ? `Requested test: ${initialServiceName}` : ''
  );

  // Diagnostic Test Selection from Master Catalog
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>(() => {
    if (initialServiceName) {
      const match = tests.find(t => t.name.toLowerCase() === initialServiceName.toLowerCase());
      return match ? [match.id] : [];
    }
    return [];
  });
  const [testSearchTerm, setTestSearchTerm] = useState('');

  // Schedule Information
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [time, setTime] = useState('08:00 AM');

  // UI state
  const [submitted, setSubmitted] = useState(false);
  const [createdAppointment, setCreatedAppointment] = useState<Appointment | null>(null);
  const [copiedAptId, setCopiedAptId] = useState(false);
  const [formError, setFormError] = useState('');

  // Filtered master catalog tests
  const filteredCatalogTests = useMemo(() => {
    const q = testSearchTerm.toLowerCase().trim();
    if (!q) return tests.slice(0, 12);
    return tests.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [tests, testSearchTerm]);

  const selectedTestsTotal = useMemo(() => {
    return selectedTestIds.reduce((sum, id) => {
      const t = tests.find(item => item.id === id);
      return sum + (t?.price || 0);
    }, 0);
  }, [selectedTestIds, tests]);

  const toggleTest = (id: string) => {
    setSelectedTestIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!patientName.trim()) {
      setFormError('Please enter the patient full name.');
      return;
    }
    const cleanMobile = mobile.replace(/\D/g, '').trim();
    if (cleanMobile.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (age === '' || Number(age) <= 0) {
      setFormError('Please enter a valid age in years.');
      return;
    }

    // Match existing patient ID if already registered in system (DO NOT auto-register new patient before admin clicks Forward to Registration)
    const existingPatient = patients.find(
      p => p.mobile === cleanMobile && p.name.trim().toLowerCase() === patientName.trim().toLowerCase()
    );
    const linkedPatientId = existingPatient?.id;

    const appointmentPayload: Omit<Appointment, 'id' | 'createdAt'> = {
      patientId: linkedPatientId,
      patientName: patientName.trim(),
      parentOrSpouseName: parentOrSpouseName.trim() || undefined,
      dob: dob || undefined,
      age: Number(age) || undefined,
      gender,
      mobile: cleanMobile,
      email: email.trim() || undefined,
      bloodGroup: bloodGroup || undefined,
      referringDoctorId: referringDoctorId || undefined,
      referringDoctorName: referringDoctorName.trim() || 'Self / Walk-in / OPD',
      city: city.trim() || '',
      pincode: pincode.trim() || undefined,
      medicalHistory: medicalHistory.trim() || undefined,
      date,
      time,
      selectedTestIds,
      selectedPackageIds: [],
      isHomeCollection,
      collectionAddress: address.trim() || undefined,
      status: 'BOOKED',
      notes: specialInstructions.trim() || undefined
    };

    let bookedResult = onBook(appointmentPayload);
    if (!bookedResult || typeof bookedResult !== 'object' || !('id' in bookedResult)) {
      bookedResult = {
        ...appointmentPayload,
        id: generateUniqueAppointmentId(appointments || []),
        createdAt: new Date().toISOString()
      };
    }

    setCreatedAppointment(bookedResult as Appointment);
    setSubmitted(true);
  };

  const handleCopyAptId = async () => {
    if (!createdAppointment?.id) return;
    const text = createdAppointment.id;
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
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Copy fallback failed:', err);
      }
    }

    setCopiedAptId(true);
    setTimeout(() => {
      setCopiedAptId(false);
    }, 2500);
  };

  const handlePrintAptSlip = () => {
    if (!createdAppointment) return;
    const html = generateAppointmentA4Html(createdAppointment, settings, tests, packages || []);
    printIsolatedContent(html, { title: `Appointment_${createdAppointment.id}` });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-5 sm:p-7 relative border border-slate-100 my-4 max-h-[94vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* If Book Diagnostic Sample Collection is Deactivated by Admin */}
        {settings.enableBookSampleCollection === false ? (
          <div className="text-center py-6 sm:py-8 space-y-5">
            {/* Maintenance Warning Icon Badge */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-amber-100 text-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-amber-200">
              <Clock className="w-9 h-9 sm:w-11 h-11 text-amber-600" />
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/90 border border-amber-300 px-3 py-1 rounded-full">
                Service Notice
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Temporarily Unavailable, we will be soon Live
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Online diagnostic sample collection and appointment booking are currently undergoing scheduled upgrades &amp; fleet maintenance. We apologize for the temporary interruption and will be live very soon.
              </p>
            </div>

            {/* Helpline & Direct Contact Box */}
            <div className="bg-gradient-to-r from-amber-50/70 via-slate-50 to-amber-50/70 border border-amber-200/90 rounded-2xl p-4 sm:p-5 max-w-xl mx-auto text-left shadow-2xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-amber-200/60 pb-2">
                <Phone className="w-4 h-4 text-blue-600" />
                <span>Need Urgent Sample Collection or Doctor Assistance?</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Our physical laboratory and phone dispatch helpdesk remain fully operational 24/7. Please reach out to our team directly:
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Central Helpline</span>
                  <a href={`tel:${settings.phone}`} className="font-bold text-blue-600 hover:underline flex items-center gap-1.5 mt-0.5 font-mono">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{settings.phone}</span>
                  </a>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">24/7 Emergency Line</span>
                  <a href={`tel:${settings.emergencyPhone}`} className="font-bold text-red-600 hover:underline flex items-center gap-1.5 mt-0.5 font-mono">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{settings.emergencyPhone}</span>
                  </a>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Physical Walk-in Reception</span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {settings.address}, {settings.cityState}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        ) : submitted && createdAppointment ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Diagnostic Sample Collection Scheduled!</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{patientName}</strong>. Our central phlebotomy dispatch coordinator will call <strong>+91 {mobile}</strong> to confirm your technician appointment on <strong>{date} at {time}</strong>.
              </p>
            </div>

            {/* Red colour box section from user's request: APT NUMBER with 1-Click Copy */}
            <div className="bg-gradient-to-r from-blue-50 via-teal-50/70 to-blue-50 border-2 border-dashed border-blue-400 rounded-2xl p-4 max-w-md mx-auto my-3 text-center shadow-xs">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 block">
                Appointment Reference / APT Number
              </span>
              <div className="flex items-center justify-center gap-2.5 mt-1.5">
                <span className="text-2xl sm:text-3xl font-black font-mono text-blue-700 tracking-wider">
                  {createdAppointment.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopyAptId}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border shadow-2xs ${
                    copiedAptId 
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 hover:text-slate-900'
                  }`}
                  title="Copy Appointment Number"
                >
                  {copiedAptId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copy APT</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Please quote this <strong>APT Number ({createdAppointment.id})</strong> for inquiries, home phlebotomy dispatch & report tracking.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-md mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-200 pb-1.5">
                <span className="text-slate-500 font-medium">Appointment Number:</span>
                <span className="font-mono font-bold text-blue-700">{createdAppointment.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Mode:</span>
                <span className="font-semibold text-teal-700">{isHomeCollection ? 'Home Phlebotomy Visit' : 'In-Lab Walk In Visit'}</span>
              </div>
              {isHomeCollection && address && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Address:</span>
                  <span className="font-medium text-slate-800 text-right max-w-xs">{address}, {city} - {pincode}</span>
                </div>
              )}
              {selectedTestIds.length > 0 && (
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-slate-500">Diagnostic Tests:</span>
                  <span className="font-bold text-blue-700">{selectedTestIds.length} investigations (₹{selectedTestsTotal})</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrintAptSlip}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
                title="Print Booking Confirmation Slip"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Print Booking Slip</span>
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition cursor-pointer"
              >
                Done & Close
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Modal Title Banner */}
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 bg-teal-50 border border-teal-200 text-teal-700 rounded-xl flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">Book Diagnostic Sample Collection</h3>
                <p className="text-xs text-slate-500">Free certified home phlebotomist visit available</p>
              </div>
            </div>

            {/* Error Message Alert */}
            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              {/* Visit Mode Toggle */}
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setIsHomeCollection(true)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition cursor-pointer ${
                    isHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Home Sample Collection
                </button>
                <button
                  type="button"
                  onClick={() => setIsHomeCollection(false)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition cursor-pointer ${
                    !isHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Lab Walk In Visit
                </button>
              </div>

              {/* Section 1: Clinical Demographics (Option copy from 3rd screenshot) */}
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Parents / Spouse Name</label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={parentOrSpouseName}
                        onChange={(e) => setParentOrSpouseName(e.target.value)}
                        placeholder="Father's / Mother's / Spouse's Name"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => {
                        setDob(e.target.value);
                        if (e.target.value) {
                          const birthYear = new Date(e.target.value).getFullYear();
                          const curYear = new Date().getFullYear();
                          setAge(Math.max(0, curYear - birthYear));
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  {/* Age & Gender */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Age (Years) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={125}
                        value={age}
                        onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Age"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as Gender)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* 10-Digit Mobile Number */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">10-Digit Mobile Number *</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="98200XXXXX"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                      />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="patient@example.com"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    >
                      <option value="">Not Known / Blank</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>

                  {/* Referring Doctor (Editable / Direct Type) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-slate-700">Referring Doctor</label>
                      <span className="text-[10px] text-blue-600 font-semibold">Editable Name / Direct Type</span>
                    </div>
                    <div className="relative">
                      <Stethoscope className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        list="home-collection-doctors"
                        value={referringDoctorName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReferringDoctorName(val);
                          const matched = doctors.find(d => 
                            d.name.toLowerCase() === val.toLowerCase() ||
                            `${d.name} (${d.specialization})`.toLowerCase() === val.toLowerCase()
                          );
                          setReferringDoctorId(matched ? matched.id : '');
                        }}
                        placeholder="Self / Walk-in / OPD or Doctor name"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none text-xs"
                      />
                      <datalist id="home-collection-doctors">
                        <option value="Self / Walk-in / OPD" />
                        {doctors.map(d => (
                          <option key={d.id} value={`${d.name} (${d.specialization})`} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* Full Residential Address */}
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Full Residential Address {isHomeCollection ? '*' : '(Optional)'}
                    </label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required={isHomeCollection}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House/Flat No, Street, Landmark"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  {/* City & PIN Code */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City name"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="6-digit PIN"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>

                  {/* Preferred Date & Time Slot */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Preferred Date *</label>
                    <div className="relative">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Time Slot *</label>
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      >
                        <option value="07:00 AM">07:00 AM - 08:00 AM (Fasting)</option>
                        <option value="08:00 AM">08:00 AM - 09:00 AM (Fasting)</option>
                        <option value="09:00 AM">09:00 AM - 10:00 AM</option>
                        <option value="11:00 AM">11:00 AM - 12:00 PM</option>
                        <option value="04:00 PM">04:00 PM - 05:00 PM</option>
                      </select>
                    </div>
                  </div>

                  {/* Clinical / Medical History */}
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Clinical / Medical History</label>
                    <textarea
                      rows={2}
                      value={medicalHistory}
                      onChange={(e) => setMedicalHistory(e.target.value)}
                      placeholder="e.g. Hypertension x 5 yrs, Diabetic, Stent placed, Drug allergies"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  {/* Specific Tests / Special Instructions */}
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Specific Tests / Special Instructions
                    </label>
                    <textarea
                      rows={2}
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="e.g. 12-hour overnight fasting required, STAT urgent delivery, patient taking blood thinners, collect EDTA tube first"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>

                {/* Section 2: Diagnostic Test Catalog Selection with Search & Cross Sign */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-semibold text-slate-700">
                      Diagnostic Test & Investigation Catalog ({selectedTestIds.length} selected)
                    </label>
                    {selectedTestIds.length > 0 && (
                      <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Total: ₹{selectedTestsTotal}
                      </span>
                    )}
                  </div>

                  {/* Test Search with cross sign */}
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={testSearchTerm}
                      onChange={(e) => setTestSearchTerm(e.target.value)}
                      placeholder="Search diagnostic tests by name, code, or category..."
                      className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
                    />
                    {testSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setTestSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
                        title="Clear test search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Catalog Checkbox List */}
                  <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50/70">
                    {filteredCatalogTests.length === 0 ? (
                      <div className="py-3 text-center text-slate-400 text-[11px]">
                        No diagnostic tests found matching "{testSearchTerm}".
                      </div>
                    ) : (
                      filteredCatalogTests.map(t => {
                        const isChecked = selectedTestIds.includes(t.id);
                        return (
                          <label
                            key={t.id}
                            className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition ${
                              isChecked ? 'bg-blue-50/80 border border-blue-200' : 'hover:bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleTest(t.id)}
                              className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="font-semibold text-slate-800 text-xs block truncate">{t.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{t.code} • {t.category}</span>
                            </div>
                            <span className="text-[11px] font-mono font-bold text-slate-700 ml-2">₹{t.price}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 text-xs mt-3 transition cursor-pointer"
              >
                Confirm Appointment Request
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
