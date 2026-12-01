import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { Appointment, AppointmentStatus } from '../../types';
import { 
  Calendar, 
  Clock, 
  Search, 
  Plus, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  CalendarDays, 
  User, 
  Phone,
  Home,
  Check,
  X,
  RotateCw,
  Printer,
  Edit2,
  Trash2,
  UserPlus,
  Receipt,
  AlertCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
  Building2
} from 'lucide-react';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateAppointmentA4Html, generateAppointmentThermal88mmHtml } from '../../utils/printTemplates';

interface AppointmentManagementProps {
  onNavigate?: (tab: string) => void;
}

export const AppointmentManagement: React.FC<AppointmentManagementProps> = ({ onNavigate }) => {
  const { 
    appointments, 
    addAppointment, 
    updateAppointment, 
    deleteAppointment, 
    updateAppointmentStatus, 
    patients,
    addPatient,
    updatePatient,
    settings, 
    tests, 
    packages, 
    refreshData 
  } = useLab();

  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [forwardToast, setForwardToast] = useState<string | null>(null);

  // Archive Appointment State
  const [archiveSearchQuery, setArchiveSearchQuery] = useState('');
  const [archiveFilterDate, setArchiveFilterDate] = useState('');
  const [archiveFilterStatus, setArchiveFilterStatus] = useState<string>('ALL');
  const [archivePageSize, setArchivePageSize] = useState<number>(10);
  const [archiveCurrentPage, setArchiveCurrentPage] = useState<number>(1);

  // New Appointment Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [parentOrSpouseName, setParentOrSpouseName] = useState('');
  const [mobile, setMobile] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('08:30 AM');
  const [isHomeCollection, setIsHomeCollection] = useState(false);
  const [collectionAddress, setCollectionAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [newTestSearchTerm, setNewTestSearchTerm] = useState('');

  // Edit Appointment Modal State
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editPatientName, setEditPatientName] = useState('');
  const [editParentOrSpouseName, setEditParentOrSpouseName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editIsHomeCollection, setEditIsHomeCollection] = useState(false);
  const [editCollectionAddress, setEditCollectionAddress] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSelectedTestIds, setEditSelectedTestIds] = useState<string[]>([]);
  const [editStatus, setEditStatus] = useState<AppointmentStatus>('BOOKED');
  const [editTestSearchTerm, setEditTestSearchTerm] = useState('');

  // Filtered Tests for Modals
  const filteredNewTests = useMemo(() => {
    const q = newTestSearchTerm.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  }, [tests, newTestSearchTerm]);

  const filteredEditTests = useMemo(() => {
    const q = editTestSearchTerm.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  }, [tests, editTestSearchTerm]);

  // Delete Confirmation Modal State
  const [deletingAppointment, setDeletingAppointment] = useState<Appointment | null>(null);

  // Print Modal State
  const [printModalAppointment, setPrintModalAppointment] = useState<Appointment | null>(null);

  const filteredAppointments = appointments.filter(a => {
    // Forwarded / Completed or Cancelled appointments belong in "Archive Appointment" table below, not above
    if (a.status === 'COMPLETED' || a.status === 'CANCELLED') {
      return false;
    }

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      a.patientName.toLowerCase().includes(q) ||
      (a.parentOrSpouseName && a.parentOrSpouseName.toLowerCase().includes(q)) ||
      a.mobile.includes(q) ||
      a.id.toLowerCase().includes(q)
    );
    const matchesStatus = filterStatus === 'ALL' || a.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // All archived appointments (COMPLETED / Forwarded or CANCELLED)
  const allArchivedAppointments = useMemo(() => {
    return appointments.filter(a => a.status === 'COMPLETED' || a.status === 'CANCELLED');
  }, [appointments]);

  const forwardedArchivedCount = useMemo(() => {
    return appointments.filter(a => a.status === 'COMPLETED').length;
  }, [appointments]);

  const cancelledArchivedCount = useMemo(() => {
    return appointments.filter(a => a.status === 'CANCELLED').length;
  }, [appointments]);

  // Filtered Archived Appointments
  const filteredArchivedAppointments = useMemo(() => {
    return appointments.filter(a => {
      const isArchived = a.status === 'COMPLETED' || a.status === 'CANCELLED';
      if (!isArchived) return false;

      if (archiveFilterStatus === 'COMPLETED' && a.status !== 'COMPLETED') return false;
      if (archiveFilterStatus === 'CANCELLED' && a.status !== 'CANCELLED') return false;

      if (archiveFilterDate && a.date !== archiveFilterDate) return false;

      if (archiveSearchQuery.trim()) {
        const q = archiveSearchQuery.toLowerCase().trim();
        const match = (
          a.id.toLowerCase().includes(q) ||
          a.patientName.toLowerCase().includes(q) ||
          (a.parentOrSpouseName && a.parentOrSpouseName.toLowerCase().includes(q)) ||
          a.mobile.includes(q) ||
          (a.collectionAddress && a.collectionAddress.toLowerCase().includes(q)) ||
          (a.notes && a.notes.toLowerCase().includes(q))
        );
        if (!match) return false;
      }

      return true;
    });
  }, [appointments, archiveSearchQuery, archiveFilterDate, archiveFilterStatus]);

  const totalArchiveEntries = filteredArchivedAppointments.length;
  const totalArchivePages = Math.ceil(totalArchiveEntries / archivePageSize) || 1;
  const archiveStartIndex = (archiveCurrentPage - 1) * archivePageSize;
  const archiveEndIndex = Math.min(archiveStartIndex + archivePageSize, totalArchiveEntries);
  const paginatedArchivedAppointments = filteredArchivedAppointments.slice(archiveStartIndex, archiveEndIndex);

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName || !mobile) return;

    addAppointment({
      patientName,
      parentOrSpouseName: parentOrSpouseName.trim() || undefined,
      mobile: mobile.replace(/\D/g, '').trim(),
      date,
      time,
      selectedTestIds,
      selectedPackageIds: [],
      isHomeCollection,
      collectionAddress: isHomeCollection ? collectionAddress : undefined,
      status: 'BOOKED',
      notes
    });

    setModalOpen(false);
    // Reset form
    setPatientName('');
    setParentOrSpouseName('');
    setMobile('');
    setCollectionAddress('');
    setNotes('');
    setSelectedTestIds([]);
    setNewTestSearchTerm('');
  };

  const handleOpenEditModal = (apt: Appointment) => {
    setEditingAppointment(apt);
    setEditPatientName(apt.patientName);
    setEditParentOrSpouseName(apt.parentOrSpouseName || '');
    setEditMobile(apt.mobile);
    setEditDate(apt.date);
    setEditTime(apt.time);
    setEditIsHomeCollection(apt.isHomeCollection);
    setEditCollectionAddress(apt.collectionAddress || '');
    setEditNotes(apt.notes || '');
    setEditSelectedTestIds(apt.selectedTestIds || []);
    setEditStatus(apt.status);
    setEditTestSearchTerm('');
  };

  const handleSaveEditAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment || !editPatientName || !editMobile) return;

    // Once an appointment is archived (COMPLETED / CANCELLED), keep it archived
    const isCurrentlyArchived = editingAppointment.status === 'COMPLETED' || editingAppointment.status === 'CANCELLED';
    const finalStatus = isCurrentlyArchived && (editStatus !== 'COMPLETED' && editStatus !== 'CANCELLED')
      ? editingAppointment.status
      : editStatus;

    updateAppointment(editingAppointment.id, {
      patientName: editPatientName,
      parentOrSpouseName: editParentOrSpouseName.trim() || undefined,
      mobile: editMobile.replace(/\D/g, '').trim(),
      date: editDate,
      time: editTime,
      isHomeCollection: editIsHomeCollection,
      collectionAddress: editIsHomeCollection ? editCollectionAddress : undefined,
      notes: editNotes,
      selectedTestIds: editSelectedTestIds,
      status: finalStatus
    });

    setEditingAppointment(null);
  };

  const handleConfirmDeleteAppointment = () => {
    if (!deletingAppointment) return;
    deleteAppointment(deletingAppointment.id);
    setDeletingAppointment(null);
  };

  const handleForwardToPatientRegistration = (apt: Appointment) => {
    const cleanMobile = apt.mobile.replace(/\D/g, '').trim();
    
    // Check if there is already a patient registered explicitly for this exact appointment
    const exactMatch = patients.find(p => p.appointmentId === apt.id);
    
    // Check if an existing profile exists for demographics autofill
    const existingProfile = patients.find(p => 
      p.mobile === cleanMobile && p.name.trim().toLowerCase() === apt.patientName.trim().toLowerCase()
    );

    let regRef = '';
    if (exactMatch) {
      // Already registered for this exact appointment, update tests if needed
      updatePatient(exactMatch.id, {
        appointmentId: apt.id,
        selectedTestIds: (apt.selectedTestIds && apt.selectedTestIds.length > 0) ? apt.selectedTestIds : exactMatch.selectedTestIds
      });
      regRef = exactMatch.refNumber;
    } else if (existingProfile && !existingProfile.appointmentId) {
      // Existing patient record without an assigned appointment gets this appointment
      updatePatient(existingProfile.id, {
        appointmentId: apt.id,
        selectedTestIds: (apt.selectedTestIds && apt.selectedTestIds.length > 0) ? apt.selectedTestIds : existingProfile.selectedTestIds
      });
      regRef = existingProfile.refNumber;
    } else {
      // When the same identity patient books for the 2nd, 3rd, or subsequent times,
      // create a new patient registration encounter with the new changed APT Number
      const regRes = addPatient({
        name: apt.patientName.trim(),
        parentOrSpouseName: apt.parentOrSpouseName?.trim() || existingProfile?.parentOrSpouseName || undefined,
        dob: apt.dob || existingProfile?.dob || '',
        age: Number(apt.age) || existingProfile?.age || 0,
        gender: apt.gender || existingProfile?.gender || 'Male',
        mobile: cleanMobile,
        email: apt.email?.trim() || existingProfile?.email || undefined,
        bloodGroup: apt.bloodGroup || existingProfile?.bloodGroup || undefined,
        address: apt.collectionAddress?.trim() || existingProfile?.address || '',
        city: apt.city?.trim() || existingProfile?.city || '',
        district: apt.city?.trim() || existingProfile?.district || '',
        state: 'Maharashtra',
        pincode: apt.pincode?.trim() || existingProfile?.pincode || '',
        referringDoctorId: apt.referringDoctorId || existingProfile?.referringDoctorId || undefined,
        referringDoctorName: apt.referringDoctorName?.trim() || existingProfile?.referringDoctorName || 'Self / Walk-in / OPD',
        medicalHistory: apt.medicalHistory?.trim() || existingProfile?.medicalHistory || undefined,
        specialInstructions: apt.notes ? `Forwarded from Appointment #${apt.id}: ${apt.notes}` : `Forwarded from Appointment #${apt.id}`,
        selectedTestIds: apt.selectedTestIds || [],
        selectedTestNames: (apt.selectedTestIds || []).map(id => tests.find(t => t.id === id)?.name || id),
        appointmentId: apt.id,
        outstandingBalance: 0
      });
      if (regRes.success && regRes.patient) {
        regRef = regRes.patient.refNumber;
      }
    }

    // Mark appointment as COMPLETED so it is marked forwarded
    updateAppointmentStatus(apt.id, 'COMPLETED');

    sessionStorage.setItem('ldms_forward_toast', `Appointment ${apt.id} (${apt.patientName}) successfully moved to Patient Management & Registration with Patient Ref ${regRef}!`);

    if (onNavigate) {
      onNavigate('patients');
    } else {
      setForwardToast(`Appointment ${apt.id} (${apt.patientName}) successfully forwarded to Patient Registration.`);
      setTimeout(() => setForwardToast(null), 4000);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {forwardToast && (
        <div className="fixed top-4 right-4 z-50 bg-blue-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-top duration-200">
          <CheckCircle className="w-4 h-4" />
          <span>{forwardToast}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Scheduling & Phlebotomy Visits
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Appointment & Home Collection Management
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
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Appointments"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* Filters & Search with Cross Button */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient name, mobile, or Appointment ID..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-full border border-red-200 transition cursor-pointer"
                title="Clear search (Red Cross Sign)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-2.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
              title="Clear search filter"
            >
              <X className="w-3.5 h-3.5 text-red-500" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs font-semibold">
          {['ALL', 'BOOKED', 'WALK_IN'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition cursor-pointer ${
                filterStatus === st ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'ALL ACTIVE' : st.replace('_', ' ')}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('archive-appointment-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
            title="Jump to Archive Appointment table below"
          >
            <Archive className="w-3.5 h-3.5 text-blue-600" />
            <span>Archive ({allArchivedAppointments.length})</span>
          </button>
        </div>
      </div>

      {/* Appointments Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAppointments.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
            No appointments found matching your filter or search query.
          </div>
        ) : (
          filteredAppointments.map((apt) => {
            const isHome = apt.isHomeCollection;
            return (
              <div
                key={apt.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {apt.id}
                    </span>
                    <div className="flex items-center gap-1">
                      {isHome ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          <Home className="w-3 h-3 text-teal-600" /> Home Visit
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          <CalendarDays className="w-3 h-3 text-blue-600" /> Lab Walk-In
                        </span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        apt.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        apt.status === 'CANCELLED' ? 'bg-red-100 text-red-800 border-red-200' :
                        'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-1">
                    {apt.patientName}
                  </h3>
                  {apt.parentOrSpouseName && (
                    <div className="text-[11px] text-blue-700 font-medium">
                      Rel: {apt.parentOrSpouseName}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 font-mono mt-0.5">
                    +91 {apt.mobile}
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-slate-50 rounded-xl text-xs text-slate-700 border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>{apt.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      <span>{apt.time}</span>
                    </div>
                  </div>

                  {isHome && apt.collectionAddress && (
                    <div className="flex items-start gap-1.5 mt-2.5 text-xs text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                      <span className="text-[11px] line-clamp-2">{apt.collectionAddress}</span>
                    </div>
                  )}

                  {apt.notes && (
                    <p className="text-[11px] text-slate-500 italic mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      "{apt.notes}"
                    </p>
                  )}
                </div>

                {/* Actions Bar: Status Update + Forward + Print + Edit + Delete */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Status Update:</span>
                    <div className="flex items-center gap-1">
                      {apt.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'COMPLETED')}
                          className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded text-[11px] border border-emerald-200 transition cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                      {apt.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'CANCELLED')}
                          className="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded text-[11px] border border-red-200 transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Operational Action Buttons: Forward to Registration, Print, Edit, Delete */}
                  <div className="flex items-center justify-between gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleForwardToPatientRegistration(apt)}
                      className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold border border-blue-200 transition cursor-pointer shadow-2xs"
                      title="Forward demographics and tests to Clinical Demographics & Patient Management"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Forward to Registration</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPrintModalAppointment(apt)}
                      className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg border border-purple-200 transition cursor-pointer"
                      title="Print Appointment Slip (A4 / 88mm Thermal)"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(apt)}
                      className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg border border-amber-200 transition cursor-pointer"
                      title="Edit Appointment Details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingAppointment(apt)}
                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg border border-red-200 transition cursor-pointer"
                      title="Delete Appointment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Archive Appointment Section */}
      <div id="archive-appointment-section" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mt-8">
        {/* Archive Header */}
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-200">
                <Archive className="w-4 h-4" />
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Archive Appointment
              </h3>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold border border-blue-200">
                {allArchivedAppointments.length} Archived
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('ALL');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Archived ({allArchivedAppointments.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveFilterStatus('COMPLETED');
                setArchiveCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                archiveFilterStatus === 'COMPLETED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              ✓ Forwarded ({forwardedArchivedCount})
            </button>
            {cancelledArchivedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setArchiveFilterStatus('CANCELLED');
                  setArchiveCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  archiveFilterStatus === 'CANCELLED'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Cancelled ({cancelledArchivedCount})
              </button>
            )}
          </div>
        </div>

        {/* Archive Filters: Search with Red Cross, Calendar, and Show Entries */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          {/* Search with Red Cross Sign */}
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={archiveSearchQuery}
              onChange={(e) => {
                setArchiveSearchQuery(e.target.value);
                setArchiveCurrentPage(1);
              }}
              placeholder="Search by APT ID, Patient Name, Mobile, Location..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none transition"
            />
            {archiveSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setArchiveSearchQuery('');
                  setArchiveCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-full border border-red-200 transition cursor-pointer"
                title="Clear archive search (Red Cross Sign)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Calendar Date Filter */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus-within:bg-white focus-within:border-blue-600 transition">
              <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
              <input
                type="date"
                value={archiveFilterDate}
                onChange={(e) => {
                  setArchiveFilterDate(e.target.value);
                  setArchiveCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
                title="Filter archived appointments by calendar date"
              />
              {archiveFilterDate && (
                <button
                  type="button"
                  onClick={() => {
                    setArchiveFilterDate('');
                    setArchiveCurrentPage(1);
                  }}
                  className="p-0.5 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-full border border-red-200 transition cursor-pointer"
                  title="Clear calendar date filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-500 whitespace-nowrap">Show</span>
              <select
                value={archivePageSize}
                onChange={(e) => {
                  setArchivePageSize(Number(e.target.value));
                  setArchiveCurrentPage(1);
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

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">APT Number</th>
                <th className="py-3 px-4">Patient Name & Demographics</th>
                <th className="py-3 px-4">Contact Mobile</th>
                <th className="py-3 px-4">Visit Type & Location</th>
                <th className="py-3 px-4">Scheduled Date & Time</th>
                <th className="py-3 px-4 text-center">Archive Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedArchivedAppointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Archive className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                      <p className="font-semibold text-slate-500">No archived appointments found</p>
                      <p className="text-[11px] text-slate-400">
                        {allArchivedAppointments.length === 0
                          ? 'When an appointment is "Forwarded to Patient", it will appear here in the archive.'
                          : 'Try clearing your search query or calendar date filter.'}
                      </p>
                      {(archiveSearchQuery || archiveFilterDate) && (
                        <button
                          type="button"
                          onClick={() => {
                            setArchiveSearchQuery('');
                            setArchiveFilterDate('');
                            setArchiveCurrentPage(1);
                          }}
                          className="mt-1 px-3 py-1 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-100 transition cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reset Filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedArchivedAppointments.map((apt) => {
                  const isHome = apt.isHomeCollection;
                  return (
                    <tr key={apt.id} className="hover:bg-slate-50/80 transition group">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 shadow-2xs">
                          {apt.id}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 group-hover:text-blue-600 transition">
                          {apt.patientName}
                        </div>
                        {apt.parentOrSpouseName && (
                          <div className="text-[11px] text-slate-500">
                            Rel: {apt.parentOrSpouseName}
                          </div>
                        )}
                        {(apt.age || apt.gender) && (
                          <div className="text-[10px] text-slate-400">
                            {[apt.age ? `${apt.age} Yrs` : null, apt.gender].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>+91 {apt.mobile}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold w-fit ${
                            isHome ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}>
                            {isHome ? <Home className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                            <span>{isHome ? 'Home Visit' : 'Lab Walk-In'}</span>
                          </span>
                          {apt.collectionAddress && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-[220px]" title={apt.collectionAddress}>
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{apt.collectionAddress}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{apt.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{apt.time}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {apt.status === 'COMPLETED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[11px] font-bold border border-emerald-300 shadow-2xs">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>✓ Forwarded to Patient</span>
                          </span>
                        ) : apt.status === 'CANCELLED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 rounded-full text-[11px] font-bold border border-red-200 shadow-2xs">
                            <XCircle className="w-3.5 h-3.5 text-red-600" />
                            <span>Cancelled</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-[11px] font-bold border border-slate-200">
                            {apt.status}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Print Slip */}
                          <button
                            type="button"
                            onClick={() => setPrintModalAppointment(apt)}
                            className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg border border-purple-200 transition cursor-pointer"
                            title="Print Appointment Slip"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Details */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(apt)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200 transition cursor-pointer"
                            title="Edit Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeletingAppointment(apt)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg border border-red-200 transition cursor-pointer"
                            title="Delete Archived Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalArchiveEntries > 0 ? (
              <span>
                Showing <strong className="font-semibold text-slate-900">{archiveStartIndex + 1}</strong> to <strong className="font-semibold text-slate-900">{archiveEndIndex}</strong> of <strong className="font-semibold text-slate-900">{totalArchiveEntries}</strong> entries
                {totalArchiveEntries < allArchivedAppointments.length && (
                  <span className="text-slate-400 ml-1">(filtered from {allArchivedAppointments.length} total archived records)</span>
                )}
              </span>
            ) : (
              <span>Showing 0 entries</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={archiveCurrentPage <= 1}
              onClick={() => setArchiveCurrentPage(prev => Math.max(1, prev - 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalArchivePages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalArchivePages || Math.abs(p - archiveCurrentPage) <= 1)
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <React.Fragment key={page}>
                      {prev && page - prev > 1 && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setArchiveCurrentPage(page)}
                        className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold transition cursor-pointer ${
                          archiveCurrentPage === page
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
              disabled={archiveCurrentPage >= totalArchivePages}
              onClick={() => setArchiveCurrentPage(prev => Math.min(totalArchivePages, prev + 1))}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg font-medium border border-slate-200 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Book New Appointment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-900 mb-0.5">
              Schedule Diagnostic Appointment
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Create an in-lab appointment or assign a mobile phlebotomist for home collection.
            </p>

            <form onSubmit={handleCreateAppointment} className="space-y-3.5 text-xs">
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setIsHomeCollection(false)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition ${
                    !isHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Lab Walk-In
                </button>
                <button
                  type="button"
                  onClick={() => setIsHomeCollection(true)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition ${
                    isHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Home Phlebotomy Visit
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter patient full name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parents / Spouse Name</label>
                <input
                  type="text"
                  value={parentOrSpouseName}
                  onChange={(e) => setParentOrSpouseName(e.target.value)}
                  placeholder="e.g. Father, Mother or Spouse Name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Time Slot *</label>
                  <input
                    type="text"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="e.g. 08:30 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              {isHomeCollection && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phlebotomy Collection Address *</label>
                  <textarea
                    rows={2}
                    required={isHomeCollection}
                    value={collectionAddress}
                    onChange={(e) => setCollectionAddress(e.target.value)}
                    placeholder="Complete residential address with landmark and PIN code"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-semibold text-slate-700">
                    Diagnostic Tests Requested ({selectedTestIds.length} selected)
                  </label>
                  {selectedTestIds.length > 0 && (
                    <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      Total: ₹{selectedTestIds.reduce((sum, id) => sum + (tests.find(t => t.id === id)?.price || 0), 0)}
                    </span>
                  )}
                </div>

                {/* Test Search with cross sign */}
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={newTestSearchTerm}
                    onChange={(e) => setNewTestSearchTerm(e.target.value)}
                    placeholder="Search diagnostic tests by name, code, or category..."
                    className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
                  />
                  {newTestSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setNewTestSearchTerm('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition"
                      title="Clear test search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50">
                  {filteredNewTests.length === 0 ? (
                    <div className="py-3 text-center text-slate-400 text-[11px]">
                      No diagnostic tests found matching "{newTestSearchTerm}".
                    </div>
                  ) : (
                    filteredNewTests.map(t => {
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
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedTestIds(prev => [...prev, t.id]);
                              } else {
                                setSelectedTestIds(prev => prev.filter(id => id !== t.id));
                              }
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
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

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Instructions</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 10 hours fasting required, senior citizen"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Appointment Modal */}
      {editingAppointment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setEditingAppointment(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase">
                Modify Schedule
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                Edit Appointment: {editingAppointment.id}
              </h3>
            </div>

            <form onSubmit={handleSaveEditAppointment} className="space-y-3.5 text-xs">
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setEditIsHomeCollection(false)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition ${
                    !editIsHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Lab Walk-In
                </button>
                <button
                  type="button"
                  onClick={() => setEditIsHomeCollection(true)}
                  className={`flex-1 py-2 text-center rounded-lg font-semibold transition ${
                    editIsHomeCollection ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Home Phlebotomy Visit
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={editPatientName}
                  onChange={(e) => setEditPatientName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parents / Spouse Name</label>
                <input
                  type="text"
                  value={editParentOrSpouseName}
                  onChange={(e) => setEditParentOrSpouseName(e.target.value)}
                  placeholder="e.g. Father, Mother or Spouse Name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Time Slot *</label>
                  <input
                    type="text"
                    required
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Appointment Status *</label>
                {editingAppointment && (editingAppointment.status === 'COMPLETED' || editingAppointment.status === 'CANCELLED') ? (
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AppointmentStatus)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold text-slate-700"
                  >
                    <option value="COMPLETED">COMPLETED (Forwarded to Registration)</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                ) : (
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AppointmentStatus)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold"
                  >
                    <option value="BOOKED">BOOKED</option>
                    <option value="WALK_IN">WALK_IN</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="RESCHEDULED">RESCHEDULED</option>
                  </select>
                )}
              </div>

              {editIsHomeCollection && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phlebotomy Collection Address *</label>
                  <textarea
                    rows={2}
                    required={editIsHomeCollection}
                    value={editCollectionAddress}
                    onChange={(e) => setEditCollectionAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-semibold text-slate-700">
                    Diagnostic Tests ({editSelectedTestIds.length} selected)
                  </label>
                  {editSelectedTestIds.length > 0 && (
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Total: ₹{editSelectedTestIds.reduce((sum, id) => sum + (tests.find(t => t.id === id)?.price || 0), 0)}
                    </span>
                  )}
                </div>

                {/* Diagnostic Tests Search Option with cross sign */}
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={editTestSearchTerm}
                    onChange={(e) => setEditTestSearchTerm(e.target.value)}
                    placeholder="Search diagnostic tests by name, code (e.g. BIO-002), or category..."
                    className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-amber-600 outline-none"
                  />
                  {editTestSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setEditTestSearchTerm('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
                      title="Clear test search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filtered Diagnostic Tests Selection List */}
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50">
                  {filteredEditTests.length === 0 ? (
                    <div className="py-3 text-center text-slate-400 text-[11px]">
                      No diagnostic tests found matching "{editTestSearchTerm}".
                    </div>
                  ) : (
                    filteredEditTests.map(t => {
                      const isChecked = editSelectedTestIds.includes(t.id);
                      return (
                        <label 
                          key={t.id} 
                          className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition ${
                            isChecked ? 'bg-amber-50/80 border border-amber-200' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setEditSelectedTestIds(prev => [...prev, t.id]);
                              } else {
                                setEditSelectedTestIds(prev => prev.filter(id => id !== t.id));
                              }
                            }}
                            className="rounded text-amber-600 focus:ring-amber-500"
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

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Instructions</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingAppointment(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAppointment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Delete Appointment?</h4>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to permanently delete appointment <strong className="text-slate-800 font-mono">{deletingAppointment.id}</strong> for <strong>{deletingAppointment.patientName}</strong>?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingAppointment(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAppointment}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Appointment Slip Modal */}
      {printModalAppointment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Print Appointment Slip ({printModalAppointment.id})
                </h3>
              </div>
              <button
                onClick={() => setPrintModalAppointment(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <strong className="text-slate-800">{printModalAppointment.patientName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Slot:</span>
                <span className="text-slate-800">{printModalAppointment.date} at {printModalAppointment.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Type:</span>
                <span className="font-semibold text-blue-700">{printModalAppointment.isHomeCollection ? 'Home Visit' : 'In-Lab Walk-In'}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  printIsolatedContent(
                    generateAppointmentA4Html(printModalAppointment, settings, tests, packages),
                    { title: `${printModalAppointment.id} - Appointment Slip` }
                  );
                  setPrintModalAppointment(null);
                }}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print A4 Appointment Slip (Only this area)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  printIsolatedContent(
                    generateAppointmentThermal88mmHtml(printModalAppointment, settings, tests, packages),
                    { isThermal: true, title: `${printModalAppointment.id} - Thermal Slip` }
                  );
                  setPrintModalAppointment(null);
                }}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer font-mono border border-slate-700"
              >
                <Receipt className="w-4 h-4 text-teal-400" />
                <span>88mm Thermal POS Slip</span>
              </button>

              <button
                type="button"
                onClick={() => setPrintModalAppointment(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
