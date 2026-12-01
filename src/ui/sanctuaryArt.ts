import { LevelDefinition } from '../core/types';

export type SanctuarySceneId =
  | 'blessings'
  | 'guide'
  | 'levels'
  | 'mutations'
  | 'artifacts'
  | 'gallery'
  | 'achievements'
  | 'shop'
  | 'settings'
  | 'stats'
  | 'mp'
  | 'credits'
  | 'outpost'
  | 'default';

/** Deterministic pixel-art hash for textured stonework & foliage */
function hash2d(x: number, y: number, seed = 1337): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Draws a crisp 1px-grid rectangle helper */
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/** Draws a weathered fluted pixel-art stone pillar with base & capital */
function drawStonePillar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  width: number,
  baseCol: string,
  hiCol: string,
  shCol: string,
  crackSeed: number
) {
  const half = Math.floor(width / 2);
  const x0 = Math.floor(cx - half);
  const h = Math.max(4, botY - topY);

  // Capital (top carved block)
  px(ctx, x0 - 2, topY, width + 4, 2, hiCol);
  px(ctx, x0 - 1, topY + 2, width + 2, 2, baseCol);
  px(ctx, x0, topY + 4, width, 1, shCol);

  // Shaft with fluting & weathered stone texture
  px(ctx, x0, topY + 5, width, h - 9, baseCol);
  px(ctx, x0, topY + 5, 2, h - 9, hiCol);
  px(ctx, x0 + width - 2, topY + 5, 2, h - 9, shCol);
  // Fluted vertical grooves
  for (let gx = x0 + 3; gx < x0 + width - 2; gx += 3) {
    px(ctx, gx, topY + 6, 1, h - 11, shCol);
  }
  // Organic stone cracks / mortar chips
  for (let y = topY + 7; y < botY - 5; y += 3) {
    const r = hash2d(cx, y, crackSeed);
    if (r > 0.72) {
      px(ctx, x0 + 1 + Math.floor(r * (width - 3)), y, 2, 1, shCol);
    } else if (r < 0.14) {
      px(ctx, x0 + 1, y, 2, 1, hiCol);
    }
  }

  // Plinth / base
  px(ctx, x0 - 1, botY - 4, width + 2, 2, baseCol);
  px(ctx, x0 - 2, botY - 2, width + 4, 2, shCol);
  px(ctx, x0 - 2, botY - 4, width + 3, 1, hiCol);
}

/** Draws textured subterranean pixel-art brick wall */
function drawBrickWall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  c1: string,
  c2: string,
  mortar: string,
  seed: number
) {
  px(ctx, 0, 0, w, h, mortar);
  const bh = 6;
  const bw = 12;
  for (let row = 0; row * bh < h; row++) {
    const y = row * bh;
    const offset = (row % 2) * (bw >> 1);
    for (let x = -offset; x < w; x += bw) {
      const r = hash2d(x, y, seed);
      const col = r > 0.55 ? c1 : c2;
      px(ctx, x + 1, y + 1, bw - 1, bh - 1, col);
      if (r > 0.82) {
        px(ctx, x + 2, y + 1, bw - 4, 1, 'rgba(255,240,210,0.08)');
      } else if (r < 0.18) {
        px(ctx, x + 2, y + bh - 2, bw - 3, 1, 'rgba(0,0,0,0.22)');
      }
    }
  }
}

/** Draws a flickering pixel-art fire brazier & warm radial halo (supports blue-gold Easter Egg flames!) */
function drawBrazier(ctx: CanvasRenderingContext2D, cx: number, baseY: number, t: number, scale = 1, blueGold = false) {
  const flicker = Math.sin(t * 11.3 + cx) * 0.14 + Math.cos(t * 17.7 + cx * 2) * 0.08;
  const glowR = (blueGold ? 34 : 26 + flicker * 8) * scale;
  const g = ctx.createRadialGradient(cx, baseY - 6 * scale, 1, cx, baseY - 6 * scale, glowR);
  if (blueGold) {
    g.addColorStop(0, 'rgba(130, 245, 255, 0.72)');
    g.addColorStop(0.45, 'rgba(255, 214, 92, 0.36)');
    g.addColorStop(1, 'rgba(60, 175, 255, 0)');
  } else {
    g.addColorStop(0, 'rgba(255, 196, 84, 0.55)');
    g.addColorStop(0.45, 'rgba(255, 108, 38, 0.28)');
    g.addColorStop(1, 'rgba(255, 80, 20, 0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(cx - glowR, baseY - glowR - 4, glowR * 2, glowR * 2);

  // Stone/iron bowl
  px(ctx, cx - 7, baseY - 3, 14, 2, '#4a4e64');
  px(ctx, cx - 5, baseY - 1, 10, 2, '#2d3042');
  px(ctx, cx - 3, baseY + 1, 6, 2, '#1f2130');
  px(ctx, cx - 6, baseY + 3, 12, 1, '#393d52');

  // Layered pixel flames
  const f1 = Math.round(Math.sin(t * 9 + cx) * 1.4);
  const f2 = Math.round(Math.cos(t * 13 + cx) * 1.2);
  px(ctx, cx - 5, baseY - 6, 10, 3, blueGold ? '#1c8fe8' : '#e84d1c');
  px(ctx, cx - 4, baseY - 9 + f1, 8, 4, blueGold ? '#40d0ff' : '#ff7d26');
  px(ctx, cx - 3 + f2, baseY - 12, 6, 4, blueGold ? '#ffd65c' : '#ffb938');
  px(ctx, cx - 1, baseY - 14 + f1, 2, 4, blueGold ? '#e8ffff' : '#fff29c');
  px(ctx, cx - 2, baseY - 7, 4, 3, '#fff9db');
  // Floating flame tip
  if (Math.sin(t * 14 + cx) > 0) {
    px(ctx, cx + f2, baseY - 16, 1, 2, blueGold ? '#7ef4ff' : '#ffcf56');
  }
}

/** Draws a tiny articulated pixel ant scurrying horizontally along a stone floor */
function drawTinyPixelAnt(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, color: string, t: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const step = Math.floor(t * 10) % 2;
  px(ctx, ix - 2 * dir, iy - 2, 2, 2, color); // abdomen
  px(ctx, ix, iy - 1, 2, 1, color); // thorax
  px(ctx, ix + 2 * dir, iy - 2, 2, 2, '#fff0c4'); // head glint
  // tiny legs
  px(ctx, ix - 1, iy + step * 0, 1, 1, '#09090f');
  px(ctx, ix + 1, iy + (1 - step) * 0, 1, 1, '#09090f');
}

/** Draws a glowing stained-glass sanctuary alcove (inspired by Ref 1 Panel 3!) */
function drawStainedAlcove(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  fillHex: string,
  hiHex: string,
  lit: boolean,
  t: number,
  idx: number
) {
  const x0 = Math.floor(cx - w / 2);
  const alpha = lit ? 0.85 + 0.15 * Math.sin(t * 2.4 + idx * 1.1) : 0.24;

  // Stone pointed-arch niche frame (Gothic sanctuary silhouette!)
  px(ctx, x0 - 2, topY + 7, w + 4, h - 7, '#0f0e18');
  px(ctx, x0 - 1, topY + 4, w + 2, 3, '#0f0e18');
  px(ctx, x0 + 1, topY + 2, w - 2, 2, '#0f0e18');
  px(ctx, cx - 2, topY, 4, 2, '#0f0e18');
  // Carved outer stone arch trim
  px(ctx, x0 - 3, topY + 7, 1, h - 7, '#343147');
  px(ctx, x0 + w + 2, topY + 7, 1, h - 7, '#343147');

  // Glowing stained-glass fill with pointed Gothic peak
  ctx.save();
  ctx.globalAlpha = alpha;
  px(ctx, x0, topY + 7, w, h - 8, fillHex);
  px(ctx, x0 + 1, topY + 4, w - 2, 3, fillHex);
  px(ctx, x0 + 3, topY + 2, w - 6, 2, hiHex);
  px(ctx, cx - 1, topY + 1, 2, 1, '#ffffff');

  // Inner gothic tracery, diamond medallions & leaded mullions
  px(ctx, cx, topY + 3, 1, h - 8, 'rgba(18,14,28,0.52)');
  px(ctx, x0 + 1, topY + Math.floor(h * 0.44), w - 2, 1, 'rgba(18,14,28,0.48)');
  px(ctx, x0 + 1, topY + Math.floor(h * 0.72), w - 2, 1, 'rgba(18,14,28,0.48)');
  // Glowing stained-glass diamond motif inside each window
  px(ctx, cx - 2, topY + 11, 5, 5, hiHex);
  px(ctx, cx - 1, topY + 12, 3, 3, '#ffffff');
  px(ctx, cx - 2, topY + 22, 5, 5, hiHex);
  px(ctx, x0 + 1, topY + 8, 2, h - 10, 'rgba(255,255,255,0.24)');

  if (lit) {
    // Soft light spill onto stone floor
    const g = ctx.createRadialGradient(cx, topY + h * 0.55, 2, cx, topY + h * 0.65, w * 1.45);
    g.addColorStop(0, fillHex);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 2.4 + idx);
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 1.5, topY - 4, w * 3, h + 16);
  }
  ctx.restore();
}

