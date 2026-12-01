import React from 'react';

interface QRCodeDisplayProps {
  text: string;
  size?: number;
  label?: string;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  text,
  size = 72,
  label = 'Scan to verify authenticity'
}) => {
  // Deterministic 17x17 matrix generator for QR pattern visualization
  const matrix = React.useMemo(() => {
    const dim = 17;
    const grid: boolean[][] = Array(dim).fill(false).map(() => Array(dim).fill(false));

    // Corner finder patterns
    const setFinder = (row: number, col: number) => {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2)) {
            grid[row + r][col + c] = true;
          }
        }
      }
    };

    setFinder(0, 0);
    setFinder(0, dim - 5);
    setFinder(dim - 5, 0);

    // Data dots
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }

    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        // Skip finder zones
        const inTopLeft = r < 6 && c < 6;
        const inTopRight = r < 6 && c >= dim - 6;
        const inBottomLeft = r >= dim - 6 && c < 6;

        if (!inTopLeft && !inTopRight && !inBottomLeft) {
          const pseudoBit = ((hash ^ (r * 31 + c * 17)) & 1) === 1;
          grid[r][c] = pseudoBit;
        }
      }
    }

    return grid;
  }, [text]);

  return (
    <div className="flex flex-col items-center">
      <div className="p-1.5 bg-white border border-slate-200 rounded shadow-sm inline-block">
        <svg width={size} height={size} viewBox="0 0 17 17" className="shape-rendering-crispEdges">
          <rect width="17" height="17" fill="white" />
          {matrix.map((row, r) =>
            row.map((val, c) => (val ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null))
          )}
        </svg>
      </div>
      {label && <span className="text-[9px] text-slate-500 font-medium mt-1 text-center">{label}</span>}
    </div>
  );
};
