import { useRef, useState } from 'react';
import { formatTimerMMSS } from '../game/horrorSystem';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleNotebook: () => void;
  onToggleFlashlight: () => void;
  onInteract: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLook: (dx: number, dy: number) => void;
}

export function GameHud({
  hud,
  onToggleMute,
  onPause,
  onToggleNotebook,
  onToggleFlashlight,
  onInteract,
  onTouchMove,
  onTouchLook,
}: GameHudProps) {
  const timerStr = formatTimerMMSS(hud.timeRemaining);
  const lowTime = hud.timeRemaining <= 45;
  const batteryPct = Math.round(hud.flashlightBattery);

  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lookPrevRef = useRef<{ x: number; y: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 sm:p-6">
      {/* Top Perimeter Clusters: Location/Objective + Timer (Left) and Flashlight + Notebook + Utility (Right) */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 w-full">
        {/* Top-Left: Sector + Objective + Timer */}
        <div className="bg-[#121416]/85 border border-[#242D38] px-2.5 py-2 sm:px-3.5 sm:py-2.5 min-w-0 flex-1 sm:flex-none sm:min-w-[260px] sm:max-w-[340px]">
          <div className="flex items-baseline justify-between gap-2 sm:gap-4">
            <span className="text-[9px] sm:text-[10px] tracking-[0.08em] text-[#637586] uppercase truncate">
              <span className="sm:hidden">{hud.currentLocation}</span>
              <span className="hidden sm:inline">{hud.locationLabel}</span>
            </span>
            <span
              className={`font-mono-hud font-bold text-lg sm:text-2xl tabular-nums leading-none hud-text-shadow shrink-0 ${
                lowTime ? 'text-[#E63946]' : 'text-[#D4D0C5]'
              }`}
            >
              {timerStr}
            </span>
          </div>
          <div className="mt-1 text-[10px] sm:text-xs font-bold tracking-[0.05em] text-[#D4D0C5] uppercase leading-snug">
            {hud.objectiveText}
          </div>
          {hud.paranoia > 0.2 && (
            <div className="mt-2 flex gap-0.5" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, idx) => {
                const filled = hud.paranoia * 10 > idx;
                return (
                  <span
                    key={idx}
                    className={`h-1 flex-1 ${
                      filled
                        ? idx >= 6
                          ? 'bg-[#E63946]'
                          : 'bg-[#BA181B]'
                        : 'bg-[#242D38]'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Right: Flashlight Status + Notebook [Tab] + Mute [M] + Pause [P] */}
        <div className="flex items-start gap-1.5 sm:gap-2 shrink-0">
          <div className="bg-[#121416]/85 border border-[#242D38] px-2 py-1.5 sm:px-3 sm:py-2 text-right">
            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                fill="none"
                stroke={hud.flashlightOn ? '#E8E5DC' : '#637586'}
                strokeWidth="2"
              >
                <path d="M14 4h6v6l-8 8-6-6 8-8z" />
                <path d="M9 15l-4 4" />
              </svg>
              <span
                className={`text-[10px] sm:text-xs font-bold tracking-[0.08em] uppercase tabular-nums whitespace-nowrap ${
                  hud.flashlightOn ? 'text-[#D4D0C5]' : 'text-[#637586]'
                }`}
              >
                <span className="hidden sm:inline">LIGHT </span>
                {hud.flashlightOn ? 'ON' : 'OFF'} · {batteryPct}%
              </span>
            </div>
            <div className="text-[9px] sm:text-[10px] text-[#637586] tracking-[0.1em] uppercase mt-0.5">
              [F] TOGGLE
            </div>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleNotebook();
            }}
            aria-label="Open Investigation Notebook"
            title="Notebook [Tab / N]"
            className="pointer-events-auto w-9 h-9 sm:w-10 sm:h-10 bg-[#121416]/90 border border-[#242D38] hover:border-[#E63946] flex items-center justify-center text-[#D4D0C5] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h14v16H4z" />
              <path d="M8 8h6M8 12h6M8 16h4" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute [M]"
            className="pointer-events-auto w-9 h-9 sm:w-10 sm:h-10 bg-[#121416]/90 border border-[#242D38] hover:border-[#637586] flex items-center justify-center text-[#D4D0C5] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {hud.muted ? (
                <path d="M22 9l-6 6M16 9l6 6" stroke="#E63946" />
              ) : (
                <path d="M15.5 8.5a5 5 0 010 7" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            title="Pause [P / Esc]"
            className="pointer-events-auto w-9 h-9 sm:w-10 sm:h-10 bg-[#121416]/90 border border-[#242D38] hover:border-[#BA181B] flex items-center justify-center text-[#D4D0C5] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          </button>
        </div>
      </div>

      {/* Status Alert Banner (Unlock notifications & audio clues) */}
      {hud.statusBanner && !hud.notebookOpen && !hud.comingSoonOpen && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-[#121416]/92 border border-[#BA181B] px-4 py-2 text-[11px] sm:text-xs font-mono-hud font-bold tracking-[0.12em] text-[#D4D0C5] uppercase text-center max-w-[90vw]">
          {hud.statusBanner}
        </div>
      )}

      {/* Center Reticle & Contextual Interaction Prompt */}
      {!hud.notebookOpen && !hud.comingSoonOpen && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
          aria-live="polite"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 opacity-80">
            <path
              d="M12 3v5M12 16v5M3 12h5M16 12h5"
              stroke={hud.interactionPrompt ? '#E63946' : '#D4D0C5'}
              strokeWidth="1.5"
            />
            <rect
              x="11"
              y="11"
              width="2"
              height="2"
              fill={hud.interactionPrompt ? '#E63946' : '#D4D0C5'}
            />
          </svg>

          {hud.interactionPrompt && (
            <div className="mt-4 bg-[#121416]/90 border border-[#BA181B] px-3 py-1.5 text-xs font-bold tracking-[0.12em] text-[#D4D0C5] uppercase whitespace-nowrap">
              {hud.interactionPrompt}
            </div>
          )}
        </div>
      )}

      {/* Brief Non-Blocking Evidence Dossier Slip */}
      {hud.recentEvidence && !hud.notebookOpen && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 sm:left-6 sm:translate-x-0 sm:bottom-6 max-w-xs bg-[#D4D0C5] text-[#121416] p-3.5 border-l-4 border-[#BA181B] dossier-paper-shadow pointer-events-none">
          <div className="flex justify-between text-[10px] font-mono-hud text-[#49473F] tracking-[0.12em] uppercase mb-1">
            <span>{hud.recentEvidence.code}</span>
            <span>{hud.recentEvidence.timestamp}</span>
          </div>
          <div className="font-display font-bold text-sm uppercase tracking-tight mb-1">
            {hud.recentEvidence.title}
          </div>
          <p className="font-dossier text-xs leading-snug m-0">
            {hud.recentEvidence.note}
          </p>
        </div>
      )}

      {/* Responsive Touch Controls */}
      <div className="flex lg:hidden items-end justify-between gap-4 pb-1">
        <div
          className="pointer-events-auto relative w-24 h-24 border border-[#637586]/60 bg-[#121416]/65 touch-none flex items-center justify-center"
          onTouchStart={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            joyOriginRef.current = {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            };
          }}
          onTouchMove={(e) => {
            if (!joyOriginRef.current) return;
            const t = e.touches[0];
            const maxR = 34;
            const dx = t.clientX - joyOriginRef.current.x;
            const dy = t.clientY - joyOriginRef.current.y;
            const dist = Math.hypot(dx, dy) || 1;
            const clamped = Math.min(maxR, dist);
            const nx = (dx / dist) * (clamped / maxR);
            const ny = -(dy / dist) * (clamped / maxR);
            setJoyKnob({
              x: (dx / dist) * clamped,
              y: (dy / dist) * clamped,
            });
            onTouchMove(nx, ny);
          }}
          onTouchEnd={() => {
            joyOriginRef.current = null;
            setJoyKnob({ x: 0, y: 0 });
            onTouchMove(0, 0);
          }}
        >
          <span className="absolute top-1 left-1.5 text-[9px] text-[#637586] tracking-[0.14em] uppercase">
            MOVE
          </span>
          <div
            className="w-8 h-8 border border-[#D4D0C5] bg-[#181F26]/90"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>

        <div className="flex items-end gap-2">
          <div
            className="pointer-events-auto w-24 h-24 border border-[#637586]/50 bg-[#121416]/45 touch-none flex items-center justify-center"
            onTouchStart={(e) => {
              const t = e.touches[0];
              lookPrevRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchMove={(e) => {
              if (!lookPrevRef.current) return;
              const t = e.touches[0];
              const dx = t.clientX - lookPrevRef.current.x;
              const dy = t.clientY - lookPrevRef.current.y;
              lookPrevRef.current = { x: t.clientX, y: t.clientY };
              onTouchLook(dx, dy);
            }}
            onTouchEnd={() => {
              lookPrevRef.current = null;
            }}
          >
            <span className="text-[9px] text-[#637586] tracking-[0.14em] uppercase">
              LOOK
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onToggleNotebook}
              className="pointer-events-auto px-3 py-2 bg-[#181F26]/90 border border-[#637586] text-[#D4D0C5] text-[10px] font-bold tracking-[0.1em] uppercase"
            >
              NOTE
            </button>
            <button
              type="button"
              onClick={onToggleFlashlight}
              className="pointer-events-auto px-3 py-2 bg-[#181F26]/90 border border-[#637586] text-[#D4D0C5] text-[10px] font-bold tracking-[0.1em] uppercase"
            >
              LIGHT
            </button>
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto px-3 py-2 bg-[#BA181B]/95 border border-[#E63946] text-[#D4D0C5] text-[10px] font-bold tracking-[0.1em] uppercase"
            >
              ACT
            </button>
          </div>
        </div>
      </div>

      {/* Desktop bottom hint */}
      {!hud.pointerLocked && !hud.notebookOpen && !hud.comingSoonOpen && (
        <div className="hidden lg:block text-center text-[10px] tracking-[0.14em] text-[#637586] uppercase hud-text-shadow">
          CLICK VIEWPORT TO LOCK MOUSE · [TAB] NOTEBOOK · [F] FLASHLIGHT
        </div>
      )}
    </div>
  );
}
