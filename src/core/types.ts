export const enum CellType {
  Empty = 0,          // Dug / open void
  SoftSoil = 1,       // HP 3
  Clay = 2,           // HP 8
  Stone = 3,          // HP 18
  Obsidian = 4,       // HP 36
  HiddenArt = 5,      // Indestructible glowing white hidden picture (including frame & easter eggs)
  SkillCrystal = 6,   // HP 10 - special crystal granting +1 Skill Point (only visible near tunnels)
  Sugar = 7,          // Goal block: completely hidden until exposed!
  Artifact = 8,       // Secret collectible artifact (e.g. Креветочка Руся) -> permanent +1 SP!
  ExplosiveSpore = 9, // Volatile subterranean spore bulb -> blasts a neat cavern!
  SugarDust = 10,     // Golden crystal vein -> triggers 15s ×1.6 Sugar Rush!
  AncientCocoon = 11, // Silk pod -> hatches 3 free allied bonus ants deep in the tunnel!
  QuartzVein = 12,    // HP 14 (Lvl 3+) - luminous quartz that flashes open wide fog-of-war!
  CrackedBasalt = 13, // HP 28 (Lvl 6+) - fractured basalt that cracks adjacent blocks when broken!
  MagmaObsidian = 14, // HP 48 (Lvl 8+) - molten obsidian that sears neighboring blocks when broken!
  EnergyGeode = 15,   // HP 7  (Lvl 5+) - cuts Bloodhound & Beacon cooldowns by 50%!
  GoldenVein = 16,    // HP 6  - rare golden nugget vein: chain-breaks nearby blocks & grants +2 SP!
  EchoCrystal = 17    // HP 5  - rare sonar crystal: pulses wide fog-of-war & highlights nearest crystal/find!
}

export type Language = 'ru' | 'en';

export type PlayableAntId = 'worker' | 'warrior' | 'scout' | 'queen' | 'compass' | 'phantom';
export type AntTypeId = PlayableAntId | 'brood' | 'beetle';
export type AntSkinId = 'classic' | 'cyber' | 'royal' | 'alien' | 'cosmic';
export type TrailStyleId = 'classic' | 'stardust' | 'ember';

export interface PlayerColorDef {
  id: string;
  name: string;
  nameEn: string;
  hex: string;
  rgb: [number, number, number];
}

export const PLAYER_COLORS: PlayerColorDef[] = [
  { id: 'emerald', name: 'Изумруд', nameEn: 'Emerald', hex: '#3ce87a', rgb: [60, 232, 122] },
  { id: 'crimson', name: 'Алый', nameEn: 'Crimson', hex: '#ff4d6d', rgb: [255, 77, 109] },
  { id: 'cyan', name: 'Лазурь', nameEn: 'Cyan', hex: '#35d6ff', rgb: [53, 214, 255] },
  { id: 'violet', name: 'Фиолет', nameEn: 'Violet', hex: '#d45cff', rgb: [212, 92, 255] },
  { id: 'amber', name: 'Янтарь', nameEn: 'Amber', hex: '#ff9d42', rgb: [255, 157, 66] },
  { id: 'lime', name: 'Лайм', nameEn: 'Lime', hex: '#a6ff4d', rgb: [166, 255, 77] },
  { id: 'coral', name: 'Коралл', nameEn: 'Coral', hex: '#ff7b54', rgb: [255, 123, 84] },
  { id: 'teal', name: 'Бирюза', nameEn: 'Teal', hex: '#2ef2c9', rgb: [46, 242, 201] },
  { id: 'gold', name: 'Золото', nameEn: 'Gold', hex: '#ffe066', rgb: [255, 224, 102] },
  { id: 'pink', name: 'Розовый', nameEn: 'Pink', hex: '#ff70c8', rgb: [255, 112, 200] }
];

