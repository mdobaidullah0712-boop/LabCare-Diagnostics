import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { DiagnosticTest, TestParameter } from '../../types';
import { 
  FlaskConical, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Droplet, 
  Clock, 
  DollarSign, 
  Check, 
  X,
  FileSpreadsheet,
  AlertCircle,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Layers
} from 'lucide-react';

interface ParameterRow {
  id: string;
  name: string;
  observedValue: string;
  unit: string;
  referenceRange: string;
  autoFlag?: string;
}

const PRESET_TEMPLATES = {
  CBC: [
    { name: 'Hemoglobin (Hb)', observedValue: '14.2', unit: 'g/dL', referenceRange: '13.5 - 17.5' },
    { name: 'Total Leucocyte Count (TLC / WBC)', observedValue: '7200', unit: '/µL', referenceRange: '4000 - 11000' },
    { name: 'Total RBC Count', observedValue: '5.1', unit: 'mil/µL', referenceRange: '4.5 - 5.9' },
    { name: 'Platelet Count', observedValue: '2.8', unit: 'Lakh/cumm', referenceRange: '1.5 - 4.5' },
    { name: 'Erythrocyte Sedimentation Rate (ESR)', observedValue: '10', unit: 'mm/hr', referenceRange: '0 - 20' }
  ],
  LFT: [
    { name: 'Bilirubin Total', observedValue: '0.8', unit: 'mg/dL', referenceRange: '0.2 - 1.2' },
    { name: 'SGOT / AST', observedValue: '28', unit: 'U/L', referenceRange: '10 - 40' },
    { name: 'SGPT / ALT', observedValue: '32', unit: 'U/L', referenceRange: '10 - 45' },
    { name: 'Alkaline Phosphatase (ALP)', observedValue: '85', unit: 'U/L', referenceRange: '30 - 120' },
    { name: 'Total Protein', observedValue: '7.2', unit: 'g/dL', referenceRange: '6.0 - 8.3' }
  ],
  LIPID: [
    { name: 'Total Cholesterol', observedValue: '165', unit: 'mg/dL', referenceRange: '< 200' },
    { name: 'Serum Triglycerides', observedValue: '130', unit: 'mg/dL', referenceRange: '< 150' },
    { name: 'HDL Cholesterol', observedValue: '52', unit: 'mg/dL', referenceRange: '> 40' },
    { name: 'LDL Cholesterol', observedValue: '95', unit: 'mg/dL', referenceRange: '< 100' }
  ],
  KFT: [
    { name: 'Blood Urea', observedValue: '24', unit: 'mg/dL', referenceRange: '15 - 45' },
    { name: 'Serum Creatinine', observedValue: '0.9', unit: 'mg/dL', referenceRange: '0.6 - 1.2' },
    { name: 'Uric Acid', observedValue: '5.2', unit: 'mg/dL', referenceRange: '3.5 - 7.2' }
  ],
  DIABETES: [
    { name: 'Fasting Blood Sugar (FBS)', observedValue: '92', unit: 'mg/dL', referenceRange: '70 - 100' },
    { name: 'Post Prandial Blood Sugar (PPBS)', observedValue: '125', unit: 'mg/dL', referenceRange: '70 - 140' },
    { name: 'HbA1c (Glycated Hemoglobin)', observedValue: '5.4', unit: '%', referenceRange: '4.0 - 5.6' }
  ]
};

