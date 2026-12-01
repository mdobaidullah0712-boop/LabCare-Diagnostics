import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { TestPackage } from '../../types';
import { 
  Package, 
  Plus, 
  Edit2, 
  Search, 
  Sparkles, 
  Check, 
  X, 
  Tag, 
  RotateCw,
  Printer,
  Trash2,
  Power,
  Receipt,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { printIsolatedContent } from '../../utils/printUtils';
import { generatePackageA4Html, generatePackageThermal88mmHtml } from '../../utils/printTemplates';

export const PackageManagement: React.FC = () => {
  const { packages, tests, addPackage, updatePackage, deletePackage, settings, refreshData } = useLab();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<TestPackage | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');

  // Master Service Level Enable / Disable State
  const [isServiceEnabled, setIsServiceEnabled] = useState<boolean>(() => {
    return localStorage.getItem('ldms_packages_service_enabled') !== 'false';
  });

  // Delete & Print Modals State
  const [deletingPackage, setDeletingPackage] = useState<TestPackage | null>(null);
  const [printModalPackage, setPrintModalPackage] = useState<TestPackage | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [packagePrice, setPackagePrice] = useState(1499);
  const [idealFor, setIdealFor] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formTestSearch, setFormTestSearch] = useState('');

  // Calculate actual sum of selected tests
  const calculatedActualSum = selectedTestIds.reduce((sum, tId) => {
    const t = tests.find(item => item.id === tId);
    return sum + (t ? t.price : 0);
  }, 0);

  const discountPercent = calculatedActualSum > 0 
    ? Math.max(0, ((calculatedActualSum - packagePrice) / calculatedActualSum) * 100)
    : 0;

  const handleOpenAdd = () => {
    setEditingPackage(null);
    setName('');
    setCode(`PKG-${(packages.length + 1).toString().padStart(3, '0')}`);
    setDescription('');
    setSelectedTestIds(['TEST-CBC', 'TEST-LFT']);
    setPackagePrice(999);
    setIdealFor('Adult routine wellness check');
    setIsActive(true);
    setFormTestSearch('');
    setModalOpen(true);
  };

  const handleOpenEdit = (p: TestPackage) => {
    setEditingPackage(p);
    setName(p.name);
    setCode(p.code);
    setDescription(p.description);
    setSelectedTestIds(p.includedTestIds);
    setPackagePrice(p.packagePrice);
    setIdealFor(p.idealFor || '');
    setIsActive(p.active !== false);
    setFormTestSearch('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || selectedTestIds.length === 0) return;

    if (editingPackage) {
      updatePackage(editingPackage.id, {
        name,
        code,
        description,
        includedTestIds: selectedTestIds,
        totalActualPrice: calculatedActualSum,
        packagePrice: Number(packagePrice),
        discountPercent: Number(discountPercent.toFixed(1)),
        active: isActive,
        idealFor
      });
    } else {
      addPackage({
        name,
        code,
        description,
        includedTestIds: selectedTestIds,
        totalActualPrice: calculatedActualSum,
        packagePrice: Number(packagePrice),
        discountPercent: Number(discountPercent.toFixed(1)),
        active: isActive,
        idealFor
      });
    }

    setModalOpen(false);
  };

  const toggleTestSelection = (tId: string) => {
    setSelectedTestIds(prev =>
      prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]
    );
  };

  // Master Service Toggle
  const handleToggleService = () => {
    const nextState = !isServiceEnabled;
    setIsServiceEnabled(nextState);
    localStorage.setItem('ldms_packages_service_enabled', String(nextState));
  };

  // Bulk enable / disable all packages
  const handleSetAllPackagesActive = (active: boolean) => {
    packages.forEach(pkg => {
      updatePackage(pkg.id, { active });
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingPackage) return;
    deletePackage(deletingPackage.id);
    setDeletingPackage(null);
  };

  // Filtered packages for display
  const filteredPackages = useMemo(() => {
    return packages.filter(p => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.idealFor && p.idealFor.toLowerCase().includes(q))
      );

      const matchesStatus = 
        filterActive === 'ALL' ? true :
        filterActive === 'ACTIVE' ? p.active : !p.active;

      return matchesSearch && matchesStatus;
    });
  }, [packages, searchQuery, filterActive]);

  // Filtered tests in form multi-select
  const filteredFormTests = useMemo(() => {
    const q = formTestSearch.toLowerCase().trim();
    if (!q) return tests;
    return tests.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  }, [tests, formTestSearch]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Diagnostic Health Packages
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Preventive Health Checkup Packages
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Master Service Level Enable / Disable Toggle */}
          <button
            type="button"
            onClick={handleToggleService}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              isServiceEnabled 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100' 
                : 'bg-red-50 text-red-800 border-red-300 hover:bg-red-100'
            }`}
            title="Toggle Preventive Health Checkup Packages service globally"
          >
            <Power className={`w-3.5 h-3.5 ${isServiceEnabled ? 'text-emerald-600' : 'text-red-600'}`} />
            <span>Service: {isServiceEnabled ? 'Active & Enabled' : 'Service Disabled'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Health Packages"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Health Package</span>
          </button>
        </div>
      </div>

      {/* Global Service Disabled Warning Banner */}
      {!isServiceEnabled && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-between text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <div>
              <strong className="block font-bold">Preventive Health Checkup Packages Service is Disabled</strong>
              <span>Health packages are currently unavailable across walk-in billing and patient appointment scheduling.</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleService}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs transition cursor-pointer"
          >
            Re-Enable Service
          </button>
        </div>
      )}

      {/* Search Bar & Quick Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search package name, code (e.g. PKG-001), or description..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/70 transition"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1 text-xs font-semibold">
            {(['ALL', 'ACTIVE', 'DISABLED'] as const).map(st => (
              <button
                key={st}
                onClick={() => setFilterActive(st)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  filterActive === st ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 pl-2 border-l border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => handleSetAllPackagesActive(true)}
              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded font-semibold border border-emerald-200 transition"
              title="Enable all packages"
            >
              Enable All
            </button>
            <button
              type="button"
              onClick={() => handleSetAllPackagesActive(false)}
              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded font-semibold border border-slate-200 transition"
              title="Disable all packages"
            >
              Disable All
            </button>
          </div>
        </div>
      </div>

      {/* Package Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPackages.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
            No health checkup packages found matching your filter or search query.
          </div>
        ) : (
          filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className={`bg-white rounded-2xl border p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between ${
                pkg.active ? 'border-slate-200' : 'border-slate-300 bg-slate-50/70 opacity-90'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {pkg.code}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                      pkg.active 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {pkg.active ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                      <span>{pkg.active ? 'Active' : 'Disabled'}</span>
                    </span>
                  </div>

                  {pkg.discountPercent > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Save {pkg.discountPercent}%
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {pkg.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                  {pkg.description}
                </p>

                {pkg.idealFor && (
                  <div className="text-[11px] text-teal-700 font-medium mt-2">
                    ✓ Ideal for: {pkg.idealFor}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Included Tests ({pkg.includedTestIds.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {pkg.includedTestIds.map((tId) => {
                      const t = tests.find(item => item.id === tId);
                      return (
                        <span key={tId} className="text-[11px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded border border-blue-100">
                          {t ? t.name : tId}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Card Footer: Pricing on left; Enable/Disable, Print, Edit, Delete on right */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-400 line-through">
                    ₹{pkg.totalActualPrice}
                  </span>
                  <div className="text-2xl font-extrabold text-blue-900 leading-tight">
                    ₹{pkg.packagePrice}
                  </div>
                </div>

                {/* Operational Action Group: Enable/Disable, Print, Edit, Delete */}
                <div className="flex items-center gap-1.5">
                  {/* Individual Enable / Disable Toggle */}
                  <button
                    type="button"
                    onClick={() => updatePackage(pkg.id, { active: !pkg.active })}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition border cursor-pointer ${
                      pkg.active 
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300' 
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                    title={pkg.active ? 'Disable this package' : 'Enable this package'}
                  >
                    <Power className={`w-3.5 h-3.5 ${pkg.active ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span className="hidden sm:inline">{pkg.active ? 'Active' : 'Disabled'}</span>
                  </button>

                  {/* Print Package Flyer / Quotation */}
                  <button
                    type="button"
                    onClick={() => setPrintModalPackage(pkg)}
                    className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl border border-purple-200 transition cursor-pointer"
                    title="Print Package Brochure & Quotation (A4 / 88mm Thermal)"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  {/* Edit Package */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(pkg)}
                    className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl border border-amber-200 transition cursor-pointer"
                    title="Edit Package Profile"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {/* Delete Package */}
                  <button
                    type="button"
                    onClick={() => setDeletingPackage(pkg)}
                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl border border-red-200 transition cursor-pointer"
                    title="Delete Package"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Package Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 sm:p-7 relative border border-slate-100 my-8 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-900 mb-0.5">
              {editingPackage ? 'Edit Package Profile' : 'Create New Diagnostic Package'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Bundle multiple investigations into an affordable, attractive package.
            </p>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Package Code *</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Package Bundle Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={packagePrice}
                    onChange={(e) => setPackagePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-blue-900"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Package Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Master Executive Health Checkup"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Ideal For / Target Demographic</label>
                  <input
                    type="text"
                    value={idealFor}
                    onChange={(e) => setIdealFor(e.target.value)}
                    placeholder="e.g. Annual full body wellness check, corporate employees, diabetics"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Package Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief summary of organ systems covered"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Included Tests Multi-Select with Search & Clear */}
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">
                      Select Included Investigations ({selectedTestIds.length} selected) *
                    </label>
                    <span className="text-[10px] text-blue-700 font-bold">
                      Subtotal: ₹{calculatedActualSum}
                    </span>
                  </div>

                  {/* Test search with cross sign */}
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={formTestSearch}
                      onChange={(e) => setFormTestSearch(e.target.value)}
                      placeholder="Search tests by name, code, or category..."
                      className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
                    />
                    {formTestSearch && (
                      <button
                        type="button"
                        onClick={() => setFormTestSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50/50">
                    {filteredFormTests.length === 0 ? (
                      <div className="py-3 text-center text-slate-400 text-[11px]">
                        No diagnostic tests found matching "{formTestSearch}".
                      </div>
                    ) : (
                      filteredFormTests.map((t) => {
                        const isSelected = selectedTestIds.includes(t.id);
                        return (
                          <div
                            key={t.id}
                            onClick={() => toggleTestSelection(t.id)}
                            className={`p-2 rounded-lg cursor-pointer flex items-center justify-between transition ${
                              isSelected ? 'bg-blue-600 text-white font-semibold' : 'bg-white hover:bg-slate-100 text-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] opacity-75">{t.code}</span>
                              <span>{t.name}</span>
                            </div>
                            <span className="font-mono">₹{t.price}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Pricing & Savings calculation breakdown */}
                <div className="col-span-2 p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">Individual Tests Subtotal:</span>{' '}
                    <strong className="font-mono text-slate-800">₹{calculatedActualSum}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Calculated Discount:</span>{' '}
                    <strong className="font-mono text-emerald-700">{discountPercent.toFixed(1)}% OFF</strong>
                  </div>
                </div>

                {/* Active Checkbox in Form */}
                <div className="col-span-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Package Active & Available for Booking</span>
                  </label>
                </div>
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
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPackage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-100">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Delete Health Package?</h4>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to permanently delete package <strong className="text-slate-800 font-mono">{deletingPackage.code}</strong> ({deletingPackage.name})?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingPackage(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Package Flyer Modal */}
      {printModalPackage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Print Package Brochure ({printModalPackage.code})
                </h3>
              </div>
              <button
                onClick={() => setPrintModalPackage(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Package:</span>
                <strong className="text-slate-800">{printModalPackage.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Price:</span>
                <span className="font-mono font-bold text-blue-700">₹{printModalPackage.packagePrice} (Save {printModalPackage.discountPercent}%)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tests Included:</span>
                <span className="text-slate-800">{printModalPackage.includedTestIds.length} investigations</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  printIsolatedContent(
                    generatePackageA4Html(printModalPackage, settings, tests),
                    { title: `${printModalPackage.code} - Health Package Brochure` }
                  );
                  setPrintModalPackage(null);
                }}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print A4 Package Brochure (Only this area)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  printIsolatedContent(
                    generatePackageThermal88mmHtml(printModalPackage, settings, tests),
                    { isThermal: true, title: `${printModalPackage.code} - Thermal Slip` }
                  );
                  setPrintModalPackage(null);
                }}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-teal-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer font-mono border border-slate-700"
              >
                <Receipt className="w-4 h-4 text-teal-400" />
                <span>88mm Thermal POS Slip</span>
              </button>

              <button
                type="button"
                onClick={() => setPrintModalPackage(null)}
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
