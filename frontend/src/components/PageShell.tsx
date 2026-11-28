import React, { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import PageHeader, { type Breadcrumb } from './PageHeader';
import { useFloatEntrance } from '../hooks/useAntigravityMotion';

interface PageShellProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  /** If true, content area has no padding (for full-bleed layouts) */
  flush?: boolean;
}

export default function PageShell({ title, breadcrumbs, headerActions, children, flush }: PageShellProps) {
  const innerRef = useRef<HTMLDivElement>(null);

  useFloatEntrance(innerRef, [title]);

  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [title]);

  return (
    <>
      <PageHeader title={title} breadcrumbs={breadcrumbs}>
        {headerActions}
      </PageHeader>
      <div className={`page-content ${flush ? '' : 'p-5 md:p-6'}`}>
        <div ref={innerRef} className="max-w-[1600px] mx-auto">
          {children}
        </div>
      </div>
    </>
  );
}
