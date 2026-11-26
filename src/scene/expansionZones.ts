import * as THREE from 'three';
import type {
  BoxCollider,
  CassetteRecording,
  CircleCollider,
  EvidenceItem,
} from '../game/types';
import type { ProceduralTextureSet } from './textures';

export interface ExpansionHandles {
  gateMeshes: Map<string, { group: THREE.Group; beaconMat: THREE.MeshStandardMaterial }>;
  shedLampLight: THREE.PointLight;
  houseLampLight: THREE.PointLight;
  recordingMeshes: Map<string, THREE.Group>;
}

export function buildExpansionZones(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  evidenceItems: EvidenceItem[],
  recordings: CassetteRecording[],
  colliders: CircleCollider[],
  boxColliders: BoxCollider[],
  evidenceMeshes: Map<string, THREE.Group>,
  interactableMeshes: THREE.Object3D[],
  enableShadows: boolean,
): ExpansionHandles {
  const gateMeshes = new Map<
    string,
    { group: THREE.Group; beaconMat: THREE.MeshStandardMaterial }
  >();
  const recordingMeshes = new Map<string, THREE.Group>();

  // Shared materials
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteAlbedo,
    bumpMap: textures.mudBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.06,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.plasterAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.025,
    roughness: 0.9,
    metalness: 0.02,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd0c8bc,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.84,
    metalness: 0.04,
  });

  const rustMat = new THREE.MeshStandardMaterial({
    color: 0xb8a89a,
    map: textures.rustAlbedo,
    bumpMap: textures.rustBump,
    bumpScale: 0.04,
    roughness: 0.7,
    metalness: 0.65,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x222529,
    roughness: 0.48,
    metalness: 0.82,
  });

  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x0b1116,
    roughness: 0.08,
    metalness: 0.55,
    transparent: true,
    opacity: 0.86,
  });

  const fenceMeshMat = new THREE.MeshStandardMaterial({
    color: 0x6f7982,
    map: textures.chainLinkAlpha,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.75,
  });

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.evidencePaper,
    emissive: 0x3b362b,
    emissiveIntensity: 0.48,
    roughness: 0.85,
  });

  const redTapeMat = new THREE.MeshStandardMaterial({
    color: 0xba181b,
    emissive: 0x5c0b0d,
    emissiveIntensity: 0.75,
    roughness: 0.45,
  });

  const yellowClothMat = new THREE.MeshStandardMaterial({
    color: 0xc29b29,
    roughness: 0.88,
    metalness: 0.02,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x6b6055,
    map: textures.barkAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.05,
    roughness: 0.94,
    metalness: 0.02,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x162119,
    roughness: 0.9,
    metalness: 0.02,
  });

  const addBoxWall = (
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    height: number,
    mat: THREE.Material,
    castShadow = false,
  ) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), mat);
    mesh.position.set((minX + maxX) / 2, height / 2, (minZ + maxZ) / 2);
    mesh.castShadow = castShadow && enableShadows;
    mesh.receiveShadow = enableShadows;
    scene.add(mesh);
    boxColliders.push({ id, minX, maxX, minZ, maxZ });
    return mesh;
  };

  const addGateBarrier = (
    gateId: string,
    interactKind: 'gate' | 'door' | 'coming_soon',
    x: number,
    z: number,
    width: number,
    rotY: number,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    scene.add(group);

    // Door jamb pillars
    [-width / 2, width / 2].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 2.75, 0.24),
        darkIronMat,
      );
      pillar.position.set(px, 1.375, 0);
      group.add(pillar);
    });

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.4, 0.22, 0.28),
      darkIronMat,
    );
    lintel.position.set(0, 2.72, 0);
    group.add(lintel);

    // Sliding / hinged gate leaf
    const leafGroup = new THREE.Group();
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.16, 2.42, 0.1),
      interactKind === 'door' ? woodMat : fenceMeshMat,
    );
    leaf.position.set(0, 1.22, 0);
    leafGroup.add(leaf);

    // Crossbar brace
    const lockBar = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.22, 0.12, 0.14),
      rustMat,
    );
    lockBar.position.set(0, 1.15, 0);
    leafGroup.add(lockBar);
    group.add(leafGroup);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xba181b,
      emissive: 0xba181b,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), beaconMat);
    beacon.position.set(0, 2.52, 0.15);
    group.add(beacon);

    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(width, 2.4, 0.9),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.position.set(0, 1.2, 0);
    proxy.userData = { interactId: gateId, interactKind };
    group.add(proxy);
    interactableMeshes.push(proxy);

    boxColliders.push({
      id: `gate-box-${gateId}`,
      minX,
      maxX,
      minZ,
      maxZ,
      gateId,
    });

    gateMeshes.set(gateId, { group: leafGroup, beaconMat });
  };

  // =========================================================================
  // ZONE 2: MAINTENANCE SHED (x: 21 .. 39, z: -5.5 .. 5.5)
  // =========================================================================
  // Walkway from Playground East Gate (x: 21..29)
  const walkwayGeo = new THREE.PlaneGeometry(8.5, 3.2);
  walkwayGeo.rotateX(-Math.PI / 2);
  const walkway = new THREE.Mesh(walkwayGeo, concreteMat);
  walkway.position.set(25.0, 0.02, 0);
  walkway.receiveShadow = enableShadows;
  scene.add(walkway);

  // Corridor side chain-link fences
  [
    [21, 29, -2.6, -2.1],
    [21, 29, 2.1, 2.6],
  ].forEach(([minX, maxX, minZ, maxZ], idx) => {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(maxX - minX, 2.2),
      fenceMeshMat,
    );
    f.position.set((minX + maxX) / 2, 1.1, (minZ + maxZ) / 2);
    scene.add(f);
    boxColliders.push({ id: `shed-path-fence-${idx}`, minX, maxX, minZ, maxZ });
  });

  // Shed floor & roof
  const shedFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.08, 11.2),
    concreteMat,
  );
  shedFloor.position.set(34.1, 0.03, 0);
  shedFloor.receiveShadow = enableShadows;
  scene.add(shedFloor);

  const shedRoof = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.2, 11.6),
    rustMat,
  );
  shedRoof.position.set(34.1, 3.25, 0);
  shedRoof.castShadow = enableShadows;
  scene.add(shedRoof);

  // Shed exterior walls with doorway openings on West (x=29) & East (x=39)
  addBoxWall('shed-w-n', 28.8, 29.3, -5.7, -1.6, 3.2, rustMat, true);
  addBoxWall('shed-w-s', 28.8, 29.3, 1.6, 5.7, 3.2, rustMat, true);
  addBoxWall('shed-n', 28.8, 39.4, -5.7, -5.2, 3.2, rustMat, true);
  addBoxWall('shed-s', 28.8, 39.4, 5.2, 5.7, 3.2, rustMat, true);
  addBoxWall('shed-e-n', 38.9, 39.4, -5.7, -1.6, 3.2, rustMat, true);
  addBoxWall('shed-e-s', 38.9, 39.4, 1.6, 5.7, 3.2, rustMat, true);

  // Shed Gate on Playground East Boundary (x = 21, z = 0)
  addGateBarrier(
    'shed',
    'gate',
    21.0,
    0,
    3.2,
    Math.PI / 2,
    20.7,
    21.3,
    -1.6,
    1.6,
  );

  // Shed Workbench (North side) + Tool Pegboard + Storage Crates
  const wbNorth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.1), woodMat);
  wbNorth.position.set(34.4, 0.45, -3.7);
  scene.add(wbNorth);
  boxColliders.push({
    id: 'shed-wb-north',
    minX: 32.7,
    maxX: 36.1,
    minZ: -4.4,
    maxZ: -3.0,
  });

  const wbSouth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.1), rustMat);
  wbSouth.position.set(35.2, 0.45, 3.5);
  scene.add(wbSouth);
  boxColliders.push({
    id: 'shed-wb-south',
    minX: 33.7,
    maxX: 36.7,
    minZ: 2.8,
    maxZ: 4.2,
  });

  // Stacked storage crates in NW corner
  [
    [30.5, 0.45, -4.1, 0.9],
    [31.5, 0.45, -4.2, 0.85],
    [30.8, 1.25, -4.1, 0.72],
  ].forEach(([cx, cy, cz, cs], idx) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), woodMat);
    crate.position.set(cx, cy, cz);
    crate.rotation.y = idx * 0.18;
    scene.add(crate);
  });
  colliders.push({ id: 'shed-crates', x: 31.0, z: -4.1, radius: 1.1 });

  // Shed hanging bulb
  const shedLampLight = new THREE.PointLight(0xffb866, 7.5, 13, 1.6);
  shedLampLight.position.set(34.1, 2.85, 0);
  scene.add(shedLampLight);
  const shedBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffc677,
      emissive: 0xff9b3a,
      emissiveIntensity: 2.0,
    }),
  );
  shedBulb.position.set(34.1, 3.05, 0);
  scene.add(shedBulb);

  // Rear Door from Shed to Caretaker's House (x = 39.15, z = 0)
  addGateBarrier(
    'house',
    'door',
    39.15,
    0,
    3.2,
    Math.PI / 2,
    38.85,
    39.45,
    -1.6,
    1.6,
  );

  // =========================================================================
  // ZONE 3: CARETAKER'S HOUSE (x: 39 .. 61, z: -8.5 .. 6.5)
  // =========================================================================
  const housePath = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 3.2),
    concreteMat,
  );
  housePath.rotation.x = -Math.PI / 2;
  housePath.position.set(43.6, 0.02, 0);
  scene.add(housePath);

  [
    [39.2, 48.0, -2.6, -2.1],
    [39.2, 48.0, 2.1, 2.6],
  ].forEach(([minX, maxX, minZ, maxZ], idx) => {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(maxX - minX, 2.2),
      fenceMeshMat,
    );
    f.position.set((minX + maxX) / 2, 1.1, (minZ + maxZ) / 2);
    scene.add(f);
    boxColliders.push({ id: `house-path-fence-${idx}`, minX, maxX, minZ, maxZ });
  });

  // House interior floors, walls & ceiling
  const houseFloor = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.08, 15.2),
    woodMat,
  );
  houseFloor.position.set(54.5, 0.03, -1.0);
  houseFloor.receiveShadow = enableShadows;
  scene.add(houseFloor);

  const houseCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(13.6, 0.22, 15.6),
    woodMat,
  );
  houseCeiling.position.set(54.5, 3.4, -1.0);
  scene.add(houseCeiling);

  addBoxWall('house-w-n', 47.8, 48.3, -8.7, -1.6, 3.3, plasterMat, true);
  addBoxWall('house-w-s', 47.8, 48.3, 1.6, 6.7, 3.3, plasterMat, true);
  addBoxWall('house-s', 47.8, 61.3, 6.2, 6.7, 3.3, plasterMat, true);
  addBoxWall('house-e', 60.8, 61.3, -8.7, 6.7, 3.3, plasterMat, true);
  addBoxWall('house-n-w', 47.8, 53.2, -8.7, -8.2, 3.3, plasterMat, true);
  addBoxWall('house-n-e', 56.8, 61.3, -8.7, -8.2, 3.3, plasterMat, true);

  // Caretaker furniture: Table, Desk, Bookshelf, Packed Suitcases (left in a hurry)
  const houseTable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 1.4), woodMat);
  houseTable.position.set(51.5, 0.41, -4.4);
  scene.add(houseTable);
  boxColliders.push({
    id: 'house-table',
    minX: 50.3,
    maxX: 52.7,
    minZ: -5.2,
    maxZ: -3.6,
  });

  const houseDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.86, 2.4), woodMat);
  houseDesk.position.set(57.8, 0.43, 2.8);
  scene.add(houseDesk);
  boxColliders.push({
    id: 'house-desk',
    minX: 57.0,
    maxX: 58.6,
    minZ: 1.5,
    maxZ: 4.1,
  });

  // Knocked-over chair beside table
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), woodMat);
  chair.position.set(50.2, 0.27, -2.9);
  chair.rotation.z = 1.35;
  chair.rotation.y = 0.4;
  scene.add(chair);

  // Packed suitcases near doorway
  const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 0.5), darkIronMat);
  suitcase.position.set(49.5, 0.2, 3.8);
  suitcase.rotation.y = 0.35;
  scene.add(suitcase);
  colliders.push({ id: 'house-suitcase', x: 49.5, z: 3.8, radius: 0.6 });

  // Dim dusty interior lamp
  const houseLampLight = new THREE.PointLight(0xd99b52, 6.2, 16, 1.6);
  houseLampLight.position.set(54.5, 2.9, -1.0);
  scene.add(houseLampLight);

  // Culvert Hatch Door from House into Drainage Tunnels (x = 55.0, z = -8.45)
  addGateBarrier(
    'tunnels',
    'door',
    55.0,
    -8.45,
    3.6,
    0,
    53.2,
    56.8,
    -8.75,
    -8.15,
  );

  // =========================================================================
  // ZONE 4: DRAINAGE TUNNELS (x: 39 .. 57.5, z: -8.5 .. -47)
  // =========================================================================
  // Concrete culvert floors & enclosed tunnel ceiling
  const tunnelFloor1 = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.08, 21.5),
    concreteMat,
  );
  tunnelFloor1.position.set(55.0, 0.02, -19.0);
  scene.add(tunnelFloor1);

  const tunnelCeil1 = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.25, 21.5),
    concreteMat,
  );
  tunnelCeil1.position.set(55.0, 3.05, -19.0);
  scene.add(tunnelCeil1);

  const tunnelFloor2 = new THREE.Mesh(
    new THREE.BoxGeometry(19.0, 0.08, 7.2),
    concreteMat,
  );
  tunnelFloor2.position.set(48.3, 0.02, -26.0);
  scene.add(tunnelFloor2);

  const tunnelCeil2 = new THREE.Mesh(
    new THREE.BoxGeometry(19.2, 0.25, 7.4),
    concreteMat,
  );
  tunnelCeil2.position.set(48.3, 3.05, -26.0);
  scene.add(tunnelCeil2);

  const tunnelFloor3 = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.08, 19.0),
    concreteMat,
  );
  tunnelFloor3.position.set(42.0, 0.02, -37.8);
  scene.add(tunnelFloor3);

  const tunnelCeil3 = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.25, 19.0),
    concreteMat,
  );
  tunnelCeil3.position.set(42.0, 3.05, -37.8);
  scene.add(tunnelCeil3);

  // Culvert concrete walls (zero gaps)
  addBoxWall('tun-e-1', 57.2, 57.8, -29.5, -8.2, 3.1, concreteMat);
  addBoxWall('tun-w-1', 52.2, 52.8, -23.0, -8.2, 3.1, concreteMat);
  addBoxWall('tun-s-2', 39.0, 52.8, -23.2, -22.6, 3.1, concreteMat);
  addBoxWall('tun-n-2', 44.8, 57.8, -29.5, -28.9, 3.1, concreteMat);
  addBoxWall('tun-w-3', 38.6, 39.2, -47.0, -22.6, 3.1, concreteMat);
  addBoxWall('tun-e-3', 44.8, 45.4, -47.0, -28.9, 3.1, concreteMat);

  // Tunnel puddles + maintenance pipe ribs
  [
    [55.0, -15.5, 2.1],
    [50.2, -26.0, 2.4],
    [42.0, -35.5, 2.3],
    [42.0, -42.5, 2.0],
  ].forEach(([px, pz, pr]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(pr, 14), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 0.07, pz);
    scene.add(p);
  });

  // Junction crate holding Julian's Final Recording
  const tunCrate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.1), rustMat);
  tunCrate.position.set(49.5, 0.36, -26.0);
  scene.add(tunCrate);
  colliders.push({ id: 'tun-crate', x: 49.5, z: -26.0, radius: 0.8 });

  // North Forest Gate at end of Drainage Tunnels (x = 42.0, z = -46.9)
  addGateBarrier(
    'forest',
    'gate',
    42.0,
    -46.9,
    5.6,
    0,
    39.2,
    44.8,
    -47.2,
    -46.6,
  );

  // =========================================================================
  // ZONE 5: DEEP FOREST (x: 23.5 .. 60.5, z: -47 .. -88)
  // =========================================================================
  // South forest retaining walls flanking tunnel exit
  addBoxWall('forest-s-w', 23.5, 39.2, -47.2, -46.6, 2.6, fenceMeshMat);
  addBoxWall('forest-s-e', 44.8, 60.5, -47.2, -46.6, 2.6, fenceMeshMat);

  // Outer invisible tree-line boundary colliders
  boxColliders.push({
    id: 'forest-w-bound',
    minX: 23.0,
    maxX: 24.0,
    minZ: -88.5,
    maxZ: -46.6,
  });
  boxColliders.push({
    id: 'forest-e-bound',
    minX: 60.0,
    maxX: 61.0,
    minZ: -88.5,
    maxZ: -46.6,
  });

  // Forest dark earth trail leading from tunnel mouth (42, -47) to boundary gate (42, -87.5)
  const trailMat = new THREE.MeshStandardMaterial({
    color: 0x181714,
    bumpMap: textures.mudBump,
    bumpScale: 0.04,
    roughness: 0.96,
  });
  const forestTrail = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 41),
    trailMat,
  );
  forestTrail.rotation.x = -Math.PI / 2;
  forestTrail.position.set(42.0, 0.02, -67.5);
  forestTrail.receiveShadow = enableShadows;
  scene.add(forestTrail);

  // Dense Forest Pines via InstancedMesh
  const forestTreeCount = 64;
  const fTrunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 5.2, 7);
  fTrunkGeo.translate(0, 2.6, 0);
  const fCanopyGeo = new THREE.ConeGeometry(2.1, 5.4, 7);
  fCanopyGeo.translate(0, 5.6, 0);
  const fTrunkInst = new THREE.InstancedMesh(fTrunkGeo, barkMat, forestTreeCount);
  const fCanopyInst = new THREE.InstancedMesh(fCanopyGeo, foliageMat, forestTreeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < forestTreeCount; i++) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const tx = 24.5 + col * 5.0 + (((i * 13) % 7) - 3) * 0.45;
    const tz = -49.5 - row * 5.0 + (((i * 19) % 5) - 2) * 0.45;

    // Keep central trail & evidence spots walkable
    if (Math.abs(tx - 42.0) < 3.6 || Math.hypot(tx - 37.6, tz + 62.5) < 2.8 || Math.hypot(tx - 45.2, tz + 74.5) < 2.8) {
      dummy.position.set(tx < 42 ? 23.0 : 61.5, 0, tz);
    } else {
      dummy.position.set(tx, 0, tz);
      colliders.push({ id: `forest-tree-${i}`, x: tx, z: tz, radius: 0.55 });
    }
    const sc = 0.9 + ((i * 7) % 6) * 0.08;
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sc, sc * 1.05, sc);
    dummy.updateMatrix();
    fTrunkInst.setMatrixAt(i, dummy.matrix);
    fCanopyInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.65 + ((i * 11) % 8) * 0.05;
    tint.setRGB(shade * 0.8, shade, shade * 0.85);
    fCanopyInst.setColorAt(i, tint);
  }
  fTrunkInst.computeBoundingSphere();
  fCanopyInst.computeBoundingSphere();
  scene.add(fTrunkInst, fCanopyInst);

  // Red survey ribbons / trail markers
  [-55, -65, -76, -84].forEach((mz, idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.35, 6), woodMat);
    post.position.set(idx % 2 === 0 ? 39.8 : 44.2, 0.675, mz);
    scene.add(post);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), redTapeMat);
    ribbon.position.set(idx % 2 === 0 ? 39.8 : 44.2, 1.24, mz);
    scene.add(ribbon);
  });

  // North Forest Boundary Gate — COMING SOON (permanently locked at z = -87.6)
  addGateBarrier(
    'beyond',
    'coming_soon',
    42.0,
    -87.6,
    6.4,
    0,
    23.0,
    61.0,
    -88.5,
    -87.4,
  );
  // Flanking fences along north forest boundary
  addBoxWall('forest-n-w', 23.0, 38.8, -88.0, -87.4, 2.5, fenceMeshMat);
  addBoxWall('forest-n-e', 45.2, 61.0, -88.0, -87.4, 2.5, fenceMeshMat);

  // =========================================================================
  // EXPANSION EVIDENCE & CASSETTE RECORDING PROPS
  // =========================================================================
  evidenceItems
    .filter((item) => item.location !== 'playground')
    .forEach((item) => {
      const evGroup = new THREE.Group();
      evGroup.position.set(item.position.x, item.position.y, item.position.z);

      if (item.id === 'ev-jimmy-belongings') {
        const pack = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.48, 0.24),
          foliageMat,
        );
        pack.rotation.z = 0.25;
        evGroup.add(pack);
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.14, 0.26),
          yellowClothMat,
        );
        trim.position.y = 0.1;
        trim.rotation.z = 0.25;
        evGroup.add(trim);
      } else {
        const sheet = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.025, 0.42),
          paperMat,
        );
        sheet.rotation.y = 0.32;
        evGroup.add(sheet);
        const stamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.032, 0.06),
          redTapeMat,
        );
        stamp.position.set(0.05, 0.01, 0.12);
        evGroup.add(stamp);
      }

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.29, 16),
        new THREE.MeshBasicMaterial({
          color: 0xe63946,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.46,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      evGroup.add(ring);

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

  recordings.forEach((rec) => {
    const recGroup = new THREE.Group();
    recGroup.position.set(rec.position.x, rec.position.y, rec.position.z);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.22), darkIronMat);
    recGroup.add(deck);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), paperMat);
    recGroup.add(label);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.04), redTapeMat);
    led.position.x = 0.1;
    recGroup.add(led);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.29, 16),
      new THREE.MeshBasicMaterial({
        color: 0xe63946,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.52,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    recGroup.add(ring);

    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.userData = { interactId: rec.id, interactKind: 'recording' };
    recGroup.add(proxy);
    interactableMeshes.push(proxy);

    scene.add(recGroup);
    recordingMeshes.set(rec.id, recGroup);
  });

  return {
    gateMeshes,
    shedLampLight,
    houseLampLight,
    recordingMeshes,
  };
}
