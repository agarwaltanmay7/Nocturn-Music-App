import React from 'react';

interface EnergyBarsProps {
  energy: number; // 1 to 10
  isPlaying?: boolean;
}

export const EnergyBars: React.FC<EnergyBarsProps> = ({ energy, isPlaying = false }) => {
  const heights = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24];

  return (
    <div
      className="flex items-end gap-[3px] h-6 select-none"
      title={`Acoustic Energy: ${energy}/10`}
      aria-label={`Energy ${energy} out of 10`}
    >
      {heights.map((h, idx) => {
        const isLit = idx < energy;
        const isHighPeak = idx >= 7;
        return (
          <span
            key={idx}
            style={{ height: `${h}px` }}
            className={`w-[3px] rounded-full transition-all duration-150 ${
              isLit
                ? isPlaying
                  ? isHighPeak
                    ? 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.75)]'
                    : 'bg-[#E5A93C] shadow-[0_0_6px_rgba(229,169,60,0.5)]'
                  : isHighPeak
                  ? 'bg-amber-400'
                  : 'bg-[#E5A93C]'
                : 'bg-white/[0.08]'
            }`}
          />
        );
      })}
    </div>
  );
};
