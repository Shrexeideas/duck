import * as THREE from 'three';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface ProceduralTextureSet {
  mudAlbedo: THREE.CanvasTexture;
  mudBump: THREE.CanvasTexture;
  rustAlbedo: THREE.CanvasTexture;
  rustBump: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  concreteAlbedo: THREE.CanvasTexture;
  plasterAlbedo: THREE.CanvasTexture;
  chainLinkAlpha: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  evidencePaper: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const allTextures: THREE.Texture[] = [];

  const register = (tex: THREE.CanvasTexture, srgb: boolean, repeat = 1) => {
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    tex.needsUpdate = true;
    allTextures.push(tex);
    return tex;
  };

  // 1. Muddy & wet gravel ground
  const mudCanvas = document.createElement('canvas');
  mudCanvas.width = 512;
  mudCanvas.height = 512;
  const mCtx = mudCanvas.getContext('2d')!;
  const mudBumpCanvas = document.createElement('canvas');
  mudBumpCanvas.width = 512;
  mudBumpCanvas.height = 512;
  const mbCtx = mudBumpCanvas.getContext('2d')!;

  const rngMud = createRng(1042);
  mCtx.fillStyle = '#1b1d18';
  mCtx.fillRect(0, 0, 512, 512);
  mbCtx.fillStyle = '#707070';
  mbCtx.fillRect(0, 0, 512, 512);

  // Mud patches & damp pools
  for (let i = 0; i < 420; i++) {
    const x = rngMud() * 512;
    const y = rngMud() * 512;
    const r = 8 + rngMud() * 34;
    const dark = rngMud() > 0.45;
    mCtx.fillStyle = dark ? 'rgba(15, 16, 13, 0.36)' : 'rgba(42, 38, 30, 0.25)';
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();

    mbCtx.fillStyle = dark ? 'rgba(45, 45, 45, 0.35)' : 'rgba(165, 165, 165, 0.22)';
    mbCtx.beginPath();
    mbCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    mbCtx.fill();
  }

  // Scattered gravel & dead grass blades
  for (let i = 0; i < 2400; i++) {
    const x = rngMud() * 512;
    const y = rngMud() * 512;
    const s = 1 + rngMud() * 2.5;
    const shade = Math.floor(28 + rngMud() * 44);
    mCtx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 6})`;
    mCtx.fillRect(x, y, s, s);
    const bShade = Math.floor(110 + rngMud() * 120);
    mbCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
    mbCtx.fillRect(x, y, s, s);
  }

  const mudAlbedo = register(new THREE.CanvasTexture(mudCanvas), true, 14);
  const mudBump = register(new THREE.CanvasTexture(mudBumpCanvas), false, 14);

  // 2. Weathered rusted steel
  const rustCanvas = document.createElement('canvas');
  rustCanvas.width = 256;
  rustCanvas.height = 256;
  const rCtx = rustCanvas.getContext('2d')!;
  const rustBumpCanvas = document.createElement('canvas');
  rustBumpCanvas.width = 256;
  rustBumpCanvas.height = 256;
  const rbCtx = rustBumpCanvas.getContext('2d')!;

  const rngRust = createRng(8831);
  rCtx.fillStyle = '#3c4347';
  rCtx.fillRect(0, 0, 256, 256);
  rbCtx.fillStyle = '#909090';
  rbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 320; i++) {
    const x = rngRust() * 256;
    const y = rngRust() * 256;
    const w = 4 + rngRust() * 26;
    const h = 3 + rngRust() * 18;
    const rustTone = rngRust();
    rCtx.fillStyle =
      rustTone < 0.55
        ? 'rgba(92, 42, 22, 0.52)'
        : rustTone < 0.85
          ? 'rgba(128, 56, 24, 0.38)'
          : 'rgba(26, 30, 34, 0.45)';
    rCtx.fillRect(x, y, w, h);

    rbCtx.fillStyle =
      rustTone < 0.55 ? 'rgba(55, 55, 55, 0.45)' : 'rgba(195, 195, 195, 0.35)';
    rbCtx.fillRect(x, y, w, h);
  }

  const rustAlbedo = register(new THREE.CanvasTexture(rustCanvas), true, 2);
  const rustBump = register(new THREE.CanvasTexture(rustBumpCanvas), false, 2);

  // 3. Peeling weathered wood planks
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  const woodBumpCanvas = document.createElement('canvas');
  woodBumpCanvas.width = 256;
  woodBumpCanvas.height = 256;
  const wbCtx = woodBumpCanvas.getContext('2d')!;

  const rngWood = createRng(4419);
  wCtx.fillStyle = '#3d3328';
  wCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#888888';
  wbCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const v = Math.floor(42 + rngWood() * 28);
    wCtx.fillStyle = `rgb(${v + 14}, ${v + 4}, ${v - 8})`;
    wCtx.fillRect(0, y, 256, 2);
    const bv = Math.floor(90 + rngWood() * 75);
    wbCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    wbCtx.fillRect(0, y, 256, 2);
  }
  // Peeling paint streaks
  for (let i = 0; i < 45; i++) {
    const x = rngWood() * 256;
    const y = rngWood() * 256;
    wCtx.fillStyle = 'rgba(116, 122, 114, 0.25)';
    wCtx.fillRect(x, y, 18 + rngWood() * 44, 3 + rngWood() * 6);
  }

  const woodAlbedo = register(new THREE.CanvasTexture(woodCanvas), true, 2);
  const woodBump = register(new THREE.CanvasTexture(woodBumpCanvas), false, 2);

  // 4. Tree bark
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256;
  barkCanvas.height = 256;
  const bCtx = barkCanvas.getContext('2d')!;
  const rngBark = createRng(7721);
  bCtx.fillStyle = '#1e1915';
  bCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 3) {
    const c = Math.floor(20 + rngBark() * 28);
    bCtx.fillStyle = `rgb(${c + 6}, ${c + 2}, ${c - 2})`;
    bCtx.fillRect(x, 0, 3, 256);
  }
  const barkAlbedo = register(new THREE.CanvasTexture(barkCanvas), true, 2);

  // 5. Chain-link wire fence texture (alpha + metallic)
  const fenceCanvas = document.createElement('canvas');
  fenceCanvas.width = 128;
  fenceCanvas.height = 128;
  const fCtx = fenceCanvas.getContext('2d')!;
  fCtx.clearRect(0, 0, 128, 128);
  fCtx.strokeStyle = '#9aa4ad';
  fCtx.lineWidth = 4;
  for (let i = -128; i < 256; i += 32) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i + 128, 128);
    fCtx.stroke();

    fCtx.beginPath();
    fCtx.moveTo(i + 128, 0);
    fCtx.lineTo(i, 128);
    fCtx.stroke();
  }
  const chainLinkAlpha = register(new THREE.CanvasTexture(fenceCanvas), true, 6);
  chainLinkAlpha.repeat.set(10, 3);

  // 6. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.needsUpdate = true;
  allTextures.push(contactShadow);

  // 7. Evidence weathered paper
  const evCanvas = document.createElement('canvas');
  evCanvas.width = 256;
  evCanvas.height = 256;
  const eCtx = evCanvas.getContext('2d')!;
  eCtx.fillStyle = '#d4d0c5';
  eCtx.fillRect(0, 0, 256, 256);
  eCtx.fillStyle = '#181f26';
  eCtx.fillRect(18, 22, 220, 12);
  eCtx.fillStyle = '#ba181b';
  eCtx.fillRect(18, 46, 140, 8);
  eCtx.fillStyle = '#282a2c';
  for (let y = 74; y < 220; y += 18) {
    eCtx.fillRect(18, y, 160 + ((y * 13) % 55), 5);
  }
  const evidencePaper = register(new THREE.CanvasTexture(evCanvas), true, 1);

  // 8. Damp concrete & water-stained drainage walls
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 256;
  concCanvas.height = 256;
  const cCtx = concCanvas.getContext('2d')!;
  const rngConc = createRng(9931);
  cCtx.fillStyle = '#2d3134';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = rngConc() * 256;
    const y = rngConc() * 256;
    const w = 8 + rngConc() * 26;
    const h = 14 + rngConc() * 54;
    cCtx.fillStyle = rngConc() > 0.5 ? 'rgba(18, 22, 24, 0.32)' : 'rgba(64, 68, 62, 0.18)';
    cCtx.fillRect(x, y, w, h);
  }
  // Vertical damp streaks
  for (let i = 0; i < 24; i++) {
    const x = rngConc() * 256;
    cCtx.fillStyle = 'rgba(14, 18, 16, 0.35)';
    cCtx.fillRect(x, 0, 3 + rngConc() * 5, 256);
  }
  const concreteAlbedo = register(new THREE.CanvasTexture(concCanvas), true, 3);

  // 9. Aged stained house plaster
  const plastCanvas = document.createElement('canvas');
  plastCanvas.width = 256;
  plastCanvas.height = 256;
  const pCtx = plastCanvas.getContext('2d')!;
  const rngPlast = createRng(5513);
  pCtx.fillStyle = '#36342e';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = rngPlast() * 256;
    const y = rngPlast() * 256;
    pCtx.fillStyle =
      rngPlast() > 0.5 ? 'rgba(22, 20, 18, 0.28)' : 'rgba(84, 78, 66, 0.18)';
    pCtx.beginPath();
    pCtx.arc(x, y, 6 + rngPlast() * 24, 0, Math.PI * 2);
    pCtx.fill();
  }
  const plasterAlbedo = register(new THREE.CanvasTexture(plastCanvas), true, 2);

  return {
    mudAlbedo,
    mudBump,
    rustAlbedo,
    rustBump,
    woodAlbedo,
    woodBump,
    barkAlbedo,
    concreteAlbedo,
    plasterAlbedo,
    chainLinkAlpha,
    contactShadow,
    evidencePaper,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
