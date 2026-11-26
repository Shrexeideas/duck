import type {
  CassetteRecording,
  DuckState,
  EvidenceItem,
  HorrorSnapshot,
  LocationId,
  QuestProgress,
  SaveProgressData,
  Vec2,
} from './types';

export const TOTAL_INVESTIGATION_SECONDS = 480; // 8 minutes across 5 connected locations
export const SAVE_STORAGE_KEY = 'dont_look_duck_save_v1';

export const LOCATION_LABELS: Record<LocationId, string> = {
  playground: 'SECTOR 01 // PLAYGROUND',
  shed: 'SECTOR 02 // MAINTENANCE SHED',
  house: "SECTOR 03 // CARETAKER'S HOUSE",
  tunnels: 'SECTOR 04 // DRAINAGE TUNNELS',
  forest: 'SECTOR 05 // DEEP FOREST',
};

export function detectLocation(x: number, z: number): LocationId {
  if (z <= -46.9) return 'forest';
  if (z <= -8.5 && x >= 38) return 'tunnels';
  if (x >= 39.1) return 'house';
  if (x >= 20.8) return 'shed';
  return 'playground';
}

export function createInitialEvidence(): EvidenceItem[] {
  return [
    // PLAYGROUND (3 mandatory clues)
    {
      id: 'ev-poster',
      location: 'playground',
      code: 'ITEM // 01-A',
      title: "JIMMY'S MISSING POSTER",
      note: 'Sun-bleached notice stapled to the park board. Last seen near Oakridge swings at dusk. Red ink circles the carousel.',
      detailTranscript:
        'OAKRIDGE PD MISSING JUVENILE: JIMMY HENDERSON (AGE 8). Last observed wearing a yellow rain jacket near the north swing bays. Witnesses reported an unidentified caretaker moving equipment toward the East Maintenance Shed.',
      timestamp: '02:14 AM',
      position: { x: -7.2, y: 1.38, z: -13.82 },
      collected: false,
      examined: false,
      mandatory: true,
    },
    {
      id: 'ev-duck-toy',
      location: 'playground',
      code: 'ITEM // 01-B',
      title: 'BROKEN YELLOW DUCK TOY',
      note: 'Cracked vinyl bath duck half-buried in wet sand. Its left eye socket has been scraped hollow from the inside.',
      detailTranscript:
        'FIELD NOTE: Jimmy never left home without this toy. Fresh boot prints press straight into the sandbox rim and angle directly toward the rusted swing frame.',
      timestamp: '02:16 AM',
      position: { x: 6.7, y: 0.14, z: 6.8 },
      collected: false,
      examined: false,
      mandatory: true,
    },
    {
      id: 'ev-swing-marking',
      location: 'playground',
      code: 'ITEM // 01-C',
      title: 'HIDDEN SWING MARKING',
      note: 'Deep gouges etched into the rusted A-frame leg: "SHED KEY UNDER BENCH — DO NOT LOOK BACK AT IT".',
      detailTranscript:
        'CARVED INSCRIPTION ON SWING PILLAR: "IT ONLY MOVES WHEN YOUR EYES SLIP. CHECK THE SHED ARCHIVE. — JULIAN"',
      timestamp: '02:19 AM',
      position: { x: -2.4, y: 1.08, z: -1.25 },
      collected: false,
      examined: false,
      mandatory: true,
    },

    // MAINTENANCE SHED (1 mandatory evidence + 1 cassette)
    {
      id: 'ev-surveillance-photo',
      location: 'shed',
      code: 'ITEM // 02-A',
      title: 'SURVEILLANCE PHOTOGRAPH',
      note: 'Grainy 1998 security still stamped CAM-02. A tall porcelain duck stands beside the Caretaker’s rear porch.',
      detailTranscript:
        'ARCHIVE PRINT #98-04: Taken 14 minutes before Oakridge Park closed permanently. A child’s shadow stretches across the shed wall while no one appears in the doorway. Rear door key tag reads: CARETAKER RESIDENCE.',
      timestamp: '02:24 AM',
      position: { x: 35.4, y: 0.96, z: 3.4 },
      collected: false,
      examined: false,
      mandatory: true,
    },

    // CARETAKER'S HOUSE (2 mandatory evidences)
    {
      id: 'ev-jimmy-photo',
      location: 'house',
      code: 'ITEM // 03-A',
      title: "JIMMY'S ORIGINAL PHOTO",
      note: 'Warm family snapshot tucked inside a dusty dresser drawer. On the reverse, hurried handwriting: "HE FOUND THE HATCH".',
      detailTranscript:
        'PHOTOGRAPH REVERSE: "Jimmy kept staring at the duck statue behind the house. By Tuesday night his footprints led down into the storm culvert beneath the kitchen."',
      timestamp: '02:31 AM',
      position: { x: 57.8, y: 0.92, z: 2.8 },
      collected: false,
      examined: false,
      mandatory: true,
    },
    {
      id: 'ev-caretaker-log',
      location: 'house',
      code: 'ITEM // 03-B',
      title: "CARETAKER'S INCIDENT LOG",
      note: 'Coffee-stained ledger abandoned beside packed suitcases. Final entry dated 11/04 warns of echoes in the drainage culvert.',
      detailTranscript:
        'LEDGER ENTRY 11/04: "Packed everything in ten minutes. Whatever followed the boy into Sector 04 mimics voices in the pipes. Locked the culvert hatch from the inside. Julian went down with his tape deck anyway."',
      timestamp: '02:35 AM',
      position: { x: 51.5, y: 0.88, z: -4.4 },
      collected: false,
      examined: false,
      mandatory: true,
    },

    // FOREST (2 mandatory evidences)
    {
      id: 'ev-jimmy-belongings',
      location: 'forest',
      code: 'ITEM // 05-A',
      title: "JIMMY'S BACKPACK",
      note: 'Torn canvas schoolbag snagged on pine roots. Inside sits a wet sketchbook filled with yellow duck silhouettes.',
      detailTranscript:
        'EVIDENCE INVENTORY: Small green backpack, one flashlight battery housing, and twelve crayon pages all titled "IT FOLLOWED ME PAST THE TUNNEL". Trail markers continue north.',
      timestamp: '02:46 AM',
      position: { x: 37.6, y: 0.22, z: -62.5 },
      collected: false,
      examined: false,
      mandatory: true,
    },
    {
      id: 'ev-julian-notes',
      location: 'forest',
      code: 'ITEM // 05-B',
      title: "JULIAN'S FINAL NOTES",
      note: 'Mud-splattered clipboard pinned beneath a red survey ribbon near the outer forest barrier.',
      detailTranscript:
        'INVESTIGATOR JULIAN — FINAL REPORT: "The storm drains feed straight out into the northern pines. Jimmy crossed the clearing before 03:00, but the boundary gate ahead is chained shut. Whatever waits beyond Sector 05 is still watching from the fog."',
      timestamp: '02:51 AM',
      position: { x: 45.2, y: 0.36, z: -74.5 },
      collected: false,
      examined: false,
      mandatory: true,
    },
  ];
}

