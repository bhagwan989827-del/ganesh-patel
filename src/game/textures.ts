import * as THREE from 'three';

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.85)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoadTexture(lanes: 3 | 4, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich asphalt base
  ctx.fillStyle = '#20242c';
  ctx.fillRect(0, 0, width, height);

  // Subtle aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const shade = 26 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks along lane centers
  const laneWidth = width / lanes;
  for (let l = 0; l < lanes; l++) {
    const cx = l * laneWidth + laneWidth * 0.5;
    const wear = ctx.createLinearGradient(cx - laneWidth * 0.3, 0, cx + laneWidth * 0.3, 0);
    wear.addColorStop(0, 'rgba(12,14,18,0)');
    wear.addColorStop(0.5, 'rgba(12,14,18,0.22)');
    wear.addColorStop(1, 'rgba(12,14,18,0)');
    ctx.fillStyle = wear;
    ctx.fillRect(cx - laneWidth * 0.3, 0, laneWidth * 0.6, height);
  }

  // Edge solid yellow/amber safety lines
  ctx.fillStyle = '#eab308';
  ctx.fillRect(10, 0, 7, height);
  ctx.fillRect(width - 17, 0, 7, height);

  // Inner white dashed lane dividers
  ctx.fillStyle = '#e2e8f0';
  for (let l = 1; l < lanes; l++) {
    const x = l * laneWidth - 3;
    for (let y = 16; y < height; y += 128) {
      ctx.fillRect(x, y, 6, 68);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGroundTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = accentHex;
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 2 + Math.random() * 6;
    const h = 2 + Math.random() * 6;
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 24);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFinishBannerTexture(levelId: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      const dark = ((x / sq) + (y / sq)) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, sq, sq);
    }
  }

  ctx.fillStyle = 'rgba(11, 13, 18, 0.86)';
  ctx.fillRect(96, 26, 320, 76);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(96, 26, 320, 76);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FINISH · LVL ${levelId}`, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarRoofDecalTexture(
  primary: string,
  secondary: string,
  livery: string,
  num?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  if (livery === 'stripe') {
    ctx.fillStyle = secondary;
    ctx.fillRect(102, 0, 22, 256);
    ctx.fillRect(132, 0, 22, 256);
  } else if (livery === 'two-tone') {
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, 256, 86);
  } else if (livery === 'police') {
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 72, 256, 112);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', 128, 112);
    if (num) {
      ctx.font = 'bold 28px monospace';
      ctx.fillText(num, 128, 152);
    }
  } else if (livery === 'racing-number') {
    ctx.fillStyle = secondary;
    ctx.fillRect(114, 0, 28, 256);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num || '01', 128, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
