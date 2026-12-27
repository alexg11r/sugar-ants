import { CellType, LevelDefinition } from './types';
import { World } from './world';

const TL_W = 240;
const TL_H = 160;
const TL_MAX_FRAMES = 52;
const STORAGE_PREFIX = 'sugar_ants_timelapse_v2_';

export interface TimelapseEvent {
  frame: number;
  /** Normalized 0..1 coordinates */
  nx: number;
  ny: number;
  kind: 'spore' | 'sugar' | 'artifact' | 'vein' | 'echo';
}

export interface SavedTimelapse {
  v: 2;
  levelId: string;
  w: number;
  h: number;
  /** RLE-encoded initial terrain type map (values 0..6: 0=bg, 1=soil, 2=clay, 3=stone, 4=obsidian, 5=art, 6=special) */
  strataRle: string;
  /** RLE-encoded 1-bit dug frames */
  frames: string[];
  pcts: number[];
  /** Swarm centroid (nx, ny) per frame */
  swarmPts: [number, number][];
  /** Key dramatic flashes recorded during the run */
  events: TimelapseEvent[];
}

function rleEncodeNibbles(arr: Uint8Array): string {
  // Packs value (0..15) + run length into compact base64-safe string
  const out: string[] = [];
  let i = 0;
  const n = arr.length;
  while (i < n) {
    const v = arr[i];
    let run = 1;
    while (i + run < n && arr[i + run] === v && run < 4095) run++;
    out.push(v.toString(16) + run.toString(36));
    i += run;
  }
  return out.join(',');
}

function rleDecodeNibbles(str: string, expectedLen: number): Uint8Array {
  const out = new Uint8Array(expectedLen);
  if (!str) return out;
  const parts = str.split(',');
  let pos = 0;
  for (let i = 0; i < parts.length && pos < expectedLen; i++) {
    const p = parts[i];
    if (!p) continue;
    const v = parseInt(p[0], 16) || 0;
    const run = parseInt(p.slice(1), 36) || 1;
    const end = Math.min(expectedLen, pos + run);
    out.fill(v, pos, end);
    pos = end;
  }
  return out;
}

function rleEncodeBits(bits: Uint8Array): string {
  const out: number[] = [];
  let cur = 0;
  let run = 0;
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i] ? 1 : 0;
    if (b === cur) {
      run++;
    } else {
      out.push(run);
      cur = b;
      run = 1;
    }
  }
  out.push(run);
  return out.map((r) => r.toString(36)).join(',');
}

function rleDecodeBits(str: string, expectedLen: number): Uint8Array {
  const out = new Uint8Array(expectedLen);
  if (!str) return out;
  const parts = str.split(',');
  let pos = 0;
  let val = 0;
  for (let i = 0; i < parts.length && pos < expectedLen; i++) {
    const run = parseInt(parts[i], 36) || 0;
    const end = Math.min(expectedLen, pos + run);
    if (val === 1) out.fill(1, pos, end);
    pos = end;
    val ^= 1;
  }
  return out;
}

