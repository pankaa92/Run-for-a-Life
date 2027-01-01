import React, { useState } from 'react';
import {
  Check,
  CloudRain,
  Layers,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { DEFAULT_GRAPHICS_SETTINGS, GRAPHICS_PRESETS } from '../game/constants';
import { GraphicsPresetId, GraphicsSettings } from '../types/game';

interface GraphicsPanelProps {
  settings: GraphicsSettings;
  onChange: (next: GraphicsSettings) => void;
  onClose: () => void;
}

type CoreToggleKey =
  | 'proceduralNoise'
  | 'normalMaps'
  | 'roughnessMap'
  | 'ambientOcclusion'
  | 'hdri'
  | 'softShadows'
  | 'planarReflection'
  | 'subsurfaceScattering'
  | 'particles'
  | 'volumetricLight'
  | 'motionBlur'
  | 'colorGrade';

const CORE_EFFECTS: Array<{ key: CoreToggleKey; label: string }> = [
  { key: 'proceduralNoise', label: 'Procedural Noise' },
  { key: 'normalMaps', label: 'Normal Maps' },
  { key: 'roughnessMap', label: 'Roughness Map' },
  { key: 'ambientOcclusion', label: 'Ambient Occlusion' },
  { key: 'hdri', label: 'HDRI' },
  { key: 'softShadows', label: 'Soft Shadows' },
  { key: 'planarReflection', label: 'Planar Reflection' },
  { key: 'subsurfaceScattering', label: 'Subsurface Scattering' },
  { key: 'particles', label: 'Particles' },
  { key: 'volumetricLight', label: 'Volumetric Light' },
  { key: 'motionBlur', label: 'Motion Blur' },
  { key: 'colorGrade', label: 'Color Grade' },
];

export const GraphicsPanel: React.FC<GraphicsPanelProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'STACKS' | 'EFFECTS'>('STACKS');

  const applyPreset = (presetId: Exclude<GraphicsPresetId, 'custom'>) => {
    onChange({ ...GRAPHICS_PRESETS[presetId].settings });
  };

  const patch = (partial: Partial<GraphicsSettings>) => {
    onChange({
      ...settings,
      ...partial,
      preset: 'custom',
    });
  };

  const pbrActive = settings.normalMaps && settings.roughnessMap && settings.ambientOcclusion;

  const nightSteamStack = [
    {
      num: 1,
      label: 'High-Poly Geometry',
      active: settings.highPolyGeometry,
      toggle: () => patch({ highPolyGeometry: !settings.highPolyGeometry }),
    },
    {
      num: 2,
      label: 'PBR Textures',
      active: pbrActive,
      toggle: () =>
        patch({
          normalMaps: !pbrActive,
          roughnessMap: !pbrActive,
          ambientOcclusion: !pbrActive,
        }),
    },
    {
      num: 3,
      label: 'Night HDRI',
      active: settings.nightHdri,
      toggle: () => patch({ nightHdri: !settings.nightHdri, hdri: true }),
    },
    {
      num: 4,
      label: 'Practical Lights',
      active: settings.practicalLights,
      toggle: () => patch({ practicalLights: !settings.practicalLights }),
    },
    {
      num: 5,
      label: 'Planar Reflections',
      active: settings.planarReflection,
      toggle: () => patch({ planarReflection: !settings.planarReflection }),
    },
    {
      num: 6,
      label: 'Volumetric Steam',
      active: settings.volumetricSteam,
      toggle: () => patch({ volumetricSteam: !settings.volumetricSteam }),
    },
    {
      num: 7,
      label: 'Rain Particles',
      active: settings.rainParticles,
      toggle: () => patch({ rainParticles: !settings.rainParticles }),
    },
    {
      num: 8,
      label: 'Bloom + Color Grade',
      active: settings.bloom && settings.colorGrade,
      toggle: () => {
        const next = !(settings.bloom && settings.colorGrade);
        patch({ bloom: next, colorGrade: next });
      },
    },
  ];

  const wetRuinsStack = [
    {
      num: 1,
      label: 'Detailed geometry',
      active: settings.highPolyGeometry,
      toggle: () => patch({ highPolyGeometry: !settings.highPolyGeometry }),
    },
    {
      num: 2,
      label: 'PBR textures',
      active: pbrActive,
      toggle: () =>
        patch({
          normalMaps: !pbrActive,
          roughnessMap: !pbrActive,
          ambientOcclusion: !pbrActive,
        }),
    },
    {
      num: 3,
      label: 'Wet reflections',
      active: settings.wetReflections,
      toggle: () => patch({ wetReflections: !settings.wetReflections }),
    },
    {
      num: 4,
      label: 'Emissive bloom',
      active: settings.bloom,
      toggle: () => patch({ bloom: !settings.bloom }),
    },
    {
      num: 5,
      label: 'Volumetric fog',
      active: settings.volumetricFog,
      toggle: () => patch({ volumetricFog: !settings.volumetricFog }),
    },
    {
      num: 6,
      label: 'Color grading + rain',
      active: settings.colorGrade && settings.rainParticles,
      toggle: () => {
        const next = !(settings.colorGrade && settings.rainParticles);
        patch({ colorGrade: next, rainParticles: next });
      },
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center sm:justify-end sm:p-5">
      <div className="pointer-events-auto flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-amber-500/30 bg-[#0b1411]/96 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">Graphics &amp; FX</h2>
              <p className="text-[11px] text-slate-400">
                Live 3D shader &amp; atmosphere controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_GRAPHICS_SETTINGS })}
              title="Reset to Balanced"
              className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-[#12201b] px-2.5 text-[11px] font-semibold text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              aria-label="Close Graphics Panel"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#12201b] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Presets Row */}
        <div className="border-b border-white/10 px-4 py-3">
          <div className="grid grid-cols-3 gap-2">
            {(['balanced', 'nightSteam', 'wetRuins'] as const).map((presetKey) => {
              const p = GRAPHICS_PRESETS[presetKey];
              const isSelected = settings.preset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => applyPreset(presetKey)}
                  className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/18 text-white'
                      : 'border-white/10 bg-[#111c18] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-bold">
                    {presetKey === 'nightSteam' && <Moon className="h-3.5 w-3.5 text-cyan-400" />}
                    {presetKey === 'wetRuins' && (
                      <CloudRain className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                    {presetKey === 'balanced' && (
                      <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    <span className="truncate">{p.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sub-Tabs */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#070d0b] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('STACKS')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'STACKS'
                  ? 'bg-[#172822] text-amber-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Render Stacks</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('EFFECTS')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'EFFECTS'
                  ? 'bg-[#172822] text-amber-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>12 Core Effects</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          {activeTab === 'STACKS' ? (
            <>
              {/* Night Steam 8-Item Stack */}
              <div className="rounded-xl border border-cyan-500/25 bg-[#0f1916] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Moon className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="text-xs font-bold tracking-wide text-cyan-300">
                      Night Steam Stack
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset('nightSteam')}
                    className="cursor-pointer rounded-md bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                  >
                    Apply All
                  </button>
                </div>
                <div className="space-y-1.5">
                  {nightSteamStack.map((item) => (
                    <button
                      key={item.num}
                      type="button"
                      onClick={item.toggle}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        item.active
                          ? 'border-cyan-400/45 bg-cyan-500/12 text-white'
                          : 'border-white/8 bg-[#0b1310] text-slate-400 hover:border-white/20 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-num flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${
                            item.active
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="font-medium">{item.label}</span>
                      </div>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded ${
                          item.active ? 'bg-cyan-500 text-slate-950' : 'border border-white/20'
                        }`}
                      >
                        {item.active && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Wet Ruins 6-Item Stack */}
              <div className="rounded-xl border border-emerald-500/25 bg-[#0f1916] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CloudRain className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-xs font-bold tracking-wide text-emerald-300">
                      Wet Ruins Stack
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset('wetRuins')}
                    className="cursor-pointer rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Apply All
                  </button>
                </div>
                <div className="space-y-1.5">
                  {wetRuinsStack.map((item) => (
                    <button
                      key={item.num}
                      type="button"
                      onClick={item.toggle}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        item.active
                          ? 'border-emerald-400/45 bg-emerald-500/12 text-white'
                          : 'border-white/8 bg-[#0b1310] text-slate-400 hover:border-white/20 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-num flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${
                            item.active
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="font-medium">{item.label}</span>
                      </div>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded ${
                          item.active ? 'bg-emerald-500 text-slate-950' : 'border border-white/20'
                        }`}
                      >
                        {item.active && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {CORE_EFFECTS.map(({ key, label }) => {
                const enabled = settings[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => patch({ [key]: !enabled })}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      enabled
                        ? 'border-amber-400/55 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-[#0f1916] text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    <span className="leading-tight">{label}</span>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${
                        enabled ? 'bg-amber-400 text-slate-950' : 'border border-white/25'
                      }`}
                    >
                      {enabled && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Intensity Sliders */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#0f1916] p-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300">Bloom Strength</span>
                <span className="font-mono-num text-amber-300">
                  {Math.round(settings.bloomStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.bloomStrength * 100)}
                onChange={(e) =>
                  patch({ bloom: true, bloomStrength: Number(e.target.value) / 100 })
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-400"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300">Color Grade</span>
                <span className="font-mono-num text-cyan-300">
                  {Math.round(settings.colorGradeStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.colorGradeStrength * 100)}
                onChange={(e) =>
                  patch({ colorGrade: true, colorGradeStrength: Number(e.target.value) / 100 })
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-cyan-400"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300">Rain Intensity</span>
                <span className="font-mono-num text-emerald-300">
                  {Math.round(settings.rainIntensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.rainIntensity * 100)}
                onChange={(e) =>
                  patch({ rainParticles: true, rainIntensity: Number(e.target.value) / 100 })
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
