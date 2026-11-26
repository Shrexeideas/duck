import { useState } from 'react';
import { formatTimerMMSS } from '../game/horrorSystem';
import type { HudSnapshot, LocationId } from '../game/types';

interface NotebookModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onExamineEvidence: (id: string) => void;
  onSelectRecording: (id: string, autoplay?: boolean) => void;
  onTogglePlay: () => void;
  onSeekRecording: (seconds: number) => void;
}

const LOCATION_NAMES: Record<LocationId, string> = {
  playground: 'PLAYGROUND',
  shed: 'MAINTENANCE SHED',
  house: "CARETAKER'S HOUSE",
  tunnels: 'DRAINAGE TUNNELS',
  forest: 'DEEP FOREST',
};

export function NotebookModal({
  hud,
  onClose,
  onExamineEvidence,
  onSelectRecording,
  onTogglePlay,
  onSeekRecording,
}: NotebookModalProps) {
  const [tab, setTab] = useState<'evidence' | 'cassettes'>(
    hud.activeRecordingId ? 'cassettes' : 'evidence',
  );
  const collectedEvidence = hud.evidenceList.filter((e) => e.collected);
  const [selectedEvId, setSelectedEvId] = useState<string | null>(
    collectedEvidence[0]?.id ?? null,
  );

  const selectedEv =
    collectedEvidence.find((e) => e.id === selectedEvId) ??
    collectedEvidence[0] ??
    null;

  const collectedTapes = hud.recordingsList.filter((r) => r.collected);
  const activeTape =
    collectedTapes.find((r) => r.id === hud.activeRecordingId) ??
    collectedTapes[0] ??
    null;

  const sectorSteps: { id: string; label: string; open: boolean; done: boolean }[] = [
    { id: 'pg', label: '01 PLAYGROUND', open: true, done: hud.quest.shedUnlocked },
    { id: 'sh', label: '02 SHED', open: hud.quest.shedUnlocked, done: hud.quest.houseUnlocked },
    { id: 'hs', label: '03 HOUSE', open: hud.quest.houseUnlocked, done: hud.quest.tunnelsUnlocked },
    { id: 'tn', label: '04 TUNNELS', open: hud.quest.tunnelsUnlocked, done: hud.quest.forestUnlocked },
    { id: 'fr', label: '05 FOREST', open: hud.quest.forestUnlocked, done: hud.quest.forestCompleted },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#0A0C0E]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Investigation Notebook"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#181F26] border border-[#242D38] dossier-paper-shadow overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 border-b border-[#242D38] bg-[#121416]">
          <div>
            <div className="text-[10px] font-mono-hud tracking-[0.14em] text-[#637586] uppercase">
              CASE ARCHIVE // SECTOR 01–05
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#D4D0C5] uppercase tracking-[0.02em]">
              INVESTIGATION NOTEBOOK
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#BA181B] hover:bg-[#E63946] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-xs tracking-[0.12em] uppercase cursor-pointer"
          >
            [ CLOSE · TAB ]
          </button>
        </div>

        {/* Sector Progress Strip */}
        <div className="grid grid-cols-5 border-b border-[#242D38] bg-[#0F1215] text-[9px] sm:text-[10px] font-mono-hud tracking-[0.08em] uppercase">
          {sectorSteps.map((st) => (
            <div
              key={st.id}
              className={`px-2 py-2 border-r last:border-r-0 border-[#242D38] truncate ${
                st.done
                  ? 'text-[#4ADE80]'
                  : st.open
                    ? 'text-[#D4D0C5]'
                    : 'text-[#637586]/60'
              }`}
            >
              {st.done ? '[X]' : st.open ? '[>]' : '[ ]'} {st.label}
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#242D38] bg-[#121416]">
          <button
            type="button"
            onClick={() => setTab('evidence')}
            className={`flex-1 py-2.5 px-4 font-mono-hud text-xs font-bold tracking-[0.12em] uppercase cursor-pointer border-r border-[#242D38] ${
              tab === 'evidence'
                ? 'bg-[#181F26] text-[#D4D0C5] border-b-2 border-b-[#BA181B]'
                : 'text-[#637586] hover:text-[#D4D0C5]'
            }`}
          >
            EVIDENCE ({hud.evidenceFound}/{hud.evidenceTotal})
          </button>
          <button
            type="button"
            onClick={() => setTab('cassettes')}
            className={`flex-1 py-2.5 px-4 font-mono-hud text-xs font-bold tracking-[0.12em] uppercase cursor-pointer ${
              tab === 'cassettes'
                ? 'bg-[#181F26] text-[#D4D0C5] border-b-2 border-b-[#BA181B]'
                : 'text-[#637586] hover:text-[#D4D0C5]'
            }`}
          >
            CASSETTE DECK ({hud.recordingsFound}/{hud.recordingsTotal})
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'evidence' ? (
            collectedEvidence.length === 0 ? (
              <div className="border border-[#242D38] bg-[#121416] p-6 text-center font-mono-hud text-xs text-[#637586] uppercase tracking-[0.1em]">
                NO PHYSICAL EVIDENCE LOGGED YET. SEARCH OAKRIDGE SECTORS.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2 flex flex-col gap-2">
                  {collectedEvidence.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedEvId(item.id);
                        onExamineEvidence(item.id);
                      }}
                      className={`text-left p-3 border cursor-pointer ${
                        selectedEv?.id === item.id
                          ? 'bg-[#242D38] border-[#E63946] text-[#D4D0C5]'
                          : 'bg-[#121416] border-[#242D38] text-[#D4D0C5] hover:border-[#637586]'
                      }`}
                    >
                      <div className="flex justify-between text-[9px] font-mono-hud text-[#637586] uppercase">
                        <span>{item.code}</span>
                        <span>{LOCATION_NAMES[item.location]}</span>
                      </div>
                      <div className="font-display font-bold text-xs uppercase mt-1">
                        {item.title}
                      </div>
                    </button>
                  ))}
                </div>

                {selectedEv && (
                  <div className="md:col-span-3 bg-[#D4D0C5] text-[#121416] p-4 sm:p-5 border-l-4 border-[#BA181B] dossier-paper-shadow">
                    <div className="flex justify-between text-[10px] font-mono-hud text-[#49473F] uppercase tracking-[0.12em] mb-1.5">
                      <span>{selectedEv.code}</span>
                      <span>{selectedEv.timestamp}</span>
                    </div>
                    <h3 className="font-display font-extrabold text-lg uppercase tracking-tight mb-2">
                      {selectedEv.title}
                    </h3>
                    <p className="font-dossier text-xs sm:text-sm leading-relaxed mb-3">
                      {selectedEv.note}
                    </p>
                    <div className="border-t border-[#49473F]/30 pt-3 font-dossier text-xs leading-relaxed text-[#1E2022]">
                      {selectedEv.detailTranscript}
                    </div>
                  </div>
                )}
              </div>
            )
          ) : collectedTapes.length === 0 ? (
            <div className="border border-[#242D38] bg-[#121416] p-6 text-center font-mono-hud text-xs text-[#637586] uppercase tracking-[0.1em]">
              NO CASSETTE RECORDINGS RECOVERED YET. CHECK MAINTENANCE SHED & DRAINAGE TUNNELS.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {collectedTapes.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectRecording(rec.id, true)}
                    className={`p-3 border text-left cursor-pointer ${
                      activeTape?.id === rec.id
                        ? 'bg-[#242D38] border-[#E63946] text-[#D4D0C5]'
                        : 'bg-[#121416] border-[#242D38] text-[#D4D0C5] hover:border-[#637586]'
                    }`}
                  >
                    <div className="flex justify-between text-[9px] font-mono-hud text-[#637586] uppercase">
                      <span>{rec.code}</span>
                      <span className={rec.hiddenClueFound ? 'text-[#4ADE80]' : 'text-[#E63946]'}>
                        {rec.hiddenClueFound ? 'DECODED' : 'UNANALYZED'}
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm uppercase mt-1">
                      {rec.title}
                    </div>
                  </button>
                ))}
              </div>

              {activeTape && (
                <div className="bg-[#121416] border border-[#242D38] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <div className="text-[10px] font-mono-hud text-[#637586] uppercase">
                        MICRO-CASSETTE PLAYER // {activeTape.code}
                      </div>
                      <div className="font-display font-bold text-base text-[#D4D0C5] uppercase">
                        {activeTape.title}
                      </div>
                    </div>
                    <div className="font-mono-hud text-sm font-bold text-[#D4D0C5] tabular-nums">
                      {formatTimerMMSS(hud.activeRecordingTime)} /{' '}
                      {formatTimerMMSS(activeTape.durationSeconds)}
                    </div>
                  </div>

                  {/* Scrub Bar */}
                  <div className="mb-4">
                    <input
                      type="range"
                      min={0}
                      max={activeTape.durationSeconds}
                      step={0.5}
                      value={
                        hud.activeRecordingId === activeTape.id
                          ? hud.activeRecordingTime
                          : 0
                      }
                      onChange={(e) => {
                        if (hud.activeRecordingId !== activeTape.id) {
                          onSelectRecording(activeTape.id, false);
                        }
                        onSeekRecording(Number(e.target.value));
                      }}
                      aria-label="Cassette playback position"
                      className="w-full accent-[#BA181B] cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono-hud text-[#637586] uppercase mt-1">
                      <span>00:00</span>
                      <span>
                        CLUE MARKER [{formatTimerMMSS(activeTape.hiddenClueTime)}]
                      </span>
                      <span>{formatTimerMMSS(activeTape.durationSeconds)}</span>
                    </div>
                  </div>

                  {/* Transport Buttons */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (hud.activeRecordingId !== activeTape.id) {
                          onSelectRecording(activeTape.id, true);
                        } else {
                          onTogglePlay();
                        }
                      }}
                      className="px-4 py-2 bg-[#BA181B] hover:bg-[#E63946] text-[#D4D0C5] border border-[#E63946] font-mono-hud font-bold text-xs tracking-[0.12em] uppercase cursor-pointer"
                    >
                      {hud.activeRecordingId === activeTape.id && hud.activeRecordingPlaying
                        ? '[ PAUSE TAPE ]'
                        : '[ PLAY TAPE ]'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRecording(activeTape.id, false);
                        onSeekRecording(0);
                      }}
                      className="px-3 py-2 bg-transparent hover:bg-[#242D38] text-[#D4D0C5] border border-[#637586] font-mono-hud text-xs uppercase cursor-pointer"
                    >
                      [ REWIND ]
                    </button>
                  </div>

                  {/* Transcript + Hidden Clue */}
                  <div className="bg-[#D4D0C5] text-[#121416] p-3.5 border-l-4 border-[#637586] font-dossier text-xs leading-relaxed mb-3">
                    {activeTape.transcript}
                  </div>

                  {activeTape.hiddenClueFound ? (
                    <div className="bg-[#181F26] border border-[#4ADE80] p-3 font-mono-hud text-xs text-[#4ADE80] uppercase">
                      {activeTape.hiddenClueText}
                    </div>
                  ) : (
                    <div className="bg-[#181F26] border border-[#BA181B] p-3 font-mono-hud text-[11px] text-[#E4BEB9] uppercase">
                      PLAY OR SCRUB PAST [{formatTimerMMSS(activeTape.hiddenClueTime)}] TO ISOLATE ANOMALOUS AUDIO SIGNAL.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
