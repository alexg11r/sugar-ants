import { ANT_TYPES, OUTPOST_QUOTAS, QUEEN_AURA_RADIUS } from './ants';
import { isTouchPrimaryDevice } from './device';
import { AcidGlobule, Ant, AntSkinId, AntTypeId, ArtResonanceWave, CellType, FloatingText, PheromoneBeacon, QuantumRift, ScentPoint, SeismicWave, SonarPulse, TapRipple, TrailStyleId } from './types';
import { World } from './world';
import { ParticleSystem } from './particles';

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface AimPreview {
  fromX: number;
  fromY: number;
  angle: number;
  color: string;
}

/** Default background hex used for menu & initial CSS theme */
export const UNEXPLORED_BG_HEX = '#0b1d13';

interface SkinTypePalette {
  body: [number, number, number];
  gaster: string;
  accent: string;
  trim: string;
  glow: string;
  eyePrimary: string;
  eyeSecondary: string;
}

/** Distinct per-ant-type color palettes for the Alien Swarm skin (every ant class is instantly recognizable!) */
const ALIEN_SKIN_PALETTES: Record<AntTypeId, SkinTypePalette> = {
  worker: {
    body: [158, 224, 52],
    gaster: '#2f3d0e',
    accent: '#f0ff5c',
    trim: '#a8e838',
    glow: 'rgba(165, 232, 62, 0.13)',
    eyePrimary: '#ffae2b',
    eyeSecondary: '#e8ff54'
  },
  warrior: {
    body: [255, 62, 54],
    gaster: '#4a0f14',
    accent: '#ffae38',
    trim: '#ff425e',
    glow: 'rgba(255, 58, 48, 0.14)',
    eyePrimary: '#ffd845',
    eyeSecondary: '#ff3b5c'
  },
  scout: {
    body: [48, 152, 255],
    gaster: '#0a1f47',
    accent: '#6be4ff',
    trim: '#3a9eff',
    glow: 'rgba(56, 168, 255, 0.14)',
    eyePrimary: '#ffffff',
    eyeSecondary: '#54d8ff'
  },
  queen: {
    body: [232, 72, 255],
    gaster: '#430e4f',
    accent: '#ffe26a',
    trim: '#ff52d8',
    glow: 'rgba(232, 72, 255, 0.15)',
    eyePrimary: '#ffe866',
    eyeSecondary: '#ff47b8'
  },
  compass: {
    body: [255, 212, 68],
    gaster: '#4a350a',
    accent: '#fff5a8',
    trim: '#ffba38',
    glow: 'rgba(255, 214, 72, 0.15)',
    eyePrimary: '#ffffff',
    eyeSecondary: '#ff9d2e'
  },
  phantom: {
    body: [152, 112, 255],
    gaster: '#1f124a',
    accent: '#6ef7ff',
    trim: '#b882ff',
    glow: 'rgba(130, 125, 255, 0.15)',
    eyePrimary: '#6ef7ff',
    eyeSecondary: '#e08cff'
  },
  brood: {
    body: [255, 122, 206],
    gaster: '#3e1638',
    accent: '#ffb8eb',
    trim: '#ff6bc9',
    glow: 'rgba(255, 118, 205, 0.12)',
    eyePrimary: '#ffe878',
    eyeSecondary: '#ff66c4'
  },
  beetle: {
    body: [255, 92, 36],
    gaster: '#59160a',
    accent: '#ffe866',
    trim: '#ff5e2b',
    glow: 'rgba(255, 98, 36, 0.18)',
    eyePrimary: '#fff6a8',
    eyeSecondary: '#ff451a'
  }
};

/** Distinct per-ant-type color palettes for the Cosmic Fleet skin (high-contrast sci-fi hull classes!) */
const COSMIC_SKIN_PALETTES: Record<AntTypeId, SkinTypePalette> = {
  worker: {
    body: [56, 236, 152],
    gaster: '#0e2d24',
    accent: '#5effb4',
    trim: '#2ed98a',
    glow: 'rgba(56, 236, 152, 0.13)',
    eyePrimary: '#78ffc4',
    eyeSecondary: '#d6ffea'
  },
  warrior: {
    body: [255, 96, 56],
    gaster: '#3a1314',
    accent: '#ffcf52',
    trim: '#ff5c38',
    glow: 'rgba(255, 92, 52, 0.15)',
    eyePrimary: '#ffdd66',
    eyeSecondary: '#ff5e3a'
  },
  scout: {
    body: [64, 224, 255],
    gaster: '#0c233c',
    accent: '#82f5ff',
    trim: '#38c8ff',
    glow: 'rgba(64, 224, 255, 0.14)',
    eyePrimary: '#9ef8ff',
    eyeSecondary: '#ffffff'
  },
  queen: {
    body: [228, 102, 255],
    gaster: '#2a1044',
    accent: '#ffe478',
    trim: '#e472ff',
    glow: 'rgba(228, 102, 255, 0.15)',
    eyePrimary: '#ffe87c',
    eyeSecondary: '#f09cff'
  },
  compass: {
    body: [255, 224, 96],
    gaster: '#382b0c',
    accent: '#fff7bd',
    trim: '#ffd04d',
    glow: 'rgba(255, 224, 96, 0.15)',
    eyePrimary: '#ffffff',
    eyeSecondary: '#ffe066'
  },
  phantom: {
    body: [176, 134, 255],
    gaster: '#16113a',
    accent: '#78f6ff',
    trim: '#c490ff',
    glow: 'rgba(155, 140, 255, 0.15)',
    eyePrimary: '#80f8ff',
    eyeSecondary: '#d8a6ff'
  },
  brood: {
    body: [255, 136, 226],
    gaster: '#311338',
    accent: '#ffc2f0',
    trim: '#ff82dc',
    glow: 'rgba(255, 136, 226, 0.12)',
    eyePrimary: '#ffd6f5',
    eyeSecondary: '#ffffff'
  },
  beetle: {
    body: [255, 114, 48],
    gaster: '#42160c',
    accent: '#fff080',
    trim: '#ff7038',
    glow: 'rgba(255, 114, 48, 0.18)',
    eyePrimary: '#fff6b8',
    eyeSecondary: '#ff6629'
  }
};

