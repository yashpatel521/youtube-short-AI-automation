import {
  ChatCircle,
  Gear,
  House,
  Robot,
  Trash,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import NavItem from './NavItem';
import StatusIndicator from './StatusIndicator';

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <House size={18} weight="regular" />, path: '/dashboard' },
    ],
  },
  {
    label: 'Automation & Manage',
    items: [
      { id: 'autopost', label: 'Autopost Automation', icon: <Robot size={18} weight="regular" />, path: '/autopost' },
      { id: 'comments', label: 'Auto Reply', icon: <ChatCircle size={18} weight="regular" />, path: '/comments' },
      { id: 'delete_shorts', label: 'Delete Shorts', icon: <Trash size={18} weight="regular" />, path: '/delete_shorts' },
    ],
  },
];

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  status: {
    status: string;
    youtube_authenticated: boolean;
  };
  channelName?: string;
  channelThumbnail?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  status,
  channelName,
  channelThumbnail,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: string) => {
    setActiveTab(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`sidebar ${
          mobileOpen ? 'translate-x-0' : '-translate-x-[115%] lg:translate-x-0'
        }`}
      >
        {/* ── Brand Header ── */}
        <div className="flex items-center gap-3 px-4 py-4 shrink-0 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 p-[1.5px] shadow-md shrink-0">
            <div className="w-full h-full rounded-[10px] bg-[#0F172A] flex items-center justify-center overflow-hidden">
              {channelThumbnail ? (
                <img src={channelThumbnail} alt={channelName || 'Channel avatar'} className="w-full h-full object-cover" />
              ) : (
                <VideoCamera size={18} weight="regular" className="text-emerald-400" aria-hidden="true" />
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-50 truncate leading-tight">
              {channelName || 'Helios Studio'}
            </h2>
            <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400">
              Automation Hub
            </span>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 flex flex-col gap-0.5" aria-label="Main sections">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="nav-label">{section.label}</div>
              <div className="flex flex-col gap-1">
                {section.items.map((item) => (
                  <NavItem
                    key={item.id}
                    icon={item.icon}
                    label={item.label}
                    active={activeTab === item.id}
                    onClick={() => handleSelect(item.id)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* ── Bottom: Settings + Status ── */}
        <div className="shrink-0 pt-2 border-t border-white/10">
          <div className="px-2.5 pb-1">
            <NavItem
              icon={<Gear size={18} weight="regular" />}
              label="Settings"
              active={activeTab === 'settings'}
              onClick={() => handleSelect('settings')}
            />
          </div>
          <StatusIndicator
            serverOnline={status.status === 'online'}
            youtubeLinked={status.youtube_authenticated}
          />
        </div>
      </aside>
    </>
  );
}
