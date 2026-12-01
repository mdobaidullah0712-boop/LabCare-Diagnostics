import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { Equipment } from '../../types';
import { 
  Cpu, 
  Search, 
  Plus, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  RotateCw,
  Edit2,
  Trash2,
  Copy,
  Check,
  X,
  Filter,
  Wrench,
  ShieldCheck,
  Layers,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const EquipmentManagement: React.FC = () => {
  const { equipment, addEquipment, updateEquipment, deleteEquipment, refreshData } = useLab();

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateFieldType, setDateFieldType] = useState<'nextCalibrationDate' | 'lastCalibrationDate' | 'purchaseDate'>('nextCalibrationDate');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null);
  const [deletingEquipment, setDeletingEquipment] = useState<Equipment | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Copy & Toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add Equipment Form states
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [department, setDepartment] = useState('Hematology');
  const [maintenanceSchedule, setMaintenanceSchedule] = useState('Quarterly NABL Validation');
  const [status, setStatus] = useState<Equipment['status']>('Operational');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [lastCalibrationDate, setLastCalibrationDate] = useState(new Date().toISOString().split('T')[0]);
  const [nextCalibrationDate, setNextCalibrationDate] = useState(
    new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]
  );

  // Edit Equipment Form states
  const [editName, setEditName] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editSerialNumber, setEditSerialNumber] = useState('');
  const [editManufacturer, setEditManufacturer] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editMaintenanceSchedule, setEditMaintenanceSchedule] = useState('');
  const [editStatus, setEditStatus] = useState<Equipment['status']>('Operational');
  const [editPurchaseDate, setEditPurchaseDate] = useState('');
  const [editLastCalibrationDate, setEditLastCalibrationDate] = useState('');
  const [editNextCalibrationDate, setEditNextCalibrationDate] = useState('');

  // 1-Click Copy helper
  const handleCopy = (text: string, key: string, label: string) => {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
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
        console.error('Fallback copy failed:', err);
      }
    }

    setCopiedKey(key);
    setToastMsg(`Copied ${label}: ${text}`);
    setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Departments list for filter & form
  const departmentsList = [
    'Hematology',
    'Biochemistry',
    'Clinical Pathology',
    'Microbiology',
    'Endocrinology / Diabetes',
    'Immunology',
    'Histopathology',
    'Serology'
  ];

  // Maintenance Schedules list
  const maintenanceSchedulesList = [
    'Quarterly NABL Validation',
    'Monthly Multi-Calibrator Run',
    'Monthly Column QC & Calibration',
    'Biannual Stage & Optical Alignment',
    'Weekly Clean & Baseline Run',
    'Annual AMC Manufacturer Overhaul'
  ];

  // Filtered Equipment list
  const filteredEquipment = useMemo(() => {
    return equipment.filter(eq => {
      // Search query check across name, model, serialNumber, manufacturer, department, maintenanceSchedule, status
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        eq.name.toLowerCase().includes(q) ||
        eq.model.toLowerCase().includes(q) ||
        eq.serialNumber.toLowerCase().includes(q) ||
        eq.manufacturer.toLowerCase().includes(q) ||
        eq.department.toLowerCase().includes(q) ||
        eq.maintenanceSchedule.toLowerCase().includes(q) ||
        eq.status.toLowerCase().includes(q) ||
        eq.id.toLowerCase().includes(q)
      );

      // Status check
      const matchesStatus = selectedStatus === 'ALL' || eq.status === selectedStatus;

      // Department check
      const matchesDepartment = selectedDepartment === 'ALL' || eq.department.toLowerCase() === selectedDepartment.toLowerCase();

      // Calendar Date range check on the chosen dateFieldType
      const targetDate = eq[dateFieldType] ? eq[dateFieldType].split('T')[0] : '';
      let matchesDate = true;
      if (fromDate) {
        if (!targetDate || targetDate < fromDate) matchesDate = false;
      }
      if (toDate) {
        if (!targetDate || targetDate > toDate) matchesDate = false;
      }

      return matchesSearch && matchesStatus && matchesDepartment && matchesDate;
    });
  }, [equipment, searchQuery, selectedStatus, selectedDepartment, fromDate, toDate, dateFieldType]);

  // Pagination calculations
  const totalEntries = filteredEquipment.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedEquipment = filteredEquipment.slice(startIndex, endIndex);

  // Statistics counters
  const operationalCount = equipment.filter(e => e.status === 'Operational').length;
  const calibrationDueCount = equipment.filter(e => e.status === 'Calibration Due').length;
  const maintenanceCount = equipment.filter(e => e.status === 'Under Maintenance' || e.status === 'Breakdown').length;

  // Handle Create Equipment
  const handleCreateEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !serialNumber.trim()) return;

    addEquipment({
      name: name.trim(),
      model: model.trim() || 'Standard Laboratory Model',
      serialNumber: serialNumber.trim(),
      manufacturer: manufacturer.trim() || 'Laboratory Diagnostics',
      department: department.trim(),
      maintenanceSchedule: maintenanceSchedule.trim(),
      status,
      purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
      lastCalibrationDate: lastCalibrationDate || new Date().toISOString().split('T')[0],
      nextCalibrationDate: nextCalibrationDate || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]
    });

    setIsAddModalOpen(false);
    setName('');
    setModel('');
    setSerialNumber('');
    setManufacturer('');
    setToastMsg(`Added equipment: "${name}" (${serialNumber})`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Open Edit Modal
  const handleOpenEdit = (eq: Equipment) => {
    setEditingEquipment(eq);
    setEditName(eq.name);
    setEditModel(eq.model);
    setEditSerialNumber(eq.serialNumber);
    setEditManufacturer(eq.manufacturer);
    setEditDepartment(eq.department);
    setEditMaintenanceSchedule(eq.maintenanceSchedule);
    setEditStatus(eq.status);
    setEditPurchaseDate(eq.purchaseDate ? eq.purchaseDate.split('T')[0] : '');
    setEditLastCalibrationDate(eq.lastCalibrationDate ? eq.lastCalibrationDate.split('T')[0] : '');
    setEditNextCalibrationDate(eq.nextCalibrationDate ? eq.nextCalibrationDate.split('T')[0] : '');
  };

  // Handle Save Edit
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEquipment || !editName.trim()) return;

    updateEquipment(editingEquipment.id, {
      name: editName.trim(),
      model: editModel.trim() || editingEquipment.model,
      serialNumber: editSerialNumber.trim() || editingEquipment.serialNumber,
      manufacturer: editManufacturer.trim() || editingEquipment.manufacturer,
      department: editDepartment.trim() || editingEquipment.department,
      maintenanceSchedule: editMaintenanceSchedule.trim() || editingEquipment.maintenanceSchedule,
      status: editStatus,
      purchaseDate: editPurchaseDate || editingEquipment.purchaseDate,
      lastCalibrationDate: editLastCalibrationDate || editingEquipment.lastCalibrationDate,
      nextCalibrationDate: editNextCalibrationDate || editingEquipment.nextCalibrationDate
    });

    setEditingEquipment(null);
    setToastMsg(`Updated equipment: "${editName}" successfully!`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Handle Confirm Delete
  const handleConfirmDelete = () => {
    if (!deletingEquipment) return;
    deleteEquipment(deletingEquipment.id);
    setToastMsg(`Deleted equipment: "${deletingEquipment.name}" (${deletingEquipment.serialNumber})`);
    setDeletingEquipment(null);
    setTimeout(() => setToastMsg(null), 3000);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Biomedical Instrumentation & Quality Assurance
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Laboratory Equipment & Calibration Logs
          </h2>
        </div>

        {/* Action Buttons: Refresh & Add New Equipment */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Status summary pill badges */}
          <div className="hidden sm:flex items-center gap-1.5 mr-2 text-[11px] font-semibold">
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
              {operationalCount} Operational
            </span>
            {calibrationDueCount > 0 && (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg animate-pulse">
                {calibrationDueCount} Calibration Due
              </span>
            )}
            {maintenanceCount > 0 && (
              <span className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg">
                {maintenanceCount} Maintenance
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Equipment & Calibrations"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* Add Equipment Option (User Request) */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Equipment</span>
          </button>
        </div>
      </div>

      {/* Filter Controls: Search with Red Cross Sign & Calendar Date Pickers */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        
        {/* Search bar with Red Cross Sign (User Request) */}
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search equipment, model, manufacturer, serial no, department..."
            className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition shadow-2xs"
          />
          {/* Red Cross Sign to clear search */}
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Show entries & Calendar Date Pickers & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          
          {/* Show entries dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-bold outline-none cursor-pointer"
            >
              {[10, 20, 30, 40, 50, 100].map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">entries</span>
          </div>

          {/* Date Field Type Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={dateFieldType}
              onChange={(e) => {
                setDateFieldType(e.target.value as any);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-semibold outline-none cursor-pointer"
              title="Filter by date type"
            >
              <option value="nextCalibrationDate">Calibration Due Date</option>
              <option value="lastCalibrationDate">Last Calibration Date</option>
              <option value="purchaseDate">Purchase Date</option>
            </select>
          </div>

          {/* From Date Picker */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
            />
            {fromDate && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                title="Clear from date"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* To Date Picker */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
            />
            {toDate && (
              <button
                type="button"
                onClick={() => {
                  setToDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                title="Clear to date"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="Operational">Operational</option>
              <option value="Calibration Due">Calibration Due</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Breakdown">Breakdown</option>
            </select>
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              {departmentsList.map(dep => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
          </div>

          {/* Reset Filters Button */}
          {(fromDate || toDate || searchQuery || selectedStatus !== 'ALL' || selectedDepartment !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSearchQuery('');
                setSelectedStatus('ALL');
                setSelectedDepartment('ALL');
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold transition border border-red-200"
              title="Reset all filters"
            >
              Reset Filters
            </button>
          )}

        </div>

      </div>

      {/* Equipment Cards Grid */}
      {filteredEquipment.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 shadow-xs">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No laboratory equipment found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No biomedical instruments matched your search term or calibration date range.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFromDate('');
              setToDate('');
              setSelectedStatus('ALL');
              setSelectedDepartment('ALL');
            }}
            className="mt-4 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold text-xs rounded-xl transition"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {paginatedEquipment.map((eq) => {
            const isDue = eq.status === 'Calibration Due';
            const isBreakdown = eq.status === 'Breakdown';
            const isUnderMaintenance = eq.status === 'Under Maintenance';

            return (
              <div
                key={eq.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
              >
                <div>
                  
                  {/* Top Bar: Serial Badge, Status Badge & Action Buttons (Edit / Delete) */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    
                    {/* Serial Number with 1-Click Copy */}
                    <div className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-[10px] font-mono font-bold text-slate-600 border border-slate-200">
                      <span>{eq.serialNumber}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(eq.serialNumber, `serial-${eq.id}`, 'Serial Number')}
                        className="text-slate-400 hover:text-slate-700 transition"
                        title="Copy Serial Number"
                      >
                        {copiedKey === `serial-${eq.id}` ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    {/* Status Badge + Action Buttons (Edit / Delete) */}
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isDue ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse' :
                        isBreakdown ? 'bg-red-100 text-red-800 border border-red-200' :
                        isUnderMaintenance ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                        'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {eq.status}
                      </span>

                      {/* Edit Option (User Request) */}
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(eq)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Edit Equipment & Calibration Log"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Option (User Request) */}
                      <button
                        type="button"
                        onClick={() => setDeletingEquipment(eq)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Delete Equipment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>

                  {/* Title & Model */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                    {eq.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Model: <strong className="text-slate-700">{eq.model}</strong> • Manufacturer: {eq.manufacturer}
                  </p>

                  {/* Instrumentation Details Grid */}
                  <div className="grid grid-cols-2 gap-3 mt-4 p-3.5 bg-slate-50 rounded-xl text-xs border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">Department</span>
                      <span className="font-medium text-slate-800">{eq.department}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">Maintenance Schedule</span>
                      <span className="font-medium text-slate-800">{eq.maintenanceSchedule}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">Last Calibration</span>
                      <span className="font-mono text-slate-700">{eq.lastCalibrationDate}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">Next Calibration Due</span>
                      <span className={`font-mono font-bold ${isDue ? 'text-amber-700' : 'text-slate-700'}`}>
                        {eq.nextCalibrationDate}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Card Footer: Purchase Date & Log Calibration Done */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[10px]">Purchased: {eq.purchaseDate}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
                        updateEquipment(eq.id, {
                          lastCalibrationDate: new Date().toISOString().split('T')[0],
                          nextCalibrationDate: next,
                          status: 'Operational'
                        });
                        setToastMsg(`Calibration logged for ${eq.name}. Next due: ${next}`);
                        setTimeout(() => setToastMsg(null), 3000);
                      }}
                      className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg transition shadow-2xs border border-emerald-200/60"
                      title="Mark calibration as performed today and advance schedule by 90 days"
                    >
                      Log Calibration Done
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* Pagination Footer */}
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 shadow-xs">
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
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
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
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    )}

      {/* Add Equipment Modal (User Request) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Add New Laboratory Equipment
                  </h3>
                  <p className="text-[11px] text-slate-500">Register diagnostic analyzer, centrifuge, or biomedical device.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEquipment} className="space-y-3.5 text-xs mt-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Equipment / Analyzer Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sysmex XN-550 Automated 5-Part Hematology Analyzer"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. XN-550"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Serial Number / Asset Tag *</label>
                  <input
                    type="text"
                    required
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. XN550-99412"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Manufacturer *</label>
                  <input
                    type="text"
                    required
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="e.g. Sysmex Corporation, Japan"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {departmentsList.map(dep => (
                      <option key={dep} value={dep}>{dep}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maintenance Schedule</label>
                  <select
                    value={maintenanceSchedule}
                    onChange={(e) => setMaintenanceSchedule(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {maintenanceSchedulesList.map(sch => (
                      <option key={sch} value={sch}>{sch}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Operational Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Equipment['status'])}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Calibration Due">Calibration Due</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                    <option value="Breakdown">Breakdown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Last Calibration</label>
                  <input
                    type="date"
                    value={lastCalibrationDate}
                    onChange={(e) => setLastCalibrationDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Calibration Due</label>
                  <input
                    type="date"
                    value={nextCalibrationDate}
                    onChange={(e) => setNextCalibrationDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Register Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Equipment Modal (User Request) */}
      {editingEquipment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Equipment & Calibration Log
                  </h3>
                  <span className="text-[11px] font-mono text-blue-600">{editingEquipment.id} • {editingEquipment.serialNumber}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEquipment(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs mt-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={editModel}
                    onChange={(e) => setEditModel(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Serial Number / Asset Tag *</label>
                  <input
                    type="text"
                    required
                    value={editSerialNumber}
                    onChange={(e) => setEditSerialNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Manufacturer *</label>
                  <input
                    type="text"
                    required
                    value={editManufacturer}
                    onChange={(e) => setEditManufacturer(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {departmentsList.map(dep => (
                      <option key={dep} value={dep}>{dep}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maintenance Schedule</label>
                  <select
                    value={editMaintenanceSchedule}
                    onChange={(e) => setEditMaintenanceSchedule(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {maintenanceSchedulesList.map(sch => (
                      <option key={sch} value={sch}>{sch}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Operational Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Equipment['status'])}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Calibration Due">Calibration Due</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                    <option value="Breakdown">Breakdown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={editPurchaseDate}
                    onChange={(e) => setEditPurchaseDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Last Calibration</label>
                  <input
                    type="date"
                    value={editLastCalibrationDate}
                    onChange={(e) => setEditLastCalibrationDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Calibration Due</label>
                  <input
                    type="date"
                    value={editNextCalibrationDate}
                    onChange={(e) => setEditNextCalibrationDate(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingEquipment(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (User Request) */}
      {deletingEquipment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Equipment Record</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Equipment:</span>
                <span className="font-semibold text-slate-800 text-right">{deletingEquipment.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Model:</span>
                <span className="text-slate-700">{deletingEquipment.model}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Serial Number:</span>
                <span className="font-mono font-bold text-slate-800">{deletingEquipment.serialNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Department:</span>
                <span className="text-slate-700">{deletingEquipment.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-semibold text-slate-800">{deletingEquipment.status}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-5">
              Are you sure you want to permanently remove this instrument from the laboratory equipment inventory and calibration schedule?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingEquipment(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold shadow-xs transition"
              >
                Yes, Delete Equipment
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
