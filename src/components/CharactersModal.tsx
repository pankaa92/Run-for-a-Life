import React, { useState } from 'react';
import {
  ArrowUp,
  Check,
  Coins,
  Gem,
  Lock,
  Magnet,
  Shield,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARACTERS,
  CHARACTER_ORDER,
  MAX_UPGRADE_LEVEL,
  POWERUP_METADATA,
  getUpgradeCost,
  getUpgradedDuration,
} from '../game/constants';
import {
  CharacterId,
  PlayerProgress,
  PowerUpType,
} from '../types/game';

interface CharactersModalProps {
  initialTab?: 'CHARACTERS' | 'UPGRADES';
  progress: PlayerProgress;
  onSelectCharacter: (id: CharacterId) => void;
  onUnlockCharacter: (id: CharacterId) => void;
  onUpgradePower: (type: PowerUpType) => void;
  onClose: () => void;
}

function CharacterEmblem({ id }: { id: CharacterId }) {
  const char = CHARACTERS[id];
  return (
    <div
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15"
      style={{ backgroundColor: char.primaryColor }}
    >
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        {id === 'jack' && (
          <>
            <path d="M5 17H27L23 13H9L5 17Z" fill={char.accentColor} />
            <rect x="10" y="7" width="12" height="6" rx="2" fill="#FDE68A" />
            <circle cx="16" cy="22" r="4.5" fill="#FDE68A" />
          </>
        )}
        {id === 'elena' && (
          <>
            <circle cx="16" cy="14" r="6" fill="#FDE68A" />
            <path d="M10 12C10 8 22 8 22 12" stroke={char.accentColor} strokeWidth="3" />
            <path d="M21 15L26 24" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
        {id === 'kaito' && (
          <>
            <path d="M4 15L16 6L28 15H4Z" fill={char.accentColor} />
            <rect x="10" y="16" width="12" height="5" rx="2" fill="#0F172A" />
            <rect x="12" y="17.5" width="8" height="2" fill="#38BDF8" />
          </>
        )}
        {id === 'zara' && (
          <>
            <path d="M16 5L24 14L16 27L8 14L16 5Z" fill={char.accentColor} />
            <circle cx="16" cy="14" r="3.5" fill="#FEF3C7" />
          </>
        )}
      </svg>
    </div>
  );
}

function PowerIcon({ type }: { type: PowerUpType }) {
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

export const CharactersModal: React.FC<CharactersModalProps> = ({
  initialTab = 'CHARACTERS',
  progress,
  onSelectCharacter,
  onUnlockCharacter,
  onUpgradePower,
  onClose,
}) => {
  const [tab, setTab] = useState<'CHARACTERS' | 'UPGRADES'>(initialTab);
  const powerTypes = Object.keys(POWERUP_METADATA) as PowerUpType[];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-end justify-center bg-[#060a08]/55 p-3 sm:items-center sm:justify-start sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-[#0c1512]/96 shadow-2xl">
        {/* Header with Wallet & Close */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#14221d] p-1">
            <button
              type="button"
              onClick={() => setTab('CHARACTERS')}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'CHARACTERS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Runners
            </button>
            <button
              type="button"
              onClick={() => setTab('UPGRADES')}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'UPGRADES'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Upgrades
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="font-mono-num flex items-center gap-1 text-amber-400">
                <Coins className="h-3.5 w-3.5" />
                {progress.walletCoins.toLocaleString()}
              </span>
              <span className="font-mono-num flex items-center gap-1 text-emerald-400">
                <Gem className="h-3.5 w-3.5" />
                {progress.walletGems.toLocaleString()}
              </span>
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
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {tab === 'CHARACTERS' &&
            CHARACTER_ORDER.map((id) => {
              const char = CHARACTERS[id];
              const isUnlocked = progress.unlockedCharacters.includes(id);
              const isSelected = progress.selectedCharacter === id;
              const sigMeta = POWERUP_METADATA[char.signaturePower];

              const canAfford =
                char.unlockCostType === 'COINS'
                  ? progress.walletCoins >= char.unlockCost
                  : char.unlockCostType === 'GEMS'
                    ? progress.walletGems >= char.unlockCost
                    : true;

              return (
                <div
                  key={id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-amber-500/60 bg-[#13221d]'
                      : 'border-white/10 bg-[#101c18]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <CharacterEmblem id={id} />
                      <div>
                        <div className="font-display text-base font-bold text-white">
                          {char.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {char.title} · Skill: {sigMeta.label}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                          {char.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    {isSelected ? (
                      <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-500/20 px-3.5 py-1.5 text-xs font-bold text-amber-300">
                        <Check className="h-3.5 w-3.5" />
                        Selected
                      </span>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectCharacter(id)}
                        className="min-h-[38px] cursor-pointer rounded-lg border border-white/20 bg-[#182b24] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:border-amber-400 hover:bg-[#1f372e]"
                      >
                        Select Runner
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockCharacter(id)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                          canAfford
                            ? 'cursor-pointer bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'cursor-not-allowed border border-white/10 bg-[#14221d] text-slate-500'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Unlock for {char.unlockCost}</span>
                        {char.unlockCostType === 'COINS' ? (
                          <Coins className="h-3.5 w-3.5" />
                        ) : (
                          <Gem className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'UPGRADES' &&
            powerTypes.map((type) => {
              const meta = POWERUP_METADATA[type];
              const level = progress.upgrades[type] ?? 0;
              const isMax = level >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(level);
              const canAfford = progress.walletCoins >= cost;
              const duration = getUpgradedDuration(type, progress.upgrades);

              return (
                <div
                  key={type}
                  className="rounded-xl border border-white/10 bg-[#101c18] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <PowerIcon type={type} />
                      <div>
                        <div className="font-display text-sm font-bold text-white">
                          {meta.label}
                        </div>
                        <div className="font-mono-num text-xs text-slate-400">
                          Level {level}/{MAX_UPGRADE_LEVEL} · {duration.toFixed(1)}s duration
                        </div>
                      </div>
                    </div>

                    {isMax ? (
                      <span className="text-xs font-bold text-emerald-400">Maxed</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradePower(type)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          canAfford
                            ? 'cursor-pointer bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'cursor-not-allowed border border-white/10 bg-[#14221d] text-slate-500'
                        }`}
                      >
                        <span className="font-mono-num">{cost}</span>
                        <Coins className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Level pip bar */}
                  <div className="mt-3 grid grid-cols-5 gap-1.5">
                    {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            idx < level ? meta.color : 'rgba(255,255,255,0.1)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