export function createInitialRecordings(): CassetteRecording[] {
  return [
    {
      id: 'rec-julian-1',
      location: 'shed',
      code: 'TAPE // 01',
      title: "JULIAN'S SHED RECORDING",
      durationSeconds: 18,
      transcript:
        '[00:02] "This is Julian Mercer, 01:40 AM inside the Oakridge Maintenance Shed. Swings outside keep moving without wind." [00:11] "Found a caretaker key ring on the workbench—the trail leads through the house into the drainage system."',
      hiddenClueTime: 11,
      hiddenClueText:
        'AUDIO CLUE DETECTED [00:11]: Metallic key jingle followed by whispered numbers: "3-0-4... Caretaker House".',
      position: { x: 34.4, y: 0.96, z: -3.5 },
      collected: false,
      listened: false,
      hiddenClueFound: false,
    },
    {
      id: 'rec-julian-2',
      location: 'tunnels',
      code: 'TAPE // 02',
      title: "JULIAN'S TUNNEL RECORDING",
      durationSeconds: 22,
      transcript:
        '[00:03] "Water is ankle-deep down here in Sector 04. Something is splashing behind me whenever the flashlight dims." [00:14] *Static spike* "...North culvert grate opens directly into the Deep Forest! Do not look back when the latch drops!"',
      hiddenClueTime: 14,
      hiddenClueText:
        'HIDDEN CLUE DECODED [00:14]: Beneath the tape hiss, a mechanical lock code clicks three times — NORTH FOREST GRATE OVERRIDE UNLOCKED.',
      position: { x: 49.5, y: 0.78, z: -26.0 },
      collected: false,
      listened: false,
      hiddenClueFound: false,
    },
  ];
}

