import {
  BeaconFlowField,
  computeBeaconFlowField,
  computeInteriorMask,
  computeReachableMask,
  computeReachableWithDist,
  isReachableTerrainSquare,
  sampleBeaconFlowAngle
} from './reachability';
import {
  ArtifactDef,
  BiomeFeature,
  CellType,
  DigMaterial,
  LevelDefinition,
  PheromoneBeacon,
  RiftEasterEgg,
  SubterraneanOutpost,
  SubterraneanParasite,
  WorldStats
} from './types';

export interface WorldSnapshot {
  v: 1;
  levelId: string;
  width: number;
  height: number;
  nestX: number;
  nestY: number;
  sugarX: number;
  sugarY: number;
  sugarExposed: boolean;
  artifactId: string | null;
  artifactX: number;
  artifactY: number;
  artifactExposed: boolean;
  stats: WorldStats;
  cellsRle: string;
  revealedRle: string;
  artExposedRle: string;
  damagedHp: [number, number][];
  parasites?: SubterraneanParasite[];
  outposts?: SubterraneanOutpost[];
}

const RLE_ALPHA = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Ultra-compact RLE encoder for 0..35 cell/nibble arrays (backwards-compatible with 0..f hex): single base36 char + base36 run length */
function encodeNibbleRle(arr: Uint8Array, shiftRight = 0): string {
  const n = arr.length;
  if (n === 0) return '';
  const mask = shiftRight > 0 ? 15 : 31;
  const parts: string[] = [];
  let cur = (arr[0] >> shiftRight) & mask;
  let run = 1;
  for (let i = 1; i < n; i++) {
    const v = (arr[i] >> shiftRight) & mask;
    if (v === cur) {
      run++;
    } else {
      parts.push(run === 1 ? RLE_ALPHA[cur] : RLE_ALPHA[cur] + run.toString(36));
      cur = v;
      run = 1;
    }
  }
  parts.push(run === 1 ? RLE_ALPHA[cur] : RLE_ALPHA[cur] + run.toString(36));
  return parts.join(',');
}

function decodeNibbleRle(rle: string, target: Uint8Array, expandToByte = false): boolean {
  const parts = rle.split(',');
  let pos = 0;
  const maxLen = target.length;
  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    if (!token) continue;
    const val = parseInt(token[0], 36);
    if (Number.isNaN(val)) return false;
    const run = token.length === 1 ? 1 : parseInt(token.slice(1), 36);
    if (!Number.isFinite(run) || run <= 0) return false;
    const outVal = expandToByte ? (val << 4) | val : val;
    const end = Math.min(maxLen, pos + run);
    target.fill(outVal, pos, end);
    pos = end;
    if (pos >= maxLen) break;
  }
  return pos === maxLen;
}

export interface DigResult {
  hitSolid: boolean;
  hitIndestructible: boolean;
  dugCount: number;
  damagedCount: number;
  damageDealt: number;
  crystalsBroken: number;
  sugarHit: boolean;
  artifactFound: ArtifactDef | null;
  artRevealed: number;
  sporeBlasts: { x: number; y: number }[];
  sugarDustHits: { x: number; y: number }[];
  cocoonHatches: { x: number; y: number }[];
  energyGeodeHits: { x: number; y: number }[];
  goldenVeinHits: { x: number; y: number }[];
  echoCrystalHits: { x: number; y: number; targetX?: number; targetY?: number }[];
  quartzFlashes: { x: number; y: number }[];
  outpostsCaptured: SubterraneanOutpost[];
  parasitesAwakened?: { x: number; y: number }[];
  material?: DigMaterial;
}

export const BLOCK_HP: Record<number, number> = {
  [CellType.Empty]: 0,
  [CellType.SoftSoil]: 3,
  [CellType.Clay]: 8,
  [CellType.Stone]: 18,
  [CellType.Obsidian]: 36,
  [CellType.HiddenArt]: 255,
  [CellType.SkillCrystal]: 10,
  [CellType.Sugar]: 1,
  [CellType.Artifact]: 6,
  [CellType.ExplosiveSpore]: 5,
  [CellType.SugarDust]: 6,
  [CellType.AncientCocoon]: 7,
  [CellType.QuartzVein]: 14,
  [CellType.CrackedBasalt]: 28,
  [CellType.MagmaObsidian]: 48,
  [CellType.EnergyGeode]: 7,
  [CellType.GoldenVein]: 6,
  [CellType.EchoCrystal]: 5
};

export class World {
  /** Tracks last Sugar spawn bearing per level so every fresh start puts Sugar in a genuinely DIFFERENT far sector! */
  private static lastSugarAngle = new Map<string, number>();

  readonly width: number;
  readonly height: number;
  readonly level: LevelDefinition;
  revealRadius: number;

  cells: Uint8Array;
  hp: Uint8Array;
  maxHp: Uint8Array;
  /** 1 if this pixel is adjacent to at least one Empty pixel (for calm rim shading) */
  isEdge: Uint8Array;
  /** 1 if this pixel is within tunnel vision radius (reveals SkillCrystals!) */
  revealedMask: Uint8Array;
  /** 1 if this HiddenArt pixel has been exposed to Empty space */
  artExposed: Uint8Array;
  /** 1 if this cell is genuinely reachable by ants with 3x3 clearance (for safe item spawning) */
  reachableMask: Uint8Array;
  /** 1 if this cell is inside the watertight 4-connected playable cavity right up to HiddenArt faces */
  interiorMask: Uint8Array;
  /** 1 if this cell is currently corroded by Scout acid poison */
  poisonMask: Uint8Array;
  private poisonEntries = new Map<number, { timeLeft: number; dps: number; accum: number }>();
  noise: Uint8Array;

  nestX: number;
  nestY: number;
  sugarX: number;
  sugarY: number;
  sugarExposed = false;

  artifactDef: ArtifactDef | null = null;
  artifactX = -1;
  artifactY = -1;
  artifactExposed = false;

  /** Sleeping subterranean parasites (Level 4+) that slowly refill tunnels & eat careless ants */
  parasites: SubterraneanParasite[] = [];
  /** Dormant Subterranean Outposts (Maps 9 & 10) that spawn bonus ants once captured */
  outposts: SubterraneanOutpost[] = [];
  biomeFeatures: BiomeFeature[] = [];
  riftEasterEggs: RiftEasterEgg[] = [];
  parasitesEnabled = true;
  extraOutposts = 0;
  sporeChainActive = false;
  royalHarvestActive = false;
  challengeRockHpMult = 1;
  doctrineExtraFindsMult = 1;
  private magnetAccum = 0;
  /** The single Skill Crystal currently being fractured by the Crystal Magnet blessing (ONLY this crystal highlights!) */
  magnetTargetCoord: { x: number; y: number } | null = null;
  private sporeChainDepth = 0;
  /** Fast coordinate index of placed Skill Crystals so Crystal Magnet & Crystal Echo are O(crystals) instead of scanning 2.8M pixels! */
  crystalCoords: { x: number; y: number }[] = [];

  /** Cached BFS Flow-Field guiding ants smoothly around HiddenArt walls toward the active Beacon */
  beaconFlowField: BeaconFlowField | null = null;
  private beaconFlowKey = '';
  private beaconFlowRefreshAccum = 0;

  stats: WorldStats;
  /** Incremented whenever cells, HP, exposure or fog change (used by renderer to skip redundant pixel rebuilds!) */
  visualVersion = 1;
  /** 64x64 dirty-tile grid: updating 2 distant ants on a 2080x1360 map only touches 2 tiles (8K px) instead of 2M px! */
  readonly dirtyTileSize = 64;
  readonly dirtyTilesX: number;
  readonly dirtyTilesY: number;
  private dirtyTiles: Uint8Array;
  private dirtyTileCount = 0;
  private dirtyMinX = 0;
  private dirtyMinY = 0;
  private dirtyMaxX = -1;
  private dirtyMaxY = -1;
  private dirtyFull = true;
  /** Throttled cache of remaining interior terrain coordinates for >=98% endgame cleanup steering */
  private cleanupSpots: { x: number; y: number }[] = [];
  private cleanupSpotsVersion = -1;
  private cleanupNextRefreshMs = 0;

  constructor(
    level: LevelDefinition,
    farSenseMutation = false,
    artifactToSpawn: ArtifactDef | null = null,
    skipGenerate = false,
    parasitesEnabled = true,
    extraOutposts = 0,
    sporeChainActive = false,
    royalHarvestActive = false,
    challengeRockHpMult = 1,
    doctrineExtraFindsMult = 1
  ) {
    this.level = level;
    this.width = level.width;
    this.height = level.height;
    this.dirtyTilesX = Math.ceil(this.width / this.dirtyTileSize);
    this.dirtyTilesY = Math.ceil(this.height / this.dirtyTileSize);
    this.dirtyTiles = new Uint8Array(this.dirtyTilesX * this.dirtyTilesY);
    this.revealRadius = farSenseMutation ? 36 : 22;
    this.artifactDef = artifactToSpawn;
    this.parasitesEnabled = parasitesEnabled;
    this.extraOutposts = extraOutposts;
    this.sporeChainActive = sporeChainActive;
    this.royalHarvestActive = royalHarvestActive;
    this.challengeRockHpMult = challengeRockHpMult;
    this.doctrineExtraFindsMult = doctrineExtraFindsMult;

    const size = this.width * this.height;
    this.cells = new Uint8Array(size);
    this.hp = new Uint8Array(size);
    this.maxHp = new Uint8Array(size);
    this.isEdge = new Uint8Array(size);
    this.revealedMask = new Uint8Array(size);
    this.artExposed = new Uint8Array(size);
    this.reachableMask = new Uint8Array(size);
    this.interiorMask = new Uint8Array(size);
    this.poisonMask = new Uint8Array(size);
    this.noise = new Uint8Array(size);

    this.nestX = Math.floor(this.width * 0.5);
    this.nestY = Math.floor(this.height * 0.5);
    this.sugarX = Math.floor(this.width * 0.28);
    this.sugarY = Math.floor(this.height * 0.28);

    this.stats = {
      totalBreakable: 0,
      dugBreakable: 0,
      totalArt: 0,
      revealedArt: 0,
      sugarFound: false,
      mapCleared: false,
      artifactCollected: false,
      crystalsCollected: 0,
      totalCrystals: 0
    };

    if (!skipGenerate) {
      this.generate();
    }
  }

  /** Returns effective max HP for a cell on this level (Levels 7 & 8 have +50% tougher rocks!) */
  getBlockHp(type: CellType): number {
    const base = BLOCK_HP[type] ?? 1;
    const mult = (this.level.rockHpMult || 1) * this.challengeRockHpMult;
    if (
      mult !== 1 &&
      (type === CellType.SoftSoil ||
        type === CellType.Clay ||
        type === CellType.Stone ||
        type === CellType.Obsidian ||
        type === CellType.QuartzVein ||
        type === CellType.CrackedBasalt ||
        type === CellType.MagmaObsidian)
    ) {
      return Math.min(254, Math.round(base * mult));
    }
    return base;
  }

  /** Checks if any Endless Rift corner mini-Easter-egg sculpture has been exposed by digging */
  checkRiftEasterEggDiscoveries(): RiftEasterEgg[] {
    if (this.riftEasterEggs.length === 0) return [];
    const foundNow: RiftEasterEgg[] = [];
    for (const egg of this.riftEasterEggs) {
      if (egg.found) continue;
      let exposedPixels = 0;
      const x0 = Math.max(0, Math.round(egg.x - 10));
      const x1 = Math.min(this.width - 1, Math.round(egg.x + 10));
      const y0 = Math.max(0, Math.round(egg.y - 10));
      const y1 = Math.min(this.height - 1, Math.round(egg.y + 10));
      for (let y = y0; y <= y1; y += 2) {
        const row = y * this.width;
        for (let x = x0; x <= x1; x += 2) {
          if (this.artExposed[row + x] === 1) {
            exposedPixels++;
            if (exposedPixels >= 4) break;
          }
        }
        if (exposedPixels >= 4) break;
      }
      if (exposedPixels >= 4) {
        egg.found = true;
        foundNow.push(egg);
      }
    }
    return foundNow;
  }

