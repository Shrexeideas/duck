import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HorrorSoundEngine } from '../audio/soundEngine';
import {
  LOCATION_LABELS,
  TOTAL_INVESTIGATION_SECONDS,
  clearSavedProgress,
  computeHorrorIntensity,
  computeHorrorSnapshot,
  createInitialDuckState,
  createInitialEvidence,
  createInitialQuestProgress,
  createInitialRecordings,
  detectLocation,
  evaluateQuestUnlocks,
  getObjectiveSummary,
  loadProgressFromStorage,
  saveProgressToStorage,
  updateDuckBehavior,
} from '../game/horrorSystem';
import {
  createCarouselState,
  createSeesawState,
  createSwingState,
  pushCarousel,
  pushSeesaw,
  pushSwing,
  resolveWorldCollisions,
  stepCarousel,
  stepPendulum,
  stepSeesaw,
} from '../game/physics';
import type {
  CarouselState,
  CassetteRecording,
  DuckState,
  EvidenceItem,
  GameOutcome,
  GameState,
  HudSnapshot,
  InteractableHint,
  LocationId,
  QuestProgress,
  SeesawState,
  SwingState,
} from '../game/types';
import { buildPlaygroundWorld, type PlaygroundWorldHandles } from './playgroundProps';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _ndcCenter = new THREE.Vector2(0, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PlaygroundEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private sound: HorrorSoundEngine;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;
  private world: PlaygroundWorldHandles;
  private fog: THREE.FogExp2;

  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private hemiLight: THREE.HemisphereLight;
  private moonLight: THREE.DirectionalLight;

  private gameState: GameState = 'title';
  private outcome: GameOutcome = null;
  private timeRemaining = TOTAL_INVESTIGATION_SECONDS;
  private elapsedTime = 0;
  private clearTimeSeconds = 0;

  private playerPos = { x: 0, z: 12.5 };
  private yaw = 0;
  private pitch = 0;
  private headBobDist = 0;
  private lastFootstepStep = 0;
  private cameraTrauma = 0;

  private flashlightOn = true;
  private flashlightBattery = 100;

  private swings: SwingState[] = [];
  private seesaw: SeesawState = createSeesawState();
  private carousel: CarouselState = createCarouselState();
  private evidence: EvidenceItem[] = [];
  private recordings: CassetteRecording[] = [];
  private quest: QuestProgress = createInitialQuestProgress();
  private duck: DuckState = createInitialDuckState();

  private recentEvidence: EvidenceItem | null = null;
  private recentEvidenceTimer = 0;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;

  private notebookOpen = false;
  private comingSoonOpen = false;
  private activeRecordingId: string | null = null;
  private activeRecordingPlaying = false;
  private activeRecordingTime = 0;
  private hasSavedProgress = false;

  private tunnelDripTimer = 3.5;
  private forestVoiceTimer = 9.0;
  private autosaveTimer = 0;

  private jumpScareActive = false;
  private jumpScareTimer = 0;
  private jumpScareReason: 'caught' | 'timeout' = 'caught';

  private keysHeld = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private pointerLocked = false;
  private draggingLook = false;
  private lastPointerPos = { x: 0, y: 0 };

  private raycaster = new THREE.Raycaster();
  private activeHint: InteractableHint | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = performance.now();
  private hudSyncTimer = 0;
  private lastPushedStateKey = '';
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    sound: HorrorSoundEngine,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.sound = sound;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = 0x0b1018;
    this.scene.background = new THREE.Color(skyColor);
    this.fog = new THREE.FogExp2(skyColor, 0.036);
    this.scene.fog = this.fog;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 140);
    this.renderer.setSize(width, height);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x617fa3, 0x131712, 0.88);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0xb8d0ee, 1.85);
    this.moonLight.position.set(16, 28, -14);
    this.moonLight.castShadow = !this.isSoftwareGl;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.left = -24;
    this.moonLight.shadow.camera.right = 24;
    this.moonLight.shadow.camera.top = 24;
    this.moonLight.shadow.camera.bottom = -24;
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 70;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.02;
    this.scene.add(this.moonLight);

    this.flashlight = new THREE.SpotLight(
      0xfff1d6,
      15.5,
      36,
      Math.PI / 5.2,
      0.52,
      1.32,
    );
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.evidence = createInitialEvidence();
    this.recordings = createInitialRecordings();
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.world = buildPlaygroundWorld(
      this.scene,
      this.textures,
      this.evidence,
      this.recordings,
      !this.isSoftwareGl,
    );

    this.swings = [
      createSwingState('swing-left', 'LEFT SWING', 0.14),
      createSwingState('swing-right', 'RIGHT SWING', -0.06),
    ];
    this.hasSavedProgress = loadProgressFromStorage() !== null;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.syncHud(true);
    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.syncHud(true);
  };

  private handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.draggingLook = false;
    this.touchMove.x = 0;
    this.touchMove.y = 0;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.draggingLook = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (this.gameState === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (this.gameState === 'playing') {
      if (this.comingSoonOpen) {
        if (code === 'Escape' || code === 'Enter' || code === 'Space') {
          e.preventDefault();
          this.closeComingSoon();
        }
        return;
      }

      if ((code === 'Tab' || code === 'KeyN') && !e.repeat) {
        e.preventDefault();
        this.toggleNotebook();
        return;
      }

      if (this.notebookOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          this.toggleNotebook(false);
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.pauseGame();
        return;
      }
      if (code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        this.toggleFlashlight();
        return;
      }
      if (code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        this.interact();
        return;
      }
      if (code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        this.toggleMute();
        return;
      }
      this.keysHeld.add(code);
    } else if (this.gameState === 'paused') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.resumeGame();
      } else if (code === 'KeyM' && !e.repeat) {
        this.toggleMute();
      }
    } else if (this.gameState === 'gameover') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewRun();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (
      this.gameState !== 'playing' ||
      this.jumpScareActive ||
      this.notebookOpen ||
      this.comingSoonOpen
    ) {
      return;
    }
    this.sound.unlock();

    if (this.pointerLocked) {
      if (e.button === 0) {
        this.interact();
      }
      return;
    }

    this.draggingLook = true;
    this.lastPointerPos.x = e.clientX;
    this.lastPointerPos.y = e.clientY;
    try {
      const req = this.renderer.domElement.requestPointerLock?.() as
        | Promise<void>
        | undefined;
      if (req && typeof req.catch === 'function') {
        req.catch(() => {});
      }
    } catch {
      // Headless / sandbox fallback uses drag-look
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (
      this.gameState !== 'playing' ||
      this.jumpScareActive ||
      this.notebookOpen ||
      this.comingSoonOpen
    ) {
      return;
    }

    const sensitivity = 0.0024;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sensitivity;
      this.pitch -= e.movementY * sensitivity;
      this.pitch = Math.max(-1.28, Math.min(1.28, this.pitch));
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos.x = e.clientX;
      this.lastPointerPos.y = e.clientY;
      this.yaw -= dx * sensitivity * 1.3;
      this.pitch -= dy * sensitivity * 1.3;
      this.pitch = Math.max(-1.28, Math.min(1.28, this.pitch));
    }
  };

  private handleMouseUp = (): void => {
    this.draggingLook = false;
  };

  private getUnlockedGateSet(): Set<string> {
    const s = new Set<string>();
    if (this.quest.shedUnlocked) s.add('shed');
    if (this.quest.houseUnlocked) s.add('house');
    if (this.quest.tunnelsUnlocked) s.add('tunnels');
    if (this.quest.forestUnlocked) s.add('forest');
    return s;
  }

  private syncGateVisuals(): void {
    const unlocked = this.getUnlockedGateSet();
    this.world.gateMeshes.forEach(({ group, beaconMat }, gateId) => {
      if (gateId === 'beyond') {
        beaconMat.color.setHex(this.quest.forestCompleted ? 0xf59e0b : 0xba181b);
        beaconMat.emissive.setHex(this.quest.forestCompleted ? 0xd97706 : 0xba181b);
        return;
      }
      const isOpen = unlocked.has(gateId);
      group.rotation.y = isOpen ? Math.PI * 0.48 : 0;
      group.position.x = isOpen ? -1.45 : 0;
      group.position.z = isOpen ? 1.45 : 0;
      beaconMat.color.setHex(isOpen ? 0x4ade80 : 0xba181b);
      beaconMat.emissive.setHex(isOpen ? 0x22c55e : 0xba181b);
    });
  }

  private persistSave(): void {
    if (this.gameState !== 'playing') return;
    saveProgressToStorage({
      version: 1,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z },
      yaw: this.yaw,
      timeRemaining: this.timeRemaining,
      flashlightBattery: this.flashlightBattery,
      collectedEvidenceIds: this.evidence.filter((e) => e.collected).map((e) => e.id),
      examinedEvidenceIds: this.evidence.filter((e) => e.examined).map((e) => e.id),
      collectedRecordingIds: this.recordings.filter((r) => r.collected).map((r) => r.id),
      listenedRecordingIds: this.recordings.filter((r) => r.listened).map((r) => r.id),
      hiddenClueRecordingIds: this.recordings
        .filter((r) => r.hiddenClueFound)
        .map((r) => r.id),
      quest: { ...this.quest },
      swingsPushed: this.swings.reduce((a, s) => a + s.pushCount, 0),
    });
    this.hasSavedProgress = true;
  }

  public startNewRun(): void {
    clearSavedProgress();
    this.hasSavedProgress = false;
    this.initRunState();
  }

  public continueSavedRun(): void {
    const saved = loadProgressFromStorage();
    if (!saved) {
      this.startNewRun();
      return;
    }
    this.initRunState();
    this.playerPos = { x: saved.playerPos.x, z: saved.playerPos.z };
    this.yaw = saved.yaw;
    this.timeRemaining = saved.timeRemaining;
    this.flashlightBattery = saved.flashlightBattery;
    this.quest = { ...saved.quest };

    this.evidence.forEach((ev) => {
      ev.collected = saved.collectedEvidenceIds.includes(ev.id);
      ev.examined = saved.examinedEvidenceIds.includes(ev.id);
      const mesh = this.world.evidenceMeshes.get(ev.id);
      if (mesh) mesh.visible = !ev.collected;
    });
    this.recordings.forEach((rec) => {
      rec.collected = saved.collectedRecordingIds.includes(rec.id);
      rec.listened = saved.listenedRecordingIds.includes(rec.id);
      rec.hiddenClueFound = saved.hiddenClueRecordingIds.includes(rec.id);
      const mesh = this.world.recordingMeshes.get(rec.id);
      if (mesh) mesh.visible = !rec.collected;
    });

    const evalRes = evaluateQuestUnlocks(this.evidence, this.recordings, this.quest);
    this.quest = evalRes.next;
    this.syncGateVisuals();
    this.showBanner('SAVED INVESTIGATION RESTORED');
    this.syncHud(true);
  }

  private initRunState(): void {
    this.sound.unlock();
    this.sound.resetCassettePlayback();
    this.keysHeld.clear();
    this.draggingLook = false;
    this.touchMove.x = 0;
    this.touchMove.y = 0;

    this.gameState = 'playing';
    this.outcome = null;
    this.timeRemaining = TOTAL_INVESTIGATION_SECONDS;
    this.clearTimeSeconds = 0;

    this.playerPos = { x: 0, z: 12.5 };
    this.yaw = 0;
    this.pitch = -0.02;
    this.headBobDist = 0;
    this.lastFootstepStep = 0;
    this.cameraTrauma = 0;

    this.flashlightOn = true;
    this.flashlightBattery = 100;

    this.swings = [
      createSwingState('swing-left', 'LEFT SWING', 0.12),
      createSwingState('swing-right', 'RIGHT SWING', -0.04),
    ];
    this.seesaw = createSeesawState();
    this.carousel = createCarouselState();

    this.evidence = createInitialEvidence();
    this.evidence.forEach((ev) => {
      const mesh = this.world.evidenceMeshes.get(ev.id);
      if (mesh) mesh.visible = true;
    });
    this.recordings = createInitialRecordings();
    this.recordings.forEach((rec) => {
      const mesh = this.world.recordingMeshes.get(rec.id);
      if (mesh) mesh.visible = true;
    });
    this.quest = createInitialQuestProgress();
    this.syncGateVisuals();

    this.recentEvidence = null;
    this.recentEvidenceTimer = 0;
    this.statusBanner = null;
    this.statusBannerTimer = 0;
    this.notebookOpen = false;
    this.comingSoonOpen = false;
    this.activeRecordingId = null;
    this.activeRecordingPlaying = false;
    this.activeRecordingTime = 0;

    this.duck = createInitialDuckState();
    this.world.duckGroup.position.set(this.duck.x, 0, this.duck.z);
    this.world.duckGroup.rotation.y = this.duck.yaw;

    this.jumpScareActive = false;
    this.jumpScareTimer = 0;

    document.body.dataset.state = 'playing';
    this.syncHud(true);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  private showBanner(msg: string, seconds = 4.2): void {
    this.statusBanner = msg;
    this.statusBannerTimer = seconds;
  }

  public toggleNotebook(forceState?: boolean): void {
    if (this.gameState !== 'playing' || this.jumpScareActive) return;
    this.notebookOpen =
      typeof forceState === 'boolean' ? forceState : !this.notebookOpen;
    this.keysHeld.clear();
    this.draggingLook = false;
    if (this.notebookOpen) {
      try {
        if (document.pointerLockElement) document.exitPointerLock();
      } catch {
        // Ignore
      }
      if (!this.activeRecordingId) {
        const firstCollected = this.recordings.find((r) => r.collected);
        if (firstCollected) this.activeRecordingId = firstCollected.id;
      }
    }
    this.syncHud(true);
  }

  public examineEvidenceItem(evidenceId: string): void {
    const ev = this.evidence.find((e) => e.id === evidenceId && e.collected);
    if (!ev) return;
    ev.examined = true;
    this.persistSave();
    this.syncHud(true);
  }

  public selectRecording(recordingId: string, autoplay = true): void {
    const rec = this.recordings.find((r) => r.id === recordingId && r.collected);
    if (!rec) return;
    this.sound.unlock();
    this.sound.resetCassettePlayback();
    this.activeRecordingId = rec.id;
    this.activeRecordingTime = 0;
    this.activeRecordingPlaying = autoplay;
    this.syncHud(true);
  }

  public toggleRecordingPlayback(): void {
    if (!this.activeRecordingId) return;
    const rec = this.recordings.find((r) => r.id === this.activeRecordingId && r.collected);
    if (!rec) return;
    this.sound.unlock();
    if (this.activeRecordingTime >= rec.durationSeconds) {
      this.activeRecordingTime = 0;
      this.sound.resetCassettePlayback();
    }
    this.activeRecordingPlaying = !this.activeRecordingPlaying;
    this.syncHud(true);
  }

  public seekRecording(seconds: number): void {
    const rec = this.recordings.find((r) => r.id === this.activeRecordingId && r.collected);
    if (!rec) return;
    this.activeRecordingTime = Math.max(0, Math.min(rec.durationSeconds, seconds));
    this.checkRecordingClueProgress(rec);
    this.syncHud(true);
  }

  private checkRecordingClueProgress(rec: CassetteRecording): void {
    let updated = false;
    if (this.activeRecordingTime >= rec.hiddenClueTime && !rec.hiddenClueFound) {
      rec.hiddenClueFound = true;
      updated = true;
      this.showBanner(`DECODED: ${rec.hiddenClueText}`);
    }
    if (this.activeRecordingTime >= Math.min(rec.durationSeconds - 0.5, rec.hiddenClueTime + 2) && !rec.listened) {
      rec.listened = true;
      updated = true;
    }
    if (updated) {
      const { next, newlyUnlocked } = evaluateQuestUnlocks(
        this.evidence,
        this.recordings,
        this.quest,
      );
      this.quest = next;
      if (newlyUnlocked) {
        this.sound.playGateUnlock();
        this.syncGateVisuals();
        this.showBanner(newlyUnlocked, 5.2);
      }
      this.persistSave();
    }
  }

  public closeComingSoon(): void {
    this.comingSoonOpen = false;
    this.syncHud(true);
  }

  public completeMissionFromForest(): void {
    this.comingSoonOpen = false;
    this.triggerVictory();
  }

  public pauseGame(): void {
    if (this.gameState !== 'playing' || this.jumpScareActive) return;
    this.gameState = 'paused';
    this.notebookOpen = false;
    this.comingSoonOpen = false;
    this.keysHeld.clear();
    this.draggingLook = false;
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    document.body.dataset.state = 'paused';
    this.syncHud(true);
  }

  public resumeGame(): void {
    if (this.gameState !== 'paused') return;
    this.sound.unlock();
    this.keysHeld.clear();
    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    this.syncHud(true);
  }

  public returnToTitle(): void {
    this.keysHeld.clear();
    this.draggingLook = false;
    this.jumpScareActive = false;
    this.notebookOpen = false;
    this.comingSoonOpen = false;
    this.activeRecordingPlaying = false;
    this.gameState = 'title';
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    document.body.dataset.state = 'title';
    this.syncHud(true);
  }

  public toggleFlashlight(): void {
    if (this.gameState !== 'playing' || this.jumpScareActive) return;
    this.sound.unlock();
    if (this.flashlightBattery <= 0) {
      this.flashlightOn = false;
      this.sound.playFlashlightClick(false);
    } else {
      this.flashlightOn = !this.flashlightOn;
      this.sound.playFlashlightClick(this.flashlightOn);
    }
    this.syncHud(true);
  }

  public toggleMute(): void {
    this.sound.unlock();
    this.sound.setMuted(!this.sound.isMuted());
    this.syncHud(true);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x));
    this.touchMove.y = Math.max(-1, Math.min(1, y));
  }

  public addTouchLook(dx: number, dy: number): void {
    if (
      this.gameState !== 'playing' ||
      this.jumpScareActive ||
      this.notebookOpen ||
      this.comingSoonOpen
    ) {
      return;
    }
    this.yaw -= dx * 0.0045;
    this.pitch -= dy * 0.0045;
    this.pitch = Math.max(-1.28, Math.min(1.28, this.pitch));
  }

  public interact(): void {
    if (
      this.gameState !== 'playing' ||
      this.jumpScareActive ||
      this.notebookOpen ||
      this.comingSoonOpen
    ) {
      return;
    }
    this.sound.unlock();
    const hint = this.activeHint;
    if (!hint) return;

    if (hint.kind === 'swing') {
      const sw = this.swings.find((s) => s.id === hint.id);
      if (sw) {
        const pushDir: 1 | -1 = Math.cos(this.yaw) >= 0 ? -1 : 1;
        pushSwing(sw, pushDir, 2.95);
        this.sound.playSwingCreak(0.75);
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.14);
        this.syncHud(true);
      }
      return;
    }

    if (hint.kind === 'seesaw') {
      pushSeesaw(this.seesaw, 2.2);
      this.sound.playSwingCreak(0.45);
      return;
    }

    if (hint.kind === 'carousel') {
      pushCarousel(this.carousel, 1.85);
      this.sound.playCarouselSqueak(0.7);
      return;
    }

    if (hint.kind === 'evidence') {
      const ev = this.evidence.find((e) => e.id === hint.id && !e.collected);
      if (ev) {
        ev.collected = true;
        ev.examined = true;
        const mesh = this.world.evidenceMeshes.get(ev.id);
        if (mesh) mesh.visible = false;
        this.recentEvidence = ev;
        this.recentEvidenceTimer = 4.6;
        this.sound.playEvidencePickup();

        const evalRes = evaluateQuestUnlocks(this.evidence, this.recordings, this.quest);
        this.quest = evalRes.next;
        if (evalRes.newlyUnlocked) {
          this.sound.playGateUnlock();
          this.syncGateVisuals();
          this.showBanner(evalRes.newlyUnlocked, 5.0);
        }

        const collectedCount = this.evidence.filter((e) => e.collected).length;
        if (collectedCount === 2 && this.duck.scriptedEventTriggered < 1) {
          this.duck.scriptedEventTriggered = 1;
          const fx = -Math.sin(this.yaw);
          const fz = -Math.cos(this.yaw);
          this.duck.x = this.playerPos.x - fx * 6.8;
          this.duck.z = this.playerPos.z - fz * 6.8;
          this.duck.mode = 'stalking';
          this.duck.relocateTimer = 7.5;
          pushSwing(this.swings[0], 1, 3.2);
          this.sound.playDuckRelocateCue();
          this.sound.playSwingCreak(0.95);
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
        }

        if (this.quest.forestCompleted && ev.id === 'ev-julian-notes') {
          this.showBanner(
            'FOREST EVIDENCE COMPLETE — PROCEED NORTH TO SECTOR 06 GATE',
            5.5,
          );
        }

        this.persistSave();
        this.syncHud(true);
      }
      return;
    }

    if (hint.kind === 'recording') {
      const rec = this.recordings.find((r) => r.id === hint.id && !r.collected);
      if (rec) {
        rec.collected = true;
        const mesh = this.world.recordingMeshes.get(rec.id);
        if (mesh) mesh.visible = false;
        this.sound.playEvidencePickup();
        this.activeRecordingId = rec.id;
        this.activeRecordingTime = 0;
        this.activeRecordingPlaying = true;
        this.sound.resetCassettePlayback();
        this.notebookOpen = true;
        try {
          if (document.pointerLockElement) document.exitPointerLock();
        } catch {
          // Ignore
        }
        this.persistSave();
        this.syncHud(true);
      }
      return;
    }

    if (hint.kind === 'duck') {
      // Interacting/approaching close forces Duck to vanish into the fog
      this.duck.mode = 'stalking';
      this.duck.stareExposure = 0;
      this.duck.x = this.playerPos.x - 10;
      this.duck.z = this.playerPos.z - 10;
      this.sound.playDuckVanish();
      this.showBanner('THE FIGURE VANISHED INTO THE FOG');
      this.syncHud(true);
      return;
    }

    if (hint.kind === 'coming_soon') {
      this.comingSoonOpen = true;
      try {
        if (document.pointerLockElement) document.exitPointerLock();
      } catch {
        // Ignore
      }
      this.syncHud(true);
      return;
    }

    if (hint.kind === 'gate' || hint.kind === 'door') {
      const unlocked = this.getUnlockedGateSet();
      if (!unlocked.has(hint.id)) {
        this.showBanner('LOCKED — CHECK NOTEBOOK [TAB] FOR REQUIRED CLUES', 3.4);
        this.syncHud(true);
      }
    }
  }

  private triggerJumpScare(reason: 'caught' | 'timeout'): void {
    if (this.jumpScareActive || this.gameState !== 'playing') return;
    this.notebookOpen = false;
    this.comingSoonOpen = false;
    this.activeRecordingPlaying = false;
    this.jumpScareActive = true;
    this.jumpScareTimer = 0;
    this.jumpScareReason = reason;
    this.duck.mode = 'lunging';
    this.cameraTrauma = 1.0;

    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    this.world.duckGroup.position.set(
      this.playerPos.x + fx * 1.15,
      0.42,
      this.playerPos.z + fz * 1.15,
    );
    this.world.duckGroup.lookAt(this.playerPos.x, 1.66, this.playerPos.z);
    this.sound.playJumpScare();
    this.syncHud(true);
  }

  private triggerVictory(): void {
    clearSavedProgress();
    this.hasSavedProgress = false;
    this.activeRecordingPlaying = false;
    this.gameState = 'gameover';
    this.outcome = 'victory';
    this.clearTimeSeconds = TOTAL_INVESTIGATION_SECONDS - this.timeRemaining;
    this.keysHeld.clear();
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    document.body.dataset.state = 'gameover';
    this.syncHud(true);
  }

  private finishGameOver(reason: 'caught' | 'timeout'): void {
    this.jumpScareActive = false;
    this.activeRecordingPlaying = false;
    this.gameState = 'gameover';
    this.outcome = reason;
    this.clearTimeSeconds = TOTAL_INVESTIGATION_SECONDS - this.timeRemaining;
    this.keysHeld.clear();
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    document.body.dataset.state = 'gameover';
    this.syncHud(true);
  }

  private updateInteractionProbe(): void {
    let best: InteractableHint | null = null;
    const unlocked = this.getUnlockedGateSet();

    this.raycaster.setFromCamera(_ndcCenter, this.camera);
    this.raycaster.far = 3.8;
    const hits = this.raycaster.intersectObjects(this.world.interactableMeshes, false);

    if (hits.length > 0) {
      const obj = hits[0].object;
      const id = obj.userData.interactId as string | undefined;
      const kind = obj.userData.interactKind as InteractableHint['kind'] | undefined;
      if (id && kind) {
        if (kind === 'swing') {
          best = { id, kind, prompt: '[E] PUSH SWING', distance: hits[0].distance };
        } else if (kind === 'seesaw') {
          best = { id, kind, prompt: '[E] TIP SEESAW', distance: hits[0].distance };
        } else if (kind === 'carousel') {
          best = { id, kind, prompt: '[E] SPIN CAROUSEL', distance: hits[0].distance };
        } else if (kind === 'evidence') {
          const ev = this.evidence.find((e) => e.id === id && !e.collected);
          if (ev) {
            best = {
              id,
              kind,
              prompt: `[E] INSPECT ${ev.title}`,
              distance: hits[0].distance,
            };
          }
        } else if (kind === 'recording') {
          const rec = this.recordings.find((r) => r.id === id && !r.collected);
          if (rec) {
            best = {
              id,
              kind,
              prompt: `[E] COLLECT ${rec.title}`,
              distance: hits[0].distance,
            };
          }
        } else if (kind === 'coming_soon') {
          best = {
            id,
            kind,
            prompt: '[E] INSPECT SECTOR 06 GATE (COMING SOON)',
            distance: hits[0].distance,
          };
        } else if (kind === 'gate' || kind === 'door') {
          const isOpen = unlocked.has(id);
          best = {
            id,
            kind,
            prompt: isOpen
              ? `OPEN — PROCEED THROUGH`
              : `LOCKED — SOLVE CURRENT SECTOR CLUES`,
            distance: hits[0].distance,
          };
        }
      }
    }

    // Fallback proximity check for uncollected evidence, recordings, or swings
    if (!best) {
      for (const ev of this.evidence) {
        if (ev.collected) continue;
        const d = Math.hypot(
          ev.position.x - this.playerPos.x,
          ev.position.z - this.playerPos.z,
        );
        if (d < 2.35) {
          best = {
            id: ev.id,
            kind: 'evidence',
            prompt: `[E] INSPECT ${ev.title}`,
            distance: d,
          };
          break;
        }
      }
    }

    if (!best) {
      for (const rec of this.recordings) {
        if (rec.collected) continue;
        const d = Math.hypot(
          rec.position.x - this.playerPos.x,
          rec.position.z - this.playerPos.z,
        );
        if (d < 2.35) {
          best = {
            id: rec.id,
            kind: 'recording',
            prompt: `[E] COLLECT ${rec.title}`,
            distance: d,
          };
          break;
        }
      }
    }

    if (!best) {
      for (const sw of this.world.swingPivots) {
        const d = Math.hypot(
          sw.seatWorldAnchor.x - this.playerPos.x,
          sw.seatWorldAnchor.z - this.playerPos.z,
        );
        if (d < 2.15) {
          best = {
            id: sw.id,
            kind: 'swing',
            prompt: '[E] PUSH SWING',
            distance: d,
          };
          break;
        }
      }
    }

    if (!best) {
      const cDist = Math.hypot(
        this.world.carouselAnchor.x - this.playerPos.x,
        this.world.carouselAnchor.z - this.playerPos.z,
      );
      if (cDist < 2.45) {
        best = {
          id: 'carousel',
          kind: 'carousel',
          prompt: '[E] SPIN CAROUSEL',
          distance: cDist,
        };
      }
    }

    this.activeHint = best;
  }

  private stepSimulation(dt: number): void {
    this.elapsedTime += dt;

    // Swings, Seesaw, Carousel always animate smoothly
    for (let i = 0; i < this.swings.length; i++) {
      const sw = this.swings[i];
      const res = stepPendulum(sw, dt);
      const swWorld = this.world.swingPivots[i];
      if (swWorld) {
        swWorld.pivot.rotation.x = sw.angle;
        swWorld.seatWorldAnchor.set(
          swWorld.baseX,
          2.75 - Math.cos(sw.angle) * swWorld.chainLength,
          swWorld.baseZ + Math.sin(sw.angle) * swWorld.chainLength,
        );
      }
      if (res.shouldCreak && this.gameState === 'playing') {
        this.sound.playSwingCreak(res.creakIntensity);
      }
    }

    stepSeesaw(this.seesaw, dt);
    this.world.seesawPivot.rotation.z = this.seesaw.angle;

    const carouselSqueak = stepCarousel(this.carousel, dt);
    this.world.carouselPivot.rotation.y = this.carousel.angle;
    if (carouselSqueak && this.gameState === 'playing') {
      this.sound.playCarouselSqueak(0.5);
    }

    if (this.gameState === 'title') {
      const t = this.elapsedTime * 0.14;
      const camX = Math.sin(t) * 11.5;
      const camZ = Math.cos(t) * 12.5 + 2.0;
      this.camera.position.set(camX, 3.6 + Math.sin(t * 1.7) * 0.35, camZ);
      this.camera.lookAt(0, 1.35, -2.5);

      if (
        Math.abs(this.swings[0].angle) < 0.03 &&
        Math.abs(this.swings[0].angularVelocity) < 0.05
      ) {
        pushSwing(this.swings[0], 1, 0.55);
      }
      this.flashlight.intensity = 0;
      this.world.lampLight.intensity = 10 + Math.sin(this.elapsedTime * 11) * 1.2;
      return;
    }

    if (this.gameState === 'paused' || this.gameState === 'gameover') {
      return;
    }

    // Cassette Tape Playback ticks even while Notebook is open
    if (this.activeRecordingPlaying && this.activeRecordingId) {
      const rec = this.recordings.find((r) => r.id === this.activeRecordingId);
      if (rec) {
        this.activeRecordingTime = Math.min(
          rec.durationSeconds,
          this.activeRecordingTime + dt,
        );
        this.sound.stepCassetteAudio(
          dt,
          true,
          rec.id,
          this.activeRecordingTime,
          rec.hiddenClueTime,
        );
        this.checkRecordingClueProgress(rec);
        if (this.activeRecordingTime >= rec.durationSeconds) {
          this.activeRecordingPlaying = false;
        }
      }
    }

    if (this.recentEvidenceTimer > 0) {
      this.recentEvidenceTimer -= dt;
      if (this.recentEvidenceTimer <= 0) this.recentEvidence = null;
    }

    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }

    if (this.jumpScareActive) {
      this.jumpScareTimer += dt;
      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      this.world.duckGroup.position.set(
        this.playerPos.x + fx * (1.15 - Math.min(0.45, this.jumpScareTimer * 0.6)),
        0.55 + Math.sin(this.jumpScareTimer * 48) * 0.08,
        this.playerPos.z + fz * (1.15 - Math.min(0.45, this.jumpScareTimer * 0.6)),
      );
      this.world.duckGroup.lookAt(this.playerPos.x, 1.66, this.playerPos.z);

      this.camera.position.set(
        this.playerPos.x + (Math.random() - 0.5) * 0.14,
        1.62 + (Math.random() - 0.5) * 0.14,
        this.playerPos.z + (Math.random() - 0.5) * 0.14,
      );
      this.camera.lookAt(
        this.world.duckGroup.position.x,
        1.48,
        this.world.duckGroup.position.z,
      );
      this.flashlight.position.copy(this.camera.position);
      this.flashlightTarget.position.copy(this.world.duckGroup.position);
      this.flashlight.intensity = this.jumpScareTimer % 0.1 < 0.05 ? 28 : 4;
      this.flashlight.color.setHex(0xff3b3b);

      if (this.jumpScareTimer >= 0.9) {
        this.finishGameOver(this.jumpScareReason);
      }
      return;
    }

    // Freeze timer & movement while player examines dossier/cassette in Notebook or Coming Soon overlay
    if (this.notebookOpen || this.comingSoonOpen) {
      return;
    }

    const evidenceFound = this.evidence.filter((e) => e.collected).length;
    const currentLocation: LocationId = detectLocation(
      this.playerPos.x,
      this.playerPos.z,
    );

    // 1. Timer & Horror Intensity
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.triggerJumpScare('timeout');
      return;
    }

    const horrorIntensity = computeHorrorIntensity(
      this.timeRemaining,
      TOTAL_INVESTIGATION_SECONDS,
      evidenceFound,
      this.evidence.length,
      this.duck,
    );

    // 2. Player Movement + Multi-Zone Wall / Locked-Gate Collisions
    let moveForward = 0;
    let moveRight = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveForward -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveRight += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveRight -= 1;

    moveForward += this.touchMove.y;
    moveRight += this.touchMove.x;

    const moveMag = Math.hypot(moveForward, moveRight);
    if (moveMag > 0.05) {
      const normF = moveForward / Math.max(1, moveMag);
      const normR = moveRight / Math.max(1, moveMag);
      const sprinting = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
      const speed = sprinting ? 5.3 : 3.85;

      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw);
      const rz = -Math.sin(this.yaw);

      const nextPos = {
        x: this.playerPos.x + (fx * normF + rx * normR) * speed * dt,
        z: this.playerPos.z + (fz * normF + rz * normR) * speed * dt,
      };
      const resolved = resolveWorldCollisions(
        nextPos,
        0.46,
        this.world.colliders,
        this.world.boxColliders,
        this.getUnlockedGateSet(),
      );

      const stepDist = Math.hypot(
        resolved.x - this.playerPos.x,
        resolved.z - this.playerPos.z,
      );
      this.playerPos.x = resolved.x;
      this.playerPos.z = resolved.z;

      this.headBobDist += stepDist;
      const strideIndex = Math.floor(this.headBobDist / 1.45);
      if (strideIndex > this.lastFootstepStep) {
        this.lastFootstepStep = strideIndex;
        this.sound.playFootstep();
      }
    }

    // Touching a swing seat automatically nudges it realistically
    for (let i = 0; i < this.world.swingPivots.length; i++) {
      const anchor = this.world.swingPivots[i].seatWorldAnchor;
      const distToSwing = Math.hypot(
        this.playerPos.x - anchor.x,
        this.playerPos.z - anchor.z,
      );
      if (distToSwing < 0.85 && Math.abs(this.swings[i].angularVelocity) < 0.4) {
        pushSwing(this.swings[i], Math.cos(this.yaw) >= 0 ? -1 : 1, 1.35);
        this.sound.playSwingCreak(0.45);
      }
    }

    // Periodic autosave every 6 seconds
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 6.0) {
      this.autosaveTimer = 0;
      this.persistSave();
    }

    // Location-specific atmospheric audio & lighting
    if (currentLocation === 'tunnels') {
      this.moonLight.intensity = 0.18;
      this.hemiLight.intensity = 0.22;
      this.tunnelDripTimer -= dt;
      if (this.tunnelDripTimer <= 0) {
        this.tunnelDripTimer = 2.6 + Math.random() * 2.5;
        this.sound.playWaterDrip();
      }
    } else {
      this.moonLight.intensity = 1.85;
      this.hemiLight.intensity = 0.88;
    }

    if (currentLocation === 'forest') {
      this.forestVoiceTimer -= dt;
      if (this.forestVoiceTimer <= 0) {
        this.forestVoiceTimer = 7.5 + Math.random() * 5.0;
        this.sound.playForestVoiceCue();
      }
    }

    // Check reaching North Forest Sector 06 Boundary after finishing Forest clues
    if (
      this.quest.forestCompleted &&
      currentLocation === 'forest' &&
      this.playerPos.z <= -85.8 &&
      !this.comingSoonOpen
    ) {
      this.comingSoonOpen = true;
      try {
        if (document.pointerLockElement) document.exitPointerLock();
      } catch {
        // Ignore
      }
      this.syncHud(true);
      return;
    }

    // 3. Duck Unpredictable AI & Gaze Detection
    const fwdXZ = { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
    const duckRes = updateDuckBehavior(
      this.duck,
      this.playerPos,
      fwdXZ,
      horrorIntensity,
      this.flashlightOn,
      dt,
      Math.random,
      currentLocation,
    );

    if (duckRes.triggerVanish) {
      this.sound.playDuckVanish();
      this.showBanner('IT VANISHED AS THE BEAM HIT IT');
    } else if (duckRes.triggerCreepAudio) {
      this.sound.playDuckRelocateCue();
    }
    if (duckRes.triggerSwingHaunt) {
      const targetIdx = Math.random() > 0.5 ? 0 : 1;
      pushSwing(this.swings[targetIdx], Math.random() > 0.5 ? 1 : -1, 1.85);
    }
    if (duckRes.triggerJumpScare) {
      this.triggerJumpScare('caught');
      return;
    }

    this.world.duckGroup.position.set(this.duck.x, 0, this.duck.z);
    this.world.duckGroup.rotation.y = this.duck.yaw;
    this.world.duckHead.rotation.z = this.duck.isSeenByPlayer
      ? Math.sin(this.elapsedTime * 11) * 0.06 + 0.14
      : 0;

    // 4. Camera Position, Bob & Trauma Shake
    const horrorSnap = computeHorrorSnapshot(
      horrorIntensity,
      this.duck,
      this.elapsedTime,
    );
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.9);
    const shakeMag =
      this.cameraTrauma * this.cameraTrauma * 0.045 +
      (this.duck.isSeenByPlayer ? this.duck.stareExposure * 0.018 : 0);

    const bobY = Math.sin(this.headBobDist * 4.3) * 0.042;
    this.camera.position.set(
      this.playerPos.x,
      1.66 + bobY,
      this.playerPos.z,
    );

    _euler.set(
      this.pitch + (Math.random() - 0.5) * shakeMag,
      this.yaw + (Math.random() - 0.5) * shakeMag,
      0,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(_euler);

    // 5. Flashlight & Atmospheric Escalation
    if (this.flashlightOn) {
      this.flashlightBattery = Math.max(0, this.flashlightBattery - dt * 0.34);
      if (this.flashlightBattery <= 0) {
        this.flashlightOn = false;
        this.sound.playFlashlightClick(false);
      }
    } else {
      this.flashlightBattery = Math.min(100, this.flashlightBattery + dt * 2.8);
    }

    this.flashlight.color.setHex(0xfff1d6);
    if (this.flashlightOn) {
      const flickerScale = horrorSnap.flickerActive ? 0.15 : 1.0;
      this.flashlight.intensity = 15.5 * flickerScale;
    } else {
      this.flashlight.intensity = 0;
    }

    this.flashlight.position.set(
      this.playerPos.x,
      1.54 + bobY * 0.6,
      this.playerPos.z,
    );
    _vec3A.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _vec3B.copy(this.flashlight.position).addScaledVector(_vec3A, 8);
    this.flashlightTarget.position.copy(_vec3B);

    const lampNoise =
      Math.sin(this.elapsedTime * 17) * Math.cos(this.elapsedTime * 9.3);
    const lampFlicker =
      horrorIntensity > 0.3 && lampNoise > 0.72 - horrorIntensity * 0.35
        ? 0.25
        : 1.0;
    this.world.lampLight.intensity = 16.5 * lampFlicker;
    this.world.lampBulbMat.emissiveIntensity = 2.4 * lampFlicker;
    this.world.shedLampLight.intensity = 7.5 * lampFlicker;
    this.world.houseLampLight.intensity = 6.2 * lampFlicker;

    this.fog.density =
      (currentLocation === 'forest' ? 0.044 : currentLocation === 'tunnels' ? 0.05 : 0.036) +
      horrorIntensity * 0.024;

    // 6. Audio ambience & Raycast interaction check
    this.sound.updateAmbience(
      dt,
      horrorIntensity,
      horrorSnap.paranoia,
      horrorSnap.heartbeatRateBpm,
      true,
    );
    this.updateInteractionProbe();
  }

  private syncHud(force = false): void {
    const evidenceFound = this.evidence.filter((e) => e.collected).length;
    const evidenceTotal = this.evidence.length;
    const recordingsFound = this.recordings.filter((r) => r.collected).length;
    const recordingsTotal = this.recordings.length;
    const currentLocation = detectLocation(this.playerPos.x, this.playerPos.z);

    const horrorIntensity = computeHorrorIntensity(
      this.timeRemaining,
      TOTAL_INVESTIGATION_SECONDS,
      evidenceFound,
      evidenceTotal,
      this.duck,
    );
    const horrorSnap = computeHorrorSnapshot(
      horrorIntensity,
      this.duck,
      this.elapsedTime,
    );

    const objectiveText = getObjectiveSummary(
      this.evidence,
      this.recordings,
      this.quest,
    );

    const stateKey = `${this.gameState}|${this.outcome}|${currentLocation}|${evidenceFound}|${recordingsFound}|${Math.ceil(this.timeRemaining)}|${this.flashlightOn}|${Math.round(this.flashlightBattery)}|${Math.round(horrorSnap.paranoia * 20)}|${this.activeHint?.prompt ?? ''}|${this.pointerLocked}|${this.sound.isMuted()}|${this.recentEvidence?.id ?? ''}|${this.statusBanner ?? ''}|${this.jumpScareActive}|${this.notebookOpen}|${this.comingSoonOpen}|${this.activeRecordingId ?? ''}|${this.activeRecordingPlaying}|${Math.floor(this.activeRecordingTime * 2)}|${this.quest.forestCompleted}`;

    if (!force && stateKey === this.lastPushedStateKey) {
      return;
    }
    this.lastPushedStateKey = stateKey;

    this.onHudUpdate({
      gameState: this.gameState,
      outcome: this.outcome,
      currentLocation,
      locationLabel: LOCATION_LABELS[currentLocation],
      objectiveText,
      evidenceFound,
      evidenceTotal,
      recordingsFound,
      recordingsTotal,
      timeRemaining: this.timeRemaining,
      totalTime: TOTAL_INVESTIGATION_SECONDS,
      flashlightOn: this.flashlightOn,
      flashlightBattery: this.flashlightBattery,
      paranoia: horrorSnap.paranoia,
      horrorIntensity,
      interactionPrompt: this.activeHint?.prompt ?? null,
      pointerLocked: this.pointerLocked,
      muted: this.sound.isMuted(),
      recentEvidence: this.recentEvidence,
      statusBanner: this.statusBanner,
      jumpScareActive: this.jumpScareActive,
      swingsPushed: this.swings.reduce((acc, s) => acc + s.pushCount, 0),
      clearTimeSeconds: this.clearTimeSeconds,
      quest: { ...this.quest },
      evidenceList: this.evidence.map((e) => ({ ...e })),
      recordingsList: this.recordings.map((r) => ({ ...r })),
      activeRecordingId: this.activeRecordingId,
      activeRecordingPlaying: this.activeRecordingPlaying,
      activeRecordingTime: this.activeRecordingTime,
      notebookOpen: this.notebookOpen,
      comingSoonOpen: this.comingSoonOpen,
      hasSavedProgress: this.hasSavedProgress,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.1) {
        this.hudSyncTimer = 0;
        this.syncHud(false);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();

    this.textures.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
