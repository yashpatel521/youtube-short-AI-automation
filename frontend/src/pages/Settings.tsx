import React, { useState } from 'react';
import {
  CheckCircle,
  FloppyDisk,
  Key,
  LinkSimple,
  PlugsConnected,
  Warning,
} from '@phosphor-icons/react';
import PageShell from '../components/PageShell';

interface SettingsProps {
  backendUrl: string;
  settings: {
    gemini_api_key_configured: boolean;
    pexels_api_key_configured: boolean;
    replicate_api_token_configured: boolean;
    youtube_client_secrets_configured: boolean;
    client_id: string;
  };
  status: {
    youtube_authenticated: boolean;
    client_secrets_configured: boolean;
  };
  onUpdate: () => void;
}

export default function Settings({ backendUrl, settings, status, onUpdate }: SettingsProps) {
  const [geminiKey, setGeminiKey] = useState('');
  const [pexelsKey, setPexelsKey] = useState('');
  const [replicateToken, setReplicateToken] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'success') {
      setMsg({ type: 'success', text: 'Successfully linked your YouTube channel!' });
      window.history.replaceState({}, document.title, window.location.pathname);
      onUpdate();
    } else if (params.get('auth') === 'error') {
      setMsg({ type: 'error', text: `Failed to link channel: ${params.get('detail')}` });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch(`${backendUrl}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_api_key: geminiKey || undefined,
          pexels_api_key: pexelsKey || undefined,
          replicate_api_token: replicateToken || undefined,
          youtube_client_id: clientId || undefined,
          youtube_client_secret: clientSecret || undefined,
        }),
      });
      if (res.ok) {
        setMsg({ type: 'success', text: 'Configurations updated successfully!' });
        setGeminiKey('');
        setPexelsKey('');
        setReplicateToken('');
        setClientId('');
        setClientSecret('');
        onUpdate();
      } else {
        const data = await res.json();
        setMsg({ type: 'error', text: data.detail || 'Failed to update settings.' });
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Error updating settings.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLinkYouTube = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/youtube/auth-url`);
      if (res.ok) {
        const data = await res.json();
        window.location.href = data.url;
      } else {
        const data = await res.json();
        setMsg({ type: 'error', text: data.detail || 'Could not initiate OAuth.' });
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Error connecting to auth URL.' });
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm('Are you absolutely sure you want to reset the database and delete all local media files? This action is permanent!')) {
      return;
    }

    setLoading(true);
    setMsg(null);

    try {
      const res = await fetch(`${backendUrl}/api/database/reset`, {
        method: 'POST',
      });

      if (res.ok) {
        setMsg({ type: 'success', text: 'Database reset successfully and local folders cleaned!' });
        onUpdate();
      } else {
        const data = await res.json();
        setMsg({ type: 'error', text: data.detail || 'Failed to reset database.' });
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Error communicating with database reset API.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell title="Settings">
      <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-8">
        {msg && (
          <div
            role={msg.type === 'error' ? 'alert' : 'status'}
            className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${
              msg.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
                : 'bg-red-500/15 border-red-400/35 text-red-100'
            }`}
          >
            {msg.type === 'success' ? (
              <CheckCircle size={18} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <Warning size={18} weight="fill" className="text-red-400 shrink-0" aria-hidden="true" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        {/* API Key Panel */}
        <form onSubmit={saveSettings} className="glass-panel p-6 md:p-8 flex flex-col gap-5">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <Key size={20} weight="regular" className="text-emerald-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-50">Integrations &amp; API Keys</h2>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="gemini-key" className="font-semibold text-sm text-slate-100">
                Gemini AI API Key
              </label>
              <span className={`badge ${settings.gemini_api_key_configured ? 'badge-green' : 'badge-slate'}`}>
                {settings.gemini_api_key_configured ? 'Configured' : 'Not configured'}
              </span>
            </div>
            <input
              id="gemini-key"
              type="password"
              className="form-input"
              placeholder={settings.gemini_api_key_configured ? '••••••••••••••••••••••••••••••••' : 'Enter your Gemini API key'}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
            />
            <span className="text-xs text-slate-400">
              Get a free Gemini API key from{' '}
              <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                Google AI Studio
              </a>
              .
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pexels-key" className="font-semibold text-sm text-slate-100">
                Pexels API Key
              </label>
              <span className={`badge ${settings.pexels_api_key_configured ? 'badge-green' : 'badge-slate'}`}>
                {settings.pexels_api_key_configured ? 'Configured' : 'Not configured'}
              </span>
            </div>
            <input
              id="pexels-key"
              type="password"
              className="form-input"
              placeholder={settings.pexels_api_key_configured ? '••••••••••••••••••••••••••••••••' : 'Enter your Pexels API key'}
              value={pexelsKey}
              onChange={(e) => setPexelsKey(e.target.value)}
            />
            <span className="text-xs text-slate-400">
              Needed for stock motion backgrounds. Create a key at{' '}
              <a href="https://www.pexels.com/api/" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                Pexels Developers
              </a>
              .
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="replicate-token" className="font-semibold text-sm text-slate-100">
                Replicate API Token
              </label>
              <span className={`badge ${settings.replicate_api_token_configured ? 'badge-green' : 'badge-slate'}`}>
                {settings.replicate_api_token_configured ? 'Configured' : 'Not configured'}
              </span>
            </div>
            <input
              id="replicate-token"
              type="password"
              className="form-input"
              placeholder={settings.replicate_api_token_configured ? '••••••••••••••••••••••••••••••••' : 'Enter your Replicate API token'}
              value={replicateToken}
              onChange={(e) => setReplicateToken(e.target.value)}
            />
            <span className="text-xs text-slate-400">
              Optional AI text-to-video token from{' '}
              <a href="https://replicate.com/" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                Replicate
              </a>
              .
            </span>
          </div>

          <h3 className="text-base font-bold text-slate-50 mt-2 pt-3 border-t border-white/10">
            YouTube API Credentials
          </h3>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="yt-client-id" className="font-semibold text-sm text-slate-100">
                Google OAuth Client ID
              </label>
              <span className={`badge ${settings.youtube_client_secrets_configured ? 'badge-green' : 'badge-amber'}`}>
                {settings.youtube_client_secrets_configured ? 'Configured' : 'Missing'}
              </span>
            </div>
            <input
              id="yt-client-id"
              type="text"
              className="form-input"
              placeholder={settings.client_id ? `Active ID: ${settings.client_id.substring(0, 15)}...` : 'Enter Google Client ID'}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="yt-client-secret" className="font-semibold text-sm text-slate-100">
              Google OAuth Client Secret
            </label>
            <input
              id="yt-client-secret"
              type="password"
              className="form-input"
              placeholder={settings.youtube_client_secrets_configured ? '••••••••••••••••••••••••••••••••' : 'Enter Google Client Secret'}
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary self-start mt-2" disabled={loading}>
            <FloppyDisk size={17} weight="bold" aria-hidden="true" />
            {loading ? 'Saving Configurations...' : 'Save Settings'}
          </button>
        </form>

        {/* YouTube Connection Panel */}
        <div className="glass-panel p-6 md:p-8 flex flex-col gap-4">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <PlugsConnected size={20} weight="regular" className="text-sky-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-50">YouTube Integration Channel Link</h2>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            By linking your YouTube account, Helios Studio can read channel statistics, inspect previous Shorts performance, and publish automated compilations directly as Shorts.
          </p>

          {!settings.youtube_client_secrets_configured ? (
            <div className="p-4 bg-amber-500/10 border border-amber-400/35 rounded-xl text-amber-200 text-sm leading-relaxed">
              <strong>Prerequisite Required:</strong> Provide your Google Client ID and Secret above, enable YouTube Data API v3 in Google Cloud Console, and set the Authorized Redirect URI to{' '}
              <code className="bg-slate-900/90 px-1.5 py-0.5 rounded text-xs border border-white/10 font-mono">
                http://localhost:8000/api/youtube/callback
              </code>
              .
            </div>
          ) : (
            <div className="flex items-center gap-4 mt-1">
              {status.youtube_authenticated ? (
                <div className="flex flex-col gap-3">
                  <div className="text-emerald-300 font-semibold flex items-center gap-2 text-sm">
                    <CheckCircle size={18} weight="fill" aria-hidden="true" />
                    YouTube Account is Connected and Authenticated
                  </div>
                  <button type="button" onClick={handleLinkYouTube} className="btn-secondary self-start">
                    Reconnect / Change Channel
                  </button>
                </div>
              ) : (
                <button type="button" onClick={handleLinkYouTube} className="btn-primary">
                  <LinkSimple size={17} weight="bold" aria-hidden="true" />
                  Link My YouTube Channel
                </button>
              )}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="glass-panel p-6 md:p-8 border-red-500/35 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center gap-2.5 border-b border-red-500/20 pb-3">
            <Warning size={20} weight="fill" className="text-red-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-red-300">Danger Zone</h2>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            Resetting the database drops all tables (stories, playlists, compile logs, analytics score cards) and empties generated local media and temporary directories.
          </p>

          <button
            type="button"
            onClick={handleResetDatabase}
            disabled={loading}
            className="btn-danger self-start"
          >
            <Warning size={16} weight="bold" aria-hidden="true" />
            {loading ? 'Processing Reset...' : 'Reset Database & Clean Folders'}
          </button>
        </div>
      </div>
    </PageShell>
  );
}
