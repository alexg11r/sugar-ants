import { ColonyStats } from '../game/skillTree';
import {
  AcidGlobule,
  Ant,
  AntTypeConfig,
  AntTypeId,
  ArtifactDef,
  CellType,
  DigMaterial,
  OutpostAntChoice,
  PheromoneBeacon,
  PlayableAntId,
  QuantumRift,
  ScentPoint,
  SubterraneanOutpost
} from './types';
import { World } from './world';
import { ParticleSystem } from './particles';

/** Softly caps stacked movement multipliers so ants stay realistic & meditative even at high upgrades (bite cadence stays uncapped!) */
function meditativeMoveMult(rawMult: number, softStart = 1.38, maxMult = 1.92): number {
  if (rawMult <= softStart) return rawMult;
  const excess = rawMult - softStart;
  const headroom = maxMult - softStart;
  return softStart + headroom * (excess / (excess + headroom * 1.4));
}

/** Tiny aura radius (in world pixels) within which a Queen buffs all nearby allied ants! */
export const QUEEN_AURA_RADIUS = 13;

/** Bonus per-outpost ant quotas (100% ADDITIONAL — never block normal colony slots! Queen removed from outposts!) */
export const OUTPOST_QUOTAS: Record<OutpostAntChoice, number> = {
  worker: 3,
  scout: 2,
  warrior: 1,
  phantom: 1
};

export const OUTPOST_RESPAWN_SEC = 20.0;

export const OUTPOST_SPAWN_INTERVALS: Record<OutpostAntChoice, number> = {
  worker: 20.0,
  scout: 20.0,
  warrior: 20.0,
  phantom: 20.0
};

export const ANT_TYPES: Record<AntTypeId, AntTypeConfig> = {
  worker: {
    id: 'worker',
    name: 'Рабочий',
    nameEn: 'Worker',
    shortName: 'Рабочий',
    shortNameEn: 'Worker',
    description: 'Медленно и методично грызёт блоки, живёт долго и прокладывает уютные туннели.',
    descriptionEn: 'Slowly and methodically chews blocks, lives long, and carves cozy tunnels.',
    color: '#3ce87a',
    rgb: [60, 232, 122],
    hotkey: '1',
    baseSpeed: 10.0,
    baseDamage: 1,
    baseBiteInterval: 0.34,
    baseLifespan: 75,
    baseMaxActive: 6,
    baseRadius: 1.15,
    scale: 1.0
  },
  warrior: {
    id: 'warrior',
    name: 'Воин',
    nameEn: 'Warrior',
    shortName: 'Воин',
    shortNameEn: 'Warrior',
    description: 'Тяжёлый таран: идёт строго в выбранном направлении и крушит несколько блоков сразу.',
    descriptionEn: 'Heavy battering ram: charges straight in your aimed direction and crushes multiple blocks.',
    color: '#ff6b2b',
    rgb: [255, 107, 43],
    hotkey: '2',
    baseSpeed: 7.4,
    baseDamage: 3,
    baseBiteInterval: 0.68,
    baseLifespan: 72,
    baseMaxActive: 2,
    baseRadius: 1.95,
    scale: 1.28
  },
  scout: {
    id: 'scout',
    name: 'Разведчик',
    nameEn: 'Scout',
    shortName: 'Разведчик',
    shortNameEn: 'Scout',
    description: 'Стремительный рикошетчик! Быстро разведывает карту и может отравлять блоки кислотой.',
    descriptionEn: 'Rapid ricochet explorer! Maps tunnels quickly and can corrode blocks with acid poison.',
    color: '#35d6ff',
    rgb: [53, 214, 255],
    hotkey: '3',
    baseSpeed: 19.4,
    baseDamage: 1,
    baseBiteInterval: 0.1,
    baseLifespan: 75,
    baseMaxActive: 4,
    baseRadius: 1.0,
    scale: 0.92
  },
  queen: {
    id: 'queen',
    name: 'Матка',
    nameEn: 'Queen',
    shortName: 'Матка',
    shortNameEn: 'Queen',
    description: 'Выпускает выводок и усиливает всех союзных муравьёв в малом радиусе вокруг себя (+35% скорости, +1 урон).',
    descriptionEn: 'Spawns brood and empowers all nearby allied ants in a small aura (+35% speed, +1 damage).',
    color: '#e04bff',
    rgb: [224, 75, 255],
    hotkey: '4',
    baseSpeed: 1.05,
    baseDamage: 1,
    baseBiteInterval: 0.85,
    baseLifespan: 135,
    baseMaxActive: 1,
    baseRadius: 1.3,
    scale: 1.55
  },
  compass: {
    id: 'compass',
    name: 'Ищейка',
    nameEn: 'Bloodhound',
    shortName: 'Ищейка',
    shortNameEn: 'Hound',
    description: 'Идёт по запаху прямо в сторону сахара! Оставляет яркий золотой след траектории и уверенно прогрызает тоннель (кулдаун 2 мин).',
    descriptionEn: 'Tracks Sugar directly by scent! Leaves a bright lingering golden trail and chews strong tunnels (2 min CD).',
    color: '#ffe07d',
    rgb: [255, 224, 125],
    hotkey: '5',
    baseSpeed: 20.8,
    baseDamage: 3,
    baseBiteInterval: 0.24,
    baseLifespan: 6.5,
    baseMaxActive: 1,
    baseRadius: 1.65,
    scale: 1.08,
    cooldownSec: 120
  },
  phantom: {
    id: 'phantom',
    name: 'Фазовый муравей',
    nameEn: 'Phase Ant',
    shortName: 'Фазовый',
    shortNameEn: 'Phase',
    description: 'Секретный квантовый муравей: раз в 6с телепортируется сквозь породу с импульсом и оставляет на 5с Квантовый Разлом (+20% скорости и +1 урона на 4с пролетающим Разведчикам и Рабочим!).',
    descriptionEn: 'Secret quantum ant: every 6s blinks through rock with a pulse and leaves a 5s Quantum Rift (+20% speed & +1 damage for 4s to passing Scouts & Workers!).',
    color: '#6ef5ff',
    rgb: [110, 245, 255],
    hotkey: '6',
    baseSpeed: 10.6,
    baseDamage: 2,
    baseBiteInterval: 0.44,
    baseLifespan: 60,
    baseMaxActive: 2,
    baseRadius: 1.25,
    scale: 1.04
  },
  brood: {
    id: 'brood',
    name: 'Мини-муравей',
    nameEn: 'Mini-Ant',
    shortName: 'Выводок',
    shortNameEn: 'Brood',
    description: 'Маленький слабый муравей, рождённый Маткой.',
    descriptionEn: 'A tiny nimble ant hatched by the Queen.',
    color: '#f09bff',
    rgb: [240, 155, 255],
    hotkey: '',
    baseSpeed: 10.8,
    baseDamage: 1,
    baseBiteInterval: 0.45,
    baseLifespan: 20,
    baseMaxActive: 52,
    baseRadius: 0.9,
    scale: 0.65
  },
  beetle: {
    id: 'beetle',
    name: 'Взрывной жучок',
    nameEn: 'Exploding Beetle',
    shortName: 'Жучок',
    shortNameEn: 'Beetle',
    description: 'Редкий жучок эволюционировавшей Матки: взрывается при столкновении с блоком, разнося породу вокруг.',
    descriptionEn: 'Rare beetle hatched by an Evolved Queen: detonates on block impact, blasting rock around it.',
    color: '#ff4838',
    rgb: [255, 72, 56],
    hotkey: '',
    baseSpeed: 11.5,
    baseDamage: 12,
    baseBiteInterval: 0.2,
    baseLifespan: 28,
    baseMaxActive: 16,
    baseRadius: 7.8,
    scale: 0.96
  }
};

export const PLAYABLE_ANTS: PlayableAntId[] = ['worker', 'warrior', 'scout', 'queen', 'compass', 'phantom'];

export interface AntUpdateEvents {
  crystalsBroken: number;
  crystalPoints: { x: number; y: number }[];
  sugarHit: boolean;
  artifactFound: ArtifactDef | null;
  artRevealed: number;
  artPoints: { x: number; y: number }[];
  dugPixels: number;
  damagedPixels: number;
  dugPoints: { x: number; y: number }[];
  dugMaterial?: DigMaterial;
  maxSingleBurst: number;
  anomalySpawned: number;
  anomalyPoints: { x: number; y: number }[];
  antsExpired: number;
  expiredPoints: { x: number; y: number }[];
  sporeBlasts: { x: number; y: number }[];
  sugarDustHits: { x: number; y: number }[];
  cocoonHatches: { x: number; y: number }[];
  energyGeodeHits: { x: number; y: number }[];
  goldenVeinHits: { x: number; y: number }[];
  echoCrystalHits: { x: number; y: number; targetX?: number; targetY?: number }[];
  quartzFlashes: { x: number; y: number }[];
  outpostsCaptured: SubterraneanOutpost[];
  outpostSynthSp: { x: number; y: number; amount: number }[];
  synergyBursts: { x: number; y: number; label: string; color: string }[];
  biomeTriggers: { x: number; y: number; label: string; color: string }[];
  seismicWaves: { x: number; y: number; angle: number; reach: number }[];
  poisonBlasts: { x: number; y: number }[];
  beetleBlasts: { x: number; y: number }[];
  phaseBlinks: { x: number; y: number }[];
  parasitesKilled: { x: number; y: number; spReward: number }[];
  parasitesAwakened: { x: number; y: number }[];
  antsEaten: number;
  damageByType: Partial<Record<AntTypeId, number>>;
}

export class AntManager {
  ants: Ant[] = [];
  /** Lingering golden trajectory breadcrumbs left behind by Ищейка (fades smoothly over ~16s!) */
  scentTrail: ScentPoint[] = [];
  /** Homing Acid Globules fired by Evolved Scouts when colliding with any allied ant (including Queen Brood!) */
  acidGlobules: AcidGlobule[] = [];
  /** Glowing Quantum Rifts left behind by Phase Ant blinks (grants +40% speed & +1 dmg to passing Scouts/Workers!) */
  quantumRifts: QuantumRift[] = [];
  /** Slot cooldown timers for player-summoned ants devoured by Subterranean Parasites (devoured ants don't respawn immediately!) */
  eatenSlotLocks: Partial<Record<PlayableAntId, number[]>> = {};
  private seismicCounter = 0;
  private seismicStepsActive = false;
  private nextId = 1;
  compassCooldown = 0; // remaining seconds

  /** Zero-GC 16x16px spatial hash grid rebuilt once per tick in O(N) — eliminates all O(N²) loops even with 700+ ants! */
  private spatialGrid = new Map<number, Ant[]>();
  private spatialPool: Ant[][] = [];
  /** Deferred spawns queued during update() iteration so this.ants is NEVER mutated mid-loop! */
  private pendingSpawns: Ant[] = [];

  /** Kills all live ants currently belonging to a specific Subterranean Outpost (called when changing outpost ant type!) */
  killOutpostAnts(outpostId: number, particles?: ParticleSystem): number {
    let killed = 0;
    for (let i = this.ants.length - 1; i >= 0; i--) {
      const a = this.ants[i];
      if (a.fromOutpostId === outpostId) {
        if (particles) {
          const rgb = ANT_TYPES[a.type].rgb;
          particles.spawn(a.x, a.y, rgb[0], rgb[1], rgb[2], 6, 18, 0.65, 1.4);
        }
        const last = this.ants.length - 1;
        if (i !== last) this.ants[i] = this.ants[last];
        this.ants.pop();
        killed++;
      }
    }
    return killed;
  }

  private rebuildSpatialGrid() {
    for (const bucket of this.spatialGrid.values()) {
      bucket.length = 0;
      this.spatialPool.push(bucket);
    }
    this.spatialGrid.clear();
    const ants = this.ants;
    for (let i = 0; i < ants.length; i++) {
      const a = ants[i];
      const key = (((a.y | 0) >> 4) << 12) | (((a.x | 0) >> 4) & 0xfff);
      let bucket = this.spatialGrid.get(key);
      if (!bucket) {
        bucket = this.spatialPool.pop() || [];
        this.spatialGrid.set(key, bucket);
      }
      bucket.push(a);
    }
  }

