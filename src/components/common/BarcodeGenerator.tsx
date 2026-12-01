import React from 'react';

interface BarcodeProps {
  value: string;
  width?: number;
  height?: number;
  showText?: boolean;
}

export const BarcodeGenerator: React.FC<BarcodeProps> = ({
  value,
  width = 180,
  height = 44,
  showText = true
}) => {
  // Generate deterministic bar widths based on character hash
  const bars = React.useMemo(() => {
    const list: { width: number; isBlack: boolean }[] = [];
    list.push({ width: 2, isBlack: true });
    list.push({ width: 1, isBlack: false });
    list.push({ width: 2, isBlack: true });

    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i);
      const b1 = (code % 3) + 1;
      const b2 = ((code >> 1) % 2) + 1;
      const b3 = ((code >> 2) % 3) + 1;
      const b4 = ((code >> 3) % 2) + 1;

      list.push({ width: b1, isBlack: true });
      list.push({ width: b2, isBlack: false });
      list.push({ width: b3, isBlack: true });
      list.push({ width: b4, isBlack: false });
    }

    list.push({ width: 3, isBlack: true });
    list.push({ width: 1, isBlack: false });
    list.push({ width: 2, isBlack: true });

    return list;
  }, [value]);

  return (
    <div className="inline-flex flex-col items-center">
      <svg
        width={width}
        height={height}
        viewBox="0 0 100 36"
        className="w-auto h-auto max-h-12"
        preserveAspectRatio="none"
      >
        <rect width="100%" height="100%" fill="white" />
        <g transform="translate(4, 2)">
          {(() => {
            let currentX = 0;
            return bars.map((bar, idx) => {
              const x = currentX;
              currentX += bar.width * 0.9;
              if (bar.isBlack) {
                return (
                  <rect
                    key={idx}
                    x={x}
                    y={0}
                    width={bar.width * 0.8}
                    height={32}
                    fill="#0f172a"
                  />
                );
              }
              return null;
            });
          })()}
        </g>
      </svg>
      {showText && (
        <span className="font-mono text-[10px] tracking-widest text-slate-700 font-semibold mt-0.5">
          *{value}*
        </span>
      )}
    </div>
  );
};
