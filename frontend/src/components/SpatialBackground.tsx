import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Multi-layered slate & emerald-tech glassmorphism backdrop driven by GSAP,
 * adhering to `design-system/helios-studio/MASTER.md`.
 */
export default function SpatialBackground() {
  const rootRef = useRef<HTMLDivElement>(null);
  const orb1Ref = useRef<HTMLDivElement>(null);
  const orb2Ref = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (orb1Ref.current) {
          gsap.to(orb1Ref.current, {
            x: 24,
            y: -18,
            duration: 10,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        }
        if (orb2Ref.current) {
          gsap.to(orb2Ref.current, {
            x: -22,
            y: 20,
            duration: 12,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        }
      }, root);

      const xTo1 = orb1Ref.current ? gsap.quickTo(orb1Ref.current, 'xPercent', { duration: 0.9, ease: 'power2.out' }) : null;
      const yTo1 = orb1Ref.current ? gsap.quickTo(orb1Ref.current, 'yPercent', { duration: 0.9, ease: 'power2.out' }) : null;
      const xTo2 = orb2Ref.current ? gsap.quickTo(orb2Ref.current, 'xPercent', { duration: 1.1, ease: 'power2.out' }) : null;
      const yTo2 = orb2Ref.current ? gsap.quickTo(orb2Ref.current, 'yPercent', { duration: 1.1, ease: 'power2.out' }) : null;
      const gridYTo = gridRef.current ? gsap.quickTo(gridRef.current, 'y', { duration: 1.2, ease: 'power2.out' }) : null;

      const handlePointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        xTo1?.(nx * 2.5);
        yTo1?.(ny * 2.5);
        xTo2?.(-nx * 3.5);
        yTo2?.(-ny * 3.5);
        gridYTo?.(ny * -6);
      };

      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#0F172A]"
    >
      {/* Emerald & Sky ambient light sources for Glassmorphism refraction */}
      <div
        ref={orb1Ref}
        className="absolute -top-44 -left-32 w-[620px] h-[620px] rounded-full opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(34, 197, 94, 0.28) 0%, rgba(34, 197, 94, 0) 70%)',
        }}
      />
      <div
        ref={orb2Ref}
        className="absolute top-[15%] -right-40 w-[580px] h-[580px] rounded-full opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(56, 189, 248, 0) 70%)',
        }}
      />

      {/* 3D Perspective Telemetry Floor Grid */}
      <div
        className="absolute inset-x-0 bottom-0 h-[52vh] overflow-hidden opacity-20"
        style={{
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 90%)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 90%)',
        }}
      >
        <div
          ref={gridRef}
          className="w-[160%] -ml-[30%] h-[200%]"
          style={{
            transform: 'perspective(900px) rotateX(68deg)',
            transformOrigin: 'center bottom',
            backgroundImage:
              'linear-gradient(to right, rgba(34, 197, 94, 0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.16) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
      </div>

      {/* Subtle atmospheric vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 45%, transparent 45%, rgba(15, 23, 42, 0.72) 100%)',
        }}
      />
    </div>
  );
}
