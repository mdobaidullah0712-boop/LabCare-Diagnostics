import React, { useState, useEffect } from 'react';
import { useLab } from '../../context/LabContext';
import { DiagnosticReport, TestResultGroup, ParameterResult, ResultFlag } from '../../types';
import { 
  ClipboardEdit, 
  Search, 
  Save, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  FileText, 
  User, 
  Send,
  AlertCircle,
  RotateCw,
  RotateCcw,
  Copy,
  Check,
  Plus,
  Edit2,
  Trash2,
  X,
  Settings2,
  Sliders,
  ChevronLeft,
  ChevronRight,
  ChevronDown
} from 'lucide-react';

export const ResultEntry: React.FC = () => {
  const { reports, tests, saveResultsDraft, submitForVerification, refreshData } = useLab();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search filter for technician worklist
  const [searchQuery, setSearchQuery] = useState('');
  const [worklistPageSize, setWorklistPageSize] = useState<number>(10);
  const [worklistCurrentPage, setWorklistCurrentPage] = useState<number>(1);

  // 1-Click Clipboard copy state & toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Worklist filter tab: PENDING (default for technician), SUBMITTED, ALL
  const [worklistTab, setWorklistTab] = useState<'PENDING' | 'SUBMITTED' | 'ALL'>('PENDING');

  // Find reports that are either in PENDING_ENTRY, UNDER_PROCESSING, or REJECTED (awaiting technician entry)
  const [selectedReportId, setSelectedReportId] = useState<string>(() => {
    const preselected = sessionStorage.getItem('ldms_select_report_id');
    if (preselected && reports.some(r => r.id === preselected || r.reportNumber === preselected || r.patientRef === preselected)) {
      const match = reports.find(r => r.id === preselected || r.reportNumber === preselected || r.patientRef === preselected);
      if (match) return match.id;
    }
    const active = reports.find(r => r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED');
    return active ? active.id : (reports[0]?.id || '');
  });

  const activeReport = reports.find(r => r.id === selectedReportId);

  // Local state for editing the active report's test groups
  const [editingGroups, setEditingGroups] = useState<TestResultGroup[]>(() => {
    return activeReport ? JSON.parse(JSON.stringify(activeReport.testGroups)) : [];
  });

  const [clinicalRemarks, setClinicalRemarks] = useState(activeReport?.clinicalRemarks || '');
  const [interpretation, setInterpretation] = useState(activeReport?.interpretation || '');
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'alert'; msg: string } | null>(null);

  // Listen for newly sent reports (e.g. from "Run Test" in Phlebotomy & Specimen Accessioning)
  useEffect(() => {
    const preselected = sessionStorage.getItem('ldms_select_report_id');
    if (preselected) {
      const match = reports.find(r => r.id === preselected || r.reportNumber === preselected || r.patientRef === preselected);
      if (match) {
        handleSelectReport(match);
        setWorklistTab('PENDING');
        sessionStorage.removeItem('ldms_select_report_id');
        return;
      }
    }
    // If currently selected report is missing, pick the first pending report
    if (!reports.some(r => r.id === selectedReportId)) {
      const firstPending = reports.find(r => r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED') || reports[0];
      if (firstPending) {
        handleSelectReport(firstPending);
      }
    }
  }, [reports]);

  // Table structure editing state (tracks which table indices have field structure editing enabled)
  const [editableGroupIndices, setEditableGroupIndices] = useState<number[]>([]);
  const [editingTitleIndex, setEditingTitleIndex] = useState<number | null>(null);
  const [tempTitle, setTempTitle] = useState('');
  const [tempCategory, setTempCategory] = useState('');

  // "Add New Table" Modal State
  const [addTableModalOpen, setAddTableModalOpen] = useState(false);
  const [addTableMode, setAddTableMode] = useState<'catalog' | 'custom'>('catalog');
  const [selectedCatalogTestId, setSelectedCatalogTestId] = useState('');
  const [customTestName, setCustomTestName] = useState('');
  const [customCategory, setCustomCategory] = useState('Hematology');
  const [customParamName, setCustomParamName] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [customRange, setCustomRange] = useState('');

  // When changing selected report in sidebar, reload local copy
  const handleSelectReport = (r: DiagnosticReport) => {
    setSelectedReportId(r.id);
    setEditingGroups(JSON.parse(JSON.stringify(r.testGroups)));
    setClinicalRemarks(r.clinicalRemarks || '');
    setInterpretation(r.interpretation || '');
    setStatusNotice(null);
    setEditableGroupIndices([]);
    setEditingTitleIndex(null);
  };

  // Robust clipboard copy handler with fallback for HTTP / network origins
  const handleCopyText = async (text: string, label: string, key: string) => {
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
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Copy fallback failed:', err);
      }
    }

    setCopiedKey(key);
    setToastMsg(`Copied ${label}: ${text}`);
    setTimeout(() => {
      setCopiedKey(prev => (prev === key ? null : prev));
    }, 2000);
    setTimeout(() => {
      setToastMsg(null);
    }, 3500);
  };

  // Helper to compute automatic flag based on numeric value & range text
  const computeFlag = (valStr: string, rangeStr: string): ResultFlag => {
    if (!valStr || !valStr.trim()) return 'NORMAL';
    const cleanVal = valStr.trim().toLowerCase();

    // Qualitative flags (e.g. positive/reactive -> HIGH, nil/negative -> NORMAL)
    if (cleanVal.includes('positive') || cleanVal.includes('reactive') || cleanVal.includes('detected') || cleanVal.includes('present')) {
      return 'HIGH';
    }
    if (cleanVal.includes('negative') || cleanVal.includes('non-reactive') || cleanVal.includes('not detected') || cleanVal.includes('nil')) {
      return 'NORMAL';
    }

    const val = parseFloat(cleanVal);
    if (isNaN(val)) return 'NORMAL';

    if (!rangeStr || !rangeStr.trim()) return 'NORMAL';

    // Parse range format like "13.5 - 17.5"
    const match = rangeStr.match(/([\d\.]+)\s*-\s*([\d\.]+)/);
    if (match) {
      const min = parseFloat(match[1]);
      const max = parseFloat(match[2]);
      if (!isNaN(min) && !isNaN(max)) {
        if (val < min * 0.6) return 'CRITICAL_LOW';
        if (val < min) return 'LOW';
        if (val > max * 1.5) return 'CRITICAL_HIGH';
        if (val > max) return 'HIGH';
        return 'NORMAL';
      }
    }

    // "< Max" format
    const lessMatch = rangeStr.match(/<\s*=?\s*([\d\.]+)/);
    if (lessMatch) {
      const max = parseFloat(lessMatch[1]);
      if (!isNaN(max)) {
        if (val > max * 1.5) return 'CRITICAL_HIGH';
        if (val > max) return 'HIGH';
        return 'NORMAL';
      }
    }

    // "> Min" format
    const greaterMatch = rangeStr.match(/>\s*=?\s*([\d\.]+)/);
    if (greaterMatch) {
      const min = parseFloat(greaterMatch[1]);
      if (!isNaN(min)) {
        if (val < min * 0.6) return 'CRITICAL_LOW';
        if (val < min) return 'LOW';
        return 'NORMAL';
      }
    }

    return 'NORMAL';
  };

  // Directly change/override Auto Flag
  const handleFlagChange = (groupIndex: number, paramIndex: number, newFlag: ResultFlag) => {
    setEditingGroups(prev => {
      const updated = [...prev];
      const targetParam = { ...updated[groupIndex].parameters[paramIndex] };
      targetParam.flag = newFlag;
      updated[groupIndex].parameters[paramIndex] = targetParam;
      return updated;
    });
  };

  // Update observed value and recompute auto flag
  const handleValueChange = (groupIndex: number, paramIndex: number, newValue: string) => {
    setEditingGroups(prev => {
      const updated = [...prev];
      const targetParam = { ...updated[groupIndex].parameters[paramIndex] };
      targetParam.observedValue = newValue;
      targetParam.flag = computeFlag(newValue, targetParam.referenceRangeText);
      updated[groupIndex].parameters[paramIndex] = targetParam;
      return updated;
    });
  };

  // Toggle field editing mode for a specific test table
  const toggleGroupEditable = (gIdx: number) => {
    setEditableGroupIndices(prev => 
      prev.includes(gIdx) ? prev.filter(i => i !== gIdx) : [...prev, gIdx]
    );
  };

  // Start editing table title and category
  const handleStartEditTitle = (gIdx: number, group: TestResultGroup) => {
    setEditingTitleIndex(gIdx);
    setTempTitle(group.testName);
    setTempCategory(group.category);
  };

  // Save edited table title and category
  const handleSaveTitle = (gIdx: number) => {
    setEditingGroups(prev => {
      const updated = [...prev];
      updated[gIdx] = {
        ...updated[gIdx],
        testName: tempTitle.trim() || updated[gIdx].testName,
        category: tempCategory.trim() || updated[gIdx].category
      };
      return updated;
    });
    setEditingTitleIndex(null);
    setToastMsg(`Table title updated to "${tempTitle.trim() || editingGroups[gIdx].testName}"`);
    setTimeout(() => setToastMsg(null), 2500);
  };

  // Add a new parameter row into a specific table
  const handleAddParameter = (gIdx: number) => {
    const newParam: ParameterResult = {
      parameterId: `PARAM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      parameterName: 'New Parameter',
      observedValue: '',
      unit: '',
      referenceRangeText: '0 - 100',
      flag: 'NORMAL',
      method: ''
    };

    setEditingGroups(prev => {
      const updated = [...prev];
      updated[gIdx] = {
        ...updated[gIdx],
        parameters: [...updated[gIdx].parameters, newParam]
      };
      return updated;
    });

    if (!editableGroupIndices.includes(gIdx)) {
      setEditableGroupIndices(prev => [...prev, gIdx]);
    }

    setToastMsg(`Added parameter to "${editingGroups[gIdx].testName}"`);
    setTimeout(() => setToastMsg(null), 2500);
  };

  // Delete a parameter row from a table
  const handleDeleteParameter = (gIdx: number, pIdx: number) => {
    setEditingGroups(prev => {
      const updated = [...prev];
      const group = { ...updated[gIdx] };
      group.parameters = group.parameters.filter((_, idx) => idx !== pIdx);
      updated[gIdx] = group;
      return updated;
    });
  };

  // Delete an entire table / investigation group
  const handleDeleteGroup = (gIdx: number) => {
    const targetGroup = editingGroups[gIdx];
    if (window.confirm(`Are you sure you want to remove the table "${targetGroup.testName}" from this report?`)) {
      setEditingGroups(prev => prev.filter((_, idx) => idx !== gIdx));
      setToastMsg(`Removed table: ${targetGroup.testName}`);
      setTimeout(() => setToastMsg(null), 2500);
    }
  };

  // Edit individual parameter field (parameterName, unit, referenceRangeText, method)
  const handleParamFieldChange = (gIdx: number, pIdx: number, field: keyof ParameterResult, val: string) => {
    setEditingGroups(prev => {
      const updated = [...prev];
      const param = { ...updated[gIdx].parameters[pIdx], [field]: val };
      if (field === 'referenceRangeText' || field === 'observedValue') {
        param.flag = computeFlag(param.observedValue, param.referenceRangeText);
      }
      updated[gIdx].parameters[pIdx] = param;
      return updated;
    });
  };

  // Add new table from Master Catalog
  const handleAddNewTableFromCatalog = () => {
    const targetTest = tests.find(t => t.id === selectedCatalogTestId);
    if (!targetTest) return;

    const newGroup: TestResultGroup = {
      testId: targetTest.id,
      testName: targetTest.name,
      category: targetTest.category,
      parameters: targetTest.parameters && targetTest.parameters.length > 0 
        ? targetTest.parameters.map(p => ({
            parameterId: p.id,
            parameterName: p.name,
            observedValue: '',
            unit: p.unit || '',
            referenceRangeText: p.referenceRanges?.[0] 
              ? `${p.referenceRanges[0].normalMin} - ${p.referenceRanges[0].normalMax}` 
              : '',
            flag: 'NORMAL',
            method: p.method || ''
          }))
        : [
            {
              parameterId: `PARAM-${Date.now()}-1`,
              parameterName: targetTest.name,
              observedValue: '',
              unit: '',
              referenceRangeText: '0 - 100',
              flag: 'NORMAL',
              method: ''
            }
          ]
    };

    setEditingGroups(prev => [...prev, newGroup]);
    setAddTableModalOpen(false);
    setSelectedCatalogTestId('');
    setToastMsg(`Added table: ${targetTest.name} (${targetTest.category})`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Add new custom investigation table
  const handleAddCustomTable = () => {
    if (!customTestName.trim()) return;

    const newGroup: TestResultGroup = {
      testId: `CUST-${Date.now()}`,
      testName: customTestName.trim(),
      category: customCategory.trim() || 'General',
      parameters: [
        {
          parameterId: `PARAM-${Date.now()}-1`,
          parameterName: customParamName.trim() || 'Investigation Parameter',
          observedValue: '',
          unit: customUnit.trim() || '',
          referenceRangeText: customRange.trim() || '0 - 100',
          flag: 'NORMAL',
          method: ''
        }
      ]
    };

    setEditingGroups(prev => [...prev, newGroup]);
    setAddTableModalOpen(false);
    setCustomTestName('');
    setCustomParamName('');
    setCustomUnit('');
    setCustomRange('');
    setToastMsg(`Added custom table: ${newGroup.testName}`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleSaveDraft = () => {
    if (!activeReport) return;
    saveResultsDraft(activeReport.id, editingGroups, clinicalRemarks, interpretation);
    setStatusNotice({ type: 'success', msg: 'Results draft saved successfully with all updated tables and parameters.' });
  };

  const handleSubmitVerification = () => {
    if (!activeReport) return;
    const hasCritical = editingGroups.some(g =>
      g.parameters.some(p => p.flag === 'CRITICAL_HIGH' || p.flag === 'CRITICAL_LOW')
    );

    const submittedId = activeReport.id;
    const submittedName = activeReport.patientName;
    const submittedNum = activeReport.reportNumber;

    submitForVerification(submittedId, editingGroups, clinicalRemarks, interpretation);

    if (hasCritical) {
      setStatusNotice({
        type: 'alert',
        msg: `Warning: Critical panic value detected. Patient ${submittedName} (${submittedNum}) submitted and moved to Consultant Pathologist Verification Station for urgent doctor review.`
      });
    } else {
      setStatusNotice({
        type: 'success',
        msg: `Test results for ${submittedName} (${submittedNum}) submitted successfully! Patient data moved to Consultant Pathologist Verification Station for report verification.`
      });
    }

    setToastMsg(`Transferred ${submittedNum} to Consultant Pathologist Verification Station`);
    setTimeout(() => setToastMsg(null), 3500);

    // If on PENDING tab, advance to next pending report in the technician worklist
    const nextPending = reports.find(r => 
      r.id !== submittedId && 
      (r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED')
    );
    if (nextPending) {
      handleSelectReport(nextPending);
    }
  };

  const pendingCount = reports.filter(r => r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED').length;
  const submittedCount = reports.filter(r => r.status === 'AWAITING_VERIFICATION').length;

  // Filtered reports for technician worklist sidebar
  const filteredReports = reports.filter(r => {
    const matchesTab = 
      worklistTab === 'PENDING' ? (r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED') :
      worklistTab === 'SUBMITTED' ? (r.status === 'AWAITING_VERIFICATION') : true;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesTab;
    const matchesSearch = (
      r.reportNumber.toLowerCase().includes(q) ||
      r.patientName.toLowerCase().includes(q) ||
      r.patientRef.toLowerCase().includes(q) ||
      (r.mobile && r.mobile.includes(q)) ||
      r.status.toLowerCase().includes(q)
    );
    return matchesTab && matchesSearch;
  });

  const totalWorklistEntries = filteredReports.length;
  const totalWorklistPages = Math.ceil(totalWorklistEntries / worklistPageSize) || 1;
  const worklistStartIndex = (worklistCurrentPage - 1) * worklistPageSize;
  const worklistEndIndex = Math.min(worklistStartIndex + worklistPageSize, totalWorklistEntries);
  const paginatedReports = filteredReports.slice(worklistStartIndex, worklistEndIndex);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-top duration-200">
          <CheckCircle className="w-4 h-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Diagnostic Test Result Entry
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
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition cursor-pointer"
            title="Refresh Technologist Worklist"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className={`p-4 rounded-2xl text-xs flex items-center gap-3 border ${
          statusNotice.type === 'alert'
            ? 'bg-red-50 border-red-300 text-red-900 font-semibold'
            : 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
        }`}>
          {statusNotice.type === 'alert' ? <AlertTriangle className="w-5 h-5 text-red-600" /> : <CheckCircle className="w-5 h-5 text-emerald-600" />}
          <span>{statusNotice.msg}</span>
        </div>
      )}

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Column: Reports Worklist with Search Option & Cross Clear */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Technician Worklist ({filteredReports.length})
            </h3>
            {pendingCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                {pendingCount} Pending Entry
              </span>
            )}
          </div>

          {/* Worklist Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => {
                setWorklistTab('PENDING');
                const firstPending = reports.find(r => r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING' || r.status === 'REJECTED');
                if (firstPending) handleSelectReport(firstPending);
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-center transition cursor-pointer ${
                worklistTab === 'PENDING' ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              onClick={() => {
                setWorklistTab('SUBMITTED');
                const firstSubmitted = reports.find(r => r.status === 'AWAITING_VERIFICATION');
                if (firstSubmitted) handleSelectReport(firstSubmitted);
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-center transition cursor-pointer ${
                worklistTab === 'SUBMITTED' ? 'bg-white text-purple-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Submitted ({submittedCount})
            </button>
            <button
              onClick={() => setWorklistTab('ALL')}
              className={`py-1.5 px-2.5 rounded-lg text-center transition cursor-pointer ${
                worklistTab === 'ALL' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
          </div>

          {/* User's Red Box Section: Search Option with Cross Sign & Show Entries */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setWorklistCurrentPage(1);
                }}
                placeholder="Search RPT, Patient, Ref..."
                className="w-full pl-8.5 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none font-mono"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setWorklistCurrentPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Show Entries Dropdown (10, 20, 30, 40, 50, 100) */}
            <div className="flex items-center gap-1 text-xs text-slate-600 shrink-0">
              <select
                value={worklistPageSize}
                onChange={(e) => {
                  setWorklistPageSize(Number(e.target.value));
                  setWorklistCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs text-slate-700 outline-none focus:bg-white focus:border-blue-600 transition font-semibold cursor-pointer"
                title="Show entries per page"
              >
                {[10, 20, 30, 40, 50, 100].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Worklist Items */}
          <div className="space-y-1.5 max-h-[600px] overflow-y-auto">
            {paginatedReports.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No matching reports found in worklist.
              </div>
            ) : (
              paginatedReports.map((r) => {
                const isSelected = r.id === selectedReportId;
                return (
                  <div
                    key={r.id}
                    onClick={() => handleSelectReport(r)}
                    className={`p-3 rounded-xl border cursor-pointer transition text-xs ${
                      isSelected
                        ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                        : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold">{r.reportNumber}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                        r.correctionRemarks ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse' :
                        r.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' :
                        r.status === 'AWAITING_VERIFICATION' ? 'bg-purple-100 text-purple-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {r.correctionRemarks ? 'CORRECTION NEEDED' : r.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-1">{r.patientName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{r.patientRef} • {r.age}Y/{r.gender}</div>
                  </div>
                );
              })
            )}
          </div>

          {/* Worklist Pagination Footer */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              {totalWorklistEntries > 0 ? (
                <>Showing <strong>{worklistStartIndex + 1}</strong> to <strong>{worklistEndIndex}</strong> of <strong>{totalWorklistEntries}</strong></>
              ) : (
                'Showing 0 entries'
              )}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={worklistCurrentPage <= 1}
                onClick={() => setWorklistCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg border border-slate-200 transition cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-semibold text-slate-700 text-xs px-1">
                {worklistCurrentPage} / {totalWorklistPages}
              </span>
              <button
                type="button"
                disabled={worklistCurrentPage >= totalWorklistPages}
                onClick={() => setWorklistCurrentPage(prev => Math.min(totalWorklistPages, prev + 1))}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 rounded-lg border border-slate-200 transition cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right 3-Columns: Result Entry Sheet */}
        <div className="lg:col-span-3 space-y-6">
          {activeReport ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
              
              {/* Patient Banner with RPT and Ref Copy Options */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {/* RPT Copy Option */}
                    <div className="flex items-center gap-1 bg-blue-100 text-blue-900 px-2 py-0.5 rounded border border-blue-200">
                      <span className="font-mono text-xs font-bold">{activeReport.reportNumber}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(activeReport.reportNumber, 'RPT Number', 'rpt-' + activeReport.id)}
                        className={`p-0.5 rounded transition cursor-pointer ${
                          copiedKey === 'rpt-' + activeReport.id ? 'text-emerald-700' : 'text-blue-700 hover:bg-blue-200'
                        }`}
                        title={`Copy RPT Number (${activeReport.reportNumber})`}
                      >
                        {copiedKey === 'rpt-' + activeReport.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    <span className="font-bold text-sm text-slate-900">{activeReport.patientName}</span>
                  </div>

                  <p className="text-slate-500 mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span>Ref:</span>
                    <span className="font-mono font-bold text-blue-700">{activeReport.patientRef}</span>
                    {/* Ref Copy Option */}
                    <button
                      type="button"
                      onClick={() => handleCopyText(activeReport.patientRef, 'Patient Ref', 'ref-' + activeReport.id)}
                      className={`p-0.5 px-1 rounded transition cursor-pointer flex items-center gap-0.5 border ${
                        copiedKey === 'ref-' + activeReport.id 
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                          : 'bg-white hover:bg-slate-200 text-slate-600 border-slate-200'
                      }`}
                      title={`Copy Patient Ref (${activeReport.patientRef})`}
                    >
                      {copiedKey === 'ref-' + activeReport.id ? (
                        <>
                          <Check className="w-2.5 h-2.5 text-emerald-600" />
                          <span className="text-[9px]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5" />
                          <span className="text-[9px]">Copy</span>
                        </>
                      )}
                    </button>
                    <span>•</span>
                    <span>Age: <strong>{activeReport.age} Yrs</strong></span>
                    <span>•</span>
                    <span>Gender: <strong>{activeReport.gender}</strong></span>
                    <span>•</span>
                    <span>Doctor: <strong>{activeReport.referringDoctorName}</strong></span>
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-slate-400 block">Sample Accessioning Date</span>
                    <span className="font-medium text-slate-700">{activeReport.sampleCollectionDate}</span>
                  </div>

                  {/* User's Red Box Section: "Add New Table" Section Button */}
                  <button
                    type="button"
                    onClick={() => setAddTableModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                    title="Add a new diagnostic investigation table to this report"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Table</span>
                  </button>
                </div>
              </div>

              {/* Pathologist Correction Alert Banner */}
              {activeReport.correctionRemarks && (
                <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex items-start gap-3.5 shadow-xs animate-in fade-in">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-2xs mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-extrabold uppercase text-amber-950 tracking-wide bg-amber-200/90 px-2.5 py-0.5 rounded-md border border-amber-300 text-[11px] flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5 text-amber-900" />
                        <span>Sent Back for Correction by Consultant Pathologist</span>
                      </span>
                      <span className="text-[11px] font-semibold text-amber-800 bg-white/70 px-2 py-0.5 rounded-md border border-amber-200">
                        Action Required: Re-validate &amp; Submit
                      </span>
                    </div>
                    <div className="p-3 bg-white/80 rounded-xl border border-amber-200 text-slate-800 font-medium">
                      <strong className="text-amber-950 font-bold block mb-0.5">Doctor's Correction Remarks &amp; Instructions:</strong>
                      <span className="text-slate-700 italic">"{activeReport.correctionRemarks}"</span>
                    </div>
                    <p className="text-[11px] text-amber-900">
                      Please adjust the parameters or tables below according to the pathologist's remarks, then click <strong className="font-bold text-amber-950">"Submit for Pathologist Verification"</strong> at the bottom of the page.
                    </p>
                  </div>
                </div>
              )}

              {/* Parameter Entry Tables (Every table is fully editable) */}
              <div className="space-y-6">
                {editingGroups.length === 0 ? (
                  <div className="border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-3">
                    <p className="text-slate-500 text-xs">No investigation tables present for this report.</p>
                    <button
                      type="button"
                      onClick={() => setAddTableModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add First Investigation Table</span>
                    </button>
                  </div>
                ) : (
                  editingGroups.map((group, gIdx) => {
                    const isGroupEditable = editableGroupIndices.includes(gIdx);

                    return (
                      <div key={gIdx} className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                        
                        {/* Table Header: Title, Category, and Action Buttons (Editable) */}
                        <div className="bg-slate-100 px-4 py-2.5 font-bold text-xs text-blue-900 uppercase tracking-wide flex flex-wrap justify-between items-center gap-2 border-b border-slate-200">
                          {editingTitleIndex === gIdx ? (
                            <div className="flex items-center gap-2 flex-wrap flex-1">
                              <input
                                type="text"
                                value={tempTitle}
                                onChange={(e) => setTempTitle(e.target.value)}
                                placeholder="Investigation Table Title"
                                className="px-2.5 py-1 bg-white border border-blue-400 rounded-lg text-xs font-bold text-blue-900 outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]"
                                autoFocus
                              />
                              <input
                                type="text"
                                value={tempCategory}
                                onChange={(e) => setTempCategory(e.target.value)}
                                placeholder="Category / Department"
                                className="px-2.5 py-1 bg-white border border-blue-400 rounded-lg text-xs font-bold text-blue-900 outline-none focus:ring-1 focus:ring-blue-500 w-32"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveTitle(gIdx)}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-2xs"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTitleIndex(null)}
                                className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-slate-900 text-xs font-black tracking-tight">
                                {group.testName} <span className="text-blue-700 font-bold">({group.category})</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEditTitle(gIdx, group)}
                                className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-blue-700 transition cursor-pointer"
                                title="Edit Table Title & Category"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Toggle Structure Edit Mode for this table */}
                            <button
                              type="button"
                              onClick={() => toggleGroupEditable(gIdx)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border ${
                                isGroupEditable
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                  : 'bg-white hover:bg-slate-200/70 text-slate-700 border-slate-300'
                              }`}
                              title="Toggle editing table structure (parameter names, methods, units, reference ranges)"
                            >
                              <Settings2 className="w-3 h-3" />
                              <span>{isGroupEditable ? 'Done Editing' : 'Edit Table Fields'}</span>
                            </button>

                            {/* Add Parameter Row button */}
                            <button
                              type="button"
                              onClick={() => handleAddParameter(gIdx)}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                              title="Add new parameter row to this table"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add Parameter</span>
                            </button>

                            {/* Delete Table button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteGroup(gIdx)}
                              className="p-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg transition cursor-pointer"
                              title="Delete this entire table"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Table Body */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                                <th className="py-2.5 px-3 w-2/5">Investigation Parameter</th>
                                <th className="py-2.5 px-3">Observed Value</th>
                                <th className="py-2.5 px-3">Unit</th>
                                <th className="py-2.5 px-3">Biological Reference Range</th>
                                <th className="py-2.5 px-3 text-center">Auto Flag</th>
                                {isGroupEditable && (
                                  <th className="py-2.5 px-3 text-center w-12">Action</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {group.parameters.length === 0 ? (
                                <tr>
                                  <td colSpan={isGroupEditable ? 6 : 5} className="py-4 text-center text-slate-400">
                                    No parameters in this table. Click "+ Add Parameter" above to insert one.
                                  </td>
                                </tr>
                              ) : (
                                group.parameters.map((param, pIdx) => {
                                  const isCritical = param.flag === 'CRITICAL_HIGH' || param.flag === 'CRITICAL_LOW';
                                  const isHigh = param.flag === 'HIGH';
                                  const isLow = param.flag === 'LOW';

                                  return (
                                    <tr key={param.parameterId || pIdx} className={isCritical ? 'bg-red-50/60' : isHigh || isLow ? 'bg-amber-50/40' : ''}>
                                      
                                      {/* Investigation Parameter Name & Method (Editable in Structure Mode) */}
                                      <td className="py-2.5 px-3">
                                        {isGroupEditable ? (
                                          <div className="space-y-1">
                                            <input
                                              type="text"
                                              value={param.parameterName}
                                              onChange={(e) => handleParamFieldChange(gIdx, pIdx, 'parameterName', e.target.value)}
                                              placeholder="Parameter Name"
                                              className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-bold text-slate-900 text-xs outline-none focus:border-blue-600"
                                            />
                                            <input
                                              type="text"
                                              value={param.method || ''}
                                              onChange={(e) => handleParamFieldChange(gIdx, pIdx, 'method', e.target.value)}
                                              placeholder="Method (optional, e.g. SLS Method)"
                                              className="w-full px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-500 font-mono outline-none"
                                            />
                                          </div>
                                        ) : (
                                          <div className="font-medium text-slate-900">
                                            <span>{param.parameterName}</span>
                                            {param.method && (
                                              <span className="block text-[10px] text-slate-400 font-mono">
                                                {param.method}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </td>

                                      {/* Observed Value (Always editable for fast result entry) */}
                                      <td className="py-2 px-3">
                                        <input
                                          type="text"
                                          value={param.observedValue}
                                          onChange={(e) => handleValueChange(gIdx, pIdx, e.target.value)}
                                          placeholder="Enter value"
                                          className={`w-32 px-2.5 py-1.5 rounded-lg border font-mono font-bold text-xs outline-none transition ${
                                            isCritical ? 'border-red-500 bg-red-100 text-red-900 focus:ring-2 focus:ring-red-300' :
                                            isHigh ? 'border-amber-500 bg-amber-50 text-amber-900' :
                                            isLow ? 'border-blue-500 bg-blue-50 text-blue-900' :
                                            'border-slate-300 bg-white text-slate-900 focus:border-blue-600'
                                          }`}
                                        />
                                      </td>

                                      {/* Unit (Editable in Structure Mode) */}
                                      <td className="py-2.5 px-3">
                                        {isGroupEditable ? (
                                          <input
                                            type="text"
                                            value={param.unit}
                                            onChange={(e) => handleParamFieldChange(gIdx, pIdx, 'unit', e.target.value)}
                                            placeholder="e.g. g/dL"
                                            className="w-20 px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs text-slate-700 outline-none focus:border-blue-600"
                                          />
                                        ) : (
                                          <span className="font-mono text-slate-600">{param.unit || '—'}</span>
                                        )}
                                      </td>

                                      {/* Biological Reference Range (Editable in Structure Mode) */}
                                      <td className="py-2.5 px-3">
                                        {isGroupEditable ? (
                                          <input
                                            type="text"
                                            value={param.referenceRangeText}
                                            onChange={(e) => handleParamFieldChange(gIdx, pIdx, 'referenceRangeText', e.target.value)}
                                            placeholder="e.g. 13.5 - 17.5"
                                            className="w-28 px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs text-slate-700 outline-none focus:border-blue-600"
                                          />
                                        ) : (
                                          <span className="font-mono text-slate-600">{param.referenceRangeText || '—'}</span>
                                        )}
                                      </td>

                                      {/* Auto Flag (Editable Dropdown) */}
                                      <td className="py-2.5 px-3 text-center">
                                        <div className="relative inline-flex items-center">
                                          <select
                                            value={param.flag}
                                            onChange={(e) => handleFlagChange(gIdx, pIdx, e.target.value as ResultFlag)}
                                            className={`appearance-none pl-2.5 pr-6 py-1 rounded-md text-[10px] font-bold border cursor-pointer outline-none transition shadow-2xs font-mono uppercase ${
                                              isCritical ? 'bg-red-600 text-white border-red-700 hover:bg-red-700' :
                                              isHigh ? 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200' :
                                              isLow ? 'bg-blue-100 text-blue-900 border-blue-300 hover:bg-blue-200' :
                                              param.flag === 'ABNORMAL' ? 'bg-rose-100 text-rose-900 border-rose-300 hover:bg-rose-200' :
                                              'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                                            }`}
                                            title="Click to change or override Auto Flag"
                                          >
                                            <option value="NORMAL" className="bg-white text-slate-800">NORMAL</option>
                                            <option value="LOW" className="bg-white text-blue-700 font-bold">LOW</option>
                                            <option value="HIGH" className="bg-white text-amber-700 font-bold">HIGH</option>
                                            <option value="CRITICAL_LOW" className="bg-white text-red-600 font-bold">CRITICAL LOW</option>
                                            <option value="CRITICAL_HIGH" className="bg-white text-red-600 font-bold">CRITICAL HIGH</option>
                                            <option value="ABNORMAL" className="bg-white text-rose-700 font-bold">ABNORMAL</option>
                                          </select>
                                          <ChevronDown className={`w-3 h-3 absolute right-1.5 pointer-events-none ${
                                            isCritical ? 'text-white' : 'text-slate-500'
                                          }`} />
                                        </div>
                                      </td>

                                      {/* Delete Row Action (in Structure Mode) */}
                                      {isGroupEditable && (
                                        <td className="py-2.5 px-3 text-center">
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteParameter(gIdx, pIdx)}
                                            className="p-1 text-slate-400 hover:text-red-600 rounded transition cursor-pointer"
                                            title="Delete this parameter"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </td>
                                      )}
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Bottom Row: Quick Add Parameter button */}
                        {isGroupEditable && (
                          <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleAddParameter(gIdx)}
                              className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add New Parameter Row</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Technician Clinical Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Technician Findings / Remarks</label>
                  <textarea
                    rows={3}
                    value={clinicalRemarks}
                    onChange={(e) => setClinicalRemarks(e.target.value)}
                    placeholder="e.g. Mildly hemolyzed or repeated on dilution"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Suggested Clinical Interpretation</label>
                  <textarea
                    rows={3}
                    value={interpretation}
                    onChange={(e) => setInterpretation(e.target.value)}
                    placeholder="Diagnostic interpretation for the pathologist review"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-[11px] text-slate-500">
                  {activeReport.status === 'AWAITING_VERIFICATION' ? (
                    <span className="text-purple-700 font-semibold flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-purple-600 animate-pulse" />
                      <span>Transferred to Consultant Pathologist Verification Station</span>
                    </span>
                  ) : activeReport.status === 'PUBLISHED' ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>Verified &amp; Published by Consultant Pathologist</span>
                    </span>
                  ) : (
                    <span>Sample tested &bull; Click submit to move to Pathologist Station</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> Save as Draft
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmitVerification}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" /> Submit for Pathologist Verification
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Select a report from the worklist to begin entering analyzer results.
            </div>
          )}
        </div>

      </div>

      {/* Modal: "Add New Table" Section (Master Catalog vs Custom Table) */}
      {addTableModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative border border-slate-100 my-6 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setAddTableModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl flex items-center justify-center flex-shrink-0">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Add New Investigation Table</h3>
                <p className="text-xs text-slate-500">Insert a standard catalog panel or create a custom test section</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Mode Tabs: Catalog vs Custom */}
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAddTableMode('catalog')}
                  className={`flex-1 py-1.5 text-center rounded-lg font-semibold transition cursor-pointer ${
                    addTableMode === 'catalog' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  From Master Catalog
                </button>
                <button
                  type="button"
                  onClick={() => setAddTableMode('custom')}
                  className={`flex-1 py-1.5 text-center rounded-lg font-semibold transition cursor-pointer ${
                    addTableMode === 'custom' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Create Custom Table
                </button>
              </div>

              {addTableMode === 'catalog' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Select Diagnostic Test / Panel</label>
                    <select
                      value={selectedCatalogTestId}
                      onChange={(e) => setSelectedCatalogTestId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    >
                      <option value="">-- Choose Test from Catalog --</option>
                      {tests.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.category}) &bull; {t.parameters?.length || 1} parameters
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedCatalogTestId && (() => {
                    const selectedT = tests.find(t => t.id === selectedCatalogTestId);
                    if (!selectedT) return null;
                    return (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] space-y-1">
                        <div className="font-bold text-slate-800">{selectedT.name}</div>
                        <div className="text-slate-500">Department: <span className="font-medium text-blue-700">{selectedT.category}</span></div>
                        <div className="text-slate-500">
                          Included Parameters: <span className="font-mono text-slate-700">{selectedT.parameters?.map(p => p.name).join(', ') || selectedT.name}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddTableModalOpen(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!selectedCatalogTestId}
                      onClick={handleAddNewTableFromCatalog}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                    >
                      Add Table to Report
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Table / Investigation Name *</label>
                    <input
                      type="text"
                      value={customTestName}
                      onChange={(e) => setCustomTestName(e.target.value)}
                      placeholder="e.g. Special Immunology Profile, Cardiac Biomarkers"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Department / Category</label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                    >
                      <option value="Hematology">Hematology</option>
                      <option value="Biochemistry">Biochemistry</option>
                      <option value="Clinical Pathology">Clinical Pathology</option>
                      <option value="Microbiology">Microbiology</option>
                      <option value="Serology & Immunology">Serology & Immunology</option>
                      <option value="Molecular Diagnostics">Molecular Diagnostics</option>
                      <option value="Histopathology">Histopathology</option>
                    </select>
                  </div>

                  <div className="border-t border-slate-200 pt-2 space-y-2">
                    <span className="text-[11px] font-bold text-slate-600 uppercase block">Initial Parameter (Optional)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={customParamName}
                        onChange={(e) => setCustomParamName(e.target.value)}
                        placeholder="Parameter Name"
                        className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                      />
                      <input
                        type="text"
                        value={customUnit}
                        onChange={(e) => setCustomUnit(e.target.value)}
                        placeholder="Unit (e.g. mg/dL)"
                        className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                      />
                      <input
                        type="text"
                        value={customRange}
                        onChange={(e) => setCustomRange(e.target.value)}
                        placeholder="Range (e.g. 70 - 100)"
                        className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddTableModalOpen(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!customTestName.trim()}
                      onClick={handleAddCustomTable}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                    >
                      Create Table
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
