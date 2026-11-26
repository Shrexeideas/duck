import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCarouselState,
  createSwingState,
  pushCarousel,
  pushSwing,
  resolveCircleCollisions,
  resolveWorldCollisions,
  stepCarousel,
  stepPendulum,
} from './physics';
import {
  TOTAL_INVESTIGATION_SECONDS,
  computeHorrorIntensity,
  createInitialDuckState,
  createInitialEvidence,
  createInitialQuestProgress,
  createInitialRecordings,
  detectLocation,
  evaluateQuestUnlocks,
  formatTimerMMSS,
  updateDuckBehavior,
  validateSaveData,
} from './horrorSystem';

test('pendulum swing accelerates on push and damps over time', () => {
  const swing = createSwingState('swing-left', 'LEFT SWING');
  assert.equal(swing.angle, 0);

  pushSwing(swing, 1, 2.8);
  assert.equal(swing.pushCount, 1);
  assert.ok(swing.angularVelocity > 2.0);

  for (let i = 0; i < 20; i++) {
    stepPendulum(swing, 0.02);
  }
  assert.ok(swing.angle > 0.25, `expected positive angle, got ${swing.angle}`);

  const peakVelocity = Math.abs(swing.angularVelocity);
  for (let i = 0; i < 1250; i++) {
    stepPendulum(swing, 0.02);
  }
  assert.ok(Math.abs(swing.angle) < 0.08);
  assert.ok(Math.abs(swing.angularVelocity) <= peakVelocity + 0.1);
});

test('carousel spins on push and damps naturally', () => {
  const carousel = createCarouselState();
  pushCarousel(carousel, 2.0);
  assert.ok(carousel.angularVelocity > 1.5);
  stepCarousel(carousel, 0.05);
  assert.ok(carousel.angle > 0.05);
  for (let i = 0; i < 300; i++) stepCarousel(carousel, 0.05);
  assert.equal(carousel.angularVelocity, 0);
});

test('circle and box world collisions block locked gates and allow unlocked gates', () => {
  const colliders = [{ id: 'pole', x: 0, z: 0, radius: 1.0 }];
  const pushed = resolveCircleCollisions({ x: 0.4, z: 0 }, 0.45, colliders, 20);
  assert.ok(Math.hypot(pushed.x, pushed.z) >= 1.44);

  const boxes = [
    { id: 'shed-gate', minX: 20.7, maxX: 21.3, minZ: -1.6, maxZ: 1.6, gateId: 'shed' },
  ];

  // Gate locked -> player pushed back behind minX - playerRadius
  const blocked = resolveWorldCollisions(
    { x: 20.9, z: 0 },
    0.45,
    [],
    boxes,
    new Set(),
  );
  assert.ok(blocked.x <= 20.26, `expected blocked <= 20.25, got ${blocked.x}`);

  // Gate unlocked -> player passes cleanly
  const passed = resolveWorldCollisions(
    { x: 20.9, z: 0 },
    0.45,
    [],
    boxes,
    new Set(['shed']),
  );
  assert.equal(passed.x, 20.9);
});

