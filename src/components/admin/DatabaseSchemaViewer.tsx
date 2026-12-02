import React, { useState } from 'react';
import { ALL_40_TABLES, TableInfo } from '../../data/databaseSchema';
import { copyToClipboard } from '../../utils/clipboardUtils';
import { Database, Search, Copy, Check, Code2, Layers, Key, ShieldCheck } from 'lucide-react';

export const DatabaseSchemaViewer: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState<TableInfo>(ALL_40_TABLES[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredTables = ALL_40_TABLES.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCopySQL = async (sql: string) => {
    const ok = await copyToClipboard(sql);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyAllSQL = async () => {
    const allSql = ALL_40_TABLES.map(t => `-- Table: ${t.name} (${t.category})\n-- ${t.description}\n${t.sqlDDL}\n`).join('\n\n');
    const ok = await copyToClipboard(allSql);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Architecture Specification & Normalized Schema
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Relational PostgreSQL & Supabase Database Architecture (40 Tables)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Normalized 3NF schema with UUID primary keys, foreign keys, B-Tree indexes, and Row Level Security (RLS).
          </p>
        </div>

        <button
          onClick={handleCopyAllSQL}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>Copy Complete 40-Table SQL DDL</span>
        </button>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: 40 Tables List */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter 40 tables..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-600"
            />
          </div>

          <div className="max-h-[640px] overflow-y-auto space-y-1 text-xs">
            {filteredTables.map((t, idx) => {
              const isSelected = selectedTable.name === t.name;
              return (
                <div
                  key={t.name}
                  onClick={() => setSelectedTable(t)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition ${
                    isSelected
                      ? 'bg-blue-600 text-white font-semibold shadow-xs border-blue-600'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold">{idx + 1}. {t.name}</span>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-sans ${isSelected ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                      {t.category}
                    </span>
                  </div>
                  <div className={`text-[10px] truncate mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                    {t.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Table Details, Columns, and SQL DDL */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                  {selectedTable.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1 font-mono">
                  Table: public.{selectedTable.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedTable.description}
                </p>
              </div>

              <button
                onClick={() => handleCopySQL(selectedTable.sqlDDL)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Table SQL</span>
              </button>
            </div>

            {/* Columns Specification Table */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                Columns & Foreign Key Constraints ({selectedTable.columns.length})
              </h4>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                      <th className="py-2.5 px-3">Column Name</th>
                      <th className="py-2.5 px-3">Data Type</th>
                      <th className="py-2.5 px-3">Constraints</th>
                      <th className="py-2.5 px-3">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedTable.columns.map((col, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 font-mono text-[11px]">
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {col.name}
                        </td>
                        <td className="py-2.5 px-3 text-blue-700">
                          {col.type}
                        </td>
                        <td className="py-2.5 px-3 text-purple-700">
                          {col.constraints || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-sans text-slate-600">
                          {col.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SQL DDL Code Snippet */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-emerald-600" />
                PostgreSQL / Supabase DDL Migration Script
              </h4>

              <div className="bg-slate-900 text-slate-200 rounded-xl p-4 font-mono text-xs overflow-x-auto border border-slate-800">
                <pre>{selectedTable.sqlDDL}</pre>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