function sampleStrata(world: World): Uint8Array {
  const out = new Uint8Array(TL_W * TL_H);
  const w = world.width;
  const h = world.height;
  for (let ty = 0; ty < TL_H; ty++) {
    const sy0 = Math.floor((ty * h) / TL_H);
    const sy1 = Math.max(sy0 + 1, Math.floor(((ty + 1) * h) / TL_H));
    const my = (sy0 + sy1) >> 1;
    for (let tx = 0; tx < TL_W; tx++) {
      const sx0 = Math.floor((tx * w) / TL_W);
      const sx1 = Math.max(sx0 + 1, Math.floor(((tx + 1) * w) / TL_W));
      const mx = (sx0 + sx1) >> 1;
      // Prioritize HiddenArt contours so fine artwork lines stay razor-crisp!
      let isArt = false;
      for (const yy of [sy0, my]) {
        for (const xx of [sx0, mx]) {
          if (world.cells[yy * w + xx] === CellType.HiddenArt) {
            isArt = true;
            break;
          }
        }
        if (isArt) break;
      }
      if (isArt) {
        out[ty * TL_W + tx] = 5;
        continue;
      }
      const idx = my * w + mx;
      if (world.interiorMask[idx] !== 1) {
        out[ty * TL_W + tx] = 0;
        continue;
      }
      const c = world.cells[idx] as CellType;
      if (c === CellType.SoftSoil) out[ty * TL_W + tx] = 1;
      else if (c === CellType.Clay) out[ty * TL_W + tx] = 2;
      else if (c === CellType.Stone || c === CellType.CrackedBasalt || c === CellType.QuartzVein) out[ty * TL_W + tx] = 3;
      else if (c === CellType.Obsidian || c === CellType.MagmaObsidian) out[ty * TL_W + tx] = 4;
      else if (c === CellType.Empty) out[ty * TL_W + tx] = 1;
      else out[ty * TL_W + tx] = 6;
    }
  }
  return out;
}

function sampleDugMask(world: World): Uint8Array {
  const out = new Uint8Array(TL_W * TL_H);
  const w = world.width;
  const h = world.height;
  for (let ty = 0; ty < TL_H; ty++) {
    const my = Math.floor(((ty + 0.5) * h) / TL_H);
    const row = my * w;
    for (let tx = 0; tx < TL_W; tx++) {
      const mx = Math.floor(((tx + 0.5) * w) / TL_W);
      const idx = row + mx;
      if (world.cells[idx] === CellType.Empty && world.interiorMask[idx] === 1) {
        out[ty * TL_W + tx] = 1;
      }
    }
  }
  return out;
}

export class TimelapseRecorder {
  private levelId = '';
  private strata: Uint8Array | null = null;
  private frames: Uint8Array[] = [];
  private pcts: number[] = [];
  private swarmPts: [number, number][] = [];
  private events: TimelapseEvent[] = [];
  private lastCapturedPct = -10;

  reset(world: World) {
    this.levelId = world.level.id;
    this.strata = sampleStrata(world);
    this.frames = [sampleDugMask(world)];
    this.pcts = [0];
    this.swarmPts = [[world.nestX / world.width, world.nestY / world.height]];
    this.events = [];
    this.lastCapturedPct = 0;
  }

  recordEvent(world: World, x: number, y: number, kind: TimelapseEvent['kind']) {
    if (world.level.id !== this.levelId) return;
    if (this.events.length >= 48) return;
    this.events.push({
      frame: Math.max(0, this.frames.length - 1),
      nx: Math.max(0, Math.min(1, x / world.width)),
      ny: Math.max(0, Math.min(1, y / world.height)),
      kind
    });
  }

  maybeCapture(world: World, swarmX?: number, swarmY?: number, force = false) {
    if (world.level.id !== this.levelId || !this.strata) {
      this.reset(world);
    }
    const pct =
      world.stats.totalBreakable > 0
        ? Math.min(100, Math.round((world.stats.dugBreakable / world.stats.totalBreakable) * 100))
        : 0;
    if (!force && pct < this.lastCapturedPct + 1.9 && !(pct === 100 && this.lastCapturedPct < 100)) {
      return;
    }
    this.lastCapturedPct = pct;
    const snap = sampleDugMask(world);
    const sx = swarmX !== undefined ? swarmX / world.width : world.nestX / world.width;
    const sy = swarmY !== undefined ? swarmY / world.height : world.nestY / world.height;
    if (this.frames.length >= TL_MAX_FRAMES) {
      const dropIdx = Math.max(1, Math.floor(this.frames.length / 2));
      this.frames.splice(dropIdx, 1);
      this.pcts.splice(dropIdx, 1);
      this.swarmPts.splice(dropIdx, 1);
      for (const ev of this.events) {
        if (ev.frame > dropIdx) ev.frame--;
      }
    }
    this.frames.push(snap);
    this.pcts.push(pct);
    this.swarmPts.push([Math.round(sx * 1000) / 1000, Math.round(sy * 1000) / 1000]);
  }

