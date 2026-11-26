import * as THREE from 'three';
import type {
  BoxCollider,
  CassetteRecording,
  CircleCollider,
  EvidenceItem,
} from '../game/types';
import { buildExpansionZones } from './expansionZones';
import type { ProceduralTextureSet } from './textures';

export interface PlaygroundWorldHandles {
  colliders: CircleCollider[];
  boxColliders: BoxCollider[];
  swingPivots: {
    id: string;
    label: string;
    baseX: number;
    baseZ: number;
    chainLength: number;
    pivot: THREE.Group;
    seatWorldAnchor: THREE.Vector3;
  }[];
  seesawPivot: THREE.Group;
  seesawInteractAnchor: THREE.Vector3;
  carouselPivot: THREE.Group;
  carouselAnchor: THREE.Vector3;
  lampLight: THREE.PointLight;
  lampBulbMat: THREE.MeshStandardMaterial;
  shedLampLight: THREE.PointLight;
  houseLampLight: THREE.PointLight;
  exitLanternLight: THREE.PointLight;
  exitLanternMat: THREE.MeshStandardMaterial;
  exitPos: { x: number; z: number };
  duckGroup: THREE.Group;
  duckHead: THREE.Group;
  evidenceMeshes: Map<string, THREE.Group>;
  recordingMeshes: Map<string, THREE.Group>;
  gateMeshes: Map<
    string,
    { group: THREE.Group; beaconMat: THREE.MeshStandardMaterial }
  >;
  interactableMeshes: THREE.Object3D[];
}

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  rx: number,
  rz: number,
  y = 0.015,
): void {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const geo = new THREE.PlaneGeometry(rx, rz);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  parent.add(mesh);
}