export const computeAutoFlag = (observedValue?: string, rangeText?: string): 'NORMAL' | 'HIGH' | 'LOW' | 'CRITICAL HIGH' | 'CRITICAL LOW' => {
  if (!observedValue || !observedValue.trim()) return 'NORMAL';
  const val = parseFloat(observedValue.trim());
  if (isNaN(val)) {
    const lower = observedValue.toLowerCase();
    if (lower.includes('positive') || lower.includes('reactive') || lower.includes('detected')) return 'HIGH';
    return 'NORMAL';
  }

  if (!rangeText || !rangeText.trim()) return 'NORMAL';

  // 1. Min - Max range (e.g. "13.5 - 17.5" or "10 - 20")
  const rangeMatch = rangeText.match(/([\d\.]+)\s*-\s*([\d\.]+)/);
  if (rangeMatch) {
    const min = parseFloat(rangeMatch[1]);
    const max = parseFloat(rangeMatch[2]);
    if (!isNaN(min) && !isNaN(max)) {
      if (val < min * 0.6) return 'CRITICAL LOW';
      if (val < min) return 'LOW';
      if (val > max * 1.5) return 'CRITICAL HIGH';
      if (val > max) return 'HIGH';
      return 'NORMAL';
    }
  }

  // 2. "< Max" range (e.g. "< 200", "<= 150")
  const lessMatch = rangeText.match(/<\s*=?\s*([\d\.]+)/);
  if (lessMatch) {
    const max = parseFloat(lessMatch[1]);
    if (!isNaN(max)) {
      if (val > max * 1.5) return 'CRITICAL HIGH';
      if (val > max) return 'HIGH';
      return 'NORMAL';
    }
  }

  // 3. "> Min" range (e.g. "> 40", ">= 50")
  const greaterMatch = rangeText.match(/>\s*=?\s*([\d\.]+)/);
  if (greaterMatch) {
    const min = parseFloat(greaterMatch[1]);
    if (!isNaN(min)) {
      if (val < min * 0.6) return 'CRITICAL LOW';
      if (val < min) return 'LOW';
      return 'NORMAL';
    }
  }

  return 'NORMAL';
};

export const getAutoFlagBadgeClass = (flag: string) => {
  switch (flag) {
    case 'CRITICAL HIGH':
    case 'CRITICAL LOW':
      return 'bg-red-100 text-red-800 border-red-300 font-bold animate-pulse';
    case 'HIGH':
      return 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
    case 'LOW':
      return 'bg-sky-100 text-sky-800 border-sky-300 font-bold';
    case 'NORMAL':
    default:
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold';
  }
};

export const getParamRangeText = (p: TestParameter): string => {
  if (p.referenceRangeText) return p.referenceRangeText;
  if (p.referenceRanges && p.referenceRanges.length > 0) {
    const r = p.referenceRanges[0];
    if (r.textRange) return r.textRange;
    if (r.normalMin !== undefined && r.normalMax !== undefined) {
      return `${r.normalMin} - ${r.normalMax}`;
    }
  }
  return '0 - 100';
};

export const getParamObservedValue = (p: TestParameter): string => {
  if (p.observedValue !== undefined && p.observedValue !== '') return p.observedValue;
  if (p.defaultValue !== undefined && p.defaultValue !== '') return p.defaultValue;
  if (p.referenceRanges && p.referenceRanges.length > 0) {
    const r = p.referenceRanges[0];
    if (r.normalMin !== undefined && r.normalMax !== undefined) {
      const mid = (r.normalMin + r.normalMax) / 2;
      return Number.isInteger(mid) ? mid.toString() : mid.toFixed(1);
    }
  }
  return '';
};