  exportData(): SavedTimelapse | null {
    if (!this.strata || this.frames.length < 2) return null;
    return {
      v: 2,
      levelId: this.levelId,
      w: TL_W,
      h: TL_H,
      strataRle: rleEncodeNibbles(this.strata),
      frames: this.frames.map(rleEncodeBits),
      pcts: [...this.pcts],
      swarmPts: this.swarmPts.map((p) => [p[0], p[1]]),
      events: this.events.map((e) => ({ ...e }))
    };
  }

  saveToStorage(levelId = this.levelId): boolean {
    const data = this.exportData();
    if (!data) return false;
    try {
      localStorage.setItem(STORAGE_PREFIX + levelId, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }
}

export function loadSavedTimelapse(levelId: string): SavedTimelapse | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + levelId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedTimelapse;
    if (!parsed || parsed.v !== 2 || !Array.isArray(parsed.frames) || parsed.frames.length < 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedTimelapse(levelId: string): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_PREFIX + levelId));
  } catch {
    return false;
  }
}

export interface TimelapseController {
  stop: () => void;
  setProgress: (t: number) => void;
  setSpeed: (mult: number) => void;
  replay: () => void;
  exportWebm: (filename: string) => Promise<boolean>;
}

/**
 * Cinema-quality HD Excavation Timelapse Player:
 * - Renders real layered subterranean rock strata & carved cavern depth
 * - Animated glowing bioluminescent excavation frontier & live swarm cloud
 * - Dramatic event shockwaves (Spores, Golden Veins, Echo, Artifact, Sugar)
 * - Finale unveils the full glowing masterpiece + supports scrubber, 1x/2x speed & WebM video export!
 */
