import { ANT_TYPES, AntManager } from '../core/ants';
import { MeditativeAudio } from '../core/audio';
import { subscribeBackgroundTick } from '../core/bgTicker';
import { hideExternalLinks, isDemoVersion } from '../core/buildConfig';
import { getOptimalDpr, isTouchPrimaryDevice } from '../core/device';
import { getCanvasRenderScale } from '../core/display';
import { loc, t } from '../core/i18n';
import { createProceduralRiftLevel, LEVELS } from '../core/levels';
import { ParticleSystem } from '../core/particles';
import { AimPreview, Camera, WorldRenderer } from '../core/renderer';
import { TimelapseRecorder } from '../core/timelapse';
import { Ant, AntTypeId, ArtResonanceWave, ArtifactDef, AutoSummonMode, CellType, ChallengeDef, FloatingText, LevelDefinition, OutpostAntChoice, OutpostRole, PheromoneBeacon, PlayableAntId, SeismicWave, SonarPulse, SubterraneanOutpost, TapRipple } from '../core/types';
import { World, WorldSnapshot } from '../core/world';
import { getArtifactForLevel } from './artifacts';
import { getDoctrineDef } from './doctrines';
import { SkillTreeManager } from './skillTree';

const ACTIVE_RUN_STORAGE_KEY = isDemoVersion ? 'sugar_ants_active_run_demo_v1' : 'sugar_ants_active_run_v1';
export const BEACON_DURATION_SEC = 30;
export const BEACON_COOLDOWN_SEC = 90;
export const CRUSH_COOLDOWN_SEC = 60;
export const OVERDRIVE_DURATION_SEC = 10;
export const OVERDRIVE_COOLDOWN_SEC = 90;
export const BONUS_SP_INTERVAL_SEC = 300; // +1 Skill Point every 5 minutes on all maps!

interface ActiveRunSnapshot {
  v: 1;
  savedAt: number;
  world: WorldSnapshot;
  ants: Ant[];
  compassCooldown: number;
  selectedAnt: PlayableAntId;
  camera: Camera;
  beacon?: PheromoneBeacon | null;
  beaconCooldown?: number;
  crushCooldown?: number;
  runElapsedSec?: number;
  bonusSpTimerSec?: number;
  runSpawnsByType?: Partial<Record<AntTypeId, number>>;
  runDamageByType?: Partial<Record<AntTypeId, number>>;
  respecUsedThisMap?: boolean;
  crystalEchoDecile?: number;
  overdriveTimer?: number;
  overdriveCooldown?: number;
  runMaxBurstBlocks?: number;
  runSugarFoundSec?: number | null;
  runFarthestDist?: number;
  runFarthestAntType?: AntTypeId | null;
}

export interface EngineCallbacks {
  onHudSync: () => void;
  onSugarCinematicStart?: (level: LevelDefinition) => void;
  onSugarFound: (level: LevelDefinition, isNewRecord: boolean) => void;
  onArtifactFound: (artifact: ArtifactDef) => void;
  onMapCleared: (level: LevelDefinition) => void;
  onChallengeComplete?: (challenge: ChallengeDef, firstTime: boolean, reward: number) => void;
  onChallengeFailed?: (challenge: ChallengeDef) => void;
  onOutpostClicked?: (outpost: SubterraneanOutpost) => void;
  onCrystalCollected?: (gainedSp: number) => void;
  onWarriorDeploy?: (dragged: boolean) => void;
  onBeaconPlaced?: () => void;
  onNestClick?: () => void;
  onToast: (message: string) => void;
  onFirstInteract: () => void;
  onZoomInteract: () => void;
  onPanInteract: () => void;
}

export class GameEngine {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly skillTree: SkillTreeManager;
  readonly audio: MeditativeAudio;
  readonly ants: AntManager;
  readonly particles: ParticleSystem;
  renderer: WorldRenderer;
  readonly callbacks: EngineCallbacks;

  world: World;
  selectedAnt: PlayableAntId | null = isTouchPrimaryDevice() ? null : 'worker';
  camera: Camera = { x: 200, y: 125, zoom: 3.5 };
  paused = true; // Starts paused while Main Menu is open
  /** Paused automatically when browser tab is hidden or window loses focus (required by Y8/web portals!) */
  private focusPaused = false;
  /** External pause hook (e.g. for portal interstitial/rewarded ad callbacks) */
  private adPaused = false;
  /** True while the opaque Map Intro plays — suppresses background canvas work so the intro stays locked at 60 FPS! */
  introActive = false;
  /** Tracks which 10% excavation milestones have triggered the Crystal Echo Blessing (1..9) */
  private crystalEchoDecile = 0;
  /** Dynamically tracks touch input on hybrid screens (always true on mobile/tablet/Android WebView) */
  private usedTouchInput = false;
  /** Pheromone beacon guiding free Workers & Queen Brood gently for 30s (2 min cooldown)! */
  beacon: PheromoneBeacon | null = null;
  beaconMode = false;
  beaconCooldown = 0;
  /** Cooldown in seconds for the "Crush All Ants" action (60s)! */
  crushCooldown = 0;
  /** Colony Overdrive Pulse (Blessing unlock): 10s ×2.0 speed & +2 dmg (90s CD)! */
  overdriveTimer = 0;
  overdriveCooldown = 0;
  /** Remaining seconds of ×1.6 Sugar Dust Rush fever! */
  sugarRushTimer = 0;
  /** Elapsed active seconds in the current level run (for personal speed records!) */
  runElapsedSec = 0;
  /** Countdown in seconds until the next periodic +1 Skill Point reward (every 5 minutes on all maps!) */
  bonusSpTimerSec = BONUS_SP_INTERVAL_SEC;
  /** Per-run ant spawn counts & total block damage dealt per ant type (shown on 100% clear!) */
  runSpawnsByType: Partial<Record<AntTypeId, number>> = {};
  runDamageByType: Partial<Record<AntTypeId, number>> = {};
  /** Short Colony Chronicle run highlights (biggest collapse, farthest explorer, sugar find time) */
  runMaxBurstBlocks = 0;
  runSugarFoundSec: number | null = null;
  runFarthestDist = 0;
  runFarthestAntType: AntTypeId | null = null;
  /** Live luminous resonance waves sweeping along newly revealed HiddenArt lines */
  artResonanceWaves: ArtResonanceWave[] = [];
  private artResonanceAccum = 0;
  private artResonanceCd = 0;
  private artResonanceStep = 0;
  /** Mouse screen coordinates for the live hovered-rock inspector */
  private hoverScreen: { x: number; y: number } | null = null;
  /** One-time per-map Skill Tree respec flag */
  respecUsedThisMap = false;
  /** Active Challenge timer (seconds remaining, null if no time limit) */
  challengeTimeLeft: number | null = null;
  challengeEnded = false;
  /** Quick Full-Map Overview zoom toggle (hold Space or click HUD eye button) */
  overviewActive = false;
  private overviewPrevCam: Camera | null = null;
  /** Lightweight world-space floating micro-texts (+3 ♦, ⚡ ×1.6, etc.) */
  floatingTexts: FloatingText[] = [];
  /** Expanding sonar rings from Echo Crystals */
  sonarPulses: SonarPulse[] = [];
  /** Interactive "Tap the Glass" empty-tunnel ripples */
  tapRipples: TapRipple[] = [];
  /** Visible twin sideways Seismic Hammer shockwaves */
  seismicWaves: SeismicWave[] = [];
  /** Musical pentatonic combo resonance ladder (resets after 2.6s quiet) */
  private comboStep = 0;
  private comboTimer = 0;
  /** True when currently playing a Procedural Endless Rift seed */
  isProceduralRift = false;
  riftFloor = 1;
  riftSeed = 0;
  /** 95%+ remaining terrain radar points */
  remainingRadar: { x: number; y: number }[] = [];
  private radarRefreshAccum = 0;
  private trailEmitAccum = 0;
  /** Lightweight 96x64 excavation timelapse recorder */
  readonly timelapse = new TimelapseRecorder();
  /** True when an in-progress mid-map run exists (either restored from disk or played in this session) */
  private hasActiveRun = false;
  /** Held keyboard keys for smooth PC WASD / Arrow camera panning */
  private heldKeys = new Set<string>();

  private viewW = 1;
  private viewH = 1;
  private rafId = 0;
  private needsPausedRender = true;
  private unsubBgTick: (() => void) | null = null;
  private lastWallMs = 0;
  private elapsed = 0;
  private hudSyncAccum = 0;
  private autoSaveAccum = 0;
  private autoSummonAccum = 0;
  private autoSummonCursor = 0;
  /** 1.8s cached Smart Auto-Spawn frontier & treasures so 250+ respawning ants NEVER re-scan 2080x1360 every tick! */
  private aiCacheWorld: World | null = null;
  private aiCacheAtMs = 0;
  private aiFrontierCache: { x: number; y: number }[] = [];
  private aiTreasureCache: { x: number; y: number; val: number }[] = [];
  private aiCleanupCache: { x: number; y: number }[] = [];
  private aiCleanupCacheAtMs = 0;
  private lastAnomalyToastMs = 0;
  private lastLaunchWorld: { x: number; y: number } | null = null;
  private fireworkAccum = 0;
  private sugarBurstTime = -1;
  private artifactBurst: { x: number; y: number; rgb: [number, number, number]; time: number; maxTime: number } | null = null;
  private clearCrumbleTime = -1;
  private clearCrumbleShardAccum = 0;
  private cameraShake = 0;
  private sugarBurstTimers: number[] = [];
  private cameraEaseTarget: { x: number; y: number; zoom: number } | null = null;
  private interacted = false;

  // Pointer & multitouch state
  private activePointers = new Map<number, { x: number; y: number }>();
  private isDraggingCam = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private panDownScreen: { x: number; y: number } | null = null;
  private panMoved = false;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;

  // Universal tap-or-drag aiming state (works for ALL ant types!)
  private isAimingAnt = false;
  private aimOriginWorld: { x: number; y: number } | null = null;
  private aimClickWorld: { x: number; y: number } | null = null;
  private aimDownScreen: { x: number; y: number } | null = null;
  private aimDragged = false;
  private aimPreview: AimPreview | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    skillTree: SkillTreeManager,
    audio: MeditativeAudio,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.skillTree = skillTree;
    this.audio = audio;
    this.callbacks = callbacks;

    this.ants = new AntManager();
    this.particles = new ParticleSystem();

    const restored = this.tryRestoreSavedRun();
    if (restored) {
      this.world = restored.world;
      this.ants.restoreState(restored.ants, restored.compassCooldown);
      this.selectedAnt = isTouchPrimaryDevice()
        ? null
        : this.skillTree.isAntUnlocked(restored.selectedAnt)
          ? restored.selectedAnt
          : 'worker';
      this.camera = { ...restored.camera };
      this.beacon = restored.beacon ? { ...restored.beacon } : null;
      this.beaconCooldown = restored.beaconCooldown;
      this.crushCooldown = restored.crushCooldown;
      this.runElapsedSec = restored.runElapsedSec;
      this.bonusSpTimerSec = restored.bonusSpTimerSec;
      this.runSpawnsByType = { ...restored.runSpawnsByType };
      this.runDamageByType = { ...restored.runDamageByType };
      this.respecUsedThisMap = Boolean(restored.respecUsedThisMap);
      this.crystalEchoDecile = restored.crystalEchoDecile;
      this.overdriveTimer = restored.overdriveTimer;
      this.overdriveCooldown = restored.overdriveCooldown;
      this.runMaxBurstBlocks = restored.runMaxBurstBlocks;
      this.runSugarFoundSec = restored.runSugarFoundSec;
      this.runFarthestDist = restored.runFarthestDist;
      this.runFarthestAntType = restored.runFarthestAntType;
      this.hasActiveRun = true;
      this.timelapse.reset(this.world);
      this.syncWorldUpgrades();
      this.renderer = new WorldRenderer(this.world.width, this.world.height);
      this.resize();
    } else {
      const startLevel =
        LEVELS.find((l) => l.id === skillTree.state.currentLevelId && skillTree.isLevelUnlocked(l.id)) ||
        LEVELS[0];
      const startArtifact = this.pickUncollectedArtifact(startLevel.id);
      this.world = new World(
        startLevel,
        skillTree.hasMutation('far_sense'),
        startArtifact,
        false,
        skillTree.state.settings.parasitesEnabled !== false,
        this.getExtraOutpostsForLevel(startLevel),
        skillTree.hasBlessing('blessing_spore_chain'),
        skillTree.hasBlessing('blessing_royal_harvest'),
        1,
        skillTree.getColonyStats().doctrineExtraFindsMult || 1
      );
      this.bonusSpTimerSec = this.getBonusSpIntervalSec();
      this.timelapse.reset(this.world);
      this.syncWorldUpgrades();
      this.renderer = new WorldRenderer(this.world.width, this.world.height);
      this.resize();
      this.resetCamera();
    }