/** Shared detailed articulated ant renderer (supports Classic, Cyber, Royal, Alien & Cosmic skins with unique per-ant palettes + spectral clones!) */
export function drawDetailedAnt(
  ctx: CanvasRenderingContext2D,
  type: AntTypeId,
  sx: number,
  sy: number,
  angle: number,
  legPhase: number,
  biteFlash: number,
  zoom: number,
  skin: AntSkinId = 'classic',
  colorOverride?: [number, number, number],
  evolved = false,
  isClone = false
) {
  const cfg = ANT_TYPES[type];
  // Scale smoothly up to 28x close-up zoom while staying crisp and proportional to individual pixel blocks!
  const zoomScale = zoom <= 8 ? zoom * 0.62 : 4.96 + (zoom - 8) * 0.24;
  const cloneScale = isClone ? 0.84 : 1;
  const s = Math.max(1.8, zoomScale) * cfg.scale * (evolved ? 1.12 : 1) * cloneScale;

  const skinPal: SkinTypePalette | null =
    !colorOverride && skin === 'alien'
      ? ALIEN_SKIN_PALETTES[type]
      : !colorOverride && skin === 'cosmic'
        ? COSMIC_SKIN_PALETTES[type]
        : !colorOverride && skin === 'royal'
          ? {
              body:
                type === 'warrior'
                  ? [255, 138, 52]
                  : type === 'scout'
                    ? [255, 224, 96]
                    : type === 'queen'
                      ? [255, 118, 178]
                      : type === 'phantom'
                        ? [255, 214, 140]
                        : [242, 188, 72],
              gaster: '#3a2208',
              accent: '#fff2b0',
              trim: '#ffc84d',
              glow: 'rgba(255, 204, 88, 0.16)',
              eyePrimary: '#fff6c2',
              eyeSecondary: '#ff9d38'
            }
          : !colorOverride && skin === 'cyber'
            ? {
                body:
                  type === 'warrior'
                    ? [255, 86, 178]
                    : type === 'scout'
                      ? [84, 248, 255]
                      : type === 'queen'
                        ? [206, 118, 255]
                        : type === 'phantom'
                          ? [140, 255, 232]
                          : [108, 246, 212],
                gaster: '#0a192c',
                accent: '#9cfaff',
                trim: '#4ef2ff',
                glow: 'rgba(92, 245, 255, 0.17)',
                eyePrimary: '#ffffff',
                eyeSecondary: '#6bf6ff'
              }
            : null;

  let baseRgb: [number, number, number] =
    colorOverride || (skinPal ? skinPal.body : evolved && type === 'worker' ? [115, 255, 165] : cfg.rgb);
  if (isClone && type === 'warrior') {
    // Distinct spectral molten-cyan/amber skin for Evolved Warrior clones!
    baseRgb = skin === 'alien' ? [255, 152, 72] : skin === 'cosmic' ? [110, 245, 220] : [130, 224, 255];
  }
  const [r, g, b] = baseRgb;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);
  if (isClone) ctx.globalAlpha = 0.86;

  // Distinct fiery armored Exploding Beetle silhouette (Queen Evolution 5% spawn!)
  if (type === 'beetle') {
    const pulse = 0.72 + 0.28 * Math.sin(legPhase * 1.4);
    ctx.fillStyle = skinPal ? skinPal.glow : `rgba(255, 110, 40, ${0.32 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, s * 3.1, 0, Math.PI * 2);
    ctx.fill();

    // 6 stubby legs
    ctx.strokeStyle = skinPal ? skinPal.trim : 'rgba(255, 155, 90, 0.9)';
    ctx.lineWidth = Math.max(1.0, s * 0.28);
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      const lx = i * 0.75 * s;
      const sw = Math.sin(legPhase + i * 1.6) * 0.35 * s;
      ctx.moveTo(lx, -0.7 * s);
      ctx.lineTo(lx + sw, -1.75 * s);
      ctx.moveTo(lx, 0.7 * s);
      ctx.lineTo(lx - sw, 1.75 * s);
    }
    ctx.stroke();

    // Round explosive carapace
    ctx.fillStyle = skinPal ? skinPal.gaster : '#c8261a';
    ctx.beginPath();
    ctx.ellipse(-0.15 * s, 0, 1.65 * s, 1.28 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing molten fissure down the shell
    ctx.strokeStyle = skinPal ? skinPal.accent : `rgba(255, 232, 110, ${pulse})`;
    ctx.lineWidth = Math.max(1.2, s * 0.34);
    ctx.beginPath();
    ctx.moveTo(-1.5 * s, 0);
    ctx.lineTo(0.85 * s, 0);
    ctx.stroke();
    // Glowing head & core
    ctx.fillStyle = skinPal ? skinPal.trim : '#ff9848';
    ctx.beginPath();
    ctx.arc(1.35 * s, 0, 0.65 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9cc';
    ctx.beginPath();
    ctx.arc(-0.25 * s, 0, 0.42 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Calm, restrained aura circle ONLY on Evolved ants (non-evolved ants stay crisp with zero bright halo!)
  if (isClone && type === 'warrior') {
    ctx.strokeStyle = skin === 'alien' ? 'rgba(255, 168, 82, 0.48)' : 'rgba(130, 232, 255, 0.48)';
    ctx.lineWidth = Math.max(0.85, s * 0.2);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, s * 2.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (evolved) {
    const pulse = 0.85 + 0.15 * Math.sin(legPhase * 0.9);
    ctx.fillStyle = skinPal
      ? skinPal.glow
      : type === 'phantom'
        ? `rgba(110, 245, 255, ${0.12 * pulse})`
        : `rgba(${r}, ${g}, ${b}, 0.11)`;
    ctx.beginPath();
    ctx.arc(0, 0, s * 3.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinPal
      ? skinPal.accent
      : type === 'phantom'
        ? `rgba(150, 245, 255, ${0.46 * pulse})`
        : `rgba(255, 228, 128, 0.42)`;
    ctx.globalAlpha = (isClone ? 0.86 : 1) * 0.65;
    ctx.lineWidth = Math.max(0.85, s * 0.18);
    ctx.beginPath();
    ctx.arc(0, 0, s * 2.95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = isClone ? 0.86 : 1;
  }

  // Distinct skin silhouettes (no noisy glow disc — crisp readable shapes even zoomed out!)
  if (skin === 'cosmic' && skinPal) {
    const zBoost = zoom < 3.6 ? 1 + (3.6 - zoom) * 0.2 : 1;
    // Crisp thin orbital arc for Cosmic hull identity
    ctx.strokeStyle = skinPal.accent;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = Math.max(0.9, s * 0.22 * zBoost);
    ctx.beginPath();
    ctx.arc(0, 0, s * 2.65 * zBoost, legPhase * 0.35, legPhase * 0.35 + Math.PI * 0.95);
    ctx.stroke();
    // Sleek plasma thruster flame behind cosmic starship-ant
    ctx.fillStyle = skinPal.accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-2.3 * s, -0.62 * s * zBoost);
    ctx.lineTo((-4.8 - 0.7 * Math.sin(legPhase * 1.6)) * s * zBoost, 0);
    ctx.lineTo(-2.3 * s, 0.62 * s * zBoost);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-2.3 * s, -0.26 * s * zBoost);
    ctx.lineTo(-3.6 * s * zBoost, 0);
    ctx.lineTo(-2.3 * s, 0.26 * s * zBoost);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = isClone ? 0.86 : 1;
  } else if (skin === 'alien' && skinPal) {
    const zBoost = zoom < 3.6 ? 1 + (3.6 - zoom) * 0.2 : 1;
    // Distinct per-class xenomorph silhouette: Scouts get sleek long swept dart-wings; Workers get chunky serrated chitin plates!
    ctx.strokeStyle = skinPal.accent;
    ctx.lineWidth = Math.max(1.0, s * 0.26 * zBoost);
    if (type === 'scout') {
      // Swept razor-fin dart wings unmistakably distinct from Alien Worker!
      ctx.fillStyle = 'rgba(56, 178, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(1.2 * s, 0);
      ctx.lineTo(-2.8 * s * zBoost, -2.5 * s * zBoost);
      ctx.lineTo(-1.4 * s * zBoost, 0);
      ctx.lineTo(-2.8 * s * zBoost, 2.5 * s * zBoost);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0.7 * s, 0);
      ctx.lineTo(-1.2 * s, -2.1 * s * zBoost);
      ctx.moveTo(0.7 * s, 0);
      ctx.lineTo(-1.2 * s, 2.1 * s * zBoost);
      ctx.moveTo(-0.8 * s, 0);
      ctx.lineTo(-2.7 * s * zBoost, -1.55 * s * zBoost);
      ctx.moveTo(-0.8 * s, 0);
      ctx.lineTo(-2.7 * s * zBoost, 1.55 * s * zBoost);
      ctx.stroke();
    }
    // Subtle bioluminescent bio-spore trail dots behind the alien ant
    ctx.fillStyle = skinPal.accent;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(-3.2 * s * zBoost, Math.sin(legPhase) * 0.45 * s, Math.max(0.95, s * 0.36 * zBoost), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = isClone ? 0.86 : 1;
  }

  // 0. Soft realistic ground contact shadow under the ant (anchors the ant organically onto cavern rock!)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-0.35 * s, 0.38 * s, 2.85 * s, 1.42 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1. Six realistic 3-segment articulated legs (dark shadow pass + thick femur + tapered tibia & tarsus claw!)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const legAnchors = [-0.52 * s, 0.14 * s, 0.74 * s];
  const femurAngles = [2.36, 1.58, 0.86];
  const tibiaBends = [0.5, 0.24, -0.34];
  const femurLen = (type === 'scout' ? 1.38 : 1.08) * s;
  const tibiaLen = (type === 'scout' ? 1.44 : 1.06) * s;

  const drawLegsPass = (strokeColor: string, femurW: number, tibiaW: number, yOff: number) => {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = femurW;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const tripod = i === 1 ? Math.PI : 0;
      const swingL = Math.sin(legPhase + tripod) * 0.25;
      const swingR = Math.sin(legPhase + tripod + Math.PI) * 0.25;
      const ax = legAnchors[i];
      const faL = -femurAngles[i] + swingL;
      const kxL = ax + Math.cos(faL) * femurLen;
      const kyL = -0.32 * s + Math.sin(faL) * femurLen + yOff;
      ctx.moveTo(ax, -0.32 * s + yOff);
      ctx.lineTo(kxL, kyL);

      const faR = femurAngles[i] - swingR;
      const kxR = ax + Math.cos(faR) * femurLen;
      const kyR = 0.32 * s + Math.sin(faR) * femurLen + yOff;
      ctx.moveTo(ax, 0.32 * s + yOff);
      ctx.lineTo(kxR, kyR);
    }
    ctx.stroke();

    ctx.lineWidth = tibiaW;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const tripod = i === 1 ? Math.PI : 0;
      const swingL = Math.sin(legPhase + tripod) * 0.25;
      const swingR = Math.sin(legPhase + tripod + Math.PI) * 0.25;
      const ax = legAnchors[i];
      const faL = -femurAngles[i] + swingL;
      const kxL = ax + Math.cos(faL) * femurLen;
      const kyL = -0.32 * s + Math.sin(faL) * femurLen + yOff;
      const taL = faL - tibiaBends[i];
      const fxL = kxL + Math.cos(taL) * tibiaLen;
      const fyL = kyL + Math.sin(taL) * tibiaLen;
      ctx.moveTo(kxL, kyL);
      ctx.lineTo(fxL, fyL);

      const faR = femurAngles[i] - swingR;
      const kxR = ax + Math.cos(faR) * femurLen;
      const kyR = 0.32 * s + Math.sin(faR) * femurLen + yOff;
      const taR = faR + tibiaBends[i];
      const fxR = kxR + Math.cos(taR) * tibiaLen;
      const fyR = kyR + Math.sin(taR) * tibiaLen;
      ctx.moveTo(kxR, kyR);
      ctx.lineTo(fxR, fyR);
    }
    ctx.stroke();
  };

  drawLegsPass('rgba(4, 6, 10, 0.55)', Math.max(1.25, s * 0.34), Math.max(0.9, s * 0.22), 0.22 * s);
  drawLegsPass(
    `rgba(${Math.round(r * 0.78)}, ${Math.round(g * 0.78)}, ${Math.round(b * 0.78)}, 0.96)`,
    Math.max(1.05, s * 0.28),
    Math.max(0.75, s * 0.17),
    0
  );

  // 2. Sculpted 3D Segmented Gaster (abdomen) with organic chitin volume gradient & specular highlight!
  const abdRx = (type === 'queen' ? 2.08 : type === 'scout' ? 1.24 : skin === 'alien' ? 1.74 : 1.52) * s;
  const abdRy = (type === 'queen' ? 1.38 : type === 'scout' ? 0.7 : skin === 'alien' ? 0.88 : 0.98) * s;
  const abdX = (type === 'queen' ? -2.06 : skin === 'alien' ? -1.94 : -1.78) * s;

  if (skinPal) {
    ctx.fillStyle = skinPal.gaster;
  } else {
    const abdGrad = ctx.createRadialGradient(
      abdX + abdRx * 0.22,
      -abdRy * 0.32,
      abdRy * 0.12,
      abdX,
      0,
      abdRx * 1.12
    );
    abdGrad.addColorStop(0, `rgb(${Math.min(255, Math.round(r * 0.96 + 24))}, ${Math.min(255, Math.round(g * 0.96 + 24))}, ${Math.min(255, Math.round(b * 0.96 + 24))})`);
    abdGrad.addColorStop(0.55, `rgb(${Math.round(r * 0.58)}, ${Math.round(g * 0.58)}, ${Math.round(b * 0.58)})`);
    abdGrad.addColorStop(1, `rgb(${Math.round(r * 0.22)}, ${Math.round(g * 0.22)}, ${Math.round(b * 0.24)})`);
    ctx.fillStyle = abdGrad;
  }
  ctx.beginPath();
  ctx.ellipse(abdX, 0, abdRx, abdRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark exoskeleton outline around gaster for razor-sharp silhouette readability
  ctx.strokeStyle = 'rgba(6, 8, 12, 0.72)';
  ctx.lineWidth = Math.max(0.75, s * 0.16);
  ctx.stroke();

  // Creepy xenomorph dorsal spines & tail stinger on Alien skin (per-class accent colors!)
  if (skin === 'alien') {
    ctx.strokeStyle = skinPal ? skinPal.trim : '#ff3b6b';
    ctx.lineWidth = Math.max(0.9, s * 0.24);
    ctx.beginPath();
    for (const frac of [-0.45, -0.05, 0.35]) {
      const bx = abdX + frac * abdRx;
      ctx.moveTo(bx, -abdRy * 0.72);
      ctx.lineTo(bx - 0.52 * s, -abdRy * 1.42);
      ctx.moveTo(bx, abdRy * 0.72);
      ctx.lineTo(bx - 0.52 * s, abdRy * 1.42);
    }
    // Tail barb
    ctx.moveTo(abdX - abdRx, 0);
    ctx.lineTo(abdX - abdRx - 0.85 * s, 0);
    ctx.stroke();
  }

  // Sleek swept energy-fins & glowing starlight rings on Cosmic skin (per-class hull colors!)
  if (skin === 'cosmic') {
    ctx.strokeStyle = skinPal ? skinPal.accent : '#7cf5ff';
    ctx.lineWidth = Math.max(1.0, s * 0.22);
    ctx.beginPath();
    ctx.moveTo(abdX + 0.4 * abdRx, -abdRy * 0.85);
    ctx.lineTo(abdX - 0.9 * abdRx, -abdRy * 1.55);
    ctx.lineTo(abdX - 0.5 * abdRx, -abdRy * 0.6);
    ctx.moveTo(abdX + 0.4 * abdRx, abdRy * 0.85);
    ctx.lineTo(abdX - 0.9 * abdRx, abdRy * 1.55);
    ctx.lineTo(abdX - 0.5 * abdRx, abdRy * 0.6);
    ctx.stroke();
  }

  // Curved anatomical tergite chitin bands on abdomen (dark groove + subtle rim highlight!)
  if (s >= 2.0 || skin !== 'classic') {
    ctx.strokeStyle = 'rgba(8, 10, 14, 0.58)';
    ctx.lineWidth = Math.max(0.85, s * 0.2);
    ctx.beginPath();
    for (const frac of [-0.36, 0.02, 0.38]) {
      const bx = abdX + frac * abdRx;
      const halfH = Math.sqrt(Math.max(0.05, 1 - frac * frac)) * abdRy * 0.92;
      ctx.moveTo(bx - 0.14 * s, -halfH);
      ctx.quadraticCurveTo(bx + 0.18 * s, 0, bx - 0.14 * s, halfH);
    }
    ctx.stroke();

    ctx.strokeStyle =
      skinPal
        ? skinPal.accent
        : skin === 'cyber'
          ? '#70ffff'
          : skin === 'royal'
            ? '#ffd966'
            : `rgba(${Math.min(255, r + 48)}, ${Math.min(255, g + 48)}, ${Math.min(255, b + 48)}, 0.42)`;
    ctx.lineWidth = Math.max(0.6, s * 0.14);
    ctx.beginPath();
    for (const frac of [-0.36, 0.02, 0.38]) {
      const bx = abdX + frac * abdRx + 0.12 * s;
      const halfH = Math.sqrt(Math.max(0.05, 1 - frac * frac)) * abdRy * 0.84;
      ctx.moveTo(bx - 0.1 * s, -halfH);
      ctx.quadraticCurveTo(bx + 0.16 * s, 0, bx - 0.1 * s, halfH);
    }
    ctx.stroke();
  }

  // Skin-specific armor outline on abdomen
  if (skin === 'cyber' || skin === 'royal' || skin === 'cosmic') {
    ctx.strokeStyle =
      skin === 'cosmic' && skinPal
        ? skinPal.trim
        : skin === 'cyber'
          ? 'rgba(112, 255, 255, 0.75)'
          : 'rgba(255, 217, 102, 0.85)';
    ctx.lineWidth = Math.max(0.9, s * 0.22);
    ctx.beginPath();
    ctx.ellipse(abdX, 0, abdRx * 1.04, abdRy * 1.04, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Glossy dorsal chitin reflection on abdomen
  ctx.fillStyle = type === 'queen' ? 'rgba(255, 232, 255, 0.46)' : 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.ellipse(abdX + 0.18 * abdRx, -abdRy * 0.34, abdRx * 0.5, abdRy * 0.2, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // 3. Articulated Petiole (narrow ant waist)
  ctx.fillStyle = `rgb(${Math.round(r * 0.52)}, ${Math.round(g * 0.52)}, ${Math.round(b * 0.52)})`;
  ctx.beginPath();
  ctx.ellipse(-0.66 * s, 0, 0.36 * s, 0.26 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Sculpted 2-part 3D Thorax (pronotum + mesonotum with volume gradient!)
  const thxGrad = ctx.createRadialGradient(0.32 * s, -0.24 * s, 0.1 * s, 0.2 * s, 0, 1.05 * s);
  thxGrad.addColorStop(0, `rgb(${Math.min(255, r + 42)}, ${Math.min(255, g + 42)}, ${Math.min(255, b + 42)})`);
  thxGrad.addColorStop(0.65, `rgb(${Math.round(r * 0.82)}, ${Math.round(g * 0.82)}, ${Math.round(b * 0.82)})`);
  thxGrad.addColorStop(1, `rgb(${Math.round(r * 0.38)}, ${Math.round(g * 0.38)}, ${Math.round(b * 0.4)})`);
  ctx.fillStyle = thxGrad;
  ctx.beginPath();
  ctx.ellipse(0.2 * s, 0, 0.94 * s, 0.62 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 8, 12, 0.68)';
  ctx.lineWidth = Math.max(0.65, s * 0.14);
  ctx.stroke();

  // Subtle dorsal specular line on thorax
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0.32 * s, -0.22 * s, 0.48 * s, 0.14 * s, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Queen royal crest or Compass golden beacon on thorax
  if (type === 'queen') {
    ctx.fillStyle = '#ffe580';
    ctx.beginPath();
    ctx.arc(0.22 * s, 0, 0.34 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'compass') {
    ctx.fillStyle = '#fff6c4';
    ctx.beginPath();
    ctx.moveTo(0.85 * s, 0);
    ctx.lineTo(0.15 * s, -0.4 * s);
    ctx.lineTo(-0.4 * s, 0);
    ctx.lineTo(0.15 * s, 0.4 * s);
    ctx.closePath();
    ctx.fill();
  }

  // 5. 3D Sculpted Head with realistic gradient & glossy compound eyes!
  const headRx = (type === 'warrior' ? 1.08 : 0.8) * s;
  const headRy = (type === 'warrior' ? 0.96 : 0.7) * s;
  const headX = 1.44 * s;
  const headGrad = ctx.createRadialGradient(headX + 0.18 * headRx, -0.28 * headRy, 0.1 * s, headX, 0, headRx * 1.15);
  headGrad.addColorStop(0, `rgb(${Math.min(255, r + 76)}, ${Math.min(255, g + 76)}, ${Math.min(255, b + 76)})`);
  headGrad.addColorStop(0.62, `rgb(${Math.min(255, r + 32)}, ${Math.min(255, g + 32)}, ${Math.min(255, b + 32)})`);
  headGrad.addColorStop(1, `rgb(${Math.round(r * 0.48)}, ${Math.round(g * 0.48)}, ${Math.round(b * 0.5)})`);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(headX, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 8, 12, 0.68)';
  ctx.lineWidth = Math.max(0.65, s * 0.14);
  ctx.stroke();

  // Compound eyes (4 glowing per-class eyes on Alien skin, per-class glowing visor on Cosmic, glassy faceted eyes on Classic!)
  if (skin === 'alien') {
    const eyeR = Math.max(0.75, 0.25 * s);
    ctx.fillStyle = skinPal ? skinPal.eyePrimary : '#ff2a5f';
    ctx.beginPath();
    ctx.arc(headX + 0.28 * headRx, -0.52 * headRy, eyeR, 0, Math.PI * 2);
    ctx.arc(headX + 0.28 * headRx, 0.52 * headRy, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinPal ? skinPal.eyeSecondary : '#c8ff3d';
    ctx.beginPath();
    ctx.arc(headX - 0.16 * headRx, -0.34 * headRy, eyeR * 0.72, 0, Math.PI * 2);
    ctx.arc(headX - 0.16 * headRx, 0.34 * headRy, eyeR * 0.72, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'cosmic') {
    ctx.strokeStyle = skinPal ? skinPal.eyePrimary : '#70ffff';
    ctx.lineWidth = Math.max(1.1, 0.34 * s);
    ctx.beginPath();
    ctx.arc(headX + 0.12 * headRx, 0, headRy * 0.72, -0.95, 0.95);
    ctx.stroke();
  } else {
    ctx.fillStyle = skin === 'cyber' ? '#00ffff' : skin === 'royal' ? '#ffe066' : '#090d0b';
    const eyeR = Math.max(0.75, (skin === 'cyber' ? 0.28 : 0.24) * s);
    ctx.beginPath();
    ctx.ellipse(headX + 0.22 * headRx, -0.54 * headRy, eyeR * 1.15, eyeR * 0.85, 0.2, 0, Math.PI * 2);
    ctx.ellipse(headX + 0.22 * headRx, 0.54 * headRy, eyeR * 1.15, eyeR * 0.85, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Tiny glossy catchlight glint on each compound eye!
    if (s >= 2.2) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      const glintR = Math.max(0.35, eyeR * 0.34);
      ctx.beginPath();
      ctx.arc(headX + 0.28 * headRx, -0.57 * headRy, glintR, 0, Math.PI * 2);
      ctx.arc(headX + 0.28 * headRx, 0.51 * headRy, glintR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Phase Ant quantum core diamond on thorax
  if (type === 'phantom') {
    ctx.fillStyle = '#d9b3ff';
    ctx.beginPath();
    ctx.moveTo(0.8 * s, 0);
    ctx.lineTo(0.18 * s, -0.45 * s);
    ctx.lineTo(-0.35 * s, 0);
    ctx.lineTo(0.18 * s, 0.45 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Royal skin tiny crown crest on thorax
  if (skin === 'royal' && type !== 'queen') {
    ctx.fillStyle = '#ffd966';
    ctx.beginPath();
    ctx.moveTo(0.6 * s, 0);
    ctx.lineTo(0.05 * s, -0.36 * s);
    ctx.lineTo(-0.25 * s, 0);
    ctx.lineTo(0.05 * s, 0.36 * s);
    ctx.closePath();
    ctx.fill();
  }

  // 6. Curved Mandibles (animated snap when biting! Per-class accent fangs/plasma blades!)
  const openAmt = biteFlash > 0 ? 0.1 : 0.42;
  const mandLen = (type === 'warrior' ? 1.55 : skin === 'alien' ? 1.38 : evolved ? 1.15 : 0.82) * s;
  ctx.strokeStyle =
    skinPal
      ? skinPal.accent
      : isClone
        ? '#ffd890'
        : type === 'warrior' || evolved
          ? '#ffd859'
          : '#e8fff2';
  ctx.lineWidth = Math.max(1.1, (type === 'warrior' ? 0.44 : evolved ? 0.34 : 0.26) * s);

  const mBaseX = headX + headRx * 0.72;
  ctx.beginPath();
  ctx.moveTo(mBaseX, -0.34 * s);
  ctx.quadraticCurveTo(
    mBaseX + mandLen * 0.75,
    -0.34 * s - Math.sin(openAmt) * mandLen * 0.9,
    mBaseX + mandLen,
    -0.1 * s - openAmt * 0.35 * s
  );
  ctx.moveTo(mBaseX, 0.34 * s);
  ctx.quadraticCurveTo(
    mBaseX + mandLen * 0.75,
    0.34 * s + Math.sin(openAmt) * mandLen * 0.9,
    mBaseX + mandLen,
    0.1 * s + openAmt * 0.35 * s
  );
  ctx.stroke();

  // 7. Elbowed 2-segment Antennae
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.85)`;
  ctx.lineWidth = Math.max(0.8, s * 0.2);
  const antWiggle = Math.sin(legPhase * 0.6) * 0.14;
  ctx.beginPath();
  // Left antenna
  ctx.moveTo(mBaseX - 0.15 * s, -0.26 * s);
  ctx.lineTo(mBaseX + 0.55 * s, -0.88 * s + antWiggle * s);
  ctx.lineTo(mBaseX + 1.35 * s, -1.15 * s + antWiggle * s);
  // Right antenna
  ctx.moveTo(mBaseX - 0.15 * s, 0.26 * s);
  ctx.lineTo(mBaseX + 0.55 * s, 0.88 * s - antWiggle * s);
  ctx.lineTo(mBaseX + 1.35 * s, 1.15 * s - antWiggle * s);
  ctx.stroke();

  ctx.restore();
}

const ANT_SPRITE_SIZE = 104;
const ANT_SPRITE_HALF = ANT_SPRITE_SIZE * 0.5;
const ANT_SPRITE_REF_ZOOM = 6.2;
const ANT_SPRITE_REF_S = ANT_SPRITE_REF_ZOOM * 0.62;
const antSpriteCache = new Map<string, HTMLCanvasElement>();

/** Lazily pre-renders a crisp offscreen sprite for any (skin, type, evolved, clone, strideFrame) — turns 12,000 vector paths/frame into 1 GPU blit per ant! */
function getAntSprite(
  type: AntTypeId,
  skin: AntSkinId,
  evolved: boolean,
  isClone: boolean,
  frame: 0 | 1,
  riderTint = false
): HTMLCanvasElement {
  const key = `${skin}|${type}|${evolved ? 1 : 0}|${isClone ? 1 : 0}|${frame}|${riderTint ? 1 : 0}`;
  const cached = antSpriteCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = ANT_SPRITE_SIZE;
  c.height = ANT_SPRITE_SIZE;
  const sctx = c.getContext('2d')!;
  const legPhase = frame === 0 ? 0.35 : Math.PI + 0.35;
  drawDetailedAnt(
    sctx,
    type,
    ANT_SPRITE_HALF,
    ANT_SPRITE_HALF,
    0,
    legPhase,
    0,
    ANT_SPRITE_REF_ZOOM,
    skin,
    riderTint ? [152, 255, 140] : undefined,
    evolved,
    isClone
  );
  antSpriteCache.set(key, c);
  return c;
}

export class WorldRenderer {
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  private imgData: ImageData;
  private imgData32: Uint32Array;

  private glowCanvas: HTMLCanvasElement;
  private glowCtx: CanvasRenderingContext2D;
  private glowImgData: ImageData;
  private glowData32: Uint32Array;

  // Tiny 64x64 (16 KB!) scratch buffers for incremental tile uploads so we NEVER pass an 11 MB ImageData to putImageData per tile!
  private readonly tileBufSize = 64;
  private tileImgData: ImageData;
  private tileImgData32: Uint32Array;
  private tileGlowData: ImageData;
  private tileGlowData32: Uint32Array;
  private tileHadGlow: Uint8Array = new Uint8Array(1);
  private tileGridX = 1;

  // Fast dual-scale hardware-filtered bloom canvases (zero ctx.filter='blur()' GPU stalls or black-buffer glitches!)
  private bloomCanvas: HTMLCanvasElement;
  private bloomCtx: CanvasRenderingContext2D;
  private bloomW = 1;
  private bloomH = 1;
  private bloomWideCanvas: HTMLCanvasElement;
  private bloomWideCtx: CanvasRenderingContext2D;
  private bloomWideW = 1;
  private bloomWideH = 1;

  private width = 0;
  private height = 0;
  private mobile = isTouchPrimaryDevice();
  private lastWorldRef: World | null = null;
  private lastVisualVersion = -1;
  private lastRebuildMs = 0;
  private lastPulseMs = 0;
  private bloomDirty = false;
  private bloomDirtyMinX = 0;
  private bloomDirtyMinY = 0;
  private bloomDirtyMaxX = -1;
  private bloomDirtyMaxY = -1;
  private lastBloomMs = 0;
  private bloomWideDirty = false;
  private lastBloomWideMs = 0;

