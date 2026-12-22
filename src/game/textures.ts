import * as THREE from 'three';

export function createRoadTexture(
  roadHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base asphalt
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain (rich dark/mid variation, no noisy white specks)
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 78 : 22;
    const a = 0.05 + Math.random() * 0.06;
    ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
    ctx.fillRect(x, y, 3, 3);
  }

  // Slight tire track darkening
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(90, 0, 70, 512);
  ctx.fillRect(220, 0, 72, 512);
  ctx.fillRect(352, 0, 70, 512);

  // Crisp edge lines (white + yellow shoulder)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 0, 10, 512);
  ctx.fillRect(488, 0, 10, 512);

  // Dashed lane dividers for 3 lanes
  ctx.fillStyle = '#fde047';
  const laneXs = [171, 341];
  for (const lx of laneXs) {
    for (let y = 18; y < 512; y += 128) {
      ctx.fillRect(lx - 5, y, 10, 66);
    }
  }

  // Alternating red/white Bangladeshi curb hints on edges
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#dc2626' : '#f1f5f9';
    ctx.fillRect(0, y, 12, 64);
    ctx.fillRect(500, y, 12, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoadBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 14, 24, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 14, 24, 0.25)');
  grad.addColorStop(1, 'rgba(10, 14, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWarningRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Outer warning glow
  const grad = ctx.createRadialGradient(128, 128, 60, 128, 128, 124);
  grad.addColorStop(0, 'rgba(239, 68, 68, 0.14)');
  grad.addColorStop(0.75, 'rgba(239, 68, 68, 0.45)');
  grad.addColorStop(0.92, 'rgba(255, 40, 40, 0.92)');
  grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  // Sharp inner ring
  ctx.strokeStyle = '#ff2a2a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChargePadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 512);

  // Hazard stripes border
  ctx.fillStyle = '#18181b';
  for (let i = -256; i < 768; i += 44) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(28, i - 28);
    ctx.lineTo(28, i - 8);
    ctx.lineTo(0, i + 20);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(228, i);
    ctx.lineTo(256, i - 28);
    ctx.lineTo(256, i - 8);
    ctx.lineTo(228, i + 20);
    ctx.closePath();
    ctx.fill();
  }

  // Inner box
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 28, 184, 456);

  // Lightning bolt icon
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(146, 125);
  ctx.lineTo(90, 260);
  ctx.lineTo(132, 260);
  ctx.lineTo(106, 365);
  ctx.lineTo(170, 225);
  ctx.lineTo(128, 225);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('চার্জ জোন', 128, 430);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignboardTexture(
  text: string,
  bgHex: string,
  fgHex = '#ffffff',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  // Crisp ornamental border
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px "Hind Siliguri", sans-serif';
  ctx.fillText(text, 256, 66, 460);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBuildingFacadeTexture(
  baseHex: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle floor ledges
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 82, 256, 6);
  ctx.fillRect(0, 168, 256, 6);

  // Cartoon recessed windows with balconies
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 24 + col * 78;
      const wy = 20 + row * 84;
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx, wy, 50, 44);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(wx + 4, wy + 4, 20, 36);
      ctx.fillRect(wx + 26, wy + 4, 20, 36);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx - 4, wy + 44, 58, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTruckArtStripeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const stripes = ['#dc2626', '#facc15', '#0ea65c', '#2563eb', '#ec4899'];
  stripes.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, idx * 25.6, 512, 26);
  });
  // Decorative diamond motifs
  ctx.fillStyle = '#fffbeb';
  for (let x = 24; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x + 18, 64);
    ctx.lineTo(x, 94);
    ctx.lineTo(x - 18, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBdFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#006a4e';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#f42a41';
  ctx.beginPath();
  ctx.arc(114, 80, 48, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLicensePlateTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8f5e9';
  ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 102);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const parts = text.split('\n');
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText(parts[0] || 'ঢাকা মেট্রো-থ', 128, 38);
  ctx.font = 'bold 40px "Hind Siliguri", sans-serif';
  ctx.fillText(parts[1] || '১২-৩৪৫৬', 128, 80);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGoldCrownPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#f59e0b');
  grad.addColorStop(0.5, '#fde047');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle geometric diamond facets
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  for (let x = -64; x < 576; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 96, 128);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Crown emblem on left
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(78, 122);
  ctx.lineTo(68, 62);
  ctx.lineTo(106, 92);
  ctx.lineTo(132, 46);
  ctx.lineTo(158, 92);
  ctx.lineTo(196, 62);
  ctx.lineTo(186, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // "বাংলার সোনার অটো" text
  ctx.fillStyle = '#451a03';
  ctx.textAlign = 'left';
  ctx.font = 'bold 46px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলার', 222, 84);
  ctx.fillText('সোনার অটো', 222, 136);
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('⚡ EASY BIKE · BD', 222, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFireSidePanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 512, 256);

  // Blazing orange-red-yellow flame streaks
  const drawFlame = (yBase: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x + 28, yBase - height * (0.55 + Math.sin(x * 0.05) * 0.45));
      ctx.lineTo(x + 64, yBase - height * 0.15);
    }
    ctx.lineTo(512, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
  };
  drawFlame(210, 155, '#dc2626');
  drawFlame(226, 118, '#f97316');
  drawFlame(242, 74, '#fde047');

  // Sharp upper diagonal flame accents
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(300, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 110);
  ctx.lineTo(390, 48);
  ctx.closePath();
  ctx.fill();

  // "আগুন FIRE EDITION" badge
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 8;
  ctx.font = 'bold 74px "Hind Siliguri", sans-serif';
  ctx.strokeText('আগুন', 238, 124);
  ctx.fillStyle = '#fef08a';
  ctx.fillText('আগুন', 238, 124);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.fillText('FIRE EDITION', 238, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGarageFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.68, '#1e293b');
  grad.addColorStop(0.84, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Glowing concentric rings
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 214, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(14, 166, 92, 0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 186, 0, Math.PI * 2);
  ctx.stroke();

  // Radial tech ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90);
    ctx.lineTo(256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

