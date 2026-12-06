import React from 'react';
import { Check, Coins, Gem, Target, X } from 'lucide-react';
import { MISSIONS } from '../game/constants';
import { PlayerProgress } from '../types/game';

interface MissionsModalProps {
  progress: PlayerProgress;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  progress,
  onClaimMission,
  onClose,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#060a08]/78 p-4">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-white/15 bg-[#0c1512] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Target className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">Temple Missions</h2>
          </div>

          <div className="flex items-center gap-4">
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

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {MISSIONS.map((mission) => {
            const rawVal = progress.missions[mission.metric] ?? 0;
            const current = Math.min(mission.target, rawVal);
            const pct = Math.round((current / mission.target) * 100);
            const isClaimed = progress.missions.claimedMissionIds.includes(mission.id);
            const isReady = current >= mission.target && !isClaimed;

            return (
              <div
                key={mission.id}
                className={`rounded-xl border p-4 ${
                  isReady
                    ? 'border-amber-500/50 bg-[#14231d]'
                    : 'border-white/10 bg-[#101c18]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-base font-bold text-white">
                      {mission.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{mission.description}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="font-mono-num flex items-center justify-end gap-1 text-xs font-bold text-amber-300">
                      <span>+{mission.rewardAmount}</span>
                      {mission.rewardType === 'COINS' ? (
                        <Coins className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <Gem className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono-num">
                        {current.toLocaleString()} / {mission.target.toLocaleString()}
                      </span>
                      <span className="font-mono-num">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isClaimed
                            ? '#10B981'
                            : isReady
                              ? '#F59E0B'
                              : '#38BDF8',
                        }}
                      />
                    </div>
                  </div>

                  {isClaimed ? (
                    <span className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-emerald-400">
                      <Check className="h-4 w-4" />
                      Claimed
                    </span>
                  ) : isReady ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(mission.id)}
                      className="min-h-[36px] cursor-pointer rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                    >
                      Claim Reward
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">Active</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
