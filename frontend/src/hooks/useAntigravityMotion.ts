import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Staggers matching child cards inside `containerRef` using GSAP + ScrollTrigger
 * with `grid: 'auto'` and `power2.out`, respecting `prefers-reduced-motion`.
 */
export function useStaggerGrid(
  containerRef: RefObject<HTMLElement | null>,
  selector = '[data-ag-card]',
  deps: unknown[] = [],
  stagger = 0.06
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();
    const scroller = container.closest('.page-content') || undefined;

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const targets = container.querySelectorAll<HTMLElement>(selector);
      if (targets.length === 0) return;

      gsap.set(targets, { willChange: 'transform, opacity' });
      gsap.fromTo(
        targets,
        { y: 18, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.42,
          stagger: { each: stagger, from: 'start', grid: 'auto' },
          ease: 'power2.out',
          clearProps: 'transform,willChange',
          scrollTrigger: {
            trigger: container,
            scroller,
            start: 'top 92%',
            once: true,
          },
        }
      );
    });

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Subtle section entrance animation inside `.page-content`.
 */
export function useFloatEntrance(
  elementRef: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set(el, { willChange: 'transform, opacity' });
      gsap.fromTo(
        el,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.38,
          ease: 'power2.out',
          clearProps: 'transform,willChange',
        }
      );
    });

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
