import { CheckCircle, LinkBreak, PlugsConnected, XCircle } from '@phosphor-icons/react';

interface StatusIndicatorProps {
  serverOnline: boolean;
  youtubeLinked: boolean;
}

export default function StatusIndicator({ serverOnline, youtubeLinked }: StatusIndicatorProps) {
  return (
    <div
      className="mx-3 mb-3 mt-1 p-3 rounded-xl border border-white/10 bg-[#0F172A]/65 backdrop-blur-md space-y-2"
      aria-label="System connection status"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {serverOnline ? (
            <CheckCircle size={15} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle size={15} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs font-medium text-slate-200">
            API Engine
          </span>
        </div>
        <span className={`text-[11px] font-mono font-semibold ${serverOnline ? 'text-emerald-400' : 'text-red-400'}`}>
          {serverOnline ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {youtubeLinked ? (
            <PlugsConnected size={15} weight="fill" className="text-sky-400 shrink-0" aria-hidden="true" />
          ) : (
            <LinkBreak size={15} weight="regular" className="text-amber-400 shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs font-medium text-slate-200">
            YouTube
          </span>
        </div>
        <span className={`text-[11px] font-mono font-semibold ${youtubeLinked ? 'text-sky-300' : 'text-amber-300'}`}>
          {youtubeLinked ? 'LINKED' : 'UNLINKED'}
        </span>
      </div>
    </div>
  );
}
