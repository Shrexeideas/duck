import { formatTimerMMSS } from '../game/horrorSystem';
import type { HudSnapshot } from '../game/types';

interface GameModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onCloseComingSoon: () => void;
  onCompleteMission: () => void;
}

export function GameModal({
  hud,
  onResume,
  onRestart,
  onTitle,
  onCloseComingSoon,
  onCompleteMission,
}: GameModalProps) {
  const isComingSoon = hud.gameState === 'playing' && hud.comingSoonOpen;
  const isPaused = hud.gameState === 'paused';
  const isVictory = hud.gameState === 'gameover' && hud.outcome === 'victory';

  const heading = isComingSoon
    ? 'COMING SOON'
    : isPaused
      ? 'INVESTIGATION PAUSED'
      : isVictory
        ? 'FOREST TRAIL COMPLETED'
        : hud.outcome === 'timeout'
          ? 'TIME EXPIRED'
          : 'YOU LOOKED AT IT';

  const reportCopy = isComingSoon
    ? 'MORE INVESTIGATIONS AWAIT. New locations and mysteries are currently under development. Stay tuned.'
    : isPaused
      ? 'Field recorder suspended. Resume surveillance when ready.'
      : isVictory
        ? 'All five Oakridge sectors cleared. Jimmy and Julian’s trail reached the northern perimeter boundary.'
        : hud.outcome === 'timeout'
          ? '08:00 containment window elapsed. Contact with field operative lost.'
          : 'Fatal visual exposure recorded at Oakridge. Camera feed severed.';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-5 bg-[#0A0C0E]/82"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="w-full max-w-md bg-[#181F26] border border-[#242D38] p-6 sm:p-7 dossier-paper-shadow">
        <div className="flex items-center justify-between text-[10px] font-mono-hud tracking-[0.14em] text-[#637586] uppercase mb-3">
          <span>
            {isComingSoon
              ? 'SECTOR 06 // LOCKED ARCHIVE'
              : isPaused
                ? 'STATUS // STANDBY'
                : 'INCIDENT REPORT // 09'}
          </span>
          <span
            className={
              isComingSoon
                ? 'text-[#F59E0B]'
                : isVictory
                  ? 'text-[#4ADE80]'
                  : 'text-[#E63946]'
            }
          >
            {isComingSoon
              ? 'CLASSIFIED'
              : isPaused
                ? 'PAUSED'
                : isVictory
                  ? 'CLEARED'
                  : 'TERMINATED'}
          </span>
        </div>

        <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#D4D0C5] uppercase mb-4">
          {heading}
        </h2>

        <div
          className={`bg-[#D4D0C5] text-[#121416] p-3.5 mb-5 border-l-4 ${
            isComingSoon
              ? 'border-[#F59E0B]'
              : isVictory
                ? 'border-[#22C55E]'
                : 'border-[#BA181B]'
          } font-dossier text-sm leading-snug`}
        >
          {reportCopy}
        </div>

        {/* 3 Tabular-nums Metric Tiles */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="bg-[#121416] border border-[#242D38] p-2.5">
            <div className="text-[9px] text-[#637586] tracking-[0.14em] uppercase">
              EVIDENCE
            </div>
            <div className="font-mono-hud font-bold text-lg text-[#D4D0C5] tabular-nums mt-0.5">
              {hud.evidenceFound}/{hud.evidenceTotal}
            </div>
          </div>
          <div className="bg-[#121416] border border-[#242D38] p-2.5">
            <div className="text-[9px] text-[#637586] tracking-[0.14em] uppercase">
              TAPES
            </div>
            <div className="font-mono-hud font-bold text-lg text-[#D4D0C5] tabular-nums mt-0.5">
              {hud.recordingsFound}/{hud.recordingsTotal}
            </div>
          </div>
          <div className="bg-[#121416] border border-[#242D38] p-2.5">
            <div className="text-[9px] text-[#637586] tracking-[0.14em] uppercase">
              TIME LEFT
            </div>
            <div className="font-mono-hud font-bold text-lg text-[#D4D0C5] tabular-nums mt-0.5">
              {formatTimerMMSS(hud.timeRemaining)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isComingSoon ? (
            <>
              {hud.quest.forestCompleted && (
                <button
                  type="button"
                  onClick={onCompleteMission}
                  className="w-full py-3 px-4 bg-[#BA181B] hover:bg-[#E63946] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-xs tracking-[0.14em] uppercase cursor-pointer"
                >
                  [ FILE FINAL REPORT ]
                </button>
              )}
              <button
                type="button"
                onClick={onCloseComingSoon}
                className="w-full py-2.5 px-4 bg-transparent hover:bg-[#242D38] text-[#D4D0C5] border border-[#637586] font-mono-hud text-xs tracking-[0.12em] uppercase cursor-pointer"
              >
                [ CONTINUE EXPLORING FOREST ]
              </button>
            </>
          ) : isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-4 bg-[#BA181B] hover:bg-[#E63946] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-xs tracking-[0.14em] uppercase cursor-pointer"
            >
              [ RESUME INVESTIGATION ]
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-3 px-4 bg-[#BA181B] hover:bg-[#E63946] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-xs tracking-[0.14em] uppercase cursor-pointer"
            >
              [ TRY AGAIN ]
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-4 bg-transparent hover:bg-[#242D38] text-[#D4D0C5] border border-[#637586] font-mono-hud text-xs tracking-[0.12em] uppercase cursor-pointer"
            >
              [ RESTART RUN ]
            </button>
          )}

          {!isComingSoon && (
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 px-4 bg-transparent hover:bg-[#242D38] text-[#637586] hover:text-[#D4D0C5] border border-[#242D38] font-mono-hud text-xs tracking-[0.12em] uppercase cursor-pointer"
            >
              [ EXIT TO DOSSIER ]
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
