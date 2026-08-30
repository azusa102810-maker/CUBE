import React, { useRef } from 'react';
import { AnimationPhase, MoveNotation, BackgroundStyle } from '../types';
import { ChoreographerState, SCRAMBLE_MOVES, SOLVE_MOVES } from '../cube/Choreographer';
import { textureAtlas } from '../cube/PixelTextureAtlas';
import { 
  RotateCcw, Sparkles, Layers, Image as ImageIcon, 
  Sun, Moon, Upload, RefreshCw 
} from 'lucide-react';

interface OverlayHUDProps {
  state: ChoreographerState;
  fps: number;
  onRestart: () => void;
  speed: number;
  onSpeedChange: (newSpeed: number) => void;
  bgStyle: BackgroundStyle;
  onBgStyleChange: (style: BackgroundStyle) => void;
  onCustomImageUpload: (img: HTMLImageElement) => void;
  onResetCustomImage: () => void;
  hasCustomImage: boolean;
}

export const OverlayHUD: React.FC<OverlayHUDProps> = ({
  state,
  fps,
  onRestart,
  speed,
  onSpeedChange,
  bgStyle,
  onBgStyleChange,
  onCustomImageUpload,
  onResetCustomImage,
  hasCustomImage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        onCustomImageUpload(img);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const getPhaseBadge = () => {
    switch (state.phase) {
      case AnimationPhase.INITIAL_SOLVED:
        return {
          title: 'PHASE 1 : SOLVED PREVIEW',
          desc: 'Observing initial solved pixel slices (2.0s)',
          color: bgStyle === 'studio_light'
            ? 'from-blue-600/15 to-sky-600/10 text-blue-900 border-blue-400/40 bg-white/75'
            : 'from-sky-500/20 to-blue-500/10 text-sky-300 border-sky-500/30 bg-slate-950/70',
          dot: 'bg-sky-500',
        };
      case AnimationPhase.SCRAMBLE:
        return {
          title: 'PHASE 2 : SCRAMBLE SEQUENCE',
          desc: `Disassembling 3x3 pixel slices (${state.moveIndex + 1}/10)`,
          color: bgStyle === 'studio_light'
            ? 'from-amber-600/15 to-orange-600/10 text-amber-900 border-amber-400/40 bg-white/75'
            : 'from-amber-500/20 to-orange-500/10 text-amber-300 border-amber-500/30 bg-slate-950/70',
          dot: 'bg-amber-500 animate-pulse',
        };
      case AnimationPhase.PAUSE:
        return {
          title: 'PHASE 3 : SCRAMBLED PAUSE',
          desc: 'Scrambled pixel slices inspection (2.0s)',
          color: bgStyle === 'studio_light'
            ? 'from-purple-600/15 to-indigo-600/10 text-purple-900 border-purple-400/40 bg-white/75'
            : 'from-purple-500/20 to-indigo-500/10 text-purple-300 border-purple-500/30 bg-slate-950/70',
          dot: 'bg-purple-500',
        };
      case AnimationPhase.SOLVE:
        return {
          title: 'PHASE 4 : SOLVE SEQUENCE',
          desc: `Reassembling pixel artwork to solved state (${state.moveIndex + 1}/10)`,
          color: bgStyle === 'studio_light'
            ? 'from-emerald-600/15 to-teal-600/10 text-emerald-900 border-emerald-400/40 bg-white/75'
            : 'from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-500/30 bg-slate-950/70',
          dot: 'bg-emerald-500 animate-pulse',
        };
      case AnimationPhase.FINAL_SOLVED:
        return {
          title: 'PHASE 5 : SOLVED & ROTATING',
          desc: 'Pixel slices perfectly aligned. Continuing continuous slow rotation.',
          color: bgStyle === 'studio_light'
            ? 'from-cyan-600/15 to-blue-600/10 text-cyan-950 border-cyan-400/50 bg-white/80'
            : 'from-cyan-500/20 to-emerald-500/10 text-cyan-300 border-cyan-500/30 bg-slate-950/70',
          dot: 'bg-cyan-500 shadow-[0_0_8px_#00bcd4]',
        };
    }
  };

  const badge = getPhaseBadge();
  const currentSequence = state.phase === AnimationPhase.SCRAMBLE 
    ? SCRAMBLE_MOVES 
    : state.phase === AnimationPhase.SOLVE 
    ? SOLVE_MOVES 
    : null;

  const isLight = bgStyle === 'studio_light';

  return (
    <div id="rubiks-overlay-hud" className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Top Header Bar */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        {/* Title & Glass Shading Meta */}
        <div className={`flex items-center gap-3 backdrop-blur-md px-4 py-2.5 rounded-2xl border shadow-xl ${
          isLight ? 'bg-white/80 border-slate-300/80 text-slate-900 shadow-slate-200/50' : 'bg-black/40 border-white/10 text-slate-100 shadow-2xl'
        }`}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wider uppercase flex items-center gap-2">
              <span>Rubik's Cube Pixel Slice</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30">
                3×3 Pixel Slices
              </span>
            </h1>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Liquid Crystal Glass • 2D Perspective Projection
            </p>
          </div>
        </div>

        {/* Live Phase Indicator */}
        <div className={`px-4 py-2 rounded-2xl border bg-gradient-to-r ${badge.color} backdrop-blur-md shadow-xl flex items-center gap-3`}>
          <span className={`w-2.5 h-2.5 rounded-full ${badge.dot}`} />
          <div>
            <div className="text-[11px] font-mono font-bold tracking-wider">{badge.title}</div>
            <div className="text-[11px] opacity-80">{badge.desc}</div>
          </div>
        </div>
      </header>

      {/* Center Move Display (when a turn is actively executing) */}
      {state.currentMove && (
        <div className="self-center flex flex-col items-center">
          <div className="relative group">
            <div className="absolute -inset-4 bg-cyan-500/20 rounded-full blur-xl animate-pulse" />
            <div className={`relative px-6 py-3 border rounded-2xl backdrop-blur-xl flex items-center gap-4 shadow-2xl ${
              isLight 
                ? 'bg-white/85 border-cyan-500/40 text-slate-900 shadow-cyan-900/10' 
                : 'bg-slate-950/80 border-cyan-400/40 text-slate-100'
            }`}>
              <span className={`text-xs font-mono tracking-widest uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                ACTIVE TURN
              </span>
              <span className="text-3xl font-black font-mono text-transparent bg-clip-text bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-600 dark:from-white dark:via-cyan-200 dark:to-cyan-400">
                {state.currentMove}
              </span>
              <div className={`w-16 h-1.5 rounded-full overflow-hidden border ${isLight ? 'bg-slate-200 border-slate-300' : 'bg-slate-800 border-white/10'}`}>
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-75"
                  style={{ width: `${Math.round(state.moveProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Control & Timeline Tray */}
      <footer className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4">
        {/* Notation Sequence Timeline */}
        <div className={`flex-1 max-w-2xl backdrop-blur-md p-3.5 rounded-2xl border shadow-xl ${
          isLight ? 'bg-white/80 border-slate-300/80 text-slate-800' : 'bg-black/40 border-white/10 text-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-[11px] font-mono font-medium flex items-center gap-1.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              <Layers className="w-3.5 h-3.5 text-cyan-500" />
              {state.phase === AnimationPhase.SCRAMBLE ? 'SCRAMBLE CHOREOGRAPHY (10 MOVES)' :
               state.phase === AnimationPhase.SOLVE ? 'SOLVE CHOREOGRAPHY (10 MOVES)' :
               'NOTATION SEQUENCER'}
            </span>
            <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
              White(U) • Pixel Cat(F) • Red(R)
            </span>
          </div>

          {/* Sequence Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {(currentSequence || SCRAMBLE_MOVES).map((move, idx) => {
              const isCurrent = currentSequence && state.moveIndex === idx && state.currentMove;
              const isPassed = currentSequence && state.moveIndex > idx;
              
              let chipStyle = isLight 
                ? 'bg-slate-100 text-slate-400 border-slate-200'
                : 'bg-slate-900/60 text-slate-500 border-slate-800';

              if (isCurrent) {
                chipStyle = 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-200 border-cyan-500 scale-110 shadow-[0_0_12px_rgba(0,180,255,0.4)]';
              } else if (isPassed) {
                chipStyle = isLight
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                  : 'bg-emerald-950/40 text-emerald-400 border-emerald-700/50';
              }

              return (
                <div
                  key={`${move}-${idx}`}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold transition-all duration-200 ${chipStyle}`}
                >
                  {move}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Action Tools Tray */}
        <div className={`pointer-events-auto flex flex-wrap items-center gap-2 self-end backdrop-blur-md p-2 rounded-2xl border shadow-xl ${
          isLight ? 'bg-white/85 border-slate-300/80 text-slate-800' : 'bg-black/50 border-white/10 text-slate-200'
        }`}>
          {/* Custom Image Upload for 3x3 Pixel Slicing */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />

          <button
            id="upload-custom-slice-btn"
            onClick={() => fileInputRef.current?.click()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
              hasCustomImage 
                ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/40' 
                : isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 border-white/10'
            }`}
            title="Upload custom image to slice into 3x3 pixel blocks"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-500" />
            <span>{hasCustomImage ? 'Custom Sliced' : 'Custom Image'}</span>
          </button>

          {hasCustomImage && (
            <button
              id="reset-pixel-cat-btn"
              onClick={onResetCustomImage}
              className="p-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-600 dark:text-slate-300 text-xs transition-all cursor-pointer"
              title="Reset to default Pixel Cat texture"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Theme Switcher (Studio Light vs Obsidian Dark) */}
          <button
            id="toggle-background-style-btn"
            onClick={() => onBgStyleChange(isLight ? 'obsidian_dark' : 'studio_light')}
            className={`p-2 rounded-xl border text-xs transition-all cursor-pointer ${
              isLight 
                ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 border-amber-300' 
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-white/10'
            }`}
            title={isLight ? 'Switch to Dark Obsidian Glass' : 'Switch to Studio Light (Reference)'}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
          </button>

          {/* Restart Button */}
          <button
            id="restart-sequence-btn"
            onClick={onRestart}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-medium transition-all active:scale-95 shadow-md shadow-cyan-600/20 cursor-pointer"
            title="Replay sequence from beginning"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          {/* Speed Selector */}
          <div className={`flex items-center gap-1 p-1 rounded-xl border text-xs font-mono ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/70 border-white/5'
          }`}>
            {[1.0, 1.5, 2.0].map((s) => (
              <button
                key={s}
                id={`speed-${s}x-btn`}
                onClick={() => onSpeedChange(s)}
                className={`px-1.5 py-0.5 rounded-lg transition-all cursor-pointer ${
                  speed === s 
                    ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 font-bold border border-cyan-500/40' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* FPS Badge */}
          <div className={`px-2 py-1 text-[11px] font-mono rounded-xl border ${
            isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-900/40 text-slate-400 border-white/5'
          }`}>
            {fps} <span className="text-[9px] text-slate-400">FPS</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
