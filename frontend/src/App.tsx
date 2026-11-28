import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import SpatialBackground from './components/SpatialBackground';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import AutopostAutomation from './pages/AutopostAutomation';
import AutoReplyComments from './pages/AutoReplyComments';
import DeleteShorts from './pages/DeleteShorts';

import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';

type ActiveTab = 'dashboard' | 'autopost' | 'comments' | 'delete_shorts' | 'settings';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine active tab dynamically from URL pathname
  const activeTab = (() => {
    const path = location.pathname.replace('/', '');
    const validTabs: ActiveTab[] = ['dashboard', 'autopost', 'comments', 'delete_shorts', 'settings'];
    
    // Auto-route to settings page if auth query parameters are present (from YouTube OAuth redirect)
    const params = new URLSearchParams(location.search);
    if (params.has('auth')) {
      return 'settings';
    }
    if (validTabs.includes(path as ActiveTab)) {
      return path as ActiveTab;
    }
    return 'dashboard';
  })() as ActiveTab;

  const setActiveTab = (tab: ActiveTab) => {
    navigate(`/${tab}`);
  };

  const [backendUrl] = useState<string>('http://localhost:8000');

  const [status, setStatus] = useState<{
    status: string;
    youtube_authenticated: boolean;
    client_secrets_configured: boolean;
  }>({
    status: 'checking',
    youtube_authenticated: false,
    client_secrets_configured: false
  });

  const [channelData, setChannelData] = useState<any>(null);
  const [channelLoading, setChannelLoading] = useState<boolean>(false);
  const [settings, setSettings] = useState<{
    gemini_api_key_configured: boolean;
    pexels_api_key_configured: boolean;
    replicate_api_token_configured: boolean;
    youtube_client_secrets_configured: boolean;
    client_id: string;
  }>({
    gemini_api_key_configured: false,
    pexels_api_key_configured: false,
    replicate_api_token_configured: false,
    youtube_client_secrets_configured: false,
    client_id: ''
  });

  // Fetch status and settings on load
  const fetchStatusAndSettings = async (shouldFetchChannel = false) => {
    try {
      const resStatus = await fetch(`${backendUrl}/api/status`);
      const dataStatus = await resStatus.json();
      setStatus(dataStatus);

      const resSettings = await fetch(`${backendUrl}/api/settings`);
      const dataSettings = await resSettings.json();
      setSettings(dataSettings);

      if (shouldFetchChannel && dataStatus.youtube_authenticated) {
        fetchChannelData();
      }
    } catch (err) {
      console.error('Error fetching backend status:', err);
    }
  };

  const fetchChannelData = async () => {
    setChannelLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/youtube/channel`);
      if (res.ok) {
        const data = await res.json();
        setChannelData(data);
      } else {
        console.error('Failed to fetch channel data');
      }
    } catch (err) {
      console.error('Error fetching channel data:', err);
    } finally {
      setChannelLoading(false);
    }
  };

  // States for tracking background posting automation jobs
  const [activePostings, setActivePostings] = useState<Record<string, string>>(() => {
    try {
      const stored = sessionStorage.getItem('active_postings');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  const [runningJobs, setRunningJobs] = useState<any[]>([]);
  const [showProgressWidget, setShowProgressWidget] = useState(true);
  const [postingToast, setPostingToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    sessionStorage.setItem('active_postings', JSON.stringify(activePostings));
  }, [activePostings]);

  // Polling hook to query background job status from backend
  useEffect(() => {
    const trackedJobIds = Object.keys(activePostings);
    if (trackedJobIds.length === 0) {
      setRunningJobs([]);
      return;
    }

    const fetchRunningJobs = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/video/jobs`);
        if (res.ok) {
          const data = await res.json();
          const allJobs = data.jobs || [];
          
          // Filter jobs that match our session active listings
          const matches = allJobs.filter((job: any) => trackedJobIds.includes(job.job_id));
          setRunningJobs(matches);
        }
      } catch (err) {
        console.error('Error fetching matching jobs:', err);
      }
    };

    fetchRunningJobs();
    const interval = setInterval(fetchRunningJobs, 3000);
    return () => clearInterval(interval);
  }, [backendUrl, activePostings]);

  const handleStartPosting = async (idea: any) => {
    if (!status.youtube_authenticated) {
      setPostingToast({ message: "YouTube account is not linked! Go to Settings to link your account.", type: "error" });
      setTimeout(() => setPostingToast(null), 5000);
      return;
    }

    setPostingToast({ message: `Queuing auto-generation & upload for: "${idea.title}"...`, type: "success" });
    setTimeout(() => setPostingToast(null), 5000);

    try {
      const res = await fetch(`${backendUrl}/api/video/viral-ideas/auto-generate-post`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt_query: idea.prompt_query,
          idea_title: idea.title
        })
      });

      if (res.ok) {
        const data = await res.json();
        const jobId = data.job_id;
        setActivePostings(prev => ({
          ...prev,
          [jobId]: idea.title
        }));
        setShowProgressWidget(true);
      } else {
        const err = await res.json();
        setPostingToast({ message: err.detail || 'Failed to queue automatic publishing.', type: "error" });
        setTimeout(() => setPostingToast(null), 5000);
      }
    } catch (err: any) {
      setPostingToast({ message: err.message || 'Connection to backend failed.', type: "error" });
      setTimeout(() => setPostingToast(null), 5000);
    }
  };

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    fetchStatusAndSettings(true);
    const toggleHandler = () => setMobileSidebarOpen((prev) => !prev);
    window.addEventListener('toggle_mobile_sidebar', toggleHandler);
    return () => window.removeEventListener('toggle_mobile_sidebar', toggleHandler);
  }, []);

  return (
    <>
      <SpatialBackground />
      <div className="app-shell">
        {/* Fixed Floating Glass Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          status={status}
          channelName={channelData?.title}
          channelThumbnail={channelData?.thumbnail}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

      {/* Main Column: Header + Scrollable Content */}
      <div className="main-column">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={
            <Dashboard 
              channelData={channelData} 
              loading={channelLoading} 
              onRefresh={fetchChannelData}
              onNavigate={setActiveTab}
              youtubeAuthenticated={status.youtube_authenticated}
              onLoadDemo={setChannelData}
              backendUrl={backendUrl}
              onStartPosting={handleStartPosting}
            />
          } />
          <Route path="/autopost" element={
            <AutopostAutomation />
          } />
          <Route path="/comments" element={
            <AutoReplyComments />
          } />
          <Route path="/delete_shorts" element={
            <DeleteShorts />
          } />
          <Route path="/settings" element={
            <Settings 
              backendUrl={backendUrl} 
              settings={settings} 
              status={status}
              onUpdate={fetchStatusAndSettings}
            />
          } />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>

      {/* ━━━ Global Floating Progress Widget ━━━ */}
      {runningJobs.length > 0 && showProgressWidget && (
        <div
          role="region"
          aria-label="Active background posting jobs"
          className="fixed bottom-6 right-6 z-[999] w-80 glass-panel border border-emerald-400/35 shadow-glass-lg p-4 animate-slide-up flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">Posting Status</span>
            </div>
            <button 
              type="button"
              onClick={() => setShowProgressWidget(false)}
              className="text-slate-300 hover:text-white text-xs cursor-pointer bg-transparent border-0 px-2 py-1 rounded-lg"
            >
              Minimize
            </button>
          </div>

          <div className="flex flex-col gap-4 max-h-60 overflow-y-auto pr-1">
            {runningJobs.map((job) => {
              const title = activePostings[job.job_id] || `Job #${job.job_id.substring(0, 8)}`;
              const latestLog = job.logs && job.logs.length > 0 ? job.logs[job.logs.length - 1] : 'Queueing job...';
              const isFinished = ['completed', 'failed'].includes(job.status);
              
              return (
                <div key={job.job_id} className="flex flex-col gap-2 border-b border-white/10 pb-2 last:border-0 last:pb-0">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-slate-100 line-clamp-1 flex-1">{title}</span>
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                      job.status === 'completed' ? 'text-emerald-200 bg-emerald-500/20' :
                      job.status === 'failed' ? 'text-red-200 bg-red-500/20' :
                      'text-sky-200 bg-sky-500/20'
                    }`}>
                      {job.status}
                    </span>
                  </div>

                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        job.status === 'failed' ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-500 to-sky-400'
                      }`}
                      style={{ width: `${job.progress || 0}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-400 truncate max-w-[200px]" title={latestLog}>{latestLog}</span>
                    <span className="text-emerald-300 font-bold font-mono tabular-nums">{job.progress || 0}%</span>
                  </div>

                  {isFinished && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivePostings(prev => {
                          const next = { ...prev };
                          delete next[job.job_id];
                          return next;
                        });
                      }}
                      className="text-[11px] font-semibold text-slate-300 hover:text-white mt-1 border border-white/10 hover:border-white/25 rounded-lg py-1.5 text-center transition-colors cursor-pointer bg-transparent"
                    >
                      Clear Progress
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ━━━ Global Floating Minimized Tab ━━━ */}
      {runningJobs.length > 0 && !showProgressWidget && (
        <button 
          type="button"
          onClick={() => setShowProgressWidget(true)}
          className="fixed bottom-6 right-6 z-[999] glass-panel border border-emerald-400/35 px-4 py-2.5 rounded-xl text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-glass-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Posting progress ({runningJobs.filter(j => !['completed', 'failed'].includes(j.status)).length} active)
        </button>
      )}

      {/* ━━━ Global Posting Toast ━━━ */}
      {postingToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 p-4 rounded-2xl backdrop-blur-xl shadow-2xl border text-sm max-w-sm animate-slide-in ${
          postingToast.type === 'success' 
            ? 'bg-emerald-950/85 border-emerald-400/40 text-emerald-100' 
            : 'bg-red-950/85 border-red-400/40 text-red-100'
        }`}>
          {postingToast.message}
        </div>
      )}
    </div>
    </>
  );
}