export function createInitialQuestProgress(): QuestProgress {
  return {
    shedUnlocked: false,
    houseUnlocked: false,
    tunnelsUnlocked: false,
    forestUnlocked: false,
    forestCompleted: false,
    deductionCompleted: false,
  };
}

export function evaluateQuestUnlocks(
  evidence: readonly EvidenceItem[],
  recordings: readonly CassetteRecording[],
  prev: QuestProgress,
): { next: QuestProgress; newlyUnlocked: string | null } {
  const hasEv = (id: string) => Boolean(evidence.find((e) => e.id === id)?.collected);
  const rec1 = recordings.find((r) => r.id === 'rec-julian-1');
  const rec2 = recordings.find((r) => r.id === 'rec-julian-2');

  const playgroundDone =
    hasEv('ev-poster') && hasEv('ev-duck-toy') && hasEv('ev-swing-marking');
  const shedDone =
    playgroundDone && hasEv('ev-surveillance-photo') && Boolean(rec1?.listened);
  const houseDone =
    shedDone && hasEv('ev-jimmy-photo') && hasEv('ev-caretaker-log');
  const deductionDone =
    houseDone &&
    Boolean(rec2?.collected) &&
    Boolean(rec2?.listened) &&
    Boolean(rec2?.hiddenClueFound);
  const forestDone =
    deductionDone && hasEv('ev-jimmy-belongings') && hasEv('ev-julian-notes');

  const next: QuestProgress = {
    shedUnlocked: prev.shedUnlocked || playgroundDone,
    houseUnlocked: prev.houseUnlocked || shedDone,
    tunnelsUnlocked: prev.tunnelsUnlocked || houseDone,
    deductionCompleted: prev.deductionCompleted || deductionDone,
    forestUnlocked: prev.forestUnlocked || deductionDone,
    forestCompleted: prev.forestCompleted || forestDone,
  };

  let newlyUnlocked: string | null = null;
  if (!prev.shedUnlocked && next.shedUnlocked) {
    newlyUnlocked = 'EAST SHED GATE UNLOCKED — PROCEED TO MAINTENANCE SHED';
  } else if (!prev.houseUnlocked && next.houseUnlocked) {
    newlyUnlocked = "REAR GATE UNLOCKED — PROCEED TO CARETAKER'S HOUSE";
  } else if (!prev.tunnelsUnlocked && next.tunnelsUnlocked) {
    newlyUnlocked = 'CULVERT HATCH UNLOCKED — DESCEND INTO DRAINAGE TUNNELS';
  } else if (!prev.forestUnlocked && next.forestUnlocked) {
    newlyUnlocked = 'HIDDEN AUDIO CLUE DECODED — FOREST GATE UNLOCKED';
  } else if (!prev.forestCompleted && next.forestCompleted) {
    newlyUnlocked = 'FOREST TRAIL COMPLETED — PROCEED TO SECTOR 06 BOUNDARY';
  }

  return { next, newlyUnlocked };
}

