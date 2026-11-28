import React, { useRef } from 'react';
import {
  ArrowRight,
  ArrowsClockwise,
  Bell,
  ChartBar,
  CheckCircle,
  Eye,
  FilmSlate,
  Flame,
  Info,
  Key,
  LinkSimple,
  Play,
  Robot,
  SealCheck,
  Sparkle,
  Trophy,
  Users,
  VideoCamera,
  Warning,
  X,
  XCircle,
} from '@phosphor-icons/react';
import PageShell from '../components/PageShell';
import TiltCard from '../components/TiltCard';
import IsometricStage from '../components/IsometricStage';
import PerformanceTrendChart from '../components/PerformanceTrendChart';
import { useStaggerGrid } from '../hooks/useAntigravityMotion';

interface ShortVideo {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  publishedAt: string;
  duration: number;
  category_name?: string;
  upload_status?: string;
  rejection_reason?: string;
  region_restricted?: boolean;
  licensed_content?: boolean;
}

interface DashboardProps {
  channelData: any;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (tab: any) => void;
  youtubeAuthenticated: boolean;
  onLoadDemo: (data: any) => void;
  backendUrl: string;
  onStartPosting: (idea: any) => void;
}

/* ── Animated Counter Hook (respects prefers-reduced-motion) ── */
function useCountUp(target: number, duration = 900) {
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    if (!target) {
      setValue(0);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setValue(target);
      return;
    }
    const startTime = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(eased * target));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return value;
}

function TrendWave({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 80 24" fill="none" className="w-16 h-5 opacity-60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 18 Q10 6 20 14 T40 10 T60 16 T80 8" stroke={color} strokeWidth="2" fill="none" />
    </svg>
  );
}