  // Pre-baked GPU-friendly dark atmospheric fractal backdrops per map (0 per-frame CPU cost on 100% cleared maps!)
  private darkBackdropCache = new Map<string, HTMLCanvasElement>();
  private outerRockTileCache = new Map<string, HTMLCanvasElement>();
  private cosmicStars: HTMLCanvasElement;
  private vignetteTile: HTMLCanvasElement;

  constructor(width: number, height: number) {
    this.offscreen = document.createElement('canvas');
    this.offCtx = this.offscreen.getContext('2d')!;
    this.glowCanvas = document.createElement('canvas');
    this.glowCtx = this.glowCanvas.getContext('2d')!;
    this.bloomCanvas = document.createElement('canvas');
    this.bloomCtx = this.bloomCanvas.getContext('2d')!;
    this.bloomWideCanvas = document.createElement('canvas');
    this.bloomWideCtx = this.bloomWideCanvas.getContext('2d')!;
    this.imgData = this.offCtx.createImageData(1, 1);
    this.imgData32 = new Uint32Array(this.imgData.data.buffer);
    this.glowImgData = this.glowCtx.createImageData(1, 1);
    this.glowData32 = new Uint32Array(this.glowImgData.data.buffer);
    this.tileImgData = this.offCtx.createImageData(this.tileBufSize, this.tileBufSize);
    this.tileImgData32 = new Uint32Array(this.tileImgData.data.buffer);
    this.tileGlowData = this.glowCtx.createImageData(this.tileBufSize, this.tileBufSize);
    this.tileGlowData32 = new Uint32Array(this.tileGlowData.data.buffer);
    this.cosmicStars = this.buildStarfieldTile(256);
    this.vignetteTile = this.buildVignetteTile(128);
    this.resizeWorld(width, height);
  }

