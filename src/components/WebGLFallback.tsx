import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface WebGLFallbackProps {
  reason: string;
}

export const WebGLFallback: React.FC<WebGLFallbackProps> = ({ reason }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080d0b] p-6">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#0f1916] p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white">
          3D Graphics Unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-300">{reason}</p>
        <p className="mt-2 text-xs text-slate-400">
          Enable hardware acceleration in your browser settings or try another modern browser to play Run for a Life.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
};