export function getObjectiveSummary(
  evidence: readonly EvidenceItem[],
  recordings: readonly CassetteRecording[],
  quest: QuestProgress,
): string {
  if (!quest.shedUnlocked) {
    const count = evidence.filter((e) => e.location === 'playground' && e.collected).length;
    return `SEARCH PLAYGROUND (${count}/3 CLUES)`;
  }
  if (!quest.houseUnlocked) {
    const photo = evidence.find((e) => e.id === 'ev-surveillance-photo')?.collected;
    const tape = recordings.find((r) => r.id === 'rec-julian-1');
    if (!tape?.collected || !photo) {
      return 'SEARCH MAINTENANCE SHED (FIND TAPE & PHOTO)';
    }
    return 'PLAY TAPE // 01 IN NOTEBOOK [TAB] TO UNLOCK HOUSE';
  }
  if (!quest.tunnelsUnlocked) {
    const count = evidence.filter((e) => e.location === 'house' && e.collected).length;
    return `INVESTIGATE CARETAKER'S HOUSE (${count}/2 CLUES)`;
  }
  if (!quest.forestUnlocked) {
    const tape2 = recordings.find((r) => r.id === 'rec-julian-2');
    if (!tape2?.collected) {
      return 'EXPLORE DRAINAGE TUNNELS (LOCATE FINAL TAPE)';
    }
    if (!tape2.hiddenClueFound || !tape2.listened) {
      return 'DECODE TAPE // 02 IN NOTEBOOK [TAB] TO UNLOCK FOREST';
    }
  }
  if (!quest.forestCompleted) {
    const count = evidence.filter((e) => e.location === 'forest' && e.collected).length;
    return `SEARCH DEEP FOREST (${count}/2 CLUES)`;
  }
  return 'APPROACH NORTH FOREST BOUNDARY';
}

export function createInitialDuckState(): DuckState {
  return {
    mode: 'dormant',
    x: 11.5,
    z: -14.0,
    yaw: 0.4,
    stareExposure: 0,
    relocateTimer: 6.5,
    stepTimer: 0,
    isSeenByPlayer: false,
    distanceToPlayer: 24.5,
    scriptedEventTriggered: 0,
    lungeTimer: 0,
    sightingsCount: 0,
  };
}

export function computeHorrorIntensity(
  timeRemaining: number,
  totalTime: number,
  evidenceFound: number,
  totalEvidence: number,
  duckState: Pick<DuckState, 'stareExposure' | 'distanceToPlayer' | 'mode'>,
): number {
  const safeTotal = Math.max(1, totalTime);
  const timeProgress = 1 - Math.max(0, Math.min(1, timeRemaining / safeTotal));
  const evidenceProgress =
    totalEvidence > 0 ? Math.min(1, evidenceFound / totalEvidence) : 0;

  const timeCurve = Math.pow(timeProgress, 1.35) * 0.56;
  const evidenceCurve = evidenceProgress * 0.3;
  const proximityBoost =
    duckState.distanceToPlayer < 10
      ? ((10 - duckState.distanceToPlayer) / 10) * 0.18
      : 0;
  const stareBoost = duckState.stareExposure * 0.35;
  const lungeBoost = duckState.mode === 'lunging' ? 0.5 : 0;

  return Math.max(
    0,
    Math.min(1, timeCurve + evidenceCurve + proximityBoost + stareBoost + lungeBoost),
  );
}

export interface DuckUpdateResult {
  triggerJumpScare: boolean;
  triggerCreepAudio: boolean;
  triggerSwingHaunt: boolean;
  triggerVanish: boolean;
  lookDot: number;
}

function getLocationSpawnSpot(
  location: LocationId,
  playerPos: Vec2,
  fx: number,
  fz: number,
  spawnDist: number,
  rng: () => number,
): Vec2 {
  const backwardAngle = Math.atan2(-fz, -fx);
  const offsetAngle = (rng() - 0.5) * 2.0;
  const angle = backwardAngle + offsetAngle;
  let nx = playerPos.x + Math.cos(angle) * spawnDist;
  let nz = playerPos.z + Math.sin(angle) * spawnDist;

  if (location === 'playground') {
    nx = Math.max(-18.5, Math.min(18.5, nx));
    nz = Math.max(-18.5, Math.min(18.5, nz));
  } else if (location === 'shed') {
    nx = Math.max(29.8, Math.min(37.8, nx));
    nz = Math.max(-4.5, Math.min(4.5, nz));
  } else if (location === 'house') {
    nx = Math.max(48.8, Math.min(59.8, nx));
    nz = Math.max(-7.2, Math.min(5.2, nz));
  } else if (location === 'tunnels') {
    // Keep Duck in front or behind along tunnel corridor cleanly
    if (playerPos.z > -22) {
      nx = 55.0;
      nz = Math.max(-27.5, Math.min(-10.0, playerPos.z - (rng() > 0.5 ? 7 : -7)));
    } else {
      nx = 42.0;
      nz = Math.max(-44.5, Math.min(-25.0, playerPos.z - (rng() > 0.5 ? 7 : -7)));
    }
  } else {
    nx = Math.max(26.0, Math.min(58.0, nx));
    nz = Math.max(-84.0, Math.min(-49.0, nz));
  }
  return { x: nx, z: nz };
}

