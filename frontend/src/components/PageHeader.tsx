import React from 'react';
import { useNavigate } from 'react-router-dom';
import { List } from '@phosphor-icons/react';

export interface Breadcrumb {
  label: string;
  path?: string;
}

interface PageHeaderProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
  children?: React.ReactNode;
}

export default function PageHeader({ title, breadcrumbs, children }: PageHeaderProps) {
  const navigate = useNavigate();

  const openMobileMenu = () => {
    window.dispatchEvent(new CustomEvent('toggle_mobile_sidebar'));
  };

  return (
    <header className="page-header">
      {/* Left: Mobile Menu Trigger + Breadcrumbs / Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={openMobileMenu}
          className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
          aria-label="Open navigation menu"
        >
          <List size={20} weight="bold" aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className="hidden sm:inline-flex w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(34,197,94,0.65)] shrink-0"
        />

        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="breadcrumb-sep" aria-hidden="true">/</span>}
                {crumb.path ? (
                  <button
                    type="button"
                    className="breadcrumb-item bg-transparent border-0"
                    onClick={() => navigate(crumb.path!)}
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="breadcrumb-current truncate max-w-[220px]">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        ) : (
          <h1 className="text-base font-bold text-slate-50 tracking-tight truncate">{title}</h1>
        )}
      </div>

      {/* Right: Actions slot */}
      {children && (
        <div className="flex items-center gap-2 shrink-0">
          {children}
        </div>
      )}
    </header>
  );
}
