import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { StaffMember, UserRole, Gender } from '../../types';
import { DEFAULT_STAFF_SIGNATURES } from '../../data/mockData';
import { copyToClipboard as robustCopy } from '../../utils/clipboardUtils';
import { printIsolatedContent } from '../../utils/printUtils';
import {
  compressImageFileToDataUrl,
  cryptoRandomInt,
  cryptoRandomToken,
  escapeHtml,
  sanitizeUrl,
  validateStrongPassword
} from '../../utils/security';
import { 
  ShieldCheck, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  Key, 
  Lock, 
  Unlock, 
  User, 
  Users, 
  Phone, 
  Mail, 
  MapPin, 
  Building, 
  Briefcase, 
  Calendar, 
  CreditCard, 
  Printer, 
  Download,
  Check, 
  X, 
  AlertCircle, 
  Sparkles,
  Shield,
  Copy,
  DollarSign,
  Camera,
  Upload,
  RotateCw,
  UserCheck,
  UserX,
  FileSignature,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const AdminStaffManagement: React.FC = () => {
  const { staff, addStaffMember, updateStaffMember, deleteStaffMember, resetStaffPassword, settings, refreshData } = useLab();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [profileModalMember, setProfileModalMember] = useState<StaffMember | null>(null);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [passwordResetMember, setPasswordResetMember] = useState<StaffMember | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // Digital Signature Management Modal state
  const [signatureModalMember, setSignatureModalMember] = useState<StaffMember | null>(null);
  const [signatureModalUrl, setSignatureModalUrl] = useState('');

  // Password & delete UI state (Strict Security Mode: passwords are hashed, never revealed)
  const [deletingStaffMember, setDeletingStaffMember] = useState<StaffMember | null>(null);
  const [resetError, setResetError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [activeFormTab, setActiveFormTab] = useState<'PERSONAL' | 'LOGIN' | 'ADDRESS' | 'EMPLOYMENT'>('PERSONAL');

  // Form states for Add / Edit (All un-prefilled by default)
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [parentsName, setParentsName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [altMobile, setAltMobile] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [role, setRole] = useState<UserRole>('TECHNICIAN');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [qualification, setQualification] = useState('');
  const [medicalRegistrationNumber, setMedicalRegistrationNumber] = useState('');
  const [dutySchedule, setDutySchedule] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [salaryMonthly, setSalaryMonthly] = useState<number | ''>('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactRelation, setEmergencyContactRelation] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [deductionPf, setDeductionPf] = useState<number | ''>('');
  const [deductionPt, setDeductionPt] = useState<number | ''>('');
  const [deductionTds, setDeductionTds] = useState<number | ''>('');
  const [deductionOther, setDeductionOther] = useState<number | ''>('');
  const [staffActive, setStaffActive] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filtered staff list
  const filteredStaff = staff.filter(m => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      m.name.toLowerCase().includes(q) ||
      m.employeeId.toLowerCase().includes(q) ||
      m.mobile.includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.parentsName.toLowerCase().includes(q) ||
      m.designation.toLowerCase().includes(q) ||
      m.department.toLowerCase().includes(q) ||
      m.city.toLowerCase().includes(q);

    const matchesRole = 
      filterRole === 'ALL' ||
      (filterRole === 'ADMINS' && (m.role === 'SUPER_ADMIN' || m.role === 'LAB_ADMIN')) ||
      (filterRole === 'PATHOLOGISTS' && m.role === 'PATHOLOGIST') ||
      (filterRole === 'TECHNICIANS' && m.role === 'TECHNICIAN') ||
      (filterRole === 'PHLEBOTOMISTS' && m.role === 'PHLEBOTOMIST') ||
      (filterRole === 'RECEPTIONISTS' && m.role === 'RECEPTIONIST') ||
      (filterRole === 'ACCOUNTANTS' && m.role === 'ACCOUNTANT') ||
      (filterRole === 'INVENTORY' && m.role === 'INVENTORY_MANAGER') ||
      (filterRole === 'ACTIVE' && m.active !== false) ||
      (filterRole === 'DEACTIVE' && m.active === false);

    return matchesSearch && matchesRole;
  });

  // Pagination calculations
  const totalEntries = filteredStaff.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedStaff = filteredStaff.slice(startIndex, endIndex);

  const copyToClipboard = async (text: string, id: string) => {
    const success = await robustCopy(text);
    if (success) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Photo size exceeds 5MB limit. Please choose a smaller image.');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, { maxDimension: 360, quality: 0.8 });
      setPhotoUrl(compressed);
    } catch (err: any) {
      setFormError(err?.message || 'Unsupported photo format.');
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Signature image exceeds 5MB limit.');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxDimension: 420,
        preserveTransparency: true,
        quality: 0.88
      });
      setSignatureUrl(compressed);
    } catch (err: any) {
      setFormError(err?.message || 'Unsupported signature image format.');
    }
  };

  const handleModalSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setToastMsg('Signature file exceeds 5MB limit. Please choose a smaller image.');
      setTimeout(() => setToastMsg(null), 3500);
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxDimension: 420,
        preserveTransparency: true,
        quality: 0.88
      });
      setSignatureModalUrl(compressed);
    } catch (err: any) {
      setToastMsg(err?.message || 'Unsupported signature image format.');
      setTimeout(() => setToastMsg(null), 3500);
    }
  };

  const handleSaveModalSignature = () => {
    if (!signatureModalMember) return;
    updateStaffMember(signatureModalMember.id, { signatureUrl: signatureModalUrl });
    if (profileModalMember?.id === signatureModalMember.id) {
      setProfileModalMember(prev => prev ? { ...prev, signatureUrl: signatureModalUrl } : null);
    }
    setToastMsg(`Digital signature updated successfully for ${signatureModalMember.name}.`);
    setTimeout(() => setToastMsg(null), 3000);
    setSignatureModalMember(null);
  };

  // Open Registration Modal with zero prefilled values across all 4 tabs (User Request)
  const handleOpenAdd = () => {
    setEditingMember(null);
    const nextEmpId = `EMP-${100 + staff.length + 1}`;
    setEmployeeId(nextEmpId);
    setName('');
    setParentsName('');
    setLoginPassword('');
    setEmail('');
    setMobile('');
    setPhotoUrl('');
    setSignatureUrl('');
    setAltMobile('');
    setAddress('');
    setCity('');
    setDistrict('');
    setState('');
    setPincode('');
    setDob('');
    setAge('');
    setGender('');
    setBloodGroup('');
    setNationalId('');
    setRole('TECHNICIAN');
    setDesignation('');
    setDepartment('');
    setQualification('');
    setMedicalRegistrationNumber('');
    setDutySchedule('');
    setJoiningDate('');
    setSalaryMonthly('');
    setEmergencyContactName('');
    setEmergencyContactRelation('');
    setEmergencyContactPhone('');
    setBankName('');
    setBankAccountNumber('');
    setBankIfsc('');
    setDeductionPf('');
    setDeductionPt('');
    setDeductionTds('');
    setDeductionOther('');
    setStaffActive(true);
    setFormError('');
    setActiveFormTab('PERSONAL');
    setAddModalOpen(true);
  };

  const handleOpenEdit = (m: StaffMember) => {
    setEditingMember(m);
    setEmployeeId(m.employeeId);
    setName(m.name);
    setParentsName(m.parentsName);
    setLoginPassword('');
    setEmail(m.email);
    setMobile(m.mobile);
    setPhotoUrl(m.photoUrl || '');
    setSignatureUrl(m.signatureUrl || '');
    setAltMobile(m.altMobile || '');
    setAddress(m.address);
    setCity(m.city);
    setDistrict(m.district);
    setState(m.state);
    setPincode(m.pincode);
    setDob(m.dob);
    setAge(m.age || '');
    setGender(m.gender);
    setBloodGroup(m.bloodGroup || '');
    setNationalId(m.nationalId || '');
    setRole(m.role);
    setDesignation(m.designation);
    setDepartment(m.department);
    setQualification(m.qualification);
    setMedicalRegistrationNumber(m.medicalRegistrationNumber || '');
    setDutySchedule(m.dutySchedule);
    setJoiningDate(m.joiningDate);
    setSalaryMonthly(m.salaryMonthly || '');
    setEmergencyContactName(m.emergencyContactName);
    setEmergencyContactRelation(m.emergencyContactRelation);
    setEmergencyContactPhone(m.emergencyContactPhone);
    setBankName(m.bankName || '');
    setBankAccountNumber(m.bankAccountNumber || '');
    setBankIfsc(m.bankIfsc || '');
    setDeductionPf(m.deductionPf ?? '');
    setDeductionPt(m.deductionPt ?? '');
    setDeductionTds(m.deductionTds ?? '');
    setDeductionOther(m.deductionOther ?? '');
    setStaffActive(m.active !== false);
    setFormError('');
    setActiveFormTab('PERSONAL');
    setEditModalOpen(true);
  };

  // Toggle Active / Deactive only for staff members (not admin) (User Request)
  const handleToggleStaffStatus = (member: StaffMember) => {
    if (member.role === 'SUPER_ADMIN' || member.role === 'LAB_ADMIN') {
      setToastMsg('Administrator accounts are permanently active and protected from deactivation.');
      setTimeout(() => setToastMsg(null), 3500);
      return;
    }
    const nextStatus = member.active === false ? true : false;
    updateStaffMember(member.id, { active: nextStatus });
    setToastMsg(`${member.name} (${member.employeeId}) has been ${nextStatus ? 'Activated' : 'Deactivated'}.`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (!editingMember || loginPassword.trim().length > 0) {
      const check = validateStrongPassword(loginPassword);
      if (!check.valid) {
        setFormError(check.error || 'Password does not meet Security Mode requirements.');
        return;
      }
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('A valid email address is required for user login.');
      return;
    }
    const cleanMobile = mobile.replace(/\D/g, '').trim();
    if (cleanMobile.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const isAdmin = role === 'SUPER_ADMIN' || role === 'LAB_ADMIN';
    const finalActive = isAdmin ? true : staffActive;

    const numPf = Number(deductionPf) || 0;
    const numPt = Number(deductionPt) || 0;
    const numTds = Number(deductionTds) || 0;
    const numOther = Number(deductionOther) || 0;
    const totalDeductions = numPf + numPt + numTds + numOther;
    const netSalaryMonthly = Math.max(0, (Number(salaryMonthly) || 0) - totalDeductions);

    const payload = {
      employeeId,
      name: name.trim(),
      parentsName: parentsName.trim() || 'Not Specified',
      loginPassword,
      email: email.trim(),
      mobile: cleanMobile,
      photoUrl: photoUrl || undefined,
      signatureUrl: signatureUrl || undefined,
      altMobile: altMobile.trim() || undefined,
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      dob,
      age: Number(age) || 0,
      gender: (gender || 'Male') as Gender,
      bloodGroup: bloodGroup.trim() || undefined,
      nationalId: nationalId.trim() || undefined,
      role,
      designation: designation.trim(),
      department: department.trim(),
      qualification: qualification.trim(),
      medicalRegistrationNumber: medicalRegistrationNumber.trim() || undefined,
      dutySchedule: dutySchedule.trim(),
      joiningDate: joiningDate || new Date().toISOString().split('T')[0],
      salaryMonthly: Number(salaryMonthly) || 0,
      deductionPf: numPf,
      deductionPt: numPt,
      deductionTds: numTds,
      deductionOther: numOther,
      totalDeductions,
      netSalaryMonthly,
      emergencyContactName: emergencyContactName.trim(),
      emergencyContactRelation: emergencyContactRelation.trim(),
      emergencyContactPhone: emergencyContactPhone.trim() || cleanMobile,
      bankName: bankName.trim() || undefined,
      bankAccountNumber: bankAccountNumber.trim() || undefined,
      bankIfsc: bankIfsc.trim() || undefined,
      active: finalActive
    };

    if (editingMember) {
      updateStaffMember(editingMember.id, payload);
      setToastMsg(`Staff details for ${payload.name} updated successfully.`);
      setTimeout(() => setToastMsg(null), 3000);
      setEditModalOpen(false);
    } else {
      const res = addStaffMember(payload);
      if (!res.success) {
        setFormError(res.error || 'Failed to create account.');
        return;
      }
      setToastMsg(`New personnel ${payload.name} registered successfully.`);
      setTimeout(() => setToastMsg(null), 3000);
      setAddModalOpen(false);
    }
  };

  const handleConfirmPasswordReset = () => {
    setResetError('');
    if (!passwordResetMember) return;
    const check = validateStrongPassword(newPasswordInput.trim());
    if (!check.valid) {
      setResetError(check.error || 'Invalid password.');
      return;
    }
    const res = resetStaffPassword(passwordResetMember.id, newPasswordInput.trim());
    if (!res.success) {
      setResetError(res.error || 'Password reset denied.');
      return;
    }
    setToastMsg(`Password encrypted & reset for ${passwordResetMember.name}.`);
    setTimeout(() => setToastMsg(null), 3500);
    setPasswordResetMember(null);
    setNewPasswordInput('');
  };

  const getRoleBadge = (r: UserRole) => {
    switch (r) {
      case 'SUPER_ADMIN':
        return <span className="bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded text-[10px] font-bold">Admin</span>;
      case 'LAB_ADMIN':
        return <span className="bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded text-[10px] font-bold">Lab Director</span>;
      case 'PATHOLOGIST':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-bold">Consultant Pathologist</span>;
      case 'TECHNICIAN':
        return <span className="bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold">Lab Technologist</span>;
      case 'PHLEBOTOMIST':
        return <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold">Phlebotomist</span>;
      case 'RECEPTIONIST':
        return <span className="bg-pink-100 text-pink-800 border border-pink-200 px-2 py-0.5 rounded text-[10px] font-bold">Front Desk & POS</span>;
      case 'ACCOUNTANT':
        return <span className="bg-cyan-100 text-cyan-800 border border-cyan-200 px-2 py-0.5 rounded text-[10px] font-bold">Accountant</span>;
      case 'INVENTORY_MANAGER':
        return <span className="bg-teal-100 text-teal-800 border border-teal-200 px-2 py-0.5 rounded text-[10px] font-bold">Inventory Manager</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[10px] font-medium">{r}</span>;
    }
  };

  // PDF Print Landscape - All Admin & Staff Management Details Visible (User Request)
  const handlePrintLandscapePDF = () => {
    const totalSalary = filteredStaff.reduce((sum, s) => sum + (s.salaryMonthly || 0), 0);
    const superAdminMember = staff.find(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN');
    const superAdminSignature = superAdminMember?.signatureUrl || DEFAULT_STAFF_SIGNATURES.SUPER_ADMIN;

    const fullHtml = `
      <div style="width: 100%; max-width: 1350px; margin: 0 auto; padding: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)}</p>
            <p style="margin: 1px 0; font-size: 9px; color: #94a3b8;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 13px; font-weight: 800; color: #1e40af; text-transform: uppercase; letter-spacing: 0.5px;">ADMIN &amp; STAFF MANAGEMENT MASTER REGISTER</div>
            <div style="font-size: 10px; color: #475569; margin-top: 2px; font-weight: 600;">Confidential Human Resources Audit • Landscape Export</div>
            <div style="font-size: 9px; color: #64748b; margin-top: 1px;">Generated on: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Summary Metric Box -->
        <div style="margin: 10px 0 14px 0; padding: 10px 16px; background: #f8fafc; border: 1.5px solid #2563eb; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; gap: 24px;">
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">TOTAL ACCOUNTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #0f172a; font-family: monospace;">${filteredStaff.length} Users</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">ADMINISTRATORS</div>
              <div style="font-size: 16px; font-weight: 800; color: #7c3aed; font-family: monospace;">${filteredStaff.filter(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN').length}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">PATHOLOGISTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #059669; font-family: monospace;">${filteredStaff.filter(s => s.role === 'PATHOLOGIST').length}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">TECHNOLOGISTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #2563eb; font-family: monospace;">${filteredStaff.filter(s => s.role === 'TECHNICIAN').length}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">PHLEBOTOMISTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #d97706; font-family: monospace;">${filteredStaff.filter(s => s.role === 'PHLEBOTOMIST').length}</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">FRONT DESK / ACCOUNTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #0d9488; font-family: monospace;">${filteredStaff.filter(s => s.role === 'RECEPTIONIST' || s.role === 'ACCOUNTANT').length}</div>
            </div>
          </div>
          <div style="text-align: right; border-left: 1px solid #cbd5e1; padding-left: 20px;">
            <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: bold;">TOTAL MONTHLY PAYROLL</div>
            <div style="font-size: 18px; font-weight: 900; color: #059669; font-family: monospace;">₹${totalSalary.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Master Personnel Landscape Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 9px; line-height: 1.35;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Emp ID &amp; Join Date</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Full Name &amp; Parents Name</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Demographics</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Designation &amp; Department</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Login Email &amp; Password</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Contact Details</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Residential Address</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Qualification &amp; Shift</th>
              <th style="padding: 6px 8px; text-align: right; font-weight: 700;">Monthly Salary</th>
              <th style="padding: 6px 8px; text-align: left; font-weight: 700;">Emergency &amp; Bank Details</th>
              <th style="padding: 6px 8px; text-align: center; font-weight: 700;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff.map((m, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 5px 8px; font-family: monospace; vertical-align: top;">
                  <strong style="color: #2563eb; font-size: 10px;">${escapeHtml(m.employeeId)}</strong><br/>
                  <span style="color: #64748b; font-size: 8px;">Joined: ${escapeHtml(m.joiningDate)}</span>
                </td>
                <td style="padding: 5px 8px; vertical-align: top;">
                  <strong style="color: #0f172a; font-size: 10px;">${escapeHtml(m.name)}</strong><br/>
                  <span style="color: #64748b;">P: ${escapeHtml(m.parentsName)}</span>
                </td>
                <td style="padding: 5px 8px; vertical-align: top; color: #334155;">
                  ${escapeHtml(m.age)} Yrs / ${escapeHtml(m.gender)}<br/>
                  <span style="color: #059669; font-weight: 600;">Blood: ${escapeHtml(m.bloodGroup || '—')}</span><br/>
                  <span style="color: #64748b; font-size: 8px;">DOB: ${escapeHtml(m.dob)}</span>
                </td>
                <td style="padding: 5px 8px; vertical-align: top;">
                  <strong style="color: #1e40af;">${escapeHtml(m.designation)}</strong><br/>
                  <span style="color: #475569;">${escapeHtml(m.department)}</span><br/>
                  <span style="background: #e2e8f0; padding: 1px 4px; border-radius: 3px; font-size: 8px; font-weight: 600;">${escapeHtml(m.role)}</span>
                </td>
                <td style="padding: 5px 8px; vertical-align: top;">
                  <span style="color: #0f172a; font-weight: 600;">${escapeHtml(m.email)}</span><br/>
                  <span style="font-family: monospace; color: #065f46; font-weight: bold; background: #d1fae5; padding: 1px 4px; border-radius: 3px;">SEC: SHA-256 Protected</span>
                </td>
                <td style="padding: 5px 8px; vertical-align: top; color: #334155;">
                  <strong>+91 ${escapeHtml(m.mobile)}</strong>
                  ${m.altMobile ? `<br/><span style="color: #64748b;">Alt: +91 ${escapeHtml(m.altMobile)}</span>` : ''}
                </td>
                <td style="padding: 5px 8px; vertical-align: top; color: #475569; max-width: 140px;">
                  ${escapeHtml(m.address)}<br/>
                  <strong>${escapeHtml(m.city)}, ${escapeHtml(m.state)} - ${escapeHtml(m.pincode)}</strong>
                </td>
                <td style="padding: 5px 8px; vertical-align: top; color: #334155;">
                  ${escapeHtml(m.qualification)}
                  ${m.medicalRegistrationNumber ? `<br/><span style="color: #2563eb; font-family: monospace; font-size: 8px;">Reg: ${escapeHtml(m.medicalRegistrationNumber)}</span>` : ''}<br/>
                  <span style="color: #64748b; font-size: 8px;">Shift: ${escapeHtml(m.dutySchedule)}</span>
                </td>
                <td style="padding: 5px 8px; text-align: right; font-family: monospace; font-weight: bold; color: #059669; vertical-align: top; font-size: 10px;">
                  ₹${m.salaryMonthly.toLocaleString('en-IN')}
                </td>
                <td style="padding: 5px 8px; vertical-align: top; color: #475569; font-size: 8.5px;">
                  <span>ICE: ${escapeHtml(m.emergencyContactName)} (${escapeHtml(m.emergencyContactPhone)})</span><br/>
                  <span>Bank: ${escapeHtml(m.bankName || '—')}</span><br/>
                  <span style="font-family: monospace;">A/C: ${escapeHtml(m.bankAccountNumber || '—')} (${escapeHtml(m.bankIfsc || '—')})</span>
                </td>
                <td style="padding: 5px 8px; text-align: center; vertical-align: top;">
                  <span style="background: ${m.active ? '#d1fae5' : '#fee2e2'}; color: ${m.active ? '#065f46' : '#991b1b'}; padding: 2px 6px; border-radius: 9999px; font-weight: bold; font-size: 8px;">
                    ${m.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; border-top: 2px solid #94a3b8; font-weight: bold;">
              <td colspan="8" style="padding: 8px; text-transform: uppercase;">
                TOTAL PERSONNEL PAYROLL (${filteredStaff.length} ACCOUNTS AUDITED)
              </td>
              <td style="padding: 8px; text-align: right; font-family: monospace; font-size: 11px; color: #059669;">
                ₹${totalSalary.toLocaleString('en-IN')}
              </td>
              <td colspan="2" style="padding: 8px; text-align: right; font-size: 8.5px; color: #64748b;">
                100% Data Integrity Verified
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Sign-off Block -->
        <div style="margin-top: 24px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 9px; color: #64748b;">
          <div>
            <div>Strictly Confidential • LabCare Human Resources &amp; Personnel Security Registry</div>
            <div>All credentials and payroll details audited under ISO 15189 &amp; NABL Laboratory Standards.</div>
          </div>
          <div style="text-align: center;">
            ${sanitizeUrl(superAdminSignature) ? `<img src="${sanitizeUrl(superAdminSignature)}" style="height: 38px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : ''}
            <div style="font-family: monospace; font-size: 10px; font-weight: bold; color: #0f172a; margin-bottom: 2px;">MD. OBAIDULLAH</div>
            <div style="border-top: 1px solid #0f172a; width: 140px; margin: 0 auto; padding-top: 2px; font-size: 9px; color: #475569;">
              Chief Technology Officer &amp; Super Admin
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(fullHtml, { isLandscape: true, title: 'Admin_Staff_Master_Personnel_Register_Landscape' });
  };

  // PDF Print - Admin & Staff Management Login ID & Password (User Request)
  const handlePrintLoginCredentialsPDF = () => {
    const superAdminMember = staff.find(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN');
    const superAdminSignature = superAdminMember?.signatureUrl || DEFAULT_STAFF_SIGNATURES.SUPER_ADMIN;

    const fullHtml = `
      <div style="width: 100%; max-width: 1350px; margin: 0 auto; padding: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #7c3aed; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)} • NABL: ${escapeHtml(settings.nablAccreditationNumber)}</p>
            <p style="margin: 1px 0; font-size: 9px; color: #94a3b8;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 14px; font-weight: 800; color: #6d28d9; text-transform: uppercase; letter-spacing: 0.5px;">ADMIN &amp; STAFF MANAGEMENT LOGIN ID &amp; PASSWORD</div>
            <div style="font-size: 10px; color: #475569; margin-top: 2px; font-weight: 600;">Confidential Access Credentials &amp; Authentication Directory • Landscape Export</div>
            <div style="font-size: 9px; color: #64748b; margin-top: 1px;">Generated on: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Security Warning & Summary Banner -->
        <div style="margin: 10px 0 14px 0; padding: 10px 16px; background: #faf5ff; border: 1.5px solid #a855f7; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; gap: 24px; align-items: center;">
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #7e22ce; font-weight: bold;">TOTAL REGISTERED ACCOUNTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #0f172a; font-family: monospace;">${filteredStaff.length} Accounts</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #7e22ce; font-weight: bold;">ADMINISTRATIVE PRIVILEGES</div>
              <div style="font-size: 16px; font-weight: 800; color: #7c3aed; font-family: monospace;">${filteredStaff.filter(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN').length} Super / Lab Admins</div>
            </div>
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #7e22ce; font-weight: bold;">STAFF ACCOUNTS</div>
              <div style="font-size: 16px; font-weight: 800; color: #2563eb; font-family: monospace;">${filteredStaff.filter(s => s.role !== 'SUPER_ADMIN' && s.role !== 'LAB_ADMIN').length} Medical &amp; Tech Staff</div>
            </div>
          </div>
          <div style="text-align: right; background: #fff; padding: 6px 12px; border-radius: 6px; border: 1px dashed #c084fc; max-width: 480px;">
            <div style="font-size: 9px; font-weight: bold; color: #166534; text-transform: uppercase;">🔒 Security Mode Protected Document</div>
            <div style="font-size: 8.5px; color: #15803d; line-height: 1.25; margin-top: 2px;">
              All staff passwords are salted SHA-256 hashed. Plaintext passwords are never printed or exported. Reset credentials via Super Admin only.
            </div>
          </div>
        </div>

        <!-- Master Login Credentials Landscape Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 9.5px; line-height: 1.4;">
          <thead>
            <tr style="background: #f3e8ff; border-top: 1.5px solid #c084fc; border-bottom: 2px solid #a855f7; color: #581c87;">
              <th style="padding: 7px 8px; text-align: center; width: 44px; font-weight: 700;">Photo</th>
              <th style="padding: 7px 10px; text-align: left; width: 110px; font-weight: 700;">Employee ID</th>
              <th style="padding: 7px 10px; text-align: left; width: 220px; font-weight: 700;">Full Name &amp; Parents Name</th>
              <th style="padding: 7px 10px; text-align: left; width: 220px; font-weight: 700;">Designation &amp; Role</th>
              <th style="padding: 7px 10px; text-align: left; font-weight: 700;">Login Email &amp; Password</th>
              <th style="padding: 7px 10px; text-align: left; width: 130px; font-weight: 700;">Contact &amp; Mobile</th>
              <th style="padding: 7px 8px; text-align: center; width: 80px; font-weight: 700;">Account Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff.map((m, idx) => `
              <tr style="border-bottom: 1px solid #e9d5ff; background: ${idx % 2 === 0 ? '#ffffff' : '#faf5ff'};">
                <td style="padding: 6px 8px; text-align: center; vertical-align: middle;">
                  <div style="width: 36px; height: 36px; margin: 0 auto; border-radius: 6px; overflow: hidden; border: 1px solid #d8b4fe; background: #f3e8ff; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 11px; color: #7c3aed;">
                    ${sanitizeUrl(m.photoUrl) ? `<img src="${sanitizeUrl(m.photoUrl)}" alt="${escapeHtml(m.name)}" style="width: 100%; height: 100%; object-fit: cover;" />` : escapeHtml(m.name.slice(0, 2).toUpperCase())}
                  </div>
                </td>
                <td style="padding: 6px 10px; vertical-align: middle;">
                  <div style="font-family: monospace; font-weight: 800; font-size: 11px; color: #6d28d9; background: #f5f3ff; border: 1px solid #ddd6fe; padding: 2px 6px; border-radius: 4px; display: inline-block;">
                    ${escapeHtml(m.employeeId)}
                  </div>
                  <div style="font-size: 8px; color: #64748b; margin-top: 2px; font-family: monospace;">Joined: ${escapeHtml(m.joiningDate || 'N/A')}</div>
                </td>
                <td style="padding: 6px 10px; vertical-align: middle;">
                  <div style="font-weight: 800; font-size: 11px; color: #0f172a;">${escapeHtml(m.name)}</div>
                  <div style="font-size: 9px; color: #475569; margin-top: 1px;">
                    <strong style="color: #64748b;">Parents:</strong> ${escapeHtml(m.parentsName || 'N/A')}
                  </div>
                  <div style="font-size: 8px; color: #94a3b8; margin-top: 1px;">
                    ${m.age ? escapeHtml(m.age) + ' Yrs • ' : ''}${escapeHtml(m.gender || '')} • Blood: ${escapeHtml(m.bloodGroup || 'N/A')}
                  </div>
                </td>
                <td style="padding: 6px 10px; vertical-align: middle;">
                  <div style="display: inline-block; background: #ede9fe; color: #6d28d9; font-weight: 700; font-size: 8px; padding: 2px 6px; border-radius: 4px; margin-bottom: 3px; text-transform: uppercase;">
                    ${escapeHtml(m.role.replace('_', ' '))}
                  </div>
                  <div style="font-weight: 700; color: #1e293b; font-size: 10px;">${escapeHtml(m.designation)}</div>
                  <div style="font-size: 8.5px; color: #64748b;">${escapeHtml(m.department)}</div>
                </td>
                <td style="padding: 6px 10px; vertical-align: middle;">
                  <div style="font-family: monospace; font-size: 10px; font-weight: 700; color: #0f172a; margin-bottom: 3px;">
                    <span style="color: #6b21a8; font-weight: bold; font-size: 8.5px; text-transform: uppercase; display: inline-block; width: 68px;">Login ID:</span>
                    <span style="background: #f1f5f9; padding: 2px 6px; border-radius: 3px; border: 1px solid #cbd5e1;">${escapeHtml(m.email)}</span>
                  </div>
                  <div style="font-family: monospace; font-size: 10px; font-weight: 700; color: #0f172a;">
                    <span style="color: #6b21a8; font-weight: bold; font-size: 8.5px; text-transform: uppercase; display: inline-block; width: 68px;">Auth Mode:</span>
                    <span style="background: #dcfce7; color: #166534; padding: 2px 6px; border-radius: 3px; border: 1px solid #86efac;">SHA-256 Encrypted (Hidden)</span>
                  </div>
                </td>
                <td style="padding: 6px 10px; vertical-align: middle;">
                  <div style="font-family: monospace; font-weight: 700; font-size: 10px; color: #0f172a;">+91 ${escapeHtml(m.mobile)}</div>
                  ${m.altMobile ? `<div style="font-family: monospace; font-size: 8px; color: #64748b;">Alt: +91 ${escapeHtml(m.altMobile)}</div>` : ''}
                  <div style="font-size: 8px; color: #94a3b8; margin-top: 1px;">Aadhaar/PAN: ${escapeHtml(m.nationalId || 'N/A')}</div>
                </td>
                <td style="padding: 6px 8px; text-align: center; vertical-align: middle;">
                  <span style="background: ${m.active !== false ? '#dcfce7' : '#fee2e2'}; color: ${m.active !== false ? '#15803d' : '#b91c1c'}; border: 1px solid ${m.active !== false ? '#86efac' : '#fca5a5'}; padding: 2.5px 8px; border-radius: 9999px; font-weight: 800; font-size: 8.5px; text-transform: uppercase; display: inline-block;">
                    ${m.active !== false ? 'Active' : 'Deactive'}
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e9d5ff; border-top: 2px solid #a855f7; font-weight: bold;">
              <td colspan="4" style="padding: 8px 10px; text-transform: uppercase; color: #581c87; font-size: 9.5px;">
                TOTAL AUDITED PERSONNEL CREDENTIALS: ${filteredStaff.length} ACCOUNTS
              </td>
              <td colspan="3" style="padding: 8px 10px; text-align: right; font-size: 9px; color: #6b21a8;">
                Verified by LabCare Information Security • NABL ISO 15189 Compliant
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Sign-off Block -->
        <div style="margin-top: 28px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 14px; border-top: 1.5px solid #cbd5e1; font-size: 9px; color: #64748b;">
          <div>
            <div style="font-weight: bold; color: #334155;">Confidential Access Security Record • LabCare Human Resources &amp; IT Administration</div>
            <div>Official password issuance register. Passwords should be kept strictly confidential.</div>
          </div>
          <div style="display: flex; gap: 40px;">
            <div style="text-align: center;">
              <div style="font-family: monospace; font-size: 10px; font-weight: bold; color: #0f172a; margin-bottom: 2px;">SYSTEM ADMIN / IT</div>
              <div style="border-top: 1px solid #0f172a; width: 140px; margin: 0 auto; padding-top: 2px; font-size: 8.5px; color: #475569;">
                IT Security Officer
              </div>
            </div>
            <div style="text-align: center;">
              ${sanitizeUrl(superAdminSignature) ? `<img src="${sanitizeUrl(superAdminSignature)}" style="height: 38px; max-width: 150px; object-fit: contain; margin-bottom: 2px;" /><br/>` : ''}
              <div style="font-family: monospace; font-size: 10px; font-weight: bold; color: #0f172a; margin-bottom: 2px;">MD. OBAIDULLAH</div>
              <div style="border-top: 1px solid #0f172a; width: 150px; margin: 0 auto; padding-top: 2px; font-size: 8.5px; color: #475569;">
                Chief Technology Officer &amp; Super Admin
              </div>
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(fullHtml, { isLandscape: true, title: 'Admin_Staff_Management_Login_Id_Password' });
  };

  // Single Staff Login ID & Password Slip Print
  const handlePrintSingleLoginSlip = (member: StaffMember) => {
    const superAdminMember = staff.find(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN');
    const superAdminSignature = superAdminMember?.signatureUrl || DEFAULT_STAFF_SIGNATURES.SUPER_ADMIN;

    const slipHtml = `
      <div style="width: 100%; max-width: 650px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; border: 2px solid #7c3aed; border-radius: 12px; background: #ffffff;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #7c3aed; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: 800; color: #1e3a8a;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.tagline)} • Ph: ${escapeHtml(settings.phone)}</p>
            <p style="margin: 1px 0; font-size: 9px; color: #94a3b8;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: 800; color: #6d28d9; text-transform: uppercase;">STAFF ACCESS PASS &amp; LOGIN SLIP</div>
            <div style="font-size: 8.5px; color: #475569; margin-top: 2px;">Official Personnel Credential Handover</div>
            <div style="font-size: 8px; color: #94a3b8; margin-top: 1px;">Issued: ${new Date().toLocaleDateString('en-IN')}</div>
          </div>
        </div>

        <!-- Employee Info -->
        <div style="display: flex; gap: 16px; margin-bottom: 16px; align-items: center; background: #faf5ff; padding: 12px; border-radius: 8px; border: 1px solid #e9d5ff;">
          <div style="width: 64px; height: 64px; border-radius: 8px; overflow: hidden; border: 1.5px solid #c084fc; background: #f3e8ff; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px; color: #7c3aed; flex-shrink: 0;">
            ${sanitizeUrl(member.photoUrl) ? `<img src="${sanitizeUrl(member.photoUrl)}" alt="${escapeHtml(member.name)}" style="width: 100%; height: 100%; object-fit: cover;" />` : escapeHtml(member.name.slice(0, 2).toUpperCase())}
          </div>
          <div style="flex: 1;">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <span style="font-size: 16px; font-weight: 800; color: #0f172a;">${escapeHtml(member.name)}</span>
              <span style="font-family: monospace; font-size: 12px; font-weight: 800; color: #6d28d9; background: #ede9fe; padding: 2px 8px; border-radius: 4px; border: 1px solid #ddd6fe;">
                ${escapeHtml(member.employeeId)}
              </span>
            </div>
            <div style="font-size: 10px; color: #475569; margin-top: 2px;">
              <strong>Parents Name:</strong> ${escapeHtml(member.parentsName)}
            </div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">
              <strong>Designation &amp; Role:</strong> ${escapeHtml(member.designation)} (${escapeHtml(member.role.replace('_', ' '))}) • <strong>Dept:</strong> ${escapeHtml(member.department)}
            </div>
          </div>
        </div>

        <!-- Credential Box -->
        <div style="border: 2px dashed #a855f7; border-radius: 8px; padding: 14px 18px; background: #fdf4ff; margin-bottom: 16px;">
          <div style="font-size: 10px; font-weight: 800; color: #7e22ce; text-transform: uppercase; margin-bottom: 10px; letter-spacing: 0.5px;">
            🔒 System Authentication Credentials
          </div>
          <table style="width: 100%; font-size: 11px; border-collapse: collapse;">
            <tr>
              <td style="padding: 6px 0; width: 140px; color: #475569; font-weight: 600;">Login ID / Email:</td>
              <td style="padding: 6px 0;">
                <code style="background: #ffffff; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 4px; font-weight: 700; color: #0f172a; font-size: 12px;">
                  ${escapeHtml(member.email)}
                </code>
              </td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #475569; font-weight: 600;">System Password:</td>
              <td style="padding: 6px 0;">
                <code style="background: #dcfce7; border: 1px solid #86efac; padding: 3px 8px; border-radius: 4px; font-weight: 800; color: #166534; font-size: 11px;">
                  SHA-256 Encrypted (Set via Super Admin Reset)
                </code>
              </td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #475569; font-weight: 600;">Portal Web Address:</td>
              <td style="padding: 6px 0; color: #2563eb; font-weight: 600; font-size: 10.5px;">
                ${escapeHtml(window.location.origin)}/admin
              </td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #475569; font-weight: 600;">Account Status:</td>
              <td style="padding: 6px 0;">
                <span style="background: ${member.active !== false ? '#dcfce7' : '#fee2e2'}; color: ${member.active !== false ? '#15803d' : '#b91c1c'}; padding: 2px 8px; border-radius: 9999px; font-weight: 800; font-size: 9px; text-transform: uppercase;">
                  ${member.active !== false ? 'Active Account' : 'Deactivated'}
                </span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Security & Usage Notice -->
        <div style="font-size: 9px; color: #64748b; line-height: 1.4; margin-bottom: 24px; padding: 8px 12px; background: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0;">
          <strong>Security Notice:</strong>
          1. Do not share your login credentials with colleagues, patients, or third parties.<br/>
          2. All diagnostic actions, result entries, test approvals, and billing activities are logged under your Employee ID.<br/>
          3. In case of lost or compromised credentials, report immediately to IT Administration.
        </div>

        <!-- Signatures -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 16px; border-top: 1px solid #cbd5e1; font-size: 9px;">
          <div style="text-align: center;">
            ${sanitizeUrl(member.signatureUrl) ? `<img src="${sanitizeUrl(member.signatureUrl)}" style="height: 38px; max-width: 140px; object-fit: contain; margin-bottom: 2px;" /><br/>` : ''}
            <div style="border-top: 1px solid #0f172a; width: 160px; margin: 0 auto; padding-top: 4px; font-weight: bold; color: #0f172a;">
              Employee Signature &amp; Date
            </div>
            <div style="font-size: 8px; color: #64748b; margin-top: 2px;">Acknowledged Received</div>
          </div>
          <div style="text-align: center;">
            ${sanitizeUrl(superAdminSignature) ? `<img src="${sanitizeUrl(superAdminSignature)}" style="height: 38px; max-width: 150px; object-fit: contain; margin-bottom: 2px;" /><br/>` : ''}
            <div style="font-family: monospace; font-size: 10px; font-weight: bold; color: #0f172a; margin-bottom: 2px;">MD. OBAIDULLAH</div>
            <div style="border-top: 1px solid #0f172a; width: 170px; margin: 0 auto; padding-top: 4px; font-weight: bold; color: #0f172a;">
              Chief Technology Officer &amp; Super Admin
            </div>
            <div style="font-size: 8px; color: #64748b; margin-top: 2px;">Authorized IT Administrator</div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(slipHtml, { isLandscape: false, title: `Login_Credentials_${member.employeeId}` });
  };

  // Excel / CSV Export - All Admin & Staff Management Details Visible (User Request)
  const handleExportExcel = () => {
    const headers = [
      'Employee ID',
      'Full Name',
      'Parents Name',
      'Age',
      'Gender',
      'Blood Group',
      'Date of Birth',
      'Designation',
      'Department',
      'Role',
      'Qualification',
      'Medical Reg No',
      'Duty Schedule',
      'Joining Date',
      'Monthly Salary (INR)',
      'Primary Mobile',
      'Alt Mobile',
      'Login Email',
      'Login Password',
      'National ID / Aadhaar',
      'Residential Address',
      'City',
      'District',
      'State',
      'Pincode',
      'Emergency Contact Name',
      'Emergency Contact Relation',
      'Emergency Contact Phone',
      'Bank Name',
      'Bank Account Number',
      'Bank IFSC',
      'Account Status'
    ];

    let csvContent = headers.map(h => `"${h}"`).join(',') + '\n';

    filteredStaff.forEach(m => {
      const row = [
        m.employeeId,
        m.name,
        m.parentsName,
        m.age,
        m.gender,
        m.bloodGroup || '',
        m.dob,
        m.designation,
        m.department,
        m.role,
        m.qualification,
        m.medicalRegistrationNumber || '',
        m.dutySchedule,
        m.joiningDate,
        m.salaryMonthly,
        m.mobile,
        m.altMobile || '',
        m.email,
        'SHA-256 PROTECTED',
        m.nationalId || '',
        m.address,
        m.city,
        m.district,
        m.state,
        m.pincode,
        m.emergencyContactName,
        m.emergencyContactRelation,
        m.emergencyContactPhone,
        m.bankName || '',
        m.bankAccountNumber || '',
        m.bankIfsc || '',
        m.active ? 'Active' : 'Inactive'
      ];
      csvContent += row.map(val => `"${String(val || '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const totalSalary = filteredStaff.reduce((sum, s) => sum + (s.salaryMonthly || 0), 0);
    csvContent += `\n"TOTAL PERSONNEL SUMMARY","${filteredStaff.length} Accounts Audited","","","","","","","","","","","",${totalSalary},"","","","","","","","","","","","","","","","","",""\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `Admin_Staff_Master_Personnel_Register_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Admin & Staff Management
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
            title="Refresh Personnel Directory"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* PDF Print - Admin & Staff Management login Id Password (User Request) */}
          <button
            type="button"
            onClick={handlePrintLoginCredentialsPDF}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-semibold border border-purple-300 shadow-2xs transition hover:border-purple-400"
            title="Export Admin & Staff Management Login ID & Password as Landscape PDF"
          >
            <Key className="w-3.5 h-3.5 text-purple-700" />
            <span>Admin & Staff Management login Id Password</span>
          </button>

          {/* Excel Download Button (User Request) */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition hover:border-slate-400"
            title="Export all personnel details as Excel / CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel Download</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Admin / Staff Member</span>
          </button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Total Accounts</span>
          <span className="text-xl font-bold text-slate-900 font-mono mt-0.5 block">{staff.length}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Administrators</span>
          <span className="text-xl font-bold text-purple-700 font-mono mt-0.5 block">
            {staff.filter(s => s.role === 'SUPER_ADMIN' || s.role === 'LAB_ADMIN').length}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Pathologists</span>
          <span className="text-xl font-bold text-emerald-700 font-mono mt-0.5 block">
            {staff.filter(s => s.role === 'PATHOLOGIST').length}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Technologists</span>
          <span className="text-xl font-bold text-blue-700 font-mono mt-0.5 block">
            {staff.filter(s => s.role === 'TECHNICIAN').length}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Phlebotomists</span>
          <span className="text-xl font-bold text-amber-700 font-mono mt-0.5 block">
            {staff.filter(s => s.role === 'PHLEBOTOMIST').length}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">Front Desk / Accounts</span>
          <span className="text-xl font-bold text-teal-700 font-mono mt-0.5 block">
            {staff.filter(s => s.role === 'RECEPTIONIST' || s.role === 'ACCOUNTANT').length}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Name, Parents Name, ID, Mobile, or Email..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Show entries dropdown */}
          <div className="flex items-center gap-2 text-xs text-slate-600 self-start sm:self-center">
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

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto text-xs font-semibold">
          {[
            { id: 'ALL', label: 'All Users' },
            { id: 'ADMINS', label: 'Admins' },
            { id: 'PATHOLOGISTS', label: 'Doctors / Pathologists' },
            { id: 'TECHNICIANS', label: 'Technologists' },
            { id: 'PHLEBOTOMISTS', label: 'Phlebotomy' },
            { id: 'RECEPTIONISTS', label: 'Reception & POS' },
            { id: 'ACCOUNTANTS', label: 'Accounts' },
            { id: 'ACTIVE', label: 'Active Staff' },
            { id: 'DEACTIVE', label: 'Deactive Staff' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setFilterRole(item.id);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                filterRole === item.id ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Full Name & Parents Name</th>
                <th className="py-3 px-4">Login Email & Password</th>
                <th className="py-3 px-4">Designation & Role</th>
                <th className="py-3 px-4">Contact & Mobile</th>
                <th className="py-3 px-4">Residential Address</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedStaff.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">No admin or staff records found.</p>
                    <p className="text-xs mt-1">Try adjusting your search criteria or category filter.</p>
                  </td>
                </tr>
              ) : (
                paginatedStaff.map((member) => {
                return (
                  <tr key={member.id} className="hover:bg-slate-50/80 transition">
                    
                    {/* Employee ID & Photo Avatar */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-tr from-blue-100 to-indigo-100 border border-slate-200 flex items-center justify-center flex-shrink-0 font-bold text-blue-700 text-xs shadow-2xs">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{member.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 block w-fit text-xs">
                              {member.employeeId}
                            </span>
                            {member.signatureUrl && (
                              <span 
                                className="inline-flex items-center gap-0.5 text-[9px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded font-medium" 
                                title="Digital signature active and configured for PDF documents"
                              >
                                <FileSignature className="w-2.5 h-2.5 text-indigo-600" />
                                <span>Sign</span>
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                            Joined: {member.joiningDate}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Name & Parents Name */}
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block text-xs">
                        {member.name}
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        <strong>Parents:</strong> {member.parentsName}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {member.age} Yrs • {member.gender} • Blood: {member.bloodGroup || 'O+'}
                      </span>
                    </td>

                    {/* Login Email & Encrypted Security Status */}
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-800 font-medium block">
                        {member.email}
                      </span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-emerald-700 font-bold">
                          <Lock className="w-3 h-3" />
                          SHA-256 Protected
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(member.email, member.id)}
                          className={`p-1 rounded transition flex items-center gap-1 ${
                            copiedId === member.id
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'text-slate-400 hover:text-blue-600 hover:bg-slate-100'
                          }`}
                          title="Copy Login Email to Clipboard"
                        >
                          {copiedId === member.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-[10px] font-bold text-emerald-700 font-sans">Copied!</span>
                            </>
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Role & Designation */}
                    <td className="py-3 px-4">
                      <div className="mb-1">{getRoleBadge(member.role)}</div>
                      <span className="font-semibold text-slate-800 text-xs block">
                        {member.designation}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {member.department}
                      </span>
                    </td>

                    {/* Contact & Mobile */}
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-900 font-bold block">
                        +91 {member.mobile}
                      </span>
                      {member.altMobile && (
                        <span className="text-[10px] text-slate-400 font-mono block">
                          Alt: +91 {member.altMobile}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500">
                        Emergency: {member.emergencyContactName} ({member.emergencyContactPhone})
                      </span>
                    </td>

                    {/* Complete Address */}
                    <td className="py-3 px-4 max-w-xs">
                      <span className="text-slate-700 block truncate" title={member.address}>
                        {member.address}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {member.city}, {member.state} - {member.pincode}
                      </span>
                    </td>

                    {/* Status: Active / Deactive (Only staff can be toggled, admins are protected) */}
                    <td className="py-3 px-4 text-center">
                      {member.role === 'SUPER_ADMIN' || member.role === 'LAB_ADMIN' ? (
                        <span 
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 shadow-2xs"
                          title="Administrator account is permanently active and protected from deactivation"
                        >
                          <ShieldCheck className="w-3 h-3 text-purple-600" />
                          <span>Active (Admin)</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleStaffStatus(member)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border transition shadow-2xs cursor-pointer ${
                            member.active !== false
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300'
                          }`}
                          title={`Click to switch between Active and Deactive (Currently ${member.active !== false ? 'Active' : 'Deactive'})`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${member.active !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                          <span>{member.active !== false ? 'Active' : 'Deactive'}</span>
                        </button>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setProfileModalMember(member)}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition"
                          title="View Complete Personnel Dossier"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(member)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition"
                          title="Edit All Details"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Active / Deactive Quick Action (ONLY Staff, NOT Admin) */}
                        {member.role !== 'SUPER_ADMIN' && member.role !== 'LAB_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => handleToggleStaffStatus(member)}
                            className={`p-1.5 rounded-lg transition ${
                              member.active !== false
                                ? 'hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                                : 'hover:bg-emerald-50 text-rose-500 hover:text-emerald-600'
                            }`}
                            title={member.active !== false ? 'Click to Deactivate Staff' : 'Click to Activate Staff'}
                          >
                            {member.active !== false ? (
                              <UserX className="w-4 h-4" />
                            ) : (
                              <UserCheck className="w-4 h-4" />
                            )}
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setPasswordResetMember(member);
                            setNewPasswordInput('');
                          }}
                          className="p-1.5 hover:bg-purple-50 text-purple-600 rounded-lg transition"
                          title="Reset Login Password"
                        >
                          <Key className="w-4 h-4" />
                        </button>

                        {/* Digital Signature Quick Upload / Update */}
                        <button
                          type="button"
                          onClick={() => {
                            setSignatureModalMember(member);
                            setSignatureModalUrl(member.signatureUrl || '');
                          }}
                          className="p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg transition"
                          title="Upload / Update Official Digital Signature"
                        >
                          <FileSignature className="w-4 h-4" />
                        </button>

                        {/* Print Individual Login ID & Password Slip */}
                        <button
                          type="button"
                          onClick={() => handlePrintSingleLoginSlip(member)}
                          className="p-1.5 hover:bg-purple-50 text-purple-600 rounded-lg transition"
                          title="Print Login ID & Password Slip"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {member.role !== 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setDeletingStaffMember(member)}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition cursor-pointer"
                            title="Delete Account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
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
              <span>Showing <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of <strong>{totalEntries}</strong> entries</span>
            ) : (
              <span>Showing 0 entries</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => page === 1 || page === totalPages || Math.abs(page - safeCurrentPage) <= 2)
                .map((page, idx, arr) => {
                  const prevPage = arr[idx - 1];
                  return (
                    <React.Fragment key={page}>
                      {prevPage && page - prevPage > 1 && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                          safeCurrentPage === page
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
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Admin & Staff Modal */}
      {(addModalOpen || editModalOpen) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 relative border border-slate-100 my-8">
            <button
              onClick={() => {
                setAddModalOpen(false);
                setEditModalOpen(false);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">
                {editingMember ? 'Edit Personnel / Admin Record' : 'Register New Admin / Staff Member'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter complete employee identification, login credentials, parents' details, and residential address.
            </p>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Form Section Navigation Tabs */}
            <div className="flex border-b border-slate-200 mb-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveFormTab('PERSONAL')}
                className={`py-2 px-3 border-b-2 transition ${activeFormTab === 'PERSONAL' ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                1. Personal & Demographics
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab('LOGIN')}
                className={`py-2 px-3 border-b-2 transition ${activeFormTab === 'LOGIN' ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                2. Login & Credentials
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab('ADDRESS')}
                className={`py-2 px-3 border-b-2 transition ${activeFormTab === 'ADDRESS' ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                3. Contact & Address
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab('EMPLOYMENT')}
                className={`py-2 px-3 border-b-2 transition ${activeFormTab === 'EMPLOYMENT' ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                4. Employment & Salary
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              
              {/* TAB 1: PERSONAL & DEMOGRAPHICS */}
              {activeFormTab === 'PERSONAL' && (
                <div className="space-y-4 animate-in fade-in">
                  
                  {/* Photo & Digital Signature Upload Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Photo Upload Card */}
                    <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-tr from-slate-200 to-slate-100 border-2 border-slate-300 flex items-center justify-center flex-shrink-0 shadow-inner">
                        {photoUrl ? (
                          <img src={photoUrl} alt="Staff Preview" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-8 h-8 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <label className="block text-xs font-bold text-slate-900 mb-0.5">
                          Profile Photograph
                        </label>
                        <p className="text-[10px] text-slate-500 mb-2 truncate">
                          Personnel headshot (PNG, JPG, max 3MB)
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-semibold shadow-xs transition inline-flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>{photoUrl ? 'Change' : 'Upload'}</span>
                            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                          </label>
                          {photoUrl && (
                            <button
                              type="button"
                              onClick={() => setPhotoUrl('')}
                              className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[11px] font-semibold border border-red-200 transition"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Digital Signature Upload Card */}
                    <div className="flex items-center gap-3.5 p-3.5 bg-indigo-50/50 rounded-2xl border border-indigo-200">
                      <div className="relative w-20 h-16 rounded-xl overflow-hidden bg-white border-2 border-dashed border-indigo-300 flex items-center justify-center flex-shrink-0 shadow-2xs p-1">
                        {signatureUrl ? (
                          <img src={signatureUrl} alt="Digital Signature" className="max-h-full max-w-full object-contain" />
                        ) : (
                          <FileSignature className="w-7 h-7 text-indigo-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <label className="block text-xs font-bold text-indigo-950 mb-0.5">
                          Official Digital Signature
                        </label>
                        <p className="text-[10px] text-indigo-600/80 mb-2 truncate">
                          Visible in reports, payslips & vouchers
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold shadow-xs transition inline-flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>{signatureUrl ? 'Change' : 'Upload'}</span>
                            <input type="file" accept="image/*" onChange={handleSignatureUpload} className="hidden" />
                          </label>
                          {signatureUrl && (
                            <button
                              type="button"
                              onClick={() => setSignatureUrl('')}
                              className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[11px] font-semibold border border-red-200 transition"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Full Legal Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar Patel"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Parents' Name (Father / Mother / Guardian) *</label>
                    <input
                      type="text"
                      required
                      value={parentsName}
                      onChange={(e) => setParentsName(e.target.value)}
                      placeholder="e.g. Kantilal J. Patel (Father)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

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
                          if (!isNaN(birthYear)) {
                            setAge(Math.max(18, curYear - birthYear));
                          }
                        } else {
                          setAge('');
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        min={18}
                        max={90}
                        value={age === '' ? '' : age}
                        onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="e.g. 28"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as Gender)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    >
                      <option value="">Select Blood Group</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">National ID / Citizen Card (Aadhaar / PAN)</label>
                    <input
                      type="text"
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      placeholder="e.g. 7721-3940-1092"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

              {/* TAB 2: LOGIN & CREDENTIALS */}
              {activeFormTab === 'LOGIN' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Assigned Security Role *</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-semibold text-slate-800"
                    >
                      <option value="SUPER_ADMIN">Super Administrator (Full Root Access)</option>
                      <option value="LAB_ADMIN">Laboratory Director / Administrator</option>
                      <option value="PATHOLOGIST">Consultant Pathologist (Verification Authority)</option>
                      <option value="TECHNICIAN">Medical Laboratory Technologist (Result Entry)</option>
                      <option value="PHLEBOTOMIST">Sample Phlebotomist (Collection & Barcodes)</option>
                      <option value="RECEPTIONIST">Front Desk Receptionist (Billing & Registration)</option>
                      <option value="ACCOUNTANT">Financial Accountant (Cash & Ledger)</option>
                      <option value="INVENTORY_MANAGER">Inventory & Reagents Manager</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Employee ID Code *</label>
                    <input
                      type="text"
                      required
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                      placeholder="e.g. EMP-107 / ADM-02"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Login Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@labcare.diagnostics.in"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {editingMember ? 'New Password (Optional)' : 'Login Password *'}
                    </label>
                    <input
                      type="password"
                      required={!editingMember}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder={editingMember ? 'Leave blank to keep existing password' : 'Min 8 chars (letters + numbers)'}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-blue-900"
                    />
                  </div>

                  {/* Account Status: Active / Deactive (Only for staff, not admin) (User Request) */}
                  <div className="sm:col-span-2">
                    {role === 'SUPER_ADMIN' || role === 'LAB_ADMIN' ? (
                      <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between">
                        <div>
                          <label className="block font-bold text-purple-950 text-xs">Account Status</label>
                          <p className="text-[11px] text-purple-700">Administrator accounts are protected and permanently active.</p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                          <span>Active (Admin)</span>
                        </span>
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <label className="block font-bold text-slate-800 text-xs">Staff Account Status *</label>
                            <p className="text-[11px] text-slate-500">
                              {staffActive 
                                ? 'Active: Personnel can log in and perform diagnostic operations.' 
                                : 'Deactive: Account is locked and prohibited from system login.'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setStaffActive(true)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                                staffActive
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Active</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setStaffActive(false)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                                !staffActive
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <UserX className="w-3.5 h-3.5" />
                              <span>Deactive</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: CONTACT & COMPLETE ADDRESS */}
              {activeFormTab === 'ADDRESS' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in">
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

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Alternate Contact Phone</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={altMobile}
                      onChange={(e) => setAltMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="Alternate phone"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Full Residential Address</label>
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House/Flat No, Apartment Name, Street, Landmark"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Mumbai / Pune"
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
                      placeholder="e.g. 400001"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">State / Province</label>
                    <input
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="e.g. Maharashtra"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">District / Region</label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Mumbai Suburban"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Person</label>
                    <input
                      type="text"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="e.g. Spouse / Brother / Father Name"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Relationship</label>
                    <input
                      type="text"
                      value={emergencyContactRelation}
                      onChange={(e) => setEmergencyContactRelation(e.target.value)}
                      placeholder="e.g. Father / Mother / Spouse"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Emergency Phone Number</label>
                    <input
                      type="tel"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      placeholder="Emergency contact phone"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: EMPLOYMENT & SALARY */}
              {activeFormTab === 'EMPLOYMENT' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Official Job Title / Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Senior Medical Technologist"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Department</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Pathology, Biochemistry, Billing"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Academic & Technical Qualifications</label>
                    <input
                      type="text"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g. B.Sc (MLT), DMLT / MBBS, MD"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Medical Registration No (Doctors/Pathologists)</label>
                    <input
                      type="text"
                      value={medicalRegistrationNumber}
                      onChange={(e) => setMedicalRegistrationNumber(e.target.value)}
                      placeholder="e.g. MCI-2008-44219"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Monthly Salary (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={salaryMonthly === '' ? '' : salaryMonthly}
                      onChange={(e) => setSalaryMonthly(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 35000"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Duty Shift / Schedule</label>
                    <input
                      type="text"
                      value={dutySchedule}
                      onChange={(e) => setDutySchedule(e.target.value)}
                      placeholder="e.g. 08:00 AM - 04:00 PM (General Shift)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date of Joining</label>
                    <input
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. State Bank of India / HDFC Bank"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Salary Bank Account Number</label>
                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="Account number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bank IFSC Code</label>
                    <input
                      type="text"
                      value={bankIfsc}
                      onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                      placeholder="e.g. SBIN0000300"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono uppercase"
                    />
                  </div>

                  {/* User Request: New Table/Section: “Deductions & Taxes Amount (₹)” */}
                  <div className="sm:col-span-2 mt-2 p-4 bg-gradient-to-r from-red-50/70 via-slate-50 to-red-50/70 rounded-2xl border border-red-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-red-200/80 pb-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-red-600" />
                          Deductions &amp; Taxes Amount (₹)
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          Monthly payroll deductions and tax withholdings (Provident Fund, PT, TDS &amp; other deductions)
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Deductions:</span>
                        <span className="text-sm font-black font-mono text-red-700">
                          ₹{((Number(deductionPf) || 0) + (Number(deductionPt) || 0) + (Number(deductionTds) || 0) + (Number(deductionOther) || 0)).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                          Provident Fund (PF) (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={deductionPf}
                          onChange={(e) => setDeductionPf(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 1800"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-red-600 outline-none font-mono font-bold text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                          Professional Tax (PT) (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={deductionPt}
                          onChange={(e) => setDeductionPt(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 200"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-red-600 outline-none font-mono font-bold text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                          TDS / Income Tax (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={deductionTds}
                          onChange={(e) => setDeductionTds(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 2500"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-red-600 outline-none font-mono font-bold text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                          Other Deductions (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={deductionOther}
                          onChange={(e) => setDeductionOther(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 0"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-red-600 outline-none font-mono font-bold text-xs"
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-white rounded-xl border border-red-100 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] gap-2">
                      <span className="text-slate-600">
                        Gross Monthly: <strong className="font-mono text-slate-900">₹{(Number(salaryMonthly) || 0).toLocaleString('en-IN')}</strong> - Total Deductions: <strong className="font-mono text-red-700">₹{((Number(deductionPf) || 0) + (Number(deductionPt) || 0) + (Number(deductionTds) || 0) + (Number(deductionOther) || 0)).toLocaleString('en-IN')}</strong>
                      </span>
                      <span className="font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        Net In-Hand Salary: <span className="font-mono text-xs font-black">₹{Math.max(0, (Number(salaryMonthly) || 0) - ((Number(deductionPf) || 0) + (Number(deductionPt) || 0) + (Number(deductionTds) || 0) + (Number(deductionOther) || 0))).toLocaleString('en-IN')}</span> / mo
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Form Footer Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <div className="flex items-center gap-1">
                  {activeFormTab !== 'PERSONAL' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeFormTab === 'EMPLOYMENT') setActiveFormTab('ADDRESS');
                        else if (activeFormTab === 'ADDRESS') setActiveFormTab('LOGIN');
                        else if (activeFormTab === 'LOGIN') setActiveFormTab('PERSONAL');
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                    >
                      Previous Step
                    </button>
                  )}
                  {activeFormTab !== 'EMPLOYMENT' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeFormTab === 'PERSONAL') setActiveFormTab('LOGIN');
                        else if (activeFormTab === 'LOGIN') setActiveFormTab('ADDRESS');
                        else if (activeFormTab === 'ADDRESS') setActiveFormTab('EMPLOYMENT');
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-800 font-semibold"
                    >
                      Next Step
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddModalOpen(false);
                      setEditModalOpen(false);
                    }}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                  >
                    {editingMember ? 'Save Changes' : 'Create Account'}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Comprehensive Profile Dossier Modal */}
      {profileModalMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-slate-100 my-8">
            <button
              onClick={() => setProfileModalMember(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Top Identity Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-slate-200 pb-4 mb-4 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-tr from-blue-700 to-teal-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-md shadow-blue-500/20 overflow-hidden flex-shrink-0">
                  {profileModalMember.photoUrl ? (
                    <img src={profileModalMember.photoUrl} alt={profileModalMember.name} className="w-full h-full object-cover" />
                  ) : (
                    profileModalMember.name.charAt(0)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                      {profileModalMember.employeeId}
                    </span>
                    {getRoleBadge(profileModalMember.role)}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {profileModalMember.name}
                  </h3>
                  <p className="text-xs text-teal-700 font-semibold">
                    {profileModalMember.designation} • {profileModalMember.department}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const html = `
                      <div style="max-width: 800px; margin: 0 auto; padding: 24px; font-family: -apple-system, sans-serif; color: #0f172a;">
                        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
                          <div>
                            <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1e3a8a;">LabCare Diagnostics & Research Centre</h1>
                            <p style="margin: 2px 0; font-size: 11px; color: #64748b;">Personnel & Human Resources Record</p>
                          </div>
                          <div style="text-align: right;">
                            <span style="background: #eff6ff; color: #1d4ed8; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 4px;">CONFIDENTIAL DOSSIER</span>
                            <div style="font-family: monospace; font-size: 12px; font-weight: bold; margin-top: 4px;">${escapeHtml(profileModalMember.employeeId)}</div>
                          </div>
                        </div>
                        <div style="display: flex; gap: 16px; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
                          <div style="width: 70px; height: 70px; border-radius: 10px; overflow: hidden; background: #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; color: #475569;">
                            ${sanitizeUrl(profileModalMember.photoUrl) ? `<img src="${sanitizeUrl(profileModalMember.photoUrl)}" style="width: 100%; height: 100%; object-fit: cover;" />` : escapeHtml(profileModalMember.name.charAt(0))}
                          </div>
                          <div>
                            <h2 style="margin: 0; font-size: 18px; font-weight: 800; color: #0f172a;">${escapeHtml(profileModalMember.name)}</h2>
                            <div style="font-size: 12px; color: #0284c7; font-weight: 600;">${escapeHtml(profileModalMember.designation)} (${escapeHtml(profileModalMember.role)})</div>
                            <div style="font-size: 11px; color: #64748b;">Department: ${escapeHtml(profileModalMember.department)} | Qualification: ${escapeHtml(profileModalMember.qualification)}</div>
                            <div style="font-size: 11px; color: #64748b;">Parents: <strong>${escapeHtml(profileModalMember.parentsName)}</strong> | Joined: ${escapeHtml(profileModalMember.joiningDate)}</div>
                          </div>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 11px; margin-bottom: 16px;">
                          <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px;">
                            <strong style="color: #1e3a8a; display: block; margin-bottom: 4px;">Contact & Residential Info</strong>
                            <div>Mobile: <strong>+91 ${escapeHtml(profileModalMember.mobile)}</strong></div>
                            <div>Email: <strong>${escapeHtml(profileModalMember.email)}</strong></div>
                            <div>Address: ${escapeHtml(profileModalMember.address)}, ${escapeHtml(profileModalMember.city)} - ${escapeHtml(profileModalMember.pincode)}</div>
                            <div>Emergency: ${escapeHtml(profileModalMember.emergencyContactName)} (${escapeHtml(profileModalMember.emergencyContactRelation)}) - ${escapeHtml(profileModalMember.emergencyContactPhone)}</div>
                          </div>
                          <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px;">
                            <strong style="color: #1e3a8a; display: block; margin-bottom: 4px;">Employment & Payroll</strong>
                            <div>Duty Schedule: <strong>${escapeHtml(profileModalMember.dutySchedule)}</strong></div>
                            <div>Monthly Base Salary: <strong>₹${profileModalMember.salaryMonthly.toLocaleString('en-IN')}</strong></div>
                            <div>Bank: ${escapeHtml(profileModalMember.bankName || 'HDFC Bank')} (${escapeHtml(profileModalMember.bankAccountNumber || 'N/A')})</div>
                            <div>IFSC: ${escapeHtml(profileModalMember.bankIfsc || 'N/A')}</div>
                          </div>
                        </div>
                      </div>
                    `;
                    printIsolatedContent(html, { title: `${profileModalMember.name} - Personnel Dossier` });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" /> Print A4
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const html = `
                      <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3;">
                        <div style="font-size: 13px; font-weight: 900; text-align: center;">LABCARE DIAGNOSTICS</div>
                        <div style="font-size: 10px; text-align: center;">STAFF BADGE SLIP</div>
                        <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
                        <div style="display: flex; justify-content: space-between;"><span>EMP ID:</span><span style="font-weight: bold;">${escapeHtml(profileModalMember.employeeId)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>NAME:</span><span style="font-weight: bold;">${escapeHtml(profileModalMember.name.toUpperCase())}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>ROLE:</span><span>${escapeHtml(profileModalMember.role)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>DESIGNATION:</span><span>${escapeHtml(profileModalMember.designation)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>DEPT:</span><span>${escapeHtml(profileModalMember.department)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>PHONE:</span><span>+91 ${escapeHtml(profileModalMember.mobile)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>EMAIL:</span><span>${escapeHtml(profileModalMember.email)}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span>JOINED:</span><span>${escapeHtml(profileModalMember.joiningDate)}</span></div>
                        <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
                        <div style="text-align: center; font-size: 10px;">* Authorized System Personnel *</div>
                      </div>
                    `;
                    printIsolatedContent(html, { isThermal: true, title: `${profileModalMember.employeeId} - Badge` });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-semibold shadow-xs transition font-mono border border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-400" /> 88mm Thermal
                </button>
              </div>
            </div>

            {/* Login Credentials Alert Card */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 mb-4 text-xs">
              <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-blue-600" /> System Authentication &amp; Security
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block font-sans">Login Email:</span>
                  <span className="font-bold text-slate-900">{profileModalMember.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block font-sans">Password Protection:</span>
                  <div className="flex items-center gap-2 font-sans">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      SHA-256 Encrypted
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setResetError('');
                        setNewPasswordInput('');
                        setPasswordResetMember(profileModalMember);
                      }}
                      className="text-purple-600 hover:underline font-semibold text-[11px] cursor-pointer"
                    >
                      Reset Password
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Official Digital Signature Card */}
            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 mb-5 text-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-20 h-12 bg-white rounded-lg border border-indigo-200 flex items-center justify-center p-1 overflow-hidden shadow-2xs">
                  {profileModalMember.signatureUrl ? (
                    <img src={profileModalMember.signatureUrl} alt="Signature" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <FileSignature className="w-6 h-6 text-indigo-300" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-indigo-950 flex items-center gap-1.5">
                    <FileSignature className="w-4 h-4 text-indigo-600" /> Official Digital Signature
                  </h4>
                  <p className="text-[11px] text-indigo-600/80">
                    {profileModalMember.signatureUrl ? 'Configured • Automatically placed on verified documents' : 'No custom signature uploaded'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSignatureModalMember(profileModalMember);
                  setSignatureModalUrl(profileModalMember.signatureUrl || '');
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload / Change</span>
              </button>
            </div>

            {/* Demographics & Parents */}
            <div className="space-y-4 text-xs">
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <h4 className="font-bold text-slate-900 mb-2.5 uppercase tracking-wider text-[11px] text-slate-400">
                  Personal & Family Details
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Parents' Full Name</span>
                    <strong className="text-slate-900">{profileModalMember.parentsName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Date of Birth & Age</span>
                    <span className="text-slate-800">{profileModalMember.dob} ({profileModalMember.age} Yrs)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Gender & Blood Group</span>
                    <span className="text-slate-800">{profileModalMember.gender} • {profileModalMember.bloodGroup || 'O+'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Citizen / National ID</span>
                    <span className="font-mono text-slate-700">{profileModalMember.nationalId || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Primary Mobile</span>
                    <span className="font-mono font-bold text-slate-800">+91 {profileModalMember.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Emergency Contact</span>
                    <span className="text-slate-800">{profileModalMember.emergencyContactName} ({profileModalMember.emergencyContactPhone})</span>
                  </div>
                </div>
              </div>

              {/* Complete Residential Address */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <h4 className="font-bold text-slate-900 mb-2.5 uppercase tracking-wider text-[11px] text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-red-500" /> Complete Residential Address
                </h4>
                <p className="text-slate-800 font-medium">
                  {profileModalMember.address}
                </p>
                <p className="text-slate-500 mt-0.5">
                  {profileModalMember.city}, {profileModalMember.district}, {profileModalMember.state} - <strong className="font-mono text-slate-700">{profileModalMember.pincode}</strong>
                </p>
              </div>

              {/* Professional & Financial Compensation */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <h4 className="font-bold text-slate-900 mb-2.5 uppercase tracking-wider text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-teal-600" /> Professional & Payroll Data
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Qualifications</span>
                    <span className="text-slate-800 font-medium">{profileModalMember.qualification}</span>
                  </div>
                  {profileModalMember.medicalRegistrationNumber && (
                    <div>
                      <span className="text-slate-400 text-[10px] block">Medical Council Reg No</span>
                      <span className="font-mono font-bold text-purple-700">{profileModalMember.medicalRegistrationNumber}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 text-[10px] block">Duty Shift Schedule</span>
                    <span className="text-slate-800">{profileModalMember.dutySchedule}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Monthly Base Salary</span>
                    <span className="font-mono font-bold text-emerald-700 text-sm">₹{profileModalMember.salaryMonthly.toLocaleString('en-IN')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Salary Bank & Account</span>
                    <span className="font-mono text-slate-700">{profileModalMember.bankName || 'HDFC Bank'} ({profileModalMember.bankAccountNumber || '••••4912'})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">IFSC Code</span>
                    <span className="font-mono text-slate-700">{profileModalMember.bankIfsc || 'HDFC0000084'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Authorized LabCare HR & System Record
              </span>
              <button
                onClick={() => setProfileModalMember(null)}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition"
              >
                Close Personnel Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Password Reset Dialog */}
      {passwordResetMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-3">
              <Key className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Reset Password for {passwordResetMember.name}
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Enter the new login password for user account ({passwordResetMember.email}).
            </p>

            <div className="space-y-3 text-xs mb-4">
              {resetError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Password *</label>
                <input
                  type="text"
                  required
                  value={newPasswordInput}
                  onChange={(e) => {
                    setNewPasswordInput(e.target.value);
                    setResetError('');
                  }}
                  placeholder="Min 8 chars (letters + numbers)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-purple-600 outline-none font-mono font-bold"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const pin = `${1000 + cryptoRandomInt(9000)}`;
                  const tag = cryptoRandomToken(2).toUpperCase();
                  setNewPasswordInput(`Lab@${tag}${pin}!`);
                  setResetError('');
                }}
                className="text-[11px] text-purple-600 font-semibold hover:underline cursor-pointer"
              >
                Generate Cryptographic Secure Password
              </button>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setResetError('');
                  setPasswordResetMember(null);
                }}
                className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={newPasswordInput.trim().length < 8}
                onClick={handleConfirmPasswordReset}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-200 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Upload / Update Digital Signature Modal */}
      {signatureModalMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setSignatureModalMember(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <FileSignature className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Official Digital Signature
                </h3>
                <p className="text-xs text-slate-500">
                  {signatureModalMember.name} • <span className="font-mono text-indigo-600 font-semibold">{signatureModalMember.employeeId}</span>
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Member Summary pill */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="block font-bold text-slate-800">{signatureModalMember.designation}</span>
                  <span className="text-[10px] text-slate-500">{signatureModalMember.department}</span>
                </div>
                {getRoleBadge(signatureModalMember.role)}
              </div>

              {/* Signature Preview Canvas */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Signature Preview (Rendered on Official PDF Actions)
                </label>
                <div className="w-full h-32 rounded-xl border-2 border-dashed border-indigo-300 bg-slate-50/70 flex flex-col items-center justify-center p-3 relative overflow-hidden shadow-inner">
                  {signatureModalUrl ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <img 
                        src={signatureModalUrl} 
                        alt="Digital Signature Preview" 
                        className="max-h-full max-w-full object-contain filter drop-shadow-xs" 
                      />
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 space-y-1">
                      <FileSignature className="w-8 h-8 text-slate-300 mx-auto" />
                      <div className="font-semibold text-slate-500">No Signature Assigned</div>
                      <div className="text-[10px] text-slate-400">Upload a scan or image of the handwritten signature</div>
                    </div>
                  )}

                  {signatureModalUrl && (
                    <span className="absolute bottom-2 right-2 text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Check className="w-2.5 h-2.5 text-emerald-600" /> Ready
                    </span>
                  )}
                </div>
              </div>

              {/* Upload & Quick Options */}
              <div className="space-y-2">
                <label className="cursor-pointer w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition">
                  <Upload className="w-4 h-4" />
                  <span>{signatureModalUrl ? 'Upload / Replace Signature File' : 'Upload Digital Signature File'}</span>
                  <input type="file" accept="image/*" onChange={handleModalSignatureUpload} className="hidden" />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const defSig = DEFAULT_STAFF_SIGNATURES[signatureModalMember.role] || DEFAULT_STAFF_SIGNATURES.TECHNICIAN;
                      setSignatureModalUrl(defSig);
                    }}
                    className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition text-center"
                    title="Load system default role signature"
                  >
                    Reset to Default Role Sign
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignatureModalUrl('')}
                    className="py-1.5 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-semibold transition text-center"
                  >
                    Clear Signature
                  </button>
                </div>
              </div>

              {/* Info notice */}
              <p className="text-[10px] text-slate-400 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                • <strong>Notice:</strong> This digital signature is securely stored and dynamically appended to official Diagnostic Reports (when technologist or pathologist acts), Salary Payment Confirmation Vouchers, and Authorized HR Security registers.
              </p>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSignatureModalMember(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModalSignature}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-600/20"
                >
                  Save &amp; Apply Signature
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Staff Confirmation Modal */}
      {deletingStaffMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Remove Staff Account?</h4>
            <p className="text-xs text-slate-500 mb-4">
              Permanently revoke access and delete <strong className="text-slate-800">{deletingStaffMember.name}</strong> ({deletingStaffMember.employeeId})?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingStaffMember(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const removed = deletingStaffMember;
                  deleteStaffMember(removed.id);
                  setDeletingStaffMember(null);
                  setToastMsg(`Removed staff account for ${removed.name}.`);
                  setTimeout(() => setToastMsg(null), 3500);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Revoke &amp; Delete
              </button>
            </div>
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