  /** Pre-bakes a feather-light dark-fantasy depth vignette once (1 fast GPU blit per frame!) */
  private buildVignetteTile(size: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    const cx = size * 0.5;
    const grad = g.createRadialGradient(cx, cx, size * 0.28, cx, cx, size * 0.72);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.72, 'rgba(4, 5, 11, 0.14)');
    grad.addColorStop(1, 'rgba(4, 4, 10, 0.44)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  /** Pre-renders a seamless tileable DARK atmospheric fractal backdrop tailored to each map's mood! */
  private getDarkBackdropTile(levelId: string): HTMLCanvasElement {
    const cached = this.darkBackdropCache.get(levelId);
    if (cached) return cached;

    const themes: Record<
      string,
      { base: [number, number, number]; mid: [number, number, number]; vein: [number, number, number]; mode: number }
    > = {
      prism: { base: [2, 6, 5], mid: [7, 22, 16], vein: [22, 68, 48], mode: 0 },
      galaxy: { base: [2, 3, 9], mid: [8, 13, 30], vein: [24, 48, 86], mode: 1 },
      'ant-crown': { base: [7, 4, 2], mid: [22, 13, 6], vein: [68, 42, 18], mode: 2 },
      'moon-temple': { base: [5, 3, 10], mid: [17, 10, 30], vein: [56, 26, 82], mode: 3 },
      'tree-of-life': { base: [2, 7, 7], mid: [8, 22, 20], vein: [22, 66, 56], mode: 4 },
      'crystal-hydra': { base: [2, 5, 10], mid: [7, 18, 32], vein: [24, 62, 92], mode: 5 },
      'ember-phoenix': { base: [9, 3, 2], mid: [28, 9, 7], vein: [84, 28, 16], mode: 6 },
      'void-leviathan': { base: [3, 2, 8], mid: [13, 7, 26], vein: [52, 20, 78], mode: 7 },
      'dino-epoch': { base: [8, 5, 3], mid: [26, 16, 9], vein: [82, 52, 24], mode: 2 },
      'alien-ark': { base: [2, 7, 10], mid: [8, 26, 34], vein: [28, 86, 92], mode: 5 }
    };
    const th = themes[levelId] || themes.prism;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    const img = g.createImageData(size, size);
    const d = img.data;
    const tau = Math.PI * 2;
    const m = th.mode;

    for (let y = 0; y < size; y++) {
      const ny = (y / size) * tau;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * tau;
        let f1 = 0;
        let f2 = 0;
        let filament = 0;
        if (m === 0 || m === 4) {
          // Deep organic subterranean smoke & moss filaments
          const wx = nx + Math.sin(ny * 2 + Math.cos(nx)) * 0.9;
          const wy = ny + Math.cos(nx * 2 - Math.sin(ny)) * 0.9;
          f1 = Math.sin(wx * 2 + wy) * 0.5 + 0.5;
          f2 = Math.cos(wx * 3 - wy * 2) * 0.5 + 0.5;
          filament = Math.pow(Math.max(0, 1 - Math.abs(f1 - f2) * 2.8), 3.4);
        } else if (m === 1 || m === 7) {
          // Dark cosmic void swirl & obsidian rift veins
          const wx = nx + Math.sin(ny * 3 + Math.sin(nx * 2)) * 0.7;
          const wy = ny + Math.cos(nx * 3 + Math.cos(ny * 2)) * 0.7;
          f1 = Math.sin(wx + wy * 2) * 0.5 + 0.5;
          f2 = Math.sin(wx * 2 - wy * 3 + Math.cos(wx)) * 0.5 + 0.5;
          filament = Math.pow(Math.max(0, 1 - Math.abs(f1 - 0.5) * 3.2), 3.6);
        } else if (m === 2 || m === 6) {
          // Dark ember / volcanic obsidian magma cracks
          const wx = nx + Math.cos(ny * 2 - nx) * 0.8;
          const wy = ny + Math.sin(nx * 2 + ny) * 0.8;
          f1 = Math.abs(Math.sin(wx * 2 + wy * 2));
          f2 = Math.abs(Math.cos(wx * 3 - wy));
          filament = Math.pow(Math.max(0, 1 - Math.min(f1, f2) * 3.1), 4.0);
        } else {
          // Crystalline lunar / glacial dark facet interference
          const wx = nx + Math.sin(ny * 2) * 0.55;
          const wy = ny + Math.sin(nx * 2) * 0.55;
          f1 = Math.cos(wx * 3 + wy * 3) * 0.5 + 0.5;
          f2 = Math.sin(wx * 4 - wy * 2) * 0.5 + 0.5;
          filament = Math.pow(Math.max(0, 1 - Math.abs(f1 - f2) * 3.0), 3.5);
        }

        const v = f1 * 0.55 + f2 * 0.45;
        const p = (y * size + x) * 4;
        d[p] = Math.min(255, Math.round(th.base[0] + v * th.mid[0] + filament * th.vein[0]));
        d[p + 1] = Math.min(255, Math.round(th.base[1] + v * th.mid[1] + filament * th.vein[1]));
        d[p + 2] = Math.min(255, Math.round(th.base[2] + v * th.mid[2] + filament * th.vein[2]));
        d[p + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    this.darkBackdropCache.set(levelId, c);
    return c;
  }

  private buildStarfieldTile(size: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    let seed = 133791;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < 62; i++) {
      const sx = Math.floor(rnd() * size);
      const sy = Math.floor(rnd() * size);
      const bright = 0.14 + rnd() * 0.44;
      const huePick = i % 4;
      g.fillStyle =
        huePick === 0
          ? `rgba(155, 210, 235, ${bright})`
          : huePick === 1
            ? `rgba(195, 160, 235, ${bright})`
            : huePick === 2
              ? `rgba(140, 215, 185, ${bright})`
              : `rgba(235, 215, 175, ${bright})`;
      const r = rnd() > 0.88 ? 2 : 1;
      g.fillRect(sx, sy, r, r);
    }
    return c;
  }

  /** Builds a seamless 96x96 textured subterranean rock-block tile matching the map's strata palette (no flat void outside the map!) */
  private getOuterRockTile(world: World): HTMLCanvasElement {
    const key = world.level.id;
    const cached = this.outerRockTileCache.get(key);
    if (cached) return cached;

    const size = 96;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    const img = g.createImageData(size, size);
    const d = img.data;
    const pal = world.level.palette;
    const [bR, bG, bB] = pal.bgRgb;
    const [sR, sG, sB] = pal.softRgb;
    const [cR, cG, cB] = pal.clayRgb;
    const [stR, stG, stB] = pal.stoneRgb;
    const [oR, oG, oB] = pal.obsidianRgb;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Seamless periodic geological strata noise
        const ax = (x / size) * Math.PI * 2;
        const ay = (y / size) * Math.PI * 2;
        const n1 = Math.sin(ax * 2 + Math.cos(ay * 2) * 1.4) + Math.cos(ay * 3 - Math.sin(ax * 2) * 1.2);
        const n2 = Math.sin(ax * 4 - ay * 3) * 0.55 + Math.cos((ax + ay) * 3) * 0.45;
        const hash = (((x * 374761393 + y * 668265263) ^ (x * y * 1274126177)) >>> 0) & 255;
        const h = n1 * 0.5 + n2 * 0.5;

        let rr = stR, gg = stG, bb = stB;
        if (h > 0.72) {
          rr = oR; gg = oG; bb = oB;
        } else if (h > 0.12) {
          rr = stR; gg = stG; bb = stB;
        } else if (h > -0.45) {
          rr = cR; gg = cG; bb = cB;
        } else {
          rr = sR; gg = sG; bb = sB;
        }

        // Subtle muted subterranean lighting + crisp 4x4 stratified pixel-rock grain so it blends seamlessly with the map!
        const mortar = (x & 3) === 0 || (y & 3) === 0 ? -5 : ((x & 3) === 1 && (y & 3) === 1 ? 4 : 0);
        const grain = ((hash & 15) - 7) + mortar;
        const blend = 0.56;
        const r = Math.max(4, Math.min(255, Math.round(bR * (1 - blend) + rr * blend + grain * 0.65)));
        const gr = Math.max(4, Math.min(255, Math.round(bG * (1 - blend) + gg * blend + grain * 0.65)));
        const bl = Math.max(6, Math.min(255, Math.round(bB * (1 - blend) + bb * blend + grain * 0.65)));

        const p = (y * size + x) * 4;
        d[p] = r;
        d[p + 1] = gr;
        d[p + 2] = bl;
        d[p + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    this.outerRockTileCache.set(key, c);
    return c;
  }

  /** Renders continuous camera-locked subterranean rock blocks around the map */
  private drawOuterRockBackdrop(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    drawX: number,
    drawY: number,
    z: number,
    world: World
  ) {
    const tile = this.getOuterRockTile(world);
    const step = Math.max(24, tile.width * z);
    const ox = ((drawX % step) + step) % step;
    const oy = ((drawY % step) + step) % step;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let y = oy - step; y < viewH; y += step) {
      for (let x = ox - step; x < viewW; x += step) {
        ctx.drawImage(tile, Math.floor(x), Math.floor(y), Math.ceil(step) + 1, Math.ceil(step) + 1);
      }
    }
    ctx.restore();
  }

  private drawCosmicClearBackdrop(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camera: Camera,
    time: number,
    levelId: string
  ) {
    const tex = this.getDarkBackdropTile(levelId);
    const tile = tex.width;
    const scale = 1.45;
    const step = tile * scale;

    // Layer 1: deep dark drifting fractal abyss
    const ox1 = (((-camera.x * 0.4 + time * 5.5) % step) + step) % step;
    const oy1 = (((-camera.y * 0.4 + time * 3.8) % step) + step) % step;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (let y = oy1 - step; y < viewH; y += step) {
      for (let x = ox1 - step; x < viewW; x += step) {
        ctx.drawImage(tex, x, y, step + 1, step + 1);
      }
    }

    // Layer 2: subtle counter-drifting dark veil interference (moody & restrained!)
    const step2 = tile * 2.05;
    const ox2 = (((-camera.x * 0.22 - time * 4.2) % step2) + step2) % step2;
    const oy2 = (((-camera.y * 0.22 + time * 5.0) % step2) + step2) % step2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 + 0.05 * Math.sin(time * 0.7);
    for (let y = oy2 - step2; y < viewH; y += step2) {
      for (let x = ox2 - step2; x < viewW; x += step2) {
        ctx.drawImage(tex, x, y, step2 + 1, step2 + 1);
      }
    }

    // Layer 3: dim distant atmospheric dust/starlight
    const ox3 = (((-camera.x * 0.65 + time * 2.6) % tile) + tile) % tile;
    const oy3 = (((-camera.y * 0.65 - time * 1.8) % tile) + tile) % tile;
    ctx.globalAlpha = 0.34 + 0.12 * Math.sin(time * 1.5);
    for (let y = oy3 - tile; y < viewH; y += tile) {
      for (let x = ox3 - tile; x < viewW; x += tile) {
        ctx.drawImage(this.cosmicStars, x, y);
      }
    }

    // Soft dark vignette framing the cleared artwork so the glowing picture pops dramatically!
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const vig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.22,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.56)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  resizeWorld(width: number, height: number) {
    this.mobile = isTouchPrimaryDevice();
    const sameSize = this.width === width && this.height === height;
    this.width = width;
    this.height = height;
    if (!sameSize) {
      this.offscreen.width = width;
      this.offscreen.height = height;
      this.imgData = this.offCtx.createImageData(width, height);
      this.imgData32 = new Uint32Array(this.imgData.data.buffer);

      this.glowCanvas.width = width;
      this.glowCanvas.height = height;
      this.glowImgData = this.glowCtx.createImageData(width, height);
      this.glowData32 = new Uint32Array(this.glowImgData.data.buffer);

      this.tileGridX = Math.ceil(width / this.tileBufSize);
      this.tileHadGlow = new Uint8Array(this.tileGridX * Math.ceil(height / this.tileBufSize));

      this.bloomW = Math.max(1, Math.ceil(width * 0.36));
      this.bloomH = Math.max(1, Math.ceil(height * 0.36));
      this.bloomCanvas.width = this.bloomW;
      this.bloomCanvas.height = this.bloomH;

      this.bloomWideW = Math.max(1, Math.ceil(width * 0.15));
      this.bloomWideH = Math.max(1, Math.ceil(height * 0.15));
      this.bloomWideCanvas.width = this.bloomWideW;
      this.bloomWideCanvas.height = this.bloomWideH;
    } else {
      this.tileHadGlow.fill(0);
    }
    this.bloomDirty = false;
    this.bloomDirtyMaxX = -1;
    this.bloomDirtyMaxY = -1;
    this.lastWorldRef = null;
    this.lastVisualVersion = -1;
  }

  private rebuildWorldTextures(world: World, time: number, minX = 0, minY = 0, maxX = world.width - 1, maxY = world.height - 1) {
    const w = world.width;
    const h = world.height;
    const rx0 = Math.max(0, Math.min(w - 1, minX | 0));
    const ry0 = Math.max(0, Math.min(h - 1, minY | 0));
    const rx1 = Math.max(rx0, Math.min(w - 1, maxX | 0));
    const ry1 = Math.max(ry0, Math.min(h - 1, maxY | 0));
    const data = this.imgData.data;
    const data32 = this.imgData32;
    const glow = this.glowImgData.data;
    const glow32 = this.glowData32;
    const cells = world.cells;
    const hp = world.hp;
    const maxHp = world.maxHp;
    const isEdge = world.isEdge;
    const revealed = world.revealedMask;
    const interior = world.interiorMask;
    const poison = world.poisonMask;
    const noise = world.noise;
    const artExposed = world.artExposed;

    const pal = world.level.palette;
    const [bR, bG, bB] = pal.bgRgb;
    const [eR, eG, eB] = pal.emptyRgb;
    const [sR, sG, sB] = pal.softRgb;
    const [cR, cG, cB] = pal.clayRgb;
    const [stR, stG, stB] = pal.stoneRgb;
    const [oR, oG, oB] = pal.obsidianRgb;
    const [agR, agG, agB] = pal.artGlowRgb;

    const bgPacked = ((255 << 24) | (bB << 16) | (bG << 8) | bR) >>> 0;
    const emptyPacked = ((255 << 24) | (eB << 16) | (eG << 8) | eR) >>> 0;
    const cleared = world.stats.mapCleared;
    const sugarExp = world.sugarExposed;
    const artDefExp = world.artifactExposed;

    for (let y = ry0; y <= ry1; y++) {
      const row = y * w;
      for (let x = rx0; x <= rx1; x++) {
        const idx = row + x;
        const cell = cells[idx] as CellType;
        glow32[idx] = 0;

        // Exterior cells outside the playable map boundary:
        // - Before 100%: buried seamlessly in the exact same Fog of War (bgPacked) so map edges are 100% hidden!
        //   When ants approach the border, revealed exterior cells render as ordinary stratified rock fading back into fog!
        // - At 100% clear: transparent (0) so the cosmic starfield shines around the completed artwork!
        if (
          cell !== CellType.HiddenArt &&
          cell !== CellType.Sugar &&
          cell !== CellType.Artifact &&
          interior[idx] === 0
        ) {
          if (cleared) {
            data32[idx] = 0;
          } else {
            const extRev = revealed[idx];
            if (extRev <= 1) {
              data32[idx] = bgPacked;
            } else {
              const visExt = extRev / 255;
              const nExt = noise[idx];
              const shade = (nExt & 7) - 3;
              const groove = ((y & 3) === 0 && (nExt & 3) !== 0) || (((x + (y >> 2) * 3) & 7) === 0 && (nExt & 1) === 0);
              const speck = (nExt & 31) === 0 ? 18 : 0;
              const gOff = groove ? -15 : speck;
              const tr = stR + shade + gOff;
              const tg = stG + shade + gOff;
              const tb = stB + shade + gOff + (groove ? 3 : 0);
              const ep = idx * 4;
              data[ep] = Math.max(0, Math.min(255, Math.round(bR + (tr - bR) * visExt)));
              data[ep + 1] = Math.max(0, Math.min(255, Math.round(bG + (tg - bG) * visExt)));
              data[ep + 2] = Math.max(0, Math.min(255, Math.round(bB + (tb - bB) * visExt)));
              data[ep + 3] = 255;
            }
          }
          continue;
        }

        if (cell === CellType.Empty) {
          if (cleared) {
            data32[idx] = emptyPacked;
            continue;
          }
          // Tactile excavated subterranean floor: organic loam grain + crisp directional Ambient Occlusion cast shadow from overhanging walls!
          const nf = noise[idx];
          let fr = eR + ((nf & 7) - 3);
          let fg = eG + ((nf & 7) - 3);
          let fb = eB + ((nf & 7) - 3);
          // Occasional tiny light mineral pebble on the tunnel floor
          if ((nf & 63) === 0) {
            fr += 11;
            fg += 10;
            fb += 7;
          }
          // Directional cast shadow from solid rock immediately above / left (gives real 3D carved tunnel depth!)
          const topSolid = y > 0 && cells[idx - w] !== CellType.Empty;
          const leftSolid = x > 0 && cells[idx - 1] !== CellType.Empty;
          const top2Solid = !topSolid && y > 1 && cells[idx - w * 2] !== CellType.Empty;
          if (topSolid && leftSolid) {
            fr = (fr * 54) >> 7;
            fg = (fg * 54) >> 7;
            fb = (fb * 60) >> 7;
          } else if (topSolid) {
            fr = (fr * 68) >> 7;
            fg = (fg * 68) >> 7;
            fb = (fb * 74) >> 7;
          } else if (leftSolid) {
            fr = (fr * 86) >> 7;
            fg = (fg * 86) >> 7;
            fb = (fb * 90) >> 7;
          } else if (top2Solid) {
            fr = (fr * 102) >> 7;
            fg = (fg * 102) >> 7;
            fb = (fb * 106) >> 7;
          }
          const fp = idx * 4;
          data[fp] = fr < 0 ? 0 : fr > 255 ? 255 : fr;
          data[fp + 1] = fg < 0 ? 0 : fg > 255 ? 255 : fg;
          data[fp + 2] = fb < 0 ? 0 : fb > 255 ? 255 : fb;
          data[fp + 3] = 255;
          continue;
        }

        // Belt-and-suspenders guarantee: on 100% map clear, ONLY HiddenArt, Sugar & uncollected Artifact render!
        if (cleared && cell !== CellType.HiddenArt && cell !== CellType.Sugar && cell !== CellType.Artifact) {
          data32[idx] = emptyPacked;
          continue;
        }

        const revByte = revealed[idx];
        // Ultra-fast early exit for unexplored dark rock (skips 60-90% of pixels in 2 integer ops!)
        if (revByte === 0 && !cleared && !(cell === CellType.HiddenArt && artExposed[idx] === 1) && !(cell === CellType.Sugar && sugarExp) && !(cell === CellType.Artifact && artDefExp)) {
          data32[idx] = bgPacked;
          continue;
        }

        const p = idx * 4;
        const n = noise[idx];
        const vis = revByte / 255;

        if (cell === CellType.HiddenArt) {
          if (artExposed[idx] === 1 || cleared) {
            // Sculptural 3-tone beveled pixel relief (bright top-left ridge -> textured graphite body -> dark underside shadow + mineral crevices!)
            const hasTop = y > 0 && cells[idx - w] === CellType.HiddenArt;
            const hasLeft = x > 0 && cells[idx - 1] === CellType.HiddenArt;
            const hasBot = y < h - 1 && cells[idx + w] === CellType.HiddenArt;
            const hasRight = x < w - 1 && cells[idx + 1] === CellType.HiddenArt;
            const isTopRidge = !hasTop || !hasLeft;
            const isShadowBevel = hasTop && hasLeft && (!hasBot || !hasRight);
            const isInteriorBody = hasTop && hasLeft && hasBot && hasRight;

            if (cleared) {
              const phase = x * 0.032 + y * 0.022 - time * 2.6;
              const gleam = Math.pow(Math.max(0, Math.sin(x * 0.028 - y * 0.018 - time * 3.4)), 8);
              const depthShade = isTopRidge ? 1.0 : isShadowBevel ? 0.56 : isInteriorBody ? 0.76 : 0.92;
              const irR = Math.min(255, Math.round((188 + 67 * Math.sin(phase) + gleam * 115) * depthShade));
              const irG = Math.min(255, Math.round((192 + 63 * Math.sin(phase + 2.094) + gleam * 115) * depthShade));
              const irB = Math.min(255, Math.round((198 + 57 * Math.sin(phase + 4.188) + gleam * 115) * depthShade));
              data[p] = irR;
              data[p + 1] = irG;
              data[p + 2] = irB;
              data[p + 3] = 255;

              glow[p] = irR;
              glow[p + 1] = irG;
              glow[p + 2] = irB;
              glow[p + 3] = Math.min(255, Math.round((isTopRidge ? 215 : 110) + gleam * 40));
            } else if (isTopRidge) {
              // Crisp sunlit white pixel ridge!
              data[p] = 252;
              data[p + 1] = 254;
              data[p + 2] = 255;
              data[p + 3] = 255;

              glow[p] = agR;
              glow[p + 1] = agG;
              glow[p + 2] = agB;
              glow[p + 3] = 215;
            } else if (isShadowBevel) {
              // Deep beveled shadow underside + occasional vibrant mineral crevice flecks (ruby/amber/emerald!)
              const fleck = n & 31;
              if (fleck === 0) {
                data[p] = 232; data[p + 1] = 74; data[p + 2] = 48; data[p + 3] = 255;
              } else if (fleck === 1) {
                data[p] = 78; data[p + 1] = 228; data[p + 2] = 112; data[p + 3] = 255;
              } else if (fleck === 2) {
                data[p] = 248; data[p + 1] = 178; data[p + 2] = 52; data[p + 3] = 255;
              } else {
                const sh = 74 + (n & 31);
                data[p] = Math.round((sh * agR) / 255);
                data[p + 1] = Math.round((sh * agG) / 255);
                data[p + 2] = Math.round((sh * agB) / 255);
                data[p + 3] = 255;
              }
            } else {
              // Sculpted silver-graphite interior stone body
              const body = 152 + (n & 31);
              data[p] = Math.min(255, Math.round((body * agR) / 255));
              data[p + 1] = Math.min(255, Math.round((body * agG) / 255));
              data[p + 2] = Math.min(255, Math.round((body * agB) / 255));
              data[p + 3] = 255;

              glow[p] = agR;
              glow[p + 1] = agG;
              glow[p + 2] = agB;
              glow[p + 3] = 70;
            }
          } else if (revByte >= 135) {
            // Subtle silhouette shimmer bleeding through nearby rock so players sense hidden artwork right behind the wall!
            const bleed = ((revByte - 135) / 120) * 0.24;
            const shade = Math.round(((n & 7) - 3) * vis);
            data[p] = Math.min(255, Math.round((bR + shade) * (1 - bleed) + agR * bleed));
            data[p + 1] = Math.min(255, Math.round((bG + shade) * (1 - bleed) + agG * bleed));
            data[p + 2] = Math.min(255, Math.round((bB + shade) * (1 - bleed) + agB * bleed));
            data[p + 3] = 255;
            glow[p] = agR;
            glow[p + 1] = agG;
            glow[p + 2] = agB;
            glow[p + 3] = Math.round(52 * bleed * 4);
          } else {
            const shade = Math.round(((n & 7) - 3) * vis);
            data[p] = bR + shade;
            data[p + 1] = bG + shade;
            data[p + 2] = bB + shade;
            data[p + 3] = 255;
          }
          continue;
        }

        if (cell === CellType.Artifact) {
          if (vis > 0.1 || artDefExp) {
            const [ar, ag, ab] = world.artifactDef ? world.artifactDef.rgb : [255, 130, 148];
            const pulse = 0.78 + 0.22 * Math.sin(time * 5.2 + x * 0.6 + y * 0.6);
            const alpha = artDefExp ? 1 : Math.min(1, (vis - 0.1) / 0.45);
            const cr = Math.min(255, Math.round(ar * pulse + 35));
            const cg = Math.min(255, Math.round(ag * pulse + 25));
            const cb = Math.min(255, Math.round(ab * pulse + 25));

            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;

            glow[p] = cr;
            glow[p + 1] = cg;
            glow[p + 2] = cb;
            glow[p + 3] = Math.round(245 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.Sugar) {
          if (sugarExp) {
            // Faceted golden-ivory crystalline Sugar block with sparkling top-left highlight & warm honey bevel!
            const pulse = 0.88 + 0.12 * Math.sin(time * 4.5 + x * 0.5 + y * 0.5);
            const hasTopS = y > 0 && cells[idx - w] === CellType.Sugar;
            const hasLeftS = x > 0 && cells[idx - 1] === CellType.Sugar;
            const hasBotS = y < h - 1 && cells[idx + w] === CellType.Sugar;
            const hasRightS = x < w - 1 && cells[idx + 1] === CellType.Sugar;
            const isTopFacet = !hasTopS || !hasLeftS;
            const isBotFacet = !hasBotS || !hasRightS;
            const sr = isTopFacet ? 255 : isBotFacet ? 228 : 255;
            const sg = isTopFacet ? 252 : isBotFacet ? 182 : 238;
            const sb = isTopFacet ? 224 : isBotFacet ? 78 : 148;
            data[p] = Math.round(sr * pulse);
            data[p + 1] = Math.round(sg * pulse);
            data[p + 2] = Math.round(sb * pulse);
            data[p + 3] = 255;

            glow[p] = 255;
            glow[p + 1] = 226;
            glow[p + 2] = 115;
            glow[p + 3] = 255;
          } else if (revByte >= 135) {
            // Subtle silhouette shimmer bleeding through nearby rock so players sense hidden artwork right behind the wall!
            const bleed = ((revByte - 135) / 120) * 0.24;
            const shade = Math.round(((n & 7) - 3) * vis);
            data[p] = Math.min(255, Math.round((bR + shade) * (1 - bleed) + agR * bleed));
            data[p + 1] = Math.min(255, Math.round((bG + shade) * (1 - bleed) + agG * bleed));
            data[p + 2] = Math.min(255, Math.round((bB + shade) * (1 - bleed) + agB * bleed));
            data[p + 3] = 255;
            glow[p] = agR;
            glow[p + 1] = agG;
            glow[p + 2] = agB;
            glow[p + 3] = Math.round(52 * bleed * 4);
          } else {
            const shade = Math.round(((n & 7) - 3) * vis);
            data[p] = bR + shade;
            data[p + 1] = bG + shade;
            data[p + 2] = bB + shade;
            data[p + 3] = 255;
          }
          continue;
        }

        if (cell === CellType.SkillCrystal) {
          if (vis > 0.12) {
            // Faceted pixel gemstone shading: dazzling specular top-left facet, vivid core & deep shadow base!
            const isAmethyst = ((x >> 1) + (y >> 1)) % 2 === 1;
            const facet = ((x & 1) << 1) | (y & 1); // 0=top-left glint, 1/2=mid facet, 3=deep jewel facet
            const pulse = 0.84 + 0.16 * Math.sin(time * 3.2 + n * 0.1);
            let cr = isAmethyst ? 226 : 64;
            let cg = isAmethyst ? 88 : 236;
            let cb = 255;
            if (facet === 0) {
              cr = Math.min(255, cr + 88);
              cg = Math.min(255, cg + 92);
              cb = 255;
            } else if (facet === 3) {
              cr = Math.round(cr * 0.62);
              cg = Math.round(cg * 0.62);
              cb = Math.round(cb * 0.82);
            }
            cr = Math.round(cr * pulse);
            cg = Math.round(cg * pulse);
            cb = Math.round(cb * pulse);
            const alpha = Math.min(1, (vis - 0.12) / 0.55);

            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;

            glow[p] = cr;
            glow[p + 1] = cg;
            glow[p + 2] = cb;
            glow[p + 3] = Math.round((facet === 0 ? 225 : 175) * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.ExplosiveSpore) {
          if (vis > 0.14) {
            const pulse = 0.78 + 0.22 * Math.sin(time * 6.0 + n * 0.2);
            const alpha = Math.min(1, (vis - 0.14) / 0.5);
            const cr = Math.round(255 * pulse);
            const cg = Math.round(108 * pulse);
            const cb = Math.round(52 * pulse);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = cr; glow[p + 1] = cg; glow[p + 2] = cb;
            glow[p + 3] = Math.round(215 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.SugarDust) {
          if (vis > 0.14) {
            const pulse = 0.8 + 0.2 * Math.sin(time * 5.2 + x * 0.7 + y * 0.7);
            const alpha = Math.min(1, (vis - 0.14) / 0.5);
            const cr = Math.round(255 * pulse);
            const cg = Math.round(226 * pulse);
            const cb = Math.round(92 * pulse);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = cr; glow[p + 1] = cg; glow[p + 2] = cb;
            glow[p + 3] = Math.round(220 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.AncientCocoon) {
          if (vis > 0.14) {
            const wave = 0.5 + 0.5 * Math.sin(time * 4.2 + n * 0.15);
            const alpha = Math.min(1, (vis - 0.14) / 0.5);
            const cr = Math.round(115 + 105 * wave);
            const cg = Math.round(245 - 110 * wave);
            const cb = Math.round(185 + 70 * wave);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = cr; glow[p + 1] = cg; glow[p + 2] = cb;
            glow[p + 3] = Math.round(215 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.EnergyGeode) {
          if (vis > 0.14) {
            const pulse = 0.78 + 0.22 * Math.sin(time * 6.5 + x * 0.6 + y * 0.6);
            const alpha = Math.min(1, (vis - 0.14) / 0.5);
            const cr = Math.round(185 * pulse);
            const cg = Math.round(108 * pulse);
            const cb = Math.round(255 * pulse);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = cr; glow[p + 1] = cg; glow[p + 2] = cb;
            glow[p + 3] = Math.round(225 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.GoldenVein) {
          if (vis > 0.14) {
            const glint = 0.76 + 0.24 * Math.sin(time * 7.2 + x * 0.9 - y * 0.7);
            const alpha = Math.min(1, (vis - 0.14) / 0.48);
            const cr = Math.round(255 * glint);
            const cg = Math.round(212 * glint);
            const cb = Math.round(68 * glint);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = 255; glow[p + 1] = 220; glow[p + 2] = 90;
            glow[p + 3] = Math.round(235 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (cell === CellType.EchoCrystal) {
          if (vis > 0.14) {
            const wave = 0.5 + 0.5 * Math.sin(time * 5.8 + (x + y) * 0.5);
            const alpha = Math.min(1, (vis - 0.14) / 0.48);
            const cr = Math.round(74 + 112 * wave);
            const cg = Math.round(248 - 70 * wave);
            const cb = Math.round(235 + 20 * wave);
            data[p] = Math.round(bR + (cr - bR) * alpha);
            data[p + 1] = Math.round(bG + (cg - bG) * alpha);
            data[p + 2] = Math.round(bB + (cb - bB) * alpha);
            data[p + 3] = 255;
            glow[p] = cr; glow[p + 1] = cg; glow[p + 2] = cb;
            glow[p + 3] = Math.round(230 * alpha);
          } else {
            data32[idx] = bgPacked;
          }
          continue;
        }

        if (vis <= 0.004) {
          data32[idx] = bgPacked;
          continue;
        }

        const shade = (n & 7) - 3;
        let tr = sR + shade;
        let tg = sG + shade;
        let tb = sB + shade;

        if (cell === CellType.SoftSoil) {
          // Warm organic loam with subtle meandering root filaments & mossy micro-clumps
          const rootVein = ((x * 3 + y * 5 + (n >> 4)) & 31) === 0;
          const clump = ((x + (y << 1) + n) & 15) === 0 ? 7 : 0;
          if (rootVein) {
            tr = Math.max(8, sR - 14);
            tg = Math.max(8, sG - 8);
            tb = Math.max(6, sB - 10);
          } else {
            tr = sR + shade + clump;
            tg = sG + shade + clump;
            tb = sB + shade;
          }
        } else if (cell === CellType.Clay) {
          // Layered terracotta sedimentary clay strata bands!
          const band = (y + (n >> 5)) & 3;
          const bOff = band === 0 ? 11 : band === 2 ? -9 : 0;
          tr = cR + shade + bOff;
          tg = cG + shade + Math.round(bOff * 0.72);
          tb = cB + shade + Math.round(bOff * 0.45);
        } else if (cell === CellType.Stone) {
          // Chiseled stratified slate-granite blocks with crisp mortar/cleavage grooves & mineral specks!
          const groove = ((y & 3) === 0 && (n & 3) !== 0) || (((x + (y >> 2) * 3) & 7) === 0 && (n & 1) === 0);
          const speck = (n & 31) === 0 ? 20 : 0;
          const gOff = groove ? -15 : speck;
          tr = stR + shade + gOff;
          tg = stG + shade + gOff;
          tb = stB + shade + gOff + (groove ? 3 : 0);
        } else if (cell === CellType.Obsidian) {
          // Deep volcanic obsidian glass with sharp diagonal crystalline facets & violet-gold speculars!
          const diagFacet = ((x + y) & 7) === 0 && (n & 3) === 0;
          const glint = (n & 31) === 0 ? 22 : 0;
          tr = oR + shade + (diagFacet ? 22 : glint);
          tg = oG + shade + (diagFacet ? 12 : 0);
          tb = oB + shade + (diagFacet ? 34 : glint + 6);
        } else if (cell === CellType.QuartzVein) {
          const sparkle = (n & 15) === 0 ? 44 : 0;
          tr = Math.min(255, 118 + shade + sparkle);
          tg = Math.min(255, 184 + shade + sparkle);
          tb = Math.min(255, 214 + shade + sparkle);
        } else if (cell === CellType.CrackedBasalt) {
          const vein = (n & 7) === 0;
          tr = vein ? 196 : Math.max(12, stR - 14 + shade);
          tg = vein ? 118 : Math.max(12, stG - 14 + shade);
          tb = vein ? 44 : Math.max(14, stB - 10 + shade);
        } else if (cell === CellType.MagmaObsidian) {
          const fissure = (n & 7) === 0;
          tr = fissure ? 248 : Math.max(14, oR + 6 + shade);
          tg = fissure ? 104 : Math.max(8, oG - 8 + shade);
          tb = fissure ? 36 : Math.max(10, oB - 14 + shade);
          if (fissure && vis > 0.25) {
            glow[p] = 255; glow[p + 1] = 104; glow[p + 2] = 42;
            glow[p + 3] = Math.round(135 * vis);
          }
        }

        let r = Math.round(bR + (tr - bR) * vis);
        let g = Math.round(bG + (tg - bG) * vis);
        let b = Math.round(bB + (tb - bB) * vis);

        if (isEdge[idx] === 1) {
          // True directional 3D pixel beveling on every dug wall edge!
          const emptyTop = y > 0 && cells[idx - w] === CellType.Empty;
          const emptyLeft = x > 0 && cells[idx - 1] === CellType.Empty;
          const emptyBot = y < h - 1 && cells[idx + w] === CellType.Empty;
          const emptyRight = x < w - 1 && cells[idx + 1] === CellType.Empty;
          const rimGrain = (n & 15) - 6;

          if (emptyTop || emptyLeft) {
            // Warm lantern-lit upper/left stone ledge catchlight!
            r = Math.min(255, Math.max(0, r + 46 + rimGrain));
            g = Math.min(255, Math.max(0, g + 44 + rimGrain));
            b = Math.min(255, Math.max(0, b + 32 + rimGrain));
          } else if (emptyBot || emptyRight) {
            // Chiseled underside shadow bevel (gives crisp 3D depth to tunnel ceilings & right ledges!)
            r = Math.min(255, Math.max(0, r - 18 + (rimGrain >> 1)));
            g = Math.min(255, Math.max(0, g - 16 + (rimGrain >> 1)));
            b = Math.min(255, Math.max(0, b - 10 + (rimGrain >> 1)));
          } else {
            r = Math.min(255, Math.max(0, r + 26 + rimGrain));
            g = Math.min(255, Math.max(0, g + 30 + rimGrain));
            b = Math.min(255, Math.max(0, b + 24 + rimGrain));
          }

          if (cell === CellType.SoftSoil && (n & 7) === 0) {
            g = Math.min(255, g + 28); // moss flecks along dug soil rim
          } else if (cell === CellType.Clay && (n & 7) === 1) {
            r = Math.min(255, r + 30);
            g = Math.min(255, g + 16);
          } else if (cell === CellType.Obsidian && (n & 7) === 2) {
            r = Math.min(255, r + 26);
            b = Math.min(255, b + 36);
          }
        }

        const mHp = maxHp[idx] || 1;
        const dmgRatio = Math.max(0, (mHp - hp[idx]) / mHp);
        if (dmgRatio > 0) {
          if (dmgRatio < 0.5) {
            const t = dmgRatio * 2;
            r = Math.round(r + (225 - r) * t * 0.78);
            g = Math.round(g + (165 - g) * t * 0.72);
            b = Math.round(b + (45 - b) * t * 0.65);
          } else {
            const t = (dmgRatio - 0.5) * 2;
            r = Math.round(225 + (245 - 225) * t);
            g = Math.round(165 - (165 - 48) * t);
            b = Math.round(45 - (45 - 32) * t);
          }

          if (dmgRatio >= 0.45) {
            // Crisp glowing fracture vein pattern when block is close to shattering!
            const crackLine = (((x * 3 + y * 5) ^ (x - y * 2)) & 7) === 0;
            if (crackLine && dmgRatio >= 0.58) {
              r = Math.min(255, r + 42);
              g = Math.min(255, g + 34);
              b = Math.min(255, b + 16);
            }
            glow[p] = r;
            glow[p + 1] = g;
            glow[p + 2] = b;
            glow[p + 3] = Math.round((crackLine ? 175 : 125) * dmgRatio);
          }
        }

        // Toxic-lime acid shimmer on blocks corroded by Scout "Ядовитый рикошет"!
        if (poison[idx] === 1) {
          const acid = 0.58 + 0.25 * Math.sin(time * 7.5 + x * 0.7 + y * 0.7);
          r = Math.round(r * (1 - acid * 0.55) + 115 * acid * 0.55);
          g = Math.min(255, Math.round(g + (255 - g) * acid * 0.72));
          b = Math.round(b * (1 - acid * 0.5) + 80 * acid * 0.5);
          glow[p] = 115;
          glow[p + 1] = 255;
          glow[p + 2] = 95;
          glow[p + 3] = Math.max(glow[p + 3], 185);
        }

        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = 255;
      }
    }

    const rw = rx1 - rx0 + 1;
    const rh = ry1 - ry0 + 1;
    if (rw <= this.tileBufSize && rh <= this.tileBufSize) {
      const tData32 = this.tileImgData32;
      const tGlow32 = this.tileGlowData32;
      const tb = this.tileBufSize;
      let hasGlow = false;
      for (let ly = 0; ly < rh; ly++) {
        const srcRow = (ry0 + ly) * w + rx0;
        const dstRow = ly * tb;
        for (let lx = 0; lx < rw; lx++) {
          tData32[dstRow + lx] = data32[srcRow + lx];
          const gv = glow32[srcRow + lx];
          tGlow32[dstRow + lx] = gv;
          if (gv !== 0) hasGlow = true;
        }
      }
      this.offCtx.putImageData(this.tileImgData, rx0, ry0, 0, 0, rw, rh);
      const tIdx = ((ry0 / tb) | 0) * this.tileGridX + ((rx0 / tb) | 0);
      const hadGlow = tIdx >= 0 && tIdx < this.tileHadGlow.length ? this.tileHadGlow[tIdx] === 1 : true;
      if (hasGlow || hadGlow) {
        this.glowCtx.putImageData(this.tileGlowData, rx0, ry0, 0, 0, rw, rh);
        if (tIdx >= 0 && tIdx < this.tileHadGlow.length) this.tileHadGlow[tIdx] = hasGlow ? 1 : 0;
        this.markBloomDirty(rx0, ry0, rx1, ry1);
      }
    } else {
      this.offCtx.putImageData(this.imgData, 0, 0, rx0, ry0, rw, rh);
      this.glowCtx.putImageData(this.glowImgData, 0, 0, rx0, ry0, rw, rh);
      this.markBloomDirty(rx0, ry0, rx1, ry1);
    }
  }

  private markBloomDirty(x0: number, y0: number, x1: number, y1: number) {
    if (!this.bloomDirty || this.bloomDirtyMaxX < 0) {
      this.bloomDirtyMinX = x0;
      this.bloomDirtyMinY = y0;
      this.bloomDirtyMaxX = x1;
      this.bloomDirtyMaxY = y1;
    } else {
      if (x0 < this.bloomDirtyMinX) this.bloomDirtyMinX = x0;
      if (y0 < this.bloomDirtyMinY) this.bloomDirtyMinY = y0;
      if (x1 > this.bloomDirtyMaxX) this.bloomDirtyMaxX = x1;
      if (y1 > this.bloomDirtyMaxY) this.bloomDirtyMaxY = y1;
    }
    this.bloomDirty = true;
  }

  /** Batched hardware bilinear bloom downsample with pixel-exact phase alignment (zero flickering/darting wall glints!) */
  private flushBloom(now: number, w: number, h: number, isGiantMap: boolean, force = false) {
    if (!this.bloomDirty || this.bloomDirtyMaxX < 0) return;
    const minInterval = this.mobile ? 120 : isGiantMap ? 105 : 32;
    if (!force && now - this.lastBloomMs < minInterval) return;

    const scaleX = this.bloomW / w;
    const scaleY = this.bloomH / h;
    const bx0 = Math.max(0, Math.floor((this.bloomDirtyMinX - 2) * scaleX));
    const by0 = Math.max(0, Math.floor((this.bloomDirtyMinY - 2) * scaleY));
    const bx1 = Math.min(this.bloomW, Math.ceil((this.bloomDirtyMaxX + 3) * scaleX));
    const by1 = Math.min(this.bloomH, Math.ceil((this.bloomDirtyMaxY + 3) * scaleY));
    const bw = bx1 - bx0;
    const bh = by1 - by0;
    if (bw > 0 && bh > 0) {
      // Exact inverse-mapped source coordinates guarantee exact 1:1 scale & zero sub-pixel drift/flicker next to walls!
      const exactSx = bx0 / scaleX;
      const exactSy = by0 / scaleY;
      const exactSw = bw / scaleX;
      const exactSh = bh / scaleY;
      this.bloomCtx.clearRect(bx0, by0, bw, bh);
      this.bloomCtx.imageSmoothingEnabled = true;
      this.bloomCtx.drawImage(this.glowCanvas, exactSx, exactSy, exactSw, exactSh, bx0, by0, bw, bh);
    }

    this.bloomDirty = false;
    this.bloomDirtyMaxX = -1;
    this.bloomDirtyMaxY = -1;
    this.lastBloomMs = now;
    this.bloomWideDirty = true;
  }

  /** Fast one-time initialization of world textures: pre-fills unexplored fog in 0.2ms & paints ONLY revealed 64x64 tiles! */
  private initWorldTextures(world: World, time: number) {
    const w = world.width;
    const h = world.height;
    const pal = world.level.palette;
    const [bR, bG, bB] = pal.bgRgb;
    const bgPacked = ((255 << 24) | (bB << 16) | (bG << 8) | bR) >>> 0;
    const now = performance.now();

    if (world.stats.mapCleared || w * h <= 200_000) {
      this.tileHadGlow.fill(1);
      this.rebuildWorldTextures(world, time, 0, 0, w - 1, h - 1);
      this.flushBloom(now, w, h, w * h > 300_000, true);
      this.flushBloomWide(now, true);
      return;
    }

    this.imgData32.fill(bgPacked);
    this.glowData32.fill(0);
    this.tileHadGlow.fill(0);
    this.bloomDirty = false;
    this.bloomDirtyMaxX = -1;
    this.offCtx.putImageData(this.imgData, 0, 0);
    this.glowCtx.clearRect(0, 0, w, h);
    this.bloomCtx.clearRect(0, 0, this.bloomW, this.bloomH);
    if (!this.mobile) this.bloomWideCtx.clearRect(0, 0, this.bloomWideW, this.bloomWideH);

    // Paint ONLY 64x64 tiles that have any revealed/exposed pixels (e.g. Nest pocket on fresh map = ~4 tiles = <2ms!)
    const ts = world.dirtyTileSize;
    const rev = world.revealedMask;
    const art = world.artExposed;
    for (let ty = 0; ty < world.dirtyTilesY; ty++) {
      const y0 = ty * ts;
      const y1 = Math.min(h - 1, y0 + ts - 1);
      for (let tx = 0; tx < world.dirtyTilesX; tx++) {
        const x0 = tx * ts;
        const x1 = Math.min(w - 1, x0 + ts - 1);
        let hasVis = false;
        for (let y = y0; y <= y1 && !hasVis; y += 2) {
          const row = y * w;
          for (let x = x0; x <= x1; x += 2) {
            if (rev[row + x] > 0 || art[row + x] === 1) {
              hasVis = true;
              break;
            }
          }
        }
        if (hasVis) {
          this.rebuildWorldTextures(world, time, x0, y0, x1, y1);
        }
      }
    }
    this.flushBloom(now, w, h, true, true);
    this.flushBloomWide(now, true);
  }

  private flushBloomWide(now: number, force = false) {
    if (this.mobile || !this.bloomWideDirty) return;
    if (!force && now - this.lastBloomWideMs < 180) return;
    this.bloomWideCtx.clearRect(0, 0, this.bloomWideW, this.bloomWideH);
    this.bloomWideCtx.imageSmoothingEnabled = true;
    this.bloomWideCtx.drawImage(this.bloomCanvas, 0, 0, this.bloomWideW, this.bloomWideH);
    this.bloomWideDirty = false;
    this.lastBloomWideMs = now;
  }

  render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camera: Camera,
    world: World,
    ants: Ant[],
    particles: ParticleSystem,
    time: number,
    aimPreview: AimPreview | null,
    sugarBurst: { x: number; y: number; progress: number } | null = null,
    scentTrail: ScentPoint[] = [],
    beacon: PheromoneBeacon | null = null,
    evos:
      | boolean
      | {
          worker?: boolean;
          warrior?: boolean;
          scout?: boolean;
          queen?: boolean;
          queenBurnAura?: boolean;
          queenAuraMult?: number;
          phantom?: boolean;
          phantomSparks?: boolean;
          phantomSparkRadius?: number;
        } = false,
    skin: AntSkinId = 'classic',
    acidGlobules: AcidGlobule[] = [],
    quantumRifts: QuantumRift[] = [],
    extras?: {
      floatingTexts?: FloatingText[];
      sonarPulses?: SonarPulse[];
      remainingRadar?: { x: number; y: number }[];
      tapRipples?: TapRipple[];
      trailStyle?: TrailStyleId;
      seismicWaves?: SeismicWave[];
      artResonanceWaves?: ArtResonanceWave[];
      doctrineNestRgb?: [number, number, number];
      artifactBurst?: { x: number; y: number; rgb: [number, number, number]; progress: number } | null;
      clearCrumbleProgress?: number;
    }
  ) {
    const workerEvo = typeof evos === 'boolean' ? evos : Boolean(evos.worker);
    const warriorEvo = typeof evos === 'boolean' ? false : Boolean(evos.warrior);
    const scoutEvo = typeof evos === 'boolean' ? false : Boolean(evos.scout);
    const queenEvo = typeof evos === 'boolean' ? false : Boolean(evos.queen);
    const queenBurnAura = typeof evos === 'boolean' ? false : Boolean(evos.queenBurnAura);
    const queenAuraMult = typeof evos === 'boolean' ? (queenEvo ? 2 : 1) : evos.queenAuraMult || (queenEvo ? 2 : 1);
    const phantomEvo = typeof evos === 'boolean' ? false : Boolean(evos.phantom);
    const phantomSparks = typeof evos === 'boolean' ? false : evos.phantomSparks !== undefined ? Boolean(evos.phantomSparks) : phantomEvo;
    const phantomSparkRadius = typeof evos === 'boolean' ? 5.4 : evos.phantomSparkRadius || 5.4;
    if (world.width !== this.width || world.height !== this.height) {
      this.resizeWorld(world.width, world.height);
    }

    const w = world.width;
    const h = world.height;
    const mobile = this.mobile;
    const now = performance.now();

    const z = camera.zoom;
    const drawX = viewW * 0.5 - camera.x * z;
    const drawY = viewH * 0.5 - camera.y * z;

    // 9-arg viewport-clipped bounds: used both for GPU blit AND zero-lag viewport-clipped pulse updates on huge 930x608 maps!
    const srcX = Math.max(0, Math.floor(-drawX / z) - 1);
    const srcY = Math.max(0, Math.floor(-drawY / z) - 1);
    const srcX2 = Math.min(w, Math.ceil((viewW - drawX) / z) + 1);
    const srcY2 = Math.min(h, Math.ceil((viewH - drawY) / z) + 1);
    const srcW = srcX2 - srcX;
    const srcH = srcY2 - srcY;

    const worldChanged = this.lastWorldRef !== world;
    const dirty = world.visualVersion !== this.lastVisualVersion || world.hasDirtyTiles();
    const elapsedSinceRebuild = now - this.lastRebuildMs;
    const elapsedSincePulse = now - this.lastPulseMs;
    const isGiantMap = w * h > 300_000;
    // Desktop flushes visible dirty tiles IMMEDIATELY (0ms lag so tunnels never lag behind ants or pop suddenly!)
    const dirtyInterval = mobile ? 36 : 0;
    const clearShimmerInterval = mobile ? 180 : isGiantMap ? 220 : 75;
    const forceBurstRebuild = dirty && sugarBurst !== null && sugarBurst.progress < 0.08;

    // ZERO CPU rebuilds on panning or zooming! Viewport-prioritized, frame-budgeted 64x64 tile uploads keep 60 FPS even with 700 ants!
    if (worldChanged || forceBurstRebuild) {
      world.consumeDirtyTiles();
      this.initWorldTextures(world, time);
      this.lastWorldRef = world;
      this.lastVisualVersion = world.visualVersion;
      this.lastRebuildMs = now;
      this.lastPulseMs = now;
    } else if (dirty && elapsedSinceRebuild >= dirtyInterval) {
      const maxTilesPerFrame = mobile ? 12 : isGiantMap ? 20 : 36;
      const batch = world.consumeDirtyTilesBudgeted(srcX, srcY, Math.min(w - 1, srcX2), Math.min(h - 1, srcY2), maxTilesPerFrame);
      if (batch) {
        if (batch.full) {
          this.initWorldTextures(world, time);
        } else {
          for (let i = 0; i < batch.tiles.length; i++) {
            const tile = batch.tiles[i];
            this.rebuildWorldTextures(world, time, tile.x0, tile.y0, tile.x1, tile.y1);
          }
          this.flushBloom(now, w, h, isGiantMap, false);
          this.flushBloomWide(now, false);
        }
      }
      this.lastVisualVersion = world.visualVersion;
      this.lastRebuildMs = now;
    } else if (world.stats.mapCleared && elapsedSincePulse >= clearShimmerInterval && srcW > 0 && srcH > 0) {
      // Iridescent shimmer ONLY on 100%-cleared maps, throttled cleanly!
      this.rebuildWorldTextures(world, time, srcX, srcY, Math.min(w - 1, srcX2), Math.min(h - 1, srcY2));
      this.flushBloom(now, w, h, isGiantMap, true);
      this.flushBloomWide(now, false);
      this.lastPulseMs = now;
    } else {
      if (this.bloomDirty) this.flushBloom(now, w, h, isGiantMap, false);
      if (this.bloomWideDirty) this.flushBloomWide(now, false);
    }

    // Fill outer canvas with continuous textured subterranean rock blocks, crumbling outward into the cosmic starfield at 100% clear!
    const crumbleP = extras?.clearCrumbleProgress ?? (world.stats.mapCleared ? 1 : 0);
    if (world.stats.mapCleared) {
      this.drawCosmicClearBackdrop(ctx, viewW, viewH, camera, time, world.level.id);
      if (crumbleP < 0.995) {
        const cx = drawX + w * 0.5 * z;
        const cy = drawY + h * 0.5 * z;
        const maxR = Math.hypot(Math.max(cx, viewW - cx), Math.max(cy, viewH - cy)) + 40;
        const curR = Math.max(12, Math.pow(crumbleP, 0.85) * maxR);

        // Draw still-intact outer rock blocks strictly OUTSIDE the expanding jagged fracture wave!
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, viewW, viewH);
        const segs = 48;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const jag = 1 + 0.055 * Math.sin(a * 9 + 1.1) + 0.035 * Math.cos(a * 17 - 0.7);
          const rx = cx + Math.cos(a) * curR * jag;
          const ry = cy + Math.sin(a) * curR * jag;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.clip('evenodd');
        this.drawOuterRockBackdrop(ctx, viewW, viewH, drawX, drawY, z, world);
        ctx.restore();

        // Luminous fracture shock-ring right along the crumbling rock edge!
        const fade = Math.max(0, 1 - crumbleP);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 226, 132, ${0.82 * fade})`;
        ctx.lineWidth = Math.max(2.5, 6 * fade);
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const jag = 1 + 0.055 * Math.sin(a * 9 + 1.1) + 0.035 * Math.cos(a * 17 - 0.7);
          const rx = cx + Math.cos(a) * curR * jag;
          const ry = cy + Math.sin(a) * curR * jag;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Exact Fog of War fill beyond map canvas so map boundaries are 100% indistinguishable until ants reach them!
      const [bgR, bgG, bgB] = world.level.palette.bgRgb;
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.save();
    if (srcW > 0 && srcH > 0) {
      const dstX = drawX + srcX * z;
      const dstY = drawY + srcY * z;
      const dstW = srcW * z;
      const dstH = srcH * z;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.offscreen, srcX, srcY, srcW, srcH, dstX, dstY, dstW, dstH);

      // Hardware bilinear bloom pass (skip redundant 3rd glowCanvas overdraw on giant maps for locked 60 FPS!)
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;

      const bSx = (srcX / w) * this.bloomW;
      const bSy = (srcY / h) * this.bloomH;
      const bSw = (srcW / w) * this.bloomW;
      const bSh = (srcH / h) * this.bloomH;

      if (mobile) {
        ctx.globalAlpha = world.stats.mapCleared ? 0.72 : 0.48;
        ctx.drawImage(this.bloomCanvas, bSx, bSy, bSw, bSh, dstX, dstY, dstW, dstH);
      } else {
        const bwSx = (srcX / w) * this.bloomWideW;
        const bwSy = (srcY / h) * this.bloomWideH;
        const bwSw = (srcW / w) * this.bloomWideW;
        const bwSh = (srcH / h) * this.bloomWideH;
        ctx.globalAlpha = world.stats.mapCleared ? 0.62 : 0.42;
        ctx.drawImage(this.bloomWideCanvas, bwSx, bwSy, bwSw, bwSh, dstX, dstY, dstW, dstH);

        ctx.globalAlpha = world.stats.mapCleared ? 0.56 : 0.4;
        ctx.drawImage(this.bloomCanvas, bSx, bSy, bSw, bSh, dstX, dstY, dstW, dstH);

        if (!isGiantMap) {
          ctx.globalAlpha = world.stats.mapCleared ? 0.34 : 0.22;
          ctx.drawImage(this.glowCanvas, srcX, srcY, srcW, srcH, dstX, dstY, dstW, dstH);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Highlight ONLY the single Skill Crystal currently being fractured by the Crystal Magnet blessing!
    if (!world.stats.mapCleared && world.magnetTargetCoord) {
      const mt = world.magnetTargetCoord;
      const idx = mt.y * w + mt.x;
      if (world.cells[idx] === CellType.SkillCrystal && world.revealedMask[idx] >= 60) {
        const gx = drawX + (mt.x + 0.5) * z;
        const gy = drawY + (mt.y + 0.5) * z;
        if (gx >= -24 && gx <= viewW + 24 && gy >= -24 && gy <= viewH + 24) {
          const pulse = 0.65 + 0.35 * Math.sin(time * 6.0);
          const ringR = Math.max(6, z * (2.2 + 0.5 * pulse));
          ctx.strokeStyle = `rgba(92, 238, 255, ${0.85 * pulse})`;
          ctx.lineWidth = Math.max(1.5, z * 0.28);
          ctx.beginPath();
          ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(210, 120, 255, ${0.32 * pulse})`;
          ctx.beginPath();
          ctx.arc(gx, gy, Math.max(3, z * 1.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Magical pulsing halo around a revealed uncollected Secret Artifact!
    if (
      world.artifactDef &&
      !world.stats.artifactCollected &&
      world.artifactX > 0 &&
      (world.artifactExposed || world.revealedMask[world.artifactY * w + world.artifactX] > 55)
    ) {
      const ax = drawX + (world.artifactX + 0.5) * camera.zoom;
      const ay = drawY + (world.artifactY + 0.5) * camera.zoom;
      const [ar, ag, ab] = world.artifactDef.rgb;
      const ringR = Math.max(8, camera.zoom * (2.6 + 0.65 * Math.sin(time * 4)));
      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.72)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, ay, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting golden sparkle dots
      for (let s = 0; s < 3; s++) {
        const ang = time * 2.6 + (s * Math.PI * 2) / 3;
        ctx.fillStyle = '#fff5c2';
        ctx.beginPath();
        ctx.arc(ax + Math.cos(ang) * ringR, ay + Math.sin(ang) * ringR, Math.max(1.5, camera.zoom * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subterranean Outposts (Carved Octagonal Sanctuary Wayshrines!)
    if (world.outposts.length > 0) {
      const drawOctagon = (cx: number, cy: number, r: number) => {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          const vx = cx + Math.cos(a) * r;
          const vy = cy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      };
      for (let i = 0; i < world.outposts.length; i++) {
        const o = world.outposts[i];
        const ox = drawX + o.x * camera.zoom;
        const oy = drawY + o.y * camera.zoom;
        const rev = world.revealedMask[o.y * w + o.x] || 0;
        if (!o.captured && rev < 30 && !world.stats.mapCleared) continue;
        if (ox < -60 || ox > viewW + 60 || oy < -60 || oy > viewH + 60) continue;
        const rad = Math.max(11, camera.zoom * 4.4);
        const pulse = 0.72 + 0.28 * Math.sin(time * 3.2 + o.id);
        ctx.save();
        if (o.captured) {
          const role = o.role || 'barracks';
          const aCfg = o.assignedAnt ? ANT_TYPES[o.assignedAnt] : null;
          const ringColor =
            role === 'synthesizer'
              ? '#5ce8ff'
              : role === 'accelerator'
                ? '#7dffb2'
                : aCfg
                  ? aCfg.color
                  : '#f5ca6b';
          if (role === 'accelerator') {
            ctx.strokeStyle = `rgba(110, 255, 178, ${0.22 + 0.12 * pulse})`;
            ctx.lineWidth = Math.max(1.2, camera.zoom * 0.22);
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.arc(ox, oy, 34 * camera.zoom, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          // Carved obsidian octagonal plinth + gilded brass trim
          ctx.fillStyle = role !== 'barracks' || o.assignedAnt ? 'rgba(18, 26, 36, 0.84)' : 'rgba(38, 28, 16, 0.86)';
          drawOctagon(ox, oy, rad);
          ctx.fill();
          ctx.strokeStyle = '#d9a44c';
          ctx.lineWidth = Math.max(2, camera.zoom * 0.42);
          ctx.stroke();
          // Inner glowing assignment ring
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = Math.max(1.4, camera.zoom * 0.28);
          drawOctagon(ox, oy, rad * (0.76 + 0.06 * pulse));
          ctx.stroke();
          // Crisp gilded role badge inside captured outpost
          ctx.fillStyle = '#fff5d4';
          ctx.font = `800 ${Math.max(10, Math.min(16, Math.round(rad * 0.62)))}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const badge =
            role === 'synthesizer'
              ? '♦'
              : role === 'accelerator'
                ? '»'
                : o.assignedAnt && OUTPOST_QUOTAS[o.assignedAnt]
                  ? `×${OUTPOST_QUOTAS[o.assignedAnt]}`
                  : '?';
          ctx.fillText(badge, ox, oy);
        } else {
          // Dormant ancient wayshrine glinting softly in revealed fog
          ctx.strokeStyle = `rgba(245, 202, 107, ${0.52 * pulse})`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          drawOctagon(ox, oy, rad * 0.88);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    // Subterranean Parasites (Detailed segmented subterranean tick / armored larva-centipede with mandibles & writhing legs!)
    if (world.parasites.length > 0) {
      for (let i = 0; i < world.parasites.length; i++) {
        const pr = world.parasites[i];
        if (pr.dead) continue;
        const rev = world.revealedMask[pr.y * w + pr.x] || 0;
        if (!pr.awake && rev < 40) continue;
        const px = drawX + pr.x * camera.zoom;
        const py = drawY + pr.y * camera.zoom;
        if (px < -48 || px > viewW + 48 || py < -48 || py > viewH + 48) continue;
        const rad = Math.max(6, camera.zoom * (pr.kind === 'tick' ? 3.2 : 2.8));
        const pulse = 0.88 + 0.12 * Math.sin(time * (pr.awake ? 5.6 : 2.2) + pr.id);
        ctx.save();
        ctx.translate(px, py);
        if (!pr.awake) {
          // Organic fibrous subterranean cocoon with mycelium roots & pulsing dormant larva silhouette!
          ctx.strokeStyle = 'rgba(176, 82, 146, 0.45)';
          ctx.lineWidth = Math.max(1, rad * 0.16);
          for (let r = 0; r < 6; r++) {
            const a = (r / 6) * Math.PI * 2 + pr.id;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rad * 0.7, Math.sin(a) * rad * 0.7);
            ctx.quadraticCurveTo(
              Math.cos(a + 0.3) * rad * 1.1,
              Math.sin(a + 0.3) * rad * 1.1,
              Math.cos(a) * rad * 1.45,
              Math.sin(a) * rad * 1.45
            );
            ctx.stroke();
          }
          const cocGrad = ctx.createRadialGradient(-rad * 0.25, -rad * 0.25, rad * 0.1, 0, 0, rad * 1.1);
          cocGrad.addColorStop(0, 'rgba(178, 86, 152, 0.82)');
          cocGrad.addColorStop(0.6, 'rgba(84, 24, 68, 0.86)');
          cocGrad.addColorStop(1, 'rgba(32, 10, 28, 0.92)');
          ctx.fillStyle = cocGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, rad * 1.05 * pulse, rad * 0.82 * pulse, (pr.id % 5) * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(232, 128, 192, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(24, 6, 20, 0.65)';
          ctx.lineWidth = Math.max(1.5, rad * 0.26);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.42, 0.3, Math.PI * 1.35);
          ctx.stroke();
        } else {
          // Awake armored subterranean tick/centipede parasite!
          const isHit = pr.hitFlash > 0.1;
          const poisoned = pr.poisonTimer > 0;
          const heading = Math.sin(time * 1.4 + pr.id * 2.1) * 0.55 + (pr.id % 6) * 1.05;
          ctx.rotate(heading);

          ctx.fillStyle = poisoned ? 'rgba(116, 255, 76, 0.2)' : 'rgba(210, 32, 88, 0.2)';
          ctx.beginPath();
          ctx.arc(0, 0, rad * 1.75 * pulse, 0, Math.PI * 2);
          ctx.fill();

          // 8 jointed scuttling chitinous legs
          ctx.strokeStyle = isHit ? '#ffffff' : poisoned ? '#9cff52' : '#d6457a';
          ctx.lineWidth = Math.max(1.1, rad * 0.18);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let leg = 0; leg < 4; leg++) {
            const lx = (leg - 1.5) * rad * 0.46;
            const sw = Math.sin(time * 9 + leg * 1.6 + pr.id) * rad * 0.22;
            const reach = rad * (leg === 0 || leg === 3 ? 1.15 : 1.38);
            ctx.moveTo(lx, -rad * 0.35);
            ctx.lineTo(lx + sw * 0.5, -reach * 0.72);
            ctx.lineTo(lx - rad * 0.25 + sw, -reach);
            ctx.moveTo(lx, rad * 0.35);
            ctx.lineTo(lx - sw * 0.5, reach * 0.72);
            ctx.lineTo(lx - rad * 0.25 - sw, reach);
          }
          ctx.stroke();

          // 3–4 writhing armored chitinous body segments
          const segs = pr.kind === 'tick' ? 3 : 4;
          for (let sIdx = segs - 1; sIdx >= 0; sIdx--) {
            const t = sIdx / Math.max(1, segs - 1);
            const sx = (0.55 - t * 1.45) * rad;
            const sy = Math.sin(time * 6.5 - sIdx * 1.1 + pr.id) * rad * (sIdx === 0 ? 0.05 : 0.14);
            const sRx = rad * (sIdx === 0 ? 0.52 : sIdx === 1 ? 0.68 : 0.56 - t * 0.12);
            const sRy = rad * (pr.kind === 'tick' && sIdx === 1 ? 0.78 : sIdx === 0 ? 0.48 : 0.62 - t * 0.12);
            const sg = ctx.createRadialGradient(sx + sRx * 0.2, sy - sRy * 0.28, sRy * 0.1, sx, sy, sRx * 1.1);
            if (isHit) {
              sg.addColorStop(0, '#ffffff');
              sg.addColorStop(1, '#ff9ec4');
            } else if (poisoned) {
              sg.addColorStop(0, '#98e650');
              sg.addColorStop(0.55, '#3b5c1e');
              sg.addColorStop(1, '#18240c');
            } else if (pr.kind === 'tick') {
              sg.addColorStop(0, '#a82864');
              sg.addColorStop(0.55, '#4c0f30');
              sg.addColorStop(1, '#1d0512');
            } else {
              sg.addColorStop(0, '#9c2d58');
              sg.addColorStop(0.55, '#421026');
              sg.addColorStop(1, '#18050e');
            }
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.ellipse(sx, sy, sRx, sRy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = poisoned ? 'rgba(166, 255, 77, 0.7)' : 'rgba(255, 112, 162, 0.55)';
            ctx.lineWidth = Math.max(0.85, rad * 0.1);
            ctx.stroke();

            if (sIdx > 0) {
              ctx.fillStyle = poisoned ? '#c4ff6b' : '#ff4d8d';
              ctx.beginPath();
              ctx.arc(sx, sy - sRy * 0.2, Math.max(1.2, rad * 0.14 * pulse), 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Curved predatory pincer mandibles
          const snap = 0.22 + 0.18 * Math.abs(Math.sin(time * 7 + pr.id));
          ctx.strokeStyle = '#ffdf9e';
          ctx.lineWidth = Math.max(1.3, rad * 0.2);
          ctx.beginPath();
          ctx.moveTo(rad * 0.92, -rad * 0.26);
          ctx.quadraticCurveTo(rad * 1.48, -rad * (0.45 + snap * 0.5), rad * 1.58, -rad * 0.08);
          ctx.moveTo(rad * 0.92, rad * 0.26);
          ctx.quadraticCurveTo(rad * 1.48, rad * (0.45 + snap * 0.5), rad * 1.58, rad * 0.08);
          ctx.stroke();

          // Cluster of 4 glowing predatory eyes
          ctx.fillStyle = '#ffe866';
          const eyeR = Math.max(1.0, rad * 0.14);
          ctx.beginPath();
          ctx.arc(rad * 0.72, -rad * 0.24, eyeR, 0, Math.PI * 2);
          ctx.arc(rad * 0.72, rad * 0.24, eyeR, 0, Math.PI * 2);
          ctx.arc(rad * 0.5, -rad * 0.34, eyeR * 0.7, 0, Math.PI * 2);
          ctx.arc(rad * 0.5, rad * 0.34, eyeR * 0.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(-heading);
          if (pr.hp < pr.maxHp) {
            const bw = Math.max(22, rad * 3.1);
            const bh = Math.max(3, Math.min(5, rad * 0.32));
            const bx = -bw * 0.5;
            const by = -rad * 1.8 - bh;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = poisoned ? '#9eff45' : '#ff4d7d';
            ctx.fillRect(bx, by, bw * Math.max(0, pr.hp / pr.maxHp), bh);
          }
        }
        ctx.restore();
      }
    }

    // Phase Ant Quantum Rifts (5s shimmering boost portals for Scout/Worker combos!)
    if (quantumRifts.length > 0) {
      ctx.save();
      for (let i = 0; i < quantumRifts.length; i++) {
        const rf = quantumRifts[i];
        const rx = drawX + rf.x * camera.zoom;
        const ry = drawY + rf.y * camera.zoom;
        const alpha = Math.min(1, rf.life / Math.max(1, rf.maxLife * 0.35));
        const r = Math.max(6, camera.zoom * 4.2);
        ctx.strokeStyle = `rgba(115, 245, 255, ${0.72 * alpha})`;
        ctx.lineWidth = Math.max(1.3, camera.zoom * 0.28);
        ctx.beginPath();
        ctx.arc(rx, ry, r, time * 2.5, time * 2.5 + Math.PI * 1.4);
        ctx.stroke();
        ctx.strokeStyle = `rgba(205, 130, 255, ${0.55 * alpha})`;
        ctx.beginPath();
        ctx.arc(rx, ry, r * 0.68, -time * 3.2, -time * 3.2 + Math.PI * 1.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Evolved Scout Homing Acid Globules flying across open caverns!
    if (acidGlobules.length > 0) {
      ctx.save();
      for (let i = 0; i < acidGlobules.length; i++) {
        const g = acidGlobules[i];
        const gx = drawX + g.x * camera.zoom;
        const gy = drawY + g.y * camera.zoom;
        const r = Math.max(2.4, camera.zoom * 0.75);
        ctx.fillStyle = 'rgba(135, 255, 82, 0.88)';
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2ffba';
        ctx.beginPath();
        ctx.arc(gx, gy, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Epic Cinematic Diamond-Sugar Discovery Sequence: Impact Flash + Cathedral God-Rays + 4 Prismatic Shockwaves + Levitating Shards!
    if (sugarBurst && sugarBurst.progress >= 0 && sugarBurst.progress < 1) {
      const p = sugarBurst.progress;
      const sx = drawX + (sugarBurst.x + 0.5) * camera.zoom;
      const sy = drawY + (sugarBurst.y + 0.5) * camera.zoom;
      const fade = Math.pow(1 - p, 1.25);

      // 1. Brief dramatic golden-white full-screen impact flash veil (p = 0..0.24)
      if (p < 0.24) {
        const flashAlpha = Math.pow(1 - p / 0.24, 1.6) * 0.42;
        const flashGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(viewW, viewH) * 0.82);
        flashGrad.addColorStop(0, `rgba(255, 255, 240, ${Math.min(0.65, flashAlpha * 1.4)})`);
        flashGrad.addColorStop(0.35, `rgba(255, 232, 130, ${flashAlpha})`);
        flashGrad.addColorStop(1, 'rgba(255, 210, 90, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // 2. 12 rotating golden & diamond-cyan cathedral god-rays reusing ONLY 2 radial gradients (zero GC/GPU churn!)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 0.62);
      const beamLen = Math.max(140, Math.min(Math.max(viewW, viewH) * 0.8, camera.zoom * (20 + p * 42)));
      const minorLen = beamLen * 0.78;
      const majorPulse = 0.88 + 0.12 * Math.sin(time * 5.2);
      const minorPulse = 0.88 + 0.12 * Math.cos(time * 6.0);

      const majorGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, beamLen);
      majorGrad.addColorStop(0, `rgba(255, 254, 232, ${0.68 * fade * majorPulse})`);
      majorGrad.addColorStop(0.42, `rgba(255, 224, 102, ${0.34 * fade * majorPulse})`);
      majorGrad.addColorStop(1, 'rgba(255, 224, 102, 0)');

      ctx.fillStyle = majorGrad;
      ctx.beginPath();
      for (let r = 0; r < 6; r++) {
        const ang = (r / 6) * Math.PI * 2;
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, beamLen, ang - 0.105, ang + 0.105);
        ctx.closePath();
      }
      ctx.fill();

      const minorGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, minorLen);
      minorGrad.addColorStop(0, `rgba(215, 252, 255, ${0.5 * fade * minorPulse})`);
      minorGrad.addColorStop(0.45, `rgba(110, 234, 255, ${0.24 * fade * minorPulse})`);
      minorGrad.addColorStop(1, 'rgba(110, 234, 255, 0)');

      ctx.fillStyle = minorGrad;
      ctx.beginPath();
      for (let r = 0; r < 6; r++) {
        const ang = ((r + 0.5) / 6) * Math.PI * 2;
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, minorLen, ang - 0.055, ang + 0.055);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();

      // 3. 4 staggered chromatic shockwave rings (white flash -> gold -> ice cyan -> prism violet!)
      const ringColors: [number, number, number][] = [
        [255, 255, 240],
        [255, 228, 112],
        [145, 245, 255],
        [226, 155, 255]
      ];
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        const wp = Math.max(0, Math.min(1, (p - wIdx * 0.095) / 0.68));
        if (wp <= 0 || wp >= 1) continue;
        const eased = 1 - Math.pow(1 - wp, 2.5);
        const rad = Math.max(14, camera.zoom * (2.5 + eased * (26 + wIdx * 11)));
        const alpha = (1 - wp) * (wIdx === 0 ? 0.96 : 0.72);
        const [rr, rg, rb] = ringColors[wIdx];
        ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${alpha})`;
        ctx.lineWidth = Math.max(1.6, (1 - wp) * (wIdx === 0 ? 5.5 : 4.0));
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Levitating diamond crystal shards rising majestically from the Sugar cube!
      const shardCount = 12;
      for (let k = 0; k < shardCount; k++) {
        const seed = k * 2.39996;
        const rise = ((p * 2.4 + (k % 5) * 0.17) % 1);
        const driftX = Math.cos(seed + time * 1.4) * camera.zoom * (1.8 + rise * 4.6);
        const driftY = -rise * camera.zoom * 14.5 + Math.sin(seed) * camera.zoom * 1.8;
        const shAlpha = Math.sin(rise * Math.PI) * fade * 0.95;
        if (shAlpha <= 0.02) continue;
        const sz = Math.max(2.6, camera.zoom * (0.48 + (k % 3) * 0.16));
        const px = sx + driftX;
        const py = sy + driftY;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(time * 2.4 + seed);
        ctx.fillStyle = k % 3 === 0 ? `rgba(175, 248, 255, ${shAlpha})` : `rgba(255, 242, 168, ${shAlpha})`;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.35);
        ctx.lineTo(sz * 0.75, 0);
        ctx.lineTo(0, sz * 1.35);
        ctx.lineTo(-sz * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. Cut-diamond diffraction starburst cross (+ and × spikes) + radiant core!
      const coreR = Math.max(22, camera.zoom * (6.2 + Math.sin(p * Math.PI) * 5.8));
      const coreGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, coreR);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
      coreGrad.addColorStop(0.38, `rgba(255, 238, 148, ${0.52 * fade})`);
      coreGrad.addColorStop(1, 'rgba(255, 234, 138, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, coreR, 0, Math.PI * 2);
      ctx.fill();

      const spikeLen = Math.max(36, camera.zoom * (8.5 + Math.sin(p * Math.PI) * 8.5));
      const spGrad = ctx.createLinearGradient(-spikeLen, 0, spikeLen, 0);
      spGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      spGrad.addColorStop(0.5, `rgba(255, 254, 235, ${0.92 * fade})`);
      spGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.sin(time * 2.2) * 0.12);
      ctx.fillStyle = spGrad;
      for (let sp = 0; sp < 4; sp++) {
        ctx.rotate(Math.PI * 0.25);
        const len = sp % 2 === 0 ? spikeLen : spikeLen * 0.62;
        const wHalf = Math.max(1.8, camera.zoom * (sp % 2 === 0 ? 0.34 : 0.22));
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(0, -wHalf);
        ctx.lineTo(len, 0);
        ctx.lineTo(0, wHalf);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (world.stats.sugarFound) {
      // Ongoing subtle jewel shimmer halo on the discovered Sugar cube
      const sx = drawX + (world.sugarX + 0.5) * camera.zoom;
      const sy = drawY + (world.sugarY + 0.5) * camera.zoom;
      const pulseR = Math.max(10, camera.zoom * (3.2 + 0.6 * Math.sin(time * 3.8)));
      ctx.strokeStyle = 'rgba(255, 236, 138, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cinematic Secret Artifact Discovery Celebration (smooth glowing rings, rays & floating sparkles!)
    const artBurst = extras?.artifactBurst;
    if (artBurst && artBurst.progress >= 0 && artBurst.progress < 1) {
      const p = artBurst.progress;
      const ax = drawX + (artBurst.x + 0.5) * camera.zoom;
      const ay = drawY + (artBurst.y + 0.5) * camera.zoom;
      const [ar, ag, ab] = artBurst.rgb;
      const fade = Math.pow(1 - p, 1.15);
      ctx.save();
      ctx.translate(ax, ay);
      const beamLen = Math.max(64, camera.zoom * (10 + p * 18));
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, beamLen);
      rg.addColorStop(0, `rgba(255, 252, 232, ${0.85 * fade})`);
      rg.addColorStop(0.4, `rgba(${ar}, ${ag}, ${ab}, ${0.42 * fade})`);
      rg.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, beamLen, 0, Math.PI * 2);
      ctx.fill();

      // 8 slowly rotating discovery rays
      ctx.rotate(time * 0.9);
      ctx.fillStyle = `rgba(255, 244, 198, ${0.42 * fade})`;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, beamLen * 0.92, a - 0.08, a + 0.08);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3 expanding concentric relic rings
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rp = Math.max(0, Math.min(1, (p - rIdx * 0.12) / 0.72));
        if (rp <= 0 || rp >= 1) continue;
        const rad = Math.max(10, camera.zoom * (2 + rp * (14 + rIdx * 6)));
        ctx.strokeStyle = rIdx === 0 ? `rgba(255, 250, 214, ${(1 - rp) * 0.9})` : `rgba(${ar}, ${ag}, ${ab}, ${(1 - rp) * 0.75})`;
        ctx.lineWidth = Math.max(1.5, (1 - rp) * 3.6);
        ctx.beginPath();
        ctx.arc(ax, ay, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Lingering golden trajectory ribbon left by Ищейка (clearly shows direction toward Sugar!)
    if (scentTrail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < scentTrail.length; i++) {
        const a = scentTrail[i - 1];
        const b = scentTrail[i];
        if (Math.hypot(b.x - a.x, b.y - a.y) > 16) continue;
        const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
        const ax = drawX + a.x * camera.zoom;
        const ay = drawY + a.y * camera.zoom;
        const bx = drawX + b.x * camera.zoom;
        const by = drawY + b.y * camera.zoom;

        ctx.strokeStyle = `rgba(255, 224, 110, ${alpha * 0.72})`;
        ctx.lineWidth = Math.max(1.8, camera.zoom * 0.55);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Crisp golden chevron direction tick every 4 segments so vector toward Sugar is unmistakable!
        if (i % 4 === 0 && alpha > 0.12) {
          const ang = Math.atan2(by - ay, bx - ax);
          const sz = Math.max(4, camera.zoom * 1.15);
          ctx.strokeStyle = `rgba(255, 248, 195, ${alpha * 0.9})`;
          ctx.lineWidth = Math.max(1.3, camera.zoom * 0.3);
          ctx.beginPath();
          ctx.moveTo(bx - Math.cos(ang - 0.55) * sz, by - Math.sin(ang - 0.55) * sz);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx - Math.cos(ang + 0.55) * sz, by - Math.sin(ang + 0.55) * sz);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Pulsing Pheromone Beacon (attracts free Workers & Queen Brood for 30s with radial countdown ring!)
    if (beacon) {
      const bx = drawX + beacon.x * camera.zoom;
      const by = drawY + beacon.y * camera.zoom;
      const frac = Math.max(0, Math.min(1, beacon.timeLeft / Math.max(1, beacon.maxDuration)));
      const fade = beacon.timeLeft < 3 ? Math.max(0.25, beacon.timeLeft / 3) : 1;
      const wave1 = (time * 0.75) % 1;
      const wave2 = (time * 0.75 + 0.5) % 1;
      for (const wv of [wave1, wave2]) {
        const rad = Math.max(8, camera.zoom * (2.5 + wv * 10));
        ctx.strokeStyle = `rgba(66, 245, 197, ${(1 - wv) * 0.7 * fade})`;
        ctx.lineWidth = Math.max(1.4, (1 - wv) * 2.6);
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Crisp radial remaining-time arc right around the beacon!
      const ringR = Math.max(11, camera.zoom * 3.1);
      ctx.strokeStyle = `rgba(66, 245, 197, ${0.22 * fade})`;
      ctx.lineWidth = Math.max(1.8, camera.zoom * 0.32);
      ctx.beginPath();
      ctx.arc(bx, by, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(145, 255, 224, ${0.92 * fade})`;
      ctx.lineWidth = Math.max(2.2, camera.zoom * 0.38);
      ctx.beginPath();
      ctx.arc(bx, by, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(66, 245, 197, ${0.26 * fade})`;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(7, camera.zoom * 2.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(168, 255, 234, ${fade})`;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2.6, camera.zoom * 0.75), 0, Math.PI * 2);
      ctx.fill();
    }

    // Queen royal buff aura OR Swarm Empress scorching burn aura rings!
    for (let i = 0; i < ants.length; i++) {
      const ant = ants[i];
      if (ant.type !== 'queen') continue;
      const qx = drawX + ant.x * camera.zoom;
      const qy = drawY + ant.y * camera.zoom;
      const auraR = QUEEN_AURA_RADIUS * queenAuraMult * (ant.riderBuffed ? 1.25 : 1) * camera.zoom;
      if (qx + auraR < -10 || qx - auraR > viewW + 10 || qy + auraR < -10 || qy - auraR > viewH + 10) continue;
      const pulse = 0.22 + 0.12 * Math.sin(time * (queenBurnAura ? 5.2 : 3.4) + ant.id);
      if (queenBurnAura) {
        ctx.fillStyle = `rgba(255, 96, 36, ${pulse * 0.34})`;
        ctx.beginPath();
        ctx.arc(qx, qy, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 168, 56, ${pulse + 0.26})`;
        ctx.lineWidth = Math.max(1.2, camera.zoom * 0.26);
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.arc(qx, qy, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 76, 128, ${pulse * 0.7})`;
        ctx.lineWidth = Math.max(0.9, camera.zoom * 0.16);
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(qx, qy, auraR * 0.72, time * 1.4, time * 1.4 + Math.PI * 1.65);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = queenEvo ? `rgba(240, 105, 255, ${pulse * 0.28})` : `rgba(224, 75, 255, ${pulse * 0.22})`;
        ctx.beginPath();
        ctx.arc(qx, qy, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = queenEvo ? `rgba(255, 224, 120, ${pulse + 0.18})` : `rgba(255, 200, 120, ${pulse + 0.12})`;
        ctx.lineWidth = Math.max(1.1, camera.zoom * (queenEvo ? 0.24 : 0.2));
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(qx, qy, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Plasma-charged Scout halos (when Plasma Ricochet alt-evolution builds stacks!)
    for (let i = 0; i < ants.length; i++) {
      const ant = ants[i];
      if (ant.type !== 'scout' || !ant.plasmaStacks || ant.plasmaStacks <= 0) continue;
      const sx = drawX + ant.x * camera.zoom;
      const sy = drawY + ant.y * camera.zoom;
      if (sx < -24 || sx > viewW + 24 || sy < -24 || sy > viewH + 24) continue;
      const frac = Math.min(1, ant.plasmaStacks / 6);
      const pr = Math.max(4, camera.zoom * (1.5 + frac * 1.2));
      ctx.strokeStyle = `rgba(92, 245, 255, ${0.38 + frac * 0.48})`;
      ctx.lineWidth = Math.max(1.0, camera.zoom * 0.22);
      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.stroke();
      if (ant.plasmaStacks >= 3) {
        ctx.strokeStyle = `rgba(245, 92, 255, ${0.35 + frac * 0.35})`;
        ctx.beginPath();
        ctx.arc(sx, sy, pr * 0.68, time * 4, time * 4 + Math.PI * 1.3);
        ctx.stroke();
      }
    }

    // Phase Ant Quantum Sparks field (only when Quantum Sparks branch is chosen!)
    if (phantomSparks) {
      const sparkFieldR = phantomSparkRadius * camera.zoom;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < ants.length; i++) {
        const ant = ants[i];
        if (ant.type !== 'phantom') continue;
        const px = drawX + ant.x * camera.zoom;
        const py = drawY + ant.y * camera.zoom;
        if (px + sparkFieldR < -12 || px - sparkFieldR > viewW + 12 || py + sparkFieldR < -12 || py - sparkFieldR > viewH + 12) continue;

        const pulse = 0.78 + 0.22 * Math.sin(time * 3.8 + ant.id);
        // Subtle calm quantum field rim
        ctx.fillStyle = `rgba(98, 224, 245, ${0.06 * pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, sparkFieldR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(130, 232, 255, ${0.24 * pulse})`;
        ctx.lineWidth = Math.max(0.8, camera.zoom * 0.13);
        ctx.beginPath();
        ctx.arc(px, py, sparkFieldR, 0, Math.PI * 2);
        ctx.stroke();

        // 3 calm smoothly rotating electric arcs (gentle cadence, easy on the eyes!)
        const tickBucket = Math.floor(time * 5.5);
        for (let b = 0; b < 3; b++) {
          const seed = ant.id * 29 + b * 19 + tickBucket * 11;
          const h1 = Math.sin(seed * 12.9898) * 43758.5453;
          const f1 = h1 - Math.floor(h1);
          const h2 = Math.sin((seed + 7) * 78.233) * 43758.5453;
          const f2 = h2 - Math.floor(h2);
          const ang = (b / 3) * Math.PI * 2 + time * 0.9 + f1 * 0.55;
          const reach = sparkFieldR * (0.68 + f2 * 0.3);
          const midAng = ang + (f1 - 0.5) * 0.36;
          const midR = reach * 0.54;
          const mx = px + Math.cos(midAng) * midR;
          const my = py + Math.sin(midAng) * midR;
          const ex = px + Math.cos(ang) * reach;
          const ey = py + Math.sin(ang) * reach;

          ctx.strokeStyle = `rgba(145, 240, 255, ${0.56 * pulse})`;
          ctx.lineWidth = Math.max(0.9, camera.zoom * 0.15);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.fillStyle = `rgba(220, 252, 255, ${0.72 * pulse})`;
          ctx.beginPath();
          ctx.arc(ex, ey, Math.max(0.9, camera.zoom * 0.17), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Floating particles (fast crisp pixel squares when zoomed out or dense; soft circles close-up!)
    const useFastParticles = mobile || z < 3.6 || particles.particles.length > 60;
    const pArr = particles.particles;
    for (let i = 0; i < pArr.length; i++) {
      const pt = pArr[i];
      const sx = drawX + pt.x * z;
      const sy = drawY + pt.y * z;
      if (sx < -12 || sx > viewW + 12 || sy < -12 || sy > viewH + 12) continue;
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      const rad = Math.max(1.4, pt.size * z * 0.4);
      ctx.fillStyle = `rgba(${pt.r},${pt.g},${pt.b},${alpha.toFixed(2)})`;
      if (pt.shard) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(pt.rot || 0);
        ctx.fillRect(-rad * 1.15, -rad * 0.6, rad * 2.3, rad * 1.2);
        ctx.restore();
      } else if (useFastParticles) {
        const d = rad * 2;
        ctx.fillRect(sx - rad, sy - rad, d, d);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalCompositeOperation = 'source-over';

    // Delicate, subtle pixel-aligned shimmer wake for Shop Trail Styles (crisp 2-3px pixel motes, zero bulky icons or crosses!)
    const activeTrailStyle = extras?.trailStyle || 'classic';
    if (activeTrailStyle !== 'classic' && ants.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pxSize = Math.max(1.6, Math.min(3.4, z * 0.42));
      for (let i = 0; i < ants.length; i++) {
        const ant = ants[i];
        if (ant.type === 'worker' && ant.ridingAntId !== undefined) continue;
        const sx = drawX + ant.x * z;
        const sy = drawY + ant.y * z;
        if (sx < -24 || sx > viewW + 24 || sy < -24 || sy > viewH + 24) continue;
        const cosA = Math.cos(ant.angle);
        const sinA = Math.sin(ant.angle);
        const perpX = -sinA;
        const perpY = cosA;
        for (let tIdx = 1; tIdx <= 3; tIdx++) {
          const dist = Math.max(3, z * (1.2 + tIdx * 0.95));
          const sway = Math.sin(time * 5.2 + ant.id * 1.9 - tIdx * 1.4) * Math.max(0.8, z * 0.35);
          const mx = Math.round(sx - cosA * dist + perpX * sway);
          const my = Math.round(sy - sinA * dist + perpY * sway);
          const fade = (1 - tIdx / 4.2) * (0.45 + 0.35 * Math.sin(time * 6.5 + ant.id + tIdx * 2.1));
          const sz = Math.max(1.2, pxSize * (1.15 - tIdx * 0.22));
          if (activeTrailStyle === 'stardust') {
            ctx.fillStyle = tIdx === 1
              ? `rgba(218, 248, 255, ${fade.toFixed(2)})`
              : tIdx === 2
                ? `rgba(176, 162, 255, ${(fade * 0.9).toFixed(2)})`
                : `rgba(255, 236, 170, ${(fade * 0.75).toFixed(2)})`;
          } else {
            ctx.fillStyle = tIdx === 1
              ? `rgba(255, 224, 132, ${fade.toFixed(2)})`
              : tIdx === 2
                ? `rgba(255, 138, 52, ${(fade * 0.9).toFixed(2)})`
                : `rgba(220, 74, 38, ${(fade * 0.7).toFixed(2)})`;
          }
          ctx.fillRect(mx - sz * 0.5, my - sz * 0.5, sz, sz);
        }
      }
      ctx.restore();
    }

    // Draw ants: Pre-rendered GPU Sprite Atlas at medium/far zoom (< 4.8x -> 15-30x faster for 700 ants!),
    // full live animated vector drawDetailedAnt() at close-up zoom (>= 4.8x)!
    const mountedRiders: Ant[] = [];
    const useSpriteAtlas = z < 4.8;
    if (useSpriteAtlas) {
      const baseTf = ctx.getTransform();
      const dprX = baseTf.a;
      const dprY = baseTf.d;
      const tx0 = baseTf.e;
      const ty0 = baseTf.f;
      const targetS = Math.max(1.8, z * 0.62);
      const spriteScale = targetS / ANT_SPRITE_REF_S;
      const riderScale = (Math.max(1.8, z * 0.72 * 0.62) / ANT_SPRITE_REF_S);
      ctx.imageSmoothingEnabled = true;

      for (let i = 0; i < ants.length; i++) {
        const ant = ants[i];
        if (ant.type === 'worker' && ant.ridingAntId !== undefined) {
          mountedRiders.push(ant);
          continue;
        }
        const sx = drawX + ant.x * z;
        const sy = drawY + ant.y * z;
        if (sx < -36 || sx > viewW + 36 || sy < -36 || sy > viewH + 36) continue;
        const isEvo =
          (ant.type === 'worker' && workerEvo) ||
          (ant.type === 'warrior' && warriorEvo && !ant.isWarriorClone) ||
          (ant.type === 'scout' && scoutEvo) ||
          (ant.type === 'queen' && queenEvo) ||
          (ant.type === 'phantom' && phantomEvo);

        // Subtle golden-emerald rider-boosted crest around any mounted host!
        if (ant.riderBuffed && !ant.isWarriorClone && ant.type !== 'brood' && ant.type !== 'beetle') {
          ctx.setTransform(baseTf);
          const rr = Math.max(5, z * 2.1);
          ctx.strokeStyle = 'rgba(138, 255, 168, 0.52)';
          ctx.lineWidth = Math.max(1.0, z * 0.2);
          ctx.beginPath();
          ctx.arc(sx, sy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }

        const frame: 0 | 1 = (Math.floor(ant.legPhase * 0.65) & 1) as 0 | 1;
        const sprite = getAntSprite(ant.type, skin, isEvo, Boolean(ant.isWarriorClone), frame, false);
        const cos = Math.cos(ant.angle) * spriteScale;
        const sin = Math.sin(ant.angle) * spriteScale;
        ctx.setTransform(cos * dprX, sin * dprY, -sin * dprX, cos * dprY, sx * dprX + tx0, sy * dprY + ty0);
        ctx.drawImage(sprite, -ANT_SPRITE_HALF, -ANT_SPRITE_HALF);
      }

      for (let i = 0; i < mountedRiders.length; i++) {
        const ant = mountedRiders[i];
        const sx = drawX + ant.x * z;
        const sy = drawY + ant.y * z - Math.max(1.5, z * 0.32);
        if (sx < -36 || sx > viewW + 36 || sy < -36 || sy > viewH + 36) continue;
        const frame: 0 | 1 = (Math.floor(ant.legPhase * 0.65) & 1) as 0 | 1;
        const sprite = getAntSprite('worker', skin, false, false, frame, true);
        const cos = Math.cos(ant.angle) * riderScale;
        const sin = Math.sin(ant.angle) * riderScale;
        ctx.setTransform(cos * dprX, sin * dprY, -sin * dprX, cos * dprY, sx * dprX + tx0, sy * dprY + ty0);
        ctx.drawImage(sprite, -ANT_SPRITE_HALF, -ANT_SPRITE_HALF);
      }
      ctx.setTransform(baseTf);
    } else {
      for (let i = 0; i < ants.length; i++) {
        const ant = ants[i];
        if (ant.type === 'worker' && ant.ridingAntId !== undefined) {
          mountedRiders.push(ant);
          continue;
        }
        const sx = drawX + ant.x * z;
        const sy = drawY + ant.y * z;
        if (sx < -36 || sx > viewW + 36 || sy < -36 || sy > viewH + 36) continue;
        const isEvo =
          (ant.type === 'worker' && workerEvo) ||
          (ant.type === 'warrior' && warriorEvo && !ant.isWarriorClone) ||
          (ant.type === 'scout' && scoutEvo) ||
          (ant.type === 'queen' && queenEvo) ||
          (ant.type === 'phantom' && phantomEvo);
        if (ant.riderBuffed && !ant.isWarriorClone && ant.type !== 'brood' && ant.type !== 'beetle') {
          const rr = Math.max(5, z * 2.1);
          ctx.strokeStyle = 'rgba(138, 255, 168, 0.52)';
          ctx.lineWidth = Math.max(1.0, z * 0.2);
          ctx.beginPath();
          ctx.arc(sx, sy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawDetailedAnt(
          ctx,
          ant.type,
          sx,
          sy,
          ant.angle,
          ant.legPhase,
          ant.biteFlash,
          z,
          skin,
          undefined,
          isEvo,
          Boolean(ant.isWarriorClone)
        );
      }
      for (let i = 0; i < mountedRiders.length; i++) {
        const ant = mountedRiders[i];
        const sx = drawX + ant.x * z;
        const sy = drawY + ant.y * z;
        if (sx < -36 || sx > viewW + 36 || sy < -36 || sy > viewH + 36) continue;
        drawDetailedAnt(
          ctx,
          'worker',
          sx,
          sy - Math.max(1.5, z * 0.32),
          ant.angle,
          ant.legPhase,
          ant.biteFlash,
          z * 0.72,
          skin,
          [152, 255, 140],
          false,
          false
        );
      }
    }

    // Warrior directional aiming preview
    if (aimPreview) {
      const ax = drawX + aimPreview.fromX * camera.zoom;
      const ay = drawY + aimPreview.fromY * camera.zoom;
      const len = Math.max(36, camera.zoom * 14);
      const ex = ax + Math.cos(aimPreview.angle) * len;
      const ey = ay + Math.sin(aimPreview.angle) * len;

      ctx.strokeStyle = aimPreview.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      const headLen = 9;
      ctx.fillStyle = aimPreview.color;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - Math.cos(aimPreview.angle - 0.45) * headLen,
        ey - Math.sin(aimPreview.angle - 0.45) * headLen
      );
      ctx.lineTo(
        ex - Math.cos(aimPreview.angle + 0.45) * headLen,
        ey - Math.sin(aimPreview.angle + 0.45) * headLen
      );
      ctx.closePath();
      ctx.fill();
    }

    // Endless Rift corner mini-Easter-egg glints (subtle shimmer when revealed nearby!)
    if (world.riftEasterEggs.length > 0) {
      for (let i = 0; i < world.riftEasterEggs.length; i++) {
        const egg = world.riftEasterEggs[i];
        const eIdx = Math.min(w * h - 1, Math.max(0, Math.round(egg.y) * w + Math.round(egg.x)));
        const rev = world.revealedMask[eIdx] || 0;
        if (!egg.found && rev < 60) continue;
        const ex = drawX + egg.x * z;
        const ey = drawY + egg.y * z;
        if (ex < -32 || ex > viewW + 32 || ey < -32 || ey > viewH + 32) continue;
        const ep = 0.6 + 0.4 * Math.sin(time * 4.5 + i * 1.7);
        ctx.save();
        ctx.strokeStyle = egg.found ? `rgba(255, 224, 118, ${0.35 * ep})` : `rgba(255, 214, 112, ${0.72 * ep})`;
        ctx.lineWidth = Math.max(1.2, z * 0.22);
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(7, z * (egg.found ? 4.8 : 4.2 + 0.6 * ep)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Twin Sideways Seismic Hammer Shockwaves (4–5px glowing amber beams shooting LEFT & RIGHT of Warrior!)
    const seismicWaves = extras?.seismicWaves;
    if (seismicWaves && seismicWaves.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < seismicWaves.length; i++) {
        const sw = seismicWaves[i];
        const prog = Math.max(0, Math.min(1, 1 - sw.life / sw.maxLife));
        const alpha = Math.pow(1 - prog, 1.15);
        const cx = drawX + sw.x * z;
        const cy = drawY + sw.y * z;
        const perp = sw.angle + Math.PI * 0.5;
        const curReach = sw.reach * (0.28 + 0.85 * Math.sqrt(prog)) * z;
        const beamW = Math.max(2.6, (2.2 - prog * 1.1) * z * 0.68);
        for (const side of [-1, 1]) {
          const ang = perp + (side < 0 ? Math.PI : 0);
          const tx = cx + Math.cos(ang) * curReach;
          const ty = cy + Math.sin(ang) * curReach;
          // Outer blazing amber shockwave ribbon
          ctx.strokeStyle = `rgba(255, 168, 48, ${0.88 * alpha})`;
          ctx.lineWidth = beamW * 1.55;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * z * 0.6, cy + Math.sin(ang) * z * 0.6);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          // Hot white-gold inner seismic lance
          ctx.strokeStyle = `rgba(255, 248, 206, ${0.95 * alpha})`;
          ctx.lineWidth = Math.max(1.4, beamW * 0.62);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * z * 0.5, cy + Math.sin(ang) * z * 0.5);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          // Curved shockwave crest arc at the leading tip!
          ctx.strokeStyle = `rgba(255, 214, 102, ${0.9 * alpha})`;
          ctx.lineWidth = Math.max(1.6, z * 0.34);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(4, curReach), ang - 0.34, ang + 0.34);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Interactive "Tap the Glass" empty-tunnel ripples!
    const tapRipples = extras?.tapRipples;
    if (tapRipples && tapRipples.length > 0) {
      ctx.save();
      for (let i = 0; i < tapRipples.length; i++) {
        const tr = tapRipples[i];
        const k = 1 - tr.life / tr.maxLife;
        const rx = drawX + tr.x * z;
        const ry = drawY + tr.y * z;
        ctx.strokeStyle = tr.color;
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.72;
        ctx.lineWidth = Math.max(1.4, z * 0.24);
        ctx.beginPath();
        ctx.arc(rx, ry, Math.max(4, (2 + k * 14) * z), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Living subterranean ambient motes (calm bioluminescent spores drifting in open tunnels, 0 allocations!)
    if (!mobile && !world.stats.mapCleared && z >= 1.2) {
      const moteCount = 24;
      for (let i = 0; i < moteCount; i++) {
        const seed = i * 97 + 13;
        const wx = ((seed * 37.3 + Math.sin(time * 0.35 + i * 1.7) * 9) % w + w) % w;
        const wy = ((seed * 53.7 + Math.cos(time * 0.28 + i * 2.1) * 9) % h + h) % h;
        const gx = wx | 0;
        const gy = wy | 0;
        const cidx = gy * w + gx;
        if (world.cells[cidx] !== CellType.Empty || world.interiorMask[cidx] !== 1) continue;
        const sx = drawX + wx * z;
        const sy = drawY + wy * z;
        if (sx < -12 || sx > viewW + 12 || sy < -12 || sy > viewH + 12) continue;
        const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.9 + i * 2.4));
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(255, 224, 128, ${tw * 0.45})`
            : i % 3 === 1
              ? `rgba(110, 245, 210, ${tw * 0.42})`
              : `rgba(170, 220, 255, ${tw * 0.38})`;
        const mr = Math.max(1.2, Math.min(3.2, z * 0.32));
        ctx.beginPath();
        ctx.arc(sx, sy, mr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Echo Crystal sonar pulses & highlighted target crystal pings!
    // Artwork Line Resonance Waves: luminous shimmer sweeping across newly revealed HiddenArt relief pixels!
    const artWaves = extras?.artResonanceWaves;
    if (artWaves && artWaves.length > 0 && !world.stats.mapCleared) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cells = world.cells;
      const artExp = world.artExposed;
      for (let wi = 0; wi < artWaves.length; wi++) {
        const aw = artWaves[wi];
        const prog = 1 - aw.life / aw.maxLife;
        const curR = 2 + prog * aw.maxRadius;
        const band = 3.2;
        const fade = Math.sin(prog * Math.PI);
        if (fade <= 0.03) continue;
        const [rr, gg, bb] = aw.rgb;

        // Soft glowing contour pulse over exposed HiddenArt cells inside the wave band
        const minX = Math.max(0, Math.floor(aw.x - curR - band));
        const maxX = Math.min(w - 1, Math.ceil(aw.x + curR + band));
        const minY = Math.max(0, Math.floor(aw.y - curR - band));
        const maxY = Math.min(h - 1, Math.ceil(aw.y + curR + band));
        const innerSq = Math.max(0, curR - band) * Math.max(0, curR - band);
        const outerSq = (curR + band) * (curR + band);
        const step = z < 3 ? 2 : 1;
        const pxW = Math.max(1.5, z * step * 1.15);

        ctx.fillStyle = `rgba(${Math.min(255, rr + 55)}, ${Math.min(255, gg + 55)}, ${Math.min(255, bb + 45)}, ${(0.62 * fade).toFixed(2)})`;
        for (let py = minY; py <= maxY; py += step) {
          const dy = py - aw.y;
          const dySq = dy * dy;
          const row = py * w;
          for (let px = minX; px <= maxX; px += step) {
            const dx = px - aw.x;
            const dSq = dx * dx + dySq;
            if (dSq < innerSq || dSq > outerSq) continue;
            const idx = row + px;
            if (cells[idx] === CellType.HiddenArt && artExp[idx] === 1) {
              const sx = drawX + px * z;
              const sy = drawY + py * z;
              if (sx >= -12 && sx <= viewW + 12 && sy >= -12 && sy <= viewH + 12) {
                ctx.fillRect(sx, sy, pxW, pxW);
              }
            }
          }
        }
      }
      ctx.restore();
    }

    const sonarPulses = extras?.sonarPulses;
    if (sonarPulses && sonarPulses.length > 0) {
      for (let i = 0; i < sonarPulses.length; i++) {
        const sp = sonarPulses[i];
        const prog = 1 - sp.life / sp.maxLife;
        const sx = drawX + sp.x * z;
        const sy = drawY + sp.y * z;
        const rad = Math.max(6, prog * sp.maxRadius * z);
        const alpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = alpha * 0.8;
        ctx.lineWidth = Math.max(1.5, z * 0.32);
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.stroke();

        if (sp.highlightX !== undefined && sp.highlightY !== undefined) {
          const hx = drawX + (sp.highlightX + 0.5) * z;
          const hy = drawY + (sp.highlightY + 0.5) * z;
          const hPulse = 0.5 + 0.5 * Math.sin(time * 9);
          ctx.globalAlpha = Math.min(1, alpha * 1.5);
          ctx.strokeStyle = '#7cf7ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, Math.max(7, z * (2.2 + 0.8 * hPulse)), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 95%+ Remaining Block Radar: gentle pulsing beacons on last un-dug clusters & edge arrows if offscreen!
    const radar = extras?.remainingRadar;
    if (radar && radar.length > 0 && !world.stats.mapCleared) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
      const pad = 26;
      for (let i = 0; i < radar.length; i++) {
        const pt = radar[i];
        const sx = drawX + (pt.x + 0.5) * z;
        const sy = drawY + (pt.y + 0.5) * z;
        const onScreen = sx >= 14 && sx <= viewW - 14 && sy >= 54 && sy <= viewH - 64;
        if (onScreen) {
          ctx.strokeStyle = `rgba(255, 224, 102, ${0.85 * pulse})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(7, z * (1.8 + 0.7 * pulse)), 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 240, 160, ${0.9 * pulse})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const ang = Math.atan2(sy - viewH * 0.5, sx - viewW * 0.5);
          const ex = Math.max(pad, Math.min(viewW - pad, sx));
          const ey = Math.max(66, Math.min(viewH - 76, sy));
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(ang);
          ctx.fillStyle = `rgba(255, 224, 102, ${0.82 * pulse})`;
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Floating world micro-texts (+3 ♦, ⚡ ×1.6, 🥚 +3, ✦ ЖИЛА!) instead of noisy top-banner toast spam!
    const floatTexts = extras?.floatingTexts;
    if (floatTexts && floatTexts.length > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < floatTexts.length; i++) {
        const ft = floatTexts[i];
        const sx = drawX + ft.x * z;
        const sy = drawY + ft.y * z;
        if (sx < -60 || sx > viewW + 60 || sy < -30 || sy > viewH + 30) continue;
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
        const fontSize = Math.round((12 + Math.min(5, z * 0.55)) * (ft.scale || 1));
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(8, 10, 16, 0.82)';
        ctx.fillText(ft.text, sx + 1, sy + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // Subtle dark-fantasy subterranean depth vignette framing the dig site (1 feather-light GPU blit!)
    if (!world.stats.mapCleared) {
      ctx.drawImage(this.vignetteTile, 0, 0, viewW, viewH);
    }
  }
}
