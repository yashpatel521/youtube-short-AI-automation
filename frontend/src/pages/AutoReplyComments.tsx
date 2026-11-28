import React, { useState, useEffect } from 'react';
import {
  ArrowsClockwise,
  ChatCircle,
  CheckCircle,
  Clock,
  Gear,
  PaperPlaneTilt,
  Pause,
  Play,
  Plus,
  Robot,
  Scroll,
  Sparkle,
  Target,
  Trash,
  Warning,
} from '@phosphor-icons/react';
import PageShell from '../components/PageShell';

interface CommentItem {
  id: number;
  comment_id: string;
  video_id: string;
  video_title: string;
  author_name: string;
  author_profile_image: string;
  comment_text: string;
  reply_text: string;
  reply_status: string; // 'pending', 'replied', 'failed'
  replied_at?: string;
  rule_id?: number;
  error?: string;
  created_at: string;
}

interface CommentSettings {
  id: number;
  is_enabled: number;
  check_interval_minutes: number;
  ai_tone: string;
  include_cta: number;
  cta_text: string;
  bot_running: boolean;
}

interface CommentRule {
  id: number;
  name: string;
  keyword: string;
  reply_mode: string; // 'ai', 'template', 'ai_with_cta'
  template_text: string;
  is_active: number;
  created_at: string;
}

