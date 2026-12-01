import React, { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { buildCustomTestId } from '../../utils/testUtils';

interface ManualTestAdderProps {
  onAddCustomTest: (customTestId: string) => void;
  accentColor?: 'blue' | 'amber' | 'emerald';
  placeholder?: string;
}

const BUTTON_STYLES: Record<'blue' | 'amber' | 'emerald', string> = {
  blue: 'bg-blue-600 hover:bg-blue-700 text-white',
  amber: 'bg-amber-600 hover:bg-amber-700 text-white',
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white'
};

/**
 * Reusable inline form row allowing admins to repeatedly type and add custom/manual diagnostic tests.
 */
export const ManualTestAdder: React.FC<ManualTestAdderProps> = ({
  onAddCustomTest,
  accentColor = 'blue',
  placeholder = 'Manual Test Name (e.g. Vitamin D3, X-Ray Chest)'
}) => {
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const handleAdd = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const price = Math.max(0, Number(customPrice) || 0);
    onAddCustomTest(buildCustomTestId(trimmed, price));
    setCustomName('');
    setCustomPrice('');
    nameInputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleAdd();
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
      <input
        ref={nameInputRef}
        type="text"
        value={customName}
        onChange={(e) => setCustomName(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:border-blue-600 outline-none"
      />
      <div className="flex items-center gap-2">
        <div className="relative w-28">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
            ₹
          </span>
          <input
            type="number"
            min={0}
            value={customPrice}
            onChange={(e) => setCustomPrice(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Price"
            className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:border-blue-600 outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={!customName.trim()}
          className={`px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${BUTTON_STYLES[accentColor]}`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Manually</span>
        </button>
      </div>
    </div>
  );
};