export interface AntTypeConfig {
  id: AntTypeId;
  name: string;
  nameEn: string;
  shortName: string;
  shortNameEn: string;
  description: string;
  descriptionEn: string;
  color: string;
  rgb: [number, number, number];
  hotkey: string;
  baseSpeed: number;
  baseDamage: number;
  baseBiteInterval: number;
  baseLifespan: number;
  baseMaxActive: number;
  baseRadius: number;
  scale: number;
  cooldownSec?: number;
}

export interface Ant {
  id: number;
  type: AntTypeId;
  x: number;
  y: number;
  angle: number;
  fixedAngle: number;
  age: number;
  maxAge: number;
  biteTimer: number;
  biteFlash: number;
  turnTimer: number;
  spawnTimer: number;
  legPhase: number;
  trailTimer: number;
  fromQueen?: boolean;
  /** Temporary obstacle wall-slide timer so beacon-guided ants smoothly skirt HiddenArt walls instead of sticking! */
  wallSlideTimer?: number;
  wallSlideDir?: number;
  /** True when currently inside a Queen's tiny royal buff aura */
  queenBuffed?: boolean;
  /** True for Warrior wall-hugging flankers spawned by Evolved Warriors (max 2 per parent Warrior, 1/3 strength) */
  isWarriorClone?: boolean;
  /** ID of the summoned Evolved Warrior that spawned this flanker */
  parentWarriorId?: number;
  /** True once a Warrior has already split into 2 opposite-direction wall flankers on its first wall hit */
  hasSplitOnWall?: boolean;
  /** Wall-hugger contour follow side (+1 or -1) for Evolved Warrior flankers */
  wallHugDir?: number;
  /** True once a wall-hugging flanker ran out of breakable wall blocks and detached (halving strength again!) */
  detachedFromWall?: boolean;
  /** Seconds elapsed without finding a breakable block along the wall contour */
  wallDryTimer?: number;
  /** If spawned automatically by a captured Subterranean Outpost, stores its outpost ID (does NOT count toward normal cap!) */
  fromOutpostId?: number;
  /** Temporary Phase Surge buff timer granted by passing through a Phase Ant Quantum Rift */
  phaseSurgeTimer?: number;
  /** Per-ant cooldown timer for evolution triggers or Phase Ant quantum blink */
  evoCooldown?: number;
  /** Per-ant timer for Phase Ant Quantum Sparks mutation (30 SP) */
  sparkTimer?: number;
  /** On a Worker Rider (50 SP alt-evo): ID of the allied host ant currently being ridden */
  ridingAntId?: number;
  /** True while a Worker Rider is mounted on this ant (+25% all stats & evolution power!) */
  riderBuffed?: boolean;
  /** Strike counter for Warrior alt-evo (Seismic Hammer: shockwave every 3rd hit or on hard rock/parasite) */
  seismicCount?: number;
  /** Consecutive bounce charge stacks for Scout alt-evo (Plasma Ricochet: up to 6 stacks, +35% dmg/stack) */
  plasmaStacks?: number;
  /** Decay timer for Scout Plasma Ricochet stacks */
  plasmaTimer?: number;
  /** Burn aura tick timer for Empress Queen (scorches rock blocks & parasites around her) */
  burnAuraTimer?: number;
  /** Warrior Quantum Rift synergy: next heavy strike pierces 3px deeper straight ahead! */
  quantumPierce?: boolean;
  /** Brief wake/speed boost from tapping empty tunnel ("Tap the Glass") or Starlight Currents */
  tapBoostTimer?: number;
  /** True while passing through an Accelerator Outpost aura (+45% speed, +1 dmg) */
  outpostAccel?: boolean;
  /** Short cooldown preventing instant back-and-forth Abyssal Wormhole re-entry */
  wormholeCd?: number;
  /** Rider-mounted Queen hatch counter (every 5th hatch releases a bonus mini-ember beetle!) */
  riderHatchCount?: number;
}

export interface SubterraneanParasite {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  awake: boolean;
  kind: 'sludge' | 'tick';
  regrowTimer: number;
  eatTimer: number;
  poisonTimer: number;
  poisonDps: number;
  hitFlash: number;
  pulsePhase: number;
  dead: boolean;
}