export default function AutoReplyComments() {
  const [activeTab, setActiveTab] = useState<'feed' | 'settings' | 'rules' | 'history'>('feed');
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [settings, setSettings] = useState<CommentSettings>({
    id: 1,
    is_enabled: 1,
    check_interval_minutes: 5,
    ai_tone: 'Enthusiastic & Friendly',
    include_cta: 1,
    cta_text: 'Thanks for watching! Subscribe for daily viral Shorts!',
    bot_running: true,
  });
  const [rules, setRules] = useState<CommentRule[]>([]);

  const [fetchingApi, setFetchingApi] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'replied'>('all');

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [generatingAi, setGeneratingAi] = useState<Record<string, boolean>>({});
  const [postingReply, setPostingReply] = useState<Record<string, boolean>>({});

  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleKeyword, setNewRuleKeyword] = useState('');
  const [newRuleMode, setNewRuleMode] = useState('template');
  const [newRuleTemplate, setNewRuleTemplate] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const backendUrl = window.location.origin.replace(':5173', ':8000').replace(':5174', ':8000');

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    try {
      const sRes = await fetch(`${backendUrl}/api/comments/settings`);
      if (sRes.ok) {
        const sData = await sRes.json();
        setSettings(sData);
      }

      const cRes = await fetch(`${backendUrl}/api/comments`);
      if (cRes.ok) {
        const cData = await cRes.json();
        setComments(cData.comments || []);
      }

      const rRes = await fetch(`${backendUrl}/api/comments/rules`);
      if (rRes.ok) {
        const rData = await rRes.json();
        setRules(rData.rules || []);
      }
    } catch (err) {
      console.error('Error loading comment data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSyncFetch = async () => {
    setFetchingApi(true);
    try {
      const res = await fetch(`${backendUrl}/api/comments/fetch`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
        showToast('success', `Synced comments! Processed ${data.summary?.processed || 0} recent comments.`);
      } else {
        showToast('error', 'Failed to fetch YouTube comments.');
      }
    } catch {
      showToast('error', 'Network error fetching comments.');
    } finally {
      setFetchingApi(false);
    }
  };

  const handleToggleBot = async (active: boolean) => {
    try {
      const res = await fetch(`${backendUrl}/api/comments/toggle-bot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
      if (res.ok) {
        const data = await res.json();
        setSettings((prev) => ({
          ...prev,
          is_enabled: data.is_enabled ? 1 : 0,
          bot_running: data.bot_running,
        }));
        showToast('success', active ? 'Auto-reply bot activated!' : 'Auto-reply bot paused.');
      }
    } catch {
      showToast('error', 'Error toggling bot state.');
    }
  };

  const handleGenerateAiReply = async (comment: CommentItem) => {
    setGeneratingAi((prev) => ({ ...prev, [comment.comment_id]: true }));
    try {
      const res = await fetch(`${backendUrl}/api/comments/generate-ai-reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment_text: comment.comment_text,
          video_title: comment.video_title,
          tone: settings.ai_tone,
          cta_text: settings.include_cta ? settings.cta_text : null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setReplyDrafts((prev) => ({ ...prev, [comment.comment_id]: data.reply_text }));
      } else {
        showToast('error', 'Failed to generate AI reply.');
      }
    } catch {
      showToast('error', 'Error generating AI reply.');
    } finally {
      setGeneratingAi((prev) => ({ ...prev, [comment.comment_id]: false }));
    }
  };

  const handlePostReply = async (comment: CommentItem) => {
    const textToPost = replyDrafts[comment.comment_id] || comment.reply_text;
    if (!textToPost || !textToPost.trim()) {
      showToast('error', 'Please write or generate a reply before posting.');
      return;
    }

    setPostingReply((prev) => ({ ...prev, [comment.comment_id]: true }));
    try {
      const res = await fetch(`${backendUrl}/api/comments/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment_id: comment.comment_id,
          reply_text: textToPost,
          rule_id: comment.rule_id,
        }),
      });
      if (res.ok) {
        showToast('success', `Replied to ${comment.author_name}!`);
        loadData();
      } else {
        const data = await res.json();
        showToast('error', data.detail || 'Failed to post reply.');
      }
    } catch {
      showToast('error', 'Error posting reply.');
    } finally {
      setPostingReply((prev) => ({ ...prev, [comment.comment_id]: false }));
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch(`${backendUrl}/api/comments/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_enabled: settings.is_enabled,
          check_interval_minutes: settings.check_interval_minutes,
          ai_tone: settings.ai_tone,
          include_cta: settings.include_cta,
          cta_text: settings.cta_text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        showToast('success', 'Auto-reply settings saved!');
      }
    } catch {
      showToast('error', 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim() || !newRuleKeyword.trim()) {
      showToast('error', 'Please provide a rule name and trigger keyword.');
      return;
    }
    try {
      const res = await fetch(`${backendUrl}/api/comments/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRuleName,
          keyword: newRuleKeyword,
          reply_mode: newRuleMode,
          template_text: newRuleTemplate,
          is_active: 1,
        }),
      });
      if (res.ok) {
        showToast('success', `Rule '${newRuleName}' created!`);
        setNewRuleName('');
        setNewRuleKeyword('');
        setNewRuleTemplate('');
        loadData();
      }
    } catch {
      showToast('error', 'Failed to create rule.');
    }
  };

  const handleDeleteRule = async (ruleId: number) => {
    try {
      const res = await fetch(`${backendUrl}/api/comments/rules/${ruleId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('success', 'Rule deleted.');
        loadData();
      }
    } catch {
      showToast('error', 'Failed to delete rule.');
    }
  };

  const filteredComments = comments.filter((c) => {
    if (statusFilter === 'pending') return c.reply_status === 'pending';
    if (statusFilter === 'replied') return c.reply_status === 'replied';
    return true;
  });

  const totalReplied = comments.filter((c) => c.reply_status === 'replied').length;
  const totalPending = comments.filter((c) => c.reply_status === 'pending').length;

  return (
    <PageShell title="Auto Reply">
      <div className="w-full space-y-6 pb-16">
        {/* Toast Notification */}
        {notification && (
          <div
            role={notification.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl backdrop-blur-xl shadow-2xl flex items-center gap-3 border text-sm font-medium ${
              notification.type === 'success'
                ? 'bg-emerald-950/85 border-emerald-400/40 text-emerald-100'
                : 'bg-red-950/85 border-red-400/40 text-red-100'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle size={18} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <Warning size={18} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Top Header Card */}
        <div className="glass-panel mesh-gradient p-6 overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3 flex-wrap">
                <ChatCircle size={24} weight="regular" className="text-emerald-400 shrink-0" aria-hidden="true" />
                <h2 className="text-xl md:text-2xl font-bold text-slate-50 tracking-tight">
                  Auto Reply to Comments
                </h2>
                <span className={`badge ${settings.is_enabled ? 'badge-green' : 'badge-slate'} font-mono`}>
                  {settings.is_enabled ? 'BOT ACTIVE' : 'BOT PAUSED'}
                </span>
              </div>
              <p className="text-slate-300 text-sm">
                Automatically respond to YouTube Shorts comments using Gemini AI and keyword trigger rules.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSyncFetch}
                disabled={fetchingApi}
                className="btn-secondary text-sm"
              >
                <ArrowsClockwise size={16} weight="bold" className={fetchingApi ? 'animate-spin' : ''} aria-hidden="true" />
                {fetchingApi ? 'Syncing YouTube...' : 'Sync & Fetch Comments'}
              </button>

              <button
                type="button"
                onClick={() => handleToggleBot(!settings.is_enabled)}
                className={settings.is_enabled ? 'btn-danger text-sm' : 'btn-primary text-sm'}
              >
                {settings.is_enabled ? (
                  <>
                    <Pause size={16} weight="fill" aria-hidden="true" />
                    Pause Bot
                  </>
                ) : (
                  <>
                    <Play size={16} weight="fill" aria-hidden="true" />
                    Start Bot
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-slate-400 text-xs font-mono font-semibold uppercase tracking-wider">Total Managed</div>
              <div className="text-xl font-bold text-slate-50 mt-1 font-mono tabular-nums">{comments.length}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-emerald-300 text-xs font-mono font-semibold uppercase tracking-wider">Auto-Replied</div>
              <div className="text-xl font-bold text-emerald-300 mt-1 font-mono tabular-nums">{totalReplied}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-amber-300 text-xs font-mono font-semibold uppercase tracking-wider">Pending Review</div>
              <div className="text-xl font-bold text-amber-300 mt-1 font-mono tabular-nums">{totalPending}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-3.5 border border-white/10">
              <div className="text-sky-300 text-xs font-mono font-semibold uppercase tracking-wider">Active Rules</div>
              <div className="text-xl font-bold text-sky-300 mt-1 font-mono tabular-nums">
                {rules.filter((r) => r.is_active).length}
              </div>
            </div>
          </div>
        </div>

        {/* Semantic Tabs Navigation */}
        <div role="tablist" aria-label="Auto reply sections" className="flex flex-wrap border-b border-white/10 gap-1">
          {[
            { id: 'feed', label: 'Comment Feed & Live Replies', icon: <ChatCircle size={16} weight="regular" aria-hidden="true" /> },
            { id: 'settings', label: 'Bot & AI Tone Settings', icon: <Gear size={16} weight="regular" aria-hidden="true" /> },
            { id: 'rules', label: 'Keyword Trigger Rules', icon: <Target size={16} weight="regular" aria-hidden="true" /> },
            { id: 'history', label: 'Activity History Log', icon: <Scroll size={16} weight="regular" aria-hidden="true" /> },
          ].map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 min-h-[44px] py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                  selected
                    ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: COMMENT FEED */}
        {activeTab === 'feed' && (
          <div role="tabpanel" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 glass-panel p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mr-1">
                  Filter:
                </span>
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  aria-pressed={statusFilter === 'all'}
                  className={`px-3 min-h-[38px] py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === 'all' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-200 hover:text-white'
                  }`}
                >
                  All Comments ({comments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pending')}
                  aria-pressed={statusFilter === 'pending'}
                  className={`px-3 min-h-[38px] py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === 'pending' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-200 hover:text-white'
                  }`}
                >
                  Pending ({totalPending})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('replied')}
                  aria-pressed={statusFilter === 'replied'}
                  className={`px-3 min-h-[38px] py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === 'replied' ? 'bg-sky-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-200 hover:text-white'
                  }`}
                >
                  Auto-Replied ({totalReplied})
                </button>
              </div>

              <div className="text-xs text-slate-300">
                AI Tone: <span className="text-emerald-300 font-semibold">{settings.ai_tone}</span>
              </div>
            </div>

            {filteredComments.length === 0 ? (
              <div className="text-center py-16 glass-panel border-dashed border-white/15">
                <ChatCircle size={40} weight="thin" className="text-slate-400 mx-auto" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-100 mt-3">No comments found in this view</h3>
                <p className="text-slate-400 text-sm mt-1">
                  Click &quot;Sync &amp; Fetch Comments&quot; above to pull recent YouTube comments.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredComments.map((c) => {
                  const draft = replyDrafts[c.comment_id] ?? c.reply_text ?? '';
                  const isGenerating = generatingAi[c.comment_id];
                  const isPosting = postingReply[c.comment_id];
                  const textareaId = `reply-draft-${c.comment_id}`;

                  return (
                    <div key={c.comment_id} className="glass-panel p-5 space-y-4">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={
                              c.author_profile_image ||
                              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'
                            }
                            alt={c.author_name}
                            className="w-10 h-10 rounded-full object-cover border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-slate-50 font-bold text-sm">{c.author_name}</h4>
                              <span className="text-xs text-slate-400">on video:</span>
                              <span className="text-xs text-sky-300 font-medium truncate max-w-xs">{c.video_title}</span>
                            </div>
                            <span className="text-xs text-slate-400 font-mono">
                              {new Date(c.created_at).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`badge uppercase tracking-wider ${
                            c.reply_status === 'replied'
                              ? 'badge-green'
                              : c.reply_status === 'failed'
                              ? 'badge-red'
                              : 'badge-amber'
                          }`}
                        >
                          {c.reply_status === 'replied' ? (
                            <>
                              <CheckCircle size={13} weight="fill" aria-hidden="true" />
                              Replied
                            </>
                          ) : c.reply_status === 'failed' ? (
                            <>
                              <Warning size={13} weight="fill" aria-hidden="true" />
                              Failed
                            </>
                          ) : (
                            <>
                              <Clock size={13} weight="fill" aria-hidden="true" />
                              Pending
                            </>
                          )}
                        </span>
                      </div>

                      <div className="bg-slate-900/75 p-3.5 rounded-xl border border-white/10 text-slate-100 text-sm">
                        &quot;{c.comment_text}&quot;
                      </div>

                      <div className="pl-4 border-l-2 border-emerald-400/50 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                          <label htmlFor={textareaId} className="text-slate-300 font-semibold inline-flex items-center gap-1.5">
                            <Robot size={15} weight="regular" className="text-emerald-400" aria-hidden="true" />
                            AI / Template Response Draft
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGenerateAiReply(c)}
                            disabled={isGenerating}
                            className="btn-ghost text-emerald-300 hover:text-emerald-200 text-xs py-1 px-2.5"
                          >
                            <Sparkle size={14} weight="regular" aria-hidden="true" />
                            {isGenerating ? 'Generating...' : 'Re-generate AI Reply'}
                          </button>
                        </div>

                        <textarea
                          id={textareaId}
                          value={draft}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [c.comment_id]: e.target.value }))}
                          rows={2}
                          className="form-textarea"
                          placeholder="Write or edit auto-reply text..."
                        />

                        <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                          <span className="text-xs text-slate-400">
                            {c.reply_status === 'replied' && c.replied_at
                              ? `Replied at ${new Date(c.replied_at).toLocaleTimeString()}`
                              : 'Click "Send Reply to YouTube" to publish'}
                          </span>

                          <button
                            type="button"
                            onClick={() => handlePostReply(c)}
                            disabled={isPosting}
                            className="btn-primary text-xs py-2 px-4"
                          >
                            <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                            {isPosting ? 'Posting...' : c.reply_status === 'replied' ? 'Update & Re-Post' : 'Send Reply to YouTube'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BOT & AI SETTINGS */}
        {activeTab === 'settings' && (
          <div role="tabpanel" className="glass-panel p-6 space-y-6 max-w-3xl">
            <h3 className="text-lg font-bold text-slate-50 flex items-center gap-2">
              <Gear size={20} weight="regular" className="text-emerald-400" aria-hidden="true" />
              Comment Auto-Reply Configuration
            </h3>

            <div className="space-y-5">
              <div>
                <label htmlFor="ai-tone-select" className="block text-sm font-semibold text-slate-200 mb-2">
                  AI Response Tone
                </label>
                <select
                  id="ai-tone-select"
                  value={settings.ai_tone}
                  onChange={(e) => setSettings((prev) => ({ ...prev, ai_tone: e.target.value }))}
                  className="form-select"
                >
                  <option value="Enthusiastic & Friendly">Enthusiastic &amp; Friendly (High Engagement)</option>
                  <option value="Witty & Sarcastic">Witty &amp; Sarcastic (Gen-Z Viral Style)</option>
                  <option value="Viral Hype & Emojis">Viral Hype &amp; Emojis (Shorts Scroll-Stopper)</option>
                  <option value="Professional & Helpful">Professional &amp; Helpful</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="polling-interval" className="text-sm font-semibold text-slate-200">
                    Background Polling Interval
                  </label>
                  <span className="text-emerald-300 font-mono font-bold text-sm">
                    Every {settings.check_interval_minutes} Minutes
                  </span>
                </div>
                <input
                  id="polling-interval"
                  type="range"
                  min="1"
                  max="30"
                  value={settings.check_interval_minutes}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, check_interval_minutes: parseInt(e.target.value, 10) }))
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-900/70 rounded-xl border border-white/10">
                <div>
                  <label htmlFor="include-cta-toggle" className="text-sm font-bold text-slate-100 cursor-pointer">
                    Attach Call-To-Action (CTA)
                  </label>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Appends a channel subscribe CTA to AI-generated replies.
                  </p>
                </div>
                <input
                  id="include-cta-toggle"
                  type="checkbox"
                  checked={settings.include_cta === 1}
                  onChange={(e) => setSettings((prev) => ({ ...prev, include_cta: e.target.checked ? 1 : 0 }))}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                />
              </div>

              {settings.include_cta === 1 && (
                <div>
                  <label htmlFor="cta-text-input" className="block text-sm font-semibold text-slate-200 mb-2">
                    Custom Call-To-Action Text
                  </label>
                  <input
                    id="cta-text-input"
                    type="text"
                    value={settings.cta_text}
                    onChange={(e) => setSettings((prev) => ({ ...prev, cta_text: e.target.value }))}
                    className="form-input"
                    placeholder="e.g. Thanks for watching! Subscribe for daily viral Shorts!"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="btn-primary"
              >
                {savingSettings ? 'Saving Configuration...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: KEYWORD TRIGGER RULES */}
        {activeTab === 'rules' && (
          <div role="tabpanel" className="space-y-6">
            <div className="glass-panel p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-50 flex items-center gap-2">
                <Target size={20} weight="regular" className="text-emerald-400" aria-hidden="true" />
                Add Keyword Trigger Rule
              </h3>
              <p className="text-xs text-slate-300">
                When a YouTube comment contains your keyword, the bot responds with a custom template or AI reply.
              </p>

              <form onSubmit={handleCreateRule} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rule-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Rule Name
                  </label>
                  <input
                    id="rule-name"
                    type="text"
                    value={newRuleName}
                    onChange={(e) => setNewRuleName(e.target.value)}
                    placeholder="e.g. Part 2 Request"
                    className="form-input"
                  />
                </div>

                <div>
                  <label htmlFor="rule-keyword" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Trigger Keyword / Phrase
                  </label>
                  <input
                    id="rule-keyword"
                    type="text"
                    value={newRuleKeyword}
                    onChange={(e) => setNewRuleKeyword(e.target.value)}
                    placeholder="e.g. part 2"
                    className="form-input"
                  />
                </div>

                <div>
                  <label htmlFor="rule-mode" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Response Mode
                  </label>
                  <select
                    id="rule-mode"
                    value={newRuleMode}
                    onChange={(e) => setNewRuleMode(e.target.value)}
                    className="form-select"
                  >
                    <option value="template">Custom Fixed Template</option>
                    <option value="ai">Gemini AI Dynamic Reply</option>
                  </select>
                </div>

                {newRuleMode === 'template' && (
                  <div className="md:col-span-2">
                    <label htmlFor="rule-template" className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Template Reply Text
                    </label>
                    <textarea
                      id="rule-template"
                      value={newRuleTemplate}
                      onChange={(e) => setNewRuleTemplate(e.target.value)}
                      placeholder="e.g. Part 2 is coming out tomorrow! Subscribe for notifications."
                      rows={2}
                      className="form-textarea"
                    />
                  </div>
                )}

                <div className="md:col-span-2 pt-1">
                  <button type="submit" className="btn-primary">
                    <Plus size={16} weight="bold" aria-hidden="true" />
                    Add Keyword Rule
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Active Rules ({rules.length})
              </h4>

              {rules.length === 0 ? (
                <div className="text-center py-8 glass-panel text-slate-400 text-sm">
                  No keyword rules configured yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {rules.map((r) => (
                    <div key={r.id} className="glass-panel p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="font-bold text-slate-50 text-base">{r.name}</h5>
                          <span className="badge badge-cyan font-mono uppercase">{r.reply_mode}</span>
                        </div>
                        <div className="mt-2 text-xs text-slate-300">
                          Trigger Keyword:{' '}
                          <span className="text-emerald-300 font-mono font-bold">&quot;{r.keyword}&quot;</span>
                        </div>
                        {r.template_text && (
                          <p className="mt-2 text-xs bg-slate-900/75 p-2.5 rounded-lg text-slate-200 border border-white/10">
                            &quot;{r.template_text}&quot;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(r.id)}
                          className="btn-ghost text-xs text-red-300 hover:text-red-200 hover:bg-red-500/15 inline-flex items-center gap-1.5"
                        >
                          <Trash size={14} weight="regular" aria-hidden="true" />
                          Delete Rule
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ACTIVITY LOG */}
        {activeTab === 'history' && (
          <div role="tabpanel" className="glass-panel p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-50 flex items-center gap-2">
              <Scroll size={20} weight="regular" className="text-sky-400" aria-hidden="true" />
              Auto-Reply Execution History
            </h3>

            <div className="divide-y divide-white/10">
              {comments.filter((c) => c.reply_status === 'replied').length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No replies posted yet. Execution logs appear here once the bot responds to comments.
                </div>
              ) : (
                comments
                  .filter((c) => c.reply_status === 'replied')
                  .map((c) => (
                    <div key={c.comment_id} className="py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-bold text-slate-50">{c.author_name}</span>
                          <span className="text-xs text-slate-400">on &quot;{c.video_title}&quot;</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">Comment: &quot;{c.comment_text}&quot;</p>
                        <p className="text-xs text-emerald-300 mt-1 font-medium">Reply: &quot;{c.reply_text}&quot;</p>
                      </div>
                      <span className="text-xs text-slate-400 font-mono shrink-0">
                        {c.replied_at ? new Date(c.replied_at).toLocaleTimeString() : ''}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