export function createTimelapsePlayer(
  canvas: HTMLCanvasElement,
  data: SavedTimelapse,
  level: LevelDefinition,
  onProgress?: (t: number, pct: number, done: boolean) => void
): TimelapseController {
  const ctx = canvas.getContext('2d')!;
  const tw = data.w;
  const th = data.h;
  const totalPx = tw * th;
  const strata = rleDecodeNibbles(data.strataRle, totalPx);
  const frames = data.frames.map((f) => rleDecodeBits(f, totalPx));
  const pal = level.palette;

  // Precompute first-dug frame index per pixel so playback interpolates smoothly at 60 FPS!
  const dugAt = new Uint16Array(totalPx);
  dugAt.fill(65535);
  for (let fi = 0; fi < frames.length; fi++) {
    const fr = frames[fi];
    for (let i = 0; i < totalPx; i++) {
      if (fr[i] === 1 && dugAt[i] === 65535) {
        dugAt[i] = fi;
      }
    }
  }

  const off = document.createElement('canvas');
  off.width = tw;
  off.height = th;
  const octx = off.getContext('2d')!;
  const img = octx.createImageData(tw, th);
  const px = img.data;

  const bloomOff = document.createElement('canvas');
  bloomOff.width = Math.round(tw * 0.5);
  bloomOff.height = Math.round(th * 0.5);
  const bctx = bloomOff.getContext('2d')!;

  const baseDurationMs = 6400;
  let speedMult = 1;
  let progress = 0;
  let lastWallMs = performance.now();
  let raf = 0;
  let stopped = false;
  let paused = false;

  const [bgR, bgG, bgB] = pal.bgRgb;
  const [emR, emG, emB] = pal.emptyRgb;
  const [soR, soG, soB] = pal.softRgb;
  const [clR, clG, clB] = pal.clayRgb;
  const [stR, stG, stB] = pal.stoneRgb;
  const [obR, obG, obB] = pal.obsidianRgb;
  const [arR, arG, arB] = pal.artGlowRgb;

  const renderAt = (tNorm: number) => {
    const clamped = Math.max(0, Math.min(1, tNorm));
    const maxF = Math.max(1, frames.length - 1);
    const fFloat = clamped * maxF;
    const fInt = Math.min(maxF, Math.floor(fFloat));
    const isFinal = clamped >= 0.985;

    for (let y = 0; y < th; y++) {
      const row = y * tw;
      for (let x = 0; x < tw; x++) {
        const i = row + x;
        const p = i * 4;
        const st = strata[i];
        const da = dugAt[i];
        const grain = ((x * 13 ^ y * 29) & 7) - 3;

        if (st === 5) {
          // Artwork relief: illuminates brightly once adjacent pixels are excavated or on finale!
          const adjDug =
            isFinal ||
            (x > 0 && dugAt[i - 1] <= fFloat) ||
            (x + 1 < tw && dugAt[i + 1] <= fFloat) ||
            (y > 0 && dugAt[i - tw] <= fFloat) ||
            (y + 1 < th && dugAt[i + tw] <= fFloat);
          if (adjDug) {
            const shimmer = isFinal ? 1.15 + 0.14 * Math.sin(clamped * 24 + (x + y) * 0.12) : 1.05;
            px[p] = Math.min(255, Math.round(arR * shimmer));
            px[p + 1] = Math.min(255, Math.round(arG * shimmer));
            px[p + 2] = Math.min(255, Math.round(arB * shimmer));
          } else {
            px[p] = Math.max(0, Math.round(bgR * 0.85));
            px[p + 1] = Math.max(0, Math.round(bgG * 0.85));
            px[p + 2] = Math.max(0, Math.round(bgB * 0.85));
          }
          px[p + 3] = 255;
          continue;
        }

        if (da <= fFloat) {
          const age = fFloat - da;
          if (age < 1.35 && !isFinal) {
            // Freshly carved bioluminescent frontier glow!
            const glow = 1 - age / 1.35;
            px[p] = Math.min(255, Math.round(emR + 110 * glow + 55 * glow * glow));
            px[p + 1] = Math.min(255, Math.round(emG + 205 * glow + 40 * glow * glow));
            px[p + 2] = Math.min(255, Math.round(emB + 125 * glow));
          } else {
            // Excavated cavern floor with subtle starry depth
            const speckle = ((x * 37 + y * 53) & 63) === 0 ? 18 : 0;
            px[p] = Math.min(255, emR + 10 + speckle);
            px[p + 1] = Math.min(255, emG + 14 + speckle);
            px[p + 2] = Math.min(255, emB + 18 + speckle);
          }
          px[p + 3] = 255;
        } else {
          // Real subterranean rock strata texture
          let r = bgR, g = bgG, b = bgB;
          if (st === 1) { r = soR; g = soG; b = soB; }
          else if (st === 2) { r = clR; g = clG; b = clB; }
          else if (st === 3) { r = stR; g = stG; b = stB; }
          else if (st === 4) { r = obR; g = obG; b = obB; }
          else if (st === 6) { r = 90; g = 232; b = 255; }
          px[p] = Math.max(0, Math.min(255, r + grain));
          px[p + 1] = Math.max(0, Math.min(255, g + grain));
          px[p + 2] = Math.max(0, Math.min(255, b + grain));
          px[p + 3] = 255;
        }
      }
    }
    octx.putImageData(img, 0, 0);

    // Composite HD canvas with crisp strata + soft bilinear bloom pass
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.fillStyle = pal.bgHex;
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, cw, ch);

    // Subtle bloom layer over illuminated artwork & active frontier
    bctx.clearRect(0, 0, bloomOff.width, bloomOff.height);
    bctx.imageSmoothingEnabled = true;
    bctx.drawImage(off, 0, 0, bloomOff.width, bloomOff.height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = isFinal ? 0.42 : 0.24;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bloomOff, 0, 0, cw, ch);
    ctx.restore();

    // Draw interpolated swarm energy cloud during excavation
    if (!isFinal && data.swarmPts.length > 0) {
      const s0 = data.swarmPts[Math.min(data.swarmPts.length - 1, fInt)];
      const s1 = data.swarmPts[Math.min(data.swarmPts.length - 1, fInt + 1)];
      const frac = fFloat - fInt;
      const sx = (s0[0] + (s1[0] - s0[0]) * frac) * cw;
      const sy = (s0[1] + (s1[1] - s0[1]) * frac) * ch;
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 28);
      g.addColorStop(0, 'rgba(130, 255, 190, 0.55)');
      g.addColorStop(1, 'rgba(130, 255, 190, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw recorded dramatic event flashes (spores, veins, artifact, Sugar!)
    for (let i = 0; i < data.events.length; i++) {
      const ev = data.events[i];
      const age = fFloat - ev.frame;
      if (age < 0 || age > 4.2) continue;
      const k = age / 4.2;
      const ex = ev.nx * cw;
      const ey = ev.ny * ch;
      const maxR = ev.kind === 'sugar' ? 56 : ev.kind === 'artifact' ? 40 : 26;
      const col =
        ev.kind === 'sugar'
          ? '#ffe875'
          : ev.kind === 'artifact'
            ? '#ff94b8'
            : ev.kind === 'spore'
              ? '#ff7e42'
              : ev.kind === 'vein'
                ? '#ffd845'
                : '#68f5ea';
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.lineWidth = ev.kind === 'sugar' ? 3 : 2;
      ctx.beginPath();
      ctx.arc(ex, ey, 4 + k * maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle film vignette + corner percentage watermark
    const pct = data.pcts[Math.min(data.pcts.length - 1, fInt)] ?? Math.round(clamped * 100);
    ctx.save();
    ctx.fillStyle = 'rgba(10, 10, 18, 0.65)';
    ctx.fillRect(cw - 88, ch - 28, 78, 20);
    ctx.strokeStyle = 'rgba(240, 194, 96, 0.45)';
    ctx.strokeRect(cw - 88, ch - 28, 78, 20);
    ctx.font = '800 11px system-ui, Segoe UI, sans-serif';
    ctx.fillStyle = '#ffe694';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}%`, cw - 49, ch - 18);
    ctx.restore();

    onProgress?.(clamped, pct, clamped >= 1);
  };

  const tick = (now: number) => {
    if (stopped) return;
    const dtMs = Math.min(60, now - lastWallMs);
    lastWallMs = now;
    if (!paused && progress < 1) {
      progress = Math.min(1, progress + (dtMs / baseDurationMs) * speedMult);
      renderAt(progress);
    }
    raf = requestAnimationFrame(tick);
  };
  renderAt(0);
  raf = requestAnimationFrame(tick);

  return {
    stop() {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
    },
    setProgress(t: number) {
      progress = Math.max(0, Math.min(1, t));
      renderAt(progress);
    },
    setSpeed(mult: number) {
      speedMult = mult;
    },
    replay() {
      progress = 0;
      paused = false;
      lastWallMs = performance.now();
      renderAt(0);
    },
    async exportWebm(filename: string): Promise<boolean> {
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) return false;
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      if (!mime) return false;
      const prevPaused = paused;
      paused = true;
      const stream = canvas.captureStream(30);
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      const donePromise = new Promise<boolean>((resolve) => {
        rec.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
          paused = prevPaused;
          resolve(true);
        };
      });
      rec.start();
      const totalSteps = 120;
      for (let step = 0; step <= totalSteps; step++) {
        renderAt(step / totalSteps);
        await new Promise((r) => window.setTimeout(r, 34));
      }
      await new Promise((r) => window.setTimeout(r, 450));
      rec.stop();
      return donePromise;
    }
  };
}
