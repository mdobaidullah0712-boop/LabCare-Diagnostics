import React from 'react';
import { RotateCw, ShieldCheck, AlertCircle } from 'lucide-react';

const UPPER_ALPHABETS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const LOWER_ALPHABETS = 'abcdefghkmnpqrstuvwxyz';
const NUMERICS = '23456789';
const SPECIAL_CHARS = '@#$%&*?!';

/**
 * Generates a 6-character CAPTCHA guaranteed to contain:
 * 1. Uppercase & lowercase alphabets
 * 2. Numeric digits (2-9)
 * 3. Special characters (@, #, $, %, &, *, ?, !)
 */
export const generateCaptchaCode = (): string => {
  const chars: string[] = [
    UPPER_ALPHABETS[Math.floor(Math.random() * UPPER_ALPHABETS.length)],
    LOWER_ALPHABETS[Math.floor(Math.random() * LOWER_ALPHABETS.length)],
    NUMERICS[Math.floor(Math.random() * NUMERICS.length)],
    NUMERICS[Math.floor(Math.random() * NUMERICS.length)],
    SPECIAL_CHARS[Math.floor(Math.random() * SPECIAL_CHARS.length)],
    SPECIAL_CHARS[Math.floor(Math.random() * SPECIAL_CHARS.length)]
  ];

  // Randomize character positions with Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
};

const CHAR_COLORS = [
  '#38bdf8', // sky-400
  '#34d399', // emerald-400
  '#fbbf24', // amber-400
  '#f472b6', // pink-400
  '#a78bfa', // purple-400
  '#f87171'  // red-400
];

const CHAR_ROTATIONS = [-10, 8, -6, 12, -8, 6];

interface CaptchaBoxProps {
  captchaCode: string;
  onRefresh: () => void;
  value: string;
  onChange: (val: string) => void;
  hasError?: boolean;
}

export const CaptchaBox: React.FC<CaptchaBoxProps> = ({
  captchaCode,
  onRefresh,
  value,
  onChange,
  hasError
}) => {
  const chars = captchaCode.split('');

  return (
    <div className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700">
          Security Verification (CAPTCHA) *
        </label>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* Visual Cryptographic CAPTCHA Box */}
        <div className="flex items-center gap-2">
          <div 
            className="relative bg-slate-950 border border-slate-700/80 rounded-xl px-2 py-1 flex items-center justify-center select-none shadow-inner overflow-hidden cursor-pointer"
            onClick={onRefresh}
            title="Click to refresh CAPTCHA code"
          >
            <svg width="156" height="42" viewBox="0 0 156 42" className="rounded-lg select-none">
              <defs>
                <linearGradient id="captcha-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#090d16" />
                  <stop offset="50%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#090d16" />
                </linearGradient>
              </defs>
              <rect width="156" height="42" fill="url(#captcha-grad)" rx="6" />

              {/* Security anti-bot disruption lines */}
              <line x1="6" y1="12" x2="150" y2="30" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
              <line x1="12" y1="32" x2="144" y2="10" stroke="#34d399" strokeWidth="1" opacity="0.3" />
              <line x1="25" y1="21" x2="135" y2="23" stroke="#f472b6" strokeWidth="1" strokeDasharray="4 2" opacity="0.25" />
              <circle cx="32" cy="12" r="1.5" fill="#38bdf8" opacity="0.4" />
              <circle cx="85" cy="34" r="1.5" fill="#34d399" opacity="0.4" />
              <circle cx="120" cy="14" r="1.5" fill="#fbbf24" opacity="0.4" />

              {/* Render each character with rotation and distinct colors */}
              {chars.map((char, idx) => {
                const posX = 16 + idx * 22;
                const posY = 27;
                const rot = CHAR_ROTATIONS[idx % CHAR_ROTATIONS.length];
                const color = CHAR_COLORS[idx % CHAR_COLORS.length];

                return (
                  <text
                    key={idx}
                    x={posX}
                    y={posY}
                    fill={color}
                    fontSize={22}
                    fontWeight="900"
                    fontFamily="monospace, Consolas, Courier"
                    transform={`rotate(${rot}, ${posX}, ${posY})`}
                    textAnchor="middle"
                    style={{ 
                      userSelect: 'none',
                      textShadow: '0 0 3px rgba(0,0,0,0.8)' 
                    }}
                  >
                    {char}
                  </text>
                );
              })}
            </svg>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            title="Generate new CAPTCHA code"
            className="p-2.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 border border-slate-300 rounded-xl transition flex-shrink-0"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Captcha Input */}
        <div className="relative flex-1">
          <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Enter security code"
            className={`w-full pl-10 pr-3 py-2.5 bg-slate-50 border ${
              hasError 
                ? 'border-red-500 focus:ring-red-100' 
                : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
            } rounded-xl focus:bg-white focus:ring-2 outline-none text-sm font-mono font-bold tracking-wider text-slate-800`}
          />
        </div>
      </div>

      {hasError && (
        <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1 mt-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Security code mismatch. Please enter the characters exactly as shown above.</span>
        </p>
      )}
    </div>
  );
};
