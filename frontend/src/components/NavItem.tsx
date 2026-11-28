interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

export default function NavItem({ icon, label, active, onClick }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      className={`nav-item w-full ${active ? 'active' : ''}`}
      title={label}
      type="button"
      aria-current={active ? 'page' : undefined}
    >
      <span
        aria-hidden="true"
        className={`w-5 h-5 shrink-0 flex items-center justify-center transition-colors ${
          active ? 'text-emerald-400' : 'text-slate-400'
        }`}
      >
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}
