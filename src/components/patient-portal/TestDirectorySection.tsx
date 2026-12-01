import React, { useState } from 'react';
import { DiagnosticTest, TestPackage, LabSettings } from '../../types';
import { Search, Clock, Droplet, ShieldCheck, Check, Sparkles, Filter } from 'lucide-react';

interface Props {
  tests: DiagnosticTest[];
  packages: TestPackage[];
  settings: LabSettings;
  onBookHomeCollection: (testOrPkgName: string) => void;
}

export const TestDirectorySection: React.FC<Props> = ({
  tests,
  packages,
  settings,
  onBookHomeCollection
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'PACKAGES' | 'TESTS'>('PACKAGES');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const filteredPackages = packages.filter(pkg => 
    pkg.active && (
      pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pkg.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const categories = ['ALL', ...Array.from(new Set(tests.map(t => t.category)))];

  const filteredTests = tests.filter(test => {
    const matchesSearch = test.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          test.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || test.category === selectedCategory;
    return test.active && matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      
      {/* Title & Description */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
          Transparent Pricing & NABL Quality
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-3">
          Diagnostic Investigation & Health Checkup Catalog
        </h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          Explore our wide range of clinical pathology, biochemistry, hematology, and preventive health packages. Free home sample collection available across city limits.
        </p>

        {/* Search Bar */}
        <div className="mt-6 relative max-w-xl mx-auto">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by test name (e.g. CBC, Thyroid, Full Body, Lipid, HbA1c)..."
            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-300 rounded-2xl shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-800"
          />
        </div>

        {/* Tab switch */}
        <div className="flex justify-center mt-6">
          <div className="bg-slate-100 p-1 rounded-xl inline-flex text-xs font-semibold">
            <button
              onClick={() => setActiveTab('PACKAGES')}
              className={`px-5 py-2 rounded-lg transition ${
                activeTab === 'PACKAGES' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Popular Health Packages ({packages.length})
            </button>
            <button
              onClick={() => setActiveTab('TESTS')}
              className={`px-5 py-2 rounded-lg transition ${
                activeTab === 'TESTS' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Individual Tests Catalog ({tests.length})
            </button>
          </div>
        </div>
      </div>

      {/* Packages Tab */}
      {activeTab === 'PACKAGES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group"
            >
              <div className="p-6">
                <div className="flex justify-between items-start gap-2 mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                    Health Package
                  </span>
                  {pkg.discountPercent > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      Save {pkg.discountPercent.toFixed(0)}%
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                  {pkg.name}
                </h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {pkg.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 text-[11px] text-teal-800 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                    Includes {pkg.includedTestIds.length} investigations
                  </div>
                  {pkg.idealFor && (
                    <p className="text-[11px] text-slate-500">
                      <strong>Recommended for:</strong> {pkg.idealFor}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-6 pt-0 mt-auto">
                <div className="flex items-baseline justify-between mb-4">
                  <div>
                    <span className="text-xs text-slate-400 line-through">
                      ₹{pkg.totalActualPrice}
                    </span>
                    <div className="text-2xl font-extrabold text-blue-900">
                      ₹{pkg.packagePrice}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">All taxes incl.</span>
                </div>

                <button
                  onClick={() => onBookHomeCollection(pkg.name)}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                >
                  Book Home Collection
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Individual Tests Tab */}
      {activeTab === 'TESTS' && (
        <div>
          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
            <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  selectedCategory === cat 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTests.map((test) => (
              <div
                key={test.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {test.code}
                    </span>
                    <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                      {test.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {test.name}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Droplet className="w-3.5 h-3.5 text-red-500" />
                      <span>{test.sampleType}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>TAT: {test.processingTimeMinutes} mins</span>
                    </div>
                    <div className="col-span-2 text-slate-500">
                      Fasting: <strong className={test.fastingRequired ? 'text-amber-700' : 'text-slate-700'}>
                        {test.fastingRequired ? '10-12 hrs fasting required' : 'No fasting needed'}
                      </strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 mt-2 font-mono">
                    Parameters ({test.parameters.length}): {test.parameters.map(p => p.name).join(', ').slice(0, 70)}...
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xl font-bold text-slate-900">
                    ₹{test.price}
                  </div>
                  <button
                    onClick={() => onBookHomeCollection(test.name)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition"
                  >
                    Book Test
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