export function updateDuckBehavior(
  duck: DuckState,
  playerPos: Vec2,
  playerForward: Vec2,
  horrorIntensity: number,
  flashlightOn: boolean,
  dt: number,
  rng: () => number = Math.random,
  location: LocationId = 'playground',
): DuckUpdateResult {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);

  if (duck.mode === 'lunging') {
    duck.lungeTimer += safeDt;
    return {
      triggerJumpScare: false,
      triggerCreepAudio: false,
      triggerSwingHaunt: false,
      triggerVanish: false,
      lookDot: 1,
    };
  }

  const fwdLen = Math.hypot(playerForward.x, playerForward.z) || 1;
  const fx = playerForward.x / fwdLen;
  const fz = playerForward.z / fwdLen;

  const toDuckX = duck.x - playerPos.x;
  const toDuckZ = duck.z - playerPos.z;
  const dist = Math.hypot(toDuckX, toDuckZ) || 0.001;
  duck.distanceToPlayer = dist;

  const dirX = toDuckX / dist;
  const dirZ = toDuckZ / dist;

  const lookDot = fx * dirX + fz * dirZ;
  const maxSightRange = flashlightOn ? 27 : 14;
  const isSeen = lookDot > 0.72 && dist < maxSightRange;
  const wasSeen = duck.isSeenByPlayer;
  duck.isSeenByPlayer = isSeen;

  if (!wasSeen && isSeen) {
    duck.sightingsCount += 1;
  }

  duck.yaw = Math.atan2(playerPos.x - duck.x, playerPos.z - duck.z);

  let triggerCreepAudio = false;
  let triggerSwingHaunt = false;
  let triggerVanish = false;

  // In peeking mode, approaching closer under flashlight causes the Duck to abruptly vanish
  if (duck.mode === 'peeking' && isSeen && dist < 4.5 && flashlightOn) {
    duck.mode = 'stalking';
    duck.stareExposure = 0;
    const spot = getLocationSpawnSpot(location, playerPos, fx, fz, 11.5, rng);
    duck.x = spot.x;
    duck.z = spot.z;
    duck.relocateTimer = 5.5;
    return {
      triggerJumpScare: false,
      triggerCreepAudio: true,
      triggerSwingHaunt: false,
      triggerVanish: true,
      lookDot,
    };
  }

  if (isSeen) {
    duck.mode = 'freezing';
    const closenessFactor = Math.max(0.45, 1.55 - dist / 16);
    const intensityFactor = 0.72 + horrorIntensity * 0.85;
    const coneFactor = lookDot > 0.9 ? 1.32 : 0.92;
    duck.stareExposure = Math.min(
      1,
      duck.stareExposure + safeDt * 0.52 * closenessFactor * intensityFactor * coneFactor,
    );

    if (duck.stareExposure >= 1 || dist <= 1.72) {
      duck.mode = 'lunging';
      duck.lungeTimer = 0;
      return {
        triggerJumpScare: true,
        triggerCreepAudio: false,
        triggerSwingHaunt: false,
        triggerVanish: false,
        lookDot,
      };
    }
  } else {
    duck.stareExposure = Math.max(0, duck.stareExposure - safeDt * 0.28);

    if (duck.mode === 'dormant' && horrorIntensity > 0.06) {
      duck.mode = 'stalking';
    }

    if (duck.mode !== 'dormant') {
      duck.relocateTimer -= safeDt;

      if (horrorIntensity > 0.28 && dist > 4.4) {
        duck.mode = 'approaching';
        const creepSpeed = 1.0 + horrorIntensity * 2.0;
        duck.x -= dirX * creepSpeed * safeDt;
        duck.z -= dirZ * creepSpeed * safeDt;
      } else {
        duck.mode = rng() < 0.3 ? 'peeking' : 'stalking';
      }

      if (duck.relocateTimer <= 0 && lookDot < 0.35) {
        const minSpawnDist = Math.max(5.0, 13.5 - horrorIntensity * 7.2);
        const maxSpawnDist = Math.max(8.0, 19.0 - horrorIntensity * 7.5);
        const spawnDist = minSpawnDist + rng() * (maxSpawnDist - minSpawnDist);
        const spot = getLocationSpawnSpot(
          location,
          playerPos,
          fx,
          fz,
          spawnDist,
          rng,
        );

        duck.x = spot.x;
        duck.z = spot.z;
        duck.yaw = Math.atan2(playerPos.x - duck.x, playerPos.z - duck.z);
        duck.mode = rng() < 0.35 ? 'peeking' : 'stalking';
        duck.relocateTimer = Math.max(3.6, 8.8 - horrorIntensity * 4.5 + rng() * 3.0);
        triggerCreepAudio = true;

        if (location === 'playground' && rng() < 0.45) {
          triggerSwingHaunt = true;
        }
      }
    }
  }

  return {
    triggerJumpScare: false,
    triggerCreepAudio,
    triggerSwingHaunt,
    triggerVanish,
    lookDot,
  };
}

