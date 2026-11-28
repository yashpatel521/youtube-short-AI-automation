import React, { useRef, useState } from 'react';
import gsap from 'gsap';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTilt?: number;
  liftY?: number;
  glareColor?: string;
}

/**
 * Interactive 3D weightless glass card with GSAP-smoothed perspective tilt
 * and cursor-tracked specular sheen. Honors `prefers-reduced-motion`.
 */
export default function TiltCard({
  children,
  className = '',
  maxTilt = 5,
  liftY = -3,
  glareColor = 'rgba(34, 197, 94, 0.14)',
  style,
  ...rest
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handlePointerEnter = () => {
    if (prefersReducedMotion() || !cardRef.current) return;
    cardRef.current.style.willChange = 'transform';
    setGlarePos((prev) => ({ ...prev, active: true }));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateY = (px - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - py) * maxTilt * 2;

    gsap.to(cardRef.current, {
      rotateX,
      rotateY,
      y: liftY,
      transformPerspective: 1000,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    setGlarePos({ x: px * 100, y: py * 100, active: true });
  };

  const handlePointerLeave = () => {
    setGlarePos((prev) => ({ ...prev, active: false }));
    if (!cardRef.current) return;
    if (prefersReducedMotion()) return;

    gsap.to(cardRef.current, {
      rotateX: 0,
      rotateY: 0,
      y: 0,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
      onComplete: () => {
        if (cardRef.current) {
          cardRef.current.style.willChange = 'auto';
        }
      },
    });
  };

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative preserve-3d ${className}`}
      style={style}
      {...rest}
    >
      {/* Dynamic specular glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
        style={{
          opacity: glarePos.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${glarePos.x}% ${glarePos.y}%, ${glareColor}, transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}
