import { useState } from 'react';

interface IsometricStageProps {
  onSelectStage?: (stageId: string) => void;
}

const PIPELINE_LAYERS = [
  {
    id: 'autopost',
    step: '01',
    title: 'Autopost AI Engine',
    detail: 'Auto script & 9:16 publish',
    accent: 'from-emerald-500/25 to-slate-800/90 border-emerald-400/45 text-emerald-100',
    dot: 'bg-emerald-400',
    zBase: 0,
  },
  {
    id: 'comments',
    step: '02',
    title: 'Auto Reply Bot',
    detail: 'AI + keyword responses',
    accent: 'from-sky-500/25 to-slate-800/90 border-sky-400/45 text-sky-100',
    dot: 'bg-sky-400',
    zBase: 28,
  },
  {
    id: 'delete_shorts',
    step: '03',
    title: 'Channel Manager',
    detail: 'Cleanup & Shorts audit',
    accent: 'from-slate-600/40 to-slate-800/95 border-slate-300/35 text-slate-100',
    dot: 'bg-amber-400',
    zBase: 56,
  },
];

/**
 * Interactive 3D isometric layered pipeline showcase using Glassmorphism Z-depth.
 */
export default function IsometricStage({ onSelectStage }: IsometricStageProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="relative flex flex-col items-center justify-center py-3 px-2 select-none"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div className="perspective-1000 w-[230px] h-[180px] flex items-center justify-center">
        <div
          className="relative w-[176px] h-[114px] preserve-3d transition-transform duration-500 ease-out"
          style={{
            transform: expanded
              ? 'rotateX(44deg) rotateZ(-26deg) scale(1.03)'
              : 'rotateX(56deg) rotateZ(-38deg)',
          }}
        >
          {PIPELINE_LAYERS.map((layer, index) => {
            const zOffset = expanded ? layer.zBase + index * 14 : layer.zBase;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onSelectStage?.(layer.id)}
                className={`absolute inset-0 rounded-xl border bg-gradient-to-br ${layer.accent} backdrop-blur-md p-3 text-left flex flex-col justify-between transition-transform duration-500 ease-out cursor-pointer shadow-[0_16px_32px_rgba(2,6,23,0.5)]`}
                style={{
                  transform: `translateZ(${zOffset}px)`,
                }}
                aria-label={`Open ${layer.title}: ${layer.detail}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest opacity-85">
                    Layer {layer.step}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${layer.dot}`} aria-hidden="true" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">{layer.title}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{layer.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mt-1">
        {expanded ? 'Z-Stack Expanded · Click Layer' : 'Hover to Inspect Stack'}
      </span>
    </div>
  );
}
