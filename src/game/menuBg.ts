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
  carryingSugar?: boolean;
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
  /** Progression tier (0..10 completed maps) gradually enriches the sanctuary background with new landmarks, behavior & Easter eggs! */
  private completedCount = 0;
  private artifactsCount = 0;
  private clearedCount = 0;
  private pointer: { x: number; y: number; active: boolean } = { x: 0, y: 0, active: false };
  private motes: { x: number; y: number; r: number; spd: number; phase: number; color: string }[] = [];
  private boopSparks: { x: number; y: number; vx: number; vy: number; life: number; color?: string }[] = [];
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

  /** Evolves the Main Menu sanctuary cavern progressively with each completed map (0..10), artifacts & 100% clears! */
  setProgress(completedCount: number, artifactsCount = 0, clearedCount = 0) {
    const c = Math.max(0, Math.min(10, completedCount | 0));
    const a = Math.max(0, artifactsCount | 0);
    const cl = Math.max(0, clearedCount | 0);
    if (c === this.completedCount && a === this.artifactsCount && cl === this.clearedCount) return;
    this.completedCount = c;
    this.artifactsCount = a;
    this.clearedCount = cl;
    this.rebuildBgCache();
    this.spawnAnts();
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

  /** Pre-renders a 100% cohesive pixel-art TOP-DOWN subterranean cavern that grows new geological & mosaic pixel layers with each completed map (0..10)! */
  private rebuildBgCache() {
    const w = this.viewW;
    const h = this.viewH;
    this.bgCache.width = w;
    this.bgCache.height = h;
    const bctx = this.bgCacheCtx;
    const prog = this.completedCount;

    const cell = Math.max(3, Math.round(Math.min(w, h) / 220));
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
    const minG = Math.min(gw, gh);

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
        const n3 = hash(x >> 2, y >> 2, 97);

        const tunnelCut =
          Math.pow(Math.max(0, Math.cos(ang * 3 + 0.35)), 6) * 0.24 +
          Math.pow(Math.max(0, Math.cos(ang * 2)), 8) * 0.14;
        const wallNoise = Math.sin(ang * 7 + 1.2) * 0.05 + Math.cos(ang * 13) * 0.03 + (n2 - 0.5) * 0.06;
        const wallDist = rad - tunnelCut + wallNoise;

        const p = (y * gw + x) * 4;
        if (wallDist > 0.94) {
          const depth = wallDist - 0.94;
          let r = 24, g = 21, b = 34;

          // Base terraced pixel rock strata (deepens & enriches as new geological layers unlock!)
          if (depth < 0.045) {
            const rimLight = dy < 0 ? 18 : -6;
            r = 56 + rimLight + Math.round((n1 - 0.5) * 14);
            g = 48 + rimLight + Math.round((n1 - 0.5) * 12);
            b = 62 + Math.round((n1 - 0.5) * 12);
            // Map 5+: Pure pixel-dithered bioluminescent moss & lichen clinging strictly to the rock rim!
            if (prog >= 5 && n2 > 0.52 && ((x + y * 3) & 3) !== 0) {
              r = 26 + Math.round(n1 * 18);
              g = 96 + Math.round(n1 * 64);
              b = 64 + Math.round(n1 * 32);
            }
          } else if (depth < 0.14) {
            const band = ((x + y) & 3) === 0 ? 6 : 0;
            r = 34 + band + Math.round((n1 - 0.5) * 10);
            g = 28 + band + Math.round((n1 - 0.5) * 8);
            b = 44 + band + Math.round((n1 - 0.5) * 10);

            // Map 6+: Glacial frost-slate stratum inlaid into upper rock shelf
            if (prog >= 6 && dy < -0.15 && n3 > 0.58) {
              r = 44 + Math.round(n1 * 22);
              g = 84 + Math.round(n1 * 38);
              b = 118 + Math.round(n1 * 48);
            }
            // Map 9+: Carved ancient pixel stone masonry courses embedded into cavern walls
            if (prog >= 9 && ((y % 6 === 0) || (((x + (Math.floor(y / 6) & 1) * 4) % 8 === 0)))) {
              r -= 10; g -= 10; b -= 12;
            }
          } else {
            r = 16 + Math.round((n1 - 0.5) * 7);
            g = 14 + Math.round((n1 - 0.5) * 6);
            b = 26 + Math.round((n1 - 0.5) * 8);

            // Map 7+: Pure pixel-art magma fissures cracking deep inside the lower basalt strata!
            if (prog >= 7 && dy > 0.1) {
              const crack = Math.abs(Math.sin(x * 0.16 + Math.cos(y * 0.18) * 2.1));
              if (crack < 0.065 && n2 > 0.35) {
                const hot = crack < 0.025;
                r = hot ? 236 : 168;
                g = hot ? 124 : 52;
                b = hot ? 46 : 24;
              }
            }
            // Map 8+: Deep amethyst & void-obsidian crystalline seams in far outer corners
            if (prog >= 8 && depth > 0.2 && n3 > 0.72) {
              const vein = ((x - y) & 7) === 0;
              if (vein) {
                r = 68; g = 42; b = 118;
              }
            }
          }

          // Progressive embedded pixel mineral veins & crystal clusters (strictly 1-2px pixel-grid craft!)
          // Map 1+: Emerald crystal clusters near cavern edge
          if (prog >= 1 && depth > 0.045 && depth < 0.18 && n3 > 0.86 && n1 > 0.62) {
            r = 56; g = 212; b = 136;
          }
          // Map 3+: Golden quartz ore flecks embedded in mid-strata
          if (prog >= 3 && depth > 0.06 && depth < 0.22 && hash(x >> 1, y >> 1, 131) > 0.91 && n1 > 0.55) {
            r = 228; g = 182; b = 74;
          }
          // Map 4+: Violet amethyst crystal pixels along dark outer strata
          if (prog >= 4 && depth > 0.11 && depth < 0.28 && hash(x >> 1, y >> 1, 173) > 0.92 && n1 > 0.55) {
            r = 166; g = 104; b = 236;
          }
          // Map 6+: Cyan ice-crystal prism pixels in upper walls
          if (prog >= 6 && dy < 0 && depth > 0.05 && depth < 0.2 && hash(x >> 1, y >> 1, 211) > 0.93 && n1 > 0.5) {
            r = 112; g = 228; b = 252;
          }

          data[p] = Math.max(0, Math.min(255, r));
          data[p + 1] = Math.max(0, Math.min(255, g));
          data[p + 2] = Math.max(0, Math.min(255, b));
          data[p + 3] = 255;
        } else {
          const edgeShadow = wallDist > 0.85 ? (wallDist - 0.85) / 0.09 : 0;
          const grain = (n1 - 0.5) * 6.5;
          const ringDist = Math.hypot(x - gcx, y - gcy);
          const onInnerRing = Math.abs(ringDist - minG * 0.26) < 0.85;
          const onOuterRing = prog >= 3 && Math.abs(ringDist - minG * 0.41) < 0.85;

          // Map 2+: Stepped pixel flagstone terrace spreading outward as maps are completed
          const tileExtent = prog >= 2 ? Math.min(0.86, 0.52 + prog * 0.04) : 0.48;
          const onFlagstone = ((x & 15) === 0 || (y & 15) === 0) && rad < tileExtent && n2 > 0.35;
          const onSubTile = prog >= 2 && ((x & 7) === 0 || (y & 7) === 0) && rad < tileExtent * 0.72 && ((x ^ y) & 1) === 0;

          let r = 13 + (1 - Math.min(1, rad)) * 8 + grain;
          let g = 17 + (1 - Math.min(1, rad)) * 12 + grain;
          let b = 22 + (1 - Math.min(1, rad)) * 10 + grain;

          // Subtle pixel-art floor stone tint variation per tile (Map 2+)
          if (prog >= 2 && rad < tileExtent) {
            const tileTone = (hash(x >> 4, y >> 4, 71) - 0.5) * 6;
            r += tileTone;
            g += tileTone * 1.05;
            b += tileTone * 1.1;
          }

          if (onInnerRing || onOuterRing) {
            // Carved pixel stone ring inlaid into the floor (gilded brass flecks after Map 3!)
            const gilded = prog >= 3 && ((x + y) & 3) === 0;
            r += gilded ? 30 : 12;
            g += gilded ? 23 : 11;
            b += gilded ? 9 : 8;
          } else if (onFlagstone) {
            r -= 4; g -= 4; b -= 4;
          } else if (onSubTile) {
            r -= 2; g -= 2; b -= 2;
          }

          // Map 10 (or 5+ 100% clears): Subtle inlaid pixel Sanctuary mosaic corner accents on the stone floor!
          if ((prog >= 10 || this.clearedCount >= 5) && rad < 0.62) {
            const tx = x & 15;
            const ty = y & 15;
            if ((tx === 1 || tx === 15) && (ty === 1 || ty === 15)) {
              r += 24; g += 20; b += 8;
            }
          }

          // Map 4+: Tiny inlaid pixel pebbles & faint mineral dust specks on excavated floor
          if (prog >= 4 && rad < 0.8 && n1 > 0.992) {
            r += 16; g += 26; b += 22;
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

    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(pCanvas, 0, 0, w, h);

    // Gentle framing vignette so the center menu remains crisp & legible
    const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.24, w * 0.5, h * 0.48, Math.hypot(w, h) * 0.62);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 4, 9, 0.52)');
    bctx.fillStyle = vig;
    bctx.fillRect(0, 0, w, h);
  }

  private spawnAnts() {
    const w = this.viewW;
    const h = this.viewH;
    const mobile = this.mobile;
    const prog = this.completedCount;

    // Ant species on the Menu floor evolve naturally with the player's campaign progress!
    const roster: AntTypeId[] = [];
    const baseWorkers = mobile ? 3 : 5;
    for (let i = 0; i < baseWorkers; i++) roster.push('worker');
    if (prog >= 1) {
      roster.push('warrior');
      if (!mobile) roster.push('warrior');
    }
    if (prog >= 2) {
      roster.push('scout');
      if (!mobile) roster.push('scout', 'scout');
    }
    if (prog >= 4) {
      roster.push('queen', 'brood');
      if (!mobile) roster.push('brood');
    }
    if (prog >= 7 && !mobile) {
      roster.push('warrior', 'compass');
    }
    if (prog >= 10) {
      roster.push('phantom');
    }

    this.ants = roster.map((type, idx) => ({
      type,
      x: Math.random() * w,
      y: Math.random() * h,
      angle: Math.random() * Math.PI * 2,
      // Calm, meditative walking speeds!
      speed: type === 'scout' ? 54 : type === 'queen' ? 18 : type === 'warrior' ? 28 : 34,
      legPhase: Math.random() * Math.PI * 2,
      turnTimer: 0.9 + Math.random() * 1.8,
      carryingSugar: prog >= 9 && type === 'worker' && idx % 2 === 0
    }));

    const motePalette = [
      'rgba(104, 240, 168,',
      'rgba(255, 224, 128,',
      ...(prog >= 2 ? ['rgba(128, 238, 255,'] : []),
      ...(prog >= 4 ? ['rgba(208, 152, 255,'] : []),
      ...(prog >= 7 ? ['rgba(255, 148, 76,'] : [])
    ];
    const moteCount = mobile ? 8 + Math.min(8, prog) : 18 + Math.min(20, prog * 2);
    this.motes = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 1.8,
      spd: 5 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      color: motePalette[i % motePalette.length]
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
      { type: 'queen', x: -36, y: baseY, offsetY: 0, speed: Math.max(76, this.viewW / 10.5), legPhase: 0 },
      { type: 'warrior', x: -84, y: baseY - 26, offsetY: -26, speed: Math.max(76, this.viewW / 10.5), legPhase: 1.2 },
      { type: 'warrior', x: -84, y: baseY + 26, offsetY: 26, speed: Math.max(76, this.viewW / 10.5), legPhase: 2.4 },
      { type: 'scout', x: 24, y: baseY - 20, offsetY: -20, speed: Math.max(76, this.viewW / 10.5), legPhase: 3.1 },
      { type: 'scout', x: 24, y: baseY + 20, offsetY: 20, speed: Math.max(76, this.viewW / 10.5), legPhase: 4.0 },
      { type: 'worker', x: -132, y: baseY - 14, offsetY: -14, speed: Math.max(76, this.viewW / 10.5), legPhase: 0.7 },
      { type: 'worker', x: -132, y: baseY + 14, offsetY: 14, speed: Math.max(76, this.viewW / 10.5), legPhase: 1.9 }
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
      m.x += Math.sin(this.elapsed * 0.8 + m.phase) * 7 * dt;
      if (m.y < -12) {
        m.y = h + 12;
        m.x = Math.random() * w;
      }
    }

    for (const ant of this.ants) {
      ant.turnTimer -= dt;
      if (ant.turnTimer <= 0) {
        ant.angle += (Math.random() - 0.5) * 0.95;
        ant.turnTimer = 0.9 + Math.random() * 1.8;
      }

      if (this.pointer.active) {
        const dx = this.pointer.x - ant.x;
        const dy = this.pointer.y - ant.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 55 && dist < 210) {
          const desired = Math.atan2(dy, dx);
          let diff = desired - ant.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ant.angle += diff * dt * 0.85;
        }
      }

      ant.x += Math.cos(ant.angle) * ant.speed * dt;
      ant.y += Math.sin(ant.angle) * ant.speed * dt;
      ant.legPhase += dt * ant.speed * 0.34;

      if (ant.x < -30) ant.x = w + 28;
      else if (ant.x > w + 30) ant.x = -28;
      if (ant.y < -30) ant.y = h + 28;
      else if (ant.y > h + 30) ant.y = -28;
    }
  }

  private render() {
    const w = this.viewW;
    const h = this.viewH;
    const ctx = this.ctx;

    // 1 single fast blit of the cached evolving pixel-art cavern backdrop (zero vector overlays or lanterns!)
    ctx.drawImage(this.bgCache, 0, 0, w, h);

    // Subtle crisp pixel spore motes (snapped pixel squares matching the cavern pixel grid!)
    for (const m of this.motes) {
      const a = 0.18 + 0.26 * Math.sin(this.elapsed * 2.0 + m.phase);
      const sz = Math.max(2, Math.round(m.r * 1.6));
      ctx.fillStyle = `${m.color}${a.toFixed(2)})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), sz, sz);
    }

    // Draw articulated crawling ants in player's chosen cosmetic skin (clean, no strange green trail!)
    for (const ant of this.ants) {
      drawDetailedAnt(ctx, ant.type, ant.x, ant.y, ant.angle, ant.legPhase, 0, this.mobile ? 4.4 : 5.4, this.skin);
      // Map 9+: Some workers carry tiny gleaming pixel sugar crumbs in their mandibles!
      if (ant.carryingSugar) {
        const cx = Math.round(ant.x + Math.cos(ant.angle) * 14);
        const cy = Math.round(ant.y + Math.sin(ant.angle) * 14);
        ctx.fillStyle = '#fff2a6';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      }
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
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