  /** Fast O(1) cell-level dirty marker (includes 2px border overlap across 64x64 tiles so tunnels NEVER stay stale!) */
  private markDirtyCell(x: number, y: number) {
    if (this.dirtyFull) return;
    const ts = this.dirtyTileSize;
    const cx0 = x > 2 ? x - 2 : 0;
    const cy0 = y > 2 ? y - 2 : 0;
    const cx1 = x + 2 < this.width ? x + 2 : this.width - 1;
    const cy1 = y + 2 < this.height ? y + 2 : this.height - 1;
    const tx0 = (cx0 / ts) | 0;
    const ty0 = (cy0 / ts) | 0;
    const tx1 = (cx1 / ts) | 0;
    const ty1 = (cy1 / ts) | 0;
    for (let ty = ty0; ty <= ty1; ty++) {
      const row = ty * this.dirtyTilesX;
      for (let tx = tx0; tx <= tx1; tx++) {
        if (this.dirtyTiles[row + tx] === 0) {
          this.dirtyTiles[row + tx] = 1;
          this.dirtyTileCount++;
        }
      }
    }
    this.visualVersion++;
  }

  markDirtyRect(x0: number, y0: number, x1: number, y1: number) {
    if (this.dirtyFull) return;
    // 2px margin ensures 2px directional wall AO cast shadows & 3D bevel edges stay seamless across 64x64 tile boundaries!
    const cx0 = Math.max(0, Math.min(this.width - 1, Math.floor(x0) - 2));
    const cy0 = Math.max(0, Math.min(this.height - 1, Math.floor(y0) - 2));
    const cx1 = Math.max(0, Math.min(this.width - 1, Math.ceil(x1) + 2));
    const cy1 = Math.max(0, Math.min(this.height - 1, Math.ceil(y1) + 2));
    if (cx1 < cx0 || cy1 < cy0) return;

    const ts = this.dirtyTileSize;
    const tx0 = (cx0 / ts) | 0;
    const ty0 = (cy0 / ts) | 0;
    const tx1 = Math.min(this.dirtyTilesX - 1, (cx1 / ts) | 0);
    const ty1 = Math.min(this.dirtyTilesY - 1, (cy1 / ts) | 0);
    for (let ty = ty0; ty <= ty1; ty++) {
      const row = ty * this.dirtyTilesX;
      for (let tx = tx0; tx <= tx1; tx++) {
        if (this.dirtyTiles[row + tx] === 0) {
          this.dirtyTiles[row + tx] = 1;
          this.dirtyTileCount++;
        }
      }
    }

    if (this.dirtyMaxX < 0) {
      this.dirtyMinX = cx0;
      this.dirtyMinY = cy0;
      this.dirtyMaxX = cx1;
      this.dirtyMaxY = cy1;
    } else {
      if (cx0 < this.dirtyMinX) this.dirtyMinX = cx0;
      if (cy0 < this.dirtyMinY) this.dirtyMinY = cy0;
      if (cx1 > this.dirtyMaxX) this.dirtyMaxX = cx1;
      if (cy1 > this.dirtyMaxY) this.dirtyMaxY = cy1;
    }
  }

  markFullDirty() {
    this.dirtyFull = true;
    this.dirtyTileCount = 0;
    this.dirtyMinX = 0;
    this.dirtyMinY = 0;
    this.dirtyMaxX = this.width - 1;
    this.dirtyMaxY = this.height - 1;
  }

  consumeDirtyRect(): { full: boolean; minX: number; minY: number; maxX: number; maxY: number } | null {
    if (this.dirtyFull) {
      this.dirtyFull = false;
      this.dirtyTiles.fill(0);
      this.dirtyTileCount = 0;
      this.dirtyMinX = 0;
      this.dirtyMinY = 0;
      this.dirtyMaxX = -1;
      this.dirtyMaxY = -1;
      return { full: true, minX: 0, minY: 0, maxX: this.width - 1, maxY: this.height - 1 };
    }
    if (this.dirtyMaxX < 0) return null;
    this.dirtyTiles.fill(0);
    this.dirtyTileCount = 0;
    const out = {
      full: false,
      minX: this.dirtyMinX,
      minY: this.dirtyMinY,
      maxX: this.dirtyMaxX,
      maxY: this.dirtyMaxY
    };
    this.dirtyMaxX = -1;
    this.dirtyMaxY = -1;
    return out;
  }

  hasDirtyTiles(): boolean {
    return this.dirtyFull || this.dirtyTileCount > 0;
  }

  /** Consumes ONLY the individually dirty 64x64 tiles so scattered ants NEVER trigger a full-map texture upload! */
  consumeDirtyTiles(): { full: boolean; tiles: { x0: number; y0: number; x1: number; y1: number }[] } | null {
    return this.consumeDirtyTilesBudgeted(0, 0, this.width - 1, this.height - 1, 99999);
  }

  /**
   * Viewport-prioritized, frame-budgeted 64x64 tile consumer:
   * Updates visible camera tiles FIRST and caps per-frame tile uploads so even 700 ants digging across 2080x1360
   * can NEVER stall a single frame! Unconsumed dirty tiles stay queued and flush seamlessly on subsequent frames.
   */
  consumeDirtyTilesBudgeted(
    visMinX: number,
    visMinY: number,
    visMaxX: number,
    visMaxY: number,
    maxTiles = 24
  ): { full: boolean; tiles: { x0: number; y0: number; x1: number; y1: number }[]; remaining: number } | null {
    if (this.dirtyFull) {
      this.dirtyFull = false;
      this.dirtyTiles.fill(0);
      this.dirtyTileCount = 0;
      this.dirtyMaxX = -1;
      this.dirtyMaxY = -1;
      return { full: true, tiles: [], remaining: 0 };
    }
    if (this.dirtyTileCount === 0) return null;
    const tiles: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const ts = this.dirtyTileSize;
    const txN = this.dirtyTilesX;
    const tyN = this.dirtyTilesY;
    const maxW = this.width - 1;
    const maxH = this.height - 1;

    const vtx0 = Math.max(0, Math.min(txN - 1, (Math.max(0, visMinX) / ts) | 0));
    const vty0 = Math.max(0, Math.min(tyN - 1, (Math.max(0, visMinY) / ts) | 0));
    const vtx1 = Math.max(0, Math.min(txN - 1, (Math.min(maxW, visMaxX) / ts) | 0));
    const vty1 = Math.max(0, Math.min(tyN - 1, (Math.min(maxH, visMaxY) / ts) | 0));

    // Pass 1: ALWAYS flush 100% of dirty tiles inside the active camera viewport immediately (zero stale blocks or popping tunnels!)
    for (let ty = vty0; ty <= vty1; ty++) {
      const row = ty * txN;
      for (let tx = vtx0; tx <= vtx1; tx++) {
        if (this.dirtyTiles[row + tx] === 1) {
          this.dirtyTiles[row + tx] = 0;
          this.dirtyTileCount = Math.max(0, this.dirtyTileCount - 1);
          const x0 = tx * ts;
          const y0 = ty * ts;
          tiles.push({
            x0,
            y0,
            x1: Math.min(maxW, x0 + ts - 1),
            y1: Math.min(maxH, y0 + ts - 1)
          });
        }
      }
    }

    // Pass 2: use leftover frame budget to catch up off-screen dirty tiles smoothly
    if (tiles.length < maxTiles && this.dirtyTileCount > 0) {
      for (let ty = 0; ty < tyN && tiles.length < maxTiles; ty++) {
        const row = ty * txN;
        for (let tx = 0; tx < txN && tiles.length < maxTiles; tx++) {
          if (this.dirtyTiles[row + tx] === 1) {
            this.dirtyTiles[row + tx] = 0;
            this.dirtyTileCount = Math.max(0, this.dirtyTileCount - 1);
            const x0 = tx * ts;
            const y0 = ty * ts;
            tiles.push({
              x0,
              y0,
              x1: Math.min(maxW, x0 + ts - 1),
              y1: Math.min(maxH, y0 + ts - 1)
            });
          }
        }
      }
    }

    if (this.dirtyTileCount === 0) {
      this.dirtyMaxX = -1;
      this.dirtyMaxY = -1;
    }
    return { full: false, tiles, remaining: this.dirtyTileCount };
  }

  /** Exports a compact (~12-25 KB) pixel-exact snapshot for mid-map progress persistence! */
  exportSnapshot(): WorldSnapshot {
    const damagedHp: [number, number][] = [];
    const total = this.width * this.height;
    for (let i = 0; i < total; i++) {
      const c = this.cells[i];
      if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar) continue;
      const base = this.getBlockHp(c as CellType);
      if (this.hp[i] !== base) {
        damagedHp.push([i, this.hp[i]]);
      }
    }

