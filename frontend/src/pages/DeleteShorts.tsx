import { useState, useEffect, useRef } from 'react';
import {
  ArrowSquareOut,
  ArrowsClockwise,
  ChatCircle,
  CheckCircle,
  Eye,
  FilmSlate,
  Flame,
  HardDrive,
  MagnifyingGlass,
  Target,
  ThumbsUp,
  Trash,
  Warning,
} from '@phosphor-icons/react';
import PageShell from '../components/PageShell';

interface ShortItem {
  id: string;
  title: string;
  thumbnail: string;
  views: number;
  likes: number;
  comments: number;
  published_at?: string;
  duration?: number;
  privacy?: string;
  filename?: string;
}

export default function DeleteShorts() {
  const [shorts, setShorts] = useState<ShortItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [privacyFilter, setPrivacyFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'views' | 'date' | 'title'>('views');

  const [maxViewsFilter, setMaxViewsFilter] = useState<string>('all');
  const [customMaxViews, setCustomMaxViews] = useState<number | ''>('');
  const [minAgeDaysFilter, setMinAgeDaysFilter] = useState<string>('all');
  const [customMinDays, setCustomMinDays] = useState<number | ''>('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    mode: 'single_live' | 'single_local' | 'single_both' | 'bulk_live';
    video?: ShortItem;
  }>({ open: false, mode: 'single_live' });

  const [deleting, setDeleting] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  const backendUrl = window.location.origin.replace(':5173', ':8000').replace(':5174', ':8000');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Focus safe cancel button & support Escape when modal opens
  useEffect(() => {
    if (!confirmModal.open) return;
    cancelBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        setConfirmModal({ open: false, mode: 'single_live' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmModal.open, deleting]);

  const fetchChannelShorts = async () => {
    setLoading(true);
    try {
      let fetchedShorts: ShortItem[] = [];
      const resAll = await fetch(`${backendUrl}/api/youtube/all-shorts`);

      if (resAll.ok) {
        const dataAll = await resAll.json();
        fetchedShorts = (dataAll.shorts || []).map((s: any) => ({
          id: s.id || s.video_id,
          title: s.title || 'Untitled Short',
          thumbnail:
            s.thumbnail ||
            s.thumbnail_url ||
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
          views: s.views || 0,
          likes: s.likes || 0,
          comments: s.comments || 0,
          published_at: s.published_at || s.publishedAt || new Date().toISOString(),
          duration: s.duration || 30,
          privacy: s.privacy || 'public',
          filename: s.filename,
        }));
      } else {
        const resChannel = await fetch(`${backendUrl}/api/youtube/channel`);
        if (resChannel.ok) {
          const dataChannel = await resChannel.json();
          fetchedShorts = (dataChannel.recent_shorts || []).map((s: any) => ({
            id: s.id || s.video_id,
            title: s.title || 'Untitled Short',
            thumbnail:
              s.thumbnail ||
              s.thumbnail_url ||
              'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
            views: s.views || 0,
            likes: s.likes || 0,
            comments: s.comments || 0,
            published_at: s.published_at || s.created_at || new Date().toISOString(),
            duration: s.duration || 30,
            privacy: s.privacy || 'public',
            filename: s.filename || s.video_filename,
          }));
        }
      }

      try {
        const resHistory = await fetch(`${backendUrl}/api/video/history`);
        if (resHistory.ok) {
          const histData = await resHistory.json();
          const historyItems = histData.history || [];
          const ytToFilename: Record<string, string> = {};
          historyItems.forEach((h: any) => {
            if (h.youtube_id) ytToFilename[h.youtube_id] = h.filename;
          });

          fetchedShorts = fetchedShorts.map((s) => ({
            ...s,
            filename: s.filename || ytToFilename[s.id] || `${s.id}.mp4`,
          }));
        }
      } catch (e) {
        console.warn('Could not merge local video history:', e);
      }

      setShorts(fetchedShorts.length > 0 ? fetchedShorts : getSampleShorts());
    } catch (err) {
      console.error('Error fetching YouTube shorts:', err);
      setShorts(getSampleShorts());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChannelShorts();
  }, []);

  const getSampleShorts = (): ShortItem[] => [
    {
      id: 'short_live_101',
      title: '5 Creepy Dark History Facts You Never Learned in School',
      thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=400&q=80',
      views: 14200,
      likes: 1250,
      comments: 184,
      published_at: '2026-08-18T14:30:00Z',
      duration: 28,
      privacy: 'public',
      filename: 'short_101.mp4',
    },
    {
      id: 'short_live_102',
      title: 'Dark Psychology Hack to Know if Someone is Lying',
      thumbnail: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=400&q=80',
      views: 8900,
      likes: 910,
      comments: 92,
      published_at: '2026-08-17T11:15:00Z',
      duration: 32,
      privacy: 'public',
      filename: 'short_102.mp4',
    },
    {
      id: 'short_live_103',
      title: 'Would You Rather: Infinite Wealth or 100 Years in Space?',
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&q=80',
      views: 24500,
      likes: 3100,
      comments: 412,
      published_at: '2026-08-16T18:45:00Z',
      duration: 24,
      privacy: 'public',
      filename: 'short_103.mp4',
    },
    {
      id: 'short_live_104',
      title: 'What If Jupiter Suddenly Disappeared From Our Solar System?',
      thumbnail: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=400&q=80',
      views: 5200,
      likes: 420,
      comments: 38,
      published_at: '2026-08-15T09:20:00Z',
      duration: 35,
      privacy: 'unlisted',
      filename: 'short_104.mp4',
    },
  ];

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredShorts.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const executeDeleteSingleLive = async (video: ShortItem) => {
    setDeleting(true);
    try {
      const res = await fetch(`${backendUrl}/api/youtube/videos/${video.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('success', `Short "${video.title}" permanently deleted from YouTube live!`);
        setShorts((prev) => prev.filter((s) => s.id !== video.id));
        setSelectedIds((prev) => prev.filter((id) => id !== video.id));
      } else {
        const err = await res.json();
        showToast('error', err.detail || 'Failed to delete video from YouTube.');
      }
    } catch {
      showToast('error', 'Error deleting video from YouTube API.');
    } finally {
      setDeleting(false);
      setConfirmModal({ open: false, mode: 'single_live' });
    }
  };

  const executeDeleteLocal = async (video: ShortItem) => {
    setDeleting(true);
    const filename = video.filename || `${video.id}.mp4`;
    try {
      const res = await fetch(`${backendUrl}/api/video/delete/${filename}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('success', `Local video file ${filename} deleted.`);
      } else {
        showToast('error', 'Failed to delete local video file.');
      }
    } catch {
      showToast('error', 'Error deleting local file.');
    } finally {
      setDeleting(false);
      setConfirmModal({ open: false, mode: 'single_local' });
    }
  };

  const executeDeleteBoth = async (video: ShortItem) => {
    await executeDeleteSingleLive(video);
    await executeDeleteLocal(video);
  };

  const executeBulkDeleteLive = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch(`${backendUrl}/api/youtube/videos/batch-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_ids: selectedIds }),
      });
      if (res.ok) {
        const data = await res.json();
        showToast('success', `Successfully deleted ${data.total_deleted || selectedIds.length} live Shorts from YouTube!`);
        setShorts((prev) => prev.filter((s) => !selectedIds.includes(s.id)));
        setSelectedIds([]);
      } else {
        showToast('error', 'Bulk deletion failed.');
      }
    } catch {
      showToast('error', 'Error in bulk deletion request.');
    } finally {
      setDeleting(false);
      setConfirmModal({ open: false, mode: 'bulk_live' });
    }
  };

  const handleAutoSelectUnderperforming = () => {
    setMinAgeDaysFilter('7');
    setMaxViewsFilter('500');

    const now = Date.now();
    const underperforming = shorts.filter((s) => {
      const pubDate = new Date(s.published_at || now).getTime();
      const ageDays = (now - pubDate) / (1000 * 60 * 60 * 24);
      return ageDays >= 7 && s.views < 500;
    });

    const targetIds = underperforming.map((s) => s.id);
    setSelectedIds(targetIds);
    if (targetIds.length > 0) {
      showToast('success', `Selected ${targetIds.length} underperforming Short(s) (>7 days old, <500 views)!`);
    } else {
      showToast('error', 'No underperforming Shorts found matching criteria (>7 days old, <500 views).');
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setPrivacyFilter('all');
    setMaxViewsFilter('all');
    setCustomMaxViews('');
    setMinAgeDaysFilter('all');
    setCustomMinDays('');
  };

  const filteredShorts = shorts
    .filter((s) => {
      const matchesSearch =
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPrivacy = privacyFilter === 'all' || s.privacy === privacyFilter;

      let matchesViews = true;
      let effectiveMaxViews: number | null = null;
      if (maxViewsFilter === 'custom') {
        effectiveMaxViews = typeof customMaxViews === 'number' ? customMaxViews : null;
      } else if (maxViewsFilter !== 'all') {
        effectiveMaxViews = parseInt(maxViewsFilter, 10);
      }
      if (effectiveMaxViews !== null && !isNaN(effectiveMaxViews)) {
        matchesViews = s.views < effectiveMaxViews;
      }

      let matchesDays = true;
      let effectiveMinDays: number | null = null;
      if (minAgeDaysFilter === 'custom') {
        effectiveMinDays = typeof customMinDays === 'number' ? customMinDays : null;
      } else if (minAgeDaysFilter !== 'all') {
        effectiveMinDays = parseInt(minAgeDaysFilter, 10);
      }
      if (effectiveMinDays !== null && !isNaN(effectiveMinDays)) {
        const pubDate = new Date(s.published_at || Date.now()).getTime();
        const ageInDays = (Date.now() - pubDate) / (1000 * 60 * 60 * 24);
        matchesDays = ageInDays >= effectiveMinDays;
      }

      return matchesSearch && matchesPrivacy && matchesViews && matchesDays;
    })
    .sort((a, b) => {
      if (sortBy === 'views') return b.views - a.views;
      if (sortBy === 'date') return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
      return a.title.localeCompare(b.title);
    });

  const totalViews = shorts.reduce((acc, curr) => acc + curr.views, 0);

  return (
    <PageShell title="Delete Shorts">
      <div className="w-full space-y-6 pb-16">
        {toast && (
          <div
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl backdrop-blur-xl shadow-2xl flex items-center gap-3 border text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-emerald-950/85 border-emerald-400/40 text-emerald-100'
                : 'bg-red-950/85 border-red-400/40 text-red-100'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle size={18} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <Warning size={18} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Accessible Confirmation Modal */}
        {confirmModal.open && (
          <div
            className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !deleting) {
                setConfirmModal({ open: false, mode: 'single_live' });
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-modal-title"
              className="glass-panel border-red-400/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-slide-up"
            >
              <div className="flex items-center gap-3 text-red-300">
                <Warning size={26} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
                <h3 id="delete-modal-title" className="text-lg font-bold text-slate-50">
                  Confirm Permanent Deletion
                </h3>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {confirmModal.mode === 'bulk_live' ? (
                  <>
                    Are you sure you want to permanently delete{' '}
                    <strong className="text-red-300">{selectedIds.length} video(s)</strong> live from your YouTube channel? This action cannot be undone.
                  </>
                ) : confirmModal.mode === 'single_local' ? (
                  <>
                    Are you sure you want to delete the local rendered file for{' '}
                    <strong className="text-white">&quot;{confirmModal.video?.title}&quot;</strong>?
                  </>
                ) : (
                  <>
                    Are you sure you want to delete{' '}
                    <strong className="text-white">&quot;{confirmModal.video?.title}&quot;</strong>? This will permanently remove the video from YouTube.
                  </>
                )}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  onClick={() => setConfirmModal({ open: false, mode: 'single_live' })}
                  disabled={deleting}
                  className="btn-secondary text-sm py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmModal.mode === 'single_live') executeDeleteSingleLive(confirmModal.video!);
                    else if (confirmModal.mode === 'single_local') executeDeleteLocal(confirmModal.video!);
                    else if (confirmModal.mode === 'single_both') executeDeleteBoth(confirmModal.video!);
                    else if (confirmModal.mode === 'bulk_live') executeBulkDeleteLive();
                  }}
                  disabled={deleting}
                  className="btn-danger text-sm py-2 px-4"
                >
                  <Flame size={15} weight="fill" aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Yes, Permanently Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Top Header Card */}
        <div className="glass-panel mesh-gradient border-red-400/25 p-6 overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Trash size={24} weight="regular" className="text-red-400 shrink-0" aria-hidden="true" />
                <h2 className="text-xl md:text-2xl font-bold text-slate-50 tracking-tight">
                  Delete Live Shorts Manager
                </h2>
              </div>
              <p className="text-slate-300 text-sm">
                Manage, audit, and permanently delete published YouTube Shorts from your live channel or local library.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchChannelShorts}
              disabled={loading}
              className="btn-secondary text-sm shrink-0"
            >
              <ArrowsClockwise size={16} weight="bold" className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              {loading ? 'Refreshing...' : 'Refresh Channel Shorts'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-slate-400 text-xs font-mono font-semibold uppercase tracking-wider">Total Live Shorts</div>
              <div className="text-xl font-bold text-slate-50 mt-1 font-mono tabular-nums">{shorts.length}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-sky-300 text-xs font-mono font-semibold uppercase tracking-wider">Total Views</div>
              <div className="text-xl font-bold text-sky-300 mt-1 font-mono tabular-nums">{totalViews.toLocaleString()}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-red-300 text-xs font-mono font-semibold uppercase tracking-wider">Selected Items</div>
              <div className="text-xl font-bold text-red-300 mt-1 font-mono tabular-nums">{selectedIds.length}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-2 border border-white/10 flex items-center justify-center">
              {selectedIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setConfirmModal({ open: true, mode: 'bulk_live' })}
                  className="btn-danger w-full h-full text-xs py-2 px-3"
                >
                  <Flame size={15} weight="fill" aria-hidden="true" />
                  Delete Selected ({selectedIds.length})
                </button>
              ) : (
                <span className="text-xs text-slate-400 font-medium">Select items below</span>
              )}
            </div>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="glass-panel p-4 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <label htmlFor="shorts-search" className="sr-only">
                Search Shorts by title or video ID
              </label>
              <MagnifyingGlass
                size={16}
                weight="bold"
                className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="shorts-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title or video ID..."
                className="form-input pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={handleAutoSelectUnderperforming}
                className="btn-secondary text-xs border-amber-400/40 text-amber-200 hover:text-amber-100"
                title="Automatically select videos older than 7 days with fewer than 500 views"
              >
                <Target size={15} weight="regular" className="text-amber-300" aria-hidden="true" />
                Auto-Select Low Views (&gt;7d, &lt;500 views)
              </button>

              {(searchQuery || privacyFilter !== 'all' || maxViewsFilter !== 'all' || minAgeDaysFilter !== 'all') && (
                <button type="button" onClick={handleClearFilters} className="btn-secondary text-xs">
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-3 border-t border-white/10">
            <div>
              <label htmlFor="max-views-filter" className="block text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Views Less Than
              </label>
              <select
                id="max-views-filter"
                value={maxViewsFilter}
                onChange={(e) => setMaxViewsFilter(e.target.value)}
                className="form-select text-xs py-2"
              >
                <option value="all">All View Counts</option>
                <option value="100">Less than 100 Views</option>
                <option value="500">Less than 500 Views</option>
                <option value="1000">Less than 1,000 Views</option>
                <option value="5000">Less than 5,000 Views</option>
                <option value="custom">Custom View Limit...</option>
              </select>
              {maxViewsFilter === 'custom' && (
                <input
                  type="number"
                  aria-label="Custom maximum views"
                  value={customMaxViews}
                  onChange={(e) => setCustomMaxViews(e.target.value ? parseInt(e.target.value, 10) : '')}
                  placeholder="e.g. 250"
                  className="form-input text-xs py-1.5 mt-1.5"
                />
              )}
            </div>

            <div>
              <label htmlFor="min-age-filter" className="block text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Published Age
              </label>
              <select
                id="min-age-filter"
                value={minAgeDaysFilter}
                onChange={(e) => setMinAgeDaysFilter(e.target.value)}
                className="form-select text-xs py-2"
              >
                <option value="all">All Ages</option>
                <option value="1">Older than 1 Day</option>
                <option value="7">Older than 7 Days</option>
                <option value="14">Older than 14 Days</option>
                <option value="30">Older than 30 Days</option>
                <option value="90">Older than 90 Days</option>
                <option value="custom">Custom Days Old...</option>
              </select>
              {minAgeDaysFilter === 'custom' && (
                <input
                  type="number"
                  aria-label="Custom minimum days old"
                  value={customMinDays}
                  onChange={(e) => setCustomMinDays(e.target.value ? parseInt(e.target.value, 10) : '')}
                  placeholder="e.g. 10"
                  className="form-input text-xs py-1.5 mt-1.5"
                />
              )}
            </div>

            <div>
              <label htmlFor="privacy-filter" className="block text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Privacy Status
              </label>
              <select
                id="privacy-filter"
                value={privacyFilter}
                onChange={(e) => setPrivacyFilter(e.target.value)}
                className="form-select text-xs py-2"
              >
                <option value="all">All Statuses</option>
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-order" className="block text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Sort Order
              </label>
              <select
                id="sort-order"
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="form-select text-xs py-2"
              >
                <option value="views">Views (High to Low)</option>
                <option value="date">Date (Newest)</option>
                <option value="title">Title</option>
              </select>
            </div>

            <div className="flex items-center gap-2.5 pt-6">
              <input
                type="checkbox"
                id="selectAll"
                checked={filteredShorts.length > 0 && selectedIds.length === filteredShorts.length}
                onChange={handleSelectAll}
                className="w-5 h-5 accent-red-500 rounded cursor-pointer"
              />
              <label htmlFor="selectAll" className="text-xs text-slate-200 font-semibold cursor-pointer">
                Select All ({filteredShorts.length})
              </label>
            </div>
          </div>
        </div>

        {/* Shorts List */}
        {filteredShorts.length === 0 ? (
          <div className="text-center py-16 glass-panel border-dashed border-white/15">
            <FilmSlate size={40} weight="thin" className="text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-slate-100 mt-3">No Shorts found matching criteria</h3>
            <p className="text-slate-400 text-sm mt-1">Try clearing search filters or refreshing your channel list.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredShorts.map((video) => {
              const isSelected = selectedIds.includes(video.id);

              return (
                <div
                  key={video.id}
                  className={`glass-panel p-4 flex flex-col md:flex-row items-center justify-between gap-4 ${
                    isSelected ? 'border-red-400/60 bg-red-950/20' : ''
                  }`}
                >
                  <div className="flex items-center gap-4 w-full md:w-auto min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(video.id)}
                      aria-label={`Select ${video.title}`}
                      className="w-5 h-5 accent-red-500 rounded cursor-pointer shrink-0"
                    />

                    <div className="relative w-20 h-28 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-white/10">
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                      {video.duration && (
                        <span className="absolute bottom-1.5 right-1.5 bg-slate-950/85 text-[10px] font-mono font-bold text-white px-1.5 py-0.5 rounded">
                          {video.duration}s
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-slate-50 text-sm line-clamp-1">{video.title}</h4>
                        <span className={`badge uppercase ${video.privacy === 'public' ? 'badge-green' : 'badge-amber'}`}>
                          {video.privacy || 'public'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-400 font-mono">ID: {video.id}</div>

                      <div className="flex items-center flex-wrap gap-4 text-xs text-slate-300 pt-0.5 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          <strong>{video.views.toLocaleString()}</strong> views
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <ThumbsUp size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          <strong>{video.likes.toLocaleString()}</strong> likes
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <ChatCircle size={14} weight="regular" className="text-slate-400" aria-hidden="true" />
                          <strong>{video.comments.toLocaleString()}</strong> comments
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-white/10 shrink-0">
                    <a
                      href={`https://youtube.com/shorts/${video.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-xs py-2 px-3 min-h-[38px]"
                    >
                      <ArrowSquareOut size={14} weight="bold" aria-hidden="true" />
                      View
                    </a>

                    <button
                      type="button"
                      onClick={() => setConfirmModal({ open: true, mode: 'single_local', video })}
                      className="btn-secondary text-xs py-2 px-3 min-h-[38px]"
                    >
                      <HardDrive size={14} weight="regular" aria-hidden="true" />
                      Delete Local
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmModal({ open: true, mode: 'single_live', video })}
                      className="btn-danger text-xs py-2 px-3.5 min-h-[38px]"
                    >
                      <Flame size={14} weight="fill" aria-hidden="true" />
                      Delete Live
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageShell>
  );
}
