import React, { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { DiagnosticTest } from '../../types';
import { resolveDiagnosticTestItem } from '../../utils/testUtils';
import { ManualTestAdder } from './ManualTestAdder';

interface DiagnosticTestsChecklistFieldProps {
  label: string;
  tests: DiagnosticTest[];
  selectedIds: string[];
  onChangeSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  searchTerm: string;
  onChangeSearchTerm: (term: string) => void;
  accentColor?: 'blue' | 'amber';
}

/**
 * Shared checklist + selected-pills + manual custom test adder used in New & Edit Appointment modals.
 */
export const DiagnosticTestsChecklistField: React.FC<DiagnosticTestsChecklistFieldProps> = ({
  label,
  tests,
  selectedIds,
  onChangeSelectedIds,
  searchTerm,
  onChangeSearchTerm,
  accentColor = 'blue'
}) => {
  const filteredTests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [tests, searchTerm]);

  const resolvedSelected = useMemo(
    () => selectedIds.map(id => resolveDiagnosticTestItem(id, tests)),
    [selectedIds, tests]
  );

  const totalAmount = useMemo(
    () => resolvedSelected.reduce((sum, item) => sum + item.price, 0),
    [resolvedSelected]
  );

  const badgeCls =
    accentColor === 'amber'
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-blue-700 bg-blue-50 border-blue-200';
  const checkedRowCls =
    accentColor === 'amber'
      ? 'bg-amber-50/80 border border-amber-200'
      : 'bg-blue-50/80 border border-blue-200';
  const checkboxCls =
    accentColor === 'amber'
      ? 'rounded text-amber-600 focus:ring-amber-500'
      : 'rounded text-blue-600 focus:ring-blue-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block font-semibold text-slate-700">
          {label} ({selectedIds.length} selected)
        </label>
        {selectedIds.length > 0 && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeCls}`}>
            Total: ₹{totalAmount}
          </span>
        )}
      </div>

      {/* Selected Tests Chips Strip (visible without scrolling catalog list) */}
      {resolvedSelected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-xl max-h-28 overflow-y-auto">
          {resolvedSelected.map(item => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-300 rounded-lg text-[11px] font-medium text-slate-800 shadow-2xs"
            >
              <span className="font-mono font-bold text-blue-700 text-[10px]">[{item.code}]</span>
              <span className="truncate max-w-[170px]" title={item.name}>
                {item.name}
              </span>
              <span className="text-slate-500 font-mono text-[10px]">₹{item.price}</span>
              <button
                type="button"
                onClick={() => onChangeSelectedIds(prev => prev.filter(x => x !== item.id))}
                className="p-0.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-full transition cursor-pointer"
                title={`Remove ${item.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onChangeSearchTerm(e.target.value)}
          placeholder="Search diagnostic tests by name, code (e.g. BIO-002), or category..."
          className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-blue-600 outline-none"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onChangeSearchTerm('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-200 transition cursor-pointer"
            title="Clear test search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Catalog Checkbox List */}
      <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50">
        {filteredTests.length === 0 ? (
          <div className="py-3 text-center text-slate-400 text-[11px]">
            No diagnostic tests found matching &quot;{searchTerm}&quot;. Use &quot;Add Manually&quot; below to add a custom test.
          </div>
        ) : (
          filteredTests.map(t => {
            const isChecked = selectedIds.includes(t.id);
            return (
              <label
                key={t.id}
                className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition ${
                  isChecked ? checkedRowCls : 'hover:bg-white'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => {
                    if (e.target.checked) {
                      onChangeSelectedIds(prev => (prev.includes(t.id) ? prev : [...prev, t.id]));
                    } else {
                      onChangeSelectedIds(prev => prev.filter(id => id !== t.id));
                    }
                  }}
                  className={checkboxCls}
                />
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-slate-800 text-xs block truncate">{t.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {t.code} • {t.category}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-700 ml-2">₹{t.price}</span>
              </label>
            );
          })
        )}
      </div>

      {/* Manual Custom Test Adder (Repeatable) */}
      <ManualTestAdder
        accentColor={accentColor}
        onAddCustomTest={(customId) => {
          onChangeSelectedIds(prev => [...prev, customId]);
        }}
        placeholder="Add custom / manual test name..."
      />
    </div>
  );
};