export type OutpostAntChoice = 'worker' | 'warrior' | 'scout' | 'phantom';
export type OutpostRole = 'barracks' | 'synthesizer' | 'accelerator';

export interface SubterraneanOutpost {
  id: number;
  x: number;
  y: number;
  captured: boolean;
  role?: OutpostRole;
  assignedAnt: OutpostAntChoice | null;
  spawnTimer: number;
  synthTimer?: number;
  pulsePhase: number;
}

export type BiomeFeatureKind =
  | 'starlight_current'
  | 'lunar_seal'
  | 'living_root'
  | 'frost_lens'
  | 'volcanic_vent'
  | 'wormhole'
  | 'relay_pylon';

export interface BiomeFeature {
  id: number;
  kind: BiomeFeatureKind;
  x: number;
  y: number;
  /** Secondary endpoint (for currents, roots, wormhole partner, or relay highway) */
  x2?: number;
  y2?: number;
  radius: number;
  /** True once activated/broken (for seals, roots, pylons) */
  activated?: boolean;
  /** Timer for periodic pulses (e.g. volcanic vent heat wave) */
  timer?: number;
  /** Visual pulse/phase */
  phase?: number;
}

export type DoctrineId = 'balanced' | 'swarm' | 'drill' | 'alchemy';

export interface TapRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface SeismicWave {
  x: number;
  y: number;
  angle: number;
  reach: number;
  life: number;
  maxLife: number;
}

export interface RiftEasterEgg {
  x: number;
  y: number;
  kind: 'cat' | 'ufo' | 'mushroom' | 'crown' | 'heart' | 'shrimp';
  found: boolean;
}

export interface AcidGlobule {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
  poisonDps: number;
  targetParasiteId?: number;
}

export interface QuantumRift {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius?: number;
}