    return {
      v: 1,
      levelId: this.level.id,
      width: this.width,
      height: this.height,
      nestX: this.nestX,
      nestY: this.nestY,
      sugarX: this.sugarX,
      sugarY: this.sugarY,
      sugarExposed: this.sugarExposed,
      artifactId: this.artifactDef ? this.artifactDef.id : null,
      artifactX: this.artifactX,
      artifactY: this.artifactY,
      artifactExposed: this.artifactExposed,
      stats: { ...this.stats },
      cellsRle: encodeNibbleRle(this.cells, 0),
      revealedRle: encodeNibbleRle(this.revealedMask, 4),
      artExposedRle: encodeNibbleRle(this.artExposed, 0),
      damagedHp,
      parasites: this.parasites.map((p) => ({ ...p })),
      outposts: this.outposts.map((o) => ({ ...o }))
    };
  }

  /** Restores a previously saved mid-map World pixel-for-pixel! */
  static fromSnapshot(
    snap: WorldSnapshot,
    level: LevelDefinition,
    farSenseMutation: boolean,
    artifactDef: ArtifactDef | null,
    parasitesEnabled = true,
    sporeChainActive = false
  ): World | null {
    if (snap.v !== 1 || snap.width !== level.width || snap.height !== level.height) {
      return null;
    }

    const w = new World(level, farSenseMutation, artifactDef, true, parasitesEnabled, 0, sporeChainActive);
    if (!decodeNibbleRle(snap.cellsRle, w.cells, false)) return null;
    if (!decodeNibbleRle(snap.revealedRle, w.revealedMask, true)) return null;
    if (!decodeNibbleRle(snap.artExposedRle, w.artExposed, false)) return null;

    w.nestX = snap.nestX;
    w.nestY = snap.nestY;
    w.sugarX = snap.sugarX;
    w.sugarY = snap.sugarY;
    w.sugarExposed = Boolean(snap.sugarExposed);
    w.artifactX = snap.artifactX;
    w.artifactY = snap.artifactY;
    w.artifactExposed = Boolean(snap.artifactExposed);
    w.stats = { ...snap.stats };
    w.parasites = Array.isArray(snap.parasites) ? snap.parasites.map((p) => ({ ...p })) : [];
    w.outposts = Array.isArray(snap.outposts)
      ? snap.outposts.map((o) => ({
          ...o,
          assignedAnt: (o.assignedAnt as string) === 'queen' ? null : o.assignedAnt
        }))
      : [];

    const width = w.width;
    const height = w.height;
    // Recompute deterministic noise & default HP per cell
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const idx = row + x;
        const hash = ((x * 374761393 + y * 668265263) ^ (x * y * 1274126177)) >>> 0;
        w.noise[idx] = hash & 255;

        let c = w.cells[idx] as CellType;
        // If artifact was already collected permanently elsewhere, replace leftover artifact pixels cleanly
        if (c === CellType.Artifact && (!artifactDef || w.stats.artifactCollected)) {
          c = CellType.SoftSoil;
          w.cells[idx] = c;
        }
        const baseHp = w.getBlockHp(c);
        w.hp[idx] = baseHp;
        w.maxHp[idx] = baseHp;
      }
    }

    // Apply sparse damaged HP values
    if (Array.isArray(snap.damagedHp)) {
      for (let i = 0; i < snap.damagedHp.length; i++) {
        const [idx, val] = snap.damagedHp[i];
        if (idx >= 0 && idx < w.hp.length && val > 0 && val <= w.maxHp[idx]) {
          w.hp[idx] = val;
        }
      }
    }

    w.reachableMask = computeReachableMask(w.cells, width, height, [{ x: w.nestX, y: w.nestY }]);
    w.interiorMask = computeInteriorMask(w.cells, width, height, [{ x: w.nestX, y: w.nestY }]);

    // Derive 8-connected exposed edges strictly from interior dug corridors (zero exterior crumbs!)
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const idx = row + x;
        const c = w.cells[idx] as CellType;
        if (c === CellType.Empty) continue;
        if (c !== CellType.HiddenArt && w.interiorMask[idx] !== 1) continue;
        let adjEmpty = false;
        for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1) && !adjEmpty; ny++) {
          const nRow = ny * width;
          for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
            const nIdx = nRow + nx;
            if (w.cells[nIdx] === CellType.Empty && w.interiorMask[nIdx] === 1) {
              adjEmpty = true;
              break;
            }
          }
        }
        if (adjEmpty) w.isEdge[idx] = 1;
      }
    }
    w.markFullDirty();
    w.rebuildCrystalIndex();
    w.generateBiomeFeatures();
    w.visualVersion++;
    return w;
  }

  private rebuildCrystalIndex() {
    this.crystalCoords = [];
    const w = this.width;
    const h = this.height;
    for (let y = 4; y < h - 4; y += 2) {
      const row = y * w;
      for (let x = 4; x < w - 4; x += 2) {
        if (this.cells[row + x] === CellType.SkillCrystal && this.interiorMask[row + x] === 1) {
          this.crystalCoords.push({ x, y });
        }
      }
    }
  }

  private setBlock(idx: number, type: CellType) {
    this.cells[idx] = type;
    const baseHp = this.getBlockHp(type);
    this.hp[idx] = baseHp;
    this.maxHp[idx] = baseHp;
  }

  /** Dynamically expands tunnel vision radius when player upgrades "Чутьё колонии"! */
  setRevealRadius(nextRadius: number) {
    const clamped = Math.max(18, Math.round(nextRadius));
    if (clamped <= this.revealRadius) {
      this.revealRadius = clamped;
      return;
    }
    this.revealRadius = clamped;
    // Immediately expand vision around the nest & existing dug empty corridors (sampled cleanly)!
    this.revealCircle(this.nestX, this.nestY, 9 + this.revealRadius);
    const step = 6;
    for (let y = 4; y < this.height - 4; y += step) {
      const row = y * this.width;
      for (let x = 4; x < this.width - 4; x += step) {
        if (this.cells[row + x] === CellType.Empty) {
          this.revealCircle(x, y, this.revealRadius);
        }
      }
    }
  }

  private generate() {
    const { width: w, height: h } = this;
    // Start right in the heart of the hidden artwork so details progressively unfold outward!
    this.nestX = Math.floor(w * 0.5);
    this.nestY = Math.floor(h * 0.5);

    const diff = this.level.difficulty ?? 1.0;
    const softPocket = Math.max(22, 30 - (diff - 1) * 6);

    // 1. Layered geological terrain: SoftSoil -> Clay -> Stone -> Obsidian (scaled by map difficulty!)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const hash = ((x * 374761393 + y * 668265263) ^ (x * y * 1274126177)) >>> 0;
        this.noise[idx] = hash & 255;

        const distFromNest = Math.hypot(x - this.nestX, y - this.nestY);
        const n1 =
          Math.sin(x * 0.045 + Math.cos(y * 0.04) * 2.1) +
          Math.cos(y * 0.055 - Math.sin(x * 0.035) * 2.0);
        const n2 =
          Math.sin(x * 0.11 - y * 0.09) * 0.65 +
          Math.cos((x + y) * 0.07) * 0.45;
        // Progressive geological depth: soft soil near nest -> dense Stone & Obsidian in far outer reaches!
        const depthFactor = distFromNest / (Math.min(w, h) * 0.5);
        const hardness =
          n1 * 0.55 +
          n2 * 0.45 +
          depthFactor * (1.15 + (diff - 1) * 0.35) +
          (diff - 1) * 0.42;

        const lvlIdx = this.level.levelIndex ?? 0;
        if (distFromNest < softPocket) {
          this.setBlock(idx, CellType.SoftSoil);
        } else if (hardness > 1.75) {
          if (lvlIdx >= 7 && n2 > 0.45 && (hash & 7) < 3) {
            this.setBlock(idx, CellType.MagmaObsidian);
          } else {
            this.setBlock(idx, CellType.Obsidian);
          }
        } else if (hardness > 1.05) {
          if (lvlIdx >= 5 && n1 > 0.65 && (hash & 7) < 3) {
            this.setBlock(idx, CellType.CrackedBasalt);
          } else {
            this.setBlock(idx, CellType.Stone);
          }
        } else if (hardness > 0.35) {
          if (lvlIdx >= 2 && Math.abs(n1 - n2) < 0.16 && distFromNest > softPocket + 10) {
            this.setBlock(idx, CellType.QuartzVein);
          } else {
            this.setBlock(idx, CellType.Clay);
          }
        } else {
          this.setBlock(idx, CellType.SoftSoil);
        }
      }
    }

    // 2. Carve Hidden Indestructible Art (including outer organic/geometric frame!)
    const artMask = this.level.generateArt(w, h);
    for (let i = 0; i < w * h; i++) {
      if (artMask[i] === 1) {
        this.setBlock(i, CellType.HiddenArt);
        this.stats.totalArt++;
      }
    }

    // 3. Starting nest clearing (intimate organic central pocket right beside Layer 1 details!)
    const nestRadius = 9;
    for (let dy = -nestRadius; dy <= nestRadius; dy++) {
      for (let dx = -nestRadius; dx <= nestRadius; dx++) {
        const nx = this.nestX + dx;
        const ny = this.nestY + dy;
        if (!this.inBounds(nx, ny)) continue;
        const dist = Math.hypot(dx, dy);
        const jitter = (this.noise[ny * w + nx] / 255) * 2.4;
        if (dist + jitter < nestRadius) {
          const idx = ny * w + nx;
          if (this.cells[idx] !== CellType.HiddenArt) {
            this.setBlock(idx, CellType.Empty);
          }
        }
      }
    }

    // Reveal vision around initial nest
    this.revealCircle(this.nestX, this.nestY, nestRadius + this.revealRadius);

    // 3b. Guarantee minimum >=3px corridor width across ALL playable pockets (never touching the outer watertight shell!)
    const { reachable, interior, dist } = this.widenNarrowArtPassages();
    this.reachableMask = reachable;
    this.interiorMask = interior;
    const distMap = dist;

    // 4. Place the Sugar Cube RANDOMLY across different far compass sectors on EVERY map start,
    // strictly FAR from the Nest (high Euclidean & BFS path distance!) and avoiding the previous run's direction!
    const validSugarSpots: { x: number; y: number; bfsDist: number; euclid: number; angle: number }[] = [];
    let maxSpotBfs = 0;
    let maxSpotEuclid = 0;
    for (let y = 8; y < h - 8; y += 2) {
      for (let x = 8; x < w - 8; x += 2) {
        if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, x, y, 4)) continue;
        const bd = distMap[y * w + x];
        if (bd <= 0) continue;
        const euclid = Math.hypot(x - this.nestX, y - this.nestY);
        if (bd > maxSpotBfs) maxSpotBfs = bd;
        if (euclid > maxSpotEuclid) maxSpotEuclid = euclid;
        validSugarSpots.push({
          x,
          y,
          bfsDist: bd,
          euclid,
          angle: Math.atan2(y - this.nestY, x - this.nestX)
        });
      }
    }

    const minEuclid = Math.max(Math.min(w, h) * 0.50, maxSpotEuclid * 0.68);
    let deepPool = validSugarSpots.filter((p) => p.euclid >= minEuclid && p.bfsDist >= maxSpotBfs * 0.64);
    if (deepPool.length < 12) {
      deepPool = validSugarSpots.filter((p) => p.euclid >= maxSpotEuclid * 0.60 && p.bfsDist >= maxSpotBfs * 0.58);
    }
    if (deepPool.length === 0) {
      deepPool = validSugarSpots.filter((p) => p.bfsDist >= maxSpotBfs * 0.65);
    }

    if (deepPool.length > 0) {
      // Bucket far spots into 8 compass sectors so every map start picks a varied direction!
      const SECTOR_COUNT = 8;
      const buckets: typeof deepPool[] = Array.from({ length: SECTOR_COUNT }, () => []);
      for (const spot of deepPool) {
        const norm = ((spot.angle + Math.PI) / (Math.PI * 2)) % 1;
        const sIdx = Math.min(SECTOR_COUNT - 1, Math.floor(norm * SECTOR_COUNT));
        buckets[sIdx].push(spot);
      }
      const prevAngle = World.lastSugarAngle.get(this.level.id);
      const nonEmptySectors = buckets
        .map((spots, idx) => ({ idx, spots, centerAng: ((idx + 0.5) / SECTOR_COUNT) * Math.PI * 2 - Math.PI }))
        .filter((b) => b.spots.length > 0);

      let freshSectors = nonEmptySectors;
      if (prevAngle !== undefined && nonEmptySectors.length > 1) {
        const filtered = nonEmptySectors.filter((b) => {
          let d = Math.abs(b.centerAng - prevAngle);
          if (d > Math.PI) d = Math.PI * 2 - d;
          return d >= Math.PI / 3; // >= 60 deg away from previous run!
        });
        if (filtered.length > 0) freshSectors = filtered;
      }

      const chosenBucket = freshSectors[Math.floor(Math.random() * freshSectors.length)];
      const pick = chosenBucket.spots[Math.floor(Math.random() * chosenBucket.spots.length)];
      this.sugarX = pick.x;
      this.sugarY = pick.y;
      World.lastSugarAngle.set(this.level.id, pick.angle);
    } else if (validSugarSpots.length > 0) {
      validSugarSpots.sort((a, b) => b.euclid - a.euclid);
      const topSlice = validSugarSpots.slice(0, Math.min(20, validSugarSpots.length));
      const pick = topSlice[Math.floor(Math.random() * topSlice.length)];
      this.sugarX = pick.x;
      this.sugarY = pick.y;
      World.lastSugarAngle.set(this.level.id, pick.angle);
    } else {
      // Absolute last-resort reachable fallback
      let bestX = this.nestX;
      let bestY = Math.max(12, this.nestY - 40);
      let bestDist = -1;
      for (let y = 8; y < h - 8; y += 2) {
        for (let x = 8; x < w - 8; x += 2) {
          if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, x, y, 2)) continue;
          const d = distMap[y * w + x];
          if (d > bestDist) {
            bestDist = d;
            bestX = x;
            bestY = y;
          }
        }
      }
      this.sugarX = bestX;
      this.sugarY = bestY;
    }

    // Encase Sugar inside a natural dense Stone/Obsidian geode vault (thicker on Hard/Extreme maps!)
    const vaultR = Math.round(14 + (diff - 1) * 4);
    const obsR = 9.5 + (diff - 1) * 3.2;
    const stoneR = vaultR + 0.5;
    for (let dy = -vaultR; dy <= vaultR; dy++) {
      for (let dx = -vaultR; dx <= vaultR; dx++) {
        const sx = this.sugarX + dx;
        const sy = this.sugarY + dy;
        if (!this.inBounds(sx, sy)) continue;
        const idx = sy * w + sx;
        const cur = this.cells[idx] as CellType;
        if (cur === CellType.HiddenArt || cur === CellType.Empty) continue;
        const d = Math.hypot(dx, dy) + (this.noise[idx] / 255) * 2.2;
        if (d < obsR) {
          this.setBlock(idx, CellType.Obsidian);
        } else if (d < stoneR && (cur === CellType.SoftSoil || cur === CellType.Clay)) {
          this.setBlock(idx, CellType.Stone);
        }
      }
    }

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const idx = (this.sugarY + dy) * w + (this.sugarX + dx);
        if (this.cells[idx] !== CellType.HiddenArt) {
          this.setBlock(idx, CellType.Sugar);
        }
      }
    }

    // 4b. Place Secret Collectible Artifact (e.g. Креветочка Руся on Map 1!) strictly inside BFS-reachable territory!
    if (this.artifactDef) {
      let placedArt = false;
      for (let attempt = 0; attempt < 900; attempt++) {
        const ax = Math.floor(w * 0.1 + Math.random() * (w * 0.8));
        const ay = Math.floor(h * 0.1 + Math.random() * (h * 0.78));
        if (Math.hypot(ax - this.nestX, ay - this.nestY) < 36) continue;
        if (Math.hypot(ax - this.sugarX, ay - this.sugarY) < 24) continue;
        if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, ax, ay, 4)) continue;
        this.artifactX = ax;
        this.artifactY = ay;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            this.setBlock((ay + dy) * w + (ax + dx), CellType.Artifact);
          }
        }
        placedArt = true;
        break;
      }
      if (!placedArt) {
        for (let y = 10; y < h - 10 && !placedArt; y += 3) {
          for (let x = 10; x < w - 10; x += 3) {
            if (Math.hypot(x - this.nestX, y - this.nestY) < 26) continue;
            if (Math.hypot(x - this.sugarX, y - this.sugarY) < 16) continue;
            if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, x, y, 2)) continue;
            this.artifactX = x;
            this.artifactY = y;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                this.setBlock((y + dy) * w + (x + dx), CellType.Artifact);
              }
            }
            placedArt = true;
            break;
          }
        }
      }
    }

    // 5. Place Skill Point Crystals (2 nearby on every map + 4 extra on Map 1 + 25% near-start cluster on Maps 8-10!)
    let placedCrystals = 0;
    const lvlIdx = this.level.levelIndex ?? 0;
    const isFirstMap = this.level.id === 'prism';
    const isMegaMap = this.level.id === 'dino-epoch' || this.level.id === 'alien-ark';
    let baseCrystals = isMegaMap ? Math.round(this.level.crystalCount * 0.7) : this.level.crystalCount;
    // Balance: prior -10% on Maps 4-10, plus -10% on Map 2 and -20% on Maps 3-10 (Map 1 unchanged)
    if (lvlIdx >= 3) {
      baseCrystals = Math.max(12, Math.round(baseCrystals * 0.9));
    }
    if (lvlIdx === 1) {
      baseCrystals = Math.max(12, Math.round(baseCrystals * 0.9));
    } else if (lvlIdx >= 2) {
      baseCrystals = Math.max(12, Math.round(baseCrystals * 0.8));
    }
    const targetCrystalCount = baseCrystals + (isFirstMap ? 4 : 0);

    const nearBands: { rMin: number; rMax: number; sectorStart?: number; sectorSpan?: number }[] = isFirstMap
      ? [
          { rMin: 11, rMax: 15 }, // Instant 5-second first-impression Skill Crystal right beside Nest!
          { rMin: 16, rMax: 24 }
        ]
      : [
          { rMin: 15, rMax: 24 },
          { rMin: 18, rMax: 27 }
        ];
    if (isFirstMap) {
      // +4 extra Skill Crystals spread cleanly around all 4 quadrants near the starting Nest on Map 1!
      nearBands.push(
        { rMin: 14, rMax: 26, sectorStart: 0, sectorSpan: Math.PI * 0.5 },
        { rMin: 15, rMax: 28, sectorStart: Math.PI * 0.5, sectorSpan: Math.PI * 0.5 },
        { rMin: 16, rMax: 30, sectorStart: Math.PI, sectorSpan: Math.PI * 0.5 },
        { rMin: 16, rMax: 32, sectorStart: Math.PI * 1.5, sectorSpan: Math.PI * 0.5 }
      );
    }
    for (const band of nearBands) {
      let ok = false;
      for (let attempt = 0; attempt < 320; attempt++) {
        const ang =
          band.sectorStart !== undefined && band.sectorSpan !== undefined
            ? band.sectorStart + Math.random() * band.sectorSpan
            : Math.random() * Math.PI * 2;
        const dist = band.rMin + Math.random() * (band.rMax - band.rMin);
        const cx = Math.round(this.nestX + Math.cos(ang) * dist);
        const cy = Math.round(this.nestY + Math.sin(ang) * dist);
        if (this.tryPlaceCrystal(cx, cy)) {
          placedCrystals++;
          ok = true;
          break;
        }
      }
      // Fallback wider radius if a quadrant had dense art lines
      if (!ok && isFirstMap) {
        for (let attempt = 0; attempt < 260; attempt++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 14 + Math.random() * 24;
          const cx = Math.round(this.nestX + Math.cos(ang) * dist);
          const cy = Math.round(this.nestY + Math.sin(ang) * dist);
          if (this.tryPlaceCrystal(cx, cy)) {
            placedCrystals++;
            break;
          }
        }
      }
    }

    // Maps 8, 9, 10 (lvlIdx >= 7): +25% denser crystal cluster around the starting Nest!
    if (lvlIdx >= 7) {
      const nearStartTarget = Math.min(targetCrystalCount, placedCrystals + Math.max(8, Math.round(targetCrystalCount * 0.25)));
      const nearMaxR = isMegaMap ? 128 : 88;
      for (let attempt = 0; attempt < 1800 && placedCrystals < nearStartTarget; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 20 + Math.sqrt(Math.random()) * (nearMaxR - 20);
        const cx = Math.round(this.nestX + Math.cos(ang) * dist);
        const cy = Math.round(this.nestY + Math.sin(ang) * dist);
        if (!this.inBounds(cx, cy) || this.reachableMask[cy * w + cx] !== 1) continue;
        if (Math.hypot(cx - this.sugarX, cy - this.sugarY) < 15) continue;
        if (this.tryPlaceCrystal(cx, cy)) {
          placedCrystals++;
        }
      }
    }

    // Crystal Vaults: 1–2 hidden jackpot pockets of 3 tightly clustered Skill Crystals!
    const vaultCount = isMegaMap ? 3 : 2;
    for (let v = 0; v < vaultCount && placedCrystals + 3 <= targetCrystalCount; v++) {
      for (let attempt = 0; attempt < 240; attempt++) {
        const vx = Math.floor(w * 0.14 + Math.random() * (w * 0.72));
        const vy = Math.floor(h * 0.14 + Math.random() * (h * 0.72));
        if (this.reachableMask[vy * w + vx] !== 1) continue;
        if (Math.hypot(vx - this.nestX, vy - this.nestY) < 42) continue;
        if (Math.hypot(vx - this.sugarX, vy - this.sugarY) < 22) continue;
        if (this.tryPlaceCrystal(vx, vy)) {
          placedCrystals++;
          let sub = 0;
          for (const [ox, oy] of [[5, 0], [-5, 2], [2, -5], [-3, -4], [4, 4]]) {
            if (sub >= 2) break;
            if (this.tryPlaceCrystal(vx + ox, vy + oy)) {
              placedCrystals++;
              sub++;
            }
          }
          break;
        }
      }
    }

    const maxCrystalAttempts = Math.max(2600, targetCrystalCount * 24);
    for (let attempt = 0; attempt < maxCrystalAttempts && placedCrystals < targetCrystalCount; attempt++) {
      const cx = Math.floor(w * 0.08 + Math.random() * (w * 0.84));
      const cy = Math.floor(h * 0.08 + Math.random() * (h * 0.84));
      if (this.reachableMask[cy * w + cx] !== 1) continue;
      if (Math.hypot(cx - this.nestX, cy - this.nestY) < 24) continue;
      if (Math.hypot(cx - this.sugarX, cy - this.sugarY) < 15) continue;
      if (this.tryPlaceCrystal(cx, cy)) {
        placedCrystals++;
      }
    }
    this.stats.totalCrystals = placedCrystals;
    this.rebuildCrystalIndex();

    // 5b. Place Hidden Underground Finds (scaled gently with map area, difficulty & Doctrine!)
    const areaScale = Math.max(1, Math.sqrt((w * h) / (440 * 280)));
    const extraFinds = Math.round((diff - 1) * 3.5 + (areaScale - 1) * 7);
    const harvestMult = (this.royalHarvestActive ? 1.35 : 1.0) * (this.doctrineExtraFindsMult || 1.0);
    // First-30s WOW hook on Map 1: guarantee 1 Explosive Spore within 12–16px of Nest!
    if (isFirstMap) {
      for (let attempt = 0; attempt < 260; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 12 + Math.random() * 4.5;
        const sx = Math.round(this.nestX + Math.cos(ang) * dist);
        const sy = Math.round(this.nestY + Math.sin(ang) * dist);
        if (this.tryPlaceCluster2x2(sx, sy, CellType.ExplosiveSpore)) break;
      }
    }
    this.placeSpecialFinds(CellType.ExplosiveSpore, Math.round((9 + extraFinds) * (this.doctrineExtraFindsMult || 1.0)), 24);
    this.placeSpecialFinds(CellType.SugarDust, Math.round((7 + Math.floor(extraFinds * 0.8)) * harvestMult), 26);
    this.placeSpecialFinds(CellType.AncientCocoon, Math.round((6 + Math.floor(extraFinds * 0.8)) * harvestMult), 28);
    if (lvlIdx >= 4) {
      this.placeSpecialFinds(CellType.EnergyGeode, Math.round((5 + Math.floor(extraFinds * 0.65)) * (this.doctrineExtraFindsMult || 1.0)), 32);
    }
    // Micro-events: rare Golden Veins (chain break + +2 SP) & Echo Crystals (sonar pulse + crystal ping)
    this.placeSpecialFinds(CellType.GoldenVein, Math.round((3 + Math.floor(extraFinds * 0.45)) * (this.doctrineExtraFindsMult || 1.0)), 34);
    this.placeSpecialFinds(CellType.EchoCrystal, Math.round((3 + Math.floor(extraFinds * 0.4)) * (this.doctrineExtraFindsMult || 1.0)), 36);

    // 5b-2. Copy stamped Endless Rift corner Easter eggs for live discovery tracking (+2 SP each!)
    this.riftEasterEggs = (this.level.riftEasterEggs || []).map((e) => ({
      x: e.x,
      y: e.y,
      kind: e.kind,
      found: false
    }));

    // 5c. Place Dormant Subterranean Outposts (Maps 9 & 10 — plus early Outposts with Forward Outposts Blessing!)
    this.outposts = [];
    const targetOutposts = (this.level.outpostCount || 0) + this.extraOutposts;
    if (targetOutposts > 0) {
      const quadAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
      let nextOutpostId = 1;
      for (let qi = 0; qi < targetOutposts; qi++) {
        const baseAng = quadAngles[qi % quadAngles.length];
        let placed = false;
        for (let attempt = 0; attempt < 600; attempt++) {
          const ang = baseAng + (Math.random() - 0.5) * 0.95;
          const frac = 0.28 + Math.random() * 0.28;
          const ox = Math.round(this.nestX + Math.cos(ang) * (w * frac));
          const oy = Math.round(this.nestY + Math.sin(ang) * (h * frac));
          if (Math.hypot(ox - this.nestX, oy - this.nestY) < Math.min(w, h) * 0.22) continue;
          if (Math.hypot(ox - this.sugarX, oy - this.sugarY) < 42) continue;
          if (this.outposts.some((o) => Math.hypot(o.x - ox, o.y - oy) < Math.min(w, h) * 0.24)) continue;
          if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, ox, oy, 5)) continue;
          this.outposts.push({
            id: nextOutpostId++,
            x: ox,
            y: oy,
            captured: false,
            assignedAnt: null,
            spawnTimer: 1.5,
            pulsePhase: Math.random() * Math.PI * 2
          });
          placed = true;
          break;
        }
        if (!placed) {
          // Fallback scan anywhere reachable away from Nest
          for (let attempt = 0; attempt < 500; attempt++) {
            const ox = Math.floor(w * 0.14 + Math.random() * (w * 0.72));
            const oy = Math.floor(h * 0.14 + Math.random() * (h * 0.72));
            if (Math.hypot(ox - this.nestX, oy - this.nestY) < Math.min(w, h) * 0.18) continue;
            if (this.outposts.some((o) => Math.hypot(o.x - ox, o.y - oy) < 80)) continue;
            if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, ox, oy, 4)) continue;
            this.outposts.push({
              id: nextOutpostId++,
              x: ox,
              y: oy,
              captured: false,
              assignedAnt: null,
              spawnTimer: 1.5,
              pulsePhase: Math.random() * Math.PI * 2
            });
            break;
          }
        }
      }
    }

    // 5e. Generate Unique Map Biome Features (visually self-explanatory environmental mechanics!)
    this.generateBiomeFeatures();

    // 5d. Place Sleeping Subterranean Parasites (Level 4+ when enabled in settings!)
    this.parasites = [];
    const targetParasites = this.parasitesEnabled ? (this.level.parasiteCount || 0) : 0;
    if (targetParasites > 0) {
      let nextPId = 1;
      for (let attempt = 0; attempt < targetParasites * 280 && this.parasites.length < targetParasites; attempt++) {
        const px = Math.floor(w * 0.1 + Math.random() * (w * 0.8));
        const py = Math.floor(h * 0.1 + Math.random() * (h * 0.8));
        if (Math.hypot(px - this.nestX, py - this.nestY) < 58) continue;
        if (Math.hypot(px - this.sugarX, py - this.sugarY) < 26) continue;
        if (this.outposts.some((o) => Math.hypot(o.x - px, o.y - py) < 34)) continue;
        if (this.parasites.some((p) => Math.hypot(p.x - px, p.y - py) < 42)) continue;
        if (!isReachableTerrainSquare(this.cells, this.reachableMask, w, h, px, py, 4)) continue;
        const isTick = lvlIdx >= 5 && nextPId % 2 === 0;
        const baseHp = isTick ? 155 : 115;
        const scaledHp = lvlIdx >= 7 ? Math.round(baseHp * 1.25) : baseHp;
        this.parasites.push({
          id: nextPId++,
          x: px,
          y: py,
          hp: scaledHp,
          maxHp: scaledHp,
          awake: false,
          kind: isTick ? 'tick' : 'sludge',
          regrowTimer: 2.5 + Math.random() * 1.5,
          eatTimer: 1.8 + Math.random() * 1.0,
          poisonTimer: 0,
          poisonDps: 0,
          hitFlash: 0,
          pulsePhase: Math.random() * Math.PI * 2,
          dead: false
        });
      }
    }

    // 6. Count interior breakable blocks & mark initial border edges (strictly inside playable cavity!)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const cell = this.cells[idx] as CellType;
        const inside = this.interiorMask[idx] === 1;
        if (this.isTerrain(cell) && inside) {
          this.stats.totalBreakable++;
        }
        if (cell !== CellType.Empty && (cell === CellType.HiddenArt || inside) && this.hasEmptyNeighbor(x, y)) {
          this.isEdge[idx] = 1;
          if (cell === CellType.HiddenArt && !this.artExposed[idx]) {
            this.artExposed[idx] = 1;
            this.stats.revealedArt++;
          }
        }
      }
    }
  }

  /**
   * Ensures EVERY playable pocket inside `interiorMask` is connected to the Nest via passages at least 3px wide
   * (zero 1px or 2px pinch bottlenecks!), while strictly preserving the outer watertight frame (0 border leaks!).
   */
  private widenNarrowArtPassages(): { reachable: Uint8Array; interior: Uint8Array; dist: Int32Array } {
    const w = this.width;
    const h = this.height;
    const total = w * h;
    const cells = this.cells;

    // 1. Identify exterior pixels outside the watertight outer silhouette
    const exterior = new Uint8Array(total);
    const q = new Int32Array(total);
    let head = 0;
    let tail = 0;
    const tryExt = (x: number, y: number) => {
      const idx = y * w + x;
      if (exterior[idx] === 0 && cells[idx] !== CellType.HiddenArt) {
        exterior[idx] = 1;
        q[tail++] = idx;
      }
    };
    for (let x = 0; x < w; x++) { tryExt(x, 0); tryExt(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { tryExt(0, y); tryExt(w - 1, y); }
    while (head < tail) {
      const idx = q[head++];
      const x = idx % w;
      const y = (idx / w) | 0;
      if (x > 0) tryExt(x - 1, y);
      if (x < w - 1) tryExt(x + 1, y);
      if (y > 0) tryExt(x, y - 1);
      if (y < h - 1) tryExt(x, y + 1);
    }

    // 2. Mark the sacred outer watertight shell (all HiddenArt pixels 8-adjacent to exterior — NEVER erased!)
    const sacredArt = new Uint8Array(total);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (cells[idx] !== CellType.HiddenArt) continue;
        let touchesExt = false;
        for (let dy = -1; dy <= 1 && !touchesExt; dy++) {
          const nr = (y + dy) * w;
          for (let dx = -1; dx <= 1; dx++) {
            if (exterior[nr + x + dx] === 1) { touchesExt = true; break; }
          }
        }
        if (touchesExt) sacredArt[idx] = 1;
      }
    }

    let interior = computeInteriorMask(cells, w, h, [{ x: this.nestX, y: this.nestY }]);
    let reach = computeReachableWithDist(cells, w, h, [{ x: this.nestX, y: this.nestY }]);
    const parent = new Int32Array(total);
    const visited = new Uint8Array(total);
    const traced = new Uint8Array(total);

    for (let pass = 0; pass < 6; pass++) {
      // Collect any 3x3-clear interior cells trapped behind a <3px pinch!
      const trapped: number[] = [];
      for (let y = 2; y < h - 2; y++) {
        const row = y * w;
        for (let x = 2; x < w - 2; x++) {
          const idx = row + x;
          if (interior[idx] !== 1 || reach.reachable[idx] === 1) continue;
          let clear3 = true;
          for (let dy = -1; dy <= 1 && clear3; dy++) {
            const nr = (y + dy) * w;
            for (let dx = -1; dx <= 1; dx++) {
              if (cells[nr + x + dx] === CellType.HiddenArt) { clear3 = false; break; }
            }
          }
          if (clear3) trapped.push(idx);
        }
      }
      if (trapped.length === 0) break;

      // Multi-source 4-connected BFS from all reachable cells through interiorMask to find exact shortest pinch necks!
      visited.fill(0);
      parent.fill(-1);
      traced.fill(0);
      head = 0;
      tail = 0;
      for (let i = 0; i < total; i++) {
        if (reach.reachable[i] === 1) {
          visited[i] = 1;
          q[tail++] = i;
        }
      }
      while (head < tail) {
        const idx = q[head++];
        const x = idx % w;
        const y = (idx / w) | 0;
        const checkN = (nx: number, ny: number) => {
          const nIdx = ny * w + nx;
          if (visited[nIdx] === 0 && interior[nIdx] === 1) {
            visited[nIdx] = 1;
            parent[nIdx] = idx;
            q[tail++] = nIdx;
          }
        };
        if (x > 1) checkN(x - 1, y);
        if (x < w - 2) checkN(x + 1, y);
        if (y > 1) checkN(x, y - 1);
        if (y < h - 2) checkN(x, y + 1);
      }

      let carved = 0;
      const tryCarve = (cx: number, cy: number) => {
        if (cx <= 2 || cx >= w - 3 || cy <= 2 || cy >= h - 3) return;
        const nIdx = cy * w + cx;
        if (cells[nIdx] === CellType.HiddenArt && sacredArt[nIdx] === 0 && exterior[nIdx] === 0) {
          this.setBlock(nIdx, CellType.SoftSoil);
          if (this.stats.totalArt > 0) this.stats.totalArt--;
          carved++;
        }
      };

      for (let ti = 0; ti < trapped.length; ti++) {
        let cur = trapped[ti];
        while (cur >= 0 && reach.reachable[cur] === 0 && traced[cur] === 0) {
          traced[cur] = 1;
          const x = cur % w;
          const y = (cur / w) | 0;
          // Check if this step on the corridor is pinched (<3px wide)
          let hasArtNeighbor = false;
          for (let dy = -1; dy <= 1 && !hasArtNeighbor; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (cells[(y + dy) * w + (x + dx)] === CellType.HiddenArt) { hasArtNeighbor = true; break; }
            }
          }
          if (hasArtNeighbor) {
            // Widen the narrow neck smoothly up to 3px (if one side is sacred outer rim, shave 2px on the opposite interior side!)
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                tryCarve(x + dx, y + dy);
              }
            }
            // If still adjacent to sacred outer frame, also nudge 1 extra pixel inward away from sacred rim
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (sacredArt[(y + dy) * w + (x + dx)] === 1) {
                  tryCarve(x - dx * 2, y - dy * 2);
                }
              }
            }
          }
          cur = parent[cur];
        }
      }

      if (carved === 0) break;
      interior = computeInteriorMask(cells, w, h, [{ x: this.nestX, y: this.nestY }]);
      reach = computeReachableWithDist(cells, w, h, [{ x: this.nestX, y: this.nestY }]);
    }

    return { reachable: reach.reachable, interior, dist: reach.dist };
  }

  private tryPlaceCrystal(cx: number, cy: number): boolean {
    return this.tryPlaceCluster2x2(cx, cy, CellType.SkillCrystal);
  }

  private tryPlaceCluster2x2(cx: number, cy: number, type: CellType): boolean {
    const w = this.width;
    const h = this.height;
    if (cx < 8 || cx > w - 10 || cy < 8 || cy > h - 10) return false;
    if (this.reachableMask[cy * w + cx] !== 1) return false;

    for (let dy = -2; dy <= 3; dy++) {
      for (let dx = -2; dx <= 3; dx++) {
        const idx = (cy + dy) * w + (cx + dx);
        const c = this.cells[idx] as CellType;
        if (!this.isTerrain(c)) return false;
        if (dy >= 0 && dy <= 1 && dx >= 0 && dx <= 1 && this.reachableMask[idx] !== 1) return false;
      }
    }
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        this.setBlock((cy + dy) * w + (cx + dx), type);
      }
    }
    return true;
  }

  private placeSpecialFinds(type: CellType, targetCount: number, minNestDist: number) {
    const w = this.width;
    const h = this.height;
    let placed = 0;
    for (let attempt = 0; attempt < targetCount * 160 && placed < targetCount; attempt++) {
      const cx = Math.floor(w * 0.08 + Math.random() * (w * 0.84));
      const cy = Math.floor(h * 0.08 + Math.random() * (h * 0.84));
      if (this.reachableMask[cy * w + cx] !== 1) continue;
      if (Math.hypot(cx - this.nestX, cy - this.nestY) < minNestDist) continue;
      if (Math.hypot(cx - this.sugarX, cy - this.sugarY) < 18) continue;
      if (this.tryPlaceCluster2x2(cx, cy, type)) {
        placed++;
      }
    }
  }

  revealCircle(cx: number, cy: number, radius: number) {
    const rCeil = Math.ceil(radius);
    const rSq = radius * radius;
    const innerR = radius * 0.55;
    const innerRSq = innerR * innerR;
    const invSpan = 1 / Math.max(1, radius - innerR);
    const w = this.width;
    const h = this.height;
    const x0 = Math.max(0, Math.floor(cx - rCeil));
    const x1 = Math.min(w - 1, Math.ceil(cx + rCeil));
    const y0 = Math.max(0, Math.floor(cy - rCeil));
    const y1 = Math.min(h - 1, Math.ceil(cy + rCeil));
    const rev = this.revealedMask;

    let changed = false;
    let cMinX = x1;
    let cMinY = y1;
    let cMaxX = x0;
    let cMaxY = y0;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const dySq = dy * dy;
      const row = y * w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dSq = dx * dx + dySq;
        if (dSq <= rSq) {
          const idx = row + x;
          const prev = rev[idx];
          if (prev === 255) continue;
          let val = 255;
          if (dSq > innerRSq) {
            const t = 1 - (Math.sqrt(dSq) - innerR) * invSpan;
            val = t <= 0 ? 0 : (t * t * 255 + 0.5) | 0;
          }
          if (val > prev) {
            rev[idx] = val;
            changed = true;
            if (x < cMinX) cMinX = x;
            if (y < cMinY) cMinY = y;
            if (x > cMaxX) cMaxX = x;
            if (y > cMaxY) cMaxY = y;
          }
        }
      }
    }
    if (changed) {
      this.markDirtyRect(cMinX, cMinY, cMaxX, cMaxY);
      this.visualVersion++;
    }
  }

  isTerrain(cell: CellType): boolean {
    return (
      cell === CellType.SoftSoil ||
      cell === CellType.Clay ||
      cell === CellType.Stone ||
      cell === CellType.Obsidian ||
      cell === CellType.QuartzVein ||
      cell === CellType.CrackedBasalt ||
      cell === CellType.MagmaObsidian
    );
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  getCell(x: number, y: number): CellType {
    if (!this.inBounds(x, y)) return CellType.HiddenArt;
    return this.cells[y * this.width + x] as CellType;
  }

  /** True strictly when (x, y) lies inside the watertight 4-connected interior cavity */
  isInsidePlayable(x: number, y: number): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return false;
    return this.interiorMask[iy * this.width + ix] === 1;
  }

  /**
   * Integer Bresenham line-of-sight check that blocks digs, poison, blasts & movement across
   * ANY intervening HiddenArt pixel OR diagonal 1px HiddenArt corner pinch!
   * Note: the endpoint (x1, y1) itself is allowed to be HiddenArt so the near face of art walls still illuminates.
   */
  hasArtBetween(x0: number, y0: number, x1: number, y1: number): boolean {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    if (cx === tx && cy === ty) return false;

    const w = this.width;
    const dx = Math.abs(tx - cx);
    const dy = Math.abs(ty - cy);
    const sx = cx < tx ? 1 : -1;
    const sy = cy < ty ? 1 : -1;
    let err = dx - dy;

    for (let guard = 0; guard < 64; guard++) {
      const prevX = cx;
      const prevY = cy;
      const e2 = 2 * err;
      let steppedX = false;
      let steppedY = false;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
        steppedX = true;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
        steppedY = true;
      }

      if (!this.inBounds(cx, cy)) return true;

      // Block diagonal corner squeeze between two diagonally touching HiddenArt pixels!
      if (steppedX && steppedY) {
        const cornerA = this.cells[prevY * w + cx] === CellType.HiddenArt;
        const cornerB = this.cells[cy * w + prevX] === CellType.HiddenArt;
        if (cornerA && cornerB) return true;
      }

      if (cx === tx && cy === ty) break;
      if (this.cells[cy * w + cx] === CellType.HiddenArt) return true;
    }

    return false;
  }

  /** Watertight ant step validation: destination must be Empty, inside interiorMask, with zero HiddenArt crossing! */
  canAntStep(fromX: number, fromY: number, toX: number, toY: number): boolean {
    const ix = Math.round(toX);
    const iy = Math.round(toY);
    if (!this.inBounds(ix, iy)) return false;
    const idx = iy * this.width + ix;
    if (this.interiorMask[idx] !== 1 || this.cells[idx] !== CellType.Empty) return false;
    const fx = Math.round(fromX);
    const fy = Math.round(fromY);
    if (fx !== ix || fy !== iy) {
      if (this.hasArtBetween(fx, fy, ix, iy)) return false;
    }
    return true;
  }

  hasEmptyNeighbor(x: number, y: number): boolean {
    const w = this.width;
    const h = this.height;
    if (x > 0 && this.cells[y * w + (x - 1)] === CellType.Empty && this.interiorMask[y * w + (x - 1)] === 1) return true;
    if (x < w - 1 && this.cells[y * w + (x + 1)] === CellType.Empty && this.interiorMask[y * w + (x + 1)] === 1) return true;
    if (y > 0 && this.cells[(y - 1) * w + x] === CellType.Empty && this.interiorMask[(y - 1) * w + x] === 1) return true;
    if (y < h - 1 && this.cells[(y + 1) * w + x] === CellType.Empty && this.interiorMask[(y + 1) * w + x] === 1) return true;
    return false;
  }

  dig(cx: number, cy: number, radius: number, damage: number, sourceX?: number, sourceY?: number): DigResult {
    const result: DigResult = {
      hitSolid: false,
      hitIndestructible: false,
      dugCount: 0,
      damagedCount: 0,
      damageDealt: 0,
      crystalsBroken: 0,
      sugarHit: false,
      artifactFound: null,
      artRevealed: 0,
      sporeBlasts: [],
      sugarDustHits: [],
      cocoonHatches: [],
      energyGeodeHits: [],
      goldenVeinHits: [],
      echoCrystalHits: [],
      quartzFlashes: [],
      outpostsCaptured: []
    };

    const rCeil = Math.ceil(radius);
    const rSq = radius * radius;
    const w = this.width;
    const originX = Math.round(sourceX ?? cx);
    const originY = Math.round(sourceY ?? cy);
    let revealedNewTunnel = false;

    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy > rSq) continue;
        const x = Math.round(cx + dx);
        const y = Math.round(cy + dy);
        if (!this.inBounds(x, y)) {
          result.hitIndestructible = true;
          continue;
        }

        const idx = y * w + x;
        const cell = this.cells[idx] as CellType;
        if (cell === CellType.Empty) continue;

        // Watertight barrier: NEVER touch cells outside the playable interior cavity!
        if (cell !== CellType.HiddenArt && this.interiorMask[idx] !== 1) {
          result.hitIndestructible = true;
          continue;
        }

        // Line-of-sight barrier: NEVER dig, damage, or expose through an intervening HiddenArt wall!
        if (this.hasArtBetween(originX, originY, x, y)) {
          continue;
        }

        if (cell === CellType.HiddenArt) {
          result.hitIndestructible = true;
          if (!this.artExposed[idx]) {
            this.artExposed[idx] = 1;
            this.stats.revealedArt++;
            result.artRevealed++;
          }
          continue;
        }

        if (cell === CellType.Sugar) {
          this.exposeSugarChamber();
          if (!this.stats.sugarFound) {
            this.stats.sugarFound = true;
            result.sugarHit = true;
          }
          continue;
        }

        result.hitSolid = true;

        // Classify dominant rock material for distinct audio & debris feedback
        const mat: DigMaterial =
          cell === CellType.QuartzVein || cell === CellType.GoldenVein || cell === CellType.EchoCrystal || cell === CellType.SkillCrystal || cell === CellType.EnergyGeode
            ? 'quartz'
            : cell === CellType.Obsidian || cell === CellType.MagmaObsidian
              ? 'obsidian'
              : cell === CellType.Stone || cell === CellType.CrackedBasalt
                ? 'stone'
                : cell === CellType.Clay
                  ? 'clay'
                  : 'soft';
        if (
          !result.material ||
          (mat === 'quartz') ||
          (mat === 'obsidian' && result.material !== 'quartz') ||
          (mat === 'stone' && (result.material === 'soft' || result.material === 'clay')) ||
          (mat === 'clay' && result.material === 'soft')
        ) {
          result.material = mat;
        }

        const dealt = Math.min(this.hp[idx], damage);
        result.damageDealt += dealt;
        if (this.hp[idx] > damage) {
          this.hp[idx] -= damage;
          result.damagedCount++;
        } else {
          revealedNewTunnel = true;
          this.breakCellByType(x, y, cell, result);
        }
      }
    }

    if (revealedNewTunnel) {
      this.revealCircle(cx, cy, this.revealRadius);
      this.checkOutpostAndParasiteProximity(cx, cy, result);
    }
    if (result.dugCount > 0 || result.damagedCount > 0 || result.artRevealed > 0 || result.sugarHit) {
      this.markDirtyRect(cx - rCeil - 2, cy - rCeil - 2, cx + rCeil + 2, cy + rCeil + 2);
      this.visualVersion++;
    }

    return result;
  }

  /** Applies Scout acid corrosion strictly to interior blocks with clear line-of-sight (never across HiddenArt!) */
  applyPoison(cx: number, cy: number, radius: number, dps: number, duration = 4.5, sourceX?: number, sourceY?: number) {
    const rCeil = Math.ceil(radius);
    const rSq = radius * radius;
    const w = this.width;
    const originX = Math.round(sourceX ?? cx);
    const originY = Math.round(sourceY ?? cy);
    let touched = false;
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy > rSq) continue;
        const x = Math.round(cx + dx);
        const y = Math.round(cy + dy);
        if (!this.inBounds(x, y)) continue;
        const idx = y * w + x;
        if (this.interiorMask[idx] !== 1) continue;
        const c = this.cells[idx] as CellType;
        if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar) continue;
        if (this.hasArtBetween(originX, originY, x, y)) continue;
        const prev = this.poisonEntries.get(idx);
        if (prev) {
          prev.timeLeft = Math.max(prev.timeLeft, duration);
          prev.dps = Math.max(prev.dps, dps);
        } else {
          this.poisonEntries.set(idx, { timeLeft: duration, dps, accum: 0 });
          this.poisonMask[idx] = 1;
          touched = true;
        }
      }
    }
    if (touched) {
      this.markDirtyRect(cx - rCeil - 1, cy - rCeil - 1, cx + rCeil + 1, cy + rCeil + 1);
      this.visualVersion++;
    }
  }

  /** Ticks all currently poisoned blocks (O(poisoned count), 0 cost when empty!) */
  updatePoison(dt: number): DigResult {
    const result: DigResult = {
      hitSolid: false,
      hitIndestructible: false,
      dugCount: 0,
      damagedCount: 0,
      damageDealt: 0,
      crystalsBroken: 0,
      sugarHit: false,
      artifactFound: null,
      artRevealed: 0,
      sporeBlasts: [],
      sugarDustHits: [],
      cocoonHatches: [],
      energyGeodeHits: [],
      goldenVeinHits: [],
      echoCrystalHits: [],
      quartzFlashes: [],
      outpostsCaptured: []
    };
    if (this.poisonEntries.size === 0) return result;

    const w = this.width;
    let changed = false;
    // Mark each changed poisoned pixel's OWN 64x64 tile directly (NEVER merge scattered Scouts across a 2080x1360 map into one giant rect!)
    const trackP = (idx: number) => {
      const px = idx % w;
      const py = (idx / w) | 0;
      this.markDirtyRect(px - 1, py - 1, px + 1, py + 1);
    };

    for (const [idx, entry] of this.poisonEntries) {
      const cell = this.cells[idx] as CellType;
      if (cell === CellType.Empty || cell === CellType.HiddenArt || cell === CellType.Sugar) {
        this.poisonEntries.delete(idx);
        this.poisonMask[idx] = 0;
        trackP(idx);
        changed = true;
        continue;
      }

      entry.timeLeft -= dt;
      entry.accum += entry.dps * dt;

      if (entry.accum >= 1) {
        const dmg = Math.floor(entry.accum);
        entry.accum -= dmg;
        result.damageDealt += Math.min(this.hp[idx], dmg);
        if (this.hp[idx] > dmg) {
          this.hp[idx] -= dmg;
          result.damagedCount++;
          trackP(idx);
          changed = true;
        } else {
          const x = idx % w;
          const y = Math.floor(idx / w);
          this.poisonEntries.delete(idx);
          this.poisonMask[idx] = 0;
          this.breakCellByType(x, y, cell, result);
          this.revealCircle(x, y, this.revealRadius);
          this.checkOutpostAndParasiteProximity(x, y, result);
          trackP(idx);
          changed = true;
          continue;
        }
      }

      if (entry.timeLeft <= 0) {
        this.poisonEntries.delete(idx);
        this.poisonMask[idx] = 0;
        trackP(idx);
        changed = true;
      }
    }

    if (changed) {
      this.visualVersion++;
    }
    return result;
  }

  private breakCellByType(x: number, y: number, cell: CellType, result: DigResult) {
    if (cell === CellType.SkillCrystal) {
      this.breakCrystalCluster(x, y, result);
    } else if (cell === CellType.Artifact) {
      this.breakArtifactCluster(x, y, result);
    } else if (cell === CellType.ExplosiveSpore) {
      this.breakSporeCluster(x, y, result);
    } else if (cell === CellType.SugarDust) {
      this.breakSugarDustCluster(x, y, result);
    } else if (cell === CellType.AncientCocoon) {
      this.breakCocoonCluster(x, y, result);
    } else if (cell === CellType.EnergyGeode) {
      this.breakEnergyGeodeCluster(x, y, result);
    } else if (cell === CellType.GoldenVein) {
      this.breakGoldenVeinCluster(x, y, result);
    } else if (cell === CellType.EchoCrystal) {
      this.breakEchoCrystalCluster(x, y, result);
    } else if (cell === CellType.QuartzVein) {
      this.destroyCell(x, y, result);
      this.revealCircle(x, y, this.revealRadius + 24);
      result.quartzFlashes.push({ x, y });
    } else if (cell === CellType.CrackedBasalt) {
      this.destroyCell(x, y, result);
      this.fractureNeighbors(x, y, 10, false, result);
    } else if (cell === CellType.MagmaObsidian) {
      this.destroyCell(x, y, result);
      this.fractureNeighbors(x, y, 14, true, result);
    } else {
      this.destroyCell(x, y, result);
    }
  }

  private clearCluster(sx: number, sy: number, targetType: CellType, result: DigResult): boolean {
    const queue: [number, number][] = [[sx, sy]];
    let brokeAny = false;
    while (queue.length > 0) {
      const [x, y] = queue.pop()!;
      if (!this.inBounds(x, y)) continue;
      const idx = y * this.width + x;
      if (this.cells[idx] !== targetType) continue;

      this.cells[idx] = CellType.Empty;
      this.hp[idx] = 0;
      this.maxHp[idx] = 0;
      this.isEdge[idx] = 0;
      if (this.poisonMask[idx]) {
        this.poisonMask[idx] = 0;
        this.poisonEntries.delete(idx);
      }
      result.dugCount++;
      brokeAny = true;
      this.markDirtyCell(x, y);

      this.updateNeighbors(x, y, result);
      queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return brokeAny;
  }

  private destroyCell(x: number, y: number, result: DigResult) {
    const idx = y * this.width + x;
    const cell = this.cells[idx] as CellType;
    if (cell === CellType.Empty) return;

    this.cells[idx] = CellType.Empty;
    this.hp[idx] = 0;
    this.maxHp[idx] = 0;
    this.isEdge[idx] = 0;
    if (this.poisonMask[idx]) {
      this.poisonMask[idx] = 0;
      this.poisonEntries.delete(idx);
    }
    result.dugCount++;
    this.markDirtyCell(x, y);

    if (this.isTerrain(cell)) {
      this.stats.dugBreakable++;
    }

    this.updateNeighbors(x, y, result);
  }

  private breakCrystalCluster(sx: number, sy: number, result: DigResult) {
    if (this.clearCluster(sx, sy, CellType.SkillCrystal, result)) {
      this.stats.crystalsCollected++;
      result.crystalsBroken++;
    }
  }

  private breakArtifactCluster(sx: number, sy: number, result: DigResult) {
    if (this.clearCluster(sx, sy, CellType.Artifact, result) && this.artifactDef && !this.stats.artifactCollected) {
      this.stats.artifactCollected = true;
      this.artifactExposed = true;
      result.artifactFound = this.artifactDef;
    }
  }

  private breakSporeCluster(sx: number, sy: number, result: DigResult) {
    if (!this.clearCluster(sx, sy, CellType.ExplosiveSpore, result)) return;
    result.sporeBlasts.push({ x: sx, y: sy });
    if (this.sporeChainDepth >= 3) return;
    this.sporeChainDepth++;
    try {
      // Organic cavern blast (radius ~9.2px, or +45% wider with Chain Spores Blessing!)
      const blastR = this.sporeChainActive ? 13.3 : 9.2;
      const rCeil = Math.ceil(blastR);
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dx = -rCeil; dx <= rCeil; dx++) {
          const x = sx + dx;
          const y = sy + dy;
          if (!this.inBounds(x, y)) continue;
          const idx = y * this.width + x;
          const jitter = (this.noise[idx] / 255) * 2.1;
          if (Math.hypot(dx, dy) + jitter > blastR) continue;
          const c = this.cells[idx] as CellType;
          if (c === CellType.Empty) continue;
          if (c !== CellType.HiddenArt && this.interiorMask[idx] !== 1) continue;
          if (this.hasArtBetween(sx, sy, x, y)) continue;
          if (c === CellType.HiddenArt) {
            if (!this.artExposed[idx]) {
              this.artExposed[idx] = 1;
              this.stats.revealedArt++;
              result.artRevealed++;
            }
            continue;
          }
          if (c === CellType.Sugar) {
            this.exposeSugarChamber();
            if (!this.stats.sugarFound) {
              this.stats.sugarFound = true;
              result.sugarHit = true;
            }
            continue;
          }
          this.breakCellByType(x, y, c, result);
        }
      }
      this.revealCircle(sx, sy, this.revealRadius + 10);
    } finally {
      this.sporeChainDepth--;
    }
  }

  private breakSugarDustCluster(sx: number, sy: number, result: DigResult) {
    if (this.clearCluster(sx, sy, CellType.SugarDust, result)) {
      result.sugarDustHits.push({ x: sx, y: sy });
    }
  }

  private breakCocoonCluster(sx: number, sy: number, result: DigResult) {
    if (this.clearCluster(sx, sy, CellType.AncientCocoon, result)) {
      result.cocoonHatches.push({ x: sx, y: sy });
    }
  }

  private breakEnergyGeodeCluster(sx: number, sy: number, result: DigResult) {
    if (this.clearCluster(sx, sy, CellType.EnergyGeode, result)) {
      result.energyGeodeHits.push({ x: sx, y: sy });
    }
  }

  /** Rare Golden Vein micro-event: golden chain burst shatters surrounding rock & awards +2 SP! */
  private breakGoldenVeinCluster(sx: number, sy: number, result: DigResult) {
    if (!this.clearCluster(sx, sy, CellType.GoldenVein, result)) return;
    result.goldenVeinHits.push({ x: sx, y: sy });
    const blastR = 4.6;
    const rCeil = Math.ceil(blastR);
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy > blastR * blastR) continue;
        const x = sx + dx;
        const y = sy + dy;
        if (!this.inBounds(x, y)) continue;
        const idx = y * this.width + x;
        if (this.interiorMask[idx] !== 1) continue;
        const c = this.cells[idx] as CellType;
        if (!this.isTerrain(c)) continue;
        if (this.hasArtBetween(sx, sy, x, y)) continue;
        this.destroyCell(x, y, result);
      }
    }
    this.revealCircle(sx, sy, this.revealRadius + 8);
  }

  /** Rare Echo Crystal micro-event: sonar pulse unveils wide fog & pings nearest hidden crystal/artifact! */
  private breakEchoCrystalCluster(sx: number, sy: number, result: DigResult) {
    if (!this.clearCluster(sx, sy, CellType.EchoCrystal, result)) return;
    this.revealCircle(sx, sy, this.revealRadius + 30);
    let bestX: number | undefined;
    let bestY: number | undefined;
    let bestD2 = Infinity;
    if (this.artifactDef && !this.stats.artifactCollected && this.artifactX > 0) {
      bestD2 = (this.artifactX - sx) ** 2 + (this.artifactY - sy) ** 2;
      bestX = this.artifactX;
      bestY = this.artifactY;
    }
    const w = this.width;
    for (let i = 0; i < this.crystalCoords.length; i++) {
      const c = this.crystalCoords[i];
      if (this.cells[c.y * w + c.x] !== CellType.SkillCrystal) continue;
      const d2 = (c.x - sx) ** 2 + (c.y - sy) ** 2;
      if (d2 < bestD2 && d2 > 16) {
        bestD2 = d2;
        bestX = c.x;
        bestY = c.y;
      }
    }
    if (bestX !== undefined && bestY !== undefined) {
      this.revealCircle(bestX, bestY, 8);
    }
    result.echoCrystalHits.push({ x: sx, y: sy, targetX: bestX, targetY: bestY });
  }

  /** Biome feature gimmicks disabled to keep excavation clean and atmospheric */
  generateBiomeFeatures() {
    this.biomeFeatures = [];
  }

  /** Biome features disabled */
  updateBiomeFeatures(_dt: number): { x: number; y: number; label: string; color: string; x2?: number; y2?: number }[] {
    return [];
  }

  /** Fast sampler of up to N spread-out remaining un-dug terrain coordinates for the 95%+ radar! */
  findRemainingTerrainPoints(maxPoints = 4): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    const w = this.width;
    const h = this.height;
    const step = w * h > 400_000 ? 4 : 2;
    const minSepSq = 28 * 28;
    for (let y = 1; y < h - 1; y += step) {
      const row = y * w;
      for (let x = 1; x < w - 1; x += step) {
        const idx = row + x;
        if (this.interiorMask[idx] !== 1) continue;
        if (!this.isTerrain(this.cells[idx] as CellType)) continue;
        let farEnough = true;
        for (let k = 0; k < out.length; k++) {
          const dx = out[k].x - x;
          const dy = out[k].y - y;
          if (dx * dx + dy * dy < minSepSq) {
            farEnough = false;
            break;
          }
        }
        if (farEnough) {
          out.push({ x, y });
          if (out.length >= maxPoints) return out;
        }
      }
    }
    return out;
  }

  /** Cracked Basalt / Magma Obsidian shatter effect: damages adjacent breakable blocks without chain-looping */
  private fractureNeighbors(cx: number, cy: number, dmg: number, includeDiagonals: boolean, result: DigResult) {
    const dirs: [number, number][] = includeDiagonals
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const w = this.width;
    for (let i = 0; i < dirs.length; i++) {
      const nx = cx + dirs[i][0];
      const ny = cy + dirs[i][1];
      if (!this.inBounds(nx, ny)) continue;
      const idx = ny * w + nx;
      if (this.interiorMask[idx] !== 1) continue;
      const c = this.cells[idx] as CellType;
      if (!this.isTerrain(c)) continue;
      const dealt = Math.min(this.hp[idx], dmg);
      result.damageDealt += dealt;
      if (this.hp[idx] > dmg) {
        this.hp[idx] -= dmg;
        result.damagedCount++;
        this.markDirtyCell(nx, ny);
      } else {
        this.destroyCell(nx, ny, result);
      }
    }
  }

  /** Wakes sleeping parasites & captures dormant Subterranean Outposts when tunnels reach them! */
  checkOutpostAndParasiteProximity(cx: number, cy: number, result?: DigResult) {
    for (let i = 0; i < this.parasites.length; i++) {
      const p = this.parasites[i];
      if (p.dead || p.awake) continue;
      const dx = p.x - cx;
      const dy = p.y - cy;
      if (dx * dx + dy * dy <= 7.5 * 7.5) {
        p.awake = true;
        this.revealCircle(p.x, p.y, 18);
        if (result) {
          if (!result.parasitesAwakened) result.parasitesAwakened = [];
          result.parasitesAwakened.push({ x: p.x, y: p.y });
        }
      }
    }
    for (let i = 0; i < this.outposts.length; i++) {
      const o = this.outposts[i];
      if (o.captured) continue;
      const dx = o.x - cx;
      const dy = o.y - cy;
      if (dx * dx + dy * dy <= 8.5 * 8.5) {
        o.captured = true;
        // Carve a neat welcoming chamber around the newly captured Subterranean Outpost!
        const r = 6.5;
        const rCeil = Math.ceil(r);
        for (let oy = -rCeil; oy <= rCeil; oy++) {
          for (let ox = -rCeil; ox <= rCeil; ox++) {
            if (ox * ox + oy * oy > r * r) continue;
            const tx = o.x + ox;
            const ty = o.y + oy;
            if (!this.inBounds(tx, ty)) continue;
            const idx = ty * this.width + tx;
            if (this.interiorMask[idx] !== 1) continue;
            const c = this.cells[idx] as CellType;
            if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar || c === CellType.Artifact) continue;
            if (this.hasArtBetween(o.x, o.y, tx, ty)) continue;
            if (result) {
              this.breakCellByType(tx, ty, c, result);
            } else {
              this.cells[idx] = CellType.Empty;
              this.hp[idx] = 0;
              this.maxHp[idx] = 0;
              this.isEdge[idx] = 0;
              if (this.isTerrain(c)) this.stats.dugBreakable++;
            }
          }
        }
        this.revealCircle(o.x, o.y, this.revealRadius + 16);
        this.markDirtyRect(o.x - 10, o.y - 10, o.x + 10, o.y + 10);
        this.visualVersion++;
        if (result) result.outpostsCaptured.push(o);
      }
    }
  }

  /** Awake parasites slowly refill nearby empty tunnels with Soft Soil (never blocking Nest, Outposts, Sugar, or Art!) */
  regrowSoilNear(cx: number, cy: number, maxCells = 2): number {
    if (this.stats.mapCleared) return 0;
    const w = this.width;
    let regrown = 0;
    for (let attempt = 0; attempt < 22 && regrown < maxCells; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 2.0 + Math.random() * 6.5;
      const rx = Math.round(cx + Math.cos(ang) * dist);
      const ry = Math.round(cy + Math.sin(ang) * dist);
      if (!this.inBounds(rx, ry)) continue;
      if (Math.hypot(rx - this.nestX, ry - this.nestY) < 12) continue;
      if (Math.hypot(rx - this.sugarX, ry - this.sugarY) < 8) continue;
      if (this.outposts.some((o) => Math.hypot(o.x - rx, o.y - ry) < 10)) continue;
      const idx = ry * w + rx;
      if (this.interiorMask[idx] !== 1 || this.cells[idx] !== CellType.Empty) continue;
      if (this.hasArtBetween(cx, cy, rx, ry)) continue;
      this.setBlock(idx, CellType.SoftSoil);
      this.isEdge[idx] = 1;
      if (this.stats.dugBreakable > 0) this.stats.dugBreakable--;
      this.markDirtyRect(rx - 2, ry - 2, rx + 2, ry + 2);
      regrown++;
    }
    if (regrown > 0) this.visualVersion++;
    return regrown;
  }

  /** Maintains a BFS Flow-Field routing ants cleanly AROUND HiddenArt walls to the active Beacon! */
  updateBeaconFlowField(beacon: PheromoneBeacon | null, dt: number) {
    if (!beacon) {
      this.beaconFlowField = null;
      this.beaconFlowKey = '';
      this.beaconFlowRefreshAccum = 0;
      return;
    }
    const key = `${Math.round(beacon.x)},${Math.round(beacon.y)}`;
    this.beaconFlowRefreshAccum += dt;
    if (!this.beaconFlowField || this.beaconFlowKey !== key || this.beaconFlowRefreshAccum >= 3.5) {
      this.beaconFlowField = computeBeaconFlowField(
        this.cells,
        this.interiorMask,
        this.width,
        this.height,
        beacon.x,
        beacon.y
      );
      this.beaconFlowKey = key;
      this.beaconFlowRefreshAccum = 0;
    }
  }

  sampleBeaconAngle(x: number, y: number): number | null {
    if (!this.beaconFlowField) return null;
    return sampleBeaconFlowAngle(this.beaconFlowField, x, y);
  }

  /** Blessing "Crystal Magnet": locks onto ONE revealed Skill Crystal near tunnels, highlights ONLY it, and fractures it 50% faster (every 1.7s)! */
  tickCrystalMagnet(dt: number): DigResult | null {
    const w = this.width;
    // Validate existing locked target crystal
    if (this.magnetTargetCoord) {
      const idx = this.magnetTargetCoord.y * w + this.magnetTargetCoord.x;
      if (this.cells[idx] !== CellType.SkillCrystal || this.revealedMask[idx] < 200 || this.interiorMask[idx] !== 1) {
        this.magnetTargetCoord = null;
      }
    }
    // Acquire a new single target crystal if none is locked yet
    if (!this.magnetTargetCoord) {
      for (let i = this.crystalCoords.length - 1; i >= 0; i--) {
        const pt = this.crystalCoords[i];
        const idx = pt.y * w + pt.x;
        if (this.cells[idx] !== CellType.SkillCrystal) {
          this.crystalCoords.splice(i, 1);
          continue;
        }
        if (this.revealedMask[idx] >= 200 && this.interiorMask[idx] === 1) {
          this.magnetTargetCoord = { x: pt.x, y: pt.y };
          break;
        }
      }
    }
    if (!this.magnetTargetCoord) return null;

    this.magnetAccum += dt;
    if (this.magnetAccum < 1.7) return null;
    this.magnetAccum = 0;

    const target = this.magnetTargetCoord;
    const res = this.dig(target.x, target.y, 1.1, 1, target.x, target.y);
    if (this.cells[target.y * w + target.x] !== CellType.SkillCrystal) {
      this.magnetTargetCoord = null;
    }
    return res;
  }

  /** Blessing "Crystal Echo": reveals the nearest still-hidden Skill Crystal through the fog! */
  revealNearestHiddenCrystal(): { x: number; y: number } | null {
    const w = this.width;
    let best: { x: number; y: number } | null = null;
    let bestDistSq = Infinity;
    for (let i = this.crystalCoords.length - 1; i >= 0; i--) {
      const pt = this.crystalCoords[i];
      const idx = pt.y * w + pt.x;
      if (this.cells[idx] !== CellType.SkillCrystal) {
        this.crystalCoords.splice(i, 1);
        continue;
      }
      if (this.revealedMask[idx] >= 180) continue;
      const dx = pt.x - this.nestX;
      const dy = pt.y - this.nestY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = pt;
      }
    }
    if (best) {
      this.revealCircle(best.x, best.y, 18);
      this.visualVersion++;
    }
    return best;
  }

  /** Finds up to `count` nearest breakable terrain blocks with clear line-of-sight (used by Evolved Scout Acid Globules!) */
  findNearestBreakables(cx: number, cy: number, maxR: number, count: number): { x: number; y: number }[] {
    const found: { x: number; y: number }[] = [];
    const w = this.width;
    const minSepSq = 3.5 * 3.5;
    for (let r = 3; r <= maxR && found.length < count; r += 3) {
      const samples = Math.min(20, Math.max(10, Math.round(r * 1.4)));
      const offset = Math.random() * Math.PI * 2;
      for (let i = 0; i < samples && found.length < count; i++) {
        const a = offset + (i / samples) * Math.PI * 2;
        const tx = Math.round(cx + Math.cos(a) * r);
        const ty = Math.round(cy + Math.sin(a) * r);
        if (!this.inBounds(tx, ty)) continue;
        const idx = ty * w + tx;
        if (this.interiorMask[idx] !== 1) continue;
        const c = this.cells[idx] as CellType;
        if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar) continue;
        let tooClose = false;
        for (let k = 0; k < found.length; k++) {
          const dx = found[k].x - tx;
          const dy = found[k].y - ty;
          if (dx * dx + dy * dy < minSepSq) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        if (this.hasArtBetween(cx, cy, tx, ty)) continue;
        found.push({ x: tx, y: ty });
      }
    }
    return found;
  }

  /** Immediately illuminates a generous scenic chamber around Sugar so close-up zoom is never dark! */
  exposeSugarChamber(force = false) {
    if (this.sugarExposed && !force) return;
    this.sugarExposed = true;
    this.revealCircle(this.sugarX, this.sugarY, Math.max(this.revealRadius + 18, 42));
    this.visualVersion++;
  }

  /** Fraction [0..1] of playable interior terrain blocks excavated so far */
  getDigProgress(): number {
    if (this.stats.mapCleared) return 1;
    if (this.stats.totalBreakable <= 0) return 0;
    return Math.min(1, this.stats.dugBreakable / this.stats.totalBreakable);
  }

  /** Hidden cleanup assist: active once >= 90% of interior blocks are cleared */
  isEndgameCleanup(): boolean {
    return !this.stats.mapCleared && this.getDigProgress() >= 0.9;
  }

  /** Hidden purposeful steering probability (50% from 90-98%, 78% at >=98%) so ants finish remaining pockets instead of hitting empty walls! */
  getCleanupSteerChance(): number {
    if (this.stats.mapCleared) return 0;
    const p = this.getDigProgress();
    if (p >= 0.98) return 0.78;
    if (p >= 0.9) return 0.5;
    return 0;
  }

  /**
   * Returns a nearby un-dug interior terrain coordinate during the >= 98% endgame cleanup phase.
   * Refreshes an internal edge-prioritized coordinate cache at most once every 650ms (O(1) per ant turn!).
   */
  getCleanupTarget(fromX: number, fromY: number): { x: number; y: number } | null {
    if (!this.isEndgameCleanup()) return null;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const needsRefresh =
      this.cleanupSpots.length === 0 ||
      (this.cleanupSpotsVersion !== this.visualVersion && now >= this.cleanupNextRefreshMs);

    if (needsRefresh) {
      this.refreshCleanupSpots(now);
    }

    const spots = this.cleanupSpots;
    if (spots.length === 0) return null;

    const w = this.width;
    const samples = Math.min(18, spots.length);
    let best: { x: number; y: number } | null = null;
    let bestDistSq = Infinity;

    for (let s = 0; s < samples; s++) {
      const idxInList = Math.floor(Math.random() * spots.length);
      const pt = spots[idxInList];
      const cell = this.cells[pt.y * w + pt.x] as CellType;
      if (!this.isTerrain(cell)) {
        // Lazily swap-pop already-dug spot
        spots[idxInList] = spots[spots.length - 1];
        spots.pop();
        if (spots.length === 0) break;
        continue;
      }
      const dx = pt.x - fromX;
      const dy = pt.y - fromY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = pt;
      }
    }

    return best;
  }

  private refreshCleanupSpots(nowMs: number) {
    const w = this.width;
    const h = this.height;
    const cells = this.cells;
    const interior = this.interiorMask;
    const isEdge = this.isEdge;
    const edgeSpots: { x: number; y: number }[] = [];
    const fallbackSpots: { x: number; y: number }[] = [];
    const isMega = w * h > 400_000;
    const stride = isMega && this.getDigProgress() < 0.975 ? 2 : 1;

    for (let y = 1; y < h - 1; y += stride) {
      const row = y * w;
      for (let x = 1; x < w - 1; x += stride) {
        const idx = row + x;
        if (interior[idx] !== 1) continue;
        const c = cells[idx] as CellType;
        if (!this.isTerrain(c)) continue;
        if (isEdge[idx] === 1) {
          edgeSpots.push({ x, y });
        } else if (fallbackSpots.length < 400) {
          fallbackSpots.push({ x, y });
        }
      }
    }

    const chosen = edgeSpots.length > 0 ? edgeSpots : fallbackSpots;
    // Cap list size smoothly via even stride so sampling stays cache-friendly & evenly spread across pockets
    if (chosen.length > 420) {
      const step = chosen.length / 420;
      const trimmed: { x: number; y: number }[] = [];
      for (let i = 0; i < 420; i++) {
        trimmed.push(chosen[Math.floor(i * step)]);
      }
      this.cleanupSpots = trimmed;
    } else {
      this.cleanupSpots = chosen;
    }

    this.cleanupSpotsVersion = this.visualVersion;
    this.cleanupNextRefreshMs = nowMs + (isMega ? 950 : 650);
  }

  /**
   * When >= 99.5% of playable interior blocks are excavated, automatically sweeps the final 0.5%,
   * reveals 100% of the HiddenArt masterpiece, and enables the spotless iridescent shimmer finale!
   */
  checkAndFinishClear(): boolean {
    if (this.stats.mapCleared || this.stats.totalBreakable < 100) return false;
    const rem = this.stats.totalBreakable - this.stats.dugBreakable;
    const clearedRatio = this.stats.dugBreakable / this.stats.totalBreakable;
    if (clearedRatio < 0.995 && rem > 18) {
      return false;
    }

    this.stats.mapCleared = true;
    this.cleanupSpots = [];
    for (const p of this.parasites) p.dead = true;
    this.poisonEntries.clear();
    this.poisonMask.fill(0);
    this.isEdge.fill(0);
    this.revealedMask.fill(255);

    const total = this.width * this.height;
    for (let i = 0; i < total; i++) {
      const c = this.cells[i] as CellType;
      if (c === CellType.HiddenArt) {
        this.artExposed[i] = 1;
      } else if (c === CellType.Sugar || c === CellType.Artifact) {
        // Keep discovered Sugar & any uncollected Secret Artifact visible cleanly
      } else if (this.interiorMask[i] === 1 || this.isTerrain(c)) {
        // Sweep ALL remaining terrain crumbs & special blocks (both interior 1px rims & exterior rock!)
        this.cells[i] = CellType.Empty;
        this.hp[i] = 0;
        this.maxHp[i] = 0;
      }
    }
    this.stats.dugBreakable = this.stats.totalBreakable;
    this.stats.revealedArt = this.stats.totalArt;
    this.markFullDirty();
    this.visualVersion++;
    return true;
  }

  private updateNeighbors(x: number, y: number, result: DigResult) {
    const w = this.width;
    const h = this.height;
    for (let ny = y - 1; ny <= y + 1; ny++) {
      if (ny < 0 || ny >= h) continue;
      for (let nx = x - 1; nx <= x + 1; nx++) {
        if (nx < 0 || nx >= w || (nx === x && ny === y)) continue;
        const nIdx = ny * w + nx;
        const nCell = this.cells[nIdx] as CellType;
        if (nCell === CellType.Empty) continue;
        if (nCell !== CellType.HiddenArt && this.interiorMask[nIdx] !== 1) continue;

        this.isEdge[nIdx] = 1;
        if (nCell === CellType.HiddenArt) {
          if (!this.artExposed[nIdx]) {
            this.artExposed[nIdx] = 1;
            this.stats.revealedArt++;
            result.artRevealed++;
          }
        } else if (nCell === CellType.Sugar) {
          this.exposeSugarChamber();
          if (!this.stats.sugarFound) {
            this.stats.sugarFound = true;
            result.sugarHit = true;
          }
        } else if (nCell === CellType.Artifact) {
          this.artifactExposed = true;
        }
      }
    }
  }

  findNearestEmpty(tx: number, ty: number, maxRadius = 26): { x: number; y: number } | null {
    const ix = Math.round(tx);
    const iy = Math.round(ty);
    if (this.inBounds(ix, iy)) {
      const idx = iy * this.width + ix;
      if (this.cells[idx] === CellType.Empty && this.interiorMask[idx] === 1) {
        return { x: ix, y: iy };
      }
    }
    for (let r = 1; r <= maxRadius; r++) {
      const steps = r * 8;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.round(ix + Math.cos(a) * r);
        const y = Math.round(iy + Math.sin(a) * r);
        if (this.inBounds(x, y)) {
          const idx = y * this.width + x;
          if (this.cells[idx] === CellType.Empty && this.interiorMask[idx] === 1) {
            return { x, y };
          }
        }
      }
    }
    return null;
  }
}
