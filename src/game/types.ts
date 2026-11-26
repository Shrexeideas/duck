export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'victory' | 'caught' | 'timeout' | null;

export type LocationId =
  | 'playground'
  | 'shed'
  | 'house'
  | 'tunnels'
  | 'forest';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  gateId?: string; // If set, active only while gate is locked
}

export interface SwingState {
  id: string;
  label: string;
  angle: number; // radians, 0 = hanging straight down
  angularVelocity: number; // rad/s
  chainLength: number; // meters
  damping: number;
  creakCooldown: number;
  pushCount: number;
}

export interface SeesawState {
  angle: number; // radians
  angularVelocity: number;
  targetBias: number;
  pushCooldown: number;
}

export interface CarouselState {
  angle: number;
  angularVelocity: number;
  damping: number;
  squeakCooldown: number;
}

export interface EvidenceItem {
  id: string;
  location: LocationId;
  code: string;
  title: string;
  note: string;
  detailTranscript: string;
  timestamp: string;
  position: Vec3;
  collected: boolean;
  examined: boolean;
  mandatory: boolean;
}

export interface CassetteRecording {
  id: string;
  location: LocationId;
  code: string;
  title: string;
  durationSeconds: number;
  transcript: string;
  hiddenClueTime: number; // seconds into tape where hidden clue occurs
  hiddenClueText: string;
  position: Vec3;
  collected: boolean;
  listened: boolean;
  hiddenClueFound: boolean;
}

export interface QuestProgress {
  shedUnlocked: boolean;
  houseUnlocked: boolean;
  tunnelsUnlocked: boolean;
  forestUnlocked: boolean;
  forestCompleted: boolean;
  deductionCompleted: boolean;
}

export type DuckMode =
  | 'dormant'
  | 'stalking'
  | 'peeking'
  | 'freezing'
  | 'approaching'
  | 'lunging';

export interface DuckState {
  mode: DuckMode;
  x: number;
  z: number;
  yaw: number;
  stareExposure: number; // 0..1; >= 1 triggers jump scare
  relocateTimer: number;
  stepTimer: number;
  isSeenByPlayer: boolean;
  distanceToPlayer: number;
  scriptedEventTriggered: number;
  lungeTimer: number;
  sightingsCount: number;
}

export interface HorrorSnapshot {
  intensity: number; // 0..1
  paranoia: number; // 0..1
  glitchAmount: number; // 0..1
  heartbeatRateBpm: number;
  flickerActive: boolean;
}

export interface InteractableHint {
  id: string;
  kind:
    | 'swing'
    | 'seesaw'
    | 'carousel'
    | 'evidence'
    | 'recording'
    | 'door'
    | 'gate'
    | 'coming_soon'
    | 'duck';
  prompt: string;
  distance: number;
}

export interface HudSnapshot {
  gameState: GameState;
  outcome: GameOutcome;
  currentLocation: LocationId;
  locationLabel: string;
  objectiveText: string;
  evidenceFound: number;
  evidenceTotal: number;
  recordingsFound: number;
  recordingsTotal: number;
  timeRemaining: number;
  totalTime: number;
  flashlightOn: boolean;
  flashlightBattery: number; // 0..100
  paranoia: number; // 0..1
  horrorIntensity: number; // 0..1
  interactionPrompt: string | null;
  pointerLocked: boolean;
  muted: boolean;
  recentEvidence: EvidenceItem | null;
  statusBanner: string | null;
  jumpScareActive: boolean;
  swingsPushed: number;
  clearTimeSeconds: number;
  quest: QuestProgress;
  evidenceList: EvidenceItem[];
  recordingsList: CassetteRecording[];
  activeRecordingId: string | null;
  activeRecordingPlaying: boolean;
  activeRecordingTime: number;
  notebookOpen: boolean;
  comingSoonOpen: boolean;
  hasSavedProgress: boolean;
}

export interface SaveProgressData {
  version: 1;
  playerPos: Vec2;
  yaw: number;
  timeRemaining: number;
  flashlightBattery: number;
  collectedEvidenceIds: string[];
  examinedEvidenceIds: string[];
  collectedRecordingIds: string[];
  listenedRecordingIds: string[];
  hiddenClueRecordingIds: string[];
  quest: QuestProgress;
  swingsPushed: number;
}
