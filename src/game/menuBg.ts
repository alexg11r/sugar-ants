import { getOptimalDpr, isTouchPrimaryDevice } from '../core/device';
import { drawDetailedAnt } from '../core/renderer';
import { AntSkinId, AntTypeId } from '../core/types';

interface MenuAnt {
  type: AntTypeId;
  x: number;
  y: number;
  angle: number;
  speed: number;
  legPhase: number;
  turnTimer: number;
  trail: { x: number; y: number }[];
}

export class MenuBackground {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgCache: HTMLCanvasElement;
  private bgCacheCtx: CanvasRenderingContext2D;
  private ants: MenuAnt[] = [];
  private rafId = 0;
  private running = false;
  private lastTime = 0;
  private lastRenderMs = 0;
  private elapsed = 0;
  private viewW = 1;
  private viewH = 1;
  private mobile = false;
  private skin: AntSkinId = 'classic';
  private pointer: { x: number; y: number; active: boolean } = { x: 0, y: 0, active: false };
  private motes: { x: number; y: number; r: number; spd: number; phase: number; gold: boolean }[] = [];
  private boopSparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private processionTimer = 0;
  private processionAnts: { type: AntTypeId; x: number; y: number; offsetY: number; speed: number; legPhase: number }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.bgCache = document.createElement('canvas');
    this.bgCacheCtx = this.bgCache.getContext('2d', { alpha: false })!;
    this.resize();
    this.spawnAnts();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = true;
    });
    window.addEventListener('pointerleave', () => {
      this.pointer.active = false;
    });
  }

  private resize() {
    this.mobile = isTouchPrimaryDevice();
    const dpr = getOptimalDpr();
    this.viewW = Math.max(1, window.innerWidth);
    this.viewH = Math.max(1, window.innerHeight);
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.rebuildBgCache();
  }

  /** Pre-renders an atmospheric TOP-DOWN pixel-art subterranean anthill floor & carved cavern edges ONCE on resize */
  private rebuildBgCache() {
    const w = this.viewW;
    const h = this.viewH;
    this.bgCache.width = w;
    this.bgCache.height = h;
    const bctx = this.bgCacheCtx;

    // Paint onto a crisp low-res pixel-art buffer (cell = ~4px) and upscale pixelated for authentic top-down pixel art!
    const cell = Math.max(3, Math.round(Math.min(w, h) / 210));
    const gw = Math.ceil(w / cell);
    const gh = Math.ceil(h / cell);
    const pCanvas = document.createElement('canvas');
    pCanvas.width = gw;
    pCanvas.height = gh;
    const pctx = pCanvas.getContext('2d', { alpha: false })!;
    pctx.imageSmoothingEnabled = false;

    const hash = (x: number, y: number, s: number) => {
      let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
      n = ((n ^ (n >>> 13)) * 1274126177) | 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };

    const gcx = gw * 0.5;
    const gcy = gh * 0.48;

    // 1. Excavated TOP-DOWN subterranean sanctuary floor with subtle earthy stone micro-grain & radial mosaic!
    const img = pctx.createImageData(gw, gh);
    const data = img.data;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const dx = (x - gcx) / (gw * 0.52);
        const dy = (y - gcy) / (gh * 0.54);
        const rad = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        const n1 = hash(x, y, 17);
        const n2 = hash(x >> 1, y >> 1, 53);

        // Organic top-down cavern wall silhouette framing outer edges & corners, with 6 carved side tunnel openings!
        const tunnelCut =
          Math.pow(Math.max(0, Math.cos(ang * 3 + 0.35)), 6) * 0.24 +
          Math.pow(Math.max(0, Math.cos(ang * 2)), 8) * 0.14;
        const wallNoise = (Math.sin(ang * 7 + 1.2) * 0.05 + Math.cos(ang * 13) * 0.03 + (n2 - 0.5) * 0.06);
        const wallDist = rad - tunnelCut + wallNoise;

        const p = (y * gw + x) * 4;
        if (wallDist > 0.94) {
          // Solid top-down rock wall surrounding the subterranean chamber (stratified soil -> clay -> slate -> obsidian!)
          const depth = wallDist - 0.94;
          let r = 24, g = 21, b = 34;
          if (depth < 0.045) {
            // Crisp warm top-down rim bevel along the excavated rock wall lip!
            const rimLight = dy < 0 ? 18 : -6;
            r = 58 + rimLight + Math.round((n1 - 0.5) * 14);
            g = 48 + rimLight + Math.round((n1 - 0.5) * 12);
            b = 62 + Math.round((n1 - 0.5) * 12);
          } else if (depth < 0.14) {
            // Chiseled slate / clay rock band
            const band = ((x + y) & 3) === 0 ? 6 : 0;
            r = 34 + band + Math.round((n1 - 0.5) * 10);
            g = 28 + band + Math.round((n1 - 0.5) * 8);
            b = 44 + band + Math.round((n1 - 0.5) * 10);
          } else {
            // Deep obsidian bedrock corners
            r = 16 + Math.round((n1 - 0.5) * 7);
            g = 14 + Math.round((n1 - 0.5) * 6);
            b = 26 + Math.round((n1 - 0.5) * 8);
          }
          // Embedded glowing mineral/crystal flecks inside the top-down rock walls
          if (depth > 0.05 && depth < 0.22 && n1 > 0.986) {
            if (((x + y) & 1) === 0) {
              r = 68; g = 232; b = 152; // emerald crystal shard
            } else {
              r = 250; g = 186; b = 78; // amber resin crystal
            }
          }
          data[p] = Math.max(0, Math.min(255, r));
          data[p + 1] = Math.max(0, Math.min(255, g));
          data[p + 2] = Math.max(0, Math.min(255, b));
          data[p + 3] = 255;
        } else {
          // Top-down excavated sanctuary chamber floor!
          // Soft ambient-occlusion shadow right next to the rock walls
          const edgeShadow = wallDist > 0.85 ? (wallDist - 0.85) / 0.09 : 0;
          const grain = (n1 - 0.5) * 7;

          // Subtle concentric ancient carved stone floor rings & radiating colony paving (strictly top-down!)
          const ringDist = Math.hypot(x - gcx, y - gcy);
          const onCarvedRing =
            Math.abs(ringDist - Math.min(gw, gh) * 0.26) < 0.9 ||
            Math.abs(ringDist - Math.min(gw, gh) * 0.42) < 0.9;
          const onFlagstone = ((x & 15) === 0 || (y & 15) === 0) && rad < 0.72 && n2 > 0.35;

          let r = 13 + (1 - Math.min(1, rad)) * 8 + grain;
          let g = 17 + (1 - Math.min(1, rad)) * 12 + grain;
          let b = 22 + (1 - Math.min(1, rad)) * 10 + grain;

          if (onCarvedRing) {
            r += 14; g += 13; b += 9;
          } else if (onFlagstone) {
            r -= 3; g -= 3; b -= 3;
          }
          if (edgeShadow > 0) {
            const k = 1 - edgeShadow * 0.55;
            r *= k; g *= k; b *= k;
          }

          data[p] = Math.max(4, Math.min(255, Math.round(r)));
          data[p + 1] = Math.max(5, Math.min(255, Math.round(g)));
          data[p + 2] = Math.max(8, Math.min(255, Math.round(b)));
          data[p + 3] = 255;
        }
      }
    }
    pctx.putImageData(img, 0, 0);

    // Upscale the crisp top-down pixel-art floor onto bgCache
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(pCanvas, 0, 0, w, h);

    // Soft warm bioluminescent crystal lantern pools tucked into the 4 top-down cavern wall alcoves
    const alcoveGlows = [
      { x: w * 0.12, y: h * 0.22, col: 'rgba(66, 232, 148, 0.14)' },
      { x: w * 0.88, y: h * 0.22, col: 'rgba(255, 186, 82, 0.14)' },
      { x: w * 0.12, y: h * 0.78, col: 'rgba(255, 160, 68, 0.13)' },
      { x: w * 0.88, y: h * 0.78, col: 'rgba(72, 214, 255, 0.13)' }
    ];
    for (const al of alcoveGlows) {
      const r = Math.min(w, h) * 0.28;
      const g = bctx.createRadialGradient(al.x, al.y, 4, al.x, al.y, r);
      g.addColorStop(0, al.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = g;
      bctx.fillRect(al.x - r, al.y - r, r * 2, r * 2);
    }

    // Gentle framing vignette so the center menu remains super crisp & legible
    const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.22, w * 0.5, h * 0.48, Math.hypot(w, h) * 0.62);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 4, 9, 0.52)');
    bctx.fillStyle = vig;
    bctx.fillRect(0, 0, w, h);
  }

  private spawnAnts() {
    const w = this.viewW;
    const h = this.viewH;
    const mobile = this.mobile;
    const roster: AntTypeId[] = mobile
      ? ['worker', 'worker', 'scout', 'warrior', 'queen', 'brood']
      : [
          'worker', 'worker', 'worker', 'worker', 'worker', 'worker',
          'scout', 'scout', 'scout', 'scout',
          'warrior', 'warrior', 'warrior',
          'queen', 'brood', 'brood', 'brood'
        ];

    this.ants = roster.map((type) => ({
      type,
      x: Math.random() * w,
      y: Math.random() * h,
      angle: Math.random() * Math.PI * 2,
      speed: type === 'scout' ? 85 : type === 'queen' ? 24 : type === 'warrior' ? 38 : 48,
      legPhase: Math.random() * Math.PI * 2,
      turnTimer: 0.6 + Math.random() * 1.4,
      trail: []
    }));

    this.motes = Array.from({ length: mobile ? 10 : 34 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.2,
      spd: 7 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      gold: i % 4 === 0
    }));
  }

  setSkin(skin: AntSkinId) {
    this.skin = skin;
  }

  /** Easter Egg #3 ("Код колонии"): 10-second golden royal procession of a radiant Queen & escort ants! */
  triggerGoldenProcession() {
    const baseY = this.viewH * 0.78;
    this.processionTimer = 10.5;
    this.processionAnts = [
      { type: 'queen', x: -36, y: baseY, offsetY: 0, speed: Math.max(82, this.viewW / 9.5), legPhase: 0 },
      { type: 'warrior', x: -84, y: baseY - 26, offsetY: -26, speed: Math.max(82, this.viewW / 9.5), legPhase: 1.2 },
      { type: 'warrior', x: -84, y: baseY + 26, offsetY: 26, speed: Math.max(82, this.viewW / 9.5), legPhase: 2.4 },
      { type: 'scout', x: 24, y: baseY - 20, offsetY: -20, speed: Math.max(82, this.viewW / 9.5), legPhase: 3.1 },
      { type: 'scout', x: 24, y: baseY + 20, offsetY: 20, speed: Math.max(82, this.viewW / 9.5), legPhase: 4.0 },
      { type: 'worker', x: -132, y: baseY - 14, offsetY: -14, speed: Math.max(82, this.viewW / 9.5), legPhase: 0.7 },
      { type: 'worker', x: -132, y: baseY + 14, offsetY: 14, speed: Math.max(82, this.viewW / 9.5), legPhase: 1.9 }
    ];
    for (let k = 0; k < 28; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 95;
      this.boopSparks.push({
        x: this.viewW * 0.5,
        y: this.viewH * 0.35,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.95
      });
    }
  }

  /** Secret achievement interaction: boops a crawling background ant when clicked! */
  hitTestAndBoop(clientX: number, clientY: number): boolean {
    for (const ant of this.ants) {
      if (Math.hypot(clientX - ant.x, clientY - ant.y) <= 28) {
        ant.angle += Math.PI + (Math.random() - 0.5) * 0.8;
        ant.turnTimer = 0.25;
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
          const sp = 40 + Math.random() * 65;
          this.boopSparks.push({ x: ant.x, y: ant.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 });
        }
        return true;
      }
    }
    return false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.lastRenderMs = 0;
    const tick = (now: number) => {
      if (!this.running) return;
      // On mobile, cap menu ambient canvas to ~30 FPS so menu interactions & WebView UI stay butter-smooth!
      if (this.mobile && now - this.lastRenderMs < 32) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.lastRenderMs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private update(dt: number) {
    this.elapsed += dt;
    const w = this.viewW;
    const h = this.viewH;
    const recordTrails = !this.mobile;

    for (let i = this.boopSparks.length - 1; i >= 0; i--) {
      const sp = this.boopSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.boopSparks.splice(i, 1);
    }

    if (this.processionTimer > 0) {
      this.processionTimer = Math.max(0, this.processionTimer - dt);
      for (const pAnt of this.processionAnts) {
        pAnt.x += pAnt.speed * dt;
        pAnt.y = this.viewH * 0.78 + pAnt.offsetY + Math.sin(this.elapsed * 2.8 + pAnt.legPhase) * 6;
        pAnt.legPhase += dt * pAnt.speed * 0.25;
        if (Math.random() < dt * (pAnt.type === 'queen' ? 16 : 6)) {
          this.boopSparks.push({
            x: pAnt.x - 8 + (Math.random() - 0.5) * 10,
            y: pAnt.y + (Math.random() - 0.5) * 10,
            vx: -18 - Math.random() * 24,
            vy: (Math.random() - 0.5) * 20,
            life: 0.72
          });
        }
      }
      if (this.processionTimer <= 0) {
        this.processionAnts = [];
      }
    }

    for (const m of this.motes) {
      m.y -= m.spd * dt;
      m.x += Math.sin(this.elapsed * 0.8 + m.phase) * 8 * dt;
      if (m.y < -12) {
        m.y = h + 12;
        m.x = Math.random() * w;
      }
    }

    for (const ant of this.ants) {
      ant.turnTimer -= dt;
      if (ant.turnTimer <= 0) {
        ant.angle += (Math.random() - 0.5) * 1.1;
        ant.turnTimer = 0.7 + Math.random() * 1.6;
      }

      if (this.pointer.active) {
        const dx = this.pointer.x - ant.x;
        const dy = this.pointer.y - ant.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 45 && dist < 240) {
          const desired = Math.atan2(dy, dx);
          let diff = desired - ant.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ant.angle += diff * dt * 1.1;
        }
      }

      ant.x += Math.cos(ant.angle) * ant.speed * dt;
      ant.y += Math.sin(ant.angle) * ant.speed * dt;
      ant.legPhase += dt * ant.speed * 0.28;

      if (ant.x < -30) {
        ant.x = w + 28;
        ant.trail.length = 0;
      } else if (ant.x > w + 30) {
        ant.x = -28;
        ant.trail.length = 0;
      }
      if (ant.y < -30) {
        ant.y = h + 28;
        ant.trail.length = 0;
      } else if (ant.y > h + 30) {
        ant.y = -28;
        ant.trail.length = 0;
      }

      if (recordTrails) {
        const last = ant.trail[ant.trail.length - 1];
        if (!last || Math.hypot(ant.x - last.x, ant.y - last.y) > 7) {
          ant.trail.push({ x: ant.x, y: ant.y });
          if (ant.trail.length > 26) ant.trail.shift();
        }
      }
    }
  }

  private render() {
    const w = this.viewW;
    const h = this.viewH;
    const ctx = this.ctx;

    // 1 single fast blit of the cached radial-gradient subterranean backdrop (zero per-frame gradient allocation!)
    ctx.drawImage(this.bgCache, 0, 0, w, h);

    // Desktop gets gentle flowing strata + pheromone filaments + trails; mobile keeps it super lean & snappy
    if (!this.mobile) {
      const strataCount = 9;
      ctx.lineWidth = 1;
      for (let s = 0; s < strataCount; s++) {
        const baseY = (s / Math.max(1, strataCount - 1)) * h;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) {
          const wave =
            Math.sin(x * 0.0045 + s * 1.1 + this.elapsed * 0.14) * 22 +
            Math.cos(x * 0.009 - s * 0.7 + this.elapsed * 0.09) * 10;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = s % 3 === 0 ? 'rgba(60, 232, 122, 0.065)' : 'rgba(255, 224, 130, 0.032)';
        ctx.stroke();
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < this.ants.length; i++) {
        for (let j = i + 1; j < this.ants.length; j++) {
          const d = Math.hypot(this.ants[i].x - this.ants[j].x, this.ants[i].y - this.ants[j].y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(90, 240, 155, ${(1 - d / 130) * 0.12})`;
            ctx.beginPath();
            ctx.moveTo(this.ants[i].x, this.ants[i].y);
            ctx.lineTo(this.ants[j].x, this.ants[j].y);
            ctx.stroke();
          }
        }
      }

      for (const ant of this.ants) {
        if (ant.trail.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(ant.trail[0].x, ant.trail[0].y);
        for (let i = 1; i < ant.trail.length; i++) {
          ctx.lineTo(ant.trail[i].x, ant.trail[i].y);
        }
        ctx.strokeStyle = 'rgba(60, 232, 122, 0.09)';
        ctx.lineWidth = ant.type === 'queen' ? 8 : 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    // Floating bioluminescent spore motes (crisp pixel rectangles)
    for (const m of this.motes) {
      const a = 0.22 + 0.25 * Math.sin(this.elapsed * 2.1 + m.phase);
      ctx.fillStyle = m.gold ? `rgba(255, 232, 135, ${a})` : `rgba(88, 245, 155, ${a})`;
      const s = Math.max(2, Math.round(m.r * 1.7));
      ctx.fillRect(Math.round(m.x), Math.round(m.y), s, s);
    }

    // Draw articulated crawling ants in player's chosen cosmetic skin!
    for (const ant of this.ants) {
      drawDetailedAnt(ctx, ant.type, ant.x, ant.y, ant.angle, ant.legPhase, 0, this.mobile ? 4.4 : 5.2, this.skin);
    }

    // Golden Royal Procession (Easter Egg #3 "SUGAR" / Konami code!)
    if (this.processionTimer > 0 && this.processionAnts.length > 0) {
      for (const pAnt of this.processionAnts) {
        if (pAnt.x < -80 || pAnt.x > w + 80) continue;
        const glowR = pAnt.type === 'queen' ? 38 : 20;
        const g = ctx.createRadialGradient(pAnt.x, pAnt.y, 2, pAnt.x, pAnt.y, glowR);
        g.addColorStop(0, 'rgba(255, 232, 120, 0.45)');
        g.addColorStop(1, 'rgba(255, 190, 60, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(pAnt.x - glowR, pAnt.y - glowR, glowR * 2, glowR * 2);
        drawDetailedAnt(
          ctx,
          pAnt.type,
          pAnt.x,
          pAnt.y,
          0,
          pAnt.legPhase,
          0,
          pAnt.type === 'queen' ? 7.2 : 5.4,
          'royal',
          [255, 224, 96],
          true
        );
      }
    }

    for (const sp of this.boopSparks) {
      ctx.fillStyle = `rgba(255, 232, 120, ${Math.max(0, sp.life / 0.7)})`;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4);
    }
  }
}