export interface ScentPoint {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

export interface PheromoneBeacon {
  x: number;
  y: number;
  timeLeft: number;
  maxDuration: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  size: number;
  /** True for angular rock chip shards with tumble & gravity-like settle */
  shard?: boolean;
  rot?: number;
  vrot?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
  scale?: number;
}

export interface SonarPulse {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  highlightX?: number;
  highlightY?: number;
}

export type ChallengeId =
  | 'warriors_only'
  | 'speed_sugar'
  | 'no_beacon_auto'
  | 'hard_rock_rich'
  | 'queen_rush'
  | 'scout_blitz';

export interface ChallengeModifiers {
  /** Only these playable ant classes may be unlocked/deployed (others locked) */
  allowedAnts?: PlayableAntId[];
  /** Auto-unlocked skill nodes at challenge start */
  startNodes?: string[];
  /** Extra starting Skill Points */
  bonusStartSp?: number;
  /** Time limit in seconds to find the Sugar (optional) */
  timeLimitSec?: number;
  /** Disables Beacon, Bloodhound & Auto-Summon */
  disableTools?: boolean;
  /** Multiplier to rock block HP */
  rockHpMult?: number;
  /** Multiplier to Skill Points from crystals */
  crystalSpMult?: number;
  /** Multiplier to all ant speeds */
  speedMult?: number;
  /** Multiplier to all ant lifespans */
  lifeMult?: number;
  /** Hard override for max active Workers */
  workerCapOverride?: number;
}

export interface ChallengeDef {
  id: ChallengeId;
  levelId: string;
  icon: string;
  accent: string;
  name: string;
  nameEn: string;
  rule: string;
  ruleEn: string;
  reward: number;
  modifiers: ChallengeModifiers;
}

export type SkillBranch = 'worker' | 'warrior' | 'scout' | 'queen' | 'colony' | 'phantom';
export type SkillShape = 'square' | 'circle' | 'diamond';
export type SkillIcon =
  | 'ant'
  | 'sword'
  | 'speed'
  | 'hourglass'
  | 'cleave'
  | 'bounce'
  | 'queen'
  | 'brood'
  | 'crystal'
  | 'swarm'
  | 'compass'
  | 'poison'
  | 'evo'
  | 'radar'
  | 'beacon'
  | 'phase';

export interface SkillNodeDef {
  id: string;
  gx: number;
  gy: number;
  branch: SkillBranch;
  shape: SkillShape;
  icon: SkillIcon;
  /** Optional 'side' panel renders standalone general colony upgrades beside the main ant tree */
  panel?: 'side';
  category: string;
  categoryEn: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  cost: number;
  maxRank: number;
  requires: string[];
  /** Optional 0-based level index that must be completed before this evolution can be purchased */
  requiredLevelIndex?: number;
  /** Optional 0-based level index that must be 100%-CLEARED to reveal & unlock this hidden Mastery skill! */
  requiredClearLevelIndex?: number;
  /** Optional mutually-exclusive sibling node ID (choosing one locks out the other for the current run!) */
  exclusiveWith?: string;
}

export type BlessingId =
  | 'blessing_overdrive_pulse'
  | 'blessing_magnetic_sp'
  | 'blessing_outpost_early'
  | 'blessing_crystal_echo'
  | 'blessing_spore_chain'
  | 'blessing_golden_veins'
  | 'blessing_parasite_radar'
  | 'blessing_ancient_memory'
  | 'blessing_royal_harvest'
  | 'blessing_titan_jaws';

export type MutationId =
  | 'start_sp_3'
  | 'queen_anomaly'
  | 'acid_jaws'
  | 'far_sense'
  | 'colony_echo'
  | 'fast_metabolism'
  | 'twin_workers'
  | 'compass_cd'
  | 'crystal_luck'
  | 'outpost_echo'
  | 'venom_surge'
  | 'quantum_trail'
  | 'seismic_steps'
  | 'parasite_bane'
  | 'beacon_surge'
  | 'double_cocoon';

export interface MutationDef {
  id: MutationId;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  accent: string;
  icon: string;
}

export type SoundtrackId =
  | 'emerald'
  | 'triphop'
  | 'triphop_dub'
  | 'triphop_velvet'
  | 'aphex'
  | 'lunar'
  | 'deep_nest'
  | 'starlight';

export type DigMaterial = 'soft' | 'clay' | 'stone' | 'quartz' | 'obsidian';

export interface ArtResonanceWave {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  rgb: [number, number, number];
}

export type AutoSummonMode = 'smart' | 'beacon' | 'nest' | 'cleanup' | 'cursor';
export type DisplayMode = 'fullscreen' | 'windowed';
export type ResolutionId = 'auto' | '1280x720' | '1366x768' | '1600x900' | '1920x1080' | '2560x1440';

export interface GameSettings {
  language: Language;
  soundtrack: SoundtrackId;
  autoSwitchTrack: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  /** Legacy unified volume field kept optional for seamless save migration */
  volume?: number;
  autoSummon: boolean;
  autoSummonMode: AutoSummonMode;
  autoSummonTypes: Record<PlayableAntId, boolean>;
  displayMode: DisplayMode;
  resolution: ResolutionId;
  selectedSkin: AntSkinId;
  /** Selected cosmetic ant trail / Nest glow effect (unlocked in Colony Shop) */
  selectedTrail?: TrailStyleId;
  /** Selected Colony Doctrine for fresh classic runs */
  selectedDoctrine?: DoctrineId;
  /** Enables sleeping subterranean parasites on Level 4+ (default true; can be toggled for pure zen mode) */
  parasitesEnabled?: boolean;
  /** UI scale multiplier (0.85 to 1.20, default 1.0) */
  uiScale?: number;
}

export interface ArtifactDef {
  id: string;
  levelId: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  accent: string;
  rgb: [number, number, number];
  /** Small permanent ant buff granted once this secret artifact is collected! */
  buffRu?: string;
  buffEn?: string;
}

export interface LevelRecord {
  bestSugarSec: number | null;
  bestClearSec: number | null;
  maxArtPct: number;
  maxDigPct: number;
  cleared100: boolean;
  sugarFound: boolean;
  plays: number;
  wins: number;
  discoveredAt: number | null;
}

export interface CareerStats {
  antsSpawned: number;
  blocksDug: number;
  crystalsCollected: number;
  mapsCleared: number;
  totalPlaySec: number;
  sugarsFound: number;
  sporesBlasted: number;
  sugarDustFound: number;
  cocoonsHatched: number;
  antSpawnsByType: Record<PlayableAntId, number>;
}

export interface AchievementDef {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  icon: string;
  accent: string;
  goal: number;
  /** If true, title & description stay hidden as "???" until unlocked */
  secret?: boolean;
  /** Optional permanent Sugar Currency reward granted once when unlocked */
  currencyReward?: number;
  getProgress: (state: SaveState) => number;
}

export interface SaveState {
  skillPoints: number;
  nodeRanks: Record<string, number>;
  completedLevels: string[];
  mutationClaimedLevels: string[];
  mutations: MutationId[];
  /** Unspent mutation picks (e.g. from Save Transfer codes — lets the player choose mutations themselves!) */
  pendingMutationPicks?: number;
  artifacts: string[];
  achievements: string[];
  /** Spendable Sugar Currency (max 12: 10 from level Sugars + 2 from Telegram/Boosty achievements) */
  sugarCurrency: number;
  sugarCurrencyLevels: string[];
  sugarCurrencyClaims: string[];
  /** Spendable Blessings earned by 100%-clearing maps (+1 per map) & permanently unlocked Blessing mechanics */
  blessingPoints: number;
  blessingClaimedLevels: string[];
  unlockedBlessings: BlessingId[];
  unlockedSkins: AntSkinId[];
  unlockedTrails?: TrailStyleId[];
  completedChallenges?: ChallengeId[];
  bestRiftFloor?: number;
  secretAntUnlocked: boolean;
  career: CareerStats;
  records: Record<string, LevelRecord>;
  currentLevelId: string;
  settings: GameSettings;
}

export interface LevelPalette {
  bgHex: string;
  bgRgb: [number, number, number];
  emptyRgb: [number, number, number];
  softRgb: [number, number, number];
  clayRgb: [number, number, number];
  stoneRgb: [number, number, number];
  obsidianRgb: [number, number, number];
  artGlowRgb: [number, number, number];
  accentHex: string;
}

export interface LevelDefinition {
  id: string;
  name: string;
  nameEn: string;
  subtitle: string;
  subtitleEn: string;
  width: number;
  height: number;
  crystalCount: number;
  /** Geological difficulty multiplier (default 1.0; >1 increases rock density & obsidian depth) */
  difficulty?: number;
  difficultyLabel?: 'hard' | 'extreme';
  /** Multiplier applied to terrain block HP (SoftSoil/Clay/Stone/Obsidian); e.g. 1.5 on Levels 7 & 8 */
  rockHpMult?: number;
  /** Optional 0-based level index (e.g. 8 for Map 9) that unlocks extra subterranean outposts or giant mechanics */
  outpostCount?: number;
  /** Number of sleeping subterranean parasites spawned on this map (Level 4+) */
  parasiteCount?: number;
  /** Minimum level index (0-based) helper metadata */
  levelIndex?: number;
  /** Depth floor number when playing Endless Procedural Rift (1, 2, 3...) */
  riftFloor?: number;
  /** Stamped mini pixel-art Easter egg coordinates inside Endless Rift */
  riftEasterEggs?: { x: number; y: number; kind: RiftEasterEgg['kind'] }[];
  palette: LevelPalette;
  generateArt: (w: number, h: number) => Uint8Array;
}

export interface WorldStats {
  totalBreakable: number;
  dugBreakable: number;
  totalArt: number;
  revealedArt: number;
  sugarFound: boolean;
  mapCleared: boolean;
  artifactCollected: boolean;
  crystalsCollected: number;
  totalCrystals: number;
}