export const TestCatalogManagement: React.FC = () => {
  const { tests, addTest, updateTest, deleteTest, refreshData } = useLab();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<DiagnosticTest | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedTestIds, setExpandedTestIds] = useState<Set<string>>(new Set());

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DiagnosticTest['category']>('Hematology');
  const [department, setDepartment] = useState('Pathology');
  const [sampleType, setSampleType] = useState<DiagnosticTest['sampleType']>('EDTA Blood');
  const [containerType, setContainerType] = useState<DiagnosticTest['containerType']>('Purple EDTA');
  const [sampleVolume, setSampleVolume] = useState('2.0 mL');
  const [collectionInstructions, setCollectionInstructions] = useState('');
  const [fastingRequired, setFastingRequired] = useState(false);
  const [processingTimeMinutes, setProcessingTimeMinutes] = useState(60);
  const [price, setPrice] = useState(450);

  // Investigation Parameters Table State
  const [parameters, setParameters] = useState<ParameterRow[]>([
    {
      id: 'PRM-INIT-1',
      name: 'Primary Parameter',
      observedValue: '14.0',
      unit: 'mg/dL',
      referenceRange: '10.0 - 20.0'
    }
  ]);

  const categories = ['ALL', ...Array.from(new Set(tests.map(t => t.category)))];

  const filteredTests = tests.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const toggleExpandTest = (testId: string) => {
    setExpandedTestIds(prev => {
      const next = new Set(prev);
      if (next.has(testId)) {
        next.delete(testId);
      } else {
        next.add(testId);
      }
      return next;
    });
  };

  const handleOpenAddModal = () => {
    setEditingTest(null);
    setCode(`TEST-${(tests.length + 1).toString().padStart(3, '0')}`);
    setName('');
    setCategory('Biochemistry');
    setDepartment('Biochemistry');
    setSampleType('Serum');
    setContainerType('Gold SST');
    setSampleVolume('2.5 mL');
    setCollectionInstructions('Centrifuge promptly. Keep serum cold.');
    setFastingRequired(false);
    setProcessingTimeMinutes(60);
    setPrice(500);
    setParameters([
      {
        id: `PRM-${Date.now()}-1`,
        name: 'Primary Parameter',
        observedValue: '14.0',
        unit: 'mg/dL',
        referenceRange: '10.0 - 20.0'
      }
    ]);
    setModalOpen(true);
  };

  const handleOpenEditModal = (t: DiagnosticTest) => {
    setEditingTest(t);
    setCode(t.code);
    setName(t.name);
    setCategory(t.category);
    setDepartment(t.department);
    setSampleType(t.sampleType);
    setContainerType(t.containerType);
    setSampleVolume(t.sampleVolume);
    setCollectionInstructions(t.collectionInstructions);
    setFastingRequired(t.fastingRequired);
    setProcessingTimeMinutes(t.processingTimeMinutes);
    setPrice(t.price);

    if (t.parameters && t.parameters.length > 0) {
      setParameters(
        t.parameters.map((p, idx) => ({
          id: p.id || `PRM-${Date.now()}-${idx + 1}`,
          name: p.name,
          observedValue: getParamObservedValue(p),
          unit: p.unit || '',
          referenceRange: getParamRangeText(p),
          autoFlag: p.autoFlag
        }))
      );
    } else {
      setParameters([
        {
          id: `PRM-${Date.now()}-1`,
          name: t.name,
          observedValue: '',
          unit: 'units',
          referenceRange: '0 - 100'
        }
      ]);
    }

    setModalOpen(true);
  };

  const handleAddParameterRow = () => {
    const newRow: ParameterRow = {
      id: `PRM-${Date.now()}-${parameters.length + 1}`,
      name: '',
      observedValue: '',
      unit: '',
      referenceRange: ''
    };
    setParameters(prev => [...prev, newRow]);
  };

  const handleRemoveParameterRow = (index: number) => {
    if (parameters.length <= 1) return;
    setParameters(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleParameterChange = (index: number, field: keyof ParameterRow, value: string) => {
    setParameters(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleLoadPreset = (key: keyof typeof PRESET_TEMPLATES) => {
    const template = PRESET_TEMPLATES[key];
    if (!template) return;
    setParameters(
      template.map((item, idx) => ({
        id: `PRM-${Date.now()}-${idx + 1}`,
        name: item.name,
        observedValue: item.observedValue,
        unit: item.unit,
        referenceRange: item.referenceRange
      }))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;

    const mappedParameters: TestParameter[] = (parameters.length > 0 ? parameters : [
      {
        id: `PRM-${Date.now()}-1`,
        name: name || 'Parameter 1',
        observedValue: '10.0',
        unit: 'units',
        referenceRange: '0 - 100'
      }
    ]).map((p, idx) => {
      let normalMin: number | undefined = undefined;
      let normalMax: number | undefined = undefined;
      const match = p.referenceRange.match(/([\d\.]+)\s*-\s*([\d\.]+)/);
      if (match) {
        normalMin = parseFloat(match[1]);
        normalMax = parseFloat(match[2]);
      }
      const flag = p.autoFlag || computeAutoFlag(p.observedValue, p.referenceRange);

      return {
        id: p.id || `PRM-${Date.now()}-${idx + 1}`,
        name: p.name.trim() || `Parameter ${idx + 1}`,
        code: (p.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || `P${idx + 1}`).toUpperCase(),
        unit: p.unit.trim(),
        inputType: (normalMin !== undefined && normalMax !== undefined) ? 'numeric' : 'text',
        defaultValue: p.observedValue.trim(),
        observedValue: p.observedValue.trim(),
        referenceRangeText: p.referenceRange.trim(),
        autoFlag: flag,
        referenceRanges: [
          {
            id: `RR-${idx + 1}`,
            gender: 'ALL',
            minAgeYears: 0,
            maxAgeYears: 120,
            normalMin: normalMin ?? 0,
            normalMax: normalMax ?? 100,
            textRange: p.referenceRange.trim(),
            unit: p.unit.trim()
          }
        ]
      };
    });

    if (editingTest) {
      updateTest(editingTest.id, {
        code,
        name,
        category,
        department,
        sampleType,
        containerType,
        sampleVolume,
        collectionInstructions,
        fastingRequired,
        processingTimeMinutes: Number(processingTimeMinutes),
        price: Number(price),
        parameters: mappedParameters
      });
    } else {
      addTest({
        code,
        name,
        category,
        department,
        sampleType,
        containerType,
        sampleVolume,
        collectionInstructions,
        fastingRequired,
        processingTimeMinutes: Number(processingTimeMinutes),
        price: Number(price),
        discountEligible: true,
        active: true,
        parameters: mappedParameters
      });
    }

    setModalOpen(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Diagnostic Investigation Master
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Diagnostic Test & Investigation Catalog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Total active tests: <strong>{tests.length}</strong>
          </p>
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
            title="Refresh Tests Catalog"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Diagnostic Test</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search test name or code..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs font-semibold">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                selectedCategory === cat ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tests Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Test Code</th>
                <th className="py-3 px-4">Investigation Name</th>
                <th className="py-3 px-4">Category & Dept</th>
                <th className="py-3 px-4">Specimen & Tube</th>
                <th className="py-3 px-4">Fasting / TAT</th>
                <th className="py-3 px-4 text-right">Standard Price</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTests.map((test) => {
                const isExpanded = expandedTestIds.has(test.id);
                return (
                  <React.Fragment key={test.id}>
                    <tr className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">
                        {test.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <span className="font-bold text-slate-900 block">{test.name}</span>
                            <span className="text-[10px] text-slate-400">
                              {test.parameters?.length || 0} Clinical Parameters
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleExpandTest(test.id)}
                            className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md border transition ${
                              isExpanded
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                            }`}
                            title="View / Hide Investigation Parameter Table"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'Hide Table' : 'View Table'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                          {test.category}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          {test.department}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-slate-800 font-medium block">{test.sampleType}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{test.containerType}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-semibold block ${test.fastingRequired ? 'text-amber-700' : 'text-slate-500'}`}>
                          {test.fastingRequired ? '10-12h Fasting' : 'Non-fasting'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          TAT: {test.processingTimeMinutes}m
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ₹{test.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(test)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition"
                            title="Edit Test & Investigation Parameters"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete test ${test.name}?`)) {
                                deleteTest(test.id);
                              }
                            }}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                            title="Delete Test"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable Investigation Parameter Table */}
                    {isExpanded && (
                      <tr className="bg-slate-50/80 border-b border-slate-200">
                        <td colSpan={8} className="p-3 sm:p-5">
                          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                              <div className="flex items-center gap-2">
                                <FlaskConical className="w-4 h-4 text-blue-600" />
                                <span className="font-bold text-slate-800 text-xs">
                                  {test.name} ({test.code}) — Parameter Catalog & Reference Master
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 font-mono">
                                Total {test.parameters?.length || 0} parameter(s) configured
                              </span>
                            </div>

                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                                  <tr>
                                    <th className="py-2.5 px-3">Investigation Parameter</th>
                                    <th className="py-2.5 px-3">Observed Value</th>
                                    <th className="py-2.5 px-3">Unit</th>
                                    <th className="py-2.5 px-3">Biological Reference Range</th>
                                    <th className="py-2.5 px-3 text-center">Auto Flag</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {(!test.parameters || test.parameters.length === 0) ? (
                                    <tr>
                                      <td colSpan={5} className="py-4 text-center text-slate-400">
                                        No parameters defined for this investigation yet.
                                      </td>
                                    </tr>
                                  ) : (
                                    test.parameters.map((p, pIdx) => {
                                      const rangeText = getParamRangeText(p);
                                      const obsVal = getParamObservedValue(p);
                                      const flag = computeAutoFlag(obsVal, rangeText);
                                      return (
                                        <tr key={p.id || pIdx} className="hover:bg-slate-50/70 transition">
                                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                                            {p.name}
                                          </td>
                                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                            {obsVal || '—'}
                                          </td>
                                          <td className="py-2.5 px-3 font-mono text-slate-600">
                                            {p.unit || '—'}
                                          </td>
                                          <td className="py-2.5 px-3 font-mono text-slate-600">
                                            {rangeText || '—'}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold border ${getAutoFlagBadgeClass(flag)}`}>
                                              {flag}
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Test Modal with Investigation Parameter Table */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-5 sm:p-7 relative border border-slate-100 my-6 max-h-[92vh] flex flex-col">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTest ? 'Edit Diagnostic Investigation' : 'Add New Diagnostic Test'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure specimen requirements, pricing, turnaround parameters, and clinical investigation parameter reference intervals.
              </p>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto pr-1 space-y-5 text-xs">
              {/* Primary Test Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/60 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Test Code *</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Standard Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Investigation Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Serum Ferritin / Lipid Profile / Complete Blood Count"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                  >
                    <option value="Hematology">Hematology</option>
                    <option value="Biochemistry">Biochemistry</option>
                    <option value="Clinical Pathology">Clinical Pathology</option>
                    <option value="Microbiology">Microbiology</option>
                    <option value="Serology & Immunology">Serology & Immunology</option>
                    <option value="Hormones & Endocrine">Hormones & Endocrine</option>
                    <option value="Urine Examination">Urine Examination</option>
                    <option value="Diabetes Profile">Diabetes Profile</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sample Specimen *</label>
                  <select
                    value={sampleType}
                    onChange={(e) => setSampleType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                  >
                    <option value="EDTA Blood">EDTA Whole Blood</option>
                    <option value="Serum">Serum</option>
                    <option value="Plasma">Plasma</option>
                    <option value="Urine">Urine</option>
                    <option value="Stool">Stool</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Container / Vacutainer</label>
                  <select
                    value={containerType}
                    onChange={(e) => setContainerType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                  >
                    <option value="Purple EDTA">Purple EDTA</option>
                    <option value="Gold SST">Gold SST Gel</option>
                    <option value="Red Plain">Red Plain</option>
                    <option value="Grey Fluoride">Grey Fluoride</option>
                    <option value="Sterile Urine Container">Sterile Urine Cup</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Processing TAT (Mins)</label>
                  <input
                    type="number"
                    value={processingTimeMinutes}
                    onChange={(e) => setProcessingTimeMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="fastingCheck"
                    checked={fastingRequired}
                    onChange={(e) => setFastingRequired(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <label htmlFor="fastingCheck" className="text-slate-700 font-semibold cursor-pointer">
                    Fasting Required (10-12 hours overnight fasting mandatory for patient)
                  </label>
                </div>
              </div>

              {/* Investigation Parameter Table Section */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-blue-50/70 p-3.5 rounded-xl border border-blue-200/80">
                  <div>
                    <h4 className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-blue-600" />
                      Investigation Parameters & Biological Reference Master
                    </h4>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      Configure measurable parameters, observed values, measurement units, reference intervals, and real-time auto flag computation.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={handleAddParameterRow}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Parameter</span>
                    </button>
                  </div>
                </div>

                {/* Quick Presets Bar */}
                <div className="flex items-center gap-1.5 flex-wrap bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1 text-[11px] mr-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    Quick Presets:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('CBC')}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition"
                  >
                    CBC Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('LFT')}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition"
                  >
                    LFT Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('LIPID')}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition"
                  >
                    Lipid Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('KFT')}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition"
                  >
                    KFT Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('DIABETES')}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition"
                  >
                    Diabetes Profile
                  </button>
                </div>

                {/* The Required 5-Column Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10 shadow-xs">
                        <tr>
                          <th className="py-2.5 px-3 min-w-[200px]">Investigation Parameter</th>
                          <th className="py-2.5 px-3 min-w-[120px]">Observed Value</th>
                          <th className="py-2.5 px-3 min-w-[100px]">Unit</th>
                          <th className="py-2.5 px-3 min-w-[180px]">Biological Reference Range</th>
                          <th className="py-2.5 px-3 text-center min-w-[120px]">Auto Flag</th>
                          <th className="py-2.5 px-2 text-center w-12">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parameters.map((param, idx) => {
                          const flag = param.autoFlag || computeAutoFlag(param.observedValue, param.referenceRange);
                          return (
                            <tr key={param.id || idx} className="hover:bg-slate-50/80 transition">
                              {/* 1. Investigation Parameter */}
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  required
                                  value={param.name}
                                  onChange={(e) => handleParameterChange(idx, 'name', e.target.value)}
                                  placeholder="e.g. Hemoglobin / Creatinine"
                                  className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:border-blue-600 outline-none transition"
                                />
                              </td>

                              {/* 2. Observed Value */}
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  value={param.observedValue}
                                  onChange={(e) => handleParameterChange(idx, 'observedValue', e.target.value)}
                                  placeholder="e.g. 14.5"
                                  className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:border-blue-600 outline-none transition"
                                />
                              </td>

                              {/* 3. Unit */}
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  value={param.unit}
                                  onChange={(e) => handleParameterChange(idx, 'unit', e.target.value)}
                                  placeholder="e.g. g/dL, mg/dL"
                                  className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-700 focus:border-blue-600 outline-none transition"
                                />
                              </td>

                              {/* 4. Biological Reference Range */}
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  value={param.referenceRange}
                                  onChange={(e) => handleParameterChange(idx, 'referenceRange', e.target.value)}
                                  placeholder="e.g. 13.5 - 17.5 / < 200"
                                  className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-700 focus:border-blue-600 outline-none transition"
                                />
                              </td>

                              {/* 5. Auto Flag (Editable Dropdown) */}
                              <td className="py-2 px-3 text-center whitespace-nowrap">
                                <div className="relative inline-flex items-center">
                                  <select
                                    value={flag}
                                    onChange={(e) => handleParameterChange(idx, 'autoFlag', e.target.value)}
                                    className={`appearance-none pl-2.5 pr-6 py-1 rounded-md text-[11px] font-bold border cursor-pointer outline-none transition font-mono ${getAutoFlagBadgeClass(flag)}`}
                                    title="Click to edit or override Auto Flag"
                                  >
                                    <option value="NORMAL" className="bg-white text-slate-800">NORMAL</option>
                                    <option value="LOW" className="bg-white text-blue-700 font-bold">LOW</option>
                                    <option value="HIGH" className="bg-white text-amber-700 font-bold">HIGH</option>
                                    <option value="CRITICAL LOW" className="bg-white text-red-600 font-bold">CRITICAL LOW</option>
                                    <option value="CRITICAL HIGH" className="bg-white text-red-600 font-bold">CRITICAL HIGH</option>
                                  </select>
                                  <ChevronDown className="w-3 h-3 absolute right-1.5 pointer-events-none text-slate-500" />
                                </div>
                              </td>

                              {/* Action: Delete Row */}
                              <td className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveParameterRow(idx)}
                                  disabled={parameters.length <= 1}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed"
                                  title={parameters.length <= 1 ? "At least one parameter is required" : "Delete parameter row"}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                  <span>
                    Auto Flag updates automatically based on <strong>Observed Value</strong> vs <strong>Biological Reference Range</strong>.
                  </span>
                  <span className="font-medium text-slate-700">
                    Total Parameters: <strong>{parameters.length}</strong>
                  </span>
                </div>
              </div>

              {/* Modal Footer Controls */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl text-slate-700 font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  {editingTest ? 'Update Investigation' : 'Save Investigation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
