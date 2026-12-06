import React from 'react';
import { Trash2, X } from 'lucide-react';
import { GameSettings } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetHighScore: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onResetHighScore,
  onClose,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#060a08]/85 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1714] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-display text-2xl font-bold text-white">Settings</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#14221d] text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Music Toggle + Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-white">Background Music</span>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, musicEnabled: !settings.musicEnabled })
                }
                className={`min-h-[36px] min-w-[68px] cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                  settings.musicEnabled
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-white/15 bg-[#14221d] text-slate-400'
                }`}
              >
                {settings.musicEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              disabled={!settings.musicEnabled}
              onChange={(e) =>
                onChange({ ...settings, musicVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
          </div>

          {/* SFX Toggle + Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-white">Sound Effects</span>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })
                }
                className={`min-h-[36px] min-w-[68px] cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                  settings.sfxEnabled
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-white/15 bg-[#14221d] text-slate-400'
                }`}
              >
                {settings.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              disabled={!settings.sfxEnabled}
              onChange={(e) =>
                onChange({ ...settings, sfxVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
          </div>

          {/* On-Screen Touch Controls */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <div className="font-medium text-white">On-Screen Touch Buttons</div>
              <div className="text-xs text-slate-400">
                Show directional buttons alongside swipe gestures
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...settings,
                  showTouchControls: !settings.showTouchControls,
                })
              }
              className={`min-h-[36px] min-w-[68px] cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                settings.showTouchControls
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-white/15 bg-[#14221d] text-slate-400'
              }`}
            >
              {settings.showTouchControls ? 'On' : 'Off'}
            </button>
          </div>

          {/* Camera Shake */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-white">Camera Shake</div>
              <div className="text-xs text-slate-400">
                Dynamic impact shake during collisions
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, cameraShake: !settings.cameraShake })
              }
              className={`min-h-[36px] min-w-[68px] cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                settings.cameraShake
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-white/15 bg-[#14221d] text-slate-400'
              }`}
            >
              {settings.cameraShake ? 'On' : 'Off'}
            </button>
          </div>

          {/* Clear High Score */}
          <div className="border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onResetHighScore}
              className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
              <span>Reset Saved High Score</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-xl bg-amber-500 px-6 py-2.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
