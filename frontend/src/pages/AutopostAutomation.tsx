import { useState, useEffect, useRef } from 'react';
import {
  ArrowSquareOut,
  FilmSlate,
  Pause,
  Play,
  Robot,
  ShieldCheck,
  Sparkle,
  TerminalWindow,
  Timer,
  Trash,
  YoutubeLogo,
} from '@phosphor-icons/react';
import PageShell from '../components/PageShell';
import TiltCard from '../components/TiltCard';
import { useStaggerGrid } from '../hooks/useAntigravityMotion';

interface AutomationLog {
  id: number;
  log_text: string;
  level: string;
  created_at: string;
}

interface ProcessedVideo {
  id: number;
  original_youtube_id: string;
  original_title: string;
  original_description: string;
  regenerated_title: string;
  youtube_video_id: string;
  processed_at: string;
}

export default function AutopostAutomation() {
  const [running, setRunning] = useState(false);
  const [_keywords, setKeywords] = useState('');
  const [lastKeyword, setLastKeyword] = useState('');
  const [lastStyle, setLastStyle] = useState('');
  const [lastViralScore, setLastViralScore] = useState('');
  const [lastTitle, setLastTitle] = useState('');
  const [lastYoutubeId, setLastYoutubeId] = useState('');
  const [progress, setProgress] = useState(0);
  const [progressStage, setProgressStage] = useState('Idle');
  const [currentPage, setCurrentPage] = useState(1);
  const [_intervalMin, setIntervalMin] = useState(10);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [processed, setProcessed] = useState<ProcessedVideo[]>([]);

  const [togglingState, setTogglingState] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const backendUrl = window.location.origin.replace(':5173', ':8000').replace(':5174', ':8000');

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/automation/status`);
      if (!res.ok) throw new Error('Failed to load status');
      const data = await res.json();
      setRunning(data.running);
      setKeywords(data.keywords || '');
      setLastKeyword(data.last_keyword || '');
      setLastStyle(data.last_style || '');
      setLastViralScore(data.last_viral_score || '');
      setLastTitle(data.last_title || '');
      setLastYoutubeId(data.last_youtube_id || '');
      setProgress(typeof data.progress === 'number' ? data.progress : 0);
      setProgressStage(data.progress_stage || 'Idle');
      setIntervalMin(Math.round((data.interval_seconds || 600) / 60));
      setLogs(data.logs || []);
      setProcessed(data.processed || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, running ? 2000 : 5000);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    const total = Math.max(1, Math.ceil(processed.length / 5));
    if (currentPage > total) {
      setCurrentPage(total);
    }
  }, [processed.length, currentPage]);

  const handleToggleAutomation = async () => {
    setTogglingState(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const endpoint = running ? '/api/automation/stop' : '/api/automation/start';
      const res = await fetch(`${backendUrl}${endpoint}`, { method: 'POST' });
      if (!res.ok) throw new Error('Operation failed');
      const data = await res.json();
      setSuccessMsg(data.message);
      fetchStatus();
    } catch {
      setErrorMsg('Failed to change automation state.');
    } finally {
      setTogglingState(false);
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm('Are you sure you want to clear the logs console?')) return;
    try {
      await fetch(`${backendUrl}/api/automation/clear-logs`, { method: 'POST' });
      fetchStatus();
    } catch {
      console.error('Failed to clear logs');
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleString();
    } catch {
      return isoStr;
    }
  };

  const statsGridRef = useRef<HTMLDivElement>(null);
  useStaggerGrid(statsGridRef, '[data-ag-card]', [], 0.06);

  const itemsPerPage = 5;
  const totalPages = Math.ceil(processed.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProcessed = processed.slice(startIndex, startIndex + itemsPerPage);

  return (
    <PageShell
      title="Autopost Automation"
      headerActions={
        <button
          type="button"
          onClick={handleToggleAutomation}
          disabled={togglingState}
          className={running ? 'btn-danger text-xs py-2 px-4' : 'btn-primary text-xs py-2 px-4'}
        >
          {togglingState ? (
            <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" aria-hidden="true" />
          ) : running ? (
            <>
              <Pause size={15} weight="fill" aria-hidden="true" />
              Stop Bot
            </>
          ) : (
            <>
              <Play size={15} weight="fill" aria-hidden="true" />
              Start Single-Post Bot
            </>
          )}
        </button>
      }
    >
      <div className="space-y-6 pb-8">
        {/* Intro Banner */}
        <div className="glass-panel p-6 mesh-gradient flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-50 flex items-center gap-2.5 flex-wrap">
              <Robot size={22} weight="regular" className="text-emerald-400" aria-hidden="true" />
              <span>Autopost Automation Studio</span>
              <span className="badge badge-cyan font-mono">1-Post Mode</span>
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Discovers the top viral Short candidate, generates an original script, compiles 9:16 video, publishes one Short to YouTube, and automatically stops.
            </p>
          </div>
          <span className={`badge ${running ? 'badge-green' : 'badge-slate'} font-mono self-start md:self-center`}>
            {running ? 'POSTING 1 SHORT' : 'IDLE'}
          </span>
        </div>

        {/* Status Messages */}
        {errorMsg && (
          <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-sm backdrop-blur-md">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm backdrop-blur-md">
            {successMsg}
          </div>
        )}

        {/* Grid Stats */}
        <div ref={statsGridRef} className="grid grid-cols-1 md:grid-cols-3 gap-5 perspective-1000">
          <TiltCard data-ag-card className="stat-card p-5 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">Engine Status</span>
              <div className="text-lg font-bold text-slate-50 mt-1 flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full ${running ? 'bg-emerald-400 shadow-[0_0_8px_rgba(34,197,94,0.8)]' : 'bg-slate-500'}`}
                />
                {running ? 'Running Automatically' : 'Inactive'}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-800/80 border border-white/10 flex items-center justify-center text-emerald-400">
              <Robot size={22} weight="regular" aria-hidden="true" />
            </div>
          </TiltCard>

          <TiltCard data-ag-card className="stat-card p-5 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">Total Processed Shorts</span>
              <div className="text-2xl font-bold text-slate-50 mt-1 font-mono tabular-nums">
                {processed.length} Videos
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-800/80 border border-white/10 flex items-center justify-center text-sky-400">
              <FilmSlate size={22} weight="regular" aria-hidden="true" />
            </div>
          </TiltCard>

          <TiltCard data-ag-card className="stat-card p-5 flex items-center justify-between">
            <div className="min-w-0">
              <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">Viral Candidate Engine</span>
              <div className="text-lg font-bold text-emerald-300 mt-1 flex items-center gap-2 flex-wrap">
                <span>{lastViralScore ? `Score ${lastViralScore}/100` : 'Auto Gemini AI'}</span>
                {lastStyle && (
                  <span className="badge badge-cyan font-mono text-[10px]">
                    {lastStyle.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5 truncate max-w-[240px]" title={lastTitle || lastKeyword}>
                {lastTitle ? (
                  lastYoutubeId ? (
                    <a
                      href={`https://youtube.com/shorts/${lastYoutubeId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-300 hover:underline"
                    >
                      Last: {lastTitle}
                    </a>
                  ) : (
                    `Last: ${lastTitle}`
                  )
                ) : (
                  `Topic: ${lastKeyword || 'Auto-generating...'}`
                )}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <Sparkle size={22} weight="regular" aria-hidden="true" />
            </div>
          </TiltCard>
        </div>

        {/* Pipeline Progress Bar */}
        {(running || progress > 0) && (
          <div className="glass-panel p-5 space-y-3 border-emerald-400/30">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full ${
                    progress >= 100 ? 'bg-emerald-400' : 'bg-sky-400 animate-pulse'
                  }`}
                />
                <span className="text-sm font-semibold text-slate-100">{progressStage}</span>
              </div>
              <span className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
                {progress}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Autopost pipeline progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="w-full h-2.5 rounded-full bg-slate-900/90 border border-white/10 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Layout: Config vs Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-panel p-6 space-y-4 text-slate-300">
            <h3 className="text-base font-bold text-slate-50 flex items-center justify-between gap-2">
              <span>Automation Engine Info</span>
              <span className="badge badge-green font-mono">Gemini Active</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div className="bg-slate-900/75 p-3.5 rounded-xl border border-emerald-400/25">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                    <Sparkle size={14} weight="regular" aria-hidden="true" />
                    Gemini AI Keywords
                  </span>
                  <span className="badge badge-green text-[10px]">Auto-Applied</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Automatically generates high-converting viral topics across Dark History Mysteries, Dark Psychology, Survival Dilemmas, Sci-Fi What-Ifs, Story Twists, and POV Comedy.
                </p>
              </div>

              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-white/10">
                <span className="font-semibold text-slate-100 flex items-center gap-1.5 mb-1">
                  <ShieldCheck size={14} weight="regular" className="text-sky-400" aria-hidden="true" />
                  Duplication Shield
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Active. Video titles and descriptions are cross-referenced with SQLite history databases to prevent duplicate postings.
                </p>
              </div>

              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-white/10">
                <span className="font-semibold text-slate-100 flex items-center gap-1.5 mb-1">
                  <Timer size={14} weight="regular" className="text-amber-400" aria-hidden="true" />
                  Self-Regulated Delay
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Applied only when no new matching competitor videos are found or search queries fail, preserving YouTube API quota.
                </p>
              </div>
            </div>
          </div>

          {/* Logging Console Terminal */}
          <div className="lg:col-span-2 glass-panel flex flex-col h-[400px] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 shrink-0 bg-slate-900/70">
              <div className="flex items-center gap-2">
                <TerminalWindow size={16} weight="regular" className="text-emerald-400" aria-hidden="true" />
                <span className="text-xs text-slate-200 font-mono font-semibold">automation-worker.log</span>
              </div>
              <button
                type="button"
                onClick={handleClearLogs}
                className="btn-ghost text-xs py-1 px-2.5 text-slate-300 hover:text-white inline-flex items-center gap-1.5"
              >
                <Trash size={14} weight="regular" aria-hidden="true" />
                Clear Console
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-2 bg-slate-950/75 select-text">
              {logs.length === 0 ? (
                <div className="text-slate-400 italic">No automation logs recorded yet. Start the bot to stream logs.</div>
              ) : (
                logs.map((log) => {
                  let color = 'text-slate-200';
                  if (log.level === 'ERROR') color = 'text-red-300 font-semibold';
                  if (log.level === 'WARNING') color = 'text-amber-300';
                  return (
                    <div key={log.id} className="flex gap-2">
                      <span className="text-slate-400 shrink-0">[{formatDate(log.created_at)}]</span>
                      <span className="text-emerald-400 shrink-0">[{log.level}]</span>
                      <span className={color}>{log.log_text}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Processed Videos History Table */}
        <div className="glass-panel p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-50">Regeneration &amp; Upload Logs</h3>
            <span className="text-xs text-slate-400 font-mono font-semibold tabular-nums">
              {processed.length} {processed.length === 1 ? 'video' : 'videos'}
            </span>
          </div>

          {processed.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-white/15 rounded-xl text-slate-400 text-sm">
              No videos processed by the automation bot yet.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 text-xs font-mono font-semibold uppercase tracking-wider">
                      <th className="pb-3 pl-2">Original Competitor Short</th>
                      <th className="pb-3">Regenerated Variant Title</th>
                      <th className="pb-3">YouTube Status</th>
                      <th className="pb-3 pr-2">Processed Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {paginatedProcessed.map((row) => (
                      <tr key={row.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 pl-2 max-w-[250px] truncate">
                          <a
                            href={`https://youtube.com/watch?v=${row.original_youtube_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-300 hover:underline inline-flex items-center gap-1.5"
                          >
                            <YoutubeLogo size={15} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{row.original_title || 'Original Video'}</span>
                          </a>
                        </td>
                        <td className="py-3.5 font-medium text-slate-100">{row.regenerated_title}</td>
                        <td className="py-3.5">
                          {row.youtube_video_id ? (
                            <a
                              href={`https://youtube.com/shorts/${row.youtube_video_id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="badge badge-green hover:opacity-85 inline-flex items-center gap-1"
                            >
                              <span>Shorts Link</span>
                              <ArrowSquareOut size={12} weight="bold" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="badge badge-slate">Local Only</span>
                          )}
                        </td>
                        <td className="py-3.5 text-slate-400 text-xs font-mono pr-2">{formatDate(row.processed_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-1 flex-wrap gap-3">
                  <span className="text-xs text-slate-400 font-mono">
                    Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, processed.length)} of {processed.length} entries
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="btn-secondary py-1.5 px-3 text-xs min-h-[36px]"
                    >
                      Previous
                    </button>

                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }).map((_, i) => {
                        const pageNum = i + 1;
                        const isActive = pageNum === currentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`min-w-[34px] h-9 rounded-lg text-xs font-mono font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-emerald-500 text-slate-950 font-bold'
                                : 'text-slate-300 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="btn-secondary py-1.5 px-3 text-xs min-h-[36px]"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
}