export function buildPlaygroundWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  evidenceItems: EvidenceItem[],
  recordings: CassetteRecording[],
  enableShadows: boolean,
): PlaygroundWorldHandles {
  const colliders: CircleCollider[] = [];
  const boxColliders: BoxCollider[] = [];
  const interactableMeshes: THREE.Object3D[] = [];

  // Shared PBR Materials with varied roughness/metalness
  const mudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.mudAlbedo,
    bumpMap: textures.mudBump,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.04,
  });

  const rustMetalMat = new THREE.MeshStandardMaterial({
    color: 0xc2b2a4,
    map: textures.rustAlbedo,
    bumpMap: textures.rustBump,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.68,
  });

  const chippedPaintGreenMat = new THREE.MeshStandardMaterial({
    color: 0x2c4237,
    map: textures.rustAlbedo,
    bumpMap: textures.rustBump,
    bumpScale: 0.03,
    roughness: 0.62,
    metalness: 0.35,
  });

  const chippedPaintRedMat = new THREE.MeshStandardMaterial({
    color: 0x5c2222,
    map: textures.rustAlbedo,
    bumpMap: textures.rustBump,
    bumpScale: 0.03,
    roughness: 0.6,
    metalness: 0.35,
  });

  const chippedPaintYellowMat = new THREE.MeshStandardMaterial({
    color: 0x8f7427,
    map: textures.rustAlbedo,
    bumpMap: textures.rustBump,
    bumpScale: 0.025,
    roughness: 0.65,
    metalness: 0.25,
  });

  const galvanizedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8b949a,
    bumpMap: textures.rustBump,
    bumpScale: 0.015,
    roughness: 0.28,
    metalness: 0.88,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x26292d,
    roughness: 0.52,
    metalness: 0.8,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x161719,
    roughness: 0.95,
    metalness: 0.05,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c7,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.02,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x6b6055,
    map: textures.barkAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.06,
    roughness: 0.94,
    metalness: 0.02,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x1a261d,
    roughness: 0.9,
    metalness: 0.02,
  });

  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x05080d,
    roughness: 0.06,
    metalness: 0.72,
    transparent: true,
    opacity: 0.88,
  });

  // 1. Extended Ground Plane covering Playground -> Shed -> House -> Forest
  const groundGeo = new THREE.PlaneGeometry(240, 240, 1, 1);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, mudMat);
  groundMesh.position.set(30, 0, -30);
  groundMesh.receiveShadow = enableShadows;
  scene.add(groundMesh);

  // Cracked asphalt/gravel main path & East Shed connector path
  const pathMat = new THREE.MeshStandardMaterial({
    color: 0x202224,
    bumpMap: textures.mudBump,
    bumpScale: 0.03,
    roughness: 0.96,
    metalness: 0.02,
  });
  const pathGeo = new THREE.PlaneGeometry(3.2, 22);
  pathGeo.rotateX(-Math.PI / 2);
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.position.set(0, 0.02, 9.5);
  pathMesh.receiveShadow = enableShadows;
  scene.add(pathMesh);

  const eastPathGeo = new THREE.PlaneGeometry(21.5, 2.8);
  eastPathGeo.rotateX(-Math.PI / 2);
  const eastPath = new THREE.Mesh(eastPathGeo, pathMat);
  eastPath.position.set(10.5, 0.02, 0);
  eastPath.receiveShadow = enableShadows;
  scene.add(eastPath);

  // Organic muddy water puddles across the playground
  const puddleShape = new THREE.Shape();
  puddleShape.moveTo(0, 0.9);
  puddleShape.bezierCurveTo(0.7, 1.0, 1.15, 0.4, 0.95, -0.2);
  puddleShape.bezierCurveTo(0.8, -0.8, 0.1, -1.05, -0.55, -0.75);
  puddleShape.bezierCurveTo(-1.15, -0.45, -1.05, 0.45, -0.45, 0.8);
  puddleShape.closePath();
  const puddleGeo = new THREE.ShapeGeometry(puddleShape, 12);
  puddleGeo.rotateX(-Math.PI / 2);

  [
    [-2.4, 4.2, 1.05, 0.3],
    [4.6, -0.8, 0.95, 1.8],
    [-5.8, -4.6, 1.15, 2.7],
    [1.8, 13.4, 0.8, 0.9],
  ].forEach(([px, pz, sc, rotY]) => {
    const puddle = new THREE.Mesh(puddleGeo, puddleMat);
    puddle.position.set(px, 0.024, pz);
    puddle.scale.set(sc, 1, sc * 0.85);
    puddle.rotation.y = rotY;
    scene.add(puddle);
  });

  // Fallen Leaves (InstancedMesh scattered across playground)
  const leafCount = 120;
  const leafGeo = new THREE.PlaneGeometry(0.18, 0.12);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c24,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const leafDummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  for (let i = 0; i < leafCount; i++) {
    const lx = ((i * 73) % 36) - 18 + ((i * 7) % 10) * 0.09;
    const lz = ((i * 59) % 36) - 18 + ((i * 11) % 10) * 0.09;
    leafDummy.position.set(lx, 0.028, lz);
    leafDummy.rotation.set(0, i * 0.7, 0);
    const sc = 0.75 + (i % 5) * 0.15;
    leafDummy.scale.set(sc, 1, sc);
    leafDummy.updateMatrix();
    leafInst.setMatrixAt(i, leafDummy.matrix);
    leafColor.setRGB(0.32 + (i % 4) * 0.07, 0.2 + (i % 3) * 0.05, 0.11);
    leafInst.setColorAt(i, leafColor);
  }
  leafInst.computeBoundingSphere();
  scene.add(leafInst);

  // 2. Hero Prop: Rusted A-Frame Swing Set at (0, 0, -2.5) with realistic linked chains
  const swingSet = new THREE.Group();
  swingSet.position.set(0, 0, -2.5);
  scene.add(swingSet);
  addContactShadow(swingSet, textures.contactShadow, 7.5, 4.2);

  const postRadius = 0.055;
  const barHeight = 2.75;
  const topWidth = 4.8;
  const aSpread = 1.28;
  const legLength = Math.hypot(barHeight, aSpread);
  const legTilt = Math.atan2(aSpread, barHeight);
  const legGeo = new THREE.CylinderGeometry(postRadius, postRadius * 1.08, legLength, 10);
  const footPlateGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.06, 10);

  [-topWidth / 2, topWidth / 2].forEach((sideX) => {
    [-1, 1].forEach((dirZ) => {
      const leg = new THREE.Mesh(legGeo, chippedPaintRedMat);
      leg.position.set(sideX, barHeight / 2, (dirZ * aSpread) / 2);
      leg.rotation.x = -dirZ * legTilt;
      leg.castShadow = enableShadows;
      leg.receiveShadow = enableShadows;
      swingSet.add(leg);

      const foot = new THREE.Mesh(footPlateGeo, darkIronMat);
      foot.position.set(sideX, 0.03, dirZ * aSpread);
      swingSet.add(foot);

      colliders.push({
        id: `swing-leg-${sideX}-${dirZ}`,
        x: sideX,
        z: -2.5 + dirZ * aSpread,
        radius: 0.28,
      });
    });

    const brace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8),
      rustMetalMat,
    );
    brace.rotation.x = Math.PI / 2;
    brace.position.set(sideX, 1.2, 0);
    swingSet.add(brace);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10),
      darkIronMat,
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(sideX, barHeight, 0);
    swingSet.add(collar);
  });

  const topBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, topWidth + 0.5, 12),
    rustMetalMat,
  );
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, barHeight, 0);
  topBar.castShadow = enableShadows;
  swingSet.add(topBar);

  // Two interactive pendulum swing bays with articulated chain links
  const swingPivots: PlaygroundWorldHandles['swingPivots'] = [];
  const linkGeo = new THREE.TorusGeometry(0.028, 0.008, 5, 8);
  const hookGeo = new THREE.TorusGeometry(0.055, 0.015, 6, 12);

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.34, -0.02);
  seatShape.quadraticCurveTo(0, -0.07, 0.34, -0.02);
  seatShape.lineTo(0.34, 0.02);
  seatShape.quadraticCurveTo(0, -0.03, -0.34, 0.02);
  seatShape.closePath();
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  seatGeo.center();

  const swingOffsets = [
    { id: 'swing-left', label: 'LEFT SWING', x: -1.1 },
    { id: 'swing-right', label: 'RIGHT SWING', x: 1.1 },
  ];

  swingOffsets.forEach((cfg) => {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, barHeight, 0);
    swingSet.add(pivot);

    [-0.28, 0.28].forEach((cx) => {
      const hook = new THREE.Mesh(hookGeo, galvanizedSteelMat);
      hook.position.set(cx, -0.04, 0);
      hook.rotation.y = Math.PI / 2;
      pivot.add(hook);

      // 26 interlocking chain links per side instead of a solid pole
      for (let k = 0; k < 26; k++) {
        const link = new THREE.Mesh(linkGeo, galvanizedSteelMat);
        link.position.set(cx, -0.1 - k * 0.082, 0);
        link.scale.set(0.85, 1.65, 0.85);
        link.rotation.y = (k % 2) * (Math.PI / 2);
        pivot.add(link);
      }
    });

    const seat = new THREE.Mesh(seatGeo, rubberMat);
    seat.position.set(0, -2.22, 0);
    seat.castShadow = enableShadows;
    seat.userData = { interactId: cfg.id, interactKind: 'swing' };
    pivot.add(seat);

    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.85, 0.65),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.position.set(0, -2.1, 0);
    proxy.userData = { interactId: cfg.id, interactKind: 'swing' };
    pivot.add(proxy);
    interactableMeshes.push(proxy);

    swingPivots.push({
      id: cfg.id,
      label: cfg.label,
      baseX: cfg.x,
      baseZ: -2.5,
      chainLength: 2.22,
      pivot,
      seatWorldAnchor: new THREE.Vector3(cfg.x, 0.53, -2.5),
    });
  });

  // 3. Weathered Slide at (7.8, 0, -4.5)
  const slideGroup = new THREE.Group();
  slideGroup.position.set(7.8, 0, -4.5);
  slideGroup.rotation.y = -Math.PI * 0.68;
  scene.add(slideGroup);
  addContactShadow(slideGroup, textures.contactShadow, 5.2, 2.4);

  const sPostGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.3, 8);
  [
    [-0.45, -1.3],
    [0.45, -1.3],
    [-0.45, -0.5],
    [0.45, -0.5],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(sPostGeo, chippedPaintGreenMat);
    p.position.set(px, 1.15, pz);
    p.castShadow = enableShadows;
    slideGroup.add(p);
  });

  for (let i = 0; i < 6; i++) {
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.88, 8),
      rustMetalMat,
    );
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.35 + i * 0.32, -1.3);
    slideGroup.add(rung);
  }

  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.9), rustMetalMat);
  platform.position.set(0, 2.15, -0.9);
  platform.castShadow = enableShadows;
  slideGroup.add(platform);

  [-0.45, 0.45].forEach((rx) => {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8),
      chippedPaintGreenMat,
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 2.65, -0.9);
    slideGroup.add(rail);
  });

  const chuteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.15, -0.45),
    new THREE.Vector3(0, 1.62, 0.55),
    new THREE.Vector3(0, 0.65, 1.65),
    new THREE.Vector3(0, 0.32, 2.45),
  ]);
  const chuteGeo = new THREE.TubeGeometry(chuteCurve, 20, 0.36, 10, false);
  chuteGeo.scale(1.15, 0.28, 1);
  const chuteMesh = new THREE.Mesh(chuteGeo, galvanizedSteelMat);
  chuteMesh.castShadow = enableShadows;
  chuteMesh.receiveShadow = enableShadows;
  slideGroup.add(chuteMesh);

  const endLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), rustMetalMat);
  endLeg.position.set(0, 0.17, 2.35);
  slideGroup.add(endLeg);

  colliders.push({ id: 'slide-ladder', x: 7.8, z: -4.5, radius: 1.55 });
  colliders.push({ id: 'slide-chute', x: 6.5, z: -3.4, radius: 1.15 });

  // 4. Rusted Seesaw at (-8.2, 0, 3.8)
  const seesawGroup = new THREE.Group();
  seesawGroup.position.set(-8.2, 0, 3.8);
  seesawGroup.rotation.y = Math.PI * 0.28;
  scene.add(seesawGroup);
  addContactShadow(seesawGroup, textures.contactShadow, 4.8, 1.6);

  const fulcrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.68, 8),
    darkIronMat,
  );
  fulcrum.position.y = 0.34;
  fulcrum.castShadow = enableShadows;
  seesawGroup.add(fulcrum);

  const seesawPivot = new THREE.Group();
  seesawPivot.position.y = 0.68;
  seesawGroup.add(seesawPivot);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.34), woodMat);
  plank.castShadow = enableShadows;
  plank.receiveShadow = enableShadows;
  plank.userData = { interactId: 'seesaw', interactKind: 'seesaw' };
  seesawPivot.add(plank);

  [-1.65, 1.65].forEach((hx) => {
    const handleStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8),
      rustMetalMat,
    );
    handleStem.position.set(hx, 0.14, 0);
    seesawPivot.add(handleStem);

    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8),
      chippedPaintRedMat,
    );
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(hx, 0.25, 0);
    seesawPivot.add(handleBar);
  });

  const seesawProxy = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.8, 0.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  seesawProxy.userData = { interactId: 'seesaw', interactKind: 'seesaw' };
  seesawPivot.add(seesawProxy);
  interactableMeshes.push(seesawProxy);
  colliders.push({ id: 'seesaw', x: -8.2, z: 3.8, radius: 1.45 });

  // 5. NEW: Weathered Playground Carousel (Merry-Go-Round) at (-8.5, 0, -8.5)
  const carouselGroup = new THREE.Group();
  carouselGroup.position.set(-8.5, 0, -8.5);
  scene.add(carouselGroup);
  addContactShadow(carouselGroup, textures.contactShadow, 4.2, 4.2);

  const cSpindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 0.9, 10),
    darkIronMat,
  );
  cSpindle.position.y = 0.45;
  carouselGroup.add(cSpindle);

  const carouselPivot = new THREE.Group();
  carouselGroup.add(carouselPivot);

  const cDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.58, 0.1, 20),
    rustMetalMat,
  );
  cDeck.position.y = 0.24;
  cDeck.castShadow = enableShadows;
  cDeck.receiveShadow = enableShadows;
  carouselPivot.add(cDeck);

  const cRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.54, 0.045, 6, 24),
    chippedPaintYellowMat,
  );
  cRim.rotation.x = Math.PI / 2;
  cRim.position.y = 0.28;
  carouselPivot.add(cRim);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rx = Math.cos(a) * 1.15;
    const rz = Math.sin(a) * 1.15;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.82, 8),
      chippedPaintRedMat,
    );
    post.position.set(rx, 0.68, rz);
    carouselPivot.add(post);

    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 1.15, 8),
      galvanizedSteelMat,
    );
    rail.rotation.z = Math.PI / 2;
    rail.rotation.y = -a;
    rail.position.set(rx * 0.5, 1.05, rz * 0.5);
    carouselPivot.add(rail);
  }

  const carouselProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, 1.2, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  carouselProxy.position.y = 0.65;
  carouselProxy.userData = { interactId: 'carousel', interactKind: 'carousel' };
  carouselGroup.add(carouselProxy);
  interactableMeshes.push(carouselProxy);
  colliders.push({ id: 'carousel', x: -8.5, z: -8.5, radius: 1.65 });

  // 6. NEW: Old Park Shelter at (-14.2, 0, -1.5) facing East toward playground center
  const shelter = new THREE.Group();
  shelter.position.set(-14.2, 0, -1.5);
  scene.add(shelter);
  addContactShadow(shelter, textures.contactShadow, 4.8, 5.4);

  const shelterPad = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.08, 4.6),
    darkIronMat,
  );
  shelterPad.position.y = 0.04;
  shelterPad.receiveShadow = enableShadows;
  shelter.add(shelterPad);

  // Back wall (west) & side walls (north/south) + open east front
  const sBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 4.4), woodMat);
  sBackWall.position.set(-1.75, 1.25, 0);
  sBackWall.castShadow = enableShadows;
  shelter.add(sBackWall);

  [-2.2, 2.2].forEach((sz) => {
    const sSide = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 0.16), woodMat);
    sSide.position.set(0, 1.25, sz);
    sSide.castShadow = enableShadows;
    shelter.add(sSide);
  });

  // Slanted corrugated roof
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 5.0), rustMetalMat);
  sRoof.position.set(0, 2.65, 0);
  sRoof.rotation.z = -0.1;
  sRoof.castShadow = enableShadows;
  shelter.add(sRoof);

  // Shelter interior wooden bench + abandoned toy blocks
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 3.0), woodMat);
  sBench.position.set(-1.25, 0.28, 0);
  shelter.add(sBench);

  [
    [0.2, 0.12, 0.6, chippedPaintRedMat],
    [0.38, 0.12, 0.72, chippedPaintYellowMat],
    [0.28, 0.28, 0.64, chippedPaintGreenMat],
  ].forEach(([bx, by, bz, mat], idx) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.16),
      mat as THREE.Material,
    );
    block.position.set(bx as number, by as number, bz as number);
    block.rotation.y = idx * 0.6;
    shelter.add(block);
  });

  // Shelter wall colliders (walkable inside from East!)
  boxColliders.push(
    { id: 'shelter-back', minX: -16.15, maxX: -15.65, minZ: -3.9, maxZ: 0.9 },
    { id: 'shelter-n', minX: -16.1, maxX: -12.3, minZ: -3.95, maxZ: -3.45 },
    { id: 'shelter-s', minX: -16.1, maxX: -12.3, minZ: 0.45, maxZ: 0.95 },
  );

  // 7. Sandbox at (7.8, 0, 7.8) WITH COLLIDER!
  const sandbox = new THREE.Group();
  sandbox.position.set(7.8, 0, 7.8);
  scene.add(sandbox);

  const sandMat = new THREE.MeshStandardMaterial({
    color: 0x5c5342,
    bumpMap: textures.mudBump,
    bumpScale: 0.04,
    roughness: 0.97,
    metalness: 0.0,
  });
  const sandBed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 3.8), sandMat);
  sandBed.position.y = 0.06;
  sandBed.receiveShadow = enableShadows;
  sandbox.add(sandBed);

  [
    [0, 1.95, 4.1, 0.22],
    [0, -1.95, 4.1, 0.22],
    [1.95, 0, 0.22, 3.7],
    [-1.95, 0, 0.22, 3.7],
  ].forEach(([bx, bz, bw, bd]) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.24, bd), woodMat);
    rim.position.set(bx, 0.12, bz);
    rim.castShadow = enableShadows;
    rim.receiveShadow = enableShadows;
    sandbox.add(rim);
  });

  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.26, 12),
    chippedPaintRedMat,
  );
  bucket.position.set(-0.6, 0.22, 0.4);
  bucket.rotation.z = Math.PI * 0.45;
  bucket.rotation.y = 0.5;
  sandbox.add(bucket);
  boxColliders.push({ id: 'sandbox-box', minX: 5.75, maxX: 9.85, minZ: 5.75, maxZ: 9.85 });

  // 8. Notice Board Signpost at (-7.2, 0, -14.2) holding Jimmy's Missing Poster
  const signGroup = new THREE.Group();
  signGroup.position.set(-7.2, 0, -14.2);
  scene.add(signGroup);
  addContactShadow(signGroup, textures.contactShadow, 1.8, 1.1);

  [-0.55, 0.55].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.1), woodMat);
    post.position.set(px, 0.95, 0);
    post.castShadow = enableShadows;
    signGroup.add(post);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), woodMat);
  board.position.set(0, 1.4, 0);
  board.castShadow = enableShadows;
  signGroup.add(board);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.28), rustMetalMat);
  roofCap.position.set(0, 1.88, 0);
  signGroup.add(roofCap);
  colliders.push({ id: 'signpost', x: -7.2, z: -14.2, radius: 0.72 });

  // 9. Two Abandoned Park Benches
  const addBench = (id: string, x: number, z: number, rotY: number) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = rotY;
    scene.add(b);
    addContactShadow(b, textures.contactShadow, 2.2, 1.1);

    [-0.75, 0.75].forEach((bx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.55), darkIronMat);
      leg.position.set(bx, 0.23, 0);
      b.add(leg);
      const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.07), darkIronMat);
      backPost.position.set(bx, 0.68, -0.24);
      backPost.rotation.x = -0.15;
      b.add(backPost);
    });
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.14), woodMat);
      slat.position.set(0, 0.46, -0.16 + s * 0.16);
      b.add(slat);
    }
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.04), woodMat);
    backSlat.position.set(0, 0.76, -0.25);
    b.add(backSlat);
    colliders.push({ id, x, z, radius: 0.95 });
  };
  addBench('bench-1', -3.6, 9.6, Math.PI * 0.5);
  addBench('bench-2', 4.2, 12.2, -Math.PI * 0.35);

  // Crooked Sodium Streetlamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(3.5, 0, 7.2);
  lampGroup.rotation.z = 0.035;
  scene.add(lampGroup);
  addContactShadow(lampGroup, textures.contactShadow, 1.0, 1.0);

  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 0.4, 10),
    darkIronMat,
  );
  lampBase.position.y = 0.2;
  lampGroup.add(lampBase);

  const lampPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.08, 4.6, 10),
    darkIronMat,
  );
  lampPole.position.y = 2.5;
  lampPole.castShadow = enableShadows;
  lampGroup.add(lampPole);

  const lampArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.04, 0.9, 8),
    darkIronMat,
  );
  lampArm.rotation.z = Math.PI / 2.6;
  lampArm.position.set(-0.35, 4.75, 0);
  lampGroup.add(lampArm);

  const lampHood = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.22, 10),
    rustMetalMat,
  );
  lampHood.position.set(-0.72, 4.66, 0);
  lampGroup.add(lampHood);

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffb35c,
    emissive: 0xff8a2b,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lampBulbMat);
  lampBulb.position.set(-0.72, 4.54, 0);
  lampGroup.add(lampBulb);

  const lampLight = new THREE.PointLight(0xff9238, 12, 24, 1.7);
  lampLight.position.set(2.75, 4.45, 7.2);
  scene.add(lampLight);
  colliders.push({ id: 'streetlamp', x: 3.5, z: 7.2, radius: 0.35 });

  // 10. Playground Perimeter Broken Fencing (Square-bounded with East Shed Gate opening)
  const fenceMeshMat = new THREE.MeshStandardMaterial({
    color: 0x6f7982,
    map: textures.chainLinkAlpha,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.75,
  });
  const postGeo = new THREE.CylinderGeometry(0.05, 0.055, 2.4, 8);

  const addFenceRun = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    panels: number,
    brokenIndex = -1,
  ) => {
    for (let i = 0; i <= panels; i++) {
      const t = i / panels;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const post = new THREE.Mesh(postGeo, galvanizedSteelMat);
      post.position.set(px, 1.2, pz);
      if (i === brokenIndex) {
        post.rotation.z = 0.22;
        post.rotation.x = 0.14;
      }
      scene.add(post);

      if (i < panels) {
        const nx = x1 + (x2 - x1) * ((i + 1) / panels);
        const nz = z1 + (z2 - z1) * ((i + 1) / panels);
        const segLen = Math.hypot(nx - px, nz - pz);
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(segLen, 2.2), fenceMeshMat);
        panel.position.set((px + nx) / 2, 1.15, (pz + nz) / 2);
        panel.rotation.y = Math.atan2(nx - px, nz - pz) + Math.PI / 2;
        if (i === brokenIndex) {
          panel.rotation.z = 0.18;
          panel.position.y = 0.92;
        }
        scene.add(panel);
      }
    }
  };

  // North, South, West, and East (leaving Shed Gate gap z: -1.6..1.6)
  addFenceRun(-21, -21, 21, -21, 10, 3);
  addFenceRun(-21, 21, 21, 21, 10, 7);
  addFenceRun(-21, -21, -21, 21, 10, 5);
  addFenceRun(21, -21, 21, -1.6, 5, 2);
  addFenceRun(21, 1.6, 21, 21, 5, 3);

  boxColliders.push(
    { id: 'pg-n', minX: -21.4, maxX: 21.4, minZ: -21.4, maxZ: -20.6 },
    { id: 'pg-s', minX: -21.4, maxX: 21.4, minZ: 20.6, maxZ: 21.4 },
    { id: 'pg-w', minX: -21.4, maxX: -20.6, minZ: -21.4, maxZ: 21.4 },
    { id: 'pg-e-n', minX: 20.6, maxX: 21.4, minZ: -21.4, maxZ: -1.6 },
    { id: 'pg-e-s', minX: 20.6, maxX: 21.4, minZ: 1.6, maxZ: 21.4 },
  );

  // South Decorative Entrance Arch at (0, 0, 20.6)
  const exitPos = { x: 21.0, z: 0 };
  const exitLanternMat = new THREE.MeshStandardMaterial({
    color: 0xba181b,
    emissive: 0xba181b,
    emissiveIntensity: 1.9,
    roughness: 0.25,
  });
  const exitLanternLight = new THREE.PointLight(0xba181b, 3.6, 10, 1.8);
  exitLanternLight.position.set(20.4, 2.5, 0);
  scene.add(exitLanternLight);

  // 11. Surrounding Playground Trees & Bushes (leaving East/North corridors clear!)
  const treeCount = 32;
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 4.6, 7);
  trunkGeo.translate(0, 2.3, 0);
  const canopyLowGeo = new THREE.ConeGeometry(1.75, 4.4, 7);
  canopyLowGeo.translate(0, 4.7, 0);
  const canopyHighGeo = new THREE.ConeGeometry(1.25, 3.6, 7);
  canopyHighGeo.translate(0, 6.7, 0);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treeCount);
  const canopyLowInst = new THREE.InstancedMesh(canopyLowGeo, foliageMat, treeCount);
  const canopyHighInst = new THREE.InstancedMesh(canopyHighGeo, foliageMat, treeCount);
  trunkInst.castShadow = enableShadows;
  canopyLowInst.castShadow = enableShadows;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + ((i * 17) % 7) * 0.04;
    const dist = 25.0 + ((i * 13) % 10) * 1.45;
    let tx = Math.sin(angle) * dist;
    let tz = Math.cos(angle) * dist;
    // Push trees away from the Shed & House east corridor (x>19, |z|<9)
    if (tx > 18 && Math.abs(tz) < 10) {
      tz = tz >= 0 ? 12 + (i % 6) : -12 - (i % 6);
    }
    const scale = 0.85 + ((i * 7) % 10) * 0.045;

    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(
      (((i * 3) % 5) - 2) * 0.025,
      angle * 1.7,
      (((i * 5) % 5) - 2) * 0.025,
    );
    dummy.scale.set(scale, scale * (0.9 + ((i * 11) % 5) * 0.08), scale);
    dummy.updateMatrix();

    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyLowInst.setMatrixAt(i, dummy.matrix);
    canopyHighInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.72 + ((i * 19) % 10) * 0.04;
    tint.setRGB(shade * 0.85, shade, shade * 0.88);
    canopyLowInst.setColorAt(i, tint);
    canopyHighInst.setColorAt(i, tint);
  }
  trunkInst.computeBoundingSphere();
  canopyLowInst.computeBoundingSphere();
  canopyHighInst.computeBoundingSphere();
  scene.add(trunkInst, canopyLowInst, canopyHighInst);

  // Perimeter Bushes
  const bushCount = 40;
  const bushGeo = new THREE.DodecahedronGeometry(0.75, 1);
  bushGeo.translate(0, 0.45, 0);
  const bushInst = new THREE.InstancedMesh(bushGeo, foliageMat, bushCount);
  for (let i = 0; i < bushCount; i++) {
    const side = i % 4;
    let bx = 0;
    let bz = 0;
    const t = ((i / bushCount) * 38) - 19;
    if (side === 0) { bx = t; bz = -19.8; }
    else if (side === 1) { bx = t; bz = 19.8; }
    else if (side === 2) { bx = -19.8; bz = t; }
    else { bx = 19.8; bz = Math.abs(t) < 3.2 ? (t >= 0 ? 5.5 : -5.5) : t; }
    const sx = 0.75 + ((i * 7) % 6) * 0.14;
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sx, sx * 0.78, sx);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    const shade = 0.65 + ((i * 13) % 8) * 0.06;
    tint.setRGB(shade * 0.78, shade * 0.95, shade * 0.8);
    bushInst.setColorAt(i, tint);
  }
  bushInst.computeBoundingSphere();
  scene.add(bushInst);

  // 12. Playground Evidence Artifacts
  const evidenceMeshes = new Map<string, THREE.Group>();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.evidencePaper,
    emissive: 0x3b362b,
    emissiveIntensity: 0.45,
    roughness: 0.85,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xba181b,
    emissive: 0x5c0b0d,
    emissiveIntensity: 0.75,
    roughness: 0.45,
  });

  evidenceItems
    .filter((item) => item.location === 'playground')
    .forEach((item) => {
      const evGroup = new THREE.Group();
      evGroup.position.set(item.position.x, item.position.y, item.position.z);

      if (item.id === 'ev-poster') {
        const poster = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.025), paperMat);
        evGroup.add(poster);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), tapeMat);
        pin.position.set(0, 0.2, 0.025);
        evGroup.add(pin);
      } else if (item.id === 'ev-duck-toy') {
        const toyBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 10),
          chippedPaintYellowMat,
        );
        toyBody.scale.set(1, 0.85, 1.3);
        evGroup.add(toyBody);
        const toyHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          chippedPaintYellowMat,
        );
        toyHead.position.set(0, 0.14, 0.09);
        evGroup.add(toyHead);
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), tapeMat);
        crack.position.set(0.06, 0.15, 0.13);
        evGroup.add(crack);
      } else {
        // Swing marking carved plaque
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.04), woodMat);
        evGroup.add(mark);
        const gouge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), tapeMat);
        evGroup.add(gouge);
      }

      const markerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.29, 16),
        new THREE.MeshBasicMaterial({
          color: 0xe63946,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        }),
      );
      if (item.id === 'ev-poster' || item.id === 'ev-swing-marking') {
        markerRing.position.z = 0.035;
      } else {
        markerRing.rotation.x = -Math.PI / 2;
        markerRing.position.y = 0.02;
      }
      evGroup.add(markerRing);

      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.85, 0.85),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.userData = { interactId: item.id, interactKind: 'evidence' };
      evGroup.add(proxy);
      interactableMeshes.push(proxy);

      scene.add(evGroup);
      evidenceMeshes.set(item.id, evGroup);
    });

  // 13. The Mysterious Duck — Uncanny Weathered Porcelain/Concrete Sculpture
  const duckGroup = new THREE.Group();
  duckGroup.position.set(11.5, 0, -14.0);
  scene.add(duckGroup);
  addContactShadow(duckGroup, textures.contactShadow, 1.15, 1.35);

  const duckBodyMat = new THREE.MeshStandardMaterial({
    color: 0xb09e6b,
    bumpMap: textures.rustBump,
    bumpScale: 0.025,
    roughness: 0.74,
    metalness: 0.06,
  });
  const duckBillMat = new THREE.MeshStandardMaterial({
    color: 0x7d3d18,
    roughness: 0.58,
    metalness: 0.12,
  });
  const duckEyeMat = new THREE.MeshStandardMaterial({
    color: 0x050506,
    roughness: 0.08,
    metalness: 0.85,
  });
  const duckGlintMat = new THREE.MeshStandardMaterial({
    color: 0xba181b,
    emissive: 0xe63946,
    emissiveIntensity: 2.6,
    roughness: 0.1,
  });

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.31, 0.48),
    new THREE.Vector2(0.18, 0.62),
    new THREE.Vector2(0.0, 0.66),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 16);
  torsoGeo.scale(0.88, 1.0, 1.38);
  const torso = new THREE.Mesh(torsoGeo, duckBodyMat);
  torso.position.y = 0.22;
  torso.castShadow = enableShadows;
  duckGroup.add(torso);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), duckBodyMat);
  tail.position.set(0, 0.58, -0.46);
  tail.rotation.x = -Math.PI * 0.34;
  duckGroup.add(tail);

  [-0.28, 0.28].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), duckBodyMat);
    wing.scale.set(0.35, 0.75, 1.55);
    wing.position.set(wx, 0.52, -0.04);
    duckGroup.add(wing);
  });

  [-0.14, 0.14].forEach((fx) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, 0.26, 8),
      duckBillMat,
    );
    leg.position.set(fx, 0.14, 0.02);
    duckGroup.add(leg);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.22), duckBillMat);
    foot.position.set(fx, 0.02, 0.07);
    duckGroup.add(foot);
  });

  const duckHead = new THREE.Group();
  duckHead.position.set(0, 0.76, 0.24);
  duckGroup.add(duckHead);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.42, 12), duckBodyMat);
  neck.position.set(0, 0.16, 0.02);
  neck.rotation.x = 0.12;
  neck.castShadow = enableShadows;
  duckHead.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), duckBodyMat);
  cranium.scale.set(0.95, 1.02, 1.15);
  cranium.position.set(0, 0.41, 0.07);
  cranium.castShadow = enableShadows;
  duckHead.add(cranium);

  const upperBill = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.28), duckBillMat);
  upperBill.position.set(0, 0.37, 0.28);
  duckHead.add(upperBill);

  const lowerBill = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.24), duckBillMat);
  lowerBill.position.set(0, 0.325, 0.26);
  duckHead.add(lowerBill);

  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), duckEyeMat);
    eye.position.set(ex, 0.44, 0.19);
    duckHead.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), duckGlintMat);
    pupil.position.set(ex * 1.03, 0.442, 0.215);
    duckHead.add(pupil);
  });

  const duckProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.45, 1.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  duckProxy.position.set(0, 0.72, 0);
  duckProxy.userData = { interactId: 'duck', interactKind: 'duck' };
  duckGroup.add(duckProxy);
  interactableMeshes.push(duckProxy);

  // 14. Build Expansion Zones (Shed -> House -> Tunnels -> Forest -> COMING SOON)
  const expansion = buildExpansionZones(
    scene,
    textures,
    evidenceItems,
    recordings,
    colliders,
    boxColliders,
    evidenceMeshes,
    interactableMeshes,
    enableShadows,
  );

  return {
    colliders,
    boxColliders,
    swingPivots,
    seesawPivot,
    seesawInteractAnchor: new THREE.Vector3(-8.2, 0.7, 3.8),
    carouselPivot,
    carouselAnchor: new THREE.Vector3(-8.5, 0.7, -8.5),
    lampLight,
    lampBulbMat,
    shedLampLight: expansion.shedLampLight,
    houseLampLight: expansion.houseLampLight,
    exitLanternLight,
    exitLanternMat,
    exitPos,
    duckGroup,
    duckHead,
    evidenceMeshes,
    recordingMeshes: expansion.recordingMeshes,
    gateMeshes: expansion.gateMeshes,
    interactableMeshes,
  };
}
