import { useEffect, useRef, useState } from 'react';
import { HorrorSoundEngine } from './audio/soundEngine';
import { CrtOverlay } from './components/CrtOverlay';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { NotebookModal } from './components/NotebookModal';
import { TitleScreen } from './components/TitleScreen';
import {
  TOTAL_INVESTIGATION_SECONDS,
  createInitialEvidence,
  createInitialQuestProgress,
  createInitialRecordings,
} from './game/horrorSystem';
import type { HudSnapshot } from './game/types';
import { PlaygroundEngine } from './scene/PlaygroundEngine';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  outcome: null,
  currentLocation: 'playground',
  locationLabel: 'SECTOR 01 // PLAYGROUND',
  objectiveText: 'SEARCH PLAYGROUND (0/3 CLUES)',
  evidenceFound: 0,
  evidenceTotal: 8,
  recordingsFound: 0,
  recordingsTotal: 2,
  timeRemaining: TOTAL_INVESTIGATION_SECONDS,
  totalTime: TOTAL_INVESTIGATION_SECONDS,
  flashlightOn: true,
  flashlightBattery: 100,
  paranoia: 0,
  horrorIntensity: 0,
  interactionPrompt: null,
  pointerLocked: false,
  muted: false,
  recentEvidence: null,
  statusBanner: null,
  jumpScareActive: false,
  swingsPushed: 0,
  clearTimeSeconds: 0,
  quest: createInitialQuestProgress(),
  evidenceList: createInitialEvidence(),
  recordingsList: createInitialRecordings(),
  activeRecordingId: null,
  activeRecordingPlaying: false,
  activeRecordingTime: 0,
  notebookOpen: false,
  comingSoonOpen: false,
  hasSavedProgress: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PlaygroundEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    document.body.dataset.state = 'title';
    const sound = new HorrorSoundEngine();
    const engine = new PlaygroundEngine(
      mount,
      (snapshot) => setHud(snapshot),
      sound,
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewRun();
    }

    return () => {
      engine.dispose();
      sound.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0A0C0E]">
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      <CrtOverlay
        paranoia={hud.paranoia}
        jumpScareActive={hud.jumpScareActive}
      />

      {hud.gameState === 'title' && (
        <TitleScreen
          hasSavedProgress={hud.hasSavedProgress}
          onStart={() => engineRef.current?.startNewRun()}
          onContinue={() => engineRef.current?.continueSavedRun()}
        />
      )}

      {hud.gameState === 'playing' && (
        <GameHud
          hud={hud}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleNotebook={() => engineRef.current?.toggleNotebook()}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          onInteract={() => engineRef.current?.interact()}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
        />
      )}

      {hud.gameState === 'playing' && hud.notebookOpen && (
        <NotebookModal
          hud={hud}
          onClose={() => engineRef.current?.toggleNotebook(false)}
          onExamineEvidence={(id) => engineRef.current?.examineEvidenceItem(id)}
          onSelectRecording={(id, auto) =>
            engineRef.current?.selectRecording(id, auto)
          }
          onTogglePlay={() => engineRef.current?.toggleRecordingPlayback()}
          onSeekRecording={(sec) => engineRef.current?.seekRecording(sec)}
        />
      )}

      {(hud.gameState === 'paused' ||
        hud.gameState === 'gameover' ||
        (hud.gameState === 'playing' && hud.comingSoonOpen)) && (
        <GameModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => engineRef.current?.startNewRun()}
          onTitle={() => engineRef.current?.returnToTitle()}
          onCloseComingSoon={() => engineRef.current?.closeComingSoon()}
          onCompleteMission={() => engineRef.current?.completeMissionFromForest()}
        />
      )}
    </div>
  );
}