test('5-sector progression unlocks Shed, House, Tunnels, and Forest Gate strictly after clues and audio decoding', () => {
  const evidence = createInitialEvidence();
  const recordings = createInitialRecordings();
  let quest = createInitialQuestProgress();

  assert.equal(evidence.length, 8);
  assert.equal(recordings.length, 2);

  // Collect all 3 playground clues -> Shed unlocks
  evidence.filter((e) => e.location === 'playground').forEach((e) => {
    e.collected = true;
  });
  let res = evaluateQuestUnlocks(evidence, recordings, quest);
  quest = res.next;
  assert.equal(quest.shedUnlocked, true);
  assert.equal(quest.houseUnlocked, false);

  // Shed surveillance photo + Julian Tape 1 listened -> House unlocks
  evidence.find((e) => e.id === 'ev-surveillance-photo')!.collected = true;
  recordings[0].collected = true;
  recordings[0].listened = true;
  res = evaluateQuestUnlocks(evidence, recordings, quest);
  quest = res.next;
  assert.equal(quest.houseUnlocked, true);
  assert.equal(quest.tunnelsUnlocked, false);

  // House evidence -> Tunnels hatch unlocks
  evidence.filter((e) => e.location === 'house').forEach((e) => {
    e.collected = true;
  });
  res = evaluateQuestUnlocks(evidence, recordings, quest);
  quest = res.next;
  assert.equal(quest.tunnelsUnlocked, true);
  assert.equal(quest.forestUnlocked, false);

  // Tunnel tape collected WITHOUT hidden clue decoded -> Forest stays locked
  recordings[1].collected = true;
  recordings[1].listened = true;
  res = evaluateQuestUnlocks(evidence, recordings, quest);
  assert.equal(res.next.forestUnlocked, false);

  // Hidden audio clue decoded -> Forest gate unlocks
  recordings[1].hiddenClueFound = true;
  res = evaluateQuestUnlocks(evidence, recordings, quest);
  quest = res.next;
  assert.equal(quest.forestUnlocked, true);
  assert.equal(quest.forestCompleted, false);

  // Forest clues collected -> Forest investigation complete
  evidence.filter((e) => e.location === 'forest').forEach((e) => {
    e.collected = true;
  });
  res = evaluateQuestUnlocks(evidence, recordings, quest);
  assert.equal(res.next.forestCompleted, true);
});

test('detectLocation maps coordinates to all 5 sectors accurately', () => {
  assert.equal(detectLocation(0, 12), 'playground');
  assert.equal(detectLocation(34, 0), 'shed');
  assert.equal(detectLocation(54, 0), 'house');
  assert.equal(detectLocation(55, -20), 'tunnels');
  assert.equal(detectLocation(42, -65), 'forest');
});

test('horror intensity escalates as investigation timer decreases and evidence is collected', () => {
  const duck = createInitialDuckState();
  const early = computeHorrorIntensity(470, TOTAL_INVESTIGATION_SECONDS, 0, 8, duck);
  const mid = computeHorrorIntensity(220, TOTAL_INVESTIGATION_SECONDS, 4, 8, duck);
  const late = computeHorrorIntensity(25, TOTAL_INVESTIGATION_SECONDS, 8, 8, duck);

  assert.ok(early < mid);
  assert.ok(mid < late);
  assert.ok(late <= 1 && late > 0.7);
});

test('duck freezes and builds stare exposure when looked at, triggering jump scare at threshold', () => {
  const duck = createInitialDuckState();
  duck.mode = 'stalking';
  duck.x = 0;
  duck.z = -6;

  let scared = false;
  for (let i = 0; i < 80; i++) {
    const res = updateDuckBehavior(
      duck,
      { x: 0, z: 0 },
      { x: 0, z: -1 },
      0.7,
      true,
      0.04,
      () => 0.5,
      'playground',
    );
    assert.equal(duck.isSeenByPlayer, true);
    if (res.triggerJumpScare) {
      scared = true;
      break;
    }
  }

  assert.equal(scared, true);
  assert.equal(duck.mode, 'lunging');
});

test('duck in peeking mode vanishes when approached with flashlight on', () => {
  const duck = createInitialDuckState();
  duck.mode = 'peeking';
  duck.x = 0;
  duck.z = -3.2;

  const res = updateDuckBehavior(
    duck,
    { x: 0, z: 0 },
    { x: 0, z: -1 },
    0.4,
    true,
    0.04,
    () => 0.5,
    'playground',
  );
  assert.equal(res.triggerVanish, true);
  assert.equal(duck.mode, 'stalking');
});

test('save progress validation rejects malformed data and accepts valid save state', () => {
  assert.equal(validateSaveData(null), null);
  assert.equal(validateSaveData({ version: 2 }), null);
  const valid = validateSaveData({
    version: 1,
    playerPos: { x: 25, z: 0 },
    yaw: 1.2,
    timeRemaining: 310,
    flashlightBattery: 82,
    collectedEvidenceIds: ['ev-poster'],
    examinedEvidenceIds: ['ev-poster'],
    collectedRecordingIds: [],
    listenedRecordingIds: [],
    hiddenClueRecordingIds: [],
    quest: createInitialQuestProgress(),
    swingsPushed: 2,
  });
  assert.ok(valid !== null);
  assert.equal(formatTimerMMSS(125), '02:05');
});