    this.bindEvents();
    this.updateCanvasCursor();
  }

  private tryRestoreSavedRun(): {
    world: World;
    ants: Ant[];
    compassCooldown: number;
    selectedAnt: PlayableAntId;
    camera: Camera;
    beacon: PheromoneBeacon | null;
    beaconCooldown: number;
    crushCooldown: number;
    runElapsedSec: number;
    bonusSpTimerSec: number;
    runSpawnsByType: Partial<Record<AntTypeId, number>>;
    runDamageByType: Partial<Record<AntTypeId, number>>;
    respecUsedThisMap: boolean;
    crystalEchoDecile: number;
    overdriveTimer: number;
    overdriveCooldown: number;
    runMaxBurstBlocks: number;
    runSugarFoundSec: number | null;
    runFarthestDist: number;
    runFarthestAntType: AntTypeId | null;
  } | null {
    try {
      const raw = localStorage.getItem(ACTIVE_RUN_STORAGE_KEY);
      if (!raw) return null;
      const snap = JSON.parse(raw) as Partial<ActiveRunSnapshot>;
      if (!snap || snap.v !== 1 || !snap.world || typeof snap.world.levelId !== 'string') return null;

      const lvl = LEVELS.find((l) => l.id === snap.world!.levelId);
      if (!lvl || !this.skillTree.isLevelUnlocked(lvl.id)) return null;

      const artDef = this.pickUncollectedArtifact(lvl.id);
      const world = World.fromSnapshot(
        snap.world,
        lvl,
        this.skillTree.hasMutation('far_sense'),
        artDef,
        this.skillTree.state.settings.parasitesEnabled !== false,
        this.skillTree.hasBlessing('blessing_spore_chain')
      );
      if (!world) return null;

      const cam = snap.camera && Number.isFinite(snap.camera.x) && Number.isFinite(snap.camera.y) && Number.isFinite(snap.camera.zoom)
        ? {
            x: snap.camera.x,
            y: snap.camera.y,
            zoom: Math.max(0.32, Math.min(28, snap.camera.zoom))
          }
        : { x: world.nestX, y: world.nestY, zoom: 7.5 };

      const savedAnts = Array.isArray(snap.ants) ? snap.ants : [];
      const selectedAnt: PlayableAntId = snap.selectedAnt || 'worker';
      const beaconMaxDur =
        snap.beacon && typeof snap.beacon.maxDuration === 'number' && snap.beacon.maxDuration > 0
          ? Math.min(180, snap.beacon.maxDuration)
          : BEACON_DURATION_SEC;
      const beacon: PheromoneBeacon | null =
        snap.beacon && Number.isFinite(snap.beacon.x) && Number.isFinite(snap.beacon.y)
          ? {
              x: snap.beacon.x,
              y: snap.beacon.y,
              timeLeft:
                typeof snap.beacon.timeLeft === 'number' && snap.beacon.timeLeft > 0
                  ? Math.min(beaconMaxDur, snap.beacon.timeLeft)
                  : beaconMaxDur,
              maxDuration: beaconMaxDur
            }
          : null;
      const inferredDecile = Math.min(9, Math.floor(world.getDigProgress() * 10));
      return {
        world,
        ants: savedAnts,
        compassCooldown: typeof snap.compassCooldown === 'number' ? snap.compassCooldown : 0,
        selectedAnt,
        camera: cam,
        beacon,
        beaconCooldown:
          typeof snap.beaconCooldown === 'number' && Number.isFinite(snap.beaconCooldown)
            ? Math.max(0, Math.min(BEACON_COOLDOWN_SEC, snap.beaconCooldown))
            : 0,
        crushCooldown:
          typeof snap.crushCooldown === 'number' && Number.isFinite(snap.crushCooldown)
            ? Math.max(0, Math.min(CRUSH_COOLDOWN_SEC, snap.crushCooldown))
            : 0,
        runElapsedSec: typeof snap.runElapsedSec === 'number' && Number.isFinite(snap.runElapsedSec) ? snap.runElapsedSec : 0,
        bonusSpTimerSec:
          typeof snap.bonusSpTimerSec === 'number' && Number.isFinite(snap.bonusSpTimerSec) && snap.bonusSpTimerSec > 0
            ? Math.min(BONUS_SP_INTERVAL_SEC, snap.bonusSpTimerSec)
            : BONUS_SP_INTERVAL_SEC,
        runSpawnsByType: snap.runSpawnsByType && typeof snap.runSpawnsByType === 'object' ? { ...snap.runSpawnsByType } : {},
        runDamageByType: snap.runDamageByType && typeof snap.runDamageByType === 'object' ? { ...snap.runDamageByType } : {},
        respecUsedThisMap: Boolean(snap.respecUsedThisMap),
        crystalEchoDecile:
          typeof snap.crystalEchoDecile === 'number' && Number.isFinite(snap.crystalEchoDecile)
            ? Math.max(0, Math.min(9, Math.floor(snap.crystalEchoDecile)))
            : inferredDecile,
        overdriveTimer:
          typeof snap.overdriveTimer === 'number' && Number.isFinite(snap.overdriveTimer)
            ? Math.max(0, Math.min(OVERDRIVE_DURATION_SEC, snap.overdriveTimer))
            : 0,
        overdriveCooldown:
          typeof snap.overdriveCooldown === 'number' && Number.isFinite(snap.overdriveCooldown)
            ? Math.max(0, Math.min(OVERDRIVE_COOLDOWN_SEC, snap.overdriveCooldown))
            : 0,
        runMaxBurstBlocks:
          typeof snap.runMaxBurstBlocks === 'number' && Number.isFinite(snap.runMaxBurstBlocks)
            ? Math.max(0, Math.floor(snap.runMaxBurstBlocks))
            : 0,
        runSugarFoundSec:
          typeof snap.runSugarFoundSec === 'number' && Number.isFinite(snap.runSugarFoundSec)
            ? snap.runSugarFoundSec
            : null,
        runFarthestDist:
          typeof snap.runFarthestDist === 'number' && Number.isFinite(snap.runFarthestDist)
            ? Math.max(0, snap.runFarthestDist)
            : 0,
        runFarthestAntType: snap.runFarthestAntType || null
      };
    } catch {
      return null;
    }
  }

  /** Saves complete mid-map state (pixel terrain, tunnels, fog, ants, skills, camera) to localStorage (~15-30 KB)! */
  saveRunProgress(): boolean {
    if (this.skillTree.activeChallenge || this.isProceduralRift) return false;
    if (!this.hasActiveRun && this.world.stats.dugBreakable === 0 && this.ants.ants.length === 0) {
      return false;
    }
    try {
      this.skillTree.flushPendingSave();
      const payload: ActiveRunSnapshot = {
        v: 1,
        savedAt: Date.now(),
        world: this.world.exportSnapshot(),
        ants: this.ants.ants.map((a) => ({ ...a })),
        compassCooldown: this.ants.compassCooldown,
        selectedAnt: this.selectedAnt || 'worker',
        camera: { ...this.camera },
        beacon: this.beacon ? { ...this.beacon } : null,
        beaconCooldown: this.beaconCooldown,
        crushCooldown: this.crushCooldown,
        runElapsedSec: this.runElapsedSec,
        bonusSpTimerSec: this.bonusSpTimerSec,
        runSpawnsByType: { ...this.runSpawnsByType },
        runDamageByType: { ...this.runDamageByType },
        respecUsedThisMap: this.respecUsedThisMap,
        crystalEchoDecile: this.crystalEchoDecile,
        overdriveTimer: this.overdriveTimer,
        overdriveCooldown: this.overdriveCooldown,
        runMaxBurstBlocks: this.runMaxBurstBlocks,
        runSugarFoundSec: this.runSugarFoundSec,
        runFarthestDist: this.runFarthestDist,
        runFarthestAntType: this.runFarthestAntType
      };
      localStorage.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(payload));
      this.hasActiveRun = true;
      return true;
    } catch {
      return false;
    }
  }

  clearSavedRun() {
    this.hasActiveRun = false;
    try {
      localStorage.removeItem(ACTIVE_RUN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  hasResumableRun(): boolean {
    return (
      this.hasActiveRun ||
      this.world.stats.dugBreakable > 0 ||
      this.ants.ants.length > 0 ||
      this.world.stats.crystalsCollected > 0
    );
  }

  getSavedRunSummary(): { levelId: string; levelName: string; digPct: number } | null {
    if (!this.hasResumableRun()) return null;
    const { stats, level } = this.world;
    const digPct =
      stats.totalBreakable > 0
        ? Math.min(100, Math.round((stats.dugBreakable / stats.totalBreakable) * 100))
        : 0;
    return { levelId: level.id, levelName: loc(level.name, level.nameEn), digPct };
  }

  isTouchControlMode(): boolean {
    return isTouchPrimaryDevice() || this.usedTouchInput;
  }

  markTouchInput() {
    this.usedTouchInput = true;
  }

  private isAntDepleted(type: PlayableAntId, stats = this.skillTree.getColonyStats()): boolean {
    if (type === 'compass') return this.ants.compassCooldown > 0;
    return this.ants.countPlayerByType(type) >= this.ants.getMaxActive(type, stats);
  }

  private updateCanvasCursor() {
    if (this.beaconMode) {
      this.canvas.style.cursor = 'cell';
    } else if (this.selectedAnt === null) {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  toggleBeaconMode() {
    if (this.skillTree.activeChallenge?.modifiers.disableTools || this.skillTree.getColonyStats().doctrineDisableBeacon) {
      this.callbacks.onToast(t('challengeToolsLocked'));
      return;
    }
    if (this.beaconMode) {
      this.beaconMode = false;
      this.updateCanvasCursor();
      this.callbacks.onHudSync();
      return;
    }
    if (this.beacon && this.beacon.timeLeft > 0) {
      this.callbacks.onToast(t('toastBeaconActive', { sec: Math.ceil(this.beacon.timeLeft) }));
      return;
    }
    if (this.beaconCooldown > 0) {
      const sec = Math.ceil(this.beaconCooldown);
      const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      this.callbacks.onToast(t('toastBeaconCd', { time }));
      return;
    }
    this.beaconMode = true;
    if (this.isTouchControlMode()) {
      this.selectedAnt = null;
    }
    this.isAimingAnt = false;
    this.aimPreview = null;
    this.updateCanvasCursor();
    this.callbacks.onToast(t('toastBeaconPlace'));
    this.callbacks.onHudSync();
  }

  clearBeacon() {
    this.beacon = null;
    this.beaconMode = false;
    this.updateCanvasCursor();
    this.callbacks.onHudSync();
  }

  /** Squashes every active ant on the map with a 60-second cooldown! */
  crushAllAnts(): { ok: boolean; count: number; cooldown?: number } {
    if (this.crushCooldown > 0) {
      const sec = Math.ceil(this.crushCooldown);
      const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      this.callbacks.onToast(t('toastCrushCd', { time }));
      return { ok: false, count: 0, cooldown: this.crushCooldown };
    }
    const count = this.ants.crushAllAnts(this.particles);
    if (count === 0) {
      this.callbacks.onToast(t('toastCrushEmpty'));
      return { ok: false, count: 0 };
    }
    this.crushCooldown = CRUSH_COOLDOWN_SEC;
    if (count >= 8) {
      this.skillTree.unlockAchievement('crush_master');
    }
    this.cameraShake = Math.max(this.cameraShake, 4.5);
    this.audio.ensureStarted();
    this.audio.playCrushAll();
    this.saveRunProgress();
    this.callbacks.onToast(t('toastCrushed', { n: count }));
    this.callbacks.onHudSync();
    return { ok: true, count };
  }

  /** Triggers the Blessing-unlocked Colony Overdrive Pulse (10s ×2 speed & +2 dmg, 90s CD)! */
  triggerOverdrivePulse(): boolean {
    if (!this.skillTree.hasBlessing('blessing_overdrive_pulse')) return false;
    if (this.overdriveTimer > 0) {
      this.callbacks.onToast(t('toastOverdriveActive', { sec: Math.ceil(this.overdriveTimer) }));
      return false;
    }
    if (this.overdriveCooldown > 0) {
      const sec = Math.ceil(this.overdriveCooldown);
      const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      this.callbacks.onToast(t('toastOverdriveCd', { time }));
      return false;
    }
    this.overdriveTimer = OVERDRIVE_DURATION_SEC;
    this.overdriveCooldown = OVERDRIVE_COOLDOWN_SEC;
    this.cameraShake = Math.max(this.cameraShake, 3.8);
    this.audio.ensureStarted();
    this.audio.playOverdrivePulse();
    for (let i = 0; i < this.ants.ants.length; i++) {
      const a = this.ants.ants[i];
      this.particles.spawn(a.x, a.y, 255, 224, 96, 4, 20, 0.75, 1.5);
    }
    this.callbacks.onToast(t('toastOverdriveGo'));
    this.callbacks.onHudSync();
    return true;
  }

  private getBonusSpIntervalSec(): number {
    return this.skillTree.hasBlessing('blessing_royal_harvest') ? 210 : BONUS_SP_INTERVAL_SEC;
  }

  private getExtraOutpostsForLevel(level: LevelDefinition): number {
    if (!this.skillTree.hasBlessing('blessing_outpost_early')) return 0;
    const idx = level.levelIndex ?? 0;
    if (idx >= 8) return 1;
    if (idx >= 4) return 2;
    return 0;
  }

  /** Applies dynamic world-level colony upgrades (such as "Чутьё колонии" vision radius & Blessings)! */
  syncWorldUpgrades() {
    const stats = this.skillTree.getColonyStats();
    const baseVision = this.skillTree.hasMutation('far_sense') ? 36 : 22;
    this.world.setRevealRadius(baseVision + stats.visionBonusPx);
    this.world.sporeChainActive = this.skillTree.hasBlessing('blessing_spore_chain');
  }

  /** Dynamic minimum zoom so even 5× giant maps (2080×1360) can zoom all the way out cleanly! */
  getMinZoom(): number {
    const fit = Math.min((this.viewW * 0.88) / Math.max(1, this.world.width), (this.viewH * 0.78) / Math.max(1, this.world.height));
    return Math.min(1.0, Math.max(0.32, fit * 0.85));
  }

  /** Assigns role & optional bonus ant class to a captured Subterranean Outpost! */
  assignOutpostRole(outpostId: number, role: OutpostRole, antType?: OutpostAntChoice): boolean {
    const outpost = this.world.outposts.find((o) => o.id === outpostId && o.captured);
    if (!outpost) return false;
    const prevRole = outpost.role || 'barracks';
    if (role !== 'barracks' || (antType && outpost.assignedAnt && outpost.assignedAnt !== antType)) {
      this.ants.killOutpostAnts(outpostId, this.particles);
    }
    outpost.role = role;
    if (role === 'barracks') {
      if (antType) outpost.assignedAnt = antType;
      outpost.spawnTimer = 0.2;
    } else if (role === 'synthesizer') {
      outpost.assignedAnt = null;
      if (prevRole !== 'synthesizer') outpost.synthTimer = 90;
    } else {
      outpost.assignedAnt = null;
    }
    this.saveRunProgress();
    this.callbacks.onHudSync();
    return true;
  }

  assignOutpostAnt(outpostId: number, antType: OutpostAntChoice): boolean {
    return this.assignOutpostRole(outpostId, 'barracks', antType);
  }

  /** Keeps camera neatly bounded near the map artwork (tightly framed on 100% cleared maps so you can't drift far into void!) */
  clampCamera() {
    const w = this.world.width;
    const h = this.world.height;
    const z = Math.max(this.getMinZoom(), this.camera.zoom);
    const halfViewW = (this.viewW * 0.5) / z;
    const halfViewH = (this.viewH * 0.5) / z;

    if (this.world.stats.mapCleared) {
      // Strict framing on 100% cleared masterpiece: artwork always stays comfortably centered/in-bounds!
      const marginX = Math.max(14, w * 0.08);
      const marginY = Math.max(14, h * 0.08);
      const maxOffX = Math.max(marginX, w * 0.5 - halfViewW + marginX);
      const maxOffY = Math.max(marginY, h * 0.5 - halfViewH + marginY);
      this.camera.x = Math.max(w * 0.5 - maxOffX, Math.min(w * 0.5 + maxOffX, this.camera.x));
      this.camera.y = Math.max(h * 0.5 - maxOffY, Math.min(h * 0.5 + maxOffY, this.camera.y));
    } else {
      const padX = Math.max(40, w * 0.14);
      const padY = Math.max(40, h * 0.14);
      this.camera.x = Math.max(-padX, Math.min(w + padX, this.camera.x));
      this.camera.y = Math.max(-padY, Math.min(h + padY, this.camera.y));
    }
  }

  zoomBy(factor: number) {
    this.cameraEaseTarget = null;
    this.camera.zoom = Math.max(this.getMinZoom(), Math.min(28, this.camera.zoom * factor));
    this.clampCamera();
    this.needsPausedRender = true;
    if (this.camera.zoom >= 16) {
      this.skillTree.unlockAchievement('zoom_macro');
    }
    this.callbacks.onZoomInteract();
  }

  start() {
    this.lastWallMs = Date.now();
    const stepWallClock = () => {
      const now = Date.now();
      const rawDt = Math.max(0, (now - this.lastWallMs) / 1000);
      this.lastWallMs = now;
      if (this.paused || rawDt <= 0) return;

      // Hard frame budget prevents spiral-of-death freezes on massive 2080x1360 maps!
      const maxSimCatchup = document.hidden ? 3.0 : 0.15;
      let rem = Math.min(rawDt, maxSimCatchup);
      const startMs = performance.now();
      while (rem > 0) {
        const step = Math.min(0.05, rem);
        this.update(step);
        rem -= step;
        if (performance.now() - startMs >= 22) break;
      }
      if (rawDt > 3.0) {
        const extra = rawDt - 3.0;
        this.ants.compassCooldown = Math.max(0, this.ants.compassCooldown - extra);
        this.crushCooldown = Math.max(0, this.crushCooldown - extra);
        if (!this.world.stats.mapCleared) {
          this.bonusSpTimerSec -= extra;
          let extraTicks = 0;
          const interval = this.getBonusSpIntervalSec();
          while (this.bonusSpTimerSec <= 0) {
            this.bonusSpTimerSec += interval;
            extraTicks++;
          }
          if (extraTicks > 0) {
            const perTick = 1 + this.skillTree.getColonyStats().crystalBonus;
            const gained = extraTicks * perTick;
            this.skillTree.addSkillPoints(gained);
            this.callbacks.onToast(t('toastSpGain', { n: gained }));
          }
        }
        if (this.beacon) {
          this.beacon.timeLeft -= extra;
          if (this.beacon.timeLeft <= 0) {
            const overflow = -this.beacon.timeLeft;
            this.beacon = null;
            this.beaconCooldown = Math.max(0, this.skillTree.getColonyStats().beaconCooldownSec - overflow);
          }
        } else if (this.beaconCooldown > 0) {
          this.beaconCooldown = Math.max(0, this.beaconCooldown - extra);
        }
        this.callbacks.onHudSync();
      }
    };

    // Unthrottled Web Worker background heartbeat keeps simulation & cooldowns alive on desktop/local builds;
    // disabled on web store portals (hideExternalLinks / Y8) where hidden tabs MUST strictly pause gameplay!
    if (!this.unsubBgTick && !hideExternalLinks) {
      this.unsubBgTick = subscribeBackgroundTick(() => {
        if (document.hidden && !this.isEffectivelyPaused()) stepWallClock();
      });
    }

    const loop = () => {
      if (!this.isEffectivelyPaused()) {
        stepWallClock();
        this.render();
        this.needsPausedRender = true;
      } else {
        this.lastWallMs = Date.now();
        if (this.needsPausedRender && !this.introActive) {
          this.render();
          this.needsPausedRender = false;
        }
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private isEffectivelyPaused(): boolean {
    return this.paused || this.focusPaused || this.adPaused;
  }

  /** Portal SDK hook: pause gameplay & mute audio strictly inside ad callbacks */
  setExternalPause(paused: boolean) {
    this.adPaused = paused;
    this.audio.setAdMuted(paused);
    if (paused) {
      this.heldKeys.clear();
    } else {
      this.lastWallMs = Date.now();
    }
  }

  destroy() {
    this.clearSugarBurstTimers();
    this.skillTree.flushPendingSave();
    cancelAnimationFrame(this.rafId);
    if (this.unsubBgTick) {
      this.unsubBgTick();
      this.unsubBgTick = null;
    }
  }

  cancelPendingCinematics() {
    this.clearSugarBurstTimers();
    this.sugarBurstTime = -1;
    this.artifactBurst = null;
  }

  private clearSugarBurstTimers() {
    for (const id of this.sugarBurstTimers) window.clearTimeout(id);
    this.sugarBurstTimers = [];
  }

  private pickUncollectedArtifact(levelId: string): ArtifactDef | null {
    const def = getArtifactForLevel(levelId);
    if (!def || this.skillTree.hasArtifact(def.id)) return null;
    return def;
  }

  /** Smoothly eases the camera from wide view down into close-up nest focus right after the chapter intro! */
  playNestRevealBurst() {
    const { nestX, nestY } = this.world;
    const fitZoom = Math.min((this.viewW * 0.88) / this.world.width, (this.viewH * 0.8) / this.world.height);
    const closeZoom = Math.max(7.2, Math.min(11.5, fitZoom * 3.4));
    this.camera.x = nestX;
    this.camera.y = nestY;
    this.camera.zoom = Math.max(2.6, closeZoom * 0.45);
    this.cameraEaseTarget = { x: nestX, y: nestY, zoom: closeZoom };

    [0, 1, 2].forEach((step) => {
      setTimeout(() => {
        if (this.paused) return;
        this.audio.playRevealPop(step);
        this.particles.spawn(nestX, nestY, 95, 255, 165, 8 + step * 4, 18 + step * 8, 0.7, 1.5);
      }, step * 110);
    });
  }

  /** Smoothly eases the camera out to frame the entire shimmering masterpiece */
  easeCameraToFullMap() {
    const fitZoom = Math.min((this.viewW * 0.88) / this.world.width, (this.viewH * 0.74) / this.world.height);
    this.cameraEaseTarget = {
      x: this.world.width * 0.5,
      y: this.world.height * 0.5,
      zoom: Math.max(this.getMinZoom(), Math.min(4.2, fitZoom))
    };
  }

  loadLevel(levelId: string, resetSkills = true) {
    if (!this.skillTree.isLevelUnlocked(levelId)) {
      this.callbacks.onToast(t('toastPrevMapLocked'));
      return;
    }
    const level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    if (resetSkills) {
      this.skillTree.resetTreeForNewLevel(level.id);
      this.selectedAnt = this.isTouchControlMode() ? null : 'worker';
    } else {
      this.skillTree.recordLevelStart(level.id);
      if (this.isTouchControlMode()) this.selectedAnt = null;
    }
    const artDef = this.pickUncollectedArtifact(level.id);
    this.world = new World(
      level,
      this.skillTree.hasMutation('far_sense'),
      artDef,
      false,
      this.skillTree.state.settings.parasitesEnabled !== false,
      this.getExtraOutpostsForLevel(level),
      this.skillTree.hasBlessing('blessing_spore_chain'),
      this.skillTree.hasBlessing('blessing_royal_harvest'),
      1,
      this.skillTree.getColonyStats().doctrineExtraFindsMult || 1
    );
    // Reuse existing WorldRenderer canvases & starfield cache so switching maps avoids heavy GPU realloc/GC stalls on mobile!
    this.renderer.resizeWorld(this.world.width, this.world.height);
    this.ants.clear();
    this.particles.particles = [];
    this.clearSugarBurstTimers();
    this.sugarBurstTime = -1;
    this.artifactBurst = null;
    this.clearCrumbleTime = -1;
    this.cameraShake = 0;
    this.cameraEaseTarget = null;
    this.beacon = null;
    this.beaconMode = false;
    this.beaconCooldown = 0;
    this.crushCooldown = 0;
    this.overdriveTimer = 0;
    this.overdriveCooldown = 0;
    this.crystalEchoDecile = 0;
    this.sugarRushTimer = 0;
    this.runElapsedSec = 0;
    this.bonusSpTimerSec = this.getBonusSpIntervalSec();
    this.runSpawnsByType = {};
    this.runDamageByType = {};
    this.resetRunChronicle();
    this.respecUsedThisMap = false;
    this.isProceduralRift = false;
    this.challengeTimeLeft = null;
    this.challengeEnded = false;
    this.overviewActive = false;
    this.overviewPrevCam = null;
    this.floatingTexts = [];
    this.sonarPulses = [];
    this.tapRipples = [];
    this.seismicWaves = [];
    this.comboStep = 0;
    this.comboTimer = 0;
    this.remainingRadar = [];
    this.radarRefreshAccum = 0;
    this.timelapse.reset(this.world);
    this.lastLaunchWorld = null;
    this.fireworkAccum = 0;
    this.autoSaveAccum = 0;
    this.hasActiveRun = true;
    this.updateCanvasCursor();
    this.resetCamera();
    this.callbacks.onHudSync();

    const startSp = this.skillTree.state.skillPoints;
    const lvlName = loc(level.name, level.nameEn);
    if (resetSkills && startSp > 0) {
      this.callbacks.onToast(t('toastLevelStartSp', { name: lvlName, sp: startSp }));
    } else {
      this.callbacks.onToast(t('toastLevelStart', { name: lvlName }));
    }
  }

  /** Launches a freshly generated Endless Procedural Rift map (8 sculptural monuments, corner Easter eggs & Depth Floors)! */
  startProceduralRift(seed = Math.floor(1000 + Math.random() * 8999), floor = 1) {
    // Save active Classic run before entering Endless Rift so Classic progress & tree are never lost!
    if (!this.skillTree.activeChallenge && !this.isProceduralRift && this.hasResumableRun()) {
      this.saveRunProgress();
    }
    const safeFloor = Math.max(1, Math.floor(floor));
    this.riftSeed = seed;
    this.riftFloor = safeFloor;
    const riftLevel = createProceduralRiftLevel(seed, safeFloor);
    this.skillTree.beginRift();
    this.selectedAnt = this.isTouchControlMode() ? null : 'worker';
    this.world = new World(
      riftLevel,
      this.skillTree.hasMutation('far_sense'),
      null,
      false,
      this.skillTree.state.settings.parasitesEnabled !== false,
      0,
      this.skillTree.hasBlessing('blessing_spore_chain'),
      this.skillTree.hasBlessing('blessing_royal_harvest'),
      1,
      this.skillTree.getColonyStats().doctrineExtraFindsMult || 1
    );
    this.renderer.resizeWorld(this.world.width, this.world.height);
    this.ants.clear();
    this.particles.particles = [];
    this.clearSugarBurstTimers();
    this.sugarBurstTime = -1;
    this.artifactBurst = null;
    this.clearCrumbleTime = -1;
    this.cameraShake = 0;
    this.cameraEaseTarget = null;
    this.beacon = null;
    this.beaconMode = false;
    this.beaconCooldown = 0;
    this.crushCooldown = 0;
    this.overdriveTimer = 0;
    this.overdriveCooldown = 0;
    this.crystalEchoDecile = 0;
    this.sugarRushTimer = 0;
    this.runElapsedSec = 0;
    this.bonusSpTimerSec = this.getBonusSpIntervalSec();
    this.runSpawnsByType = {};
    this.runDamageByType = {};
    this.resetRunChronicle();
    this.respecUsedThisMap = false;
    this.isProceduralRift = true;
    this.challengeTimeLeft = null;
    this.challengeEnded = false;
    this.overviewActive = false;
    this.overviewPrevCam = null;
    this.floatingTexts = [];
    this.sonarPulses = [];
    this.tapRipples = [];
    this.seismicWaves = [];
    this.comboStep = 0;
    this.comboTimer = 0;
    this.remainingRadar = [];
    this.radarRefreshAccum = 0;
    this.timelapse.reset(this.world);
    this.lastLaunchWorld = null;
    this.fireworkAccum = 0;
    this.autoSaveAccum = 0;
    this.hasActiveRun = false;
    this.updateCanvasCursor();
    this.resetCamera();
    this.callbacks.onHudSync();
    this.callbacks.onToast(t('toastLevelStart', { name: loc(riftLevel.name, riftLevel.nameEn) }));
  }

  /** Interactive "Tap the Glass" empty-tunnel ripple that wakes & briefly speeds up nearby free ants! */
  triggerTapGlass(wx: number, wy: number) {
    const gx = Math.round(wx);
    const gy = Math.round(wy);
    if (!this.world.inBounds(gx, gy) || this.world.getCell(gx, gy) !== CellType.Empty) return;
    if (this.tapRipples.length > 8) this.tapRipples.shift();
    this.tapRipples.push({ x: wx, y: wy, life: 0.65, maxLife: 0.65, color: '#8ef5d4' });
    this.audio.playTapGlass();
    for (let i = 0; i < this.ants.ants.length; i++) {
      const a = this.ants.ants[i];
      const dx = a.x - wx;
      const dy = a.y - wy;
      if (dx * dx + dy * dy <= 28 * 28) {
        a.tapBoostTimer = Math.max(a.tapBoostTimer || 0, 1.25);
        if (a.type === 'worker' || a.type === 'brood') {
          a.angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.5;
        }
      }
    }
  }

  /** Launches a Challenge run on one of the existing maps without touching Classic saved progress! */
  startChallenge(def: ChallengeDef) {
    // Save current classic run before entering challenge
    if (!this.skillTree.activeChallenge && !this.isProceduralRift && this.hasResumableRun()) {
      this.saveRunProgress();
    }
    this.isProceduralRift = false;
    const level = LEVELS.find((l) => l.id === def.levelId) || LEVELS[0];
    this.skillTree.beginChallenge(def);
    const defaultAnt: PlayableAntId = def.modifiers.allowedAnts?.[0] || 'worker';
    this.selectedAnt = this.isTouchControlMode() ? null : defaultAnt;
    this.world = new World(
      level,
      this.skillTree.hasMutation('far_sense'),
      null,
      false,
      this.skillTree.state.settings.parasitesEnabled !== false,
      0,
      this.skillTree.hasBlessing('blessing_spore_chain'),
      this.skillTree.hasBlessing('blessing_royal_harvest'),
      def.modifiers.rockHpMult || 1
    );
    this.renderer.resizeWorld(this.world.width, this.world.height);
    this.ants.clear();
    this.particles.particles = [];
    this.clearSugarBurstTimers();
    this.sugarBurstTime = -1;
    this.artifactBurst = null;
    this.clearCrumbleTime = -1;
    this.cameraShake = 0;
    this.cameraEaseTarget = null;
    this.beacon = null;
    this.beaconMode = false;
    this.beaconCooldown = 0;
    this.crushCooldown = 0;
    this.overdriveTimer = 0;
    this.overdriveCooldown = 0;
    this.crystalEchoDecile = 0;
    this.sugarRushTimer = 0;
    this.runElapsedSec = 0;
    this.bonusSpTimerSec = this.getBonusSpIntervalSec();
    this.runSpawnsByType = {};
    this.runDamageByType = {};
    this.resetRunChronicle();
    this.respecUsedThisMap = false;
    this.challengeTimeLeft = def.modifiers.timeLimitSec ?? null;
    this.challengeEnded = false;
    this.overviewActive = false;
    this.overviewPrevCam = null;
    this.floatingTexts = [];
    this.sonarPulses = [];
    this.tapRipples = [];
    this.seismicWaves = [];
    this.comboStep = 0;
    this.comboTimer = 0;
    this.remainingRadar = [];
    this.radarRefreshAccum = 0;
    this.timelapse.reset(this.world);
    this.lastLaunchWorld = null;
    this.fireworkAccum = 0;
    this.autoSaveAccum = 0;
    this.updateCanvasCursor();
    this.resetCamera();
    this.callbacks.onHudSync();
  }

  /** Exits an active Challenge or Endless Rift and cleanly restores the player's Classic run snapshot if present */
  exitChallengeAndRestore() {
    const wasChallenge = Boolean(this.skillTree.activeChallenge);
    const wasRift = this.isProceduralRift || this.skillTree.activeRift;
    if (!wasChallenge && !wasRift) return;
    if (wasChallenge) this.skillTree.endChallenge();
    if (wasRift) this.skillTree.endRift();
    this.isProceduralRift = false;
    this.challengeTimeLeft = null;
    this.challengeEnded = false;
    this.clearSugarBurstTimers();
    this.sugarBurstTime = -1;
    this.artifactBurst = null;
    const restored = this.tryRestoreSavedRun();
    if (restored) {
      this.world = restored.world;
      this.renderer.resizeWorld(this.world.width, this.world.height);
      this.ants.restoreState(restored.ants, restored.compassCooldown);
      this.selectedAnt = this.isTouchControlMode() ? null : restored.selectedAnt;
      this.camera = restored.camera;
      this.beacon = restored.beacon;
      this.beaconCooldown = restored.beaconCooldown;
      this.crushCooldown = restored.crushCooldown;
      this.runElapsedSec = restored.runElapsedSec;
      this.bonusSpTimerSec = restored.bonusSpTimerSec;
      this.runSpawnsByType = restored.runSpawnsByType;
      this.runDamageByType = restored.runDamageByType;
      this.respecUsedThisMap = restored.respecUsedThisMap;
      this.crystalEchoDecile = restored.crystalEchoDecile;
      this.overdriveTimer = restored.overdriveTimer;
      this.overdriveCooldown = restored.overdriveCooldown;
      this.runMaxBurstBlocks = restored.runMaxBurstBlocks;
      this.runSugarFoundSec = restored.runSugarFoundSec;
      this.runFarthestDist = restored.runFarthestDist;
      this.runFarthestAntType = restored.runFarthestAntType;
      this.hasActiveRun = true;
    } else {
      const targetId = this.skillTree.isLevelUnlocked(this.skillTree.state.currentLevelId)
        ? this.skillTree.state.currentLevelId
        : LEVELS[0].id;
      this.loadLevel(targetId, false);
      this.hasActiveRun = false;
    }
    this.floatingTexts = [];
    this.sonarPulses = [];
    this.tapRipples = [];
    this.seismicWaves = [];
    this.artResonanceWaves = [];
    this.remainingRadar = [];
    this.overviewActive = false;
    this.overviewPrevCam = null;
    this.callbacks.onHudSync();
  }

  /** Resets the Skill Tree once per map, refunding 100% of spent SP & clearing now-locked ants */
  respecSkillTree(): { ok: boolean; refundedSp: number; alreadyUsed?: boolean } {
    if (this.respecUsedThisMap) return { ok: false, refundedSp: 0, alreadyUsed: true };
    const res = this.skillTree.respecRunTree();
    if (!res.ok) return { ok: false, refundedSp: 0 };
    this.respecUsedThisMap = true;
    // Remove active ants whose class is no longer unlocked after respec & dismount any Rider links
    this.ants.ants = this.ants.ants.filter((a) => {
      a.ridingAntId = undefined;
      a.riderBuffed = false;
      if (a.type === 'brood' || a.type === 'beetle') return this.skillTree.isAntUnlocked('queen');
      return this.skillTree.isAntUnlocked(a.type);
    });
    if (this.selectedAnt && !this.skillTree.isAntUnlocked(this.selectedAnt)) {
      this.selectedAnt = this.isTouchControlMode() ? null : (this.skillTree.activeChallenge?.modifiers.allowedAnts?.[0] || 'worker');
    }
    this.saveRunProgress();
    this.callbacks.onHudSync();
    return { ok: true, refundedSp: res.refundedSp };
  }

  /** Smoothly zooms out to view the entire map, or returns to the previous camera position */
  setOverview(active: boolean) {
    if (active === this.overviewActive) return;
    if (active) {
      this.overviewPrevCam = { ...this.camera };
      this.overviewActive = true;
      this.easeCameraToFullMap();
    } else {
      this.overviewActive = false;
      if (this.overviewPrevCam) {
        this.cameraEaseTarget = { ...this.overviewPrevCam };
        this.overviewPrevCam = null;
      }
    }
    this.callbacks.onHudSync();
  }

  toggleOverview() {
    this.setOverview(!this.overviewActive);
  }

  spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    if (this.floatingTexts.length > 28) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
      vy: -7.5,
      scale
    });
  }

  selectAnt(type: PlayableAntId, allowDeselect = false) {
    if (!this.skillTree.isAntUnlocked(type)) return;
    if (allowDeselect && this.selectedAnt === type) {
      this.selectedAnt = null;
      this.isAimingAnt = false;
      this.aimPreview = null;
      this.updateCanvasCursor();
      this.callbacks.onHudSync();
      return;
    }
    if (this.isTouchControlMode()) {
      const stats = this.skillTree.getColonyStats();
      if (type === 'compass' && this.ants.compassCooldown > 0) {
        const sec = Math.ceil(this.ants.compassCooldown);
        const m = Math.floor(sec / 60);
        const s = String(sec % 60).padStart(2, '0');
        this.callbacks.onToast(t('toastBloodhoundCd', { time: `${m}:${s}` }));
        this.selectedAnt = null;
        this.beaconMode = false;
        this.updateCanvasCursor();
        this.callbacks.onHudSync();
        return;
      }
      if (type !== 'compass' && this.ants.countPlayerByType(type) >= this.ants.getMaxActive(type, stats)) {
        const cfg = ANT_TYPES[type];
        const cap = this.ants.getMaxActive(type, stats);
        this.callbacks.onToast(t('toastAntCap', { name: loc(cfg.name, cfg.nameEn), cap }));
        this.selectedAnt = null;
        this.beaconMode = false;
        this.updateCanvasCursor();
        this.callbacks.onHudSync();
        return;
      }
    }
    this.selectedAnt = type;
    this.beaconMode = false;
    this.isAimingAnt = false;
    this.aimPreview = null;
    this.updateCanvasCursor();
    this.callbacks.onHudSync();
  }

  resetCamera() {
    const fitZoom = Math.min((this.viewW * 0.92) / this.world.width, (this.viewH * 0.84) / this.world.height);
    // Start nicely zoomed in on the central nest so Layer 1 pixel details are crisp & intimate!
    this.camera.zoom = Math.max(6.8, Math.min(10.5, fitZoom * 3.2));
    this.camera.x = this.world.nestX;
    this.camera.y = this.world.nestY;
    this.needsPausedRender = true;
  }

  resize() {
    this.viewW = Math.max(1, window.innerWidth);
    this.viewH = Math.max(1, window.innerHeight);
    const baseDpr = getOptimalDpr();
    const scale = getCanvasRenderScale(
      this.skillTree.state.settings.resolution,
      this.viewW,
      this.viewH,
      baseDpr
    );
    this.canvas.width = Math.max(1, Math.floor(this.viewW * scale));
    this.canvas.height = Math.max(1, Math.floor(this.viewH * scale));
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.needsPausedRender = true;
  }

  private screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const wx = (sx - this.viewW * 0.5) / this.camera.zoom + this.camera.x;
    const wy = (sy - this.viewH * 0.5) / this.camera.zoom + this.camera.y;
    return { x: wx, y: wy };
  }

  private markInteracted() {
    if (!this.interacted) {
      this.interacted = true;
      this.audio.ensureStarted();
      this.callbacks.onFirstInteract();
    }
  }

  /** Golden fireworks burst directly over the Nest for Easter Egg #4 ("Поклон Гнезду")! */
  triggerNestFireworks() {
    const nx = this.world.nestX;
    const ny = this.world.nestY;
    this.particles.spawn(nx, ny, 255, 226, 98, 28, 42, 1.8, 2.2);
    this.particles.spawn(nx, ny, 120, 255, 196, 18, 34, 1.6, 1.9);
    this.particles.spawn(nx, ny, 255, 168, 245, 14, 28, 1.5, 1.7);
  }

  private deployAntAt(wx: number, wy: number, angleOverride?: number, dragged = false) {
    if (!this.selectedAnt) {
      this.triggerTapGlass(wx, wy);
      return;
    }
    const antType = this.selectedAnt;
    this.markInteracted();

    const stats = this.skillTree.getColonyStats();
    let spawn = this.world.findNearestEmpty(wx, wy, 30);
    if (!spawn && stats.beaconForwardSpawn && this.beacon && Math.hypot(wx - this.beacon.x, wy - this.beacon.y) <= 26) {
      spawn = this.world.findNearestEmpty(this.beacon.x, this.beacon.y, 44);
    }
    if (!spawn) {
      spawn = { x: this.world.nestX, y: this.world.nestY };
    }

    const angle =
      angleOverride !== undefined
        ? angleOverride
        : Math.hypot(wx - spawn.x, wy - spawn.y) > 2
          ? Math.atan2(wy - spawn.y, wx - spawn.x)
          : -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;

    const res = this.ants.spawnAnt(antType, spawn.x, spawn.y, angle, stats);
    if (!res.ok) {
      this.triggerTapGlass(wx, wy);
    }
    if (res.ok) {
      this.callbacks.onFirstInteract();
      this.hasActiveRun = true;
      this.lastLaunchWorld = { x: spawn.x, y: spawn.y };
      const rgb = ANT_TYPES[antType].rgb;
      this.particles.spawn(spawn.x, spawn.y, rgb[0], rgb[1], rgb[2], 5, 16, 0.5, 1.4);
      this.skillTree.recordAntSpawn(antType);
      this.runSpawnsByType[antType] = (this.runSpawnsByType[antType] || 0) + 1;
      if (antType === 'warrior') {
        this.callbacks.onWarriorDeploy?.(dragged);
      }
      if (antType === 'phantom') {
        this.skillTree.unlockAchievement('secret_ant_summon');
      }
      if (antType === 'compass') {
        this.audio.playCompassLaunch();
        this.skillTree.unlockAchievement('use_compass');
        this.callbacks.onToast(t('toastBloodhoundGo'));
      } else {
        this.audio.playSpawn();
      }
      // On mobile/touch: auto-deselect back to Pan mode as soon as you run out of this ant!
      if (this.isTouchControlMode() && this.isAntDepleted(antType, stats)) {
        this.selectedAnt = null;
        this.updateCanvasCursor();
      }
      this.callbacks.onHudSync();
    } else if (res.reason === 'cooldown') {
      const sec = Math.ceil(this.ants.compassCooldown);
      const m = Math.floor(sec / 60);
      const s = String(sec % 60).padStart(2, '0');
      this.callbacks.onToast(t('toastBloodhoundCd', { time: `${m}:${s}` }));
      if (this.isTouchControlMode()) {
        this.selectedAnt = null;
        this.updateCanvasCursor();
        this.callbacks.onHudSync();
      }
    } else {
      const cfg = ANT_TYPES[antType];
      const cap = this.ants.getMaxActive(antType, stats);
      this.callbacks.onToast(t('toastAntCap', { name: loc(cfg.name, cfg.nameEn), cap }));
      if (this.isTouchControlMode()) {
        this.selectedAnt = null;
        this.updateCanvasCursor();
        this.callbacks.onHudSync();
      }
    }
  }

  /**
   * Strict close-zoom spatial audio curve for ant chewing & colony sounds:
   * Completely SILENT (0) at wide/normal map view, fading in smoothly ONLY when zoomed in close
   * to the active chewing ants near the viewport center!
   */
  private computeAntAudioIntensity(points: { x: number; y: number }[]): number {
    if (points.length === 0) return 0;
    const fitZoom = Math.min((this.viewW * 0.9) / this.world.width, (this.viewH * 0.82) / this.world.height);
    const closeStart = Math.max(7.2, fitZoom * 2.4);
    const closeFull = Math.max(13.5, fitZoom * 4.8);
    if (this.camera.zoom <= closeStart) return 0;
    const zoomNorm = Math.max(0, Math.min(1, (this.camera.zoom - closeStart) / Math.max(3.0, closeFull - closeStart)));
    const zoomFactor = Math.pow(zoomNorm, 1.45);

    const halfW = Math.max(1, this.viewW * 0.48);
    const halfH = Math.max(1, this.viewH * 0.48);
    let bestProx = 0;

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const sx = (pt.x - this.camera.x) * this.camera.zoom;
      const sy = (pt.y - this.camera.y) * this.camera.zoom;
      const nx = Math.abs(sx) / halfW;
      const ny = Math.abs(sy) / halfH;
      if (nx >= 1.0 || ny >= 1.0) continue;
      const dist = Math.min(1, Math.hypot(nx, ny));
      const prox = Math.pow(1 - dist, 1.65);
      if (prox > bestProx) bestProx = prox;
    }
    return zoomFactor * bestProx;
  }

  /** Dramatic Cinematic Sugar Discovery: shake + bullet-time slow-mo + letterbox bars + camera swoop + 4-wave prism fireworks! */
  private triggerEpicSugarCelebration(isNewRecord: boolean) {
    this.clearSugarBurstTimers();
    this.sugarBurstTime = 0;
    this.cameraShake = 8.0;

    // Guarantee the Sugar crystal & wide surrounding subterranean chamber are brightly illuminated on frame 0!
    this.world.exposeSugarChamber(true);

    const foundLevel = this.world.level;
    this.callbacks.onSugarCinematicStart?.(foundLevel);

    const { sugarX, sugarY } = this.world;
    const fitZoom = Math.min((this.viewW * 0.88) / this.world.width, (this.viewH * 0.8) / this.world.height);
    // Scenic cinematic close-up: frames Sugar, approaching tunnels, ants & god-rays cleanly without zooming into dark rock!
    const targetZoom = Math.max(8.5, Math.min(12.5, fitZoom * 3.3));
    this.cameraEaseTarget = { x: sugarX, y: sugarY, zoom: targetZoom };

    // Wave 1 (0ms): Pure white-diamond & gold impact detonation
    this.particles.spawn(sugarX, sugarY, 255, 255, 238, 40, 56, 2.4, 2.7);
    this.particles.spawn(sugarX, sugarY, 165, 248, 255, 26, 44, 2.2, 2.3);
    this.particles.spawn(sugarX, sugarY, 255, 224, 102, 30, 34, 2.6, 2.8);

    // Wave 2 (+380ms): Secondary diamond-cyan concentric burst
    this.sugarBurstTimers.push(
      window.setTimeout(() => {
        if (this.paused) return;
        this.particles.spawn(sugarX, sugarY, 255, 242, 160, 30, 58, 2.4, 2.4);
        this.particles.spawn(sugarX, sugarY, 120, 238, 255, 24, 48, 2.2, 2.1);
      }, 380)
    );

    // Wave 3 (+950ms): 8-point golden crown halo encircling the crystal
    this.sugarBurstTimers.push(
      window.setTimeout(() => {
        if (this.paused) return;
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          this.particles.spawn(
            sugarX + Math.cos(ang) * 7.5,
            sugarY + Math.sin(ang) * 7.5,
            255,
            245,
            180,
            7,
            28,
            1.9,
            2.0
          );
        }
      }, 950)
    );

    // Wave 4 (+1650ms): Ascending prismatic diamond fountain right as the fanfare chord swells!
    this.sugarBurstTimers.push(
      window.setTimeout(() => {
        if (this.paused) return;
        this.particles.spawn(sugarX, sugarY - 2, 230, 165, 255, 26, 48, 2.2, 2.3);
        this.particles.spawn(sugarX, sugarY - 2, 255, 252, 224, 26, 44, 2.3, 2.5);
        this.particles.spawn(sugarX, sugarY - 2, 115, 248, 255, 20, 40, 2.1, 2.1);
      }, 1650)
    );

    // Wave 5 (+2450ms): Final radiant golden star-ring shimmer while player savors the uncovered crystal!
    this.sugarBurstTimers.push(
      window.setTimeout(() => {
        if (this.paused) return;
        this.particles.spawn(sugarX, sugarY, 255, 236, 130, 28, 36, 2.2, 2.4);
        this.particles.spawn(sugarX, sugarY, 185, 250, 255, 18, 32, 2.0, 2.0);
      }, 2450)
    );

    // Give the player a full 3.6 seconds to enjoy the unobstructed cinematic zoom, god-rays & fanfare before opening the reward card!
    this.sugarBurstTimers.push(
      window.setTimeout(() => {
        this.callbacks.onSugarFound(foundLevel, isNewRecord);
      }, 3600)
    );
  }

  /**
   * Smart Auto-Summon AI: picks optimal watertight spawn coordinate & aim vector per ant specialty!
   * - 'nest': spawns near Nest facing nearest interior rock
   * - 'beacon': focuses on active Pheromone Beacon (or last launch point)
   * - 'smart': hunts revealed Crystals/Artifacts/Finds first, aims Warriors at thick Clay/Stone/Obsidian
   *   away from HiddenArt walls, sends Scouts into dark fog, spreads Queens across tunnel hubs,
   *   and launches Bloodhound from the dug tunnel closest to Sugar!
   */
  pickSmartAutoSpawn(antType: PlayableAntId, mode: AutoSummonMode): { x: number; y: number; angle: number } {
    const w = this.world;
    const width = w.width;
    const height = w.height;
    const cells = w.cells;
    const interior = w.interiorMask;
    const revealed = w.revealedMask;
    const nestFallback = w.findNearestEmpty(w.nestX, w.nestY, 16) || { x: w.nestX, y: w.nestY };

    const angleTowardInteriorRock = (sx: number, sy: number): number => {
      let bestAng = Math.random() * Math.PI * 2;
      let bestScore = -1e9;
      for (let d = 0; d < 8; d++) {
        const ang = (d / 8) * Math.PI * 2;
        let score = Math.random() * 0.6;
        for (let step = 1; step <= 6; step++) {
          const px = Math.round(sx + Math.cos(ang) * step);
          const py = Math.round(sy + Math.sin(ang) * step);
          if (!w.inBounds(px, py)) {
            score -= 12;
            break;
          }
          const idx = py * width + px;
          const c = cells[idx] as CellType;
          if (c === CellType.HiddenArt || interior[idx] !== 1) {
            score -= 10;
            break;
          }
          if (c !== CellType.Empty) {
            score += step <= 3 ? 6 : 3;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          bestAng = ang;
        }
      }
      return bestAng;
    };

    // Mode 1: Nest
    if (mode === 'nest') {
      return {
        x: nestFallback.x,
        y: nestFallback.y,
        angle: angleTowardInteriorRock(nestFallback.x, nestFallback.y)
      };
    }

    // Mode 2: Beacon
    if (mode === 'beacon') {
      const anchor = this.beacon || this.lastLaunchWorld || nestFallback;
      const sp = w.findNearestEmpty(anchor.x, anchor.y, 44) || nestFallback;
      const dist = Math.hypot(anchor.x - sp.x, anchor.y - sp.y);
      const ang =
        dist > 2
          ? Math.atan2(anchor.y - sp.y, anchor.x - sp.x) + (Math.random() - 0.5) * 0.45
          : angleTowardInteriorRock(sp.x, sp.y);
      return { x: sp.x, y: sp.y, angle: ang };
    }

    // Mode 2b: Last Manual Click ("Точка клика") — deploys right where the player last clicked!
    if (mode === 'cursor') {
      const anchor = this.lastLaunchWorld || nestFallback;
      const sp = w.findNearestEmpty(anchor.x, anchor.y, 38) || nestFallback;
      return {
        x: sp.x,
        y: sp.y,
        angle: angleTowardInteriorRock(sp.x, sp.y)
      };
    }

    // Mode 2c: Edge Cleanup ("Дочистка краёв") — targets the smallest remaining un-dug rock pockets (cached 1.8s for 60 FPS on Mega-Maps)!
    if (mode === 'cleanup') {
      let rem = this.remainingRadar;
      if (rem.length === 0) {
        const nowClean = performance.now();
        if (this.aiCacheWorld !== w || nowClean - this.aiCleanupCacheAtMs >= 1800) {
          this.aiCleanupCache = w.findRemainingTerrainPoints(8);
          this.aiCleanupCacheAtMs = nowClean;
          this.aiCacheWorld = w;
        }
        rem = this.aiCleanupCache;
      }
      if (rem.length > 0) {
        let bestSpot = rem[Math.floor(Math.random() * rem.length)];
        let bestScore = -1;
        for (let i = 0; i < rem.length; i++) {
          const pt = rem[i];
          let emptyNear = 0;
          for (let dy = -3; dy <= 3; dy += 3) {
            for (let dx = -3; dx <= 3; dx += 3) {
              const nx = pt.x + dx;
              const ny = pt.y + dy;
              if (w.inBounds(nx, ny) && cells[ny * width + nx] === CellType.Empty) emptyNear++;
            }
          }
          const sc = emptyNear + Math.random() * 1.4;
          if (sc > bestScore) {
            bestScore = sc;
            bestSpot = pt;
          }
        }
        const sp = w.findNearestEmpty(bestSpot.x, bestSpot.y, 34) || nestFallback;
        const ang = Math.atan2(bestSpot.y - sp.y, bestSpot.x - sp.x) + (Math.random() - 0.5) * 0.3;
        return { x: sp.x, y: sp.y, angle: ang };
      }
    }

    // Mode 3: Smart Frontier AI
    // 3a. Bloodhound (Ищейка): launch from dug interior cell closest to Sugar!
    if (antType === 'compass') {
      let bestX = nestFallback.x;
      let bestY = nestFallback.y;
      let bestDistSq = Math.pow(bestX - w.sugarX, 2) + Math.pow(bestY - w.sugarY, 2);
      for (let y = 4; y < height - 4; y += 3) {
        const row = y * width;
        for (let x = 4; x < width - 4; x += 3) {
          const idx = row + x;
          if (interior[idx] === 1 && cells[idx] === CellType.Empty) {
            const dx = x - w.sugarX;
            const dy = y - w.sugarY;
            const dSq = dx * dx + dy * dy;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestX = x;
              bestY = y;
            }
          }
        }
      }
      return {
        x: bestX,
        y: bestY,
        angle: Math.atan2(w.sugarY - bestY, w.sugarX - bestX)
      };
    }

    // Refresh cached treasures & digging frontier at most ONCE every 1.8s (cuts Smart Auto-Spawn CPU by 50-100x on 2080x1360!)
    const nowMs = performance.now();
    if (this.aiCacheWorld !== w || nowMs - this.aiCacheAtMs >= 1800) {
      this.aiCacheWorld = w;
      this.aiCacheAtMs = nowMs;
      const treasures: { x: number; y: number; val: number }[] = [];
      const tStride = width >= 1400 ? 8 : width >= 900 ? 4 : 2;
      for (let y = 4; y < height - 4; y += tStride) {
        const row = y * width;
        for (let x = 4; x < width - 4; x += tStride) {
          const idx = row + x;
          if (interior[idx] !== 1 || revealed[idx] < 95) continue;
          const c = cells[idx] as CellType;
          let val = 0;
          if (c === CellType.Artifact) val = 100;
          else if (c === CellType.SkillCrystal) val = 80;
          else if (c === CellType.ExplosiveSpore) val = 65;
          else if (c === CellType.SugarDust) val = 60;
          else if (c === CellType.AncientCocoon) val = 55;
          if (val > 0) treasures.push({ x, y, val });
        }
      }
      this.aiTreasureCache = treasures;

      const stride = width >= 1400 ? 10 : width >= 900 ? 6 : 3;
      const frontierList: { x: number; y: number }[] = [];
      for (let y = 4; y < height - 4; y += stride) {
        const row = y * width;
        for (let x = 4; x < width - 4; x += stride) {
          const idx = row + x;
          if (interior[idx] !== 1 || cells[idx] !== CellType.Empty) continue;
          const touchesSolid =
            (interior[idx - 1] === 1 && cells[idx - 1] !== CellType.Empty && cells[idx - 1] !== CellType.HiddenArt) ||
            (interior[idx + 1] === 1 && cells[idx + 1] !== CellType.Empty && cells[idx + 1] !== CellType.HiddenArt) ||
            (interior[idx - width] === 1 && cells[idx - width] !== CellType.Empty && cells[idx - width] !== CellType.HiddenArt) ||
            (interior[idx + width] === 1 && cells[idx + width] !== CellType.Empty && cells[idx + width] !== CellType.HiddenArt) ||
            (x + 3 < width && interior[idx + 3] === 1 && cells[idx + 3] !== CellType.Empty && cells[idx + 3] !== CellType.HiddenArt) ||
            (x - 3 >= 0 && interior[idx - 3] === 1 && cells[idx - 3] !== CellType.Empty && cells[idx - 3] !== CellType.HiddenArt) ||
            (y + 3 < height && interior[idx + width * 3] === 1 && cells[idx + width * 3] !== CellType.Empty && cells[idx + width * 3] !== CellType.HiddenArt) ||
            (y - 3 >= 0 && interior[idx - width * 3] === 1 && cells[idx - width * 3] !== CellType.Empty && cells[idx - width * 3] !== CellType.HiddenArt);
          if (touchesSolid) {
            frontierList.push({ x, y });
          }
        }
      }
      this.aiFrontierCache = frontierList;
    }

    // 3b. High-value Treasure Hunter (Artifact > SkillCrystal > ExplosiveSpore / SugarDust / AncientCocoon) — O(treasures) instant!
    if (antType !== 'queen' && this.aiTreasureCache.length > 0) {
      let bestVal = 0;
      let targetX = -1;
      let targetY = -1;
      for (let i = 0; i < this.aiTreasureCache.length; i++) {
        const tr = this.aiTreasureCache[i];
        const c = cells[tr.y * width + tr.x] as CellType;
        if (c === CellType.Empty) continue;
        const jittered = tr.val + Math.random() * 14;
        if (jittered > bestVal) {
          bestVal = jittered;
          targetX = tr.x;
          targetY = tr.y;
        }
      }
      if (targetX > 0) {
        const nearEmpty = w.findNearestEmpty(targetX, targetY, 26);
        if (nearEmpty && !w.hasArtBetween(nearEmpty.x, nearEmpty.y, targetX, targetY)) {
          return {
            x: nearEmpty.x,
            y: nearEmpty.y,
            angle: Math.atan2(targetY - nearEmpty.y, targetX - nearEmpty.x)
          };
        }
      }
    }

    // 3c. Active Pheromone Beacon synergy for Workers/Warriors/Scouts!
    if (this.beacon && antType !== 'queen') {
      const sp = w.findNearestEmpty(this.beacon.x, this.beacon.y, 38);
      if (sp) {
        const dist = Math.hypot(this.beacon.x - sp.x, this.beacon.y - sp.y);
        const ang =
          dist > 2
            ? Math.atan2(this.beacon.y - sp.y, this.beacon.x - sp.x) + (Math.random() - 0.5) * 0.4
            : angleTowardInteriorRock(sp.x, sp.y);
        return { x: sp.x, y: sp.y, angle: ang };
      }
    }

    // 3c-endgame. At >= 98% excavated, pinpoint tiny remaining un-dug interior pockets directly!
    if (w.isEndgameCleanup() && !this.beacon && antType !== 'queen') {
      const cleanupPt = w.getCleanupTarget(w.nestX, w.nestY);
      if (cleanupPt) {
        const sp = w.findNearestEmpty(cleanupPt.x, cleanupPt.y, 24);
        if (sp && !w.hasArtBetween(sp.x, sp.y, cleanupPt.x, cleanupPt.y)) {
          return {
            x: sp.x,
            y: sp.y,
            angle: Math.atan2(cleanupPt.y - sp.y, cleanupPt.x - sp.x) + (Math.random() - 0.5) * 0.25
          };
        }
      }
    }

    // 3d. Use cached digging frontier points (O(1) per spawn!)
    const frontier = this.aiFrontierCache;

    if (frontier.length === 0) {
      return {
        x: nestFallback.x,
        y: nestFallback.y,
        angle: angleTowardInteriorRock(nestFallback.x, nestFallback.y)
      };
    }

    // Reservoir sample up to 42 frontier candidates for O(1) snappy scoring!
    const sampleCount = Math.min(42, frontier.length);
    const activeQueens = antType === 'queen' ? this.ants.ants.filter((a) => a.type === 'queen') : [];

    let bestChoice = { x: frontier[0].x, y: frontier[0].y, angle: 0 };
    let bestScore = -1e9;

    for (let s = 0; s < sampleCount; s++) {
      const cand = frontier[Math.floor(Math.random() * frontier.length)];

      if (antType === 'queen') {
        // Spread Queens across distant active frontier hubs so royal auras & brood blanket the map!
        let minQueenDist = 999;
        for (let q = 0; q < activeQueens.length; q++) {
          const d = Math.hypot(cand.x - activeQueens[q].x, cand.y - activeQueens[q].y);
          if (d < minQueenDist) minQueenDist = d;
        }
        const nestDist = Math.hypot(cand.x - w.nestX, cand.y - w.nestY);
        const score = (activeQueens.length > 0 ? minQueenDist * 1.6 : nestDist * 0.45) + Math.random() * 14;
        if (score > bestScore) {
          bestScore = score;
          bestChoice = { x: cand.x, y: cand.y, angle: angleTowardInteriorRock(cand.x, cand.y) };
        }
        continue;
      }

      // Score 8 outward directions at this frontier point according to ant specialty
      for (let d = 0; d < 8; d++) {
        const ang = (d / 8) * Math.PI * 2;
        let dirScore = Math.random() * 2.5;
        let blockedEarly = false;
        let sawSolid = false;

        for (let step = 1; step <= 8; step++) {
          const px = Math.round(cand.x + Math.cos(ang) * step);
          const py = Math.round(cand.y + Math.sin(ang) * step);
          if (!w.inBounds(px, py)) {
            if (step <= 4) blockedEarly = true;
            dirScore -= 14;
            break;
          }
          const idx = py * width + px;
          const c = cells[idx] as CellType;
          if (c === CellType.HiddenArt || interior[idx] !== 1) {
            if (step <= 4) blockedEarly = true;
            dirScore -= 16;
            break;
          }
          if (c !== CellType.Empty) {
            sawSolid = true;
            if (antType === 'warrior') {
              // Warriors love smashing dense Obsidian/Stone/Clay faces!
              if (c === CellType.Obsidian) dirScore += 6.5;
              else if (c === CellType.Stone) dirScore += 5.0;
              else if (c === CellType.Clay) dirScore += 3.6;
              else dirScore += 2.0;
            } else if (antType === 'scout') {
              // Scouts love dark unexplored fog-of-war edges!
              const darkness = 1 - revealed[idx] / 255;
              dirScore += 2.2 + darkness * 7.0;
            } else {
              // Workers prefer rich SoftSoil/Clay frontier pushing outward from nest!
              dirScore += c === CellType.SoftSoil ? 3.5 : c === CellType.Clay ? 2.8 : 1.6;
            }
          } else if (antType === 'scout' && step <= 3) {
            dirScore += 1.2; // Scouts enjoy clear launch runway before ricocheting!
          }
        }

        if (!sawSolid || blockedEarly) continue;
        if (antType === 'worker' || antType === 'scout') {
          dirScore += Math.hypot(cand.x - w.nestX, cand.y - w.nestY) * 0.04;
        }
        if (dirScore > bestScore) {
          bestScore = dirScore;
          bestChoice = { x: cand.x, y: cand.y, angle: ang + (Math.random() - 0.5) * 0.16 };
        }
      }
    }

    return bestChoice;
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.runElapsedSec += dt;
    this.skillTree.recordPlayTime(dt);

    // Periodic Skill Points every 5 minutes (scales with ant-unlock crystal multiplier!)
    if (!this.world.stats.mapCleared) {
      this.bonusSpTimerSec -= dt;
      if (this.bonusSpTimerSec <= 0) {
        this.bonusSpTimerSec += this.getBonusSpIntervalSec();
        const gained = 1 + this.skillTree.getColonyStats().crystalBonus;
        this.skillTree.addSkillPoints(gained);
        this.audio.playCrystal();
        this.callbacks.onToast(gained > 1 ? t('toastTimedSpMulti', { n: gained }) : t('toastTimedSp'));
        this.callbacks.onHudSync();
      }
    }

    // Dramatic bullet-time slow-motion & decaying camera impact rumble on Sugar discovery!
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 13.5);
    }

    let simDt = dt;
    if (this.sugarBurstTime >= 0) {
      this.sugarBurstTime += Math.min(dt, 0.05);
      if (this.sugarBurstTime < 1.25) {
        simDt = dt * 0.12;
      } else if (this.sugarBurstTime < 2.45) {
        const ramp = (this.sugarBurstTime - 1.25) / 1.2;
        simDt = dt * (0.12 + ramp * 0.88);
      }
      if (this.sugarBurstTime >= 5.2) {
        this.sugarBurstTime = -1;
      }
    }

    if (this.sugarRushTimer > 0) {
      this.sugarRushTimer = Math.max(0, this.sugarRushTimer - dt);
    }
    if (this.crushCooldown > 0) {
      this.crushCooldown = Math.max(0, this.crushCooldown - dt);
    }
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }
    if (this.overdriveCooldown > 0) {
      this.overdriveCooldown = Math.max(0, this.overdriveCooldown - dt);
    }

    const stats = this.skillTree.getColonyStats();
    if (this.overdriveTimer > 0) {
      stats.globalDmgBonus += 2;
    }

    // Pheromone Beacon active duration (base 30s) -> cooldown (base 90s)!
    if (this.beacon) {
      this.beacon.timeLeft -= dt;
      if (this.beacon.timeLeft <= 0) {
        this.particles.spawn(this.beacon.x, this.beacon.y, 66, 245, 197, 8, 16, 0.7, 1.4);
        this.beacon = null;
        this.beaconCooldown = stats.beaconCooldownSec;
        this.callbacks.onHudSync();
      }
    } else if (this.beaconCooldown > 0) {
      this.beaconCooldown = Math.max(0, this.beaconCooldown - dt);
    }

    // Blessing: Crystal Echo — every 10% of the map excavated grants +1 SP & reveals the nearest hidden Crystal!
    if (!this.world.stats.mapCleared && this.skillTree.hasBlessing('blessing_crystal_echo')) {
      const decile = Math.min(9, Math.floor(this.world.getDigProgress() * 10));
      if (decile > this.crystalEchoDecile) {
        const gained = decile - this.crystalEchoDecile;
        this.crystalEchoDecile = decile;
        this.skillTree.addSkillPoints(gained);
        const revealed = this.world.revealNearestHiddenCrystal();
        if (revealed) {
          this.particles.spawn(revealed.x, revealed.y, 75, 235, 255, 16, 26, 1.1, 1.8);
        }
        this.audio.playCrystal();
        this.callbacks.onToast(t('toastCrystalEcho', { pct: decile * 10, n: gained }));
        this.callbacks.onHudSync();
      }
    }

    // Blessing: Crystal Magnet — automatically pulls in exposed Skill Crystals near dug tunnels!
    if (stats.magneticCrystalBlessing && !this.world.stats.mapCleared) {
      const magRes = this.world.tickCrystalMagnet(simDt);
      if (magRes && magRes.crystalsBroken > 0) {
        let gained = magRes.crystalsBroken * (1 + stats.crystalBonus);
        if (stats.crystalLuckChance > 0 && Math.random() < stats.crystalLuckChance) {
          gained += 1;
        }
        this.skillTree.addSkillPoints(gained);
        this.skillTree.recordCareer({ crystalsCollected: magRes.crystalsBroken });
        this.audio.playCrystal();
        this.callbacks.onToast(t('toastSpGain', { n: gained }));
        this.callbacks.onCrystalCollected?.(gained);
        this.callbacks.onHudSync();
      }
    }

    // Smooth PC keyboard camera panning (WASD / ЦФЫВ / Arrow keys!)
    if (this.heldKeys.size > 0) {
      let kx = 0;
      let ky = 0;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) kx -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) kx += 1;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) ky -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        const panWorldSpeed = (340 / Math.max(1.2, this.camera.zoom)) * dt;
        this.cameraEaseTarget = null;
        this.camera.x += (kx / len) * panWorldSpeed;
        this.camera.y += (ky / len) * panWorldSpeed;
        this.clampCamera();
        this.callbacks.onPanInteract();
      }
    }

    const rushMult = Math.max(this.sugarRushTimer > 0 ? 1.6 : 1, this.overdriveTimer > 0 ? 2.0 : 1);
    const events = this.ants.update(simDt, this.world, this.particles, stats, this.beacon, rushMult);
    for (const key of Object.keys(events.damageByType) as AntTypeId[]) {
      const dmg = events.damageByType[key] || 0;
      if (dmg > 0) {
        this.runDamageByType[key] = (this.runDamageByType[key] || 0) + dmg;
      }
    }

    // Smart Auto-Summon: respects per-ant toggles, Doctrine rules & Smart/Beacon/Nest strategy!
    const settings = this.skillTree.state.settings;
    if (
      settings.autoSummon &&
      !stats.doctrineDisableAuto &&
      !this.world.stats.mapCleared &&
      !this.skillTree.activeChallenge?.modifiers.disableTools
    ) {
      this.autoSummonAccum += dt;
      if (this.autoSummonAccum >= 0.55) {
        this.autoSummonAccum = 0;
        const enabledTypes = settings.autoSummonTypes;
        // Priority: Queens first (aura + brood), then rotating balanced pool (Worker / Warrior / Scout / Phase), then optional Bloodhound!
        const rotPool: PlayableAntId[] = ['worker', 'warrior', 'scout', 'phantom'];
        const rotated: PlayableAntId[] = [];
        for (let k = 0; k < rotPool.length; k++) {
          rotated.push(rotPool[(this.autoSummonCursor + k) % rotPool.length]);
        }
        const order: PlayableAntId[] = ['queen', ...rotated, 'compass'];

        for (const antType of order) {
          if (!enabledTypes[antType]) continue;
          if (!this.skillTree.isAntUnlocked(antType)) continue;
          if (antType === 'compass') {
            if (this.world.stats.sugarFound || this.ants.compassCooldown > 0) continue;
          } else if (this.ants.countPlayerByType(antType) >= this.ants.getMaxActive(antType, stats)) {
            continue;
          }

          const plan = this.pickSmartAutoSpawn(antType, settings.autoSummonMode || 'smart');
          const r = this.ants.spawnAnt(antType, plan.x, plan.y, plan.angle, stats);
          if (r.ok) {
            this.hasActiveRun = true;
            if (antType !== 'queen' && antType !== 'compass') {
              this.autoSummonCursor = (this.autoSummonCursor + 1) % rotPool.length;
            }
            const rgb = ANT_TYPES[antType].rgb;
            this.particles.spawn(plan.x, plan.y, rgb[0], rgb[1], rgb[2], 3, 12, 0.45, 1.2);
            this.skillTree.recordAntSpawn(antType);
            this.runSpawnsByType[antType] = (this.runSpawnsByType[antType] || 0) + 1;
            if (antType === 'compass') {
              this.audio.playCompassLaunch();
              this.skillTree.unlockAchievement('use_compass');
              this.callbacks.onToast(t('toastBloodhoundGo'));
            }
            if (this.isTouchControlMode() && this.selectedAnt === antType && this.isAntDepleted(antType, stats)) {
              this.selectedAnt = null;
              this.updateCanvasCursor();
              this.callbacks.onHudSync();
            }
          }
          break;
        }
      }
    }

    // ALL ongoing ant sounds are strictly gated by close zoom + central camera framing!
    if (events.dugPoints.length > 0) {
      const digIntensity = this.computeAntAudioIntensity(events.dugPoints);
      if (digIntensity > 0.04) {
        this.audio.playDigTick(digIntensity, events.dugMaterial || 'soft');
      }
    }
    if (events.maxSingleBurst > this.runMaxBurstBlocks) {
      this.runMaxBurstBlocks = events.maxSingleBurst;
    }
    if (events.dugPixels > 0) {
      this.skillTree.recordCareer({ blocksDug: events.dugPixels });
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.comboStep = 0;
    }
    if (this.artResonanceCd > 0) {
      this.artResonanceCd = Math.max(0, this.artResonanceCd - dt);
    }
    if (events.artPoints.length > 0) {
      const artIntensity = this.computeAntAudioIntensity(events.artPoints);
      if (artIntensity > 0.04) {
        this.audio.playArtReveal(artIntensity);
      }
      this.artResonanceAccum += events.artRevealed;
      if (this.artResonanceAccum >= 26 && this.artResonanceCd <= 0) {
        this.artResonanceAccum = 0;
        this.artResonanceCd = 1.25;
        const ap = events.artPoints[0];
        this.artResonanceWaves.push({
          x: ap.x,
          y: ap.y,
          life: 1.15,
          maxLife: 1.15,
          maxRadius: 28,
          rgb: this.world.level.palette.artGlowRgb
        });
        if (this.artResonanceWaves.length > 5) this.artResonanceWaves.shift();
        this.audio.playArtLineResonance(this.artResonanceStep++);
      } else if (events.artRevealed >= 12) {
        this.audio.playBreakthroughChime();
      }
    }
    if (events.anomalySpawned > 0) {
      const anomIntensity = this.computeAntAudioIntensity(events.anomalyPoints);
      if (anomIntensity > 0.04) {
        this.audio.playMutationSpawn(anomIntensity);
      }
      const nowMs = performance.now();
      if (nowMs - this.lastAnomalyToastMs >= 15000) {
        this.lastAnomalyToastMs = nowMs;
        this.callbacks.onToast(t('toastQueenAnomaly'));
      }
    }
    if (events.expiredPoints.length > 0) {
      const expIntensity = this.computeAntAudioIntensity(events.expiredPoints);
      if (expIntensity > 0.04) {
        this.audio.playAntExpire(expIntensity);
      }
    }
    if (events.crystalsBroken > 0) {
      const chSpMult = this.skillTree.activeChallenge?.modifiers.crystalSpMult || 1;
      let gained = events.crystalsBroken * (1 + stats.crystalBonus) * chSpMult;
      if (stats.crystalLuckChance > 0 && Math.random() < stats.crystalLuckChance) {
        gained += 1;
      }
      this.skillTree.addSkillPoints(gained);
      this.skillTree.recordCareer({ crystalsCollected: events.crystalsBroken });
      this.audio.playCrystal(this.comboStep);
      this.comboStep = Math.min(8, this.comboStep + 1);
      this.comboTimer = 2.6;
      const pt = events.crystalPoints[0] || { x: this.world.nestX, y: this.world.nestY };
      this.spawnFloatingText(pt.x, pt.y - 2, `+${gained} ♦`, '#7ef7ff', 1.05);
      this.callbacks.onCrystalCollected?.(gained);
      this.callbacks.onHudSync();
    }
    if (events.goldenVeinHits.length > 0) {
      const chSpMult = this.skillTree.activeChallenge?.modifiers.crystalSpMult || 1;
      const bonus = events.goldenVeinHits.length * 2 * chSpMult;
      this.skillTree.addSkillPoints(bonus);
      this.audio.playCrystal(this.comboStep + 1);
      this.comboStep = Math.min(8, this.comboStep + 1);
      this.comboTimer = 2.8;
      this.audio.playSporeBlast();
      for (const gv of events.goldenVeinHits) {
        this.timelapse.recordEvent(this.world, gv.x, gv.y, 'vein');
        this.spawnFloatingText(gv.x, gv.y - 3, `+${2 * chSpMult} ♦ ✦`, '#ffe066', 1.2);
      }
      this.callbacks.onHudSync();
    }
    if (events.echoCrystalHits.length > 0) {
      this.audio.playBreakthroughChime();
      for (const ec of events.echoCrystalHits) {
        this.timelapse.recordEvent(this.world, ec.x, ec.y, 'echo');
        this.sonarPulses.push({
          x: ec.x,
          y: ec.y,
          maxRadius: 36,
          life: 2.2,
          maxLife: 2.2,
          color: '#63f5ea',
          highlightX: ec.targetX,
          highlightY: ec.targetY
        });
        this.spawnFloatingText(ec.x, ec.y - 3, '◎ ECHO', '#7cf7ff', 1.08);
      }
      this.callbacks.onHudSync();
    }
    if (events.outpostSynthSp.length > 0) {
      let total = 0;
      for (const sp of events.outpostSynthSp) {
        total += sp.amount;
        this.spawnFloatingText(sp.x, sp.y - 4, `+${sp.amount} ♦`, '#6ef2ff', 1.15);
      }
      this.skillTree.addSkillPoints(total);
      this.audio.playCrystal(this.comboStep);
      this.callbacks.onHudSync();
    }
    if (events.synergyBursts.length > 0) {
      for (let i = 0; i < Math.min(2, events.synergyBursts.length); i++) {
        const sb = events.synergyBursts[i];
        this.spawnFloatingText(sb.x, sb.y - 3, sb.label, sb.color, 1.0);
      }
    }
    if (events.seismicWaves.length > 0) {
      for (let i = 0; i < events.seismicWaves.length; i++) {
        const sw = events.seismicWaves[i];
        if (this.seismicWaves.length > 18) this.seismicWaves.shift();
        this.seismicWaves.push({ x: sw.x, y: sw.y, angle: sw.angle, reach: sw.reach, life: 0.38, maxLife: 0.38 });
      }
      const swInt = this.computeAntAudioIntensity(events.seismicWaves);
      if (swInt > 0.08) {
        this.cameraShake = Math.max(this.cameraShake, Math.min(2.6, 1.2 + swInt * 1.4));
      }
    }
    if (events.sporeBlasts.length > 0) {
      this.skillTree.recordCareer({ sporesBlasted: events.sporeBlasts.length });
      if (stats.sporeChainBlessing) {
        let bonusSp = 0;
        for (let s = 0; s < events.sporeBlasts.length; s++) {
          if (Math.random() < 0.35) bonusSp++;
        }
        if (bonusSp > 0) {
          this.skillTree.addSkillPoints(bonusSp);
          const sp0 = events.sporeBlasts[0];
          this.spawnFloatingText(sp0.x, sp0.y - 5, `+${bonusSp} ♦`, '#ffe066', 1.1);
        }
      }
      this.audio.playSporeBlast();
      for (const sp of events.sporeBlasts) {
        this.timelapse.recordEvent(this.world, sp.x, sp.y, 'spore');
        this.spawnFloatingText(sp.x, sp.y - 2, '✦', '#ff9852', 1.2);
      }
      this.callbacks.onHudSync();
    }
    if (events.poisonBlasts.length > 0) {
      const pInt = this.computeAntAudioIntensity(events.poisonBlasts);
      if (pInt > 0.04) {
        this.audio.playPoisonBlast(pInt);
      }
    }
    if (events.beetleBlasts.length > 0) {
      const bInt = this.computeAntAudioIntensity(events.beetleBlasts);
      if (bInt > 0.04) {
        this.audio.playSporeBlast();
      }
    }
    if (events.phaseBlinks.length > 0) {
      const phInt = this.computeAntAudioIntensity(events.phaseBlinks);
      if (phInt > 0.04) {
        this.audio.playRevealPop(2);
      }
    }
    if (events.sugarDustHits.length > 0) {
      this.skillTree.recordCareer({ sugarDustFound: events.sugarDustHits.length });
      this.sugarRushTimer = Math.max(this.sugarRushTimer, stats.sugarDustDurationSec || 15);
      this.audio.playSugarDustRush();
      for (const sd of events.sugarDustHits) {
        this.spawnFloatingText(sd.x, sd.y - 2, '⚡ ×1.6', '#ffe46b', 1.12);
      }
      this.callbacks.onHudSync();
    }
    if (events.cocoonHatches.length > 0) {
      this.skillTree.recordCareer({ cocoonsHatched: events.cocoonHatches.length });
      for (const c of events.cocoonHatches) {
        this.ants.spawnFreeAlliesAt(c.x, c.y, this.world, stats, this.particles);
        this.spawnFloatingText(c.x, c.y - 2, `🥚 +${stats.cocoonCount || 3}`, '#8cffc8', 1.1);
      }
      this.audio.playCocoonHatch();
      this.callbacks.onHudSync();
    }
    if (events.energyGeodeHits.length > 0) {
      this.ants.compassCooldown *= 0.5;
      this.beaconCooldown *= 0.5;
      this.audio.playCrystal();
      for (const eg of events.energyGeodeHits) {
        this.spawnFloatingText(eg.x, eg.y - 2, '⚡ −50% CD', '#d28eff', 1.08);
      }
      this.callbacks.onHudSync();
    }
    if (events.outpostsCaptured.length > 0) {
      this.audio.playArtifactFound();
      this.saveRunProgress();
      this.callbacks.onToast(t('toastOutpostCaptured'));
      this.callbacks.onHudSync();
    }
    if (events.parasitesAwakened.length > 0) {
      let seenTip = false;
      try {
        seenTip = localStorage.getItem('sugar_ants_parasite_tip_v1') === '1';
      } catch {
        seenTip = false;
      }
      if (!seenTip) {
        try {
          localStorage.setItem('sugar_ants_parasite_tip_v1', '1');
        } catch {
          // Ignore
        }
        this.callbacks.onToast(t('toastFirstParasiteTip'));
      }
    }
    if (events.parasitesKilled.length > 0) {
      let totalSp = 0;
      for (const pk of events.parasitesKilled) {
        totalSp += pk.spReward;
        this.spawnFloatingText(pk.x, pk.y - 3, `+${pk.spReward} ♦`, '#ff7ab8', 1.15);
      }
      this.skillTree.addSkillPoints(totalSp);
      this.audio.playSporeBlast();
      this.audio.playCrystal();
      this.callbacks.onHudSync();
    }
    if (events.antsEaten > 0) {
      this.callbacks.onHudSync();
    }
    if (events.artifactFound) {
      const art = events.artifactFound;
      const ax = this.world.artifactX;
      const ay = this.world.artifactY;
      this.timelapse.recordEvent(this.world, ax, ay, 'artifact');
      if (this.skillTree.collectArtifact(art.id)) {
        this.audio.playArtifactFound();
        // Cinematic slow camera glide to the discovered Secret Artifact + radiant burst before opening card!
        const fitZoom = Math.min((this.viewW * 0.85) / this.world.width, (this.viewH * 0.78) / this.world.height);
        const focusZoom = Math.max(5.5, Math.min(9.5, fitZoom * 3.1));
        this.cameraEaseTarget = { x: ax, y: ay, zoom: focusZoom };
        this.artifactBurst = { x: ax, y: ay, rgb: art.rgb, time: 0, maxTime: 2.5 };
        this.particles.spawn(ax, ay, art.rgb[0], art.rgb[1], art.rgb[2], 24, 38, 1.45, 2.0);
        this.particles.spawn(ax, ay, 255, 240, 165, 16, 28, 1.35, 1.8);
        this.spawnFloatingText(ax, ay - 5, `✦ ${loc(art.name, art.nameEn)}`, art.accent, 1.25);
        this.saveRunProgress();
        this.callbacks.onHudSync();
        this.sugarBurstTimers.push(
          window.setTimeout(() => {
            if (!this.paused) {
              this.particles.spawn(ax, ay, art.rgb[0], art.rgb[1], art.rgb[2], 18, 32, 1.2, 1.8);
              this.particles.spawn(ax, ay, 255, 250, 210, 12, 24, 1.1, 1.6);
            }
          }, 550)
        );
        this.sugarBurstTimers.push(
          window.setTimeout(() => {
            this.callbacks.onArtifactFound(art);
          }, 1950)
        );
      }
    }
    if (events.sugarHit) {
      if (this.runSugarFoundSec === null) {
        this.runSugarFoundSec = this.runElapsedSec;
      }
      this.timelapse.recordEvent(this.world, this.world.sugarX, this.world.sugarY, 'sugar');
      const activeCh = this.skillTree.activeChallenge;
      if (activeCh && !this.challengeEnded) {
        this.challengeEnded = true;
        this.paused = true;
        const { firstTime, reward } = this.skillTree.completeChallenge(activeCh.id);
        this.audio.playSugarFound();
        this.callbacks.onHudSync();
        this.callbacks.onChallengeComplete?.(activeCh, firstTime, reward);
      } else if (this.isProceduralRift) {
        this.skillTree.recordCareer({ sugarsFound: 1 });
        if (this.riftFloor > (this.skillTree.state.bestRiftFloor || 0)) {
          this.skillTree.state.bestRiftFloor = this.riftFloor;
          this.skillTree.save();
        }
        this.audio.playSugarFound();
        this.callbacks.onHudSync();
        this.triggerEpicSugarCelebration(false);
      } else {
        const { isNewRecord, gainedCurrency } = this.skillTree.recordSugarWin(this.world.level.id, this.runElapsedSec);
        this.audio.playSugarFound();
        if (gainedCurrency) {
          this.callbacks.onToast(t('toastCurrencyGain', { n: 1 }));
        }
        this.callbacks.onHudSync();
        this.triggerEpicSugarCelebration(isNewRecord);
        // Defer RLE snapshot serialization off the Sugar impact frame so camera swoop & god-rays stay locked at 60 FPS!
        this.sugarBurstTimers.push(
          window.setTimeout(() => {
            this.saveRunProgress();
          }, 160)
        );
      }
    }

    // Active timed Challenge countdown
    if (this.skillTree.activeChallenge && this.challengeTimeLeft !== null && !this.challengeEnded) {
      this.challengeTimeLeft = Math.max(0, this.challengeTimeLeft - dt);
      if (this.challengeTimeLeft <= 0) {
        this.challengeEnded = true;
        this.paused = true;
        this.callbacks.onHudSync();
        this.callbacks.onChallengeFailed?.(this.skillTree.activeChallenge);
      }
    }

    // Epic 100% map-cleared finale (auto-clears cleanly at >= 99.5%): sweep stray pixels, zoom out & fireworks!
    if (!this.skillTree.activeChallenge && !this.world.stats.mapCleared && this.world.checkAndFinishClear()) {
      this.timelapse.maybeCapture(this.world, this.world.nestX, this.world.nestY, true);
      this.remainingRadar = [];
      let gainedBlessing = false;
      if (!this.isProceduralRift) {
        this.timelapse.saveToStorage(this.world.level.id);
        gainedBlessing = this.skillTree.recordMapClear(this.world.level.id, this.runElapsedSec).gainedBlessing;
      } else {
        this.skillTree.recordCareer({ mapsCleared: 1 });
      }
      this.audio.playEpicClearFanfare();
      if (gainedBlessing) {
        this.callbacks.onToast(t('toastBlessingGain'));
      }
      this.easeCameraToFullMap();
      this.clearCrumbleTime = 0;
      this.clearCrumbleShardAccum = 0;
      for (let b = 0; b < 6; b++) {
        const fx = this.world.width * (0.2 + Math.random() * 0.6);
        const fy = this.world.height * (0.2 + Math.random() * 0.6);
        this.particles.spawn(fx, fy, 120 + Math.random() * 135, 160 + Math.random() * 95, 255, 22, 46, 2.2, 2.4);
      }
      this.callbacks.onHudSync();
      this.callbacks.onMapCleared(this.world.level);
    }

    // Ongoing outer rock crumble animation (2.8s outward wave shattering rock blocks into cosmic starfield!)
    if (this.clearCrumbleTime >= 0 && this.clearCrumbleTime < 2.8) {
      this.clearCrumbleTime += dt;
      this.clearCrumbleShardAccum += dt;
      if (this.clearCrumbleShardAccum >= 0.06) {
        this.clearCrumbleShardAccum = 0;
        const p = Math.min(1, this.clearCrumbleTime / 2.8);
        const cx = this.world.width * 0.5;
        const cy = this.world.height * 0.5;
        const maxR = Math.hypot(cx, cy) * 1.15;
        const curR = Math.pow(p, 0.85) * maxR;
        const [stR, stG, stB] = this.world.level.palette.stoneRgb;
        for (let k = 0; k < 5; k++) {
          const ang = Math.random() * Math.PI * 2;
          const sx = cx + Math.cos(ang) * curR;
          const sy = cy + Math.sin(ang) * curR;
          this.particles.spawnShards(sx, sy, stR + 28, stG + 28, stB + 32, 2, 34, 0.95, 2.2);
          if (k === 0) {
            this.particles.spawn(sx, sy, 255, 226, 132, 2, 22, 0.75, 1.6);
          }
        }
      }
    }

    // Tick Secret Artifact discovery burst animation
    if (this.artifactBurst) {
      this.artifactBurst.time += dt;
      if (this.artifactBurst.time >= this.artifactBurst.maxTime) {
        this.artifactBurst = null;
      }
    }

    // Ongoing celebratory shimmer sparkles while admiring a 100% cleared iridescent map!
    if (this.world.stats.mapCleared) {
      this.fireworkAccum += dt;
      if (this.fireworkAccum >= 0.9) {
        this.fireworkAccum = 0;
        const fx = this.world.width * (0.16 + Math.random() * 0.68);
        const fy = this.world.height * (0.16 + Math.random() * 0.68);
        const hue = Math.random() * Math.PI * 2;
        const r = Math.round(170 + 85 * Math.sin(hue));
        const g = Math.round(170 + 85 * Math.sin(hue + 2.1));
        const b = Math.round(170 + 85 * Math.sin(hue + 4.2));
        this.particles.spawn(fx, fy, r, g, b, 10, 28, 1.7, 1.9);
      }
    }

    // Smooth camera showcase easing (cancelled immediately if user pans/zooms manually)
    if (this.cameraEaseTarget) {
      const k = Math.min(1, dt * 3.5);
      this.camera.x += (this.cameraEaseTarget.x - this.camera.x) * k;
      this.camera.y += (this.cameraEaseTarget.y - this.camera.y) * k;
      this.camera.zoom += (this.cameraEaseTarget.zoom - this.camera.zoom) * k;
      if (
        Math.abs(this.cameraEaseTarget.x - this.camera.x) < 0.4 &&
        Math.abs(this.cameraEaseTarget.y - this.camera.y) < 0.4 &&
        Math.abs(this.cameraEaseTarget.zoom - this.camera.zoom) < 0.02
      ) {
        this.cameraEaseTarget = null;
      }
    }

    this.particles.update(dt);

    // Tick floating world micro-texts & sonar rings
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (let i = this.sonarPulses.length - 1; i >= 0; i--) {
      const sp = this.sonarPulses[i];
      sp.life -= dt;
      if (sp.life <= 0) this.sonarPulses.splice(i, 1);
    }
    for (let i = this.tapRipples.length - 1; i >= 0; i--) {
      const tr = this.tapRipples[i];
      tr.life -= dt;
      if (tr.life <= 0) this.tapRipples.splice(i, 1);
    }
    for (let i = this.seismicWaves.length - 1; i >= 0; i--) {
      const sw = this.seismicWaves[i];
      sw.life -= dt;
      if (sw.life <= 0) this.seismicWaves.splice(i, 1);
    }
    for (let i = this.artResonanceWaves.length - 1; i >= 0; i--) {
      const aw = this.artResonanceWaves[i];
      aw.life -= dt;
      if (aw.life <= 0) this.artResonanceWaves.splice(i, 1);
    }

    // Refined cosmetic ant trail motes (delicate, tiny pixel-scale stardust / ember specks trailing behind each ant!)
    const trailStyle = this.skillTree.state.settings.selectedTrail || 'classic';
    if (trailStyle !== 'classic' && this.ants.ants.length > 0) {
      this.trailEmitAccum += dt;
      if (this.trailEmitAccum >= 0.085) {
        this.trailEmitAccum = 0;
        const sampleCount = Math.min(8, this.ants.ants.length);
        for (let k = 0; k < sampleCount; k++) {
          const ant = this.ants.ants[Math.floor(Math.random() * this.ants.ants.length)];
          if (ant.type === 'worker' && ant.ridingAntId !== undefined) continue;
          const tailX = ant.x - Math.cos(ant.angle) * 1.4 + (Math.random() - 0.5) * 0.6;
          const tailY = ant.y - Math.sin(ant.angle) * 1.4 + (Math.random() - 0.5) * 0.6;
          if (trailStyle === 'stardust') {
            const pick = k % 3;
            const r = pick === 0 ? 156 : pick === 1 ? 214 : 255;
            const g = pick === 0 ? 236 : pick === 1 ? 186 : 244;
            const b = pick === 0 ? 255 : pick === 1 ? 255 : 196;
            this.particles.spawn(tailX, tailY, r, g, b, 1, 2.8, 0.72, 0.72);
          } else {
            const pick = k % 3;
            const r = 255;
            const g = pick === 0 ? 148 : pick === 1 ? 196 : 104;
            const b = pick === 0 ? 52 : pick === 1 ? 82 : 42;
            this.particles.spawn(tailX, tailY, r, g, b, 1, 3.2, 0.65, 0.74);
          }
        }
      }
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.25) {
      this.hudSyncAccum = 0;
      const nx0 = this.world.nestX;
      const ny0 = this.world.nestY;
      for (let i = 0; i < this.ants.ants.length; i++) {
        const a = this.ants.ants[i];
        if (a.type === 'brood' || a.type === 'beetle') continue;
        const d = Math.hypot(a.x - nx0, a.y - ny0);
        if (d > this.runFarthestDist) {
          this.runFarthestDist = d;
          this.runFarthestAntType = a.type;
        }
      }
      const ws = this.world.stats;
      const digPct =
        ws.mapCleared
          ? 100
          : ws.totalBreakable > 0
            ? Math.min(99, Math.floor((ws.dugBreakable / ws.totalBreakable) * 100))
            : 0;
      const artPct =
        ws.mapCleared
          ? 100
          : ws.totalArt > 0
            ? Math.min(99, Math.floor((ws.revealedArt / ws.totalArt) * 100))
            : 0;
      if (!this.skillTree.activeChallenge) {
        if (!this.isProceduralRift) {
          this.skillTree.recordLevelProgress(this.world.level.id, digPct, artPct);
        }
        let sx = this.world.nestX;
        let sy = this.world.nestY;
        if (this.ants.ants.length > 0) {
          let sumX = 0;
          let sumY = 0;
          for (let ai = 0; ai < this.ants.ants.length; ai++) {
            sumX += this.ants.ants[ai].x;
            sumY += this.ants.ants[ai].y;
          }
          sx = sumX / this.ants.ants.length;
          sy = sumY / this.ants.ants.length;
        }
        this.timelapse.maybeCapture(this.world, sx, sy);
      }
      // Check Endless Rift hidden corner mini-Easter-egg discoveries (+2 SP each!)
      if (this.isProceduralRift && this.world.riftEasterEggs.length > 0) {
        const foundEggs = this.world.checkRiftEasterEggDiscoveries();
        for (const egg of foundEggs) {
          this.skillTree.addSkillPoints(2);
          this.audio.playArtifactFound();
          this.particles.spawn(egg.x, egg.y, 255, 224, 102, 22, 36, 1.4, 2.0);
          this.spawnFloatingText(egg.x, egg.y - 4, '★ SECRET +2 ♦', '#ffe066', 1.25);
        }
      }
      // Refresh 95%+ remaining block radar every ~1.5s
      if (digPct >= 95 && !ws.mapCleared) {
        this.radarRefreshAccum += 0.25;
        if (this.radarRefreshAccum >= 1.5 || this.remainingRadar.length === 0) {
          this.radarRefreshAccum = 0;
          this.remainingRadar = this.world.findRemainingTerrainPoints(4);
        }
      } else if (this.remainingRadar.length > 0) {
        this.remainingRadar = [];
      }
      this.callbacks.onHudSync();
    }

    // Periodic crash-safe mid-map autosave (deferred off simulation tick & wider interval on 5× mega-maps to prevent hitches!)
    const saveEverySec = this.world.width * this.world.height > 400_000 ? 28 : 14;
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= saveEverySec) {
      this.autoSaveAccum = 0;
      window.setTimeout(() => {
        if (!this.paused) this.saveRunProgress();
      }, 0);
    }
  }

  private render() {
    const sugarBurst =
      this.sugarBurstTime >= 0 && this.sugarBurstTime < 5.2
        ? { x: this.world.sugarX, y: this.world.sugarY, progress: this.sugarBurstTime / 5.2 }
        : null;
    const renderCam: Camera =
      this.cameraShake > 0.08
        ? {
            x: this.camera.x + ((Math.random() - 0.5) * 2 * this.cameraShake) / Math.max(1, this.camera.zoom),
            y: this.camera.y + ((Math.random() - 0.5) * 2 * this.cameraShake) / Math.max(1, this.camera.zoom),
            zoom: this.camera.zoom
          }
        : this.camera;
    this.renderer.render(
      this.ctx,
      this.viewW,
      this.viewH,
      renderCam,
      this.world,
      this.ants.ants,
      this.particles,
      this.elapsed,
      this.aimPreview,
      sugarBurst,
      this.ants.scentTrail,
      this.beacon,
      {
        worker: this.skillTree.getRank('worker_evo') > 0 || this.skillTree.getRank('worker_evo_rider') > 0,
        warrior: this.skillTree.getRank('warrior_evo') > 0 || this.skillTree.getRank('warrior_evo_seismic') > 0,
        scout: this.skillTree.getRank('scout_evo') > 0 || this.skillTree.getRank('scout_evo_plasma') > 0,
        queen: this.skillTree.getRank('queen_evo') > 0 || this.skillTree.getRank('queen_evo_matriarch') > 0,
        queenBurnAura: this.skillTree.getRank('queen_evo') > 0,
        queenAuraMult:
          (this.skillTree.getRank('queen_evo_matriarch') > 0
            ? 2.4
            : this.skillTree.getRank('queen_evo') > 0
              ? 2.0
              : 1.0) * (this.skillTree.getColonyStats().doctrineQueenAuraMult || 1),
        phantom: this.skillTree.getRank('phantom_evo') > 0 || this.skillTree.getRank('phantom_evo_rift') > 0,
        phantomSparks: this.skillTree.getRank('phantom_evo') > 0,
        phantomSparkRadius: 5.4 + this.skillTree.getRank('phantom_sparks_amp') * 1.4
      },
      this.skillTree.state.settings.selectedSkin || 'classic',
      this.ants.acidGlobules,
      this.ants.quantumRifts,
      {
        floatingTexts: this.floatingTexts,
        sonarPulses: this.sonarPulses,
        remainingRadar: this.remainingRadar,
        tapRipples: this.tapRipples,
        trailStyle: this.skillTree.state.settings.selectedTrail || 'classic',
        seismicWaves: this.seismicWaves,
        artResonanceWaves: this.artResonanceWaves,
        doctrineNestRgb: getDoctrineDef(this.skillTree.areDoctrinesUnlocked() ? this.skillTree.state.settings.selectedDoctrine : 'balanced').nestRgb,
        artifactBurst: this.artifactBurst
          ? { x: this.artifactBurst.x, y: this.artifactBurst.y, rgb: this.artifactBurst.rgb, progress: this.artifactBurst.time / this.artifactBurst.maxTime }
          : null,
        clearCrumbleProgress: this.world.stats.mapCleared
          ? this.clearCrumbleTime >= 0
            ? Math.min(1, this.clearCrumbleTime / 2.8)
            : 1
          : 0
      }
    );
  }

  private resetRunChronicle() {
    this.runMaxBurstBlocks = 0;
    this.runSugarFoundSec = null;
    this.runFarthestDist = 0;
    this.runFarthestAntType = null;
    this.artResonanceWaves = [];
    this.artResonanceAccum = 0;
    this.artResonanceCd = 0;
    this.artResonanceStep = 0;
  }

  /** Returns revealed rock block info directly under the mouse cursor (never spoils fog of war or hidden Sugar!) */
  getHoveredRockInfo(): { cell: CellType; hp: number; maxHp: number; screenX: number; screenY: number } | null {
    if (this.paused || this.introActive || !this.hoverScreen || this.world.stats.mapCleared || this.isDraggingCam || this.isAimingAnt) {
      return null;
    }
    const wPos = this.screenToWorld(this.hoverScreen.x, this.hoverScreen.y);
    const ix = Math.floor(wPos.x);
    const iy = Math.floor(wPos.y);
    if (!this.world.inBounds(ix, iy)) return null;
    const idx = iy * this.world.width + ix;
    if (this.world.interiorMask[idx] !== 1) return null;
    if (this.world.revealedMask[idx] < 45) return null;
    const cell = this.world.cells[idx] as CellType;
    if (cell === CellType.Empty || cell === CellType.Sugar || cell === CellType.Artifact) return null;
    if (cell === CellType.HiddenArt && this.world.artExposed[idx] !== 1) return null;
    return {
      cell,
      hp: Math.max(0, Math.ceil(this.world.hp[idx])),
      maxHp: Math.max(1, Math.ceil(this.world.maxHp[idx])),
      screenX: this.hoverScreen.x,
      screenY: this.hoverScreen.y
    };
  }

  /** Returns per-run deployed ant counts, top-damage ant MVP & short Colony Chronicle highlights for 100% map clear! */
  getRunClearStats(): {
    spawns: { type: PlayableAntId; count: number }[];
    topDamage: { type: AntTypeId; damage: number } | null;
    chronicle: {
      maxBurstBlocks: number;
      sugarFoundSec: number | null;
      farthestAnt: { type: AntTypeId; dist: number } | null;
    };
  } {
    const order: PlayableAntId[] = ['worker', 'warrior', 'scout', 'queen', 'compass', 'phantom'];
    const spawns: { type: PlayableAntId; count: number }[] = [];
    for (const id of order) {
      const count = this.runSpawnsByType[id] || 0;
      if (count > 0) spawns.push({ type: id, count });
    }
    let topDamage: { type: AntTypeId; damage: number } | null = null;
    for (const [k, v] of Object.entries(this.runDamageByType)) {
      const dmg = Math.round(v || 0);
      if (dmg > 0 && (!topDamage || dmg > topDamage.damage)) {
        topDamage = { type: k as AntTypeId, damage: dmg };
      }
    }
    return {
      spawns,
      topDamage,
      chronicle: {
        maxBurstBlocks: this.runMaxBurstBlocks,
        sugarFoundSec: this.runSugarFoundSec,
        farthestAnt: this.runFarthestAntType
          ? { type: this.runFarthestAntType, dist: Math.round(this.runFarthestDist) }
          : null
      }
    };
  }

  private bindEvents() {
    window.addEventListener('resize', () => {
      this.resize();
    });
    const persistNow = () => {
      this.skillTree.flushPendingSave();
      if (!this.paused || this.hasActiveRun) {
        this.saveRunProgress();
      }
    };
    const onFocusLost = () => {
      this.heldKeys.clear();
      this.audio.setFocusMuted(true);
      if (hideExternalLinks) {
        this.focusPaused = true;
      }
      persistNow();
    };
    const onFocusRestored = () => {
      if (document.hidden) return;
      this.focusPaused = false;
      this.lastWallMs = Date.now();
      this.audio.setFocusMuted(false);
    };
    window.addEventListener('beforeunload', persistNow);
    window.addEventListener('pagehide', onFocusLost);
    window.addEventListener('pageshow', onFocusRestored);
    window.addEventListener('focus', onFocusRestored);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onFocusLost();
      else if (typeof document.hasFocus !== 'function' || document.hasFocus()) onFocusRestored();
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.paused) return;
        e.preventDefault();
        this.cameraEaseTarget = null;
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        const before = this.screenToWorld(e.clientX, e.clientY);
        this.camera.zoom = Math.max(this.getMinZoom(), Math.min(28, this.camera.zoom * factor));
        const after = this.screenToWorld(e.clientX, e.clientY);
        this.camera.x += before.x - after.x;
        this.camera.y += before.y - after.y;
        this.clampCamera();
        if (this.camera.zoom >= 16) {
          this.skillTree.unlockAchievement('zoom_macro');
        }
        this.callbacks.onZoomInteract();
      },
      { passive: false }
    );

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.paused) return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        this.usedTouchInput = true;
      } else if (e.pointerType === 'mouse') {
        this.usedTouchInput = false;
      }
      this.canvas.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        this.isAimingAnt = false;
        this.aimPreview = null;
        this.isDraggingCam = true;
        this.panMoved = true;
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.camera.zoom;
        this.lastDragX = (pts[0].x + pts[1].x) * 0.5;
        this.lastDragY = (pts[0].y + pts[1].y) * 0.5;
        return;
      }

      // Default pan mode whenever no ant & no beacon is selected (or on middle/right mouse drag)
      if (e.button === 1 || e.button === 2 || (!this.beaconMode && this.selectedAnt === null)) {
        this.isDraggingCam = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.panDownScreen = e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
        this.panMoved = false;
        return;
      }

      // Pheromone Beacon placement mode (base 30s active duration -> 2 min cooldown!)
      if (this.beaconMode) {
        const wPos = this.screenToWorld(e.clientX, e.clientY);
        const cx = Math.max(8, Math.min(this.world.width - 8, wPos.x));
        const cy = Math.max(8, Math.min(this.world.height - 8, wPos.y));
        const bDur = this.skillTree.getColonyStats().beaconDurationSec;
        this.beacon = {
          x: cx,
          y: cy,
          timeLeft: bDur,
          maxDuration: bDur
        };
        this.beaconMode = false;
        this.updateCanvasCursor();
        this.audio.ensureStarted();
        this.audio.playBeaconPlace();
        this.particles.spawn(cx, cy, 66, 245, 197, 16, 26, 0.95, 1.9);
        this.saveRunProgress();
        this.callbacks.onBeaconPlaced?.();
        this.callbacks.onToast(t('toastBeaconSet', { sec: bDur }));
        this.callbacks.onHudSync();
        return;
      }

      // Universal tap OR drag-to-aim launch for ALL ant types!
      const wPos = this.screenToWorld(e.clientX, e.clientY);
      // Clicking a captured Subterranean Outpost opens its bonus ant assignment picker!
      const outpostHitR = Math.max(8, 18 / Math.max(0.35, this.camera.zoom));
      const clickedOutpost = this.world.outposts.find(
        (o) => o.captured && Math.hypot(o.x - wPos.x, o.y - wPos.y) <= outpostHitR
      );
      if (clickedOutpost) {
        this.markInteracted();
        this.callbacks.onOutpostClicked?.(clickedOutpost);
        return;
      }
      const spawn = this.world.findNearestEmpty(wPos.x, wPos.y, 30) || {
        x: this.world.nestX,
        y: this.world.nestY
      };
      this.isAimingAnt = true;
      this.aimOriginWorld = spawn;
      this.aimClickWorld = wPos;
      this.aimDownScreen = { x: e.clientX, y: e.clientY };
      this.aimDragged = false;
      this.aimPreview = null;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        this.hoverScreen = { x: e.clientX, y: e.clientY };
      } else {
        this.hoverScreen = null;
      }
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        this.cameraEaseTarget = null;
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;

        if (this.pinchStartDist > 0) {
          const scale = dist / this.pinchStartDist;
          if (Math.abs(scale - 1) > 0.06) this.callbacks.onZoomInteract();
          const before = this.screenToWorld(midX, midY);
          this.camera.zoom = Math.max(this.getMinZoom(), Math.min(28, this.pinchStartZoom * scale));
          const after = this.screenToWorld(midX, midY);
          this.camera.x += before.x - after.x;
          this.camera.y += before.y - after.y;
          if (this.camera.zoom >= 16) {
            this.skillTree.unlockAchievement('zoom_macro');
          }
        }

        const dx = midX - this.lastDragX;
        const dy = midY - this.lastDragY;
        if (Math.hypot(dx, dy) > 4) this.callbacks.onPanInteract();
        this.camera.x -= dx / this.camera.zoom;
        this.camera.y -= dy / this.camera.zoom;
        this.clampCamera();
        this.lastDragX = midX;
        this.lastDragY = midY;
        return;
      }

      if (this.isDraggingCam) {
        this.cameraEaseTarget = null;
        if (
          this.panDownScreen &&
          !this.panMoved &&
          Math.hypot(e.clientX - this.panDownScreen.x, e.clientY - this.panDownScreen.y) >= 10
        ) {
          this.panMoved = true;
        }
        const dx = e.clientX - this.lastDragX;
        const dy = e.clientY - this.lastDragY;
        if (Math.hypot(dx, dy) > 4) this.callbacks.onPanInteract();
        this.camera.x -= dx / this.camera.zoom;
        this.camera.y -= dy / this.camera.zoom;
        this.clampCamera();
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        return;
      }

      if (this.isAimingAnt && this.aimOriginWorld && this.aimDownScreen && this.selectedAnt) {
        const dragScreenDist = Math.hypot(
          e.clientX - this.aimDownScreen.x,
          e.clientY - this.aimDownScreen.y
        );
        if (dragScreenDist >= 8) {
          this.aimDragged = true;
          const wPos = this.screenToWorld(e.clientX, e.clientY);
          const angle = Math.atan2(
            wPos.y - this.aimOriginWorld.y,
            wPos.x - this.aimOriginWorld.x
          );
          this.aimPreview = {
            fromX: this.aimOriginWorld.x,
            fromY: this.aimOriginWorld.y,
            angle,
            color: ANT_TYPES[this.selectedAnt].color
          };
        }
      }
    });

    const endPointer = (e: PointerEvent) => {
      // Allow tapping captured Subterranean Outposts directly even while in default pan mode!
      if (
        this.isDraggingCam &&
        this.panDownScreen &&
        !this.panMoved &&
        e.type === 'pointerup' &&
        this.activePointers.size === 1
      ) {
        const wPos = this.screenToWorld(e.clientX, e.clientY);
        const outpostHitR = Math.max(8, 18 / Math.max(0.35, this.camera.zoom));
        const clickedOutpost = this.world.outposts.find(
          (o) => o.captured && Math.hypot(o.x - wPos.x, o.y - wPos.y) <= outpostHitR
        );
        if (clickedOutpost) {
          this.markInteracted();
          this.callbacks.onOutpostClicked?.(clickedOutpost);
        } else if (Math.hypot(wPos.x - this.world.nestX, wPos.y - this.world.nestY) <= Math.max(5.5, 16 / Math.max(0.5, this.camera.zoom))) {
          this.callbacks.onNestClick?.();
        }
      }

      if (this.isAimingAnt && this.aimOriginWorld) {
        if (e.type === 'pointerup') {
          if (this.aimDragged && this.aimPreview) {
            // Released after dragging: launch strictly along aimed arrow!
            this.deployAntAt(this.aimOriginWorld.x, this.aimOriginWorld.y, this.aimPreview.angle, true);
          } else if (this.aimClickWorld) {
            if (Math.hypot(this.aimClickWorld.x - this.world.nestX, this.aimClickWorld.y - this.world.nestY) <= Math.max(5.5, 16 / Math.max(0.5, this.camera.zoom))) {
              this.callbacks.onNestClick?.();
            }
            // Quick tap: deploy naturally at clicked spot
            this.deployAntAt(this.aimClickWorld.x, this.aimClickWorld.y, undefined, false);
          }
        }
        this.isAimingAnt = false;
        this.aimOriginWorld = null;
        this.aimClickWorld = null;
        this.aimDownScreen = null;
        this.aimDragged = false;
        this.aimPreview = null;
      }

      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.pinchStartDist = 0;
      }
      if (this.activePointers.size === 0) {
        this.isDraggingCam = false;
        this.panDownScreen = null;
        this.panMoved = false;
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('pointerleave', () => {
      this.hoverScreen = null;
    });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      // Prevent unwanted browser/iframe scrolling on navigation keys during gameplay (Y8 / portal requirement)
      if (
        !this.isEffectivelyPaused() &&
        (e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.code === 'Space' ||
          e.code === 'PageUp' ||
          e.code === 'PageDown')
      ) {
        e.preventDefault();
      }
      if (this.isEffectivelyPaused()) return;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        this.heldKeys.add(e.code);
      }
      if (e.key === '1') this.selectAnt('worker');
      if (e.key === '2') this.selectAnt('warrior');
      if (e.key === '3') this.selectAnt('scout');
      if (e.key === '4') this.selectAnt('queen');
      if (e.key === '5') this.selectAnt('compass');
      if (e.key === '6') this.selectAnt('phantom');
      if (e.key === '+' || e.key === '=') this.zoomBy(1.18);
      if (e.key === '-' || e.key === '_') this.zoomBy(0.84);
      if (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') {
        this.toggleBeaconMode();
      }
      if (e.key === 'x' || e.key === 'X' || e.key === 'ч' || e.key === 'Ч') {
        this.crushAllAnts();
      }
      if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
        this.resetCamera();
      }
      if (e.code === 'Space' && !e.repeat) {
        this.setOverview(true);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.heldKeys.delete(e.code);
      if (e.code === 'Space' && this.overviewActive) {
        this.setOverview(false);
      }
    });
    window.addEventListener('blur', () => {
      this.heldKeys.clear();
      this.audio.setFocusMuted(true);
      if (hideExternalLinks) {
        this.focusPaused = true;
      }
      persistNow();
    });
  }
}
