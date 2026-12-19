// The on-screen joystick for iPads and phones (drag the knob), plus a big hold-to-use button.
import React, { useRef } from 'react';

export const Joystick: React.FC<{ input: React.MutableRefObject<{ x: number; y: number }>; className?: string }> = ({ input, className = 'left-5 bottom-6' }) => {
  const knob = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), pid = useRef<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (pid.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.current.x = Math.abs(dx) > 0.18 ? dx : 0; input.current.y = Math.abs(dy) > 0.15 ? -dy : 0;
    if (knob.current) knob.current.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
  };
  const end = () => { pid.current = null; input.current.x = 0; input.current.y = 0; if (knob.current) knob.current.style.transform = ''; };
  return (
    <div ref={base} data-hold className={`absolute z-20 w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-white/20 backdrop-blur border-4 border-white/40 touch-none select-none ${className}`}
      onPointerDown={(e) => { pid.current = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} aria-label="Joystick">
      <div ref={knob} className="absolute left-1/2 top-1/2 -ml-8 -mt-8 w-16 h-16 rounded-full bg-white shadow-[0_5px_0_#b9a3ff] transition-transform duration-75 pointer-events-none" />
    </div>
  );
};

/** a round button you hold down (fire, boost, jump) */
export const HoldButton: React.FC<{ label: string; emoji: string; onHold: (on: boolean) => void; color?: string; className?: string }> = ({ label, emoji, onHold, color = 'bg-candy', className = '' }) => (
  <button data-hold className={`w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full ${color} text-white font-display text-[11px] leading-tight shadow-[0_5px_0_rgba(0,0,0,0.25)] active:translate-y-1 active:shadow-none touch-none select-none grid place-items-center ${className}`}
    onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); onHold(true); }} onPointerUp={() => onHold(false)} onPointerCancel={() => onHold(false)} onPointerLeave={() => onHold(false)} onContextMenu={(e) => e.preventDefault()} aria-label={label}>
    <span><span className="block text-2xl leading-none">{emoji}</span>{label}</span>
  </button>
);