/** Draws a radiant rotating pixel-art Golden Sugar Mandala (supports celestial blue-gold Easter Egg boost!) */
function drawGoldenMandala(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, blueGold = false) {
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * (blueGold ? 2.6 : 2.1));
  if (blueGold) {
    g.addColorStop(0, 'rgba(180, 250, 255, 0.85)');
    g.addColorStop(0.45, 'rgba(255, 212, 86, 0.44)');
    g.addColorStop(1, 'rgba(65, 190, 255, 0)');
  } else {
    g.addColorStop(0, 'rgba(255, 232, 138, 0.72)');
    g.addColorStop(0.42, 'rgba(255, 166, 62, 0.34)');
    g.addColorStop(1, 'rgba(255, 120, 30, 0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 2.6, cy - r * 2.6, r * 5.2, r * 5.2);

  // Crisp pixel ring & rotating rune points
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2 + t * (blueGold ? 1.15 : 0.45);
    const rx = Math.round(cx + Math.cos(ang) * r);
    const ry = Math.round(cy + Math.sin(ang) * r);
    px(ctx, rx, ry, 1, 1, blueGold ? (a % 2 === 0 ? '#9ef5ff' : '#ffe378') : a % 3 === 0 ? '#fff9d6' : '#ffcf5c');

    const irx = Math.round(cx + Math.cos(-ang * 1.4) * (r * 0.62));
    const iry = Math.round(cy + Math.sin(-ang * 1.4) * (r * 0.62));
    px(ctx, irx, iry, 1, 1, blueGold ? '#5ad4ff' : '#ff9c3b');
  }
  // Inner glowing sugar diamond
  px(ctx, cx - 3, cy - 3, 6, 6, blueGold ? '#7cefff' : '#ffe078');
  px(ctx, cx - 2, cy - 2, 4, 4, '#fff9db');
  px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');
}

/**
 * Live pixel-art Sanctuary Diorama Banner controller for ALL modal headers!
 * Renders crisp 260x66 pixel art at ~16 FPS (super lightweight, visually rich & alive!).
 */