export default function Dashboard({
  channelData,
  loading,
  onRefresh,
  onNavigate,
  youtubeAuthenticated,
  onLoadDemo,
  backendUrl,
  onStartPosting,
}: DashboardProps) {
  const [history, setHistory] = React.useState<any[]>([]);
  const [currentPage, setCurrentPage] = React.useState(1);

  React.useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/video/history`);
        if (res.ok) {
          const data = await res.json();
          setHistory(data.history || []);
        }
      } catch (err) {
        console.error('Error fetching history:', err);
      }
    };
    fetchHistory();
  }, [backendUrl, channelData]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [history.length]);

  const itemsPerPage = 5;
  const totalPages = Math.ceil(history.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedHistory = history.slice(startIndex, startIndex + itemsPerPage);

  const calculateEngagement = (likes: number, comments: number, views: number) => {
    if (!views) return 0;
    return ((likes + comments) / views) * 100;
  };

  const getEngagementBadge = (rate: number) => {
    if (rate >= 5) {
      return {
        cls: 'badge-green',
        label: `${rate.toFixed(1)}%`,
        icon: <Flame size={12} weight="fill" aria-hidden="true" />,
      };
    }
    if (rate >= 2) return { cls: 'badge-amber', label: `${rate.toFixed(1)}%`, icon: null };
    return { cls: 'badge-red', label: `${rate.toFixed(1)}%`, icon: null };
  };

  const getCopyrightStatusBadge = (video: ShortVideo) => {
    if (video.upload_status === 'failed' || video.upload_status === 'rejected') {
      return (
        <span className="badge badge-red uppercase tracking-wider text-[10px]">
          <XCircle size={13} weight="fill" aria-hidden="true" />
          Rejected ({video.rejection_reason || 'Unknown'})
        </span>
      );
    }
    if (video.rejection_reason === 'copyright') {
      return (
        <span className="badge badge-red uppercase tracking-wider text-[10px]">
          <Warning size={13} weight="fill" aria-hidden="true" />
          Copyright Claim
        </span>
      );
    }
    if (video.region_restricted) {
      return (
        <span className="badge badge-amber uppercase tracking-wider text-[10px]">
          <Warning size={13} weight="fill" aria-hidden="true" />
          Region Block
        </span>
      );
    }
    if (video.licensed_content) {
      return (
        <span className="badge badge-cyan uppercase tracking-wider text-[10px]">
          <Info size={13} weight="fill" aria-hidden="true" />
          Partner Claim
        </span>
      );
    }
    return (
      <span className="badge badge-green uppercase tracking-wider text-[10px]">
        <CheckCircle size={13} weight="fill" aria-hidden="true" />
        Clear
      </span>
    );
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const formatNumber = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toLocaleString();
  };

  const getBestPerformingVideo = (shorts: ShortVideo[]) => {
    if (!shorts || shorts.length === 0) return null;
    return [...shorts].sort((a, b) => b.views - a.views)[0];
  };

  const [suggestions, setSuggestions] = React.useState<any[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = React.useState(false);

  const fetchSuggestions = async () => {
    setSuggestionsLoading(true);
    try {
      const storedSecrets = localStorage.getItem('settings_keys');
      let geminiKey = '';
      if (storedSecrets) {
        try {
          const parsed = JSON.parse(storedSecrets);
          geminiKey = parsed.gemini_api_key || '';
        } catch {}
      }

      const res = await fetch(`${backendUrl}/api/video/script/suggest-ideas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_key: geminiKey,
          previous_shorts: channelData?.recent_shorts || [],
          competitor_shorts: [],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions || []);
      } else {
        console.error('Failed to generate suggestions');
      }
    } catch (err) {
      console.error('Error fetching suggestions:', err);
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const bestVideo = channelData?.recent_shorts ? getBestPerformingVideo(channelData.recent_shorts) : null;
  const subCount = useCountUp(channelData?.subscribers || 0);
  const viewCount = useCountUp(channelData?.views || 0);
  const videoCount = useCountUp(channelData?.video_count || 0);

  const kpiGridRef = useRef<HTMLDivElement>(null);
  const suggestionsGridRef = useRef<HTMLDivElement>(null);
  useStaggerGrid(kpiGridRef, '[data-ag-card]', [Boolean(channelData)], 0.06);
  useStaggerGrid(suggestionsGridRef, '[data-ag-card]', [suggestions.length], 0.06);

  const isDemoMode = !youtubeAuthenticated && Boolean(channelData);

  return (
    <PageShell
      title="Dashboard"
      headerActions={
        youtubeAuthenticated ? (
          <button type="button" onClick={onRefresh} className="btn-secondary text-xs py-2 px-3.5" disabled={loading}>
            <ArrowsClockwise size={15} weight="bold" className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6 pb-8">
        {/* ━━━ Connection Banner (Unauthenticated) ━━━ */}
        {!youtubeAuthenticated && !channelData ? (
          <div className="glass-panel p-0 overflow-hidden">
            <div className="mesh-gradient p-8 md:p-10 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] items-center gap-8 relative">
              <div className="flex flex-col items-start text-left gap-5 relative z-10">
                <span className="badge badge-cyan font-mono uppercase tracking-wider">
                  <LinkSimple size={13} weight="bold" aria-hidden="true" />
                  Channel Telemetry Offline
                </span>

                <div>
                  <h2 className="text-2xl md:text-3xl font-bold mb-2.5 leading-tight text-slate-50">
                    Link YouTube to Unlock Live Analytics
                  </h2>
                  <p className="text-slate-300 max-w-[540px] text-[0.95rem] leading-relaxed">
                    Connect your YouTube account so Helios Studio can inspect historical Shorts performance, monitor engagement velocity, and drive automated Shorts pipelines.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 mt-1">
                  <button type="button" onClick={() => onNavigate('settings')} className="btn-primary">
                    <LinkSimple size={17} weight="bold" aria-hidden="true" />
                    Connect YouTube Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mockChannelData = {
                        title: 'CodeCrafters Shorts (Demo)',
                        custom_url: '@codecrafters',
                        thumbnail: 'https://images.pexels.com/photos/577585/pexels-photo-577585.jpeg?auto=compress&cs=tinysrgb&w=150',
                        subscribers: 24500,
                        views: 1845200,
                        video_count: 42,
                        recent_shorts: [
                          {
                            id: 'mock1',
                            title: '3 Secrets Google Engineers Hide From You',
                            publishedAt: '2026-06-25T10:00:00Z',
                            views: 185200,
                            likes: 12400,
                            comments: 420,
                            duration: 24,
                            category_name: 'Science & Technology',
                          },
                          {
                            id: 'mock2',
                            title: 'Why Senior Devs NEVER Use Else Statements',
                            publishedAt: '2026-06-20T10:00:00Z',
                            views: 94100,
                            likes: 6800,
                            comments: 210,
                            duration: 28,
                            category_name: 'Education',
                          },
                          {
                            id: 'mock3',
                            title: 'Stop Using Python Lists! Use This Instead',
                            publishedAt: '2026-06-15T10:00:00Z',
                            views: 312000,
                            likes: 22400,
                            comments: 890,
                            duration: 21,
                            category_name: 'Science & Technology',
                          },
                          {
                            id: 'mock4',
                            title: 'How I Code 10x Faster (Not ChatGPT)',
                            publishedAt: '2026-06-10T10:00:00Z',
                            views: 45100,
                            likes: 3100,
                            comments: 115,
                            duration: 26,
                            category_name: 'Entertainment',
                          },
                        ],
                      };
                      onLoadDemo(mockChannelData);
                    }}
                    className="btn-secondary"
                  >
                    <Key size={17} weight="regular" aria-hidden="true" />
                    Preview with Demo Data
                  </button>
                </div>
              </div>

              <div className="flex justify-center relative z-10">
                <IsometricStage onSelectStage={(stage) => onNavigate(stage)} />
              </div>
            </div>
          </div>
        ) : loading && !channelData ? (
          <div className="flex flex-col items-center justify-center py-20 gap-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400">
              <ArrowsClockwise size={26} weight="bold" className="animate-spin" aria-hidden="true" />
            </div>
            <div className="text-base font-mono font-semibold text-slate-200">
              Fetching Channel Analytics from YouTube API...
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl mt-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-28 rounded-2xl" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* ━━━ Channel Hero Banner ━━━ */}
            {channelData && (
              <div className="glass-panel p-0 overflow-hidden">
                <div className="mesh-gradient p-6 md:p-7 flex items-center justify-between flex-wrap gap-6 relative">
                  <div className="flex items-center gap-5 relative z-10">
                    <div className="relative">
                      <img
                        src={channelData.thumbnail}
                        alt={channelData.title}
                        className="w-[72px] h-[72px] rounded-full border-2 border-emerald-400/60 object-cover shadow-lg"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl md:text-2xl font-bold text-slate-50">{channelData.title}</h2>
                        <SealCheck size={18} weight="fill" className="text-emerald-400 shrink-0" aria-label="Verified channel" />
                        <span className={`badge ${isDemoMode ? 'badge-amber' : 'badge-green'} font-mono`}>
                          {isDemoMode ? 'DEMO SANDBOX' : 'LIVE TELEMETRY'}
                        </span>
                      </div>
                      <p className="text-sky-300 font-mono font-medium text-sm mt-0.5">
                        {channelData.custom_url || `@channel_${channelData.channel_id?.substring(0, 6)}`}
                      </p>
                      <div className="flex items-center flex-wrap gap-4 mt-2 text-xs text-slate-300 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <VideoCamera size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          {channelData.video_count} videos
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Bell size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          {formatNumber(channelData.subscribers)} subs
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Eye size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          {formatNumber(channelData.views)} views
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 relative z-10 flex-wrap">
                    <div className="hidden xl:block">
                      <IsometricStage onSelectStage={(stage) => onNavigate(stage)} />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" onClick={() => onNavigate('autopost')} className="btn-primary">
                        <Robot size={18} weight="bold" aria-hidden="true" />
                        Autopost Automation
                      </button>
                      <button
                        type="button"
                        onClick={fetchSuggestions}
                        className="btn-secondary"
                        disabled={suggestionsLoading}
                      >
                        {suggestionsLoading ? (
                          <ArrowsClockwise size={17} weight="bold" className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkle size={17} weight="regular" className="text-emerald-400" aria-hidden="true" />
                        )}
                        Suggest Next Short
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ━━━ AI Viral Idea Suggestion Drawer ━━━ */}
            {channelData && (suggestionsLoading || suggestions.length > 0) && (
              <div className="glass-panel p-6 border-emerald-400/30 relative animate-slide-up">
                <button
                  type="button"
                  onClick={() => setSuggestions([])}
                  aria-label="Close Gemini AI suggestions"
                  className="absolute top-4 right-4 text-slate-300 hover:text-white hover:bg-white/10 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={16} weight="bold" aria-hidden="true" />
                </button>

                <div className="flex items-start gap-3 mb-4 pr-10">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                    <Sparkle size={20} weight="regular" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-50 mb-0.5">Gemini AI Suggestions</h3>
                    <p className="text-slate-400 text-xs">
                      Tailored concept ideas generated from your channel&apos;s recent metrics and historical Shorts.
                    </p>
                  </div>
                </div>

                {suggestionsLoading && suggestions.length === 0 ? (
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="rounded-xl border border-white/10 p-5 space-y-3">
                        <div className="skeleton h-5 w-20 rounded" />
                        <div className="skeleton h-4 w-full rounded" />
                        <div className="skeleton h-4 w-3/4 rounded" />
                        <div className="skeleton h-16 w-full rounded-lg" />
                        <div className="skeleton h-10 w-full rounded-lg" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div ref={suggestionsGridRef} className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                    {suggestions.map((idea: any, idx: number) => (
                      <TiltCard
                        key={idx}
                        data-ag-card
                        className="glass-card p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <span className="w-6 h-6 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-mono font-bold">
                              {idx + 1}
                            </span>
                            <span className="badge badge-green uppercase tracking-wider">Idea</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-50 mb-2">{idea.title}</h4>
                          <p className="text-xs text-slate-300 mb-2.5 leading-relaxed">
                            <strong className="text-slate-100">Premise:</strong> {idea.concept}
                          </p>
                          <p className="text-xs text-slate-400 italic mb-3">
                            <strong>Hook (0–2s):</strong> &quot;{idea.hook}&quot;
                          </p>
                          <div className="p-3 bg-slate-900/75 rounded-xl text-xs text-emerald-200 border-l-2 border-emerald-400 leading-relaxed">
                            <strong className="text-emerald-300">AI Rationale:</strong> {idea.rationale}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartPosting(idea)}
                          className="btn-primary w-full"
                        >
                          <Play size={15} weight="fill" aria-hidden="true" />
                          Start Posting
                        </button>
                      </TiltCard>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ━━━ Rich Metric Cards & Top Performing Spotlight Card ━━━ */}
            {channelData && (
              <div ref={kpiGridRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 perspective-1000">
                <TiltCard data-ag-card className="stat-card p-6 flex flex-col justify-between min-h-[168px]">
                  <div>
                    <div className="stat-watermark text-emerald-400" aria-hidden="true">
                      <Users size={48} weight="thin" />
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <Users size={16} weight="regular" className="text-emerald-400" aria-hidden="true" />
                      <span className="text-xs text-slate-300 font-mono font-semibold uppercase tracking-wider">
                        Subscribers
                      </span>
                    </div>
                    <h3 className="text-3xl font-bold text-slate-50 font-mono tabular-nums">
                      {subCount.toLocaleString()}
                    </h3>
                  </div>
                  <div className="stat-trend text-slate-400 mt-4">
                    <TrendWave color="#22C55E" />
                    <span className="text-emerald-300 text-xs">Lifetime</span>
                  </div>
                </TiltCard>

                <TiltCard data-ag-card glareColor="rgba(56, 189, 248, 0.14)" className="stat-card p-6 flex flex-col justify-between min-h-[168px]">
                  <div>
                    <div className="stat-watermark text-sky-400" aria-hidden="true">
                      <Eye size={48} weight="thin" />
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <Eye size={16} weight="regular" className="text-sky-400" aria-hidden="true" />
                      <span className="text-xs text-slate-300 font-mono font-semibold uppercase tracking-wider">
                        Total Views
                      </span>
                    </div>
                    <h3 className="text-3xl font-bold text-slate-50 font-mono tabular-nums">
                      {viewCount.toLocaleString()}
                    </h3>
                  </div>
                  <div className="stat-trend text-slate-400 mt-4">
                    <TrendWave color="#38BDF8" />
                    <span className="text-sky-300 text-xs">All time</span>
                  </div>
                </TiltCard>

                <TiltCard data-ag-card glareColor="rgba(148, 163, 184, 0.14)" className="stat-card p-6 flex flex-col justify-between min-h-[168px]">
                  <div>
                    <div className="stat-watermark text-slate-300" aria-hidden="true">
                      <FilmSlate size={48} weight="thin" />
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <FilmSlate size={16} weight="regular" className="text-slate-300" aria-hidden="true" />
                      <span className="text-xs text-slate-300 font-mono font-semibold uppercase tracking-wider">
                        Total Uploads
                      </span>
                    </div>
                    <h3 className="text-3xl font-bold text-slate-50 font-mono tabular-nums">
                      {videoCount.toLocaleString()}
                    </h3>
                  </div>
                  <div className="stat-trend text-slate-400 mt-4">
                    <TrendWave color="#94A3B8" />
                    <span className="text-slate-300 text-xs">Videos</span>
                  </div>
                </TiltCard>

                {bestVideo && (
                  <TiltCard data-ag-card glareColor="rgba(34, 197, 94, 0.16)" className="spotlight-card p-6 flex flex-col justify-between min-h-[168px]">
                    <div>
                      <div className="stat-watermark text-emerald-400" aria-hidden="true">
                        <Trophy size={48} weight="thin" />
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <Trophy size={16} weight="fill" className="text-emerald-400" aria-hidden="true" />
                        <span className="text-xs text-emerald-300 font-mono font-bold uppercase tracking-wider">
                          Top Short
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-50 line-clamp-2 leading-snug" title={bestVideo.title}>
                        {bestVideo.title}
                      </h4>
                    </div>
                    <div className="mt-4 border-t border-white/10 pt-3 flex justify-between items-center font-mono tabular-nums">
                      <div>
                        <span className="text-[11px] text-slate-400 block uppercase font-semibold">Views</span>
                        <span className="text-sm font-bold text-slate-50">{bestVideo.views.toLocaleString()}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block uppercase font-semibold">Engagement</span>
                        <span className="text-sm font-bold text-emerald-300">
                          {calculateEngagement(bestVideo.likes, bestVideo.comments, bestVideo.views).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </TiltCard>
                )}
              </div>
            )}

            {/* ━━━ Accessible Performance Trend Chart (>=4 data points) ━━━ */}
            {channelData?.recent_shorts && (
              <PerformanceTrendChart shorts={channelData.recent_shorts} />
            )}

            {/* ━━━ Recent Shorts Analytics Table ━━━ */}
            {channelData?.recent_shorts && (
              <div className="glass-panel p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-50 flex items-center gap-2.5">
                    <ChartBar size={20} weight="regular" className="text-emerald-400" aria-hidden="true" />
                    Recent Shorts Analytics
                  </h3>
                  <span className="text-xs text-slate-400 font-mono font-semibold tabular-nums">
                    {channelData.recent_shorts.length} shorts
                  </span>
                </div>

                {channelData.recent_shorts.length === 0 ? (
                  <p className="text-slate-400 text-sm">No vertical shorts found in your recent uploads.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left min-w-[800px]">
                      <thead>
                        <tr className="border-b border-white/10 text-xs text-slate-400 font-mono font-semibold uppercase tracking-wider">
                          <th className="pb-3 pt-2">Title</th>
                          <th className="pb-3 pt-2">Category</th>
                          <th className="pb-3 pt-2">Status / Claims</th>
                          <th className="pb-3 pt-2">Date</th>
                          <th className="pb-3 pt-2 text-right">Views</th>
                          <th className="pb-3 pt-2 text-right">Likes</th>
                          <th className="pb-3 pt-2 text-right">Comments</th>
                          <th className="pb-3 pt-2 text-right">Engagement</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {channelData.recent_shorts.map((video: ShortVideo) => {
                          const engRate = calculateEngagement(video.likes, video.comments, video.views);
                          const badge = getEngagementBadge(engRate);
                          return (
                            <tr key={video.id} className="hover:bg-white/[0.03] transition-colors">
                              <td className="py-3.5 font-semibold text-sm text-slate-100 max-w-[280px] truncate">
                                {video.title}
                              </td>
                              <td className="py-3.5 text-xs text-slate-300">{video.category_name || 'Entertainment'}</td>
                              <td className="py-3.5">{getCopyrightStatusBadge(video)}</td>
                              <td className="py-3.5 text-slate-400 text-xs font-mono">{formatDate(video.publishedAt)}</td>
                              <td className="py-3.5 font-bold text-sm text-right font-mono tabular-nums text-slate-100">
                                {video.views.toLocaleString()}
                              </td>
                              <td className="py-3.5 text-slate-300 text-sm text-right font-mono tabular-nums">
                                {video.likes.toLocaleString()}
                              </td>
                              <td className="py-3.5 text-slate-300 text-sm text-right font-mono tabular-nums">
                                {video.comments.toLocaleString()}
                              </td>
                              <td className="py-3.5 text-right font-mono tabular-nums">
                                <span className={`badge ${badge.cls}`}>
                                  {badge.icon}
                                  {badge.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ━━━ Compilation History Table ━━━ */}
            {history.length > 0 && (
              <div className="glass-panel p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-50 flex items-center gap-2.5">
                    <FilmSlate size={20} weight="regular" className="text-sky-400" aria-hidden="true" />
                    Compilation History
                  </h3>
                  <span className="text-xs text-slate-400 font-mono font-semibold tabular-nums">
                    {history.length} videos
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left min-w-[800px]">
                    <thead>
                      <tr className="border-b border-white/10 text-xs text-slate-400 font-mono font-semibold uppercase tracking-wider">
                        <th className="pb-3 pt-2">Title</th>
                        <th className="pb-3 pt-2">Date Compiled</th>
                        <th className="pb-3 pt-2">Filename</th>
                        <th className="pb-3 pt-2">YouTube Status</th>
                        <th className="pb-3 pt-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {paginatedHistory.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                          <td className="py-3.5 font-semibold text-sm text-slate-100 max-w-[280px] truncate">
                            {item.title}
                          </td>
                          <td className="py-3.5 text-slate-400 text-xs font-mono">{formatDate(item.created_at)}</td>
                          <td className="py-3.5 text-slate-400 font-mono text-xs max-w-[180px] truncate">
                            {item.filename}
                          </td>
                          <td className="py-3.5">
                            {item.posted ? (
                              <a
                                href={`https://youtube.com/watch?v=${item.youtube_id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="badge badge-green hover:opacity-85 transition-opacity no-underline"
                              >
                                <CheckCircle size={12} weight="fill" aria-hidden="true" />
                                Posted · {item.youtube_id}
                              </a>
                            ) : (
                              <span className="badge badge-amber">Ready to Post</span>
                            )}
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => onNavigate('autopost')}
                              className="btn-ghost text-emerald-300 hover:text-emerald-200 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              Autopost
                              <ArrowRight size={14} weight="bold" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-2 flex-wrap gap-3">
                    <span className="text-xs text-slate-400 font-mono">
                      Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, history.length)} of {history.length} compilations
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
                              type="button"
                              key={pageNum}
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
              </div>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
