import React from 'react';

interface EnergyBarsProps {
  energy: number; // 1 to 10
  isPlaying?: boolean;
  activeColor?: string;
  activeRgb?: string;
}

export const EnergyBars: React.FC<EnergyBarsProps> = ({
  energy,
  isPlaying = false,
  activeColor = '#E5A93C',
  activeRgb = '229, 169, 60',
}) => {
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
            style={{
              height: `${h}px`,
              backgroundColor: isLit
                ? isPlaying
                  ? activeColor
                  : isHighPeak
                  ? '#fbbf24'
                  : '#E5A93C'
                : 'rgba(255, 255, 255, 0.08)',
              boxShadow:
                isLit && isPlaying
                  ? `0 0 8px rgba(${activeRgb}, 0.7)`
                  : 'none',
            }}
            className="w-[3px] rounded-full transition-all duration-300"
          />
        );
      })}
    </div>
  );
};