export class ModalSceneBanner {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId = 0;
  private running = false;
  private scene: SanctuarySceneId = 'default';
  private metaCount = 0;
  private lastDrawMs = 0;
  private elapsed = 0;
  private readonly w = 260;
  private readonly h = 64;
  private motes: { x: number; y: number; spd: number; phase: number; col: string }[] = [];
  private hearthBoostTimer = 0;
  private burstSparks: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;
    this.initMotes();
  }

  private initMotes() {
    this.motes = [];
    for (let i = 0; i < 24; i++) {
      this.motes.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        spd: 4 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        col: i % 3 === 0 ? '#ffe588' : i % 3 === 1 ? '#ff9944' : '#63f5a4'
      });
    }
  }

  start(scene: SanctuarySceneId, metaCount = 0) {
    this.scene = scene;
    this.metaCount = metaCount;
    this.lastDrawMs = 0;
    if (this.running) {
      this.drawFrame(this.elapsed);
      return;
    }
    this.running = true;
    const tick = (now: number) => {
      if (!this.running) return;
      if (now - this.lastDrawMs >= 58) {
        const dt = this.lastDrawMs === 0 ? 0.05 : Math.min(0.12, (now - this.lastDrawMs) / 1000);
        this.lastDrawMs = now;
        this.elapsed += dt;
        this.stepMotes(dt);
        this.drawFrame(this.elapsed);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.drawFrame(this.elapsed);
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  /** Interactive Easter Egg #1 ("Хранитель очага"): hit-test clicking the Brazier (guide) or Golden Mandala (blessings) */
  handleClick(normX: number, normY: number): boolean {
    if (this.scene !== 'guide' && this.scene !== 'blessings') return false;
    const x = normX * this.w;
    const y = normY * this.h;
    const targetX = 130;
    const targetY = this.scene === 'guide' ? 42 : 26;
    if (Math.hypot(x - targetX, y - targetY) <= 28) {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.5;
        const spd = 14 + Math.random() * 24;
        this.burstSparks.push({
          x: targetX,
          y: targetY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 8,
          life: 0.75,
          col: i % 2 === 0 ? '#7ef4ff' : '#ffe378'
        });
      }
      return true;
    }
    return false;
  }

  triggerHearthEasterEgg() {
    this.hearthBoostTimer = 10.0;
    const targetX = 130;
    const targetY = this.scene === 'guide' ? 42 : 26;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 18 + Math.random() * 42;
      this.burstSparks.push({
        x: targetX,
        y: targetY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        life: 1.1 + Math.random() * 0.4,
        col: i % 3 === 0 ? '#6ef2ff' : i % 3 === 1 ? '#ffe882' : '#ffffff'
      });
    }
  }

  private stepMotes(dt: number) {
    if (this.hearthBoostTimer > 0) {
      this.hearthBoostTimer = Math.max(0, this.hearthBoostTimer - dt);
    }
    for (let i = this.burstSparks.length - 1; i >= 0; i--) {
      const sp = this.burstSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 18 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.burstSparks.splice(i, 1);
    }
    for (const m of this.motes) {
      m.y -= m.spd * dt;
      m.x += Math.sin(this.elapsed * 1.6 + m.phase) * 3.5 * dt;
      if (m.y < -2) {
        m.y = this.h + 2;
        m.x = Math.random() * this.w;
      }
    }
  }

  private drawFrame(t: number) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    if (this.scene === 'blessings') {
      // REF 1 PANEL 3: Subterranean Sanctuary Altar with Stained-Glass Alcoves & Golden Mandala!
      drawBrickWall(ctx, w, h, '#201c2d', '#181524', '#0e0c16', 101);
      // Ceiling arch shadows & hanging vines
      px(ctx, 0, 0, w, 6, '#0d0b14');
      for (let x = 8; x < w; x += 22) {
        const len = 4 + Math.floor(hash2d(x, 1, 7) * 6);
        px(ctx, x, 5, 1, len, '#14201a');
      }

      const alcoves = [
        { cx: 52, col: '#f29938', hi: '#ffe594' },
        { cx: 84, col: '#d93d54', hi: '#ff96a6' },
        { cx: 176, col: '#2fb8eb', hi: '#a3ebff' },
        { cx: 208, col: '#35d67e', hi: '#a8ffd0' }
      ];
      alcoves.forEach((a, idx) => {
        const lit = this.metaCount === 0 || idx < Math.max(2, Math.ceil(this.metaCount / 2));
        drawStainedAlcove(ctx, a.cx, 12, 18, 36, a.col, a.hi, lit, t, idx);
      });

      // Carved stone columns framing the alcoves
      const cols = [24, 68, 102, 158, 192, 236];
      for (const cx of cols) {
        drawStonePillar(ctx, cx, 6, 52, 9, '#3d3952', '#5c5875', '#211e2e', cx * 7);
      }

      // Central elevated stone altar & steps
      px(ctx, 108, 46, 44, 6, '#48455c');
      px(ctx, 110, 45, 40, 2, '#6d6985');
      px(ctx, 100, 52, 60, 4, '#363447');
      px(ctx, 92, 56, 76, 4, '#2a2838');
      px(ctx, 0, 52, w, 12, '#161421');
      // Redraw central steps cleanly on top of floor
      px(ctx, 102, 52, 56, 3, '#4c4961');
      px(ctx, 94, 55, 72, 3, '#3c394f');
      px(ctx, 86, 58, 88, 6, '#2b293b');
      px(ctx, 102, 52, 56, 1, '#75708f');
      px(ctx, 94, 55, 72, 1, '#635f7a');

      // Radiant Golden Mandala above the altar (blue-gold celestial glow when Easter Egg triggered!)
      drawGoldenMandala(ctx, 130, 26, 12, t, this.hearthBoostTimer > 0);
    } else if (this.scene === 'guide') {
      // REF 1 PANEL 2: Ancient Subterranean Colonnade with Crackling Hearth Brazier & Crawling Ants!
      drawBrickWall(ctx, w, h, '#2b2238', '#211a2c', '#120e1a', 202);
      px(ctx, 0, 0, w, 6, '#130e1c');

      // Left moonlight arched portal (cool cyan contrast like Ref 1 Panel 2!)
      px(ctx, 8, 14, 24, 38, '#101c2c');
      px(ctx, 11, 17, 18, 35, '#2d688f');
      px(ctx, 14, 19, 12, 26, '#57a8cc');
      // Silhouette branches in portal
      px(ctx, 12, 28, 7, 1, '#101824');
      px(ctx, 18, 23, 2, 16, '#101824');
      px(ctx, 21, 31, 6, 1, '#101824');

      // Right emerald crystal alcove
      px(ctx, 228, 14, 24, 38, '#0c1c16');
      px(ctx, 232, 22, 5, 22, '#218a57');
      px(ctx, 238, 18, 6, 26, '#3ce88a');
      px(ctx, 240, 20, 2, 18, '#a6ffd0');

      // Central brick hearth wall & flickering fire brazier (blue-gold flame on Easter Egg!)
      drawBrazier(ctx, 130, 49, t, 1.15, this.hearthBoostTimer > 0);

      // Fluted ivory-stone columns
      for (const cx of [44, 86, 174, 216]) {
        drawStonePillar(ctx, cx, 6, 52, 10, '#78727e', '#aba5b0', '#403b47', cx * 5);
      }

      // Stone floor & crawling colony ants!
      px(ctx, 0, 52, w, 12, '#231f2e');
      px(ctx, 0, 52, w, 2, '#544e61');
      const a1 = ((t * 16) % (w - 30)) + 15;
      const a2 = w - 15 - ((t * 12 + 80) % (w - 30));
      drawTinyPixelAnt(ctx, a1, 52, 1, '#4ae88a', t);
      drawTinyPixelAnt(ctx, a2, 52, -1, '#ff9c42', t + 1.3);
    } else if (this.scene === 'levels' || this.scene === 'outpost') {
      // Subterranean Colony Expedition Cross-Section (NO pillars! Layered earth strata, ant tunnels, glowing crystals & buried Sugar!)
      const soilLayers = [
        { y: 0, h: 10, c1: '#181424', c2: '#13101e' },
        { y: 10, h: 16, c1: '#2a1d1c', c2: '#221718' },
        { y: 26, h: 18, c1: '#252436', c2: '#1c1b2b' },
        { y: 44, h: 20, c1: '#161324', c2: '#100d1a' }
      ];
      for (const sl of soilLayers) {
        px(ctx, 0, sl.y, w, sl.h, sl.c1);
        for (let y = sl.y; y < sl.y + sl.h; y += 2) {
          for (let x = 0; x < w; x += 4) {
            if (hash2d(x, y, 411) > 0.55) px(ctx, x, y, 3, 2, sl.c2);
          }
        }
      }
      // Top mossy anthill rim & roots
      for (let x = 0; x < w; x += 2) {
        const drop = 5 + Math.round(Math.sin(x * 0.08) * 2 + hash2d(x, 1, 412) * 3);
        px(ctx, x, 0, 2, drop, '#100e18');
        if (hash2d(x, 2, 413) > 0.68) {
          px(ctx, x, drop, 1, 3 + Math.floor(hash2d(x, 3, 414) * 6), '#3d2c24');
        }
      }

      // Carved winding subterranean ant tunnel network across the whole expedition map!
      const carveTunnel = (x0: number, y0: number, x1: number, y1: number, rad: number) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let s = 0; s <= steps; s++) {
          const tx = Math.round(x0 + ((x1 - x0) * s) / steps);
          const ty = Math.round(y0 + ((y1 - y0) * s) / steps + Math.sin(s * 0.16) * 1.4);
          px(ctx, tx - rad, ty - rad - 1, rad * 2 + 1, 1, '#4a3832'); // top rim bevel
          px(ctx, tx - rad, ty - rad, rad * 2 + 1, rad * 2, '#0b0a12'); // dark tunnel interior
          px(ctx, tx - rad, ty + rad, rad * 2 + 1, 1, '#1f1a29');
        }
      };
      // Main colony shaft + branching exploration corridors
      carveTunnel(36, 10, 36, 36, 4);
      carveTunnel(36, 34, 96, 28, 4);
      carveTunnel(96, 28, 152, 44, 4);
      carveTunnel(96, 28, 146, 18, 3);
      carveTunnel(152, 44, 212, 34, 4);
      carveTunnel(212, 34, 232, 48, 3);
      carveTunnel(36, 36, 74, 50, 3);

      // Central Nest chamber glow on the left (x=36, y=34)
      const nestG = ctx.createRadialGradient(36, 34, 2, 36, 34, 22);
      nestG.addColorStop(0, 'rgba(66, 232, 136, 0.45)');
      nestG.addColorStop(1, 'rgba(66, 232, 136, 0)');
      ctx.fillStyle = nestG;
      ctx.fillRect(14, 12, 44, 44);
      px(ctx, 32, 31, 8, 6, '#142b20');
      px(ctx, 34, 33, 4, 2, '#63f5a4');

      // Glowing subterranean crystal pockets embedded in rock
      const crystals = [
        { x: 76, y: 18, col: '#48e5ff' },
        { x: 122, y: 46, col: '#e36bff' },
        { x: 176, y: 20, col: '#4ae88a' },
        { x: 196, y: 50, col: '#ff9642' }
      ];
      for (let i = 0; i < crystals.length; i++) {
        const cr = crystals[i];
        const p = 0.55 + 0.45 * Math.sin(t * 3.1 + i * 1.5);
        ctx.save();
        ctx.globalAlpha = p * 0.45;
        const cg = ctx.createRadialGradient(cr.x, cr.y, 1, cr.x, cr.y, 11);
        cg.addColorStop(0, cr.col);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(cr.x - 11, cr.y - 11, 22, 22);
        ctx.restore();
        px(ctx, cr.x - 2, cr.y - 2, 4, 4, cr.col);
        px(ctx, cr.x - 1, cr.y - 1, 2, 2, '#ffffff');
      }

      // Radiant Buried Sugar Crystal Geode on the far right (x=218, y=34)!
      const sugG = ctx.createRadialGradient(218, 34, 2, 218, 34, 26);
      sugG.addColorStop(0, 'rgba(255, 236, 132, 0.72)');
      sugG.addColorStop(0.45, 'rgba(255, 174, 58, 0.28)');
      sugG.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = sugG;
      ctx.fillRect(190, 8, 56, 54);
      px(ctx, 213, 29, 10, 10, '#ffd452');
      px(ctx, 215, 31, 6, 6, '#fff4b8');
      px(ctx, 216, 32, 3, 3, '#ffffff');

      // Tiny live pixel explorer ants marching along the expedition tunnels!
      const prog1 = (t * 14) % 116;
      const a1x = 38 + prog1;
      const a1y = prog1 < 58 ? 34 - (prog1 / 58) * 6 : 28 + ((prog1 - 58) / 58) * 16;
      drawTinyPixelAnt(ctx, a1x, a1y + 2, 1, '#4ae88a', t);
      const prog2 = (t * 11 + 45) % 90;
      drawTinyPixelAnt(ctx, 118 + prog2, 42 - (prog2 / 90) * 8, 1, '#ff9c42', t + 1.1);
    } else if (this.scene === 'artifacts' || this.scene === 'gallery') {
      // REF 1 PANEL 5: Ancient Twisted Root-Tree framed by Stone Pillars & Golden Orb!
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#3a2417');
      bg.addColorStop(0.55, '#8c5328');
      bg.addColorStop(1, '#1e1612');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Huge glowing amber subterranean orb behind the gnarled tree
      const orbG = ctx.createRadialGradient(130, 30, 4, 130, 30, 42);
      orbG.addColorStop(0, '#ffe394');
      orbG.addColorStop(0.6, '#e08b36');
      orbG.addColorStop(1, 'rgba(180,90,30,0)');
      ctx.fillStyle = orbG;
      ctx.fillRect(80, 0, 100, 64);

      // Twisted gnarled pixel tree trunk & branches in center
      for (let y = 12; y < 50; y++) {
        const twist = Math.round(Math.sin(y * 0.16) * 3);
        const tw = 7 + Math.floor((y - 12) * 0.25);
        px(ctx, 130 - Math.floor(tw / 2) + twist, y, tw, 1, '#1a1510');
        px(ctx, 130 - Math.floor(tw / 2) + twist + 1, y, 2, 1, '#3b3322');
      }
      // Spreading branches
      for (let b = -3; b <= 3; b++) {
        for (let s = 0; s < 18; s++) {
          const bx = 130 + b * 6 + Math.round(Math.sign(b || 1) * s * 1.4);
          const by = 22 - Math.floor(s * 0.55) + Math.round(Math.sin(s * 0.5 + b) * 2);
          if (by >= 2) px(ctx, bx, by, 2, 1, '#14100c');
        }
      }
      // Carved stone altar steps & framing antique columns
      px(ctx, 98, 49, 64, 3, '#575244');
      px(ctx, 90, 52, 80, 4, '#3d392f');
      px(ctx, 0, 54, w, 10, '#171512');
      drawStonePillar(ctx, 34, 4, 54, 11, '#5e5a49', '#8a856f', '#2e2c23', 501);
      drawStonePillar(ctx, 226, 4, 54, 11, '#5e5a49', '#8a856f', '#2e2c23', 502);
      // Glowing crystal relic perched on tree heart
      const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);
      ctx.fillStyle = `rgba(125, 255, 210, ${pulse})`;
      ctx.fillRect(128, 12, 4, 6);
      px(ctx, 129, 13, 2, 4, '#ffffff');
    } else if (this.scene === 'achievements') {
      // REF 1 PANEL 1: Misty Moonlit Monolith Ridge with Amber Torchlit Moss & Runic Obelisk!
      const sky = ctx.createLinearGradient(0, 0, 0, 48);
      sky.addColorStop(0, '#5a7069');
      sky.addColorStop(0.55, '#8fa69b');
      sky.addColorStop(1, '#33423e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Silhouette gnarled trees at left & right edges
      px(ctx, 0, 0, 18, 52, '#141c1a');
      px(ctx, 14, 0, 26, 9, '#141c1a');
      px(ctx, w - 16, 8, 16, 44, '#1b2623');

      // Distant carved steles & hero monolith
      px(ctx, 74, 24, 14, 26, '#31403d');
      px(ctx, 106, 28, 10, 22, '#283633');
      // Center Hero Monument with glowing golden rune
      px(ctx, 144, 10, 20, 40, '#2a3a37');
      px(ctx, 142, 42, 24, 8, '#1e2b29');
      px(ctx, 146, 12, 3, 30, '#4d635e');
      const runeGlow = 0.65 + 0.35 * Math.sin(t * 2.8);
      ctx.fillStyle = `rgba(255, 222, 112, ${runeGlow})`;
      ctx.fillRect(152, 18, 4, 12);
      px(ctx, 150, 22, 8, 2, '#ffe896');

      // Glowing amber-orange moss ground (Ref 1 Panel 1 signature!)
      px(ctx, 0, 48, w, 16, '#141918');
      for (let x = 24; x < w - 24; x += 2) {
        const r = hash2d(x, 48, 707);
        const col = r > 0.6 ? '#ff9d2e' : r > 0.3 ? '#d95d1e' : '#7a3114';
        px(ctx, x, 46 + Math.floor(r * 4), 2, 3, col);
      }
      // Glowing runestone on left
      px(ctx, 36, 28, 10, 20, '#3a2214');
      px(ctx, 39, 32, 4, 12, '#ff9c38');
      px(ctx, 40, 34, 2, 8, '#fff2ad');
    } else if (this.scene === 'mutations') {
      // Bioluminescent Mutation Crystal-Root Chamber (Violet + Amber + Emerald veins!)
      drawBrickWall(ctx, w, h, '#201430', '#160d24', '#0b0714', 606);
      // Glowing crystal clusters
      const spires = [
        { x: 36, h: 30, col: '#c84dff', hi: '#f2b8ff' },
        { x: 86, h: 24, col: '#3ce88a', hi: '#b5ffd4' },
        { x: 130, h: 38, col: '#e35bff', hi: '#ffffff' },
        { x: 174, h: 26, col: '#ff9436', hi: '#ffe39c' },
        { x: 222, h: 32, col: '#35d6ff', hi: '#c2f5ff' }
      ];
      for (let i = 0; i < spires.length; i++) {
        const s = spires[i];
        const glow = 0.25 + 0.14 * Math.sin(t * 3 + i * 1.4);
        const g = ctx.createRadialGradient(s.x, 48 - s.h * 0.5, 2, s.x, 48 - s.h * 0.5, 24);
        g.addColorStop(0, s.col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = glow;
        ctx.fillStyle = g;
        ctx.fillRect(s.x - 24, 0, 48, 64);
        ctx.restore();

        px(ctx, s.x - 4, 50 - s.h, 8, s.h, s.col);
        px(ctx, s.x - 2, 48 - s.h, 4, 2, s.hi);
        px(ctx, s.x - 2, 50 - s.h + 2, 2, s.h - 4, s.hi);
      }
      px(ctx, 0, 50, w, 14, '#120a1c');
      px(ctx, 0, 49, w, 2, '#3a2254');
    } else if (this.scene === 'shop') {
      // Subterranean Sugar Merchant Sanctuary with Warm Lanterns & Crystal Shelves!
      drawBrickWall(ctx, w, h, '#261d18', '#1d1512', '#100b09', 808);
      // Wooden & brass arch beams
      px(ctx, 0, 0, w, 7, '#332216');
      px(ctx, 0, 7, w, 2, '#7d572a');
      for (const lx of [54, 130, 206]) {
        // Hanging lantern chain
        px(ctx, lx, 7, 1, 9, '#5e4528');
        const sway = Math.round(Math.sin(t * 2.2 + lx) * 1);
        const g = ctx.createRadialGradient(lx + sway, 20, 1, lx + sway, 20, 22);
        g.addColorStop(0, 'rgba(255, 220, 118, 0.58)');
        g.addColorStop(1, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 22, 0, 44, 46);
        px(ctx, lx - 3 + sway, 16, 6, 7, '#5c3c1e');
        px(ctx, lx - 2 + sway, 17, 4, 5, '#ffe078');
        px(ctx, lx - 1 + sway, 18, 2, 3, '#ffffff');
      }
      // Crystal & potion counter
      px(ctx, 20, 42, 220, 10, '#3d281a');
      px(ctx, 20, 41, 220, 2, '#8c6134');
      // Sparkling sugar candies & vials on shelf
      const goods = ['#ff96c5', '#ffe26a', '#4ae88a', '#35d6ff', '#c978ff', '#ff9e42'];
      for (let i = 0; i < 12; i++) {
        const gx = 32 + i * 17;
        px(ctx, gx, 35, 5, 6, goods[i % goods.length]);
        px(ctx, gx + 1, 36, 2, 2, '#ffffff');
      }
      px(ctx, 0, 52, w, 12, '#140e0b');
    } else {
      // Settings / Stats / Credits / Multiplayer / Default: Torchlit Subterranean Sanctuary Chamber
      drawBrickWall(ctx, w, h, '#1d2230', '#161a26', '#0c0f17', 909);
      px(ctx, 0, 0, w, 6, '#0d1018');
      for (const cx of [38, 96, 164, 222]) {
        drawStonePillar(ctx, cx, 6, 52, 9, '#444b61', '#6a738f', '#232838', cx * 3);
      }
      drawBrazier(ctx, 68, 49, t, 0.9);
      drawBrazier(ctx, 192, 49, t + 1.8, 0.9);
      drawGoldenMandala(ctx, 130, 28, 9, t);
      px(ctx, 0, 52, w, 12, '#121520');
      px(ctx, 0, 51, w, 2, '#3d455c');
    }

    // Drifting bioluminescent ember motes across every scene!
    for (const m of this.motes) {
      const a = 0.35 + 0.45 * Math.sin(t * 3 + m.phase);
      ctx.globalAlpha = a;
      px(ctx, m.x, m.y, 1, 1, this.hearthBoostTimer > 0 ? '#7ef4ff' : m.col);
    }
    for (const sp of this.burstSparks) {
      ctx.globalAlpha = Math.max(0, Math.min(1, sp.life));
      px(ctx, sp.x, sp.y, 2, 2, sp.col);
    }
    ctx.globalAlpha = 1;

    // Subtle dark edge vignette so the diorama nests seamlessly inside its carved stone frame
    const vig = ctx.createLinearGradient(0, 0, 0, h);
    vig.addColorStop(0, 'rgba(6, 7, 13, 0.45)');
    vig.addColorStop(0.22, 'rgba(6, 7, 13, 0)');
    vig.addColorStop(0.78, 'rgba(6, 7, 13, 0)');
    vig.addColorStop(1, 'rgba(6, 7, 13, 0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * Living Pixel-Art Cross-Section Ancient Subterranean Anthill Backdrop for the Skill Tree!
 * Features a twilight domed anthill mound on the surface, stratified subterranean earth,
 * vaulted organic colony tunnels & chambers fanning behind the skill branches,
 * glowing crystal pockets, warm fungal lanterns, a Golden Sugar Heart chamber, and live crawling ants!
 */
export class SkillTreeBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private staticLayer: HTMLCanvasElement;
  private rafId = 0;
  private running = false;
  private lastDrawMs = 0;
  private elapsed = 0;
  private readonly w = 360;
  private readonly h = 210;
  private lanterns: { x: number; y: number; col: string; phase: number }[] = [];
  private tunnelAnts: { x0: number; x1: number; y: number; spd: number; phase: number; col: string }[] = [];
  private embers: { x: number; y: number; spd: number; phase: number; gold: boolean }[] = [];
  private secretSparks: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  private heartGlowTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;

    this.staticLayer = document.createElement('canvas');
    this.staticLayer.width = this.w;
    this.staticLayer.height = this.h;
    this.bakeStaticAnthill();
    this.initEmbers();
  }

  private bakeStaticAnthill() {
    const ctx = this.staticLayer.getContext('2d', { alpha: false })!;
    ctx.imageSmoothingEnabled = false;
    const w = this.w;
    const h = this.h;
    const cx = Math.floor(w * 0.5);

    // 1. Twilight starlit night sky above the anthill surface (top 36px)
    const sky = ctx.createLinearGradient(0, 0, 0, 44);
    sky.addColorStop(0, '#090917');
    sky.addColorStop(1, '#15142a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 46);
    for (let i = 0; i < 36; i++) {
      const sx = Math.floor(hash2d(i, 1, 701) * w);
      const sy = Math.floor(hash2d(i, 2, 702) * 32);
      px(ctx, sx, sy, 1, 1, i % 4 === 0 ? '#ffe59c' : 'rgba(180,205,255,0.45)');
    }

    // 2. Stratified subterranean earth cross-section (Loam -> Clay -> Slate -> Obsidian!)
    const strata = [
      { y: 36, hh: 36, c1: '#1a1526', c2: '#221b30', rim: '#332842' },
      { y: 72, hh: 46, c1: '#1e1624', c2: '#271b2b', rim: '#3b2838' },
      { y: 118, hh: 48, c1: '#151424', c2: '#1c1b30', rim: '#2e2d4a' },
      { y: 166, hh: 44, c1: '#0f0e1c', c2: '#151326', rim: '#24203b' }
    ];
    for (const st of strata) {
      px(ctx, 0, st.y, w, st.hh, st.c1);
      for (let y = st.y; y < st.y + st.hh; y += 2) {
        for (let x = 0; x < w; x += 4) {
          const r = hash2d(x, y, 811);
          if (r > 0.62) px(ctx, x, y, 3, 2, st.c2);
          else if (r < 0.08) px(ctx, x, y, 2, 1, st.rim);
        }
      }
    }

    // 3. Classic domed pixel-art Anthill Mound rising at top-center!
    for (let x = cx - 78; x <= cx + 78; x++) {
      const norm = (x - cx) / 78;
      const moundH = Math.round(Math.pow(Math.max(0, 1 - norm * norm), 1.35) * 26);
      const topY = 38 - moundH;
      if (moundH > 0) {
        px(ctx, x, topY, 1, moundH + 4, '#241c2e');
        px(ctx, x, topY, 1, 2, '#3d3048');
        // Tiny pine needles & moss blades on the mound slope
        const r = hash2d(x, topY, 821);
        if (r > 0.72) px(ctx, x, topY - 2, 1, 2, '#2d5744');
        else if (r < 0.14) px(ctx, x, topY + 3, 2, 1, '#4f382e');
      }
    }
    // Surface grass & roots along the ground line (y=37)
    for (let x = 0; x < w; x += 2) {
      if (Math.abs(x - cx) > 74) {
        px(ctx, x, 35, 2, 3, '#1f362c');
        if (hash2d(x, 35, 825) > 0.6) px(ctx, x, 33, 1, 2, '#2c5442');
      }
      // Subtle root tendrils hanging down into topsoil
      if (hash2d(x, 40, 829) > 0.86) {
        const rLen = 8 + Math.floor(hash2d(x, 41, 830) * 18);
        for (let ry = 0; ry < rLen; ry++) {
          px(ctx, x + Math.round(Math.sin(ry * 0.4) * 1.2), 38 + ry, 1, 1, '#362738');
        }
      }
    }

    // 4. Carve the organic subterranean Anthill Tunnel Network (2-pass: warm rock rims first, then hollow dark shafts!)
    const tubes: [number, number, number, number, number][] = [
      [cx, 16, cx, 174, 7],
      [cx, 62, 74, 58, 5],
      [cx, 62, w - 74, 58, 5],
      [cx, 102, 56, 98, 6],
      [cx, 102, w - 56, 98, 6],
      [cx, 142, 78, 144, 5],
      [cx, 142, w - 78, 144, 5],
      [92, 60, 86, 142, 4],
      [w - 92, 60, w - 86, 142, 4]
    ];
    const strokeTubePass = (x0: number, y0: number, x1: number, y1: number, rad: number, color: string) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const tx = Math.round(x0 + (x1 - x0) * t);
        const ty = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI * 2) * 2.2);
        px(ctx, tx - rad, ty - rad, rad * 2, rad * 2, color);
      }
    };
    // Pass 1: chiseled outer earth rims
    for (const [x0, y0, x1, y1, rad] of tubes) {
      strokeTubePass(x0, y0, x1, y1, rad + 1, '#312642');
    }
    // Pass 2: deep hollow subterranean tunnel interiors
    for (const [x0, y0, x1, y1, rad] of tubes) {
      strokeTubePass(x0, y0, x1, y1, rad, '#0b0a16');
    }
    // Entrance arch at top of anthill dome
    px(ctx, cx - 7, 13, 14, 6, '#0b0a16');
    px(ctx, cx - 6, 12, 12, 2, '#0b0a16');

    const carveChamber = (mx: number, my: number, rx: number, ry: number, accent: string) => {
      for (let dy = -ry - 2; dy <= ry + 2; dy++) {
        for (let dx = -rx - 2; dx <= rx + 2; dx++) {
          const d = (dx * dx) / ((rx + 1.5) * (rx + 1.5)) + (dy * dy) / ((ry + 1.5) * (ry + 1.5));
          if (d <= 1) {
            const inner = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
            if (inner <= 1) {
              px(ctx, mx + dx, my + dy, 1, 1, dy > ry * 0.45 ? '#151226' : '#090813');
            } else {
              px(ctx, mx + dx, my + dy, 1, 1, dy < 0 ? '#362c4a' : '#231d33');
            }
          }
        }
      }
      // Subtle ambient glow inside chamber
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(rx, ry) * 1.1);
      g.addColorStop(0, accent);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = g;
      ctx.fillRect(mx - rx - 4, my - ry - 4, (rx + 4) * 2, (ry + 4) * 2);
      ctx.restore();
    };

    // Vaulted Colony Chambers (Brood Nursery, Crystal Vault, Warrior Barracks, Royal Sugar Heart!)
    carveChamber(68, 58, 18, 11, '#4ae88a'); // Upper-left Scout/Moss chamber
    carveChamber(w - 68, 58, 18, 11, '#35d6ff'); // Upper-right Crystal vault
    carveChamber(54, 98, 22, 13, '#ff8e3c'); // Mid-left Warrior hearth
    carveChamber(w - 54, 98, 22, 13, '#c866ff'); // Mid-right Phase/Queen sanctuary
    carveChamber(84, 144, 20, 12, '#ffd666'); // Lower-left Food/Honeydew vault
    carveChamber(w - 84, 144, 20, 12, '#4ae88a'); // Lower-right Brood nursery
    carveChamber(cx, 176, 42, 16, '#ffd866'); // Grand Royal Sugar Heart Chamber at bottom-center!

    // Decorate chambers with eggs, crystal clusters & central Golden Sugar Heart pedestal!
    // Golden eggs in brood chambers
    for (const [ex, ey] of [[w - 90, 149], [w - 84, 150], [w - 78, 149], [78, 149], [84, 150]]) {
      px(ctx, ex, ey, 3, 2, '#f5d98c');
      px(ctx, ex + 1, ey, 1, 1, '#ffffff');
    }
    // Crystal clusters in side vaults
    px(ctx, w - 72, 56, 3, 7, '#35d6ff');
    px(ctx, w - 68, 53, 3, 10, '#9ef0ff');
    px(ctx, 64, 56, 3, 7, '#3ce87a');
    px(ctx, 68, 54, 3, 9, '#a6ffd0');
    px(ctx, w - 58, 96, 3, 8, '#c866ff');
    px(ctx, w - 53, 94, 3, 10, '#f0b8ff');

    // Central Royal Chamber stone pedestal + radiant Sugar Crystal Heart!
    px(ctx, cx - 18, 185, 36, 4, '#2d2942');
    px(ctx, cx - 12, 182, 24, 3, '#433d5e');
    px(ctx, cx - 5, 172, 10, 10, '#ffcf4a');
    px(ctx, cx - 3, 174, 6, 6, '#fff4b8');
    px(ctx, cx - 2, 175, 3, 3, '#ffffff');

    // Warm bioluminescent fungal lanterns nestled along chamber ceilings
    this.lanterns = [
      { x: 68, y: 49, col: '#58f29b', phase: 0.4 },
      { x: w - 68, y: 49, col: '#63e2ff', phase: 1.3 },
      { x: 54, y: 87, col: '#ffaa44', phase: 2.1 },
      { x: w - 54, y: 87, col: '#df85ff', phase: 3.0 },
      { x: 84, y: 134, col: '#ffe074', phase: 3.9 },
      { x: w - 84, y: 134, col: '#58f29b', phase: 4.8 },
      { x: cx - 24, y: 164, col: '#ffcf5c', phase: 0.8 },
      { x: cx + 24, y: 164, col: '#ffcf5c', phase: 2.4 },
      { x: cx, y: 176, col: '#ffe688', phase: 1.7 }
    ];

    // Live silhouetted colony ants patrolling through the deep tunnels!
    this.tunnelAnts = [
      { x0: 76, x1: cx - 8, y: 61, spd: 11, phase: 0.2, col: '#4ae88a' },
      { x0: cx + 8, x1: w - 76, y: 61, spd: 13, phase: 1.7, col: '#48dcff' },
      { x0: 66, x1: cx - 10, y: 102, spd: 9, phase: 2.9, col: '#ff9642' },
      { x0: cx + 10, x1: w - 66, y: 102, spd: 12, phase: 4.1, col: '#df78ff' },
      { x0: 94, x1: w - 94, y: 145, spd: 10, phase: 0.9, col: '#ffe078' }
    ];

    // Deep subterranean bedrock floor along the very bottom edge
    px(ctx, 0, h - 4, w, 4, '#0c0b16');
    px(ctx, 0, h - 5, w, 1, '#1d1930');
  }

  private initEmbers() {
    this.embers = [];
    for (let i = 0; i < 24; i++) {
      this.embers.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        spd: 4 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        gold: i % 3 !== 0
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastDrawMs = 0;
    const tick = (now: number) => {
      if (!this.running) return;
      if (now - this.lastDrawMs >= 58) {
        const dt = this.lastDrawMs === 0 ? 0.05 : Math.min(0.12, (now - this.lastDrawMs) / 1000);
        this.lastDrawMs = now;
        this.elapsed += dt;
        this.draw(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.draw(0);
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  /** Interactive Easter Egg #2 ("Сердце муравейника"): click Golden Sugar Heart at bottom-center OR catch a patrolling tunnel ant! */
  tryClickAnthillSecret(normX: number, normY: number): boolean {
    const x = normX * this.w;
    const y = normY * this.h;
    const cx = Math.floor(this.w * 0.5);
    const cy = 176;
    let hitX = -1;
    let hitY = -1;

    if (Math.hypot(x - cx, y - cy) <= 24) {
      hitX = cx;
      hitY = cy;
    } else {
      for (const a of this.tunnelAnts) {
        const span = Math.max(8, a.x1 - a.x0);
        const cycle = (this.elapsed * a.spd + a.phase * 25) % (span * 2);
        const goingRight = cycle < span;
        const ax = goingRight ? a.x0 + cycle : a.x1 - (cycle - span);
        if (Math.hypot(x - ax, y - a.y) <= 14) {
          hitX = ax;
          hitY = a.y;
          break;
        }
      }
    }

    if (hitX < 0) return false;
    this.heartGlowTimer = 5.0;
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 16 + Math.random() * 48;
      this.secretSparks.push({
        x: hitX,
        y: hitY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        life: 1.0 + Math.random() * 0.5,
        col: i % 3 === 0 ? '#ffe878' : i % 3 === 1 ? '#63f5a4' : '#ffffff'
      });
    }
    return true;
  }

  private draw(dt: number) {
    const ctx = this.ctx;
    ctx.drawImage(this.staticLayer, 0, 0);

    if (this.heartGlowTimer > 0) {
      this.heartGlowTimer = Math.max(0, this.heartGlowTimer - dt);
      const cx = Math.floor(this.w * 0.5);
      const boost = Math.min(1, this.heartGlowTimer / 1.5);
      const g = ctx.createRadialGradient(cx, 176, 2, cx, 176, 48);
      g.addColorStop(0, `rgba(255, 248, 175, ${0.72 * boost})`);
      g.addColorStop(0.5, `rgba(92, 245, 168, ${0.32 * boost})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 48, 128, 96, 82);
    }

    // Pulsing bioluminescent fungal lanterns & Sugar Heart glow inside chambers!
    for (const l of this.lanterns) {
      const pulse = 0.22 + 0.1 * Math.sin(this.elapsed * 3.1 + l.phase);
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 16);
      g.addColorStop(0, l.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = g;
      ctx.fillRect(l.x - 16, l.y - 16, 32, 32);
      ctx.restore();
      px(ctx, l.x - 1, l.y, 2, 2, l.col);
    }

    // Tiny live pixel ants patrolling through the carved anthill galleries!
    for (const a of this.tunnelAnts) {
      const span = Math.max(8, a.x1 - a.x0);
      const cycle = ((this.elapsed * a.spd + a.phase * 25) % (span * 2));
      const goingRight = cycle < span;
      const ax = goingRight ? a.x0 + cycle : a.x1 - (cycle - span);
      drawTinyPixelAnt(ctx, ax, a.y, goingRight ? 1 : -1, a.col, this.elapsed + a.phase);
    }

    // Gently rising golden & emerald bioluminescent spores
    for (const e of this.embers) {
      e.y -= e.spd * dt;
      e.x += Math.sin(this.elapsed * 1.4 + e.phase) * 3 * dt;
      if (e.y < -2) {
        e.y = this.h + 2;
        e.x = Math.random() * this.w;
      }
      ctx.globalAlpha = 0.25 + 0.42 * Math.sin(this.elapsed * 2.5 + e.phase);
      px(ctx, e.x, e.y, 1, 1, e.gold ? '#ffd872' : '#58f29b');
    }
    for (let i = this.secretSparks.length - 1; i >= 0; i--) {
      const sp = this.secretSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 16 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        this.secretSparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, sp.life));
      px(ctx, sp.x, sp.y, 2, 2, sp.col);
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * Renders a unique TOP-DOWN subterranean pixel-art terrain & tunnel miniature for each Map card (NO pillars!).
 * Shows each map's authentic geological layers, carved nest & ant tunnels, crystal veins & hidden motif glint!
 */
export function createMapBiomeStripCanvas(level: LevelDefinition, index: number, unlocked: boolean, cleared100: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const w = 136;
  const h = 42;
  c.width = w;
  c.height = h;
  c.className = 'map-biome-canvas';
  const ctx = c.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = false;

  const pal = level.palette;
  const [bR, bG, bB] = pal.bgRgb;
  const [eR, eG, eB] = pal.emptyRgb;
  const [sR, sG, sB] = pal.softRgb;
  const [cR, cG, cB] = pal.clayRgb;
  const [stR, stG, stB] = pal.stoneRgb;
  const [oR, oG, oB] = pal.obsidianRgb;

  const colBg = `rgb(${bR},${bG},${bB})`;
  const colEmpty = `rgb(${eR},${eG},${eB})`;
  const colSoft = `rgb(${sR},${sG},${sB})`;
  const colClay = `rgb(${cR},${cG},${cB})`;
  const colStone = `rgb(${stR},${stG},${stB})`;
  const colObs = `rgb(${oR},${oG},${oB})`;

  // 1. Stratified top-down geological terrain layers radiating out from the nest center!
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  px(ctx, 0, 0, w, h, colBg);

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const dx = (x - cx) / (w * 0.52);
      const dy = (y - cy) / (h * 0.62);
      const dist = Math.hypot(dx, dy) + (hash2d(x, y, index * 37 + 11) - 0.5) * 0.24;
      let col = colObs;
      if (dist < 0.34) col = colSoft;
      else if (dist < 0.6) col = colClay;
      else if (dist < 0.85) col = colStone;
      px(ctx, x, y, 2, 2, col);
      // Subtle pixel mineral highlight
      if (hash2d(x, y, index * 53 + 7) > 0.86) {
        px(ctx, x, y, 1, 1, 'rgba(255,244,210,0.16)');
      }
    }
  }

  // 2. Organic carved top-down ant tunnels radiating from the central Nest pocket!
  const tunnelDirs = [
    [-1, -0.35],
    [1, -0.3],
    [-0.85, 0.45],
    [0.9, 0.4],
    [0, -0.9],
    [0.15, 0.9]
  ];
  for (let d = 0; d < tunnelDirs.length; d++) {
    const [vx, vy] = tunnelDirs[d];
    const len = 16 + Math.floor(hash2d(d, index, 901) * 32);
    for (let s = 0; s < len; s += 2) {
      const wiggle = Math.sin(s * 0.24 + index + d * 1.7) * 3.5;
      const tx = Math.round(cx + vx * s - vy * wiggle);
      const ty = Math.round(cy + vy * s + vx * wiggle);
      if (tx > 2 && tx < w - 4 && ty > 2 && ty < h - 4) {
        px(ctx, tx - 2, ty - 2, 5, 1, 'rgba(255,240,200,0.22)'); // bevel edge
        px(ctx, tx - 2, ty - 1, 5, 4, colEmpty);
      }
    }
  }

  // Central Nest cavern pocket with glowing emerald/accent ring
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      if (dx * dx + dy * dy <= 42) {
        px(ctx, cx + dx, cy + dy, 1, 1, colEmpty);
      }
    }
  }
  const nestGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
  nestGlow.addColorStop(0, cleared100 ? '#ffe885' : pal.accentHex);
  nestGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = unlocked ? 0.55 : 0.2;
  ctx.fillStyle = nestGlow;
  ctx.fillRect(cx - 14, cy - 14, 28, 28);
  ctx.restore();
  px(ctx, cx - 2, cy - 2, 4, 4, cleared100 ? '#fff2a8' : pal.accentHex);
  px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');

  // 3. Embedded glowing Skill Crystal pockets & distant Sugar glint!
  for (let i = 0; i < 8; i++) {
    const mx = 10 + Math.floor(hash2d(i, index, 512) * (w - 20));
    const my = 6 + Math.floor(hash2d(index, i, 719) * (h - 12));
    if (Math.hypot(mx - cx, my - cy) < 12) continue;
    const isSugar = i === 7 && unlocked;
    px(ctx, mx, my, 2, 2, isSugar ? '#ffe678' : i % 2 === 0 ? pal.accentHex : '#72f2ff');
    px(ctx, mx, my, 1, 1, '#ffffff');
  }

  // Subtle dark border vignette
  const vig = ctx.createRadialGradient(cx, cy, 18, cx, cy, 74);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, unlocked ? 'rgba(6,8,14,0.52)' : 'rgba(6,8,14,0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return c;
}

/** Crisp pixel-art ornate filigree divider SVG (inspired by Ref 2's crimson-gold top/bottom Skill Tree flourish!) */
export function renderPixelFiligreeSvg(flipY = false): string {
  const tf = flipY ? ' transform="scale(1,-1) translate(0,-28)"' : '';
  return `<svg class="st-filigree-svg" viewBox="0 0 360 28" shape-rendering="crispEdges" aria-hidden="true">
    <g${tf}>
      <!-- Outer crimson-gold stepped wing rails -->
      <rect x="8" y="22" width="136" height="2" fill="#c73a48"/>
      <rect x="216" y="22" width="136" height="2" fill="#c73a48"/>
      <rect x="4" y="22" width="2" height="2" fill="#f5b856"/>
      <rect x="354" y="22" width="2" height="2" fill="#f5b856"/>
      <rect x="28" y="20" width="108" height="2" fill="#8f2434"/>
      <rect x="224" y="20" width="108" height="2" fill="#8f2434"/>

      <!-- Left ornate scrolling flame / vine flourish -->
      <rect x="52" y="16" width="10" height="4" fill="#c73a48"/>
      <rect x="56" y="13" width="6" height="3" fill="#e65352"/>
      <rect x="74" y="14" width="14" height="6" fill="#c73a48"/>
      <rect x="78" y="10" width="8" height="4" fill="#e65352"/>
      <rect x="82" y="8" width="4" height="2" fill="#f5b856"/>
      <rect x="98" y="11" width="18" height="9" fill="#c73a48"/>
      <rect x="102" y="7" width="12" height="5" fill="#e65352"/>
      <rect x="106" y="5" width="4" height="2" fill="#f5b856"/>
      <rect x="122" y="8" width="22" height="12" fill="#c73a48"/>
      <rect x="126" y="4" width="14" height="6" fill="#e65352"/>
      <rect x="132" y="2" width="6" height="3" fill="#f5b856"/>

      <!-- Right mirrored flourish -->
      <rect x="298" y="16" width="10" height="4" fill="#c73a48"/>
      <rect x="298" y="13" width="6" height="3" fill="#e65352"/>
      <rect x="272" y="14" width="14" height="6" fill="#c73a48"/>
      <rect x="274" y="10" width="8" height="4" fill="#e65352"/>
      <rect x="274" y="8" width="4" height="2" fill="#f5b856"/>
      <rect x="244" y="11" width="18" height="9" fill="#c73a48"/>
      <rect x="246" y="7" width="12" height="5" fill="#e65352"/>
      <rect x="250" y="5" width="4" height="2" fill="#f5b856"/>
      <rect x="216" y="8" width="22" height="12" fill="#c73a48"/>
      <rect x="220" y="4" width="14" height="6" fill="#e65352"/>
      <rect x="222" y="2" width="6" height="3" fill="#f5b856"/>

      <!-- Center golden colony crown emblem -->
      <rect x="150" y="10" width="60" height="10" fill="#a82838"/>
      <rect x="158" y="6" width="44" height="8" fill="#e65352"/>
      <rect x="168" y="2" width="24" height="6" fill="#f5b856"/>
      <rect x="176" y="0" width="8" height="4" fill="#fff2b0"/>
      <rect x="174" y="10" width="12" height="12" fill="#1b1224"/>
      <rect x="176" y="12" width="8" height="8" fill="#f5b856"/>
      <rect x="178" y="14" width="4" height="4" fill="#fff8d6"/>
    </g>
  </svg>`;
}
