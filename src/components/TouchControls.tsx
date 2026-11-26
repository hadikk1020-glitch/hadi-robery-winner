import React, { useRef, useState } from 'react';
import { EyeOff, Footprints, IndianRupee, KeyRound, Sparkles, Zap } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot | null;
  onMove: (nx: number, nz: number) => void;
  onSneakToggle: (enabled: boolean) => void;
  onDashChange: (held: boolean) => void;
  onActionChange: (held: boolean) => void;
  onBribeInsider?: () => void;
}

export function TouchControls({
  hud,
  onMove,
  onSneakToggle,
  onDashChange,
  onActionChange,
  onBribeInsider,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sneakOn, setSneakOn] = useState(false);

  const maxRadius = 44;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const toggleSneak = () => {
    const next = !sneakOn;
    setSneakOn(next);
    onSneakToggle(next);
  };

  const canPayInsider = Boolean(hud?.nearInsider && !hud.nearInsider.paid);
  const showActionHighlight = Boolean(
    canPayInsider || hud?.nearHidingSpot || hud?.nearTerminal || hud?.nearTrickStation?.ready
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-8 sm:pb-7">
      {/* Left Virtual Analog Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className="pointer-events-auto touch-game-surface relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-slate-500/70 bg-[#0B1120]/75 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        aria-label="Movement Joystick"
      >
        <div className="h-16 w-16 rounded-full border border-slate-600/50" />
        <div
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
          className="absolute h-14 w-14 rounded-full border-2 border-[#F5B82E] bg-[#1E293B] shadow-md transition-transform duration-75"
        />
      </div>

      {/* Right Action Buttons (Dash, Sneak, Hide/Hack) */}
      <div className="pointer-events-auto touch-game-surface flex items-end gap-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            toggleSneak();
          }}
          className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 font-semibold text-xs transition-colors ${
            sneakOn
              ? 'border-emerald-400 bg-emerald-600 text-white'
              : 'border-slate-600 bg-[#0F172A]/90 text-slate-200'
          }`}
          aria-label="Toggle Sneak"
        >
          <Footprints className="h-5 w-5 mb-0.5" />
          <span>Sneak</span>
        </button>

        <div className="flex flex-col gap-3">
          {showActionHighlight && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (canPayInsider && onBribeInsider) {
                  onBribeInsider();
                } else {
                  onActionChange(true);
                }
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onActionChange(false);
              }}
              onPointerCancel={() => onActionChange(false)}
              className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 font-bold text-[11px] shadow-lg ${
                canPayInsider
                  ? 'border-amber-300 bg-amber-500 text-[#0B1120]'
                  : 'border-sky-400 bg-sky-600 text-white'
              }`}
              aria-label="Interact, Pay Insider, or Hide"
            >
              {canPayInsider ? (
                <>
                  <IndianRupee className="h-5 w-5 mb-0.5" />
                  <span>Pay ₹{hud?.nearInsider?.cost ?? 50}</span>
                </>
              ) : hud?.nearTrickStation?.ready ? (
                <>
                  <Sparkles className="h-5 w-5 mb-0.5 text-amber-200" />
                  <span>Trick</span>
                </>
              ) : hud?.nearTerminal ? (
                <>
                  <KeyRound className="h-5 w-5 mb-0.5" />
                  <span>Hack</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-5 w-5 mb-0.5" />
                  <span>{hud?.isHidden ? 'Unhide' : 'Hide'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDashChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onDashChange(false);
            }}
            onPointerCancel={() => onDashChange(false)}
            className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-[#F5B82E] bg-[#D99B16] text-[#0B1120] font-bold text-xs shadow-[0_6px_18px_rgba(245,184,46,0.35)] active:scale-95"
            aria-label="Dash Sprint"
          >
            <Zap className="h-6 w-6 mb-0.5" />
            <span>DASH</span>
          </button>
        </div>
      </div>
    </div>
  );
}