export function computeHorrorSnapshot(
  horrorIntensity: number,
  duck: Pick<DuckState, 'stareExposure' | 'isSeenByPlayer' | 'mode'>,
  elapsedTime: number,
): HorrorSnapshot {
  const paranoia = Math.max(
    horrorIntensity * 0.55,
    Math.min(1, duck.stareExposure * 0.92 + (duck.isSeenByPlayer ? 0.14 : 0)),
  );
  const glitchAmount =
    duck.mode === 'lunging'
      ? 1
      : paranoia > 0.45
        ? Math.min(1, (paranoia - 0.45) / 0.55)
        : 0;

  const heartbeatRateBpm = Math.round(64 + paranoia * 92);

  const flickerWave =
    Math.sin(elapsedTime * 19.3) * Math.sin(elapsedTime * 7.1) +
    Math.sin(elapsedTime * 31.7) * 0.4;
  const flickerActive =
    horrorIntensity > 0.35 && flickerWave > 0.92 - horrorIntensity * 0.32;

  return {
    intensity: horrorIntensity,
    paranoia,
    glitchAmount,
    heartbeatRateBpm,
    flickerActive,
  };
}

export function checkVictoryAtExit(
  playerPos: Vec2,
  exitPos: Vec2,
  evidenceFound: number,
  evidenceTotal: number,
): boolean {
  if (evidenceFound < evidenceTotal) return false;
  const dist = Math.hypot(playerPos.x - exitPos.x, playerPos.z - exitPos.z);
  return dist <= 3.1;
}

export function formatTimerMMSS(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function validateSaveData(raw: unknown): SaveProgressData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Partial<SaveProgressData>;
  if (
    d.version !== 1 ||
    !d.playerPos ||
    typeof d.playerPos.x !== 'number' ||
    typeof d.playerPos.z !== 'number' ||
    !Number.isFinite(d.playerPos.x) ||
    !Number.isFinite(d.playerPos.z) ||
    typeof d.yaw !== 'number' ||
    typeof d.timeRemaining !== 'number' ||
    d.timeRemaining <= 0 ||
    typeof d.flashlightBattery !== 'number' ||
    !Array.isArray(d.collectedEvidenceIds) ||
    !Array.isArray(d.examinedEvidenceIds) ||
    !Array.isArray(d.collectedRecordingIds) ||
    !Array.isArray(d.listenedRecordingIds) ||
    !Array.isArray(d.hiddenClueRecordingIds) ||
    !d.quest ||
    typeof d.quest.shedUnlocked !== 'boolean'
  ) {
    return null;
  }
  return d as SaveProgressData;
}

export function saveProgressToStorage(data: SaveProgressData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProgressFromStorage(): SaveProgressData | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return validateSaveData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearSavedProgress(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}
