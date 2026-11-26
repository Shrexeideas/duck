import type {
  BoxCollider,
  CarouselState,
  CircleCollider,
  SeesawState,
  SwingState,
  Vec2,
} from './types';

const GRAVITY = 9.81;
const MAX_SWING_ANGLE = 1.18; // ~67 degrees max realistic swing arc

export function createSwingState(
  id: string,
  label: string,
  initialAngle = 0,
): SwingState {
  return {
    id,
    label,
    angle: initialAngle,
    angularVelocity: 0,
    chainLength: 2.35,
    damping: 0.22,
    creakCooldown: 0,
    pushCount: 0,
  };
}

export function pushSwing(
  swing: SwingState,
  directionSign: 1 | -1 = 1,
  impulse = 2.6,
): void {
  swing.angularVelocity += directionSign * impulse;
  swing.angularVelocity = Math.max(-4.5, Math.min(4.5, swing.angularVelocity));
  swing.pushCount += 1;
}

export interface SwingStepResult {
  shouldCreak: boolean;
  creakIntensity: number;
}

export function stepPendulum(
  swing: SwingState,
  dt: number,
): SwingStepResult {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  swing.creakCooldown = Math.max(0, swing.creakCooldown - safeDt);

  const angularAccel =
    -(GRAVITY / swing.chainLength) * Math.sin(swing.angle) -
    swing.damping * swing.angularVelocity;

  const prevVel = swing.angularVelocity;
  swing.angularVelocity += angularAccel * safeDt;
  swing.angle += swing.angularVelocity * safeDt;

  if (swing.angle > MAX_SWING_ANGLE) {
    swing.angle = MAX_SWING_ANGLE;
    if (swing.angularVelocity > 0) swing.angularVelocity *= -0.45;
  } else if (swing.angle < -MAX_SWING_ANGLE) {
    swing.angle = -MAX_SWING_ANGLE;
    if (swing.angularVelocity < 0) swing.angularVelocity *= -0.45;
  }

  if (Math.abs(swing.angle) < 0.002 && Math.abs(swing.angularVelocity) < 0.005) {
    swing.angle = 0;
    swing.angularVelocity = 0;
  }

  const speed = Math.abs(swing.angularVelocity);
  const crossedZero =
    (prevVel > 0 && swing.angularVelocity <= 0) ||
    (prevVel < 0 && swing.angularVelocity >= 0);

  let shouldCreak = false;
  let creakIntensity = 0;
  if (
    swing.creakCooldown <= 0 &&
    (speed > 0.75 || (crossedZero && Math.abs(swing.angle) > 0.14))
  ) {
    shouldCreak = true;
    creakIntensity = Math.min(
      1,
      Math.max(0.2, speed / 3.2 + Math.abs(swing.angle) * 0.5),
    );
    swing.creakCooldown = 0.65;
  }

  return { shouldCreak, creakIntensity };
}

export function createSeesawState(): SeesawState {
  return {
    angle: -0.22,
    angularVelocity: 0,
    targetBias: -0.22,
    pushCooldown: 0,
  };
}

export function pushSeesaw(seesaw: SeesawState, impulse = 1.9): void {
  const dir = seesaw.angle <= 0 ? 1 : -1;
  seesaw.angularVelocity += dir * impulse;
  seesaw.targetBias = dir * 0.22;
}

export function stepSeesaw(seesaw: SeesawState, dt: number): boolean {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  seesaw.pushCooldown = Math.max(0, seesaw.pushCooldown - safeDt);

  const stiffness = 11.5;
  const damping = 2.6;
  const accel =
    -stiffness * (seesaw.angle - seesaw.targetBias) -
    damping * seesaw.angularVelocity;

  seesaw.angularVelocity += accel * safeDt;
  seesaw.angle += seesaw.angularVelocity * safeDt;

  if (seesaw.angle > 0.26) {
    seesaw.angle = 0.26;
    seesaw.angularVelocity *= -0.3;
    seesaw.targetBias = 0.22;
    return true;
  }
  if (seesaw.angle < -0.26) {
    seesaw.angle = -0.26;
    seesaw.angularVelocity *= -0.3;
    seesaw.targetBias = -0.22;
    return true;
  }
  return false;
}

export function createCarouselState(): CarouselState {
  return {
    angle: 0,
    angularVelocity: 0,
    damping: 0.48,
    squeakCooldown: 0,
  };
}

export function pushCarousel(carousel: CarouselState, impulse = 1.75): void {
  carousel.angularVelocity = Math.min(4.2, carousel.angularVelocity + impulse);
}

export function stepCarousel(carousel: CarouselState, dt: number): boolean {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  carousel.squeakCooldown = Math.max(0, carousel.squeakCooldown - safeDt);
  if (Math.abs(carousel.angularVelocity) < 0.01) {
    carousel.angularVelocity = 0;
    return false;
  }
  carousel.angularVelocity *= Math.exp(-carousel.damping * safeDt);
  carousel.angle += carousel.angularVelocity * safeDt;
  if (carousel.squeakCooldown <= 0 && Math.abs(carousel.angularVelocity) > 0.45) {
    carousel.squeakCooldown = 0.72;
    return true;
  }
  return false;
}

export function resolveCircleCollisions(
  pos: Vec2,
  playerRadius: number,
  colliders: readonly CircleCollider[],
  worldRadius: number,
): Vec2 {
  let x = pos.x;
  let z = pos.z;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const dx = x - c.x;
      const dz = z - c.z;
      const minDist = playerRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = (minDist - dist) / dist;
          x += dx * push;
          z += dz * push;
        } else {
          x += minDist;
        }
      }
    }

    const rSq = x * x + z * z;
    const maxR = Math.max(1, worldRadius - playerRadius);
    if (rSq > maxR * maxR) {
      const r = Math.sqrt(rSq);
      x = (x / r) * maxR;
      z = (z / r) * maxR;
    }
  }

  return { x, z };
}

export function resolveWorldCollisions(
  pos: Vec2,
  playerRadius: number,
  circles: readonly CircleCollider[],
  boxes: readonly BoxCollider[],
  unlockedGates: ReadonlySet<string>,
): Vec2 {
  let x = pos.x;
  let z = pos.z;

  for (let pass = 0; pass < 3; pass++) {
    // 1. Circle prop colliders (trees, swings, carousel, furniture, poles)
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = x - c.x;
      const dz = z - c.z;
      const minDist = playerRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = (minDist - dist) / dist;
          x += dx * push;
          z += dz * push;
        } else {
          x += minDist;
        }
      }
    }

    // 2. Solid wall / fence / locked-gate AABBs
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.gateId && unlockedGates.has(b.gateId)) continue;

      const closestX = Math.max(b.minX, Math.min(x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < playerRadius * playerRadius) {
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const overlap = playerRadius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          // Center is inside box; push out along shortest axis
          const penLeft = Math.abs(x - b.minX);
          const penRight = Math.abs(b.maxX - x);
          const penTop = Math.abs(z - b.minZ);
          const penBottom = Math.abs(b.maxZ - z);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) x = b.minX - playerRadius;
          else if (minPen === penRight) x = b.maxX + playerRadius;
          else if (minPen === penTop) z = b.minZ - playerRadius;
          else z = b.maxZ + playerRadius;
        }
      }
    }
  }

  return { x, z };
}
