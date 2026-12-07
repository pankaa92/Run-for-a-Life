import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Info, Mail, User, X } from 'lucide-react';

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('GullyGroovy@gmail.com');
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#060a08]/78 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c1512] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Info className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">About</h2>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#14221d] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#101c18] p-4">
            <div className="font-display text-lg font-bold text-white">Run for a Life</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              An endless 3D temple expedition runner built with Three.js, React, and Web Audio. Outrun the Temple Guardian across five dangerous realms, unlock explorers, and conquer relic missions.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#101c18] px-4 py-3">
              <User className="h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <div className="text-[11px] text-slate-400">Developed by</div>
                <div className="text-sm font-semibold text-white">Groovy Developer</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101c18] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-cyan-400" />
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-400">Email</div>
                  <a
                    href="mailto:GullyGroovy@gmail.com"
                    className="block truncate text-sm font-semibold text-cyan-300 hover:text-cyan-200 hover:underline"
                  >
                    GullyGroovy@gmail.com
                  </a>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
                className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-[#162620] px-2.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <a
              href="https://www.instagram.com/techwithgroovy/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101c18] px-4 py-3 transition-colors hover:border-amber-400/50 hover:bg-[#14231e]"
            >
              <div className="flex items-center gap-3">
                <svg
                  className="h-4 w-4 shrink-0 text-rose-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <div>
                  <div className="text-[11px] text-slate-400">Instagram</div>
                  <div className="text-sm font-semibold text-white">@techwithgroovy</div>
                </div>
              </div>

              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            </a>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] cursor-pointer rounded-xl bg-amber-500 px-5 py-2 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
