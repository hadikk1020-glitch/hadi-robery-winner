import * as THREE from 'three';
import { FloorTheme } from './types';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture(
  theme: FloorTheme,
  worldW: number,
  worldD: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  if (theme === 'museum') {
    // Luminous ivory cream & royal sapphire marble with golden diamond inlays
    const size = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const isLight = (x + y) % 2 === 0;
        ctx.fillStyle = isLight ? '#FAF1DD' : '#254E8A';
        ctx.fillRect(x * size, y * size, size, size);

        // Golden filigree inlay
        ctx.strokeStyle = isLight ? 'rgba(245, 158, 11, 0.55)' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * size + 8, y * size + 8, size - 16, size - 16);

        // Center diamond accent
        ctx.fillStyle = isLight ? '#F59E0B' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(x * size + 64, y * size + 46);
        ctx.lineTo(x * size + 82, y * size + 64);
        ctx.lineTo(x * size + 64, y * size + 82);
        ctx.lineTo(x * size + 46, y * size + 64);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (theme === 'bank') {
    // Rich emerald-jade & royal teal luxury tiles with gleaming gold frames
    ctx.fillStyle = '#0F4C45';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#157A6E' : '#1E4E79';
        ctx.fillRect(x * tile + 4, y * tile + 4, tile - 8, tile - 8);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 4;
        ctx.strokeRect(x * tile + 8, y * tile + 8, tile - 16, tile - 16);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.fillRect(x * tile + 48, y * tile + 48, 32, 32);
      }
    }
  } else if (theme === 'manor') {
    // Vibrant rose-terracotta, turquoise & sunlit cream Mediterranean mosaic pavers
    ctx.fillStyle = '#2B4C59';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const h = 512 / rows;
    const colors = ['#38BDF8', '#34D399', '#FBBF24', '#F472B6', '#A78BFA', '#60A5FA'];
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32;
      for (let c = -1; c < 9; c++) {
        const base = (r + c) % 2 === 0 ? '#3E7B8C' : '#336578';
        ctx.fillStyle = base;
        ctx.beginPath();
        ctx.roundRect(c * 64 + offset + 3, r * h + 3, 58, h - 6, 8);
        ctx.fill();
        ctx.strokeStyle = colors[(Math.abs(r * 3 + c * 5)) % colors.length];
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  } else if (theme === 'docks') {
    // Bright ocean-blue steel harbor deck with coral & sunny yellow cargo markings
    ctx.fillStyle = '#1E4068';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 === 0 ? '#285485' : '#214773';
        ctx.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      }
    }
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 492);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 460, 460);
  } else if (theme === 'subway') {
    // Radiant emerald, mint & golden glazed metro tiles
    ctx.fillStyle = '#0D5C4E';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 64;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#149A80' : '#0F766E';
        ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
      }
    }
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 492);
  } else if (theme === 'cruise') {
    // Sunlit honey-gold resort teak deck with sparkling turquoise ocean stripes
    ctx.fillStyle = '#B86E2E';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 32;
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = y % 2 === 0 ? '#D98A3C' : '#C77A30';
      ctx.fillRect(0, y * plankH + 2, 512, plankH - 3);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y * plankH);
      ctx.lineTo(512, y * plankH);
      ctx.stroke();
    }
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 488, 488);
  } else if (theme === 'pyramid') {
    // Radiant golden sandstone blocks with brilliant turquoise & coral pharaoh inlays
    ctx.fillStyle = '#D99B43';
    ctx.fillRect(0, 0, 512, 512);
    const size = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#F3C26B' : '#E2A84B';
        ctx.fillRect(x * size + 4, y * size + 4, size - 8, size - 8);
        ctx.strokeStyle = '#06B6D4';
        ctx.lineWidth = 5;
        ctx.strokeRect(x * size + 16, y * size + 16, size - 32, size - 32);
        ctx.fillStyle = '#EC4899';
        ctx.beginPath();
        ctx.arc(x * size + 64, y * size + 64, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme === 'ice') {
    // Shimmering crystal aqua, lavender & neon aurora marble
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#0EA5E9');
    grad.addColorStop(0.5, '#6366F1');
    grad.addColorStop(1, '#EC4899');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(224,242,254,0.28)' : 'rgba(255,255,255,0.14)';
        ctx.fillRect(x * tile + 4, y * tile + 4, tile - 8, tile - 8);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * tile + 4, y * tile + 4, tile - 8, tile - 8);
      }
    }
  } else if (theme === 'observatory') {
    // Royal violet-indigo celestial floor with radiant gold & cyan star rings
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 360);
    grad.addColorStop(0, '#4338CA');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 220, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 256, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 492);
  } else if (theme === 'techlab') {
    // Vibrant cobalt & electric cyan/magenta cyber-lab panels
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#274C77' : '#2D3A8C';
        ctx.fillRect(x * tile + 5, y * tile + 5, tile - 10, tile - 10);
        ctx.strokeStyle = (x + y) % 2 === 0 ? '#22D3EE' : '#F472B6';
        ctx.lineWidth = 4;
        ctx.strokeRect(x * tile + 7, y * tile + 7, tile - 14, tile - 14);
      }
    }
  } else {
    // Opulent royal purple, fuchsia & gold art-deco diamond penthouse floor
    ctx.fillStyle = '#311B5C';
    ctx.fillRect(0, 0, 512, 512);
    const step = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#4C2A85' : '#2B3A7A';
        ctx.fillRect(x * step, y * step, step, step);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x * step + step / 2, y * step + 10);
        ctx.lineTo(x * step + step - 10, y * step + step / 2);
        ctx.lineTo(x * step + step / 2, y * step + step - 10);
        ctx.lineTo(x * step + 10, y * step + step / 2);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
        ctx.fill();
      }
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, Math.max(1, worldW / 6.5), Math.max(1, worldD / 6.5));
}

export function createStripedShirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const stripes = 8;
  const h = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#141923' : '#F3F4F6';
    ctx.fillRect(0, i * h, 256, h);
  }
  return finalizeTexture(canvas, maxAnisotropy, 1, 1);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6, 10, 20, 0.52)');
  grad.addColorStop(0.55, 'rgba(6, 10, 20, 0.22)');
  grad.addColorStop(1, 'rgba(6, 10, 20, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAlertSpriteTexture(symbol: '?' | '!', bgHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 58, 44, 0, Math.PI * 2);
  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(50, 96);
  ctx.lineTo(78, 96);
  ctx.lineTo(64, 120);
  ctx.closePath();
  ctx.fillStyle = bgHex;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#D98A3C';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 6;
  for (let y = 0; y < 256; y += 64) {
    ctx.strokeRect(0, y, 256, 64);
  }
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(24, 48);
  ctx.lineTo(48, 24);
  ctx.lineTo(232, 208);
  ctx.lineTo(208, 232);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 22;
  ctx.strokeStyle = '#B45309';
  ctx.strokeRect(11, 11, 234, 234);

  return finalizeTexture(canvas, maxAnisotropy, 1, 1);
}
