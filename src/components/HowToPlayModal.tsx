import React from 'react';
import { X } from 'lucide-react';
import { POWERUP_METADATA } from '../game/constants';
import { PowerUpType } from '../types/game';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  const powerUps = Object.keys(POWERUP_METADATA) as PowerUpType[];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#060a08]/85 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0e1714] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h2 className="font-display text-2xl font-bold text-white">Expedition Guide</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#14221d] text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6 text-sm text-slate-300">
          <section>
            <h3 className="font-display text-base font-bold text-amber-400">Controls</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3.5">
                <div className="font-semibold text-white">Desktop Keyboard</div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>Left Arrow / A — Move Left Lane or Turn Left</li>
                  <li>Right Arrow / D — Move Right Lane or Turn Right</li>
                  <li>Space / Up Arrow / W — Jump over Traps &amp; Gaps</li>
                  <li>Down Arrow / S — Slide or Duck in Minecart</li>
                  <li>E / Shift — Activate Runner Relic Skill</li>
                  <li>Escape — Pause / Resume</li>
                </ul>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3.5">
                <div className="font-semibold text-white">Mobile &amp; Touch</div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>Swipe Left / Right — Switch Lanes or Take Sharp Turns</li>
                  <li>Swipe Up — Jump over Pillars &amp; Collapsing Bridges</li>
                  <li>Swipe Down — Slide under Stone Beams &amp; Duck</li>
                  <li>Double-Tap — Activate Runner Relic Skill</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-display text-base font-bold text-cyan-400">
              5 Dangerous Realms &amp; Survival Mechanics
            </h3>
            <p className="mt-2 leading-relaxed">
              Sprint across five evolving regions—Ancient Jungle Temple, Waterfall Cliffs with slippery stone and collapsing bridges, Lava Kingdom with molten lane collapses and fire statues, Dark Temple guarded by swinging execution axes and moving walls, and Underground Mine railway tracks ridden in high-speed minecarts. Watch for glowing corner chevrons to execute sharp 90-degree turns, earn Near-Miss bonuses by narrowly dodging hazards to push back the Temple Guardian, and complete Missions for Coin and Gem rewards.
            </p>
          </section>

          <section>
            <h3 className="font-display text-base font-bold text-emerald-400">
              Relic Power-Ups
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {powerUps.map((key) => {
                const meta = POWERUP_METADATA[key];
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-white/10 bg-[#121f1b] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: meta.color }}>
                        {meta.label}
                      </span>
                      <span className="font-mono-num text-xs text-slate-400">
                        {meta.duration}s+
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{meta.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-xl bg-amber-500 px-6 py-2.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