  countByType(type: AntTypeId): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      if (this.ants[i].type === type) count++;
    }
    return count;
  }

  /** Counts ONLY player-summoned ants (+ active eaten-slot penalties) so Queen-born & Outpost bonus ants NEVER block player slots! */
  countPlayerByType(type: AntTypeId): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      if (a.type === type && !a.fromQueen && a.fromOutpostId === undefined) count++;
    }
    const locks = this.eatenSlotLocks[type as PlayableAntId];
    if (locks) count += locks.length;
    return count;
  }

  /** Counts live bonus ants spawned by one specific Subterranean Outpost */
  countOutpostAnts(outpostId: number, type?: AntTypeId): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      if (a.fromOutpostId === outpostId && (!type || a.type === type)) count++;
    }
    return count;
  }

  /** Counts bonus ants of a playable type spawned by a Queen (e.g. Royal Anomaly mutation) */
  countQueenBornByType(type: AntTypeId): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      if (a.type === type && a.fromQueen) count++;
    }
    return count;
  }

  /** Counts live Warrior clones spawned by Evolved Warriors */
  countWarriorClones(): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      if (a.type === 'warrior' && a.isWarriorClone) count++;
    }
    return count;
  }

  /** Counts live clones belonging to one specific summoned Warrior (max 2 per summoned Warrior!) */
  countWarriorClonesForParent(parentId: number): number {
    let count = 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      if (a.type === 'warrior' && a.isWarriorClone && a.parentWarriorId === parentId) count++;
    }
    return count;
  }

  /** Squashes every active ant on the map with juicy particles and returns how many were crushed! */
  crushAllAnts(particles: ParticleSystem): number {
    const count = this.ants.length;
    if (count === 0) return 0;
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      const rgb = ANT_TYPES[a.type].rgb;
      particles.spawn(a.x, a.y, rgb[0], rgb[1], rgb[2], 6, 22, 0.75, 1.6);
      particles.spawn(a.x, a.y, 255, 110, 75, 3, 16, 0.55, 1.3);
    }
    this.ants = [];
    return count;
  }

  getMaxActive(type: PlayableAntId, stats: ColonyStats): number {
    switch (type) {
      case 'worker':
        return stats.worker.maxActive;
      case 'warrior':
        return stats.warrior.maxActive;
      case 'scout':
        return stats.scout.maxActive;
      case 'queen':
        return stats.queen.maxActive;
      case 'compass':
        return 1;
      case 'phantom':
        return stats.phantom ? stats.phantom.maxActive : 2;
    }
  }

  spawnAnt(
    type: PlayableAntId,
    x: number,
    y: number,
    angle: number,
    stats: ColonyStats
  ): { ok: boolean; reason?: 'cap' | 'cooldown' } {
    if (type === 'compass' && this.compassCooldown > 0) {
      return { ok: false, reason: 'cooldown' };
    }

    const cap = this.getMaxActive(type, stats);
    if (this.countPlayerByType(type) >= cap) return { ok: false, reason: 'cap' };

    const cfg = ANT_TYPES[type];
    let maxAge = cfg.baseLifespan;
    if (type === 'compass') {
      maxAge = stats.compassDuration;
      this.compassCooldown = stats.compassCooldownSec;
    } else {
      let lifeMult = stats.globalLifeMult;
      if (type === 'worker') lifeMult *= stats.worker.lifeMult;
      if (type === 'scout') lifeMult *= stats.scout.lifeMult;
      maxAge = cfg.baseLifespan * lifeMult;
    }

    this.ants.push({
      id: this.nextId++,
      type,
      x,
      y,
      angle,
      fixedAngle: angle,
      age: 0,
      maxAge,
      biteTimer: 0,
      biteFlash: 0,
      turnTimer: 0.4 + Math.random() * 0.6,
      spawnTimer: 1.4,
      legPhase: Math.random() * Math.PI * 2,
      trailTimer: 0,
      fromQueen: false,
      evoCooldown: type === 'phantom' ? 2.8 : 0
    });
    return { ok: true };
  }

  private spawnBrood(
    x: number,
    y: number,
    world: World,
    stats: ColonyStats,
    particles: ParticleSystem,
    events: AntUpdateEvents,
    queenRiderBuffed = false
  ) {
    const angle = Math.random() * Math.PI * 2;
    const broodCfg = ANT_TYPES.brood;
    const rMult = queenRiderBuffed ? 1.25 : 1;
    const broodLife = broodCfg.baseLifespan * stats.queen.broodLifeMult * stats.globalLifeMult * rMult;

    let spawnedType: AntTypeId = 'brood';
    let maxAge = broodLife;

    // Queen Evolution (Swarm Empress): 10% base + 3% per Volatile Hatchery rank (+25% if Rider-boosted!) to hatch an Exploding Beetle!
    const maxBrood = Math.max(ANT_TYPES.brood.baseMaxActive, this.countByType('queen') * 28);
    const beetleChance = (stats.queen.beetleChance ?? (stats.queen.evolved ? 0.10 : 0)) * rMult;
    const liveBroodCount = this.countByType('brood') + this.pendingSpawns.filter((a) => a.type === 'brood').length;
    if (beetleChance > 0 && Math.random() < beetleChance && this.countByType('beetle') < ANT_TYPES.beetle.baseMaxActive) {
      spawnedType = 'beetle';
      maxAge = ANT_TYPES.beetle.baseLifespan * stats.globalLifeMult * rMult;
      particles.spawn(x, y, 255, 92, 52, 12, 24, 0.9, 1.8);
    } else if (stats.queenAnomaly && Math.random() < 0.02) {
      const anomalyPool: PlayableAntId[] = ['worker', 'warrior', 'scout'];
      spawnedType = anomalyPool[Math.floor(Math.random() * anomalyPool.length)];
      const rgb = ANT_TYPES[spawnedType].rgb;
      particles.spawn(x, y, rgb[0], rgb[1], rgb[2], 12, 24, 1.0, 1.9);
      events.anomalySpawned++;
      events.anomalyPoints.push({ x, y });
    } else if (liveBroodCount >= maxBrood) {
      // Never delete live brood mid-walk! Simply wait until existing brood naturally finish their lifespan.
      return;
    }

    const candX = x + Math.cos(angle) * 2.2;
    const candY = y + Math.sin(angle) * 2.2;
    const safePos = world.canAntStep(x, y, candX, candY)
      ? { x: candX, y: candY }
      : world.isInsidePlayable(x, y)
        ? { x, y }
        : world.findNearestEmpty(x, y, 16) || { x: world.nestX, y: world.nestY };

    this.pendingSpawns.push({
      id: this.nextId++,
      type: spawnedType,
      x: safePos.x,
      y: safePos.y,
      angle,
      fixedAngle: angle,
      age: 0,
      maxAge,
      biteTimer: 0,
      biteFlash: 0,
      turnTimer: 0.4 + Math.random() * 0.6,
      spawnTimer: 0,
      legPhase: Math.random() * Math.PI * 2,
      trailTimer: 0,
      fromQueen: true,
      riderBuffed: queenRiderBuffed && (spawnedType === 'beetle' || spawnedType === 'brood')
    });
  }

  clear() {
    this.ants = [];
    this.pendingSpawns = [];
    this.scentTrail = [];
    this.acidGlobules = [];
    this.quantumRifts = [];
    this.eatenSlotLocks = {};
    this.compassCooldown = 0;
  }

  /** Releases 3 (or 5 with Twin Brood Pods mutation!) free allied bonus ants from an Ancient Cocoon */
  spawnFreeAlliesAt(x: number, y: number, world: World, stats: ColonyStats, particles: ParticleSystem) {
    const pool: PlayableAntId[] = ['worker', 'scout', 'warrior', 'worker', 'scout'];
    const count = Math.min(pool.length, stats.cocoonCount || 3);
    const trio = pool.slice(0, count);
    const baseSafe = world.isInsidePlayable(x, y)
      ? { x, y }
      : world.findNearestEmpty(x, y, 20) || { x: world.nestX, y: world.nestY };

    for (let i = 0; i < trio.length; i++) {
      const type = trio[i];
      const cfg = ANT_TYPES[type];
      const angle = (i / trio.length) * Math.PI * 2 + Math.random() * 0.6;
      const lifeMult =
        stats.globalLifeMult * (type === 'worker' ? stats.worker.lifeMult : type === 'scout' ? stats.scout.lifeMult : 1);
      const candX = baseSafe.x + Math.cos(angle) * 2.0;
      const candY = baseSafe.y + Math.sin(angle) * 2.0;
      const spawnPos = world.canAntStep(baseSafe.x, baseSafe.y, candX, candY) ? { x: candX, y: candY } : baseSafe;

      this.ants.push({
        id: this.nextId++,
        type,
        x: spawnPos.x,
        y: spawnPos.y,
        angle,
        fixedAngle: angle,
        age: 0,
        maxAge: cfg.baseLifespan * lifeMult * 0.85,
        biteTimer: 0,
        biteFlash: 0,
        turnTimer: 0.4 + Math.random() * 0.4,
        spawnTimer: 0,
        legPhase: Math.random() * Math.PI * 2,
        trailTimer: 0,
        fromQueen: true
      });
    }
    particles.spawn(baseSafe.x, baseSafe.y, 200, 120, 255, 18, 30, 1.3, 1.9);
    particles.spawn(baseSafe.x, baseSafe.y, 105, 255, 175, 14, 24, 1.1, 1.6);
  }

  restoreState(savedAnts: Ant[], compassCooldown: number) {
    this.ants = savedAnts.map((a) => ({ ...a }));
    this.compassCooldown = Math.max(0, compassCooldown || 0);
    let maxId = 0;
    for (let i = 0; i < this.ants.length; i++) {
      if (this.ants[i].id > maxId) maxId = this.ants[i].id;
    }
    this.nextId = maxId + 1;
  }

  update(
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    beacon: PheromoneBeacon | null = null,
    rushMult = 1
  ): AntUpdateEvents {
    const events: AntUpdateEvents = {
      crystalsBroken: 0,
      crystalPoints: [],
      sugarHit: false,
      artifactFound: null,
      artRevealed: 0,
      artPoints: [],
      dugPixels: 0,
      damagedPixels: 0,
      dugPoints: [],
      dugMaterial: undefined,
      maxSingleBurst: 0,
      anomalySpawned: 0,
      anomalyPoints: [],
      antsExpired: 0,
      expiredPoints: [],
      sporeBlasts: [],
      sugarDustHits: [],
      cocoonHatches: [],
      energyGeodeHits: [],
      goldenVeinHits: [],
      echoCrystalHits: [],
      quartzFlashes: [],
      outpostsCaptured: [],
      outpostSynthSp: [],
      synergyBursts: [],
      biomeTriggers: [],
      seismicWaves: [],
      poisonBlasts: [],
      beetleBlasts: [],
      phaseBlinks: [],
      parasitesKilled: [],
      parasitesAwakened: [],
      antsEaten: 0,
      damageByType: {}
    };

    if (this.compassCooldown > 0) {
      this.compassCooldown = Math.max(0, this.compassCooldown - dt);
    }
    this.seismicStepsActive = Boolean(stats.seismicSteps);

    // Tick eaten-ant slot lock timers (eaten ants take 12s before their cap slot frees up!)
    for (const k of Object.keys(this.eatenSlotLocks) as PlayableAntId[]) {
      const arr = this.eatenSlotLocks[k];
      if (!arr || arr.length === 0) continue;
      for (let i = arr.length - 1; i >= 0; i--) {
        arr[i] -= dt;
        if (arr[i] <= 0) arr.splice(i, 1);
      }
    }

    // Maintain Beacon BFS Flow-Field so ants route AROUND HiddenArt walls smoothly!
    world.updateBeaconFlowField(beacon, dt);

    // Decay lingering Bloodhound (Ищейка) golden scent trail breadcrumbs
    for (let i = this.scentTrail.length - 1; i >= 0; i--) {
      this.scentTrail[i].life -= dt;
      if (this.scentTrail[i].life <= 0) {
        this.scentTrail.splice(i, 1);
      }
    }

    // Decay Phase Ant Quantum Rifts
    for (let i = this.quantumRifts.length - 1; i >= 0; i--) {
      this.quantumRifts[i].life -= dt;
      if (this.quantumRifts[i].life <= 0) {
        this.quantumRifts.splice(i, 1);
      }
    }

    // Tick Homing Acid Globules (Evolved Scout projectiles!)
    this.updateAcidGlobules(dt, world, particles, stats, events);

    // Tick Captured Subterranean Outposts (Barracks / Synthesizer / Accelerator!)
    this.updateOutposts(dt, world, particles, stats, events);

    // Rebuild O(1) 16x16px spatial hash grid once per tick for parasites, swarm synergy, and Scout collisions!
    this.rebuildSpatialGrid();

    // Tick Subterranean Sleeping/Awake Parasites (Level 4+ tunnel regrow & ant devouring!)
    this.updateParasites(dt, world, particles, stats, events);

    // Tick Scout poison corrosion on blocks (can dissolve terrain, crystals, finds & reveal art!)
    const poisonRes = world.updatePoison(dt);
    if (
      poisonRes.dugCount > 0 ||
      poisonRes.damagedCount > 0 ||
      poisonRes.crystalsBroken > 0 ||
      poisonRes.artRevealed > 0 ||
      poisonRes.sugarHit ||
      poisonRes.artifactFound ||
      poisonRes.sporeBlasts.length > 0 ||
      poisonRes.sugarDustHits.length > 0 ||
      poisonRes.cocoonHatches.length > 0 ||
      poisonRes.energyGeodeHits.length > 0 ||
      poisonRes.goldenVeinHits.length > 0 ||
      poisonRes.echoCrystalHits.length > 0 ||
      poisonRes.quartzFlashes.length > 0 ||
      poisonRes.outpostsCaptured.length > 0
    ) {
      this.applyDigEvents(poisonRes, world.nestX, world.nestY, [115, 255, 95], world, particles, events, true, 'scout');
    }

    // Collect active Queen coordinates & resolve Worker Rider mounts (+25% all attributes & evolution power!)
    const riderEnabled = Boolean(stats.worker.riderEvolved);
    const hostMap = new Map<number, Ant>();
    const claimedHosts = new Set<number>();
    for (let i = 0; i < this.ants.length; i++) {
      const a = this.ants[i];
      // Preserve inherited riderBuffed on spawned flankers/beetles/brood; recompute live for mountable hosts!
      if (
        (a.type === 'warrior' && !a.isWarriorClone) ||
        a.type === 'scout' ||
        a.type === 'queen' ||
        a.type === 'phantom' ||
        a.type === 'compass'
      ) {
        a.riderBuffed = false;
        hostMap.set(a.id, a);
      }
    }
    if (riderEnabled) {
      for (let i = 0; i < this.ants.length; i++) {
        const a = this.ants[i];
        if (a.type !== 'worker' || a.ridingAntId === undefined) continue;
        const host = hostMap.get(a.ridingAntId);
        if (host && host.age < host.maxAge && !claimedHosts.has(host.id)) {
          host.riderBuffed = true;
          claimedHosts.add(host.id);
        } else {
          a.ridingAntId = undefined;
        }
      }
    }

    const queens: { x: number; y: number; rSq: number }[] = [];
    const baseQueenAuraR =
      (stats.queen.evolved || stats.queen.matriarchEvolved
        ? QUEEN_AURA_RADIUS * (stats.queen.matriarchEvolved ? 2.4 : 2.0)
        : QUEEN_AURA_RADIUS) * (stats.doctrineQueenAuraMult || 1);
    // When Swarm Empress (queen_evo) is chosen, her aura burns surrounding rock instead of buffing allies!
    if (!stats.queen.burnAura) {
      for (let i = 0; i < this.ants.length; i++) {
        const q = this.ants[i];
        if (q.type === 'queen') {
          const r = baseQueenAuraR * (q.riderBuffed ? 1.25 : 1);
          queens.push({ x: q.x, y: q.y, rSq: r * r });
        }
      }
    }

    for (let i = this.ants.length - 1; i >= 0; i--) {
      const ant = this.ants[i];
      const cfg = ANT_TYPES[ant.type];

      ant.age += dt;
      if (ant.biteTimer > 0) ant.biteTimer -= dt;
      if (ant.biteFlash > 0) ant.biteFlash = Math.max(0, ant.biteFlash - dt * 5);
      if (ant.evoCooldown && ant.evoCooldown > 0) {
        ant.evoCooldown = Math.max(0, ant.evoCooldown - dt);
      }
      if (ant.sparkTimer && ant.sparkTimer > 0) {
        ant.sparkTimer = Math.max(0, ant.sparkTimer - dt);
      }
      if (ant.phaseSurgeTimer && ant.phaseSurgeTimer > 0) {
        ant.phaseSurgeTimer = Math.max(0, ant.phaseSurgeTimer - dt);
      }
      if (ant.tapBoostTimer && ant.tapBoostTimer > 0) {
        ant.tapBoostTimer = Math.max(0, ant.tapBoostTimer - dt);
      }
      if (ant.wormholeCd && ant.wormholeCd > 0) {
        ant.wormholeCd = Math.max(0, ant.wormholeCd - dt);
      }
      // Guarantee no ant ever visually sits inside unrevealed dark fog!
      const agx = Math.round(ant.x);
      const agy = Math.round(ant.y);
      if (world.inBounds(agx, agy) && world.revealedMask[agy * world.width + agx] < 190) {
        world.revealCircle(ant.x, ant.y, world.revealRadius);
      }
      // Check Accelerator Outpost aura (+45% speed & +1 dmg within 34px!)
      ant.outpostAccel = false;
      if (world.outposts.length > 0) {
        for (let oi = 0; oi < world.outposts.length; oi++) {
          const op = world.outposts[oi];
          if (!op.captured || op.role !== 'accelerator') continue;
          const dx = ant.x - op.x;
          const dy = ant.y - op.y;
          if (dx * dx + dy * dy <= 34 * 34) {
            ant.outpostAccel = true;
            break;
          }
        }
      }
      // Check Quantum Rift cross-class synergies (Scouts/Workers buff, Warriors Quantum Pierce, Beetles wall-blink!)
      if (this.quantumRifts.length > 0) {
        for (let r = 0; r < this.quantumRifts.length; r++) {
          const rift = this.quantumRifts[r];
          const riftR = rift.radius || 6.5;
          const dx = ant.x - rift.x;
          const dy = ant.y - rift.y;
          if (dx * dx + dy * dy <= riftR * riftR) {
            if (ant.type === 'scout' || ant.type === 'worker') {
              if ((ant.phaseSurgeTimer || 0) < 3.6) {
                particles.spawn(ant.x, ant.y, 120, 248, 255, 4, 16, 0.4, 1.2);
              }
              ant.phaseSurgeTimer = 4.0;
            } else if (ant.type === 'warrior' && !ant.isWarriorClone && !ant.quantumPierce) {
              ant.quantumPierce = true;
              ant.phaseSurgeTimer = 4.0;
              particles.spawn(ant.x, ant.y, 145, 240, 255, 7, 22, 0.5, 1.4);
            } else if (ant.type === 'beetle' && (ant.evoCooldown || 0) <= 0) {
              // Quantum Beetle Blink: instantly teleports to nearest solid rock wall within 22px!
              const targets = world.findNearestBreakables(ant.x, ant.y, 22, 1);
              if (targets.length > 0) {
                const tPos = targets[0];
                const landing = world.findNearestEmpty(tPos.x, tPos.y, 3);
                if (landing) {
                  particles.spawn(ant.x, ant.y, 160, 120, 255, 8, 22, 0.45, 1.3);
                  ant.x = landing.x;
                  ant.y = landing.y;
                  ant.angle = Math.atan2(tPos.y - landing.y, tPos.x - landing.x);
                  ant.evoCooldown = 3.0;
                  particles.spawn(ant.x, ant.y, 255, 140, 62, 10, 26, 0.5, 1.5);
                }
              }
            }
            break;
          }
        }
      }
      // Outpost accelerator check complete
      ant.turnTimer -= dt;

      if (ant.age >= ant.maxAge) {
        particles.spawn(ant.x, ant.y, cfg.rgb[0], cfg.rgb[1], cfg.rgb[2], 5, 14, 0.75, 1.4);
        if (ant.type !== 'brood' && ant.type !== 'beetle') {
          events.antsExpired++;
          events.expiredPoints.push({ x: ant.x, y: ant.y });
        }
        const last = this.ants.length - 1;
        if (i !== last) this.ants[i] = this.ants[last];
        this.ants.pop();
        continue;
      }

      // Watertight containment safeguard: pull any stray/legacy-saved ant strictly inside interiorMask!
      if (
        !world.isInsidePlayable(ant.x, ant.y) ||
        world.getCell(Math.round(ant.x), Math.round(ant.y)) === CellType.HiddenArt
      ) {
        const safe = world.findNearestEmpty(ant.x, ant.y, 36) || { x: world.nestX, y: world.nestY };
        ant.x = safe.x;
        ant.y = safe.y;
      }

      // Check if inside any Queen's buff aura!
      ant.queenBuffed = false;
      if (ant.type !== 'queen' && queens.length > 0) {
        for (let q = 0; q < queens.length; q++) {
          const dx = ant.x - queens[q].x;
          const dy = ant.y - queens[q].y;
          if (dx * dx + dy * dy <= queens[q].rSq) {
            ant.queenBuffed = true;
            break;
          }
        }
      }

      if (ant.type === 'worker' && riderEnabled) {
        const handled = this.updateWorkerRider(ant, dt, world, particles, stats, hostMap, claimedHosts, rushMult);
        if (handled) continue;
      }

      if (ant.type === 'scout') {
        this.updateScout(ant, dt, world, particles, stats, events, beacon, rushMult);
      } else if (ant.type === 'warrior') {
        this.updateWarrior(ant, dt, world, particles, stats, events, beacon, rushMult);
      } else if (ant.type === 'queen') {
        this.updateQueen(ant, dt, world, particles, stats, events, rushMult);
      } else if (ant.type === 'compass') {
        this.updateCompass(ant, dt, world, particles, stats, events, rushMult);
      } else if (ant.type === 'beetle') {
        this.updateBeetle(ant, dt, world, particles, stats, events, rushMult);
      } else if (ant.type === 'phantom') {
        this.updatePhantom(ant, dt, world, particles, stats, events, beacon, rushMult);
      } else {
        this.updateWorkerOrBrood(ant, dt, world, particles, stats, events, beacon, rushMult);
      }

      ant.trailTimer += dt;
      if (ant.type === 'compass') {
        if (ant.trailTimer >= 0.11) {
          ant.trailTimer = 0;
          const lastPt = this.scentTrail[this.scentTrail.length - 1];
          if (!lastPt || Math.hypot(ant.x - lastPt.x, ant.y - lastPt.y) >= 2.2) {
            this.scentTrail.push({ x: ant.x, y: ant.y, angle: ant.angle, life: 16, maxLife: 16 });
            if (this.scentTrail.length > 180) this.scentTrail.shift();
          }
          particles.spawn(ant.x, ant.y, 255, 224, 125, 1, 8, 0.85, 1.5);
        }
      } else if (ant.trailTimer > (rushMult > 1 ? 0.35 : 1.35)) {
        ant.trailTimer = 0;
        if (rushMult > 1) {
          particles.spawn(ant.x, ant.y, 255, 226, 106, 1, 10, 0.5, 1.3);
        } else if (ant.queenBuffed && Math.random() < 0.55) {
          particles.spawn(ant.x, ant.y, 240, 145, 255, 1, 8, 0.45, 1.2);
        } else if (Math.random() < 0.22) {
          particles.spawnAmbientSpore(ant.x, ant.y);
        }
      }
    }

    // Flush deferred spawns cleanly AFTER loop completes (zero mid-iteration array mutation!)
    if (this.pendingSpawns.length > 0) {
      for (let i = 0; i < this.pendingSpawns.length; i++) {
        this.ants.push(this.pendingSpawns[i]);
      }
      this.pendingSpawns.length = 0;
    }

    return events;
  }

  private computeDamage(baseDmg: number, cell: CellType, stats: ColonyStats, ant?: Ant, beacon?: PheromoneBeacon | null): number {
    let dmg = baseDmg + (stats.globalDmgBonus || 0);
    if (ant?.phaseSurgeTimer && ant.phaseSurgeTimer > 0) {
      dmg += stats.phantom?.riftEvolved ? 2 : 1;
    }
    if (ant?.outpostAccel) {
      dmg += 1;
    }
    if (ant && beacon && stats.beaconSurge) {
      const dx = ant.x - beacon.x;
      const dy = ant.y - beacon.y;
      if (dx * dx + dy * dy <= 20 * 20) {
        dmg += 1;
      }
    }
    const isHardBlock =
      cell === CellType.Clay ||
      cell === CellType.Stone ||
      cell === CellType.Obsidian ||
      cell === CellType.QuartzVein ||
      cell === CellType.CrackedBasalt ||
      cell === CellType.MagmaObsidian;
    if (stats.hardBlockBonusDmg > 0 && isHardBlock) {
      dmg += stats.hardBlockBonusDmg;
    }
    // Ant Rider unique perk on Warrior: +50% armor pierce vs hard rock (NO parasite focus)!
    if (ant && ant.type === 'warrior' && ant.riderBuffed && isHardBlock) {
      dmg = Math.round(dmg * 1.5);
    }
    // Hidden Worker Mastery (100% Map 2): +1 vs hard blocks + 20% chance for ×2 crit!
    if (ant && ant.type === 'worker' && stats.worker.mastery) {
      if (isHardBlock) dmg += 1;
      if (Math.random() < 0.2) dmg *= 2;
    }
    if (ant && stats.swarmSynergyDmg > 0) {
      const cx = (ant.x | 0) >> 4;
      const cy = (ant.y | 0) >> 4;
      let foundSynergy = false;
      for (let oy = -1; oy <= 1 && !foundSynergy; oy++) {
        const rowShift = (cy + oy) << 12;
        for (let ox = -1; ox <= 1 && !foundSynergy; ox++) {
          const bucket = this.spatialGrid.get(rowShift | ((cx + ox) & 0xfff));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const other = bucket[i];
            if (other === ant || other.type === ant.type) continue;
            const dx = other.x - ant.x;
            const dy = other.y - ant.y;
            if (dx * dx + dy * dy <= 14 * 14) {
              dmg += stats.swarmSynergyDmg;
              foundSynergy = true;
              break;
            }
          }
        }
      }
    }
    // Apply global Achievement damage multiplier + per-class Artifact damage multiplier + anti-armor multipliers via exact stochastic rounding!
    let mult = stats.globalDmgMult || 1;
    if (ant) {
      if (ant.type === 'worker' && stats.worker.dmgMult) mult *= stats.worker.dmgMult;
      else if (ant.type === 'scout' && stats.scout.dmgMult) mult *= stats.scout.dmgMult;
      else if (ant.type === 'warrior' && stats.warrior.dmgMult) mult *= stats.warrior.dmgMult;
      else if (ant.type === 'phantom' && stats.phantom?.dmgMult) mult *= stats.phantom.dmgMult;
    }
    const isVeryHard = cell === CellType.Obsidian || cell === CellType.CrackedBasalt || cell === CellType.MagmaObsidian;
    if (isVeryHard && stats.titanJawsBlessing) mult *= 1.2;
    if (isVeryHard && ant?.type === 'warrior' && stats.warrior.mastery) mult *= 1.3;
    if (dmg > 0 && mult !== 1) {
      const exact = dmg * mult;
      const floorVal = Math.floor(exact);
      dmg = floorVal + (Math.random() < exact - floorVal ? 1 : 0);
    }
    return dmg;
  }

  /** Helper: inflicts damage onto a specific awake parasite and handles kill explosion & SP reward! */
  private damageParasite(
    pIdx: number,
    amount: number,
    world: World,
    particles: ParticleSystem,
    events: AntUpdateEvents,
    sourceType?: AntTypeId,
    stats?: ColonyStats
  ) {
    const p = world.parasites[pIdx];
    if (!p || p.dead || !p.awake || amount <= 0) return;
    const warriorBonus = sourceType === 'warrior' && stats?.warrior.mastery ? 1.3 : 1;
    const scaledAmt = amount * (stats?.parasiteDmgMult || 1) * (stats?.globalDmgMult || 1) * warriorBonus;
    p.hp -= scaledAmt;
    p.hitFlash = 1;
    if (sourceType) {
      events.damageByType[sourceType] = (events.damageByType[sourceType] || 0) + Math.round(scaledAmt);
    }
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = true;
      const blastRes = world.dig(p.x, p.y, 5.5, 45, p.x, p.y);
      this.applyDigEvents(blastRes, p.x, p.y, [185, 95, 255], world, particles, events, true, sourceType);
      particles.spawn(p.x, p.y, 255, 85, 165, 24, 38, 1.2, 2.2);
      particles.spawn(p.x, p.y, 255, 232, 110, 14, 28, 0.95, 1.7);
      const baseSp = p.kind === 'tick' ? 2 : 1;
      events.parasitesKilled.push({ x: p.x, y: p.y, spReward: baseSp + (stats?.parasiteBonusSp || 0) });
    }
  }

  /** Ticks all homing Acid Globules launched by Evolved Scouts (flies across wide open caverns straight to rock or parasites!) */
  private updateAcidGlobules(
    dt: number,
    world: World,
    particles: ParticleSystem,
    _stats: ColonyStats,
    events: AntUpdateEvents
  ) {
    for (let i = this.acidGlobules.length - 1; i >= 0; i--) {
      const g = this.acidGlobules[i];
      g.life -= dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      const dx = g.tx - g.x;
      const dy = g.ty - g.y;
      const arrived = dx * dx + dy * dy <= 3.2 * 3.2 || g.life <= 0;
      if (!arrived) continue;

      if (g.targetParasiteId !== undefined) {
        const pIdx = world.parasites.findIndex((p) => p.id === g.targetParasiteId && !p.dead && p.awake);
        if (pIdx >= 0) {
          const p = world.parasites[pIdx];
          this.damageParasite(pIdx, g.dmg * 3.2, world, particles, events, 'scout', _stats);
          p.poisonDps = Math.max(p.poisonDps, g.poisonDps * 1.45);
          p.poisonTimer = Math.max(p.poisonTimer, 6.0);
        }
      } else {
        const res = world.dig(g.tx, g.ty, 2.4, g.dmg, g.tx, g.ty);
        this.applyDigEvents(res, g.tx, g.ty, [130, 255, 90], world, particles, events, false, 'scout');
        world.applyPoison(g.tx, g.ty, 3.4, g.poisonDps, 4.8, g.tx, g.ty);
      }
      particles.spawn(g.tx, g.ty, 140, 255, 92, 6, 18, 0.65, 1.5);
      this.acidGlobules.splice(i, 1);
    }
  }

  /** Ticks captured Subterranean Outposts: Barracks (bonus ants), Synthesizer (+1 SP / 90s), Accelerator (aura) */
  private updateOutposts(dt: number, world: World, particles: ParticleSystem, stats: ColonyStats, events: AntUpdateEvents) {
    if (world.outposts.length === 0) return;
    for (let i = 0; i < world.outposts.length; i++) {
      const o = world.outposts[i];
      o.pulsePhase += dt * 2.4;
      if (!o.captured) continue;
      const role = o.role || 'barracks';
      if (role === 'synthesizer') {
        o.synthTimer = (o.synthTimer ?? 90) - dt * stats.outpostSpawnRateMult;
        if (o.synthTimer <= 0) {
          o.synthTimer = 90;
          events.outpostSynthSp.push({ x: o.x, y: o.y, amount: 1 });
          particles.spawn(o.x, o.y, 110, 245, 255, 14, 26, 0.9, 1.7);
        }
        continue;
      }
      if (role === 'accelerator') {
        continue;
      }
      if (!o.assignedAnt) continue;
      if ((o.assignedAnt as string) === 'queen') {
        o.assignedAnt = null;
        continue;
      }
      const antType = o.assignedAnt;
      const quota = antType === 'worker' && stats.worker.riderEvolved ? 1 : OUTPOST_QUOTAS[antType];
      const alive = this.countOutpostAnts(o.id, antType);
      if (alive >= quota) {
        // Hold timer at 20s so the replacement spawns exactly 20s AFTER an outpost ant dies!
        o.spawnTimer = OUTPOST_RESPAWN_SEC;
        continue;
      }
      o.spawnTimer -= dt * stats.outpostSpawnRateMult;
      if (o.spawnTimer <= 0) {
        o.spawnTimer = OUTPOST_RESPAWN_SEC;
        const cfg = ANT_TYPES[antType];
        const angle = Math.random() * Math.PI * 2;
        const lifeMult =
          stats.globalLifeMult *
          (antType === 'worker' ? stats.worker.lifeMult : antType === 'scout' ? stats.scout.lifeMult : 1);
        const safePos = world.findNearestEmpty(o.x, o.y, 12) || { x: o.x, y: o.y };
        this.ants.push({
          id: this.nextId++,
          type: antType,
          x: safePos.x,
          y: safePos.y,
          angle,
          fixedAngle: angle,
          age: 0,
          maxAge: cfg.baseLifespan * lifeMult,
          biteTimer: 0,
          biteFlash: 0,
          turnTimer: 0.4 + Math.random() * 0.5,
          spawnTimer: 1.5,
          legPhase: Math.random() * Math.PI * 2,
          trailTimer: 0,
          fromQueen: false,
          fromOutpostId: o.id,
          evoCooldown: antType === 'phantom' ? 2.4 : 0
        });
        particles.spawn(safePos.x, safePos.y, cfg.rgb[0], cfg.rgb[1], cfg.rgb[2], 8, 18, 0.75, 1.6);
      }
    }
  }

  /** Ticks Subterranean Parasites (Level 4+): slowly refills tunnels, devours careless ants, takes venom & Warrior/Scout/Evo-Phase damage! */
  private updateParasites(
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents
  ) {
    if (world.parasites.length === 0) return;
    for (let pi = 0; pi < world.parasites.length; pi++) {
      const p = world.parasites[pi];
      if (p.dead) continue;
      p.pulsePhase += dt * 3.0;
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
      if (!p.awake) continue;

      // 1) Acid poison DoT from Scouts!
      if (p.poisonTimer > 0) {
        p.poisonTimer = Math.max(0, p.poisonTimer - dt);
        this.damageParasite(pi, p.poisonDps * dt, world, particles, events, 'scout', stats);
        if (p.dead) continue;
        if (Math.random() < dt * 2.5) {
          particles.spawn(p.x, p.y, 145, 255, 85, 2, 12, 0.45, 1.3);
        }
      }

      // 2) Slowly refill nearby empty tunnel pixels with Soft Soil!
      p.regrowTimer -= dt;
      if (p.regrowTimer <= 0) {
        p.regrowTimer = p.kind === 'tick' ? 2.4 : 2.9;
        const regrown = world.regrowSoilNear(p.x, p.y, 2);
        if (regrown > 0) {
          particles.spawn(p.x, p.y, 130, 82, 125, 3, 12, 0.55, 1.3);
        }
      }

      // 3) Periodically devour an ant within grab range (eaten ants lock their cap slot for 12s so they don't respawn instantly!)
      p.eatTimer -= dt;
      if (p.eatTimer <= 0) {
        const grabSq = 7.0 * 7.0;
        let victim: Ant | null = null;
        let victimPriority = -1;
        const pcx = (p.x | 0) >> 4;
        const pcy = (p.y | 0) >> 4;
        for (let oy = -1; oy <= 1; oy++) {
          const rowShift = (pcy + oy) << 12;
          for (let ox = -1; ox <= 1; ox++) {
            const bucket = this.spatialGrid.get(rowShift | ((pcx + ox) & 0xfff));
            if (!bucket) continue;
            for (let ai = 0; ai < bucket.length; ai++) {
              const a = bucket[ai];
              if (a.type === 'compass' || a.age >= a.maxAge) continue;
              const dx = a.x - p.x;
              const dy = a.y - p.y;
              if (dx * dx + dy * dy > grabSq) continue;
              // Prioritize food classes (un-evolved Worker/Phase, Queen, Brood), but can also chomp lingering Warriors/Scouts!
              const prio =
                a.type === 'queen' || (a.type === 'worker' && !stats.worker.evolved) || (a.type === 'phantom' && !stats.phantom?.evolved)
                  ? 4
                  : a.type === 'brood'
                    ? 3
                    : a.type === 'warrior'
                      ? 2
                      : 1;
              if (prio > victimPriority) {
                victimPriority = prio;
                victim = a;
              }
            }
          }
        }
        const victimIdx = victim ? this.ants.indexOf(victim) : -1;
        if (victim && victimIdx >= 0) {
          const last = this.ants.length - 1;
          if (victimIdx !== last) this.ants[victimIdx] = this.ants[last];
          this.ants.pop();
          victim.age = victim.maxAge + 1;
          events.antsEaten++;
          if (!victim.fromQueen && victim.fromOutpostId === undefined && victim.type !== 'brood' && victim.type !== 'beetle') {
            const pType = victim.type as PlayableAntId;
            if (!this.eatenSlotLocks[pType]) this.eatenSlotLocks[pType] = [];
            this.eatenSlotLocks[pType]!.push(12.0);
          }
          particles.spawn(victim.x, victim.y, 220, 48, 96, 10, 20, 0.85, 1.7);
          p.eatTimer = p.kind === 'tick' ? 2.1 : 2.5;
        } else {
          p.eatTimer = 0.4;
        }
      }
    }
  }

  private applyDigEvents(
    res: ReturnType<World['dig']>,
    x: number,
    y: number,
    rgb: [number, number, number],
    world: World,
    particles: ParticleSystem,
    events: AntUpdateEvents,
    silentDig = false,
    sourceType?: AntTypeId
  ) {
    events.dugPixels += res.dugCount;
    if (res.dugCount > events.maxSingleBurst) {
      events.maxSingleBurst = res.dugCount;
    }
    events.damagedPixels += res.damagedCount;
    if (sourceType && res.damageDealt > 0) {
      events.damageByType[sourceType] = (events.damageByType[sourceType] || 0) + res.damageDealt;
    }
    if (!silentDig && (res.dugCount > 0 || res.damagedCount > 0)) {
      events.dugPoints.push({ x, y });
      if (res.material) {
        const cur = events.dugMaterial;
        if (
          !cur ||
          res.material === 'quartz' ||
          (res.material === 'obsidian' && cur !== 'quartz') ||
          (res.material === 'stone' && (cur === 'soft' || cur === 'clay')) ||
          (res.material === 'clay' && cur === 'soft')
        ) {
          events.dugMaterial = res.material;
        }
      }
      // Tactile material-distinct debris feedback on rock break!
      if (res.dugCount > 0 && res.material) {
        const pal = world.level.palette;
        if (res.material === 'quartz') {
          particles.spawnShards(x, y, 185, 245, 255, 2, 22, 0.45, 1.35);
        } else if (res.material === 'obsidian') {
          const [or, og, ob] = pal.obsidianRgb;
          particles.spawnShards(x, y, Math.min(255, or + 48), Math.min(255, og + 26), Math.min(255, ob + 68), 2, 25, 0.5, 1.5);
        } else if (res.material === 'stone') {
          const [sr, sg, sb] = pal.stoneRgb;
          particles.spawnShards(x, y, Math.min(255, sr + 32), Math.min(255, sg + 32), Math.min(255, sb + 36), 2, 18, 0.44, 1.35);
        } else if (res.material === 'clay') {
          const [cr, cg, cb] = pal.clayRgb;
          particles.spawn(x, y, Math.min(255, cr + 24), Math.min(255, cg + 16), Math.min(255, cb + 10), 2, 11, 0.36, 1.05);
        } else if (Math.random() < 0.45) {
          const [lr, lg, lb] = pal.softRgb;
          particles.spawn(x, y, Math.min(255, lr + 18), Math.min(255, lg + 18), Math.min(255, lb + 14), 1, 8, 0.34, 0.9);
        }
      }
    }
    events.crystalsBroken += res.crystalsBroken;
    if (res.crystalsBroken > 0) {
      events.crystalPoints.push({ x, y });
    }
    events.artRevealed += res.artRevealed;
    if (!silentDig && res.artRevealed > 0) {
      events.artPoints.push({ x, y });
    }
    if (res.sugarHit) {
      events.sugarHit = true;
      particles.spawn(world.sugarX, world.sugarY, 255, 245, 175, 32, 42, 2.0, 2.4);
    }
    if (res.artifactFound) {
      events.artifactFound = res.artifactFound;
      const [ar, ag, ab] = res.artifactFound.rgb;
      particles.spawn(x, y, ar, ag, ab, 36, 46, 2.2, 2.6);
      particles.spawn(x, y, 255, 245, 185, 22, 34, 1.8, 2.0);
    }
    for (let i = 0; i < res.sporeBlasts.length; i++) {
      const sp = res.sporeBlasts[i];
      events.sporeBlasts.push(sp);
      particles.spawn(sp.x, sp.y, 255, 118, 68, 28, 44, 1.4, 2.3);
      particles.spawn(sp.x, sp.y, 255, 226, 128, 16, 32, 1.1, 1.8);
    }
    for (let i = 0; i < res.sugarDustHits.length; i++) {
      const sd = res.sugarDustHits[i];
      events.sugarDustHits.push(sd);
      particles.spawn(sd.x, sd.y, 255, 232, 110, 22, 34, 1.5, 2.0);
    }
    for (let i = 0; i < res.cocoonHatches.length; i++) {
      events.cocoonHatches.push(res.cocoonHatches[i]);
    }
    for (let i = 0; i < res.energyGeodeHits.length; i++) {
      const eg = res.energyGeodeHits[i];
      events.energyGeodeHits.push(eg);
      particles.spawn(eg.x, eg.y, 195, 120, 255, 22, 34, 1.3, 2.0);
      particles.spawn(eg.x, eg.y, 110, 245, 255, 14, 24, 1.0, 1.6);
    }
    for (let i = 0; i < res.goldenVeinHits.length; i++) {
      const gv = res.goldenVeinHits[i];
      events.goldenVeinHits.push(gv);
      particles.spawn(gv.x, gv.y, 255, 215, 72, 28, 42, 1.5, 2.2);
      particles.spawn(gv.x, gv.y, 255, 248, 185, 16, 28, 1.2, 1.7);
    }
    for (let i = 0; i < res.echoCrystalHits.length; i++) {
      const ec = res.echoCrystalHits[i];
      events.echoCrystalHits.push(ec);
      particles.spawn(ec.x, ec.y, 88, 245, 232, 24, 38, 1.4, 2.0);
      particles.spawn(ec.x, ec.y, 188, 130, 255, 14, 26, 1.1, 1.6);
    }
    for (let i = 0; i < res.quartzFlashes.length; i++) {
      const qf = res.quartzFlashes[i];
      events.quartzFlashes.push(qf);
      particles.spawn(qf.x, qf.y, 190, 248, 255, 10, 24, 0.9, 1.6);
    }
    for (let i = 0; i < res.outpostsCaptured.length; i++) {
      const op = res.outpostsCaptured[i];
      events.outpostsCaptured.push(op);
      particles.spawn(op.x, op.y, 255, 215, 92, 28, 38, 1.5, 2.2);
      particles.spawn(op.x, op.y, 92, 245, 185, 18, 28, 1.2, 1.8);
    }
    if (res.parasitesAwakened && res.parasitesAwakened.length > 0) {
      for (let i = 0; i < res.parasitesAwakened.length; i++) {
        events.parasitesAwakened.push(res.parasitesAwakened[i]);
      }
    }
    if (res.crystalsBroken > 0) {
      particles.spawn(x, y, 75, 235, 255, 16, 30, 1.3, 2.0);
    } else if (!silentDig && res.dugCount > 0) {
      particles.spawn(x, y, rgb[0], rgb[1], rgb[2], 2, 14, 0.55, 1.3);
      if (sourceType && this.seismicStepsActive) {
        this.seismicCounter += res.dugCount;
        if (this.seismicCounter >= 10) {
          this.seismicCounter = 0;
          const trem = world.dig(x, y, 2.5, 3, x, y);
          events.dugPixels += trem.dugCount;
          events.damagedPixels += trem.damagedCount;
          events.crystalsBroken += trem.crystalsBroken;
          particles.spawn(x, y, 255, 168, 78, 5, 18, 0.45, 1.3);
        }
      }
    } else if (!silentDig && res.damagedCount > 0 && Math.random() < 0.35) {
      particles.spawn(x, y, 255, 190, 90, 1, 10, 0.35, 1.0);
    }
  }

  /** Alternative Worker Evolution (50 SP — Ant Rider): seeks a nearby allied ant, mounts it, and boosts ALL its attributes & evolution by +25%! */
  private updateWorkerRider(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    hostMap: Map<number, Ant>,
    claimedHosts: Set<number>,
    rushMult: number
  ): boolean {
    if (ant.ridingAntId !== undefined) {
      const host = hostMap.get(ant.ridingAntId);
      if (host && host.age < host.maxAge) {
        ant.x = host.x - Math.cos(host.angle) * 0.65;
        ant.y = host.y - Math.sin(host.angle) * 0.65;
        ant.angle = host.angle;
        ant.legPhase = host.legPhase;
        ant.age = Math.max(0, ant.age - dt * 0.25); // Mounted riders endure slightly longer on their host
        host.riderBuffed = true;
        return true;
      }
      ant.ridingAntId = undefined;
    }

    // Look for the nearest un-ridden host ant within 110px!
    let bestHost: Ant | null = null;
    let bestDistSq = 110 * 110;
    for (const host of hostMap.values()) {
      if (claimedHosts.has(host.id) || host.age >= host.maxAge) continue;
      const dx = host.x - ant.x;
      const dy = host.y - ant.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestHost = host;
      }
    }
    if (!bestHost) return false;

    if (bestDistSq <= 4.6 * 4.6) {
      ant.ridingAntId = bestHost.id;
      bestHost.riderBuffed = true;
      claimedHosts.add(bestHost.id);
      ant.x = bestHost.x;
      ant.y = bestHost.y;
      ant.angle = bestHost.angle;
      particles.spawn(bestHost.x, bestHost.y, 125, 255, 165, 8, 20, 0.65, 1.5);
      particles.spawn(bestHost.x, bestHost.y, 255, 232, 110, 5, 16, 0.55, 1.3);
      return true;
    }

    // Dash smoothly toward the target ally if the path ahead is passable!
    const toHost = Math.atan2(bestHost.y - ant.y, bestHost.x - ant.x);
    const speed = ANT_TYPES.worker.baseSpeed * stats.worker.speedMult * stats.tunnelSpeedMult * rushMult * 1.45;
    const nx = ant.x + Math.cos(toHost) * speed * dt;
    const ny = ant.y + Math.sin(toHost) * speed * dt;
    if (world.canAntStep(ant.x, ant.y, nx, ny)) {
      ant.x = nx;
      ant.y = ny;
      ant.angle = toHost;
      ant.legPhase += dt * speed * 1.5;
      return true;
    }
    // Otherwise steer toward the ally and let normal worker digging tunnel through!
    ant.angle = toHost;
    return false;
  }

  /** Bloodhound ("Ищейка"): tracks Sugar with a glowing lingering golden trajectory ribbon & strong tunneling bite! */
  private updateCompass(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.compass;
    const auraSpd = ant.queenBuffed ? (stats.queen.auraSpeedMult || 1.35) : 1;
    const auraDmg = ant.queenBuffed ? (stats.queen.auraDmgBonus || 1) : 0;
    const rMult = ant.riderBuffed ? 1.25 : 1;
    const speed = cfg.baseSpeed * stats.globalSpeedMult * auraSpd * rushMult * rMult;
    const biteInterval = cfg.baseBiteInterval / (stats.globalSpeedMult * auraSpd * rushMult * rMult);

    if (ant.turnTimer <= 0) {
      const toSugar = Math.atan2(world.sugarY - ant.y, world.sugarX - ant.x);
      // Gentle natural sniff wobble ±0.22 rad while clearly indicating the direction of Sugar!
      const jitter = (Math.random() - 0.5) * 0.44;
      ant.fixedAngle = toSugar + jitter;
      ant.turnTimer = 0.4 + Math.random() * 0.3;
    }

    // Smoothly turn toward sugar bearing
    let diff = ant.fixedAngle - ant.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ant.angle += diff * Math.min(1, dt * 6.5);

    const probeX = ant.x + Math.cos(ant.angle) * 1.5;
    const probeY = ant.y + Math.sin(ant.angle) * 1.5;
    const ix = Math.round(probeX);
    const iy = Math.round(probeY);

    if (!world.inBounds(ix, iy)) return;

    const ahead = world.getCell(ix, iy);
    const blockedWall = ahead === CellType.HiddenArt || !world.isInsidePlayable(ix, iy);
    if (ahead === CellType.Empty && !blockedWall) {
      const nx = ant.x + Math.cos(ant.angle) * speed * dt;
      const ny = ant.y + Math.sin(ant.angle) * speed * dt;
      if (world.canAntStep(ant.x, ant.y, nx, ny)) {
        ant.x = nx;
        ant.y = ny;
        ant.legPhase += dt * speed * 1.4;
      } else {
        const slideDir = ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
        ant.wallSlideDir = slideDir;
        ant.angle += slideDir * 0.85;
        ant.fixedAngle = ant.angle;
        ant.turnTimer = 0.6;
      }
    } else if (blockedWall) {
      if (ahead === CellType.HiddenArt) {
        const res = world.dig(ix, iy, cfg.baseRadius, 1, ant.x, ant.y);
        this.applyDigEvents(res, ix, iy, cfg.rgb, world, particles, events);
      }
      const slideDir = ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
      ant.wallSlideDir = slideDir;
      ant.angle += slideDir * 0.85;
      ant.fixedAngle = ant.angle;
      ant.turnTimer = 0.65;
    } else {
      ant.legPhase += dt * 5.2;
      if (ant.biteTimer <= 0) {
        ant.biteTimer = biteInterval;
        ant.biteFlash = 1;
        const dmg = Math.round(this.computeDamage(cfg.baseDamage + auraDmg, ahead, stats) * rMult);
        const res = world.dig(probeX, probeY, cfg.baseRadius, dmg, ant.x, ant.y);
        this.applyDigEvents(res, probeX, probeY, cfg.rgb, world, particles, events, false, 'compass');
      }
    }
  }

  /** Helper: tests whether moving along `angle` hits HiddenArt or leaves interiorMask within `dist` px */
  private hitsArtAlong(world: World, x: number, y: number, angle: number, dist: number): boolean {
    const steps = Math.max(1, Math.ceil(dist / 1.2));
    for (let s = 1; s <= steps; s++) {
      const d = (dist * s) / steps;
      const px = Math.round(x + Math.cos(angle) * d);
      const py = Math.round(y + Math.sin(angle) * d);
      if (!world.inBounds(px, py) || world.getCell(px, py) === CellType.HiddenArt || !world.isInsidePlayable(px, py)) {
        return true;
      }
    }
    return false;
  }

  private updateWorkerOrBrood(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    beacon: PheromoneBeacon | null,
    rushMult: number
  ) {
    const isWorker = ant.type === 'worker';
    const isEvolved = isWorker && stats.worker.evolved;
    const cfg = ANT_TYPES[ant.type];
    const auraSpd = ant.queenBuffed ? (stats.queen.auraSpeedMult || 1.35) : 1;
    const surgeSpd = ant.phaseSurgeTimer && ant.phaseSurgeTimer > 0 ? (stats.phantom?.riftEvolved ? 1.3 : 1.2) : 1;
    const auraDmg = ant.queenBuffed ? (stats.queen.auraDmgBonus || 1) : 0;
    const inBeaconSurge = Boolean(beacon && stats.beaconSurge && Math.hypot(ant.x - beacon.x, ant.y - beacon.y) <= 20);
    const tapSpd = ant.tapBoostTimer && ant.tapBoostTimer > 0 ? 1.45 : 1;
    const accelSpd = ant.outpostAccel ? 1.45 : 1;
    const baseSpdMult = (isWorker ? stats.worker.speedMult : stats.globalSpeedMult) * auraSpd * surgeSpd * rushMult * tapSpd * accelSpd * (!isWorker && ant.riderBuffed ? 1.25 : 1);
    const masterpieceSprint =
      world.stats.totalBreakable > 0 && world.stats.dugBreakable / world.stats.totalBreakable >= 0.92
        ? 1.12
        : 1.0;
    const tunnelSpd = stats.tunnelSpeedMult * masterpieceSprint * (beacon ? stats.beaconTunnelSpeedMult : 1);
    const speed = cfg.baseSpeed * meditativeMoveMult(baseSpdMult * tunnelSpd);
    const biteInterval = cfg.baseBiteInterval / (baseSpdMult * (inBeaconSurge ? 1.25 : 1));
    const rawDmg = Math.round((cfg.baseDamage + (isWorker ? stats.worker.dmgBonus : stats.queen.broodDmgBonus) + auraDmg) * (!isWorker && ant.riderBuffed ? 1.25 : 1));
    const digRadius = (isEvolved ? cfg.baseRadius + 0.35 : cfg.baseRadius) * (stats.doctrineRadiusMult || 1);

    // Evolved Workers deal tiny chip damage to awake parasites; un-evolved Workers & Brood are pure food (0 dmg)!
    if (isEvolved && ant.biteTimer <= 0 && world.parasites.length > 0) {
      for (let pi = 0; pi < world.parasites.length; pi++) {
        const p = world.parasites[pi];
        if (p.dead || !p.awake) continue;
        if ((p.x - ant.x) * (p.x - ant.x) + (p.y - ant.y) * (p.y - ant.y) <= 7.0 * 7.0) {
          this.damageParasite(pi, 1, world, particles, events, 'worker', stats);
          ant.biteTimer = biteInterval;
          ant.biteFlash = 1;
          break;
        }
      }
    }

    if (ant.wallSlideTimer && ant.wallSlideTimer > 0) {
      ant.wallSlideTimer = Math.max(0, ant.wallSlideTimer - dt);
    }

    if (ant.turnTimer <= 0) {
      const sliding = (ant.wallSlideTimer || 0) > 0;
      const cleanupChance = !beacon ? world.getCleanupSteerChance() : 0;
      const cleanupActive = cleanupChance > 0;
      if (beacon) {
        const distB = Math.hypot(beacon.x - ant.x, beacon.y - ant.y);
        if (distB > 11) {
          // SMART BFS FLOW-FIELD STEERING: smoothly routes AROUND complex HiddenArt walls instead of sticking!
          const flowAng = world.sampleBeaconAngle(ant.x, ant.y);
          if (flowAng !== null) {
            ant.wallSlideTimer = 0;
            let diff = flowAng - ant.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ant.angle += diff * 0.72 + (Math.random() - 0.5) * (isWorker ? 0.36 : 0.5);
          } else {
            const toBeacon = Math.atan2(beacon.y - ant.y, beacon.x - ant.x);
            let diff = toBeacon - ant.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ant.angle += diff * 0.55 + (Math.random() - 0.5) * 0.55;
          }
        } else {
          // Arrived inside the beacon zone — scatter naturally & dig all around it!
          ant.angle += (Math.random() - 0.5) * 1.35;
        }
        ant.turnTimer = (isWorker ? 0.36 : 0.28) + Math.random() * 0.32;
      } else if (sliding) {
        if (cleanupActive && (ant.wallSlideTimer || 0) < 0.95) {
          const target = world.getCleanupTarget(ant.x, ant.y);
          if (target) {
            const toTarget = Math.atan2(target.y - ant.y, target.x - ant.x);
            if (!this.hitsArtAlong(world, ant.x, ant.y, toTarget, 5.0)) {
              ant.wallSlideTimer = 0;
              ant.angle = toTarget + (Math.random() - 0.5) * 0.42;
            } else {
              ant.angle += (Math.random() - 0.5) * 0.28;
            }
          } else {
            ant.angle += (Math.random() - 0.5) * 0.35;
          }
        } else {
          ant.angle += (Math.random() - 0.5) * 0.35;
        }
        ant.turnTimer = 0.28 + Math.random() * 0.25;
      } else if (cleanupActive && Math.random() < cleanupChance) {
        // Hidden >= 90% cleanup steering: ants purposefully seek remaining blocks instead of wandering randomly!
        const target = world.getCleanupTarget(ant.x, ant.y);
        if (target) {
          const dxT = target.x - ant.x;
          const dyT = target.y - ant.y;
          const distT = Math.hypot(dxT, dyT);
          const toTarget = Math.atan2(dyT, dxT);
          if (distT > 2.5 && this.hitsArtAlong(world, ant.x, ant.y, toTarget, 4.0)) {
            const leftA = toTarget - Math.PI * 0.48;
            const rightA = toTarget + Math.PI * 0.48;
            const leftBlocked = this.hitsArtAlong(world, ant.x, ant.y, leftA, 4.0);
            const rightBlocked = this.hitsArtAlong(world, ant.x, ant.y, rightA, 4.0);
            const dir =
              !leftBlocked && rightBlocked
                ? -1
                : leftBlocked && !rightBlocked
                  ? 1
                  : ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
            ant.wallSlideDir = dir;
            ant.wallSlideTimer = 1.2 + Math.random() * 0.45;
            ant.angle = toTarget + dir * (Math.PI * 0.48);
          } else {
            let diff = toTarget - ant.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ant.angle += diff * 0.62 + (Math.random() - 0.5) * (isWorker ? 0.44 : 0.6);
          }
          ant.turnTimer = (isWorker ? 0.46 : 0.32) + Math.random() * 0.42;
        } else {
          ant.angle += (Math.random() - 0.5) * (isWorker ? 1.05 : 1.5);
          ant.turnTimer = (isWorker ? 0.65 : 0.35) + Math.random() * 0.7;
        }
      } else {
        ant.angle += (Math.random() - 0.5) * (isWorker ? 1.05 : 1.5);
        ant.turnTimer = (isWorker ? 0.65 : 0.35) + Math.random() * 0.7;
      }
    }

    const lookDist = 1.35;
    const probeX = ant.x + Math.cos(ant.angle) * lookDist;
    const probeY = ant.y + Math.sin(ant.angle) * lookDist;
    const ix = Math.round(probeX);
    const iy = Math.round(probeY);

    if (!world.inBounds(ix, iy)) {
      const dir = ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
      ant.wallSlideDir = dir;
      ant.wallSlideTimer = 1.4;
      ant.angle += dir * (Math.PI * 0.65);
      return;
    }

    const ahead = world.getCell(ix, iy);
    const nx = ant.x + Math.cos(ant.angle) * speed * dt;
    const ny = ant.y + Math.sin(ant.angle) * speed * dt;
    const hitBarrier = ahead === CellType.HiddenArt || !world.isInsidePlayable(ix, iy);

    if (ahead === CellType.Empty && !hitBarrier && world.canAntStep(ant.x, ant.y, nx, ny)) {
      ant.x = nx;
      ant.y = ny;
      ant.legPhase += dt * speed * 1.45;
    } else if (hitBarrier || ahead === CellType.Empty) {
      if (ahead === CellType.HiddenArt) {
        const res = world.dig(ix, iy, digRadius, 1, ant.x, ant.y);
        this.applyDigEvents(res, ix, iy, cfg.rgb, world, particles, events);
      }

      // Smart wall-following obstacle avoidance: keep sliding consistently along the curve without getting stuck!
      const alreadySliding = (ant.wallSlideTimer || 0) > 0.25;
      let dir = ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
      if (!alreadySliding) {
        const leftAng = ant.angle - Math.PI * 0.5;
        const rightAng = ant.angle + Math.PI * 0.5;
        const leftBlocked = this.hitsArtAlong(world, ant.x, ant.y, leftAng, 3.5);
        const rightBlocked = this.hitsArtAlong(world, ant.x, ant.y, rightAng, 3.5);
        if (!leftBlocked && rightBlocked) {
          dir = -1;
        } else if (leftBlocked && !rightBlocked) {
          dir = 1;
        } else if (beacon) {
          const toB = Math.atan2(beacon.y - ant.y, beacon.x - ant.x);
          const lScore = Math.cos(leftAng - toB);
          const rScore = Math.cos(rightAng - toB);
          dir = rScore >= lScore ? 1 : -1;
        } else if (world.isEndgameCleanup() && Math.random() < world.getCleanupSteerChance()) {
          const tgt = world.getCleanupTarget(ant.x, ant.y);
          if (tgt) {
            const toT = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
            if (!this.hitsArtAlong(world, ant.x, ant.y, toT, 4.0)) {
              ant.wallSlideTimer = 0;
              ant.angle = toT + (Math.random() - 0.5) * 0.26;
              ant.turnTimer = 0.36;
              return;
            }
            dir = Math.cos(rightAng - toT) >= Math.cos(leftAng - toT) ? 1 : -1;
          }
        }
        ant.wallSlideDir = dir;
      }
      ant.wallSlideTimer = 1.9 + Math.random() * 0.65;
      ant.angle += dir * (alreadySliding ? 0.62 : Math.PI * 0.48 + Math.random() * 0.16);
      ant.turnTimer = 0.32;
    } else {
      ant.legPhase += dt * 4.5;
      if (ant.biteTimer <= 0) {
        ant.biteTimer = biteInterval;
        ant.biteFlash = 1;
        const dmg = this.computeDamage(rawDmg, ahead, stats, ant, beacon);
        const res = world.dig(probeX, probeY, digRadius, dmg, ant.x, ant.y);
        this.applyDigEvents(res, probeX, probeY, isEvolved ? [125, 255, 170] : cfg.rgb, world, particles, events, false, ant.type);

        // Worker Evolution Capstone (10 SP, rebalanced): 15% chance Emerald Seismic Micro-Pulse!
        if (isEvolved && Math.random() < 0.15) {
          const pulseRes = world.dig(probeX, probeY, 2.2, 1, ant.x, ant.y);
          this.applyDigEvents(pulseRes, probeX, probeY, [255, 232, 120], world, particles, events, false, ant.type);
          particles.spawn(probeX, probeY, 95, 255, 175, 4, 18, 0.5, 1.4);
        }
      }
    }
  }

  private updateScout(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    beacon: PheromoneBeacon | null,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.scout;
    const auraSpd = ant.queenBuffed ? (stats.queen.auraSpeedMult || 1.35) : 1;
    const surgeSpd = ant.phaseSurgeTimer && ant.phaseSurgeTimer > 0 ? (stats.phantom?.riftEvolved ? 1.3 : 1.2) : 1;
    const auraDmg = ant.queenBuffed ? (stats.queen.auraDmgBonus || 1) : 0;
    const rMult = ant.riderBuffed ? 1.25 : 1;
    if (stats.scout.plasmaEvolved && ant.plasmaTimer && ant.plasmaTimer > 0) {
      ant.plasmaTimer -= dt;
      if (ant.plasmaTimer <= 0) {
        ant.plasmaTimer = 0;
        ant.plasmaStacks = 0;
      }
    }
    const plasmaMult = stats.scout.plasmaEvolved ? 1 + (ant.plasmaStacks || 0) * 0.35 : 1;
    const masterpieceSprint =
      world.stats.totalBreakable > 0 && world.stats.dugBreakable / world.stats.totalBreakable >= 0.92
        ? 1.12
        : 1.0;
    const speed = cfg.baseSpeed * meditativeMoveMult(stats.scout.speedMult * stats.tunnelSpeedMult * masterpieceSprint * auraSpd * surgeSpd * rushMult * rMult, 1.32, 1.78);
    const rawDmg = Math.round((cfg.baseDamage + stats.scout.dmgBonus + auraDmg) * rMult * plasmaMult);

    // Scout attacks & poisons nearby awake Subterranean Parasites!
    if (ant.biteTimer <= 0 && world.parasites.length > 0) {
      for (let pi = 0; pi < world.parasites.length; pi++) {
        const p = world.parasites[pi];
        if (p.dead || !p.awake) continue;
        if ((p.x - ant.x) * (p.x - ant.x) + (p.y - ant.y) * (p.y - ant.y) <= 7.5 * 7.5) {
          ant.biteTimer = cfg.baseBiteInterval * 2.2;
          ant.biteFlash = 1;
          this.damageParasite(pi, rawDmg * 2.2, world, particles, events, 'scout', stats);
          const pDps = (3.5 + stats.scout.poisonRank * 2.6) * stats.venomMult;
          p.poisonDps = Math.max(p.poisonDps, pDps);
          p.poisonTimer = Math.max(p.poisonTimer, 6.0);
          particles.spawn(p.x, p.y, 130, 255, 95, 6, 18, 0.55, 1.4);
          break;
        }
      }
    }

    const totalDist = speed * dt;
    // Fine 0.5px micro-stepping guarantees high-speed Scouts NEVER tunnel across 1px HiddenArt walls!
    const steps = Math.max(1, Math.ceil(totalDist / 0.5));
    const stepDist = totalDist / steps;

    for (let s = 0; s < steps; s++) {
      const nx = ant.x + Math.cos(ant.angle) * stepDist;
      const ny = ant.y + Math.sin(ant.angle) * stepDist;
      const ix = Math.round(nx);
      const iy = Math.round(ny);

      if (!world.inBounds(ix, iy)) {
        if (ix < 1 || ix >= world.width - 1) ant.angle = Math.PI - ant.angle;
        if (iy < 1 || iy >= world.height - 1) ant.angle = -ant.angle;
        ant.angle += (Math.random() - 0.5) * 0.2;
        break;
      }

      if (world.canAntStep(ant.x, ant.y, nx, ny)) {
        ant.x = nx;
        ant.y = ny;
      } else {
        const preBounceAngle = ant.angle;
        const cell = world.getCell(ix, iy);
        if (ant.biteTimer <= 0 && cell !== CellType.Empty && (cell === CellType.HiddenArt || world.isInsidePlayable(ix, iy))) {
          ant.biteTimer = cfg.baseBiteInterval;
          ant.biteFlash = 1;
          const dmg = this.computeDamage(rawDmg, cell, stats, ant, beacon);
          const res = world.dig(ix, iy, cfg.baseRadius * (stats.doctrineRadiusMult || 1), dmg, ant.x, ant.y);
          this.applyDigEvents(res, ix, iy, cfg.rgb, world, particles, events, false, 'scout');

          // Ant Rider unique perk on Scout: double ricochet shockwave chipping adjacent rock!
          if (ant.riderBuffed && cell !== CellType.HiddenArt && cell !== CellType.Sugar) {
            const shockDmg = Math.max(1, Math.round(dmg * 0.65));
            const sRes = world.dig(ix, iy, cfg.baseRadius + 1.4, shockDmg, ant.x, ant.y);
            this.applyDigEvents(sRes, ix, iy, [130, 255, 220], world, particles, events, false, 'scout');
            particles.spawn(ix, iy, 120, 255, 225, 4, 20, 0.38, 1.2);
          }

          // Scout Skill: "Ядовитый рикошет" — applies lingering acid corrosion on ricochet!
          if (stats.scout.poisonRank > 0 && cell !== CellType.HiddenArt && cell !== CellType.Sugar) {
            const dps = [0, 1.3, 2.3, 3.5][Math.min(3, stats.scout.poisonRank)] * stats.venomMult;
            const pRad = 1.6 + stats.scout.poisonRank * 0.45;
            const pDur = 4.5 + (stats.scout.mastery ? 2.0 : 0);
            world.applyPoison(ix, iy, pRad, dps, pDur, ant.x, ant.y);
            particles.spawn(ix, iy, 125, 255, 95, 4, 18, 0.65, 1.4);
          }
        }

        // Scout Alt-Evolution ("Плазменный рикошет"): build Plasma stacks on bounce & fire piercing Plasma Beam every 3rd bounce!
        if (stats.scout.plasmaEvolved) {
          const nextStacks = Math.min(6, (ant.plasmaStacks || 0) + 1);
          ant.plasmaStacks = nextStacks;
          ant.plasmaTimer = 3.5;
          particles.spawn(ix, iy, 95, 240, 255, 3, 18, 0.35, 1.15);
          if (nextStacks === 3 || nextStacks === 6) {
            const beamDmg = Math.max(2, Math.round(rawDmg * 1.35 * stats.globalDmgMult));
            const stepDists = [1.5, 2.8, 4.1];
            for (let k = 0; k < stepDists.length; k++) {
              const bx = Math.round(ix + Math.cos(preBounceAngle) * stepDists[k] * rMult);
              const by = Math.round(iy + Math.sin(preBounceAngle) * stepDists[k] * rMult);
              if (!world.inBounds(bx, by) || !world.isInsidePlayable(bx, by)) break;
              const bCell = world.getCell(bx, by);
              if (bCell === CellType.HiddenArt || world.hasArtBetween(ant.x, ant.y, bx, by)) break;
              const bRes = world.dig(bx, by, 1.45 * rMult, beamDmg, ant.x, ant.y);
              this.applyDigEvents(bRes, bx, by, [110, 245, 255], world, particles, events, false, 'scout');
              if (bCell !== CellType.Sugar) {
                world.applyPoison(bx, by, 1.8 * rMult, (2.4 + stats.scout.poisonRank * 0.8) * stats.venomMult, 2.5, ant.x, ant.y);
              }
              particles.spawn(bx, by, 95, 248, 255, 4, 22, 0.45, 1.3);
              particles.spawn(bx, by, 245, 92, 255, 3, 18, 0.42, 1.15);
              for (let pi = 0; pi < world.parasites.length; pi++) {
                const p = world.parasites[pi];
                if (p.dead || !p.awake) continue;
                if ((p.x - bx) * (p.x - bx) + (p.y - by) * (p.y - by) <= 5.5 * 5.5) {
                  this.damageParasite(pi, beamDmg * 1.6, world, particles, events, 'scout', stats);
                }
              }
            }
            if (nextStacks === 6) {
              // Keep high charge but allow subsequent 3-bounce plasma beams via cycle 4->5->6!
              ant.plasmaStacks = 4;
            }
          }
        }

        const solidX = !world.canAntStep(ant.x, ant.y, nx, ant.y);
        const solidY = !world.canAntStep(ant.x, ant.y, ant.x, ny);
        let steeredCleanup = false;
        if (
          (cell === CellType.HiddenArt || !world.isInsidePlayable(ix, iy)) &&
          world.isEndgameCleanup() &&
          Math.random() < world.getCleanupSteerChance()
        ) {
          const tgt = world.getCleanupTarget(ant.x, ant.y);
          if (tgt) {
            const toT = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
            if (!this.hitsArtAlong(world, ant.x, ant.y, toT, 3.2)) {
              ant.angle = toT + (Math.random() - 0.5) * 0.24;
              steeredCleanup = true;
            }
          }
        }
        if (!steeredCleanup) {
          if (solidX && !solidY) {
            ant.angle = Math.PI - ant.angle;
          } else if (solidY && !solidX) {
            ant.angle = -ant.angle;
          } else {
            ant.angle += Math.PI;
          }
          ant.angle += (Math.random() - 0.5) * 0.28;
        }
        break;
      }
    }

    ant.legPhase += dt * speed * 1.1;

    // Scout Evolution (20 SP — Acid Volley): colliding with ANY allied ant (including Queen Brood!)
    // fires 3-4 homing Acid Globules straight across open space onto nearby rock blocks or awake parasites!
    if (stats.scout.evolved && (ant.evoCooldown || 0) <= 0) {
      const hitDistSq = 4.5 * 4.5;
      const scx = (ant.x | 0) >> 4;
      const scy = (ant.y | 0) >> 4;
      let collidedOther: Ant | null = null;
      for (let oy = -1; oy <= 1 && !collidedOther; oy++) {
        const rowShift = (scy + oy) << 12;
        for (let ox = -1; ox <= 1 && !collidedOther; ox++) {
          const bucket = this.spatialGrid.get(rowShift | ((scx + ox) & 0xfff));
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) {
            const other = bucket[j];
            if (other === ant || other.age >= other.maxAge) continue;
            const dx = other.x - ant.x;
            const dy = other.y - ant.y;
            if (dx * dx + dy * dy <= hitDistSq) {
              collidedOther = other;
              break;
            }
          }
        }
      }
      if (collidedOther) {
        const other = collidedOther;
        const blastDmg = Math.round((2 + stats.scout.dmgBonus + (stats.globalDmgBonus || 0)) * rMult);
        const poisonDps = (2.8 + stats.scout.poisonRank * 1.1) * stats.venomMult * rMult;
        // Immediate close-range splash
        const blastRes = world.dig(ant.x, ant.y, 4.0 * rMult, blastDmg, ant.x, ant.y);
        this.applyDigEvents(blastRes, ant.x, ant.y, [120, 255, 95], world, particles, events, false, 'scout');
        world.applyPoison(ant.x, ant.y, 4.6 * rMult, poisonDps, 4.5, ant.x, ant.y);

        // Launch 3-4 (+1 if Rider-boosted!) homing Acid Globules toward nearest breakable rock blocks OR awake parasites!
        const globCount = (other.type === 'brood' ? 4 : 3) + (ant.riderBuffed ? 1 : 0);
        const targets: { x: number; y: number; parasiteId?: number }[] = [];
        for (let pi = 0; pi < world.parasites.length && targets.length < globCount; pi++) {
          const p = world.parasites[pi];
          if (p.dead || !p.awake) continue;
          if (Math.hypot(p.x - ant.x, p.y - ant.y) <= 44 && !world.hasArtBetween(ant.x, ant.y, p.x, p.y)) {
            targets.push({ x: p.x, y: p.y, parasiteId: p.id });
          }
        }
        if (targets.length < globCount) {
          const rockTargets = world.findNearestBreakables(ant.x, ant.y, 38, globCount - targets.length);
          for (const rt of rockTargets) targets.push(rt);
        }
        for (const tgt of targets) {
          const gdx = tgt.x - ant.x;
          const gdy = tgt.y - ant.y;
          const gDist = Math.max(1, Math.hypot(gdx, gdy));
          const gSpeed = 72;
          this.acidGlobules.push({
            x: ant.x,
            y: ant.y,
            tx: tgt.x,
            ty: tgt.y,
            vx: (gdx / gDist) * gSpeed,
            vy: (gdy / gDist) * gSpeed,
            life: gDist / gSpeed + 0.08,
            dmg: blastDmg,
            poisonDps,
            targetParasiteId: tgt.parasiteId
          });
        }

        particles.spawn(ant.x, ant.y, 130, 255, 92, 12, 26, 0.85, 1.7);
        particles.spawn(ant.x, ant.y, 65, 240, 175, 6, 20, 0.7, 1.35);
        events.poisonBlasts.push({ x: ant.x, y: ant.y });
        ant.evoCooldown = ant.riderBuffed ? 0.6 : 0.75;
      }
    }
  }

  /** Picks a smooth, non-oscillating deflection angle for a Warrior that hit HiddenArt, Sugar, or a corner pinch */
  private deflectWarrior(ant: Ant, world: World) {
    const dir = ant.wallSlideDir || (Math.random() < 0.5 ? 1 : -1);
    const offsets = [
      dir * Math.PI * 0.34,
      dir * Math.PI * 0.52,
      dir * Math.PI * 0.72,
      -dir * Math.PI * 0.34,
      -dir * Math.PI * 0.52,
      -dir * Math.PI * 0.72,
      dir * Math.PI * 0.92,
      Math.PI
    ];

    let bestAngle = ant.fixedAngle + dir * Math.PI * 0.52;
    let bestScore = -1e9;
    let cleanupAim: number | null = null;
    if (world.isEndgameCleanup() && Math.random() < world.getCleanupSteerChance()) {
      const tgt = world.getCleanupTarget(ant.x, ant.y);
      if (tgt) cleanupAim = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
    }

    for (let i = 0; i < offsets.length; i++) {
      const cand = ant.fixedAngle + offsets[i];
      const px = Math.round(ant.x + Math.cos(cand) * 1.7);
      const py = Math.round(ant.y + Math.sin(cand) * 1.7);
      if (!world.inBounds(px, py) || !world.isInsidePlayable(px, py)) continue;
      if (world.hasArtBetween(ant.x, ant.y, px, py)) continue;

      const c = world.getCell(px, py);
      if (c === CellType.HiddenArt || c === CellType.Sugar) continue;

      let score = 10 - i * 0.9; // Strongly prefer staying consistent with wallSlideDir & shallow glide!
      if (!this.hitsArtAlong(world, ant.x, ant.y, cand, 3.6)) {
        score += 12;
      } else if (!this.hitsArtAlong(world, ant.x, ant.y, cand, 2.2)) {
        score += 5;
      }
      if (c === CellType.Empty && world.canAntStep(ant.x, ant.y, ant.x + Math.cos(cand) * 1.1, ant.y + Math.sin(cand) * 1.1)) {
        score += 6;
      } else if (world.isTerrain(c)) {
        score += 4;
      }
      if (cleanupAim !== null) {
        score += Math.cos(cand - cleanupAim) * 11;
      }

      if (score > bestScore) {
        bestScore = score;
        bestAngle = cand;
        if (offsets[i] !== Math.PI) {
          ant.wallSlideDir = offsets[i] >= 0 ? 1 : -1;
        }
      }
    }

    ant.fixedAngle = bestAngle + (Math.random() - 0.5) * 0.1;
    ant.angle = ant.fixedAngle;
  }

  /** Warrior Evolution (20 SP — Wall-Splitter): on FIRST collision with an indestructible wall,
   *  releases 2 opposite-direction wall-hugging flankers (3× weaker than a Warrior) that curve around & carve the wall contour!
   *  When wall breakable blocks run out, they detach from the wall and weaken by another 2× (6× weaker total)! */
  private trySplitWarriorOnWall(
    ant: Ant,
    hitAngle: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats
  ) {
    if (!stats.warrior.evolved || ant.isWarriorClone || ant.hasSplitOnWall) return;
    ant.hasSplitOnWall = true;
    const cfg = ANT_TYPES.warrior;
    const dirs: (-1 | 1)[] = [-1, 1];
    for (const hugDir of dirs) {
      const tangentAngle = hitAngle + hugDir * (Math.PI * 0.5);
      const candX = ant.x + Math.cos(tangentAngle) * 1.6;
      const candY = ant.y + Math.sin(tangentAngle) * 1.6;
      const spawnPos = world.canAntStep(ant.x, ant.y, candX, candY)
        ? { x: candX, y: candY }
        : { x: ant.x, y: ant.y };
      this.pendingSpawns.push({
        id: this.nextId++,
        type: 'warrior',
        x: spawnPos.x,
        y: spawnPos.y,
        angle: tangentAngle,
        fixedAngle: tangentAngle,
        age: 0,
        maxAge: cfg.baseLifespan * stats.globalLifeMult * 0.78 * (ant.riderBuffed ? 1.25 : 1),
        biteTimer: 0,
        biteFlash: 0,
        turnTimer: 0.25,
        spawnTimer: 0,
        legPhase: Math.random() * Math.PI * 2,
        trailTimer: 0,
        fromQueen: true,
        isWarriorClone: true,
        parentWarriorId: ant.id,
        wallHugDir: hugDir,
        detachedFromWall: false,
        wallDryTimer: 0,
        riderBuffed: Boolean(ant.riderBuffed)
      });
    }
    particles.spawn(ant.x, ant.y, 130, 235, 255, 14, 24, 0.85, 1.7);
    particles.spawn(ant.x, ant.y, 255, 175, 85, 10, 20, 0.65, 1.4);
  }

  /** Helper: checks if there is a HiddenArt pixel near (x, y) within radius `r` */
  private hasNearbyArt(world: World, x: number, y: number, r: number): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (world.getCell(ix + dx, iy + dy) === CellType.HiddenArt) return true;
      }
    }
    return false;
  }

  /** Secret Phase Ant (Shop unlock, 2 currency): nibbles steadily & every 6s blinks through solid rock with quantum departure/arrival pulses! */
  private updatePhantom(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    beacon: PheromoneBeacon | null,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.phantom;
    const auraSpd = ant.queenBuffed ? (stats.queen.auraSpeedMult || 1.35) : 1;
    const auraDmg = ant.queenBuffed ? (stats.queen.auraDmgBonus || 1) : 0;
    const rMult = ant.riderBuffed ? 1.25 : 1;
    const spdMult = (stats.phantom ? stats.phantom.speedMult : stats.globalSpeedMult) * auraSpd * rushMult * rMult;
    const masterpieceSprint =
      world.stats.totalBreakable > 0 && world.stats.dugBreakable / world.stats.totalBreakable >= 0.92
        ? 1.12
        : 1.0;
    const speed = cfg.baseSpeed * meditativeMoveMult(spdMult * stats.tunnelSpeedMult * masterpieceSprint * (beacon ? stats.beaconTunnelSpeedMult : 1));
    const biteInterval = cfg.baseBiteInterval / spdMult;
    const rawDmg = Math.round((cfg.baseDamage + (stats.phantom ? stats.phantom.dmgBonus : 0) + auraDmg) * rMult);

    if (ant.turnTimer <= 0) {
      if (beacon) {
        const flowAng = world.sampleBeaconAngle(ant.x, ant.y);
        const toB = flowAng !== null ? flowAng : Math.atan2(beacon.y - ant.y, beacon.x - ant.x);
        let diff = toB - ant.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ant.angle += diff * 0.65 + (Math.random() - 0.5) * 0.4;
      } else if (world.isEndgameCleanup() && Math.random() < world.getCleanupSteerChance()) {
        const tgt = world.getCleanupTarget(ant.x, ant.y);
        if (tgt) {
          const toT = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
          let diff = toT - ant.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ant.angle += diff * 0.68 + (Math.random() - 0.5) * 0.35;
        } else {
          ant.angle += (Math.random() - 0.5) * 0.85;
        }
      } else {
        ant.angle += (Math.random() - 0.5) * 0.85;
      }
      ant.turnTimer = 0.55 + Math.random() * 0.5;
    }

    // Quantum Phase Blink: teleports 8-14px (or +60% further with Singularity Rift mutation!) strictly inside interiorMask!
    const blinkCd = (stats.phantom ? stats.phantom.blinkCdSec : 6.0) / rMult;
    const rangeMult = (stats.phantom?.blinkRangeMult || 1.0) * (ant.riderBuffed ? 1.15 : 1);
    const riftEvo = Boolean(stats.phantom?.riftEvolved);
    if ((ant.evoCooldown || 0) <= 0) {
      const angles = [ant.angle, ant.angle + 0.3, ant.angle - 0.3, ant.angle + 0.65, ant.angle - 0.65];
      let blinked = false;
      const maxD = Math.round(14 * rangeMult);
      const minD = Math.round(8 * rangeMult);
      for (let ai = 0; ai < angles.length && !blinked; ai++) {
        const testAng = angles[ai];
        for (let dist = maxD; dist >= minD; dist -= 2) {
          const tx = Math.round(ant.x + Math.cos(testAng) * dist);
          const ty = Math.round(ant.y + Math.sin(testAng) * dist);
          if (!world.inBounds(tx, ty) || !world.isInsidePlayable(tx, ty)) continue;
          const cell = world.getCell(tx, ty);
          if (cell === CellType.HiddenArt || cell === CellType.Sugar) continue;
          if (world.hasArtBetween(ant.x, ant.y, tx, ty)) continue;

          // Departure quantum rift pulse (with Singularity Rift, FULL blast explodes at BOTH departure AND arrival!)
          const pMastery = Boolean(stats.phantom?.mastery);
          const pMasteryDmgMult = pMastery ? 1.25 : 1.0;
          const pMasteryRadBonus = pMastery ? 1.2 : 0;
          const arrRad = ((riftEvo ? (stats.phantom?.riftBlastRadius || 4.5) : 2.7) + pMasteryRadBonus) * rMult;
          const arrDmg = Math.round((riftEvo ? (stats.phantom?.riftBlastDmg || 7) + auraDmg : 5 + auraDmg) * rMult * pMasteryDmgMult * (stats.globalDmgMult || 1));
          const depRad = riftEvo ? arrRad : (2.4 + pMasteryRadBonus) * rMult;
          const depDmg = riftEvo ? arrDmg : Math.round((3 + auraDmg) * rMult * pMasteryDmgMult * (stats.globalDmgMult || 1));
          const depRes = world.dig(ant.x, ant.y, depRad, depDmg, ant.x, ant.y);
          this.applyDigEvents(depRes, ant.x, ant.y, [110, 245, 255], world, particles, events, false, 'phantom');
          particles.spawn(ant.x, ant.y, 130, 225, 255, riftEvo ? 18 : 10, riftEvo ? 28 : 22, 0.85, 1.6);
          if (riftEvo) {
            particles.spawn(ant.x, ant.y, 195, 130, 255, 14, 24, 0.8, 1.5);
            for (let pi = 0; pi < world.parasites.length; pi++) {
              const p = world.parasites[pi];
              if (p.dead || !p.awake) continue;
              if (Math.hypot(p.x - ant.x, p.y - ant.y) <= depRad + 4.5) {
                this.damageParasite(pi, depDmg * 2.4, world, particles, events, 'phantom', stats);
              }
            }
          }

          // Arrival quantum rift pulse (Singularity Rift blasts wider & damages awake parasites!)
          const arrRes = world.dig(tx, ty, arrRad, arrDmg, tx, ty);
          this.applyDigEvents(arrRes, tx, ty, [185, 135, 255], world, particles, events, false, 'phantom');
          particles.spawn(tx, ty, 190, 130, 255, riftEvo ? 20 : 14, 28, 0.9, 1.7);
          particles.spawn(tx, ty, 110, 250, 255, riftEvo ? 16 : 10, 20, 0.7, 1.4);
          if (riftEvo) {
            for (let pi = 0; pi < world.parasites.length; pi++) {
              const p = world.parasites[pi];
              if (p.dead || !p.awake) continue;
              if (Math.hypot(p.x - tx, p.y - ty) <= arrRad + 4.5) {
                this.damageParasite(pi, arrDmg * 2.4, world, particles, events, 'phantom', stats);
              }
            }
          }

          // Move ant cleanly into the opened destination pocket (if arrival carved open or was Empty)
          const landing = world.findNearestEmpty(tx, ty, 2);
          if (landing && !world.hasArtBetween(ant.x, ant.y, landing.x, landing.y)) {
            ant.x = landing.x;
            ant.y = landing.y;
            ant.angle = testAng;
            ant.evoCooldown = blinkCd;
          } else {
            // Hard Obsidian absorbed part of the blink — shorter cooldown so next pulse breaks through!
            ant.evoCooldown = Math.max(2.6, blinkCd * 0.58);
          }
          events.phaseBlinks.push({ x: tx, y: ty });
          // Spawn a 5s Quantum Rift at arrival (Ant Rider on Phase Ant widens Rift by +40%!)
          this.quantumRifts.push({
            x: tx,
            y: ty,
            life: stats.riftDurationSec,
            maxLife: stats.riftDurationSec,
            radius: ant.riderBuffed ? 9.1 : 6.5
          });
          if (this.quantumRifts.length > 16) this.quantumRifts.shift();
          blinked = true;
          break;
        }
      }
      if (!blinked) {
        ant.evoCooldown = 2.0;
        ant.angle += (Math.random() < 0.5 ? 1 : -1) * Math.PI * 0.6;
      }
    }

    // Phase Ant Mutation (30 SP — "Quantum Sparks"): steady spark field around the ant (upgradeable via Spark Overload & Rider +25%!)
    if (stats.phantom?.evolved && (ant.sparkTimer || 0) <= 0) {
      ant.sparkTimer = 0.30 / rMult;
      const sparkR = (stats.phantom.sparkRadius || 5.4) * rMult;
      const sparkRSq = sparkR * sparkR;
      const rCeil = Math.ceil(sparkR);
      const ax = Math.round(ant.x);
      const ay = Math.round(ant.y);
      const targets: { x: number; y: number }[] = [];
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dx = -rCeil; dx <= rCeil; dx++) {
          if (dx * dx + dy * dy > sparkRSq) continue;
          const sx = ax + dx;
          const sy = ay + dy;
          if (!world.inBounds(sx, sy) || !world.isInsidePlayable(sx, sy)) continue;
          const c = world.getCell(sx, sy);
          if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar) continue;
          if (world.hasArtBetween(ant.x, ant.y, sx, sy)) continue;
          targets.push({ x: sx, y: sy });
        }
      }
      if (targets.length > 0) {
        const sparkMasteryMult = stats.phantom.mastery ? 1.25 : 1.0;
        const sparkDmg = Math.max(
          1,
          Math.round((2 + stats.phantom.dmgBonus + (stats.phantom.sparkDmgBonus || 0) + auraDmg) * 1.2 * sparkMasteryMult * rMult * (stats.globalDmgMult || 1))
        );
        const strikeCount = Math.min(ant.riderBuffed ? 9 : 7, targets.length);
        for (let k = 0; k < strikeCount; k++) {
          const pickIdx = Math.floor(Math.random() * targets.length);
          const hit = targets.splice(pickIdx, 1)[0];
          const sparkRes = world.dig(hit.x, hit.y, 0.9, sparkDmg, ant.x, ant.y);
          this.applyDigEvents(sparkRes, hit.x, hit.y, [115, 225, 245], world, particles, events, true, 'phantom');
          if (k < 2) {
            particles.spawn(hit.x, hit.y, 125, 238, 255, 1, 12, 0.28, 1.05);
          }
        }
      }
      // Evolved Phase Ant Quantum Sparks ALSO damage awake Subterranean Parasites (+20% boosted!)
      const pSparkDmg = (2 + stats.phantom.dmgBonus + (stats.phantom.sparkDmgBonus || 0) + auraDmg) * 1.4 * 1.2 * (stats.phantom.mastery ? 1.25 : 1.0);
      for (let pi = 0; pi < world.parasites.length; pi++) {
        const p = world.parasites[pi];
        if (p.dead || !p.awake) continue;
        if (Math.hypot(p.x - ant.x, p.y - ant.y) <= sparkR + 3.5) {
          this.damageParasite(pi, pSparkDmg, world, particles, events, 'phantom', stats);
          particles.spawn(p.x, p.y, 125, 238, 255, 3, 14, 0.35, 1.2);
        }
      }
    }

    const probeX = ant.x + Math.cos(ant.angle) * 1.4;
    const probeY = ant.y + Math.sin(ant.angle) * 1.4;
    const ix = Math.round(probeX);
    const iy = Math.round(probeY);
    if (!world.inBounds(ix, iy)) {
      ant.angle += Math.PI * 0.7;
      return;
    }

    const ahead = world.getCell(ix, iy);
    const nx = ant.x + Math.cos(ant.angle) * speed * dt;
    const ny = ant.y + Math.sin(ant.angle) * speed * dt;
    const hitBarrier = ahead === CellType.HiddenArt || !world.isInsidePlayable(ix, iy);

    if (ahead === CellType.Empty && !hitBarrier && world.canAntStep(ant.x, ant.y, nx, ny)) {
      ant.x = nx;
      ant.y = ny;
      ant.legPhase += dt * speed * 1.45;
    } else if (hitBarrier || ahead === CellType.Empty) {
      if (ahead === CellType.HiddenArt) {
        const res = world.dig(ix, iy, cfg.baseRadius, 1, ant.x, ant.y);
        this.applyDigEvents(res, ix, iy, cfg.rgb, world, particles, events);
      }
      ant.angle += (Math.random() < 0.5 ? 1 : -1) * (Math.PI * 0.52 + Math.random() * 0.25);
      ant.turnTimer = 0.35;
    } else {
      ant.legPhase += dt * 4.2;
      if (ant.biteTimer <= 0) {
        ant.biteTimer = biteInterval;
        ant.biteFlash = 1;
        const dmg = this.computeDamage(rawDmg, ahead, stats, ant, beacon);
        const res = world.dig(probeX, probeY, cfg.baseRadius, dmg, ant.x, ant.y);
        this.applyDigEvents(res, probeX, probeY, cfg.rgb, world, particles, events, false, 'phantom');
      }
    }
  }

  /** Exploding Beetle (Queen Evolution 5% spawn): darts forward and detonates on colliding with any diggable block! */
  private updateBeetle(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.beetle;
    const auraSpd = ant.queenBuffed ? 1.35 : 1;
    const speed = cfg.baseSpeed * stats.globalSpeedMult * auraSpd * rushMult;

    if (ant.turnTimer <= 0) {
      ant.angle += (Math.random() - 0.5) * 0.55;
      ant.turnTimer = 0.45 + Math.random() * 0.35;
    }

    const totalDist = speed * dt;
    const steps = Math.max(1, Math.ceil(totalDist / 0.75));
    const stepDist = totalDist / steps;

    for (let s = 0; s < steps; s++) {
      const nx = ant.x + Math.cos(ant.angle) * stepDist;
      const ny = ant.y + Math.sin(ant.angle) * stepDist;
      const ix = Math.round(nx);
      const iy = Math.round(ny);

      if (!world.inBounds(ix, iy)) {
        ant.angle += Math.PI * 0.75 + (Math.random() - 0.5) * 0.4;
        break;
      }

      if (world.canAntStep(ant.x, ant.y, nx, ny)) {
        ant.x = nx;
        ant.y = ny;
      } else {
        const cell = world.getCell(ix, iy);
        if (cell === CellType.HiddenArt || !world.isInsidePlayable(ix, iy)) {
          if (cell === CellType.HiddenArt) {
            const rev = world.dig(ix, iy, 1.4, 1, ant.x, ant.y);
            this.applyDigEvents(rev, ix, iy, cfg.rgb, world, particles, events);
          }
          ant.angle += (Math.random() < 0.5 ? 1 : -1) * (Math.PI * 0.58 + Math.random() * 0.3);
          break;
        }

        // Collided with a solid block -> DETONATE! (scaled by Volatile Hatchery & Rider +25%!)
        const rMult = ant.riderBuffed ? 1.25 : 1;
        const dmg = Math.round((cfg.baseDamage + stats.queen.broodDmgBonus * 2 + (stats.queen.beetleDmgBonus || 0) + (stats.globalDmgBonus || 0)) * rMult);
        const blastR = (cfg.baseRadius + (stats.queen.beetleRadiusBonus || 0)) * rMult;
        const blastRes = world.dig(ix, iy, blastR, dmg, ant.x, ant.y);
        this.applyDigEvents(blastRes, ix, iy, cfg.rgb, world, particles, events, false, 'beetle');
        particles.spawn(ix, iy, 255, 88, 44, 24, 42, 1.2, 2.2);
        particles.spawn(ix, iy, 255, 228, 118, 14, 30, 0.95, 1.7);
        events.beetleBlasts.push({ x: ix, y: iy });
        ant.age = ant.maxAge + 1;
        return;
      }
    }

    ant.legPhase += dt * speed * 1.5;
  }

  /** Warrior Alt-Evo ("Сейсмический молот"): PUNCHY 4–5px SIDEWAYS seismic shockwaves left & right perpendicular to march! */
  private fireSeismicHammer(
    ant: Ant,
    impactX: number,
    impactY: number,
    rawDmg: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    beacon: PheromoneBeacon | null,
    rMult: number
  ) {
    const cx = Math.round(impactX);
    const cy = Math.round(impactY);
    if (!world.inBounds(cx, cy) || !world.isInsidePlayable(cx, cy)) return;
    const cell = world.getCell(cx, cy);
    const baseDmg = this.computeDamage(rawDmg, cell, stats, ant, beacon);
    const docRad = stats.doctrineRadiusMult || 1;
    const waveDmg = Math.max(2, Math.round(baseDmg * 1.35 * (stats.alchemyMult || 1)));
    const sideReach = (5.2 + stats.warrior.radiusBonus * 0.55) * rMult * docRad;
    const carveRad = 1.85 * docRad;
    const perpBase = ant.fixedAngle + Math.PI * 0.5;

    events.seismicWaves.push({ x: cx, y: cy, angle: ant.fixedAngle, reach: sideReach });

    // Fire strictly sideways: LEFT (+90°) and RIGHT (-90°) relative to the Warrior's heading!
    for (const side of [-1, 1]) {
      const ang = perpBase + (side < 0 ? Math.PI : 0);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      for (let step = 1.4; step <= sideReach + 0.1; step += 1.35) {
        const sx = Math.round(cx + cos * step);
        const sy = Math.round(cy + sin * step);
        if (!world.inBounds(sx, sy) || !world.isInsidePlayable(sx, sy)) break;
        const sc = world.getCell(sx, sy);
        if (sc === CellType.HiddenArt || world.hasArtBetween(cx, cy, sx, sy)) break;
        const res = world.dig(sx, sy, carveRad, waveDmg, cx, cy);
        this.applyDigEvents(res, sx, sy, [255, 198, 72], world, particles, events, false, 'warrior');
        particles.spawn(sx, sy, 255, 212, 92, 3, 24, 0.48, 1.4);
      }
      particles.spawnShards(cx + cos * 3.2, cy + sin * 3.2, 255, 168, 62, 4, 28, 0.58, 1.85);
    }
  }

  private updateWarrior(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    beacon: PheromoneBeacon | null,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.warrior;
    const auraSpd = ant.queenBuffed ? (stats.queen.auraSpeedMult || 1.35) : 1;
    const auraDmg = ant.queenBuffed ? (stats.queen.auraDmgBonus || 1) : 0;
    const rMult = ant.riderBuffed ? 1.25 : 1;
    const tapSpd = ant.tapBoostTimer && ant.tapBoostTimer > 0 ? 1.4 : 1;
    const accelSpd = ant.outpostAccel ? 1.45 : 1;
    const spdMult = stats.warrior.speedMult * auraSpd * rushMult * rMult * tapSpd * accelSpd;
    const masterpieceSprint =
      world.stats.totalBreakable > 0 && world.stats.dugBreakable / world.stats.totalBreakable >= 0.92
        ? 1.12
        : 1.0;
    const speed = cfg.baseSpeed * meditativeMoveMult(spdMult * stats.tunnelSpeedMult * masterpieceSprint, 1.35, 1.85);
    const biteInterval = cfg.baseBiteInterval / spdMult;
    const isClone = Boolean(ant.isWarriorClone);
    const rawDmg = Math.round((cfg.baseDamage + stats.warrior.dmgBonus + auraDmg) * rMult);
    const radius = (isClone
      ? cfg.baseRadius * 0.72 + stats.warrior.radiusBonus * 0.4
      : cfg.baseRadius + stats.warrior.radiusBonus) * rMult * (stats.doctrineRadiusMult || 1);

    // Warriors actively battle awake Subterranean Parasites (~2 aimed Warriors kill a Level 4-7 parasite!)
    if (ant.biteTimer <= 0 && world.parasites.length > 0) {
      for (let pi = 0; pi < world.parasites.length; pi++) {
        const p = world.parasites[pi];
        if (p.dead || !p.awake) continue;
        if ((p.x - ant.x) * (p.x - ant.x) + (p.y - ant.y) * (p.y - ant.y) <= 8.0 * 8.0) {
          const strengthFactor = isClone ? 0.5 : 1;
          this.damageParasite(pi, rawDmg * 5.2 * strengthFactor, world, particles, events, 'warrior', stats);
          ant.biteTimer = biteInterval;
          ant.biteFlash = 1;
          particles.spawn(p.x, p.y, 255, 130, 65, 6, 20, 0.55, 1.5);
          if (!isClone && stats.warrior.seismicEvolved) {
            ant.seismicCount = (ant.seismicCount || 0) + 1;
            if (ant.seismicCount >= 2) {
              ant.seismicCount = 0;
              this.fireSeismicHammer(ant, p.x, p.y, rawDmg, world, particles, stats, events, beacon, rMult);
            }
          }
          break;
        }
      }
    }

    // Evolved Warrior Wall-Hugging Flanker AI: follows HiddenArt contours until blocks run out, then detaches at half strength!
    if (isClone && !ant.detachedFromWall) {
      ant.wallDryTimer = (ant.wallDryTimer || 0) + dt;
      if (ant.wallDryTimer >= 1.8) {
        // Wall stretch has no more breakable blocks -> detach from wall and weaken by another 2×!
        const hugDir = ant.wallHugDir || 1;
        ant.detachedFromWall = true;
        ant.fixedAngle += hugDir * (Math.PI * 0.45);
        ant.angle = ant.fixedAngle;
      } else if (ant.turnTimer <= 0) {
        const hugDir = ant.wallHugDir || 1;
        const wallSide = -hugDir; // direction pointing INTO the wall we are hugging
        const hasWall = this.hasNearbyArt(world, ant.x, ant.y, 3);
        if (!hasWall) {
          // Gently curve back toward the wall contour to hug around outer corners!
          ant.fixedAngle += wallSide * 0.48;
        } else if (this.hitsArtAlong(world, ant.x, ant.y, ant.fixedAngle, 2.2)) {
          // Wall curves inward right ahead -> hug smoothly around inner bend
          ant.fixedAngle += hugDir * 0.42;
        }
        ant.turnTimer = 0.22;
      }
    } else if (isClone && ant.detachedFromWall && ant.turnTimer <= 0) {
      ant.fixedAngle += (Math.random() - 0.5) * 0.8;
      ant.turnTimer = 0.7 + Math.random() * 0.5;
    }

    ant.angle = ant.fixedAngle;

    const probeDist = 1.7;
    const probeX = ant.x + Math.cos(ant.angle) * probeDist;
    const probeY = ant.y + Math.sin(ant.angle) * probeDist;
    const ix = Math.round(probeX);
    const iy = Math.round(probeY);

    if (!world.inBounds(ix, iy)) {
      const hitAngle = ant.fixedAngle;
      this.deflectWarrior(ant, world);
      this.trySplitWarriorOnWall(ant, hitAngle, world, particles, stats);
      return;
    }

    const ahead = world.getCell(ix, iy);
    const nx = ant.x + Math.cos(ant.angle) * speed * dt;
    const ny = ant.y + Math.sin(ant.angle) * speed * dt;
    const hitIndestructible =
      ahead === CellType.HiddenArt ||
      !world.isInsidePlayable(ix, iy) ||
      world.hasArtBetween(ant.x, ant.y, ix, iy);
    const blockedByArt = hitIndestructible || ahead === CellType.Sugar;

    if (ahead === CellType.Empty && !blockedByArt && world.canAntStep(ant.x, ant.y, nx, ny)) {
      ant.x = nx;
      ant.y = ny;
      ant.legPhase += dt * speed * 1.45;
    } else if (blockedByArt || ahead === CellType.Empty) {
      if (ahead === CellType.HiddenArt || ahead === CellType.Sugar) {
        const res = world.dig(ix, iy, radius, 1, ant.x, ant.y);
        this.applyDigEvents(res, ix, iy, cfg.rgb, world, particles, events);
      }
      const hitAngle = ant.fixedAngle;
      if (isClone && !ant.detachedFromWall) {
        // Wall-hugging flanker glides strictly in its assigned contour direction!
        ant.fixedAngle += (ant.wallHugDir || 1) * 0.55;
        ant.angle = ant.fixedAngle;
      } else {
        this.deflectWarrior(ant, world);
      }
      if (hitIndestructible) {
        this.trySplitWarriorOnWall(ant, hitAngle, world, particles, stats);
      }
    } else {
      ant.legPhase += dt * 3.8;
      if (ant.biteTimer <= 0) {
        const fullDmg = this.computeDamage(rawDmg, ahead, stats, ant, beacon);
        // Warrior Flankers are ALWAYS 2× weaker than a regular Warrior (no extra detach weakening!)
        const strengthFrac = isClone ? 0.5 : 1;
        const targetDpsPerBite = Math.max(0.5, fullDmg * strengthFrac);
        const dmg = isClone ? Math.max(1, Math.round(targetDpsPerBite)) : fullDmg;
        const cloneCadenceMult = isClone ? dmg / targetDpsPerBite : 1;
        ant.biteTimer = biteInterval * cloneCadenceMult;
        ant.biteFlash = 1;
        const pIdx = Math.round(probeY) * world.width + Math.round(probeX);
        const hitPoisoned = world.inBounds(Math.round(probeX), Math.round(probeY)) && world.poisonMask[pIdx] === 1;
        const res = world.dig(probeX, probeY, radius, dmg, ant.x, ant.y);
        this.applyDigEvents(res, probeX, probeY, isClone ? [145, 230, 255] : cfg.rgb, world, particles, events, false, 'warrior');

        // Rock chip shards when smashing dense stone/obsidian!
        if (res.dugCount > 0 && (ahead === CellType.Stone || ahead === CellType.Obsidian || ahead === CellType.CrackedBasalt || ahead === CellType.MagmaObsidian)) {
          particles.spawnShards(probeX, probeY, 175, 188, 210, 3, 24, 0.55, 1.8);
        }

        // Cross-Class Synergy: Scout Acid + Warrior Strike = "Brittle Shatter" burst!
        if (!isClone && hitPoisoned && (res.dugCount > 0 || res.damagedCount > 0)) {
          const shatterDmg = Math.max(2, Math.round(dmg * 0.85 * (stats.alchemyMult || 1)));
          const shRes = world.dig(probeX, probeY, radius + 2.1, shatterDmg, ant.x, ant.y);
          this.applyDigEvents(shRes, probeX, probeY, [160, 255, 92], world, particles, events, false, 'warrior');
          particles.spawnShards(probeX, probeY, 150, 255, 88, 5, 32, 0.62, 2.0);
          particles.spawn(probeX, probeY, 255, 178, 54, 6, 26, 0.48, 1.45);
          if (Math.random() < 0.25) {
            events.synergyBursts.push({ x: probeX, y: probeY, label: '✦ SHATTER', color: '#b4ff66' });
          }
        }

        // Cross-Class Synergy: Phase Quantum Rift + Warrior = "Quantum Pierce" (pierces 3px straight ahead!)
        if (!isClone && ant.quantumPierce) {
          ant.quantumPierce = false;
          const qDmg = Math.max(2, Math.round(dmg * 1.15 * (stats.alchemyMult || 1)));
          for (let step = 1.5; step <= 4.5; step += 1.5) {
            const qx = Math.round(probeX + Math.cos(ant.fixedAngle) * step);
            const qy = Math.round(probeY + Math.sin(ant.fixedAngle) * step);
            if (!world.inBounds(qx, qy) || !world.isInsidePlayable(qx, qy)) break;
            if (world.getCell(qx, qy) === CellType.HiddenArt || world.hasArtBetween(ant.x, ant.y, qx, qy)) break;
            const qRes = world.dig(qx, qy, 1.4, qDmg, ant.x, ant.y);
            this.applyDigEvents(qRes, qx, qy, [110, 245, 255], world, particles, events, false, 'warrior');
            particles.spawn(qx, qy, 120, 248, 255, 4, 22, 0.45, 1.35);
          }
          events.synergyBursts.push({ x: probeX, y: probeY, label: '⚡ PIERCE', color: '#7cf5ff' });
        }

        if (!isClone && stats.warrior.seismicEvolved) {
          ant.seismicCount = (ant.seismicCount || 0) + 1;
          if (ant.seismicCount >= 2) {
            ant.seismicCount = 0;
            this.fireSeismicHammer(ant, probeX, probeY, rawDmg, world, particles, stats, events, beacon, rMult);
          }
        }
        if (isClone && (res.dugCount > 0 || res.damagedCount > 0)) {
          ant.wallDryTimer = 0;
        }
        // If corner-pinched against HiddenArt and bite dealt 0 real dig/damage, deflect cleanly instead of getting stuck!
        if (res.dugCount === 0 && res.damagedCount === 0 && !res.sugarHit) {
          this.deflectWarrior(ant, world);
        }
      }
    }
  }

  private updateQueen(
    ant: Ant,
    dt: number,
    world: World,
    particles: ParticleSystem,
    stats: ColonyStats,
    events: AntUpdateEvents,
    rushMult: number
  ) {
    const cfg = ANT_TYPES.queen;
    const rMult = ant.riderBuffed ? 1.25 : 1;

    ant.spawnTimer -= dt * stats.queen.spawnRateMult * rushMult * rMult;
    if (ant.spawnTimer <= 0) {
      ant.spawnTimer = 3.2;
      this.spawnBrood(ant.x, ant.y, world, stats, particles, events, Boolean(ant.riderBuffed));
      this.spawnBrood(ant.x, ant.y, world, stats, particles, events, Boolean(ant.riderBuffed));
      // Ant Rider unique perk on Queen: every 5th hatch releases a bonus mini explosive ember-beetle!
      if (ant.riderBuffed) {
        ant.riderHatchCount = (ant.riderHatchCount || 0) + 1;
        if (ant.riderHatchCount >= 5 && this.countByType('beetle') < ANT_TYPES.beetle.baseMaxActive) {
          ant.riderHatchCount = 0;
          const bAngle = Math.random() * Math.PI * 2;
          this.ants.push({
            id: this.nextId++,
            type: 'beetle',
            x: ant.x,
            y: ant.y,
            angle: bAngle,
            fixedAngle: bAngle,
            age: 0,
            maxAge: ANT_TYPES.beetle.baseLifespan * 0.75,
            biteTimer: 0,
            biteFlash: 0,
            turnTimer: 0.4,
            spawnTimer: 99,
            legPhase: Math.random() * Math.PI * 2,
            trailTimer: 0,
            fromQueen: true,
            riderBuffed: true
          });
          particles.spawn(ant.x, ant.y, 255, 160, 62, 8, 22, 0.55, 1.5);
        }
      }
      particles.spawn(ant.x, ant.y, 235, 120, 255, 5, 16, 0.7, 1.5);
    }

    // Swarm Empress (queen_evo) reworked Scorching Aura: burns rock (+2× Thermal Corrosion on Scout-acid blocks!)
    if (stats.queen.burnAura) {
      ant.burnAuraTimer = (ant.burnAuraTimer || 0) - dt * rushMult * rMult;
      if (ant.burnAuraTimer <= 0) {
        ant.burnAuraTimer = 0.45;
        const burnR = QUEEN_AURA_RADIUS * 2.0 * rMult * (stats.doctrineQueenAuraMult || 1);
        const burnDmg = Math.max(
          1,
          Math.round((2 + stats.queen.broodDmgBonus * 0.45 + (stats.queen.mastery ? 1 : 0)) * rMult * stats.globalDmgMult * (stats.alchemyMult || 1))
        );
        // Scorch surrounding breakable blocks (2× damage Thermal Corrosion if coated in Scout Acid!)
        const nearTargets = world.findNearestBreakables(ant.x, ant.y, burnR, 5);
        for (let ti = 0; ti < nearTargets.length; ti++) {
          const tPos = nearTargets[ti];
          const isAcid = world.poisonMask[tPos.y * world.width + tPos.x] === 1;
          const finalBurn = isAcid ? burnDmg * 2 : burnDmg;
          const bRes = world.dig(tPos.x, tPos.y, 1.4, finalBurn, ant.x, ant.y);
          this.applyDigEvents(bRes, tPos.x, tPos.y, isAcid ? [145, 255, 92] : [255, 128, 58], world, particles, events, false, 'queen');
          if (bRes.dugCount > 0 || bRes.damagedCount > 0) {
            particles.spawn(tPos.x, tPos.y, isAcid ? 140 : 255, isAcid ? 255 : 132, isAcid ? 110 : 54, isAcid ? 4 : 2, 14, 0.48, 1.2);
          }
        }
        // Additional random embers around the scorching field
        for (let s = 0; s < 4; s++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 3 + Math.sqrt(Math.random()) * (burnR - 3);
          const bx = Math.round(ant.x + Math.cos(ang) * dist);
          const by = Math.round(ant.y + Math.sin(ang) * dist);
          if (!world.inBounds(bx, by) || !world.isInsidePlayable(bx, by)) continue;
          const c = world.getCell(bx, by);
          if (c === CellType.Empty || c === CellType.HiddenArt || c === CellType.Sugar) continue;
          if (world.hasArtBetween(ant.x, ant.y, bx, by)) continue;
          const isAcid = world.poisonMask[by * world.width + bx] === 1;
          const bRes = world.dig(bx, by, 1.25, isAcid ? burnDmg * 2 : burnDmg, ant.x, ant.y);
          this.applyDigEvents(bRes, bx, by, isAcid ? [145, 255, 92] : [255, 118, 52], world, particles, events, false, 'queen');
          if (bRes.dugCount > 0 || bRes.damagedCount > 0) {
            particles.spawn(bx, by, isAcid ? 135 : 255, isAcid ? 255 : 160, isAcid ? 105 : 68, 2, 14, 0.4, 1.05);
          }
        }
      }
    }

    if (ant.turnTimer <= 0) {
      if (world.isEndgameCleanup() && Math.random() < world.getCleanupSteerChance()) {
        const tgt = world.getCleanupTarget(ant.x, ant.y);
        if (tgt) {
          const toT = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
          let diff = toT - ant.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ant.angle += diff * 0.65 + (Math.random() - 0.5) * 0.4;
        } else {
          ant.angle += (Math.random() - 0.5) * 0.85;
        }
      } else {
        ant.angle += (Math.random() - 0.5) * 0.85;
      }
      ant.turnTimer = 1.4 + Math.random() * 1.4;
    }

    const probeX = ant.x + Math.cos(ant.angle) * 2.0;
    const probeY = ant.y + Math.sin(ant.angle) * 2.0;
    const ix = Math.round(probeX);
    const iy = Math.round(probeY);

    if (!world.inBounds(ix, iy) || world.getCell(ix, iy) === CellType.HiddenArt || !world.isInsidePlayable(ix, iy)) {
      if (world.isEndgameCleanup() && Math.random() < world.getCleanupSteerChance()) {
        const tgt = world.getCleanupTarget(ant.x, ant.y);
        if (tgt) {
          const toT = Math.atan2(tgt.y - ant.y, tgt.x - ant.x);
          if (!this.hitsArtAlong(world, ant.x, ant.y, toT, 3.5)) {
            ant.angle = toT + (Math.random() - 0.5) * 0.3;
            return;
          }
        }
      }
      ant.angle += Math.PI * 0.65;
      return;
    }

    const ahead = world.getCell(ix, iy);
    const nx = ant.x + Math.cos(ant.angle) * cfg.baseSpeed * stats.globalSpeedMult * rushMult * dt;
    const ny = ant.y + Math.sin(ant.angle) * cfg.baseSpeed * stats.globalSpeedMult * rushMult * dt;
    if (ahead === CellType.Empty) {
      if (world.canAntStep(ant.x, ant.y, nx, ny)) {
        ant.x = nx;
        ant.y = ny;
        ant.legPhase += dt * cfg.baseSpeed * 1.5;
      } else {
        ant.angle += Math.PI * 0.65;
      }
    } else {
      if (ant.biteTimer <= 0) {
        ant.biteTimer = cfg.baseBiteInterval / (stats.globalSpeedMult * rushMult);
        ant.biteFlash = 1;
        const dmg = this.computeDamage(cfg.baseDamage, ahead, stats);
        const res = world.dig(probeX, probeY, cfg.baseRadius, dmg, ant.x, ant.y);
        this.applyDigEvents(res, probeX, probeY, cfg.rgb, world, particles, events, false, 'queen');
      }
      if (Math.random() < 0.04) {
        ant.angle += (Math.random() < 0.5 ? 1 : -1) * 0.9;
      }
    }
  }
}
