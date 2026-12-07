import React from 'react';

interface LoadingScreenProps {
  progress?: number;
  stage?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  progress = 12,
  stage = 'Preparing ancient temple ruins...',
}) => {
  const clamped = Math.max(8, Math.min(100, Math.round(progress)));

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080d0b] px-6 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-[#101c18]">
        <svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 3L31 11V25L18 33L5 25V11L18 3Z"
            stroke="#F59E0B"
            strokeWidth="2.2"
          />
          <path
            d="M18 9L25 14V22L18 27L11 22V14L18 9Z"
            fill="#F59E0B"
            fillOpacity="0.22"
            stroke="#06B6D4"
            strokeWidth="1.6"
          />
        </svg>
      </div>
      <h1 className="font-display text-3xl font-bold tracking-wide text-white">
        Run for a Life
      </h1>
      <p className="mt-2 text-sm text-slate-400">{stage}</p>
      <div className="mt-6 h-1.5 w-60 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-amber-500 transition-[width] duration-200 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="font-mono-num mt-2 text-xs text-slate-500">{clamped}%</div>
    </div>
  );
};
