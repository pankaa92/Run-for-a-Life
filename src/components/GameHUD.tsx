import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  CornerUpLeft,
  CornerUpRight,
  Gem,
  Magnet,
  Pause,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CHARACTERS, POWERUP_METADATA } from '../game/constants';
import { CharacterId, HudSnapshot, PowerUpType } from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  characterId: CharacterId;
  showTouchControls: boolean;
  onPause: () => void;
  onOpenGraphics: () => void;
  onActivateSkill: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

function PowerUpIcon({ type }: { type: PowerUpType }) {
  switch (type) {
    case 'MAGNET':
      return <Magnet className="h-4 w-4 text-amber-400" />;
    case 'SHIELD':
      return <Shield className="h-4 w-4 text-cyan-400" />;
    case 'SPEED':
      return <Zap className="h-4 w-4 text-rose-400" />;
    case 'SUPER_JUMP':
      return <ArrowUp className="h-4 w-4 text-emerald-400" />;
    case 'GEM_MULTIPLIER':
      return <Sparkles className="h-4 w-4 text-purple-400" />;
  }
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  characterId,
  showTouchControls,
  onPause,
  onOpenGraphics,
  onActivateSkill,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}) => {
  const threatPercent = Math.round(
    Math.min(100, Math.max(0, ((hud.monsterProximity - 0.24) / 0.76) * 100))
  );
  const runner = CHARACTERS[characterId];
  const sigSkill = runner.signaturePower;
  const sigMeta = POWERUP_METADATA[sigSkill];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-4">
        <div className="rounded-xl border border-white/12 bg-[#0b1310]/90 px-4 py-2.5">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {hud.score.toLocaleString()}
            </span>
            {hud.multiplier > 1 && (
              <span className="font-mono-num text-xs font-bold text-purple-300">
                {hud.multiplier}x Boost
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="font-mono-num font-semibold text-white">
              {hud.distance.toLocaleString()} m
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">{hud.biomeLabel}</span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-4 text-[11px]">
            <span className="text-slate-300">{runner.name}</span>
            <span
              className={`font-semibold ${
                threatPercent > 55
                  ? 'text-rose-400'
                  : threatPercent > 20
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              Guardian: {hud.monsterStatusLabel}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                threatPercent > 55
                  ? 'bg-rose-500'
                  : threatPercent > 20
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(12, threatPercent)}%` }}
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <div className="flex items-center gap-4 rounded-xl border border-white/12 bg-[#0b1310]/90 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-white sm:text-base">
                {hud.coins}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Gem className="h-4 w-4 text-emerald-400" />
              <span className="font-mono-num text-sm font-bold text-white sm:text-base">
                {hud.gems}
              </span>
            </div>
            {hud.nearMissCount > 0 && (
              <div className="hidden items-center gap-1 border-l border-white/15 pl-3 text-xs text-cyan-300 sm:flex">
                <span className="font-mono-num font-bold">{hud.nearMissCount}</span>
                <span>Dodges</span>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Graphics & FX"
            onClick={onOpenGraphics}
            className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-amber-500/35 bg-[#0b1310]/92 text-amber-300 transition-colors hover:border-amber-400 hover:bg-[#14221d] focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Sparkles className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="Pause Game"
            onClick={onPause}
            className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#0b1310]/92 text-white transition-colors hover:border-amber-400/60 hover:bg-[#14221d] focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Dynamic Gameplay Action Callouts */}
      <div className="flex flex-col items-center gap-2">
        {hud.turnPrompt && (
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-400 bg-[#0b1310]/95 px-5 py-2.5 font-display text-base font-bold text-amber-300 shadow-lg">
            {hud.turnPrompt === 'LEFT' ? (
              <>
                <CornerUpLeft className="h-5 w-5 text-amber-400" />
                <span>Turn Left Ahead!</span>
              </>
            ) : (
              <>
                <span>Turn Right Ahead!</span>
                <CornerUpRight className="h-5 w-5 text-amber-400" />
              </>
            )}
          </div>
        )}

        {hud.onZipline && (
          <div className="rounded-lg border border-cyan-500/45 bg-[#0b1310]/92 px-4 py-1.5 text-center text-xs font-semibold text-cyan-300">
            Zipline Descent · Steer Left / Right to Dodge Cages
          </div>
        )}

        {hud.inMinecart && (
          <div className="rounded-lg border border-amber-500/45 bg-[#0b1310]/92 px-4 py-1.5 text-center text-xs font-semibold text-amber-300">
            Minecart Rails · Switch Tracks &amp; Duck (Down/S) Under Timber Beams
          </div>
        )}

        {hud.nearMissBanner && (
          <div className="font-display rounded-lg border border-cyan-400/50 bg-[#0b1310]/92 px-4 py-1 text-sm font-bold tracking-wide text-cyan-300">
            {hud.nearMissBanner}
          </div>
        )}
      </div>

      {/* Bottom Bar: Relic Power Meter + Active Timers Left, Touch Controls Right */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!hud.powerMeterReady}
            onClick={onActivateSkill}
            className={`pointer-events-auto w-52 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              hud.powerMeterReady
                ? 'cursor-pointer border-amber-400 bg-amber-500/20 hover:bg-amber-500/30'
                : 'cursor-default border-white/12 bg-[#0b1310]/90'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <PowerUpIcon type={sigSkill} />
                <span>{sigMeta.shortLabel} Skill</span>
              </div>
              <span className="font-mono-num text-[11px] font-bold text-amber-300">
                {hud.powerMeterReady ? 'Ready (E)' : `${hud.powerMeter}%`}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${hud.powerMeter}%`,
                  backgroundColor: sigMeta.color,
                }}
              />
            </div>
          </button>

          {hud.activePowerUps.map((pu) => {
            const meta = POWERUP_METADATA[pu.type];
            const pct = Math.max(0, Math.min(100, (pu.remaining / pu.duration) * 100));
            return (
              <div
                key={pu.type}
                className="w-52 rounded-lg border border-white/12 bg-[#0b1310]/90 px-3 py-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <PowerUpIcon type={pu.type} />
                    <span>{meta.shortLabel}</span>
                  </div>
                  <span className="font-mono-num text-slate-300">
                    {pu.remaining.toFixed(1)}s
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{ width: `${pct}%`, backgroundColor: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {showTouchControls && (
          <div className="pointer-events-auto flex items-end gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onMoveLeft();
                }}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-[#0b1310]/92 text-white active:bg-amber-500 active:text-slate-950"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onMoveRight();
                }}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-[#0b1310]/92 text-white active:bg-amber-500 active:text-slate-950"
              >
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-[#0b1310]/92 text-white active:bg-cyan-500 active:text-slate-950"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Slide"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSlide();
                }}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-[#0b1310]/92 text-white active:bg-cyan-500 active:text-slate-950"
              >
                <ArrowDown className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
