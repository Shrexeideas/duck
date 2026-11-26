interface TitleScreenProps {
  hasSavedProgress: boolean;
  onStart: () => void;
  onContinue: () => void;
}

export function TitleScreen({
  hasSavedProgress,
  onStart,
  onContinue,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-10 pointer-events-none">
      {/* Dark atmospheric gradient backing on left third for legibility while leaving 3D playground visible */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,12,14,0.92) 0%, rgba(10,12,14,0.72) 44%, rgba(10,12,14,0.22) 100%)',
        }}
      />

      {/* Top surveillance corner metadata */}
      <div className="relative z-10 flex items-center justify-between text-[11px] tracking-[0.14em] text-[#637586] uppercase font-mono-hud">
        <span>CASE FILE // 09-OAKRIDGE</span>
        <span className="hidden sm:inline">CAM 04 · 02:14 AM</span>
      </div>

      {/* Main asymmetric dossier lockup */}
      <main className="relative z-10 max-w-lg my-auto pointer-events-auto">
        <div className="border border-[#242D38] bg-[#121416]/90 p-6 sm:p-8 dossier-paper-shadow">
          {/* Custom inline SVG Title Lockup */}
          <svg
            viewBox="0 0 420 132"
            className="w-full h-auto mb-5"
            role="img"
            aria-label="DON'T LOOK AT THE DUCK"
          >
            <rect x="0" y="0" width="420" height="2" fill="#BA181B" />
            <rect x="0" y="128" width="110" height="2" fill="#637586" />
            {/* Crosshair eye mark */}
            <g transform="translate(388, 22)" stroke="#E63946" strokeWidth="1.5" fill="none">
              <path d="M-12,0 L-4,0 M4,0 L12,0 M0,-12 L0,-4 M0,4 L0,12" />
              <circle cx="0" cy="0" r="6" />
              <circle cx="0" cy="0" r="2" fill="#E63946" />
            </g>
            <text
              x="0"
              y="44"
              fill="#D4D0C5"
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="36"
              letterSpacing="-1"
            >
              DON&apos;T LOOK
            </text>
            <text
              x="0"
              y="88"
              fill="#D4D0C5"
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="36"
              letterSpacing="-1"
            >
              AT THE <tspan fill="#E63946">DUCK</tspan>
            </text>
            <text
              x="0"
              y="114"
              fill="#637586"
              fontFamily="Space Mono, monospace"
              fontSize="11"
              letterSpacing="2"
            >
              PSYCHOLOGICAL FIELD INVESTIGATION
            </text>
          </svg>

          {/* Weathered evidence paper directive slip */}
          <div className="bg-[#D4D0C5] text-[#121416] p-4 mb-6 border-l-4 border-[#BA181B] font-dossier text-sm leading-relaxed">
            <div className="flex justify-between items-center text-[10px] font-mono-hud tracking-[0.12em] text-[#49473F] mb-1.5 uppercase">
              <span>FIELD DIRECTIVE</span>
              <span>SECTORS 01–05</span>
            </div>
            <p className="m-0">
              Trace Jimmy and Julian&apos;s trail from Oakridge Playground
              through the Maintenance Shed, Caretaker&apos;s House, Drainage
              Tunnels, and Deep Forest. Do not hold your gaze on the figure in
              the fog.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {hasSavedProgress && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full py-3 px-6 bg-[#181F26] hover:bg-[#242D38] text-[#D4D0C5] border border-[#637586] font-mono-hud font-bold text-xs tracking-[0.14em] uppercase cursor-pointer transition-colors"
              >
                [ CONTINUE INVESTIGATION ]
              </button>
            )}

            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="w-full py-3.5 px-6 bg-[#BA181B] hover:bg-[#E63946] active:bg-[#9B2226] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-sm tracking-[0.14em] uppercase cursor-pointer transition-colors"
            >
              {hasSavedProgress ? '[ NEW INVESTIGATION ]' : '[ ENTER PLAYGROUND ]'}
            </button>
          </div>
        </div>
      </main>

      {/* Single flat control hint line */}
      <footer className="relative z-10 text-[11px] tracking-[0.1em] text-[#637586] font-mono-hud uppercase hud-text-shadow">
        WASD Move · Mouse Look · E / Click Interact · F Flashlight · Tab Notebook · Esc Pause
      </footer>
    </div>
  );
}
