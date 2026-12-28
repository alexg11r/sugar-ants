import { ANT_TYPES, OUTPOST_QUOTAS, OUTPOST_SPAWN_INTERVALS, PLAYABLE_ANTS } from '../core/ants';
import { SOUNDTRACKS } from '../core/audio';
import {
  BOOSTY_URL,
  DEMO_MAX_LEVELS,
  hideExternalLinks,
  isDemoVersion,
  TELEGRAM_URL
} from '../core/buildConfig';
import { isMobileDevice, isTouchPrimaryDevice } from '../core/device';
import {
  RESOLUTION_PRESETS,
  applyDisplaySettings,
  exitGameApp,
  getCurrentDisplayMode,
  isAndroidApp,
  isDesktopApp,
  subscribeDisplayChanges
} from '../core/display';
import { downloadArtworkPng, renderArtworkToCanvas } from '../core/gallery';
import { createTimelapsePlayer, hasSavedTimelapse, loadSavedTimelapse, SavedTimelapse, TimelapseController } from '../core/timelapse';
import { BOOSTY_QR_SVG, TELEGRAM_QR_SVG } from '../core/qrAssets';
import { drawDetailedAnt } from '../core/renderer';
import { createDoctrineArtCanvas } from './doctrineArt';
import { hydratePixelIcons, PixelIconId, renderPixelIcon } from './pixelIcons';
import { installSanctuaryTextures } from './sanctuaryTextures';
import {
  createMapBiomeStripCanvas,
  ModalSceneBanner,
  SanctuarySceneId,
  SkillTreeBackdrop
} from './sanctuaryArt';
import { notifyYandexGameplayStart, notifyYandexGameplayStop } from '../core/yandexSdk';
import {
  formatNum,
  formatPlayTime,
  formatRecordTime,
  getLang,
  loc,
  t
} from '../core/i18n';
import { LEVELS } from '../core/levels';
import {
  AchievementDef,
  AntSkinId,
  ArtifactDef,
  AutoSummonMode,
  CellType,
  ChallengeDef,
  DisplayMode,
  DoctrineId,
  Language,
  LevelDefinition,
  OutpostAntChoice,
  OutpostRole,
  PLAYER_COLORS,
  PlayableAntId,
  ResolutionId,
  SkillIcon,
  SkillNodeDef,
  SubterraneanOutpost,
  TrailStyleId
} from '../core/types';
import { ACHIEVEMENTS } from '../game/achievements';
import { SECRET_ARTIFACTS, renderArtifactSvg } from '../game/artifacts';
import { BLESSINGS } from '../game/blessings';
import { CHALLENGES } from '../game/challenges';
import { CHANGELOG, GAME_VERSION } from '../game/changelog';
import { BALANCED_DOCTRINE, DOCTRINES, getDoctrineDef } from '../game/doctrines';
import { GameEngine } from '../game/engine';
import { MenuBackground } from '../game/menuBg';
import { MUTATIONS, pickMutationChoices, renderMutationSvg } from '../game/mutations';
import { BRANCH_COLORS, SKILL_NODES } from '../game/skillTree';
import { computeCoopMapSize, MultiplayerEngine } from '../multiplayer/mpEngine';
import {
  ChatMessage,
  listOpenLobbies,
  MpMapSizePreset,
  MpMessage,
  MpMode,
  MpPlayerInfo,
  MpTransport,
  SyncedVotePayload
} from '../multiplayer/mpTransport';
import { onlineDirectory } from '../multiplayer/onlineDirectory';

const NODE_STEP = 68;
const ORIGIN_X = 256;
const ORIGIN_Y = 188;
const ST_CANVAS_SIZE = 512;
const NICK_STORAGE_KEY = 'sugar_ants_nick_v1';
const HINTS_DONE_KEY = 'sugar_ants_hints_done_v1';
const HINT_FIRST_CRYSTAL_KEY = 'sugar_ants_hint_crystal_v1';
const HINT_WARRIOR_DRAG_KEY = 'sugar_ants_hint_warrior_v1';
const HINT_BEACON_KEY = 'sugar_ants_hint_beacon_v1';
const LANG_CHOSEN_KEY = 'sugar_ants_lang_chosen_v1';

const SKIN_OPTIONS: { id: AntSkinId; name: string; nameEn: string }[] = [
  { id: 'classic', name: 'Классик', nameEn: 'Classic' },
  { id: 'cyber', name: 'Кибер', nameEn: 'Cyber' },
  { id: 'royal', name: 'Король', nameEn: 'Royal' }
];

/** Handcrafted 16x16 pixel-art skill & ant emblems (shape-rendering="crispEdges", zero smooth web vectors!) */
function renderSkillSvg(icon: SkillIcon): string {
  const S = (body: string) =>
    `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  switch (icon) {
    case 'ant':
      return S(`
        <rect x="6" y="2" width="4" height="3" fill="#07070d"/>
        <rect x="7" y="3" width="2" height="2" fill="currentColor"/>
        <rect x="5" y="1" width="1" height="2" fill="#ffe37a"/>
        <rect x="10" y="1" width="1" height="2" fill="#ffe37a"/>
        <rect x="5" y="5" width="6" height="4" fill="#07070d"/>
        <rect x="6" y="6" width="4" height="2" fill="currentColor"/>
        <rect x="7" y="6" width="2" height="1" fill="#ffffff" fill-opacity="0.7"/>
        <rect x="4" y="9" width="8" height="6" fill="#07070d"/>
        <rect x="5" y="10" width="6" height="4" fill="currentColor"/>
        <rect x="6" y="11" width="4" height="1" fill="#ffffff" fill-opacity="0.5"/>
        <rect x="6" y="13" width="4" height="1" fill="#07070d" fill-opacity="0.45"/>
        <rect x="2" y="5" width="3" height="1" fill="currentColor"/>
        <rect x="11" y="5" width="3" height="1" fill="currentColor"/>
        <rect x="1" y="8" width="4" height="1" fill="currentColor"/>
        <rect x="11" y="8" width="4" height="1" fill="currentColor"/>
        <rect x="2" y="11" width="2" height="1" fill="currentColor"/>
        <rect x="12" y="11" width="2" height="1" fill="currentColor"/>
        <rect x="1" y="12" width="1" height="2" fill="currentColor"/>
        <rect x="14" y="12" width="1" height="2" fill="currentColor"/>
      `);
    case 'compass':
      return S(`
        <rect x="4" y="1" width="8" height="14" fill="#07070d"/>
        <rect x="1" y="4" width="14" height="8" fill="#07070d"/>
        <rect x="2" y="2" width="12" height="12" fill="#07070d"/>
        <rect x="4" y="2" width="8" height="12" fill="currentColor" fill-opacity="0.28"/>
        <rect x="2" y="4" width="12" height="8" fill="currentColor" fill-opacity="0.28"/>
        <rect x="4" y="2" width="8" height="1" fill="currentColor"/>
        <rect x="4" y="13" width="8" height="1" fill="currentColor"/>
        <rect x="2" y="4" width="1" height="8" fill="currentColor"/>
        <rect x="13" y="4" width="1" height="8" fill="currentColor"/>
        <rect x="10" y="4" width="2" height="2" fill="#ffe37a"/>
        <rect x="9" y="5" width="2" height="2" fill="#fff7cc"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
        <rect x="5" y="9" width="2" height="2" fill="currentColor"/>
        <rect x="4" y="10" width="2" height="2" fill="currentColor"/>
      `);
    case 'sword':
      return S(`
        <rect x="2" y="3" width="3" height="7" fill="#07070d"/>
        <rect x="11" y="3" width="3" height="7" fill="#07070d"/>
        <rect x="3" y="4" width="2" height="5" fill="currentColor"/>
        <rect x="11" y="4" width="2" height="5" fill="currentColor"/>
        <rect x="4" y="9" width="8" height="3" fill="#07070d"/>
        <rect x="5" y="9" width="6" height="2" fill="currentColor"/>
        <rect x="6" y="2" width="4" height="7" fill="#07070d"/>
        <rect x="7" y="3" width="2" height="5" fill="#ffe37a"/>
        <rect x="7" y="3" width="1" height="3" fill="#ffffff"/>
        <rect x="5" y="11" width="6" height="3" fill="#07070d"/>
        <rect x="6" y="12" width="4" height="2" fill="currentColor"/>
      `);
    case 'speed':
      return S(`
        <rect x="1" y="4" width="5" height="2" fill="#ffe37a"/>
        <rect x="2" y="7" width="4" height="2" fill="#ffe37a"/>
        <rect x="8" y="3" width="6" height="3" fill="#07070d"/>
        <rect x="6" y="6" width="7" height="4" fill="#07070d"/>
        <rect x="4" y="10" width="7" height="4" fill="#07070d"/>
        <rect x="9" y="4" width="4" height="2" fill="#ffffff"/>
        <rect x="7" y="6" width="5" height="3" fill="currentColor"/>
        <rect x="5" y="9" width="5" height="3" fill="currentColor"/>
        <rect x="4" y="12" width="4" height="1" fill="currentColor"/>
      `);
    case 'hourglass':
      return S(`
        <rect x="3" y="1" width="10" height="2" fill="#ffe37a"/>
        <rect x="3" y="13" width="10" height="2" fill="#ffe37a"/>
        <rect x="4" y="3" width="8" height="4" fill="#07070d"/>
        <rect x="6" y="7" width="4" height="2" fill="#07070d"/>
        <rect x="4" y="9" width="8" height="4" fill="#07070d"/>
        <rect x="5" y="3" width="6" height="3" fill="currentColor" fill-opacity="0.4"/>
        <rect x="6" y="4" width="4" height="2" fill="#ffffff" fill-opacity="0.85"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffe37a"/>
        <rect x="5" y="10" width="6" height="3" fill="currentColor"/>
        <rect x="6" y="11" width="4" height="2" fill="#ffe37a"/>
      `);
    case 'cleave':
      return S(`
        <rect x="6" y="1" width="4" height="6" fill="#07070d"/>
        <rect x="7" y="2" width="2" height="4" fill="#ffffff"/>
        <rect x="3" y="6" width="10" height="2" fill="#ffe37a"/>
        <rect x="2" y="8" width="12" height="5" fill="#07070d"/>
        <rect x="3" y="9" width="10" height="3" fill="currentColor"/>
        <rect x="5" y="10" width="6" height="2" fill="#07070d"/>
        <rect x="2" y="12" width="3" height="2" fill="currentColor"/>
        <rect x="11" y="12" width="3" height="2" fill="currentColor"/>
      `);
    case 'bounce':
      return S(`
        <rect x="2" y="11" width="3" height="3" fill="currentColor"/>
        <rect x="4" y="9" width="2" height="2" fill="currentColor"/>
        <rect x="6" y="6" width="3" height="3" fill="#ffe37a"/>
        <rect x="8" y="9" width="2" height="2" fill="currentColor"/>
        <rect x="9" y="10" width="3" height="3" fill="currentColor"/>
        <rect x="11" y="7" width="2" height="3" fill="currentColor"/>
        <rect x="10" y="2" width="5" height="5" fill="#07070d"/>
        <rect x="11" y="3" width="3" height="3" fill="#ffffff"/>
        <rect x="12" y="3" width="2" height="2" fill="#ffe37a"/>
      `);
    case 'queen':
      return S(`
        <rect x="1" y="5" width="14" height="8" fill="#07070d"/>
        <rect x="7" y="2" width="2" height="3" fill="#fff7cc"/>
        <rect x="2" y="4" width="2" height="2" fill="#ffe37a"/>
        <rect x="12" y="4" width="2" height="2" fill="#ffe37a"/>
        <rect x="2" y="6" width="2" height="5" fill="currentColor"/>
        <rect x="6" y="5" width="4" height="6" fill="currentColor"/>
        <rect x="12" y="6" width="2" height="5" fill="currentColor"/>
        <rect x="4" y="8" width="8" height="3" fill="currentColor"/>
        <rect x="7" y="8" width="2" height="2" fill="#ffffff"/>
        <rect x="2" y="12" width="12" height="2" fill="#ffe37a"/>
      `);
    case 'brood':
      return S(`
        <rect x="5" y="4" width="6" height="8" fill="#07070d"/>
        <rect x="6" y="5" width="4" height="6" fill="currentColor"/>
        <rect x="7" y="6" width="2" height="2" fill="#ffffff"/>
        <rect x="2" y="3" width="3" height="4" fill="currentColor"/>
        <rect x="11" y="3" width="3" height="4" fill="currentColor"/>
        <rect x="2" y="9" width="3" height="4" fill="currentColor"/>
        <rect x="11" y="9" width="3" height="4" fill="currentColor"/>
        <rect x="3" y="4" width="1" height="1" fill="#ffe37a"/>
        <rect x="12" y="4" width="1" height="1" fill="#ffe37a"/>
      `);
    case 'crystal':
      return S(`
        <rect x="6" y="1" width="4" height="14" fill="#07070d"/>
        <rect x="4" y="4" width="8" height="8" fill="#07070d"/>
        <rect x="2" y="6" width="12" height="4" fill="#07070d"/>
        <rect x="7" y="2" width="2" height="12" fill="currentColor"/>
        <rect x="5" y="5" width="6" height="6" fill="currentColor"/>
        <rect x="3" y="7" width="10" height="2" fill="currentColor"/>
        <rect x="6" y="4" width="2" height="3" fill="#ffffff"/>
        <rect x="5" y="6" width="2" height="2" fill="#ffffff" fill-opacity="0.7"/>
      `);
    case 'swarm':
      return S(`
        <rect x="2" y="5" width="6" height="6" fill="#07070d"/>
        <rect x="3" y="6" width="4" height="4" fill="currentColor"/>
        <rect x="4" y="7" width="1" height="1" fill="#ffffff"/>
        <rect x="7" y="9" width="6" height="5" fill="#07070d"/>
        <rect x="8" y="10" width="4" height="3" fill="currentColor"/>
        <rect x="9" y="11" width="1" height="1" fill="#ffffff"/>
        <rect x="11" y="2" width="2" height="6" fill="#ffe37a"/>
        <rect x="9" y="4" width="6" height="2" fill="#ffe37a"/>
      `);
    case 'poison':
      return S(`
        <rect x="6" y="1" width="4" height="4" fill="#07070d"/>
        <rect x="7" y="2" width="2" height="3" fill="currentColor"/>
        <rect x="3" y="5" width="10" height="9" fill="#07070d"/>
        <rect x="4" y="6" width="8" height="7" fill="currentColor" fill-opacity="0.4"/>
        <rect x="4" y="9" width="8" height="4" fill="#8dff3b"/>
        <rect x="5" y="10" width="2" height="2" fill="#e8ff99"/>
        <rect x="9" y="8" width="2" height="2" fill="#e8ff99"/>
        <rect x="6" y="1" width="4" height="1" fill="#ffe37a"/>
      `);
    case 'evo':
      return S(`
        <rect x="6" y="1" width="4" height="14" fill="#07070d"/>
        <rect x="1" y="6" width="14" height="4" fill="#07070d"/>
        <rect x="4" y="4" width="8" height="8" fill="#07070d"/>
        <rect x="7" y="2" width="2" height="12" fill="#ffe37a"/>
        <rect x="2" y="7" width="12" height="2" fill="#ffe37a"/>
        <rect x="5" y="5" width="6" height="6" fill="currentColor"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      `);
    case 'radar':
      return S(`
        <rect x="3" y="2" width="10" height="12" fill="#07070d"/>
        <rect x="2" y="3" width="12" height="10" fill="#07070d"/>
        <rect x="4" y="3" width="8" height="10" fill="currentColor" fill-opacity="0.22"/>
        <rect x="3" y="4" width="10" height="8" fill="currentColor" fill-opacity="0.22"/>
        <rect x="4" y="3" width="8" height="1" fill="currentColor"/>
        <rect x="4" y="12" width="8" height="1" fill="currentColor"/>
        <rect x="3" y="4" width="1" height="8" fill="currentColor"/>
        <rect x="12" y="4" width="1" height="8" fill="currentColor"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
        <rect x="9" y="5" width="2" height="2" fill="#ffe37a"/>
        <rect x="11" y="4" width="1" height="1" fill="#ffe37a"/>
        <rect x="10" y="10" width="2" height="2" fill="#ffe37a"/>
      `);
    case 'beacon':
      return S(`
        <rect x="4" y="2" width="8" height="7" fill="#07070d"/>
        <rect x="5" y="9" width="6" height="3" fill="#07070d"/>
        <rect x="6" y="12" width="4" height="3" fill="#07070d"/>
        <rect x="5" y="3" width="6" height="5" fill="currentColor"/>
        <rect x="6" y="8" width="4" height="3" fill="currentColor"/>
        <rect x="7" y="11" width="2" height="3" fill="currentColor"/>
        <rect x="7" y="4" width="2" height="3" fill="#fff7cc"/>
      `);
    case 'phase':
      return S(`
        <rect x="4" y="2" width="8" height="2" fill="currentColor"/>
        <rect x="4" y="12" width="8" height="2" fill="currentColor"/>
        <rect x="2" y="4" width="2" height="8" fill="#d29bff"/>
        <rect x="12" y="4" width="2" height="8" fill="#d29bff"/>
        <rect x="5" y="5" width="6" height="6" fill="#07070d"/>
        <rect x="6" y="5" width="4" height="6" fill="currentColor"/>
        <rect x="5" y="6" width="6" height="4" fill="currentColor"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      `);
  }
}

/** Crisp pixel-textured SVG rock block previews for the elevated Guide Codex! */
function renderGuideBlockSvg(kind: 'soil' | 'clay' | 'stone' | 'obsidian' | 'art'): string {
  switch (kind) {
    case 'soil':
      return `<svg viewBox="0 0 36 36" shape-rendering="crispEdges">
        <rect width="36" height="36" fill="#4f3721"/>
        <rect x="0" y="0" width="36" height="9" fill="#6d4c2f"/>
        <rect x="5" y="14" width="6" height="4" fill="#3a2616"/>
        <rect x="20" y="12" width="8" height="4" fill="#6b4a2e"/>
        <rect x="12" y="22" width="9" height="5" fill="#382414"/>
        <rect x="25" y="24" width="6" height="4" fill="#64452b"/>
        <rect x="4" y="27" width="5" height="4" fill="#5e4128"/>
      </svg>`;
    case 'clay':
      return `<svg viewBox="0 0 36 36" shape-rendering="crispEdges">
        <rect width="36" height="36" fill="#7c4529"/>
        <rect x="0" y="7" width="36" height="5" fill="#9a5937"/>
        <rect x="0" y="19" width="36" height="4" fill="#64341d"/>
        <rect x="0" y="28" width="36" height="4" fill="#8f5131"/>
        <rect x="6" y="13" width="10" height="4" fill="#592e18"/>
        <rect x="22" y="23" width="9" height="4" fill="#a8623d"/>
      </svg>`;
    case 'stone':
      return `<svg viewBox="0 0 36 36" shape-rendering="crispEdges">
        <rect width="36" height="36" fill="#505a64"/>
        <rect x="2" y="2" width="16" height="14" fill="#6a7682"/>
        <rect x="20" y="3" width="14" height="15" fill="#5b6672"/>
        <rect x="3" y="19" width="15" height="14" fill="#434c56"/>
        <rect x="20" y="20" width="14" height="13" fill="#606c78"/>
        <rect x="17" y="0" width="3" height="36" fill="#2c333b"/>
        <rect x="0" y="17" width="36" height="3" fill="#2c333b"/>
      </svg>`;
    case 'obsidian':
      return `<svg viewBox="0 0 36 36" shape-rendering="crispEdges">
        <rect width="36" height="36" fill="#231438"/>
        <rect x="3" y="3" width="13" height="13" fill="#3a2159"/>
        <rect x="18" y="4" width="14" height="15" fill="#321b4e"/>
        <rect x="6" y="19" width="24" height="13" fill="#2a1642"/>
        <rect x="8" y="8" width="4" height="4" fill="#c882ff"/>
        <rect x="12" y="12" width="4" height="4" fill="#c882ff"/>
        <rect x="16" y="16" width="4" height="4" fill="#c882ff"/>
        <rect x="24" y="8" width="4" height="4" fill="#f0d4ff"/>
      </svg>`;
    case 'art':
      return `<svg viewBox="0 0 36 36" shape-rendering="crispEdges">
        <rect width="36" height="36" fill="#0c1b18"/>
        <rect x="3" y="3" width="30" height="3" fill="#6effb8"/>
        <rect x="3" y="30" width="30" height="3" fill="#60e2ff"/>
        <rect x="3" y="3" width="3" height="30" fill="#6effb8"/>
        <rect x="30" y="3" width="3" height="30" fill="#60e2ff"/>
        <rect x="15" y="9" width="6" height="18" fill="#6effb8"/>
        <rect x="9" y="15" width="18" height="6" fill="#60e2ff"/>
        <rect x="15" y="15" width="6" height="6" fill="#ffffff"/>
      </svg>`;
  }
}

/** Articulated colorful mini-ant SVGs for the Guide Codex (animated on card hover!) */
function renderGuideAntSvg(id: string, color: string): string {
  if (id === 'beetle') {
    return `<svg class="guide-ant-svg" viewBox="0 0 36 36" fill="none">
      <ellipse cx="18" cy="20" rx="8.5" ry="9.5" fill="#c8261a" stroke="#ff9848" stroke-width="1.6"/>
      <path d="M18 11v18" stroke="#ffe678" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="18" cy="9.5" r="4" fill="#ff7838"/>
      <circle cx="18" cy="20" r="3" fill="#fff6cc"/>
      <path d="M10 15 5 12M26 15 31 12M9.5 21 4.5 21M26.5 21 31.5 21M11 26.5 6 29.5M25 26.5 30 29.5" stroke="#ffaa66" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }
  const crown = id === 'queen' ? `<path d="M13 6 15 3 18 5.2 21 3 23 6Z" fill="#ffe680"/>` : '';
  const ring = id === 'phantom' ? `<circle cx="18" cy="18" r="14" stroke="#c892ff" stroke-width="1.3" stroke-dasharray="4 3"/>` : '';
  const mand = id === 'warrior'
    ? `<path d="M15 9.5C12.2 6.8 12.2 4.5 14.5 3M21 9.5C23.8 6.8 23.8 4.5 21.5 3" stroke="#ffe26a" stroke-width="2.4" stroke-linecap="round"/>`
    : `<path d="M16 9.5 13.5 5.2M20 9.5 22.5 5.2" stroke="#e8fff2" stroke-width="1.6" stroke-linecap="round"/>`;
  return `<svg class="guide-ant-svg" viewBox="0 0 36 36" fill="none">
    ${ring}
    <path d="M14 15.5 7 12.5 5 15M22 15.5 29 12.5 31 15M13.5 18.5 6.5 19.5 5 22.5M22.5 18.5 29.5 19.5 31 22.5M13.5 22 7.5 25.5 6.5 29.5M22.5 22 28.5 25.5 29.5 29.5" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="18" cy="25.5" rx="${id === 'queen' ? 7 : 5.2}" ry="${id === 'queen' ? 6.5 : 5.8}" fill="${color}" fill-opacity="0.58" stroke="${color}" stroke-width="1.5"/>
    <ellipse cx="18" cy="17.2" rx="3.4" ry="3.6" fill="${color}" fill-opacity="0.88"/>
    <circle cx="18" cy="10.8" r="${id === 'warrior' ? 4.2 : 3.2}" fill="${color}"/>
    <circle cx="16.5" cy="10" r="0.9" fill="#07120d"/><circle cx="19.5" cy="10" r="0.9" fill="#07120d"/>
    ${mand}${crown}
  </svg>`;
}

export class HudController {
  private engine: GameEngine;
  private mp: MultiplayerEngine;
  private menuBg: MenuBackground;
  private mpTransport: MpTransport | null = null;

  private gameCanvasEl = document.getElementById('game-canvas')!;
  private mpCanvasEl = document.getElementById('mp-canvas')!;

  // Splash, Language Picker & Original Epic 4-Beat Subterranean Intro elements
  private langSelectOverlayEl = document.getElementById('lang-select-overlay')!;
  private splashOverlayEl = document.getElementById('splash-overlay')!;
  private introOverlayEl = document.getElementById('game-intro-overlay')!;
  private introStageEl = document.getElementById('intro-stage')!;
  private introVisualEl = document.getElementById('intro-visual')!;
  private introKickerEl = document.getElementById('intro-kicker')!;
  private introBigEl = document.getElementById('intro-big')!;
  private introSmallEl = document.getElementById('intro-small')!;
  private introDotsEl = document.getElementById('intro-dots')!;
  private introShockwavesEl = document.getElementById('intro-shockwaves')!;

  // Main Menu elements
  private mainMenuEl = document.getElementById('main-menu')!;
  private menuLangCodeEl = document.getElementById('menu-lang-code')!;
  private menuPlayLabelEl = document.getElementById('menu-play-label')!;
  private menuContinueSubEl = document.getElementById('menu-continue-sub')!;
  private menuArtCountEl: HTMLElement | null = document.getElementById('menu-art-count');
  private menuAchCountEl: HTMLElement | null = document.getElementById('menu-ach-count');
  private menuProgressCountEl = document.getElementById('menu-progress-count')!;
  private menuGalleryCountEl: HTMLElement | null = document.getElementById('menu-gallery-count');
  private menuMutCountEl: HTMLElement | null = document.getElementById('menu-mut-count');
  private menuCodexDotEl: HTMLElement | null = document.getElementById('menu-codex-dot');
  private hudCodexBadgeEl: HTMLElement | null = document.getElementById('hud-codex-badge');
  private menuCurrencyValEl = document.getElementById('menu-currency-val')!;
  private menuBlessingsValEl = document.getElementById('menu-blessings-val')!;
  private menuShopMetaEl = document.getElementById('menu-shop-meta')!;
  private menuVersionPillEl = document.getElementById('menu-version-pill')!;

  // Classic HUD elements
  private hudTopEl = document.getElementById('hud-top')!;
  private hudBottomEl = document.getElementById('hud-bottom')!;
  private touchCamControlsEl = document.getElementById('touch-cam-controls')!;
  private beaconDockEl = document.getElementById('beacon-dock')!;
  private btnAutoSummonEl = document.getElementById('btn-auto-summon')!;
  private btnAutoConfigEl = document.getElementById('btn-auto-config')!;
  private autoPopoverEl = document.getElementById('auto-popover')!;
  private autoPopModesEl = document.getElementById('auto-pop-modes')!;
  private autoPopHintEl = document.getElementById('auto-pop-hint')!;
  private autoPopAntsEl = document.getElementById('auto-pop-ants')!;
  private autoFabLabelEl = document.getElementById('auto-fab-label')!;
  private autoFabStatusEl = document.getElementById('auto-fab-status')!;
  private beaconFabLabelEl = document.getElementById('beacon-fab-label')!;
  private beaconFabStatusEl = document.getElementById('beacon-fab-status')!;
  private btnCrushAntsEl = document.getElementById('btn-crush-ants')!;
  private crushFabLabelEl = document.getElementById('crush-fab-label')!;
  private crushFabStatusEl = document.getElementById('crush-fab-status')!;
  private btnOverdriveEl = document.getElementById('btn-overdrive')!;
  private overdriveFabLabelEl = document.getElementById('overdrive-fab-label')!;
  private overdriveFabStatusEl = document.getElementById('overdrive-fab-status')!;
  private mpTouchCamControlsEl = document.getElementById('mp-touch-cam-controls')!;
  private levelNameEl = document.getElementById('level-name')!;
  private statMutCountEl: HTMLElement | null = document.getElementById('stat-mut-count');
  private statBlessingsCountEl = document.getElementById('stat-blessings-count')!;
  private statArtifactsCountEl: HTMLElement | null = document.getElementById('stat-artifacts-count');
  private statAchCountEl: HTMLElement | null = document.getElementById('stat-ach-count');
  private statSpEl = document.getElementById('stat-sp')!;
  private statSpTimerEl = document.getElementById('stat-sp-timer')!;
  private statArtEl = document.getElementById('stat-art')!;
  private statDigEl = document.getElementById('stat-dig')!;
  private digTooltipEl = document.getElementById('dig-tooltip') as HTMLElement | null;
  private rockInspectorEl = document.getElementById('rock-inspector') as HTMLElement | null;
  private rockInspDotEl = document.getElementById('rock-insp-dot') as HTMLElement | null;
  private rockInspNameEl = document.getElementById('rock-insp-name') as HTMLElement | null;
  private rockInspHpEl = document.getElementById('rock-insp-hp') as HTMLElement | null;
  private rockInspFillEl = document.getElementById('rock-insp-fill') as HTMLElement | null;
  private rockInspLastMs = 0;
  private statSugarEl = document.getElementById('stat-sugar')!;
  private sugarChipEl = document.getElementById('sugar-chip')!;
  private rushChipEl = document.getElementById('rush-chip')!;
  private statRushEl = document.getElementById('stat-rush')!;
  private btnBeaconEl = document.getElementById('btn-beacon')!;
  private antBarEl = document.getElementById('ant-bar')!;
  private upgradeBadgeEl = document.getElementById('upgrade-badge')!;
  private tutorialHintEl = document.getElementById('tutorial-hint')!;
  private tutorialHintIconEl = document.getElementById('tutorial-hint-icon')!;
  private tutorialHintTextEl = document.getElementById('tutorial-hint-text')!;
  private sugarCinemaOverlayEl = document.getElementById('sugar-cinema-overlay')!;
  private sugarCinemaBannerEl = document.getElementById('sugar-cinema-banner')!;
  private sugarCinemaSubEl = document.getElementById('sugar-cinema-sub')!;
  private sugarFoundOverlayEl = document.getElementById('sugar-found-overlay')!;
  private sugarRecordBadgeEl = document.getElementById('sugar-record-badge')!;
  private sugarFoundSubEl = document.getElementById('sugar-found-sub')!;
  private sugarFoundStatsEl = document.getElementById('sugar-found-stats')!;
  private sugarFoundCtaEl = document.getElementById('sugar-found-cta') as HTMLButtonElement;
  private epicClearBannerEl = document.getElementById('epic-clear-banner')!;
  private epicClearTitleEl = document.getElementById('epic-clear-title')!;
  private epicClearStatsEl = document.getElementById('epic-clear-stats')!;
  private epicBtnTimelapseEl = document.getElementById('epic-btn-timelapse') as HTMLButtonElement;
  private epicBtnSavePngEl = document.getElementById('epic-btn-save-png') as HTMLButtonElement;
  private epicBtnNextEl = document.getElementById('epic-btn-next') as HTMLButtonElement;
  private epicReopenBtnEl = document.getElementById('epic-reopen-btn') as HTMLButtonElement | null;
  private challengeChipEl = document.getElementById('challenge-chip')!;
  private statChallengeTextEl = document.getElementById('stat-challenge-text')!;
  private doctrineChipEl = document.getElementById('doctrine-chip')!;
  private statDoctrineTextEl = document.getElementById('stat-doctrine-text')!;
  private doctrineTooltipEl = document.getElementById('doctrine-tooltip') as HTMLElement | null;
  private btnOverviewEl = document.getElementById('btn-overview') as HTMLButtonElement;
  private menuChallengesCountEl = document.getElementById('menu-challenges-count')!;
  private toastContainerEl = document.getElementById('toast-container')!;

  // Multiplayer HUD elements
  private mpHudTopEl = document.getElementById('mp-hud-top')!;
  private mpHudBottomEl = document.getElementById('mp-hud-bottom')!;
  private mpModeLabelEl = document.getElementById('mp-mode-label')!;
  private mpDigPctEl = document.getElementById('mp-dig-pct')!;
  private mpPlayerCountEl = document.getElementById('mp-player-count')!;
  private mpLocalSpEl = document.getElementById('mp-local-sp')!;
  private mpSpTimerEl = document.getElementById('mp-sp-timer')!;
  private mpBtnPingEl = document.getElementById('mp-btn-ping')!;
  private mpBtnChatToggleEl = document.getElementById('mp-btn-chat-toggle')!;
  private mpAntBarEl = document.getElementById('mp-ant-bar')!;
  private mpSkillBadgeEl = document.getElementById('mp-skill-badge')!;

  // Multiplayer Vote & Chat elements
  private mpVoteBannerEl = document.getElementById('mp-vote-banner')!;
  private mpVoteTextEl = document.getElementById('mp-vote-text')!;
  private mpVoteActionsEl = document.getElementById('mp-vote-actions')!;
  private mpVoteTallyEl = document.getElementById('mp-vote-tally')!;
  private mpChatBoxEl = document.getElementById('mp-chat-box')!;
  private mpChatLogEl = document.getElementById('mp-chat-log')!;
  private mpChatFormEl = document.getElementById('mp-chat-form') as HTMLFormElement;
  private mpChatInputEl = document.getElementById('mp-chat-input') as HTMLInputElement;

  // Skill tree elements
  private stOverlayEl = document.getElementById('skill-tree-overlay')!;
  private stBgCanvasEl = document.getElementById('st-bg-canvas') as HTMLCanvasElement;
  private stHeaderTitleEl = document.getElementById('st-header-title')!;
  private stBackLabelEl = document.getElementById('st-back-label')!;
  private stCanvasWrapEl = document.getElementById('st-canvas-wrap')!;
  private stGeneralNodesEl = document.getElementById('st-general-nodes')!;
  private stLinksEl = document.getElementById('st-links') as unknown as SVGSVGElement;
  private stNodesEl = document.getElementById('st-nodes')!;
  private stPointsNumEl = document.getElementById('st-points-num')!;
  private stPointsDigitsEl = document.getElementById('st-points-digits')!;
  private stTooltipEl = document.getElementById('st-tooltip')!;
  private stTtCatEl = document.getElementById('st-tt-cat')!;
  private stTtTitleEl = document.getElementById('st-tt-title')!;
  private stTtDescEl = document.getElementById('st-tt-desc')!;
  private stTtTagsEl = document.getElementById('st-tt-tags')!;
  private stTtCostEl = document.getElementById('st-tt-cost')!;
  private stTtBuyEl = document.getElementById('st-tt-buy') as HTMLButtonElement;
  private stBtnRespecEl = document.getElementById('st-btn-respec') as HTMLButtonElement;
  private stRespecLabelEl = document.getElementById('st-respec-label')!;
  private timelapseCtrl: TimelapseController | null = null;

  // Generic modal elements
  private modalBackdropEl = document.getElementById('modal-backdrop')!;
  private modalCardEl = document.getElementById('modal-card')!;
  private modalSceneWrapEl = document.getElementById('modal-scene-wrap')!;
  private modalSceneCanvasEl = document.getElementById('modal-scene-canvas') as HTMLCanvasElement;
  private modalTitleEl = document.getElementById('modal-title')!;
  private modalBodyEl = document.getElementById('modal-body')!;
  private codexNavBarEl: HTMLElement | null = null;

  private modalSceneBanner: ModalSceneBanner;
  private skillTreeBackdrop: SkillTreeBackdrop;

  private mode: 'menu' | 'classic' | 'mp' = 'menu';
  private skillTreeOpen = false;
  private autoPopoverOpen = false;
  private lastRenderedSp = -1;
  private selectedNodeId: string = 'worker_root';
  private lastBoughtNodeId: string | null = null;
  private lastSkillPointerType = 'mouse';
  private touchSkillMode = false;
  private shopPreviewRafId = 0;
  private shopCompareSkin: AntSkinId | null = null;
  private tutorialStep: 'launch' | 'zoom' | 'pan' | 'done' = 'launch';
  private introTimers: number[] = [];
  private introRafId = 0;
  private introCancelFn: (() => void) | null = null;
  private epicNextAction: (() => void) | null = null;
  private epicCurrentLevel: LevelDefinition | null = null;
  private pendingSugarLevel: LevelDefinition | null = null;
  private hearthClickCount = 0;
  private nestClickCount = 0;
  private logoSparkClicks = 0;
  private secretCodeBuf = '';
  private konamiStep = 0;
  private beaconHintShownThisSession = false;

  // Multiplayer Lobby & Profile State
  private localNick: string;
  private localColorIndex = 0;
  private localSkin: AntSkinId = 'classic';
  private lobbyMpMode: MpMode = 'coop';
  private lobbyLevelId: string = LEVELS[0].id;
  private lobbyMapSize: MpMapSizePreset = 'auto';
  private lobbyPlayers: MpPlayerInfo[] = [];
  private lobbyStatus = '';
  private inLobbyRoom = false;
  private lobbyBrowserOpen = false;
  private lobbyBrowserRefreshTimer: number | null = null;
  private unsubOnlineLobbies: (() => void) | null = null;
  private chatMessages: ChatMessage[] = [];
  private chatOpen = true;
  private mpSyncedWithHost = false;
  private forceJoinRetryTimer: number | null = null;
  private pendingRleSync: {
    syncId: string;
    total: number;
    parts: Map<number, string>;
    payload: Extract<MpMessage, { type: 'late_sync' }>;
    fallbackTimer: number;
  } | null = null;

  private antBarButtons = new Map<
    PlayableAntId,
    { btn: HTMLButtonElement; nameEl: HTMLElement; countEl: HTMLElement; tooltipEl: HTMLElement }
  >();
  private stBuiltKey = '';
  private stNodeMap = new Map<
    string,
    { btn: HTMLButtonElement; secretLocked: boolean; lockedBadge: boolean; rank: number; className: string }
  >();
  private stLinkLines: { line: SVGLineElement; nodeId: string; reqId: string; branchColor: string; owned: boolean }[] = [];

  constructor(engine: GameEngine, mp: MultiplayerEngine, menuBg: MenuBackground) {
    this.engine = engine;
    this.mp = mp;
    this.menuBg = menuBg;

    // Activate bulletproof mobile/Android WebView CSS GPU profile (covers landscape & tablets too!)
    const syncMobileClass = () => {
      document.body.classList.toggle('is-mobile', isTouchPrimaryDevice());
    };
    syncMobileClass();
    window.addEventListener('resize', syncMobileClass);

    // Living pixel-art Sanctuary Dioramas & Skill Tree Anthill Backdrop
    this.modalSceneBanner = new ModalSceneBanner(this.modalSceneCanvasEl);
    this.skillTreeBackdrop = new SkillTreeBackdrop(this.stBgCanvasEl);

    this.localNick =
      localStorage.getItem(NICK_STORAGE_KEY) || `Муравей-${Math.floor(10 + Math.random() * 89)}`;
    if (
      localStorage.getItem(HINTS_DONE_KEY) === '1' ||
      this.engine.skillTree.state.completedLevels.length > 0 ||
      this.engine.skillTree.state.career.antsSpawned >= 6
    ) {
      this.tutorialStep = 'done';
      try {
        localStorage.setItem(HINTS_DONE_KEY, '1');
      } catch {
        // Ignore
      }
    }

    this.engine.audio.onTrackAutoSwitch = (track) => {
      this.engine.skillTree.updateSettings({ soundtrack: track.id });
      this.showToast(t('trackSwitchedToast', { name: loc(track.name, track.nameEn) }));
    };
    this.engine.skillTree.onAchievementUnlocked = (ach) => this.handleAchievementUnlocked(ach);

    // Keep Settings display mode synced with native Sugar Ants.exe F11 / Alt+Enter or browser Esc
    if (isDesktopApp()) {
      const liveMode = getCurrentDisplayMode(this.engine.skillTree.state.settings.displayMode);
      if (liveMode !== this.engine.skillTree.state.settings.displayMode) {
        this.engine.skillTree.updateSettings({ displayMode: liveMode });
      }
    }
    subscribeDisplayChanges((mode) => {
      this.engine.skillTree.updateSettings({ displayMode: mode });
      this.engine.resize();
      if (
        !this.modalBackdropEl.classList.contains('hidden') &&
        this.modalTitleEl.textContent === t('settingsTitle')
      ) {
        this.renderSettingsContent();
      }
    });

    installSanctuaryTextures();
    hydratePixelIcons();
    this.bindButtons();
    this.bindRockInspector();
    this.bindUiSounds();
    this.applyExternalLinksPolicy();
    const initialSkin = this.engine.skillTree.state.settings.selectedSkin || 'classic';
    this.menuBg.setSkin(initialSkin);
    this.syncMenuBgProgress();
    this.applySkinTheme(initialSkin);
    this.applyUiScale(this.engine.skillTree.state.settings.uiScale ?? 1);
    this.applyLanguage();
    // Defer MenuBackground animation until Language Picker / Splash finishes so ZERO canvases render underneath them!
    this.showMainMenu(false);

    let hasChosenLang = false;
    try {
      hasChosenLang = localStorage.getItem(LANG_CHOSEN_KEY) === '1';
    } catch {
      hasChosenLang = false;
    }

    if (!hasChosenLang) {
      this.showFirstLaunchLanguagePicker();
    } else {
      this.playStartupSplash();
    }
  }

  /** Applies selected ant skin as a live full-UI theme (`classic` / `alien` / `cosmic`)! */
  private applySkinTheme(skin: AntSkinId) {
    document.body.dataset.skin = skin || 'classic';
  }

  /** Strips all external links & in-dev/non-web buttons when built with `hideExternalLinks = true` (e.g. `npm run build:store`) */
  private applyExternalLinksPolicy() {
    if (!hideExternalLinks) return;
    document.querySelectorAll('[data-external-link]').forEach((el) => el.remove());
    // Remove in-development placeholder (Co-op 🚧) & non-functional web Exit button for portal compliance (Y8, CrazyGames, Poki, etc.)
    document.getElementById('menu-play-mp')?.remove();
    if (!isDesktopApp() && !isAndroidApp()) {
      document.getElementById('menu-btn-exit')?.remove();
    }
    const utilRow = document.querySelector<HTMLElement>('.menu-utility-row');
    if (utilRow && utilRow.children.length === 0) {
      utilRow.remove();
    }
  }

  /** Minimalist first-launch language picker (pure SVG flags + Русский / English) */
  private showFirstLaunchLanguagePicker() {
    this.splashOverlayEl.classList.add('hidden');
    this.langSelectOverlayEl.classList.remove('hidden', 'fade-out');

    const pick = (lang: Language) => {
      try {
        localStorage.setItem(LANG_CHOSEN_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      this.engine.audio.ensureStarted();
      this.engine.audio.playUiClick();
      this.setLanguage(lang);
      this.langSelectOverlayEl.classList.add('fade-out');
      window.setTimeout(() => {
        this.langSelectOverlayEl.classList.add('hidden');
        this.splashOverlayEl.classList.remove('hidden', 'fade-out');
        this.playStartupSplash();
      }, 280);
    };

    document.getElementById('lang-pick-ru')?.addEventListener('click', () => pick('ru'), { once: true });
    document.getElementById('lang-pick-en')?.addEventListener('click', () => pick('en'), { once: true });
  }

  /** Instant live RU / EN switcher across every static DOM label, tooltip, HUD & open screen! */
  private setLanguage(next: Language) {
    try {
      localStorage.setItem(LANG_CHOSEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    this.engine.skillTree.updateSettings({ language: next });
    this.applyLanguage();
  }

  private toggleLanguage() {
    this.setLanguage(getLang() === 'ru' ? 'en' : 'ru');
  }

  private applyLanguage() {
    const lang = getLang();
    document.documentElement.lang = lang;
    document.title = isDemoVersion ? t('docTitle').replace('Sugar Ants', 'Sugar Ants Demo') : t('docTitle');
    this.menuLangCodeEl.textContent = lang.toUpperCase();

    const setText = (id: string, text: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    const setTitle = (id: string, title: string) => {
      const el = document.getElementById(id);
      if (el) el.title = title;
    };

    // Splash & Intro skip notes
    setText('splash-skip-note', t('skipNote'));
    setText('intro-skip-note', t('skipNote'));

    // Main Menu
    const demoBadgeEl = document.getElementById('menu-demo-badge');
    if (demoBadgeEl) {
      demoBadgeEl.textContent = t('demoBadge');
      demoBadgeEl.classList.toggle('hidden', !isDemoVersion);
    }
    setText('menu-tagline', t('tagline'));
    setText('menu-mp-label', t('multiplayer'));
    setText('menu-mp-meta', '🚧');
    setText('menu-shop-label', t('shopBtn'));
    setText('menu-art-label', getLang() === 'en' ? 'Finds' : 'Находки');
    setText('menu-ach-label', getLang() === 'en' ? 'Badges' : 'Ачивки');
    setText('menu-guide-label', t('guideBtn'));
    setText('menu-lbl-levels', getLang() === 'en' ? 'Maps & Rift' : 'Карты и Разлом');
    setText('menu-lbl-codex', getLang() === 'en' ? 'Codex' : 'Кодекс');
    setText('hud-codex-label', getLang() === 'en' ? 'Codex' : 'Кодекс');
    setText('menu-lbl-blessings', getLang() === 'en' ? 'Altar' : 'Алтарь');
    setTitle('btn-codex-hud', getLang() === 'en' ? 'Colony Codex (Guide, Finds, Mutations, Badges, Gallery, Stats)' : 'Кодекс колонии (Гайд, Находки, Мутации, Ачивки, Галерея, Статистика)');
    setText('menu-lbl-gallery', t('gallery'));
    setText('menu-lbl-stats', t('stats'));
    setText('menu-lbl-mutations', t('mutations'));
    setText('menu-lbl-settings', t('settings'));
    setText('menu-lbl-credits', t('credits'));
    setText('menu-exit-label', t('exitBtn'));
    setText('menu-boosty-text', t('fullGameBtn'));
    setText('fg-tip-title', t('fullGameTooltipTitle'));
    setText('fg-tip-body', t('fullGameTooltipBody'));
    setText('menu-tg-text', t('ourTelegram'));
    this.menuVersionPillEl.textContent = GAME_VERSION;
    setTitle('menu-btn-changelog', t('changelogTitle'));
    setTitle('menu-currency-pill', `${t('shopBalance')} — ${t('shopTitle')}`);
    setTitle('menu-blessings-pill', t('tipBlessings'));

    // Classic HUD tooltips & labels
    setTitle('btn-menu', t('tipMainMenu'));
    setTitle('btn-levels', t('tipSelectLevel'));
    setTitle('btn-mutations', t('tipMutations'));
    setTitle('btn-blessings', t('tipBlessings'));
    setTitle('btn-artifacts', t('tipArtifacts'));
    setTitle('btn-achievements', t('tipAchievements'));
    setTitle('chip-sp', t('tipSp'));
    setTitle('chip-sp-timer', t('tipSpTimer'));
    setTitle('chip-art', t('tipArt'));
    setTitle('chip-dig', t('tipDig'));
    setTitle('sugar-chip', t('tipSugar'));
    setTitle('rush-chip', t('tipRush'));
    setTitle('btn-auto-summon', t('tipAuto'));
    setTitle('btn-auto-config', t('tipAutoConfig'));
    setText('auto-pop-title', t('autoPopoverTitle'));
    setText('auto-pop-mode-label', t('autoModeLabel'));
    setText('auto-pop-ants-label', t('autoAntsLabel'));
    this.autoFabLabelEl.textContent = t('autoFabLabel');
    setTitle('btn-beacon', t('tipBeacon'));
    this.beaconFabLabelEl.textContent = t('beaconLabel');
    setTitle('btn-crush-ants', t('tipCrush'));
    this.crushFabLabelEl.textContent = t('crushLabel');
    setTitle('btn-overdrive', t('tipOverdrive'));
    this.overdriveFabLabelEl.textContent = t('overdriveLabel');
    setTitle('btn-guide-hud', t('tipGuide'));
    setTitle('btn-settings-hud', t('tipSettings'));
    setTitle('btn-overview', t('tipOverview'));
    setTitle('btn-reset-cam', t('tipCenterCam'));
    setText('menu-challenges-label', t('challengesBtn'));
    setText('epic-btn-timelapse', t('timelapseBtn'));
    setTitle('btn-zoom-in', t('tipZoomIn'));
    setTitle('btn-zoom-out', t('tipZoomOut'));
    setText('btn-upgrades-label', t('skills'));

    // Sugar Cinema Banner, Sugar Found Overlay & Epic 100% Clear Banner
    this.sugarCinemaBannerEl.textContent = t('sugarCinemaBanner');
    this.sugarRecordBadgeEl.textContent = t('sugarNewRecord');
    setText('sugar-found-badge', t('sugarBadge'));
    setText('sugar-found-title', t('sugarTitle'));
    setText('epic-clear-badge', t('epicBadge'));
    setText('epic-clear-sub', t('epicSub'));
    setText('epic-btn-admire', t('epicAdmire'));
    setText('epic-btn-save-png', t('epicSavePng'));
    setText('epic-reopen-label', getLang() === 'en' ? 'Summary & Next →' : 'Итоги и далее →');

    if (this.autoPopoverOpen) {
      this.renderAutoPopover();
    }

    // Skill Tree inspector static text
    this.stBuiltKey = '';
    this.stHeaderTitleEl.textContent = getLang() === 'en' ? 'SKILL TREE' : 'ДРЕВО НАВЫКОВ';
    this.stBackLabelEl.textContent = getLang() === 'en' ? 'Back' : 'Назад';
    const stBackKeyEl = document.querySelector<HTMLElement>('#skill-tree-close .st-back-key');
    if (stBackKeyEl) {
      stBackKeyEl.textContent = isDemoVersion && !isDesktopApp() ? 'TAB' : 'ESC';
    }
    setText('st-general-title', `✦ ${t('stGeneralTitle')}`);
    setText('st-points-label', t('stAvailableSp'));
    if (!this.skillTreeOpen) {
      this.stTtCatEl.textContent = t('stTitle');
      this.stTtTitleEl.textContent = t('stSelectNode');
      const isCoarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    this.stTtDescEl.textContent = isCoarsePointer ? t('stDefaultDescTouch') : t('stDefaultDesc');
    } else {
      this.renderSkillTree(false);
    }

    // Multiplayer HUD tooltips & chat input
    setTitle('mp-btn-menu', t('mpHudExit'));
    setTitle('mp-chip-dig', t('mpHudDig'));
    setTitle('mp-chip-players', t('mpHudPlayers'));
    setTitle('mp-chip-sp', t('mpHudSp'));
    setTitle('mp-chip-timer', t('mpHudTimer'));
    setTitle('mp-btn-ping', t('mpHudPing'));
    setTitle('mp-btn-chat-toggle', t('mpHudChat'));
    setTitle('mp-btn-settings', t('tipSettings'));
    setTitle('mp-btn-reset-cam', t('mpHudBase'));
    setTitle('mp-btn-zoom-in', t('tipZoomIn'));
    setTitle('mp-btn-zoom-out', t('tipZoomOut'));
    setText('mp-btn-skills-label', t('skills'));
    this.mpChatInputEl.placeholder = t('mpChatPlaceholder');

    this.syncMenuSummary();
    if (this.mode === 'classic') {
      this.sync();
      this.renderTutorialHint();
    } else if (this.mode === 'mp') {
      this.syncMpHud();
      this.syncMpVoteBanner();
    }
  }

  private applyUiScale(scale: number) {
    const clamped = Math.max(0.85, Math.min(1.2, Math.round(scale * 20) / 20));
    document.documentElement.style.setProperty('--ui-scale', String(clamped));
    if (this.skillTreeOpen) {
      requestAnimationFrame(() => this.fitSkillTreeCanvas());
    }
  }

  /** Crisp tactile UI hover & click SFX across ALL menus, cards, tabs, skill tree nodes & controls! */
  private bindUiSounds() {
    let lastHovered: Element | null = null;
    const selector = [
      '.mbtn', '.mbtn-mini', '.mbtn-medallion', '.mbtn-util', '.menu-corner-btn', '.menu-lang-btn', '.lang-pick-card',
      '.beacon-fab', '.auto-config-pill', '.auto-mode-chip', '.auto-ant-chip', '.touch-cam-btn',
      '.action-btn', '.pill-btn', '.icon-btn', '.ant-btn', '.upgrade-btn', '.track-card', '.guide-tab', '.codex-tab', '.doctrine-card',
      '.st-node', '.st-tt-buy', '.st-close-btn', '.guide-card', '.blessing-card', '.ach-card',
      '.artifact-card', '.shop-item-card', '.mutation-choice', '.card-row', '.gallery-card',
      '.vol-mute-btn', '.vol-slider-row', '.settings-select', '.modal-close-btn',
      '.demo-qr-btn', '.boosty-link-btn', '.tg-donate-btn', '.sugar-found-cta', '.emoji-btn'
    ].join(', ');
    document.addEventListener('pointerover', (e) => {
      if ((e as PointerEvent).pointerType === 'touch') return;
      const btn = (e.target as HTMLElement | null)?.closest(selector);
      if (btn && btn !== lastHovered && !(btn as HTMLButtonElement).disabled) {
        lastHovered = btn;
        this.engine.audio.playUiHover();
      } else if (!btn) {
        lastHovered = null;
      }
    });
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.tagName === 'INPUT') return;
      const btn = target.closest(selector);
      if (btn && !(btn as HTMLButtonElement).disabled) {
        // Let skill buy / shop buy / blessing unlock play their own milestone sound without clashing
        if (btn.classList.contains('st-tt-buy') || btn.classList.contains('st-node')) {
          if (btn.classList.contains('st-node')) this.engine.audio.playUiClick();
          return;
        }
        this.engine.audio.playUiClick();
      }
    });
  }

  /** Studio Splash Screen (GrAx STUDIO) smoothly dissolving into the stylish Main Menu */
  private playStartupSplash() {
    const el = this.splashOverlayEl;
    if (!el) {
      if (this.mode === 'menu') this.menuBg.start();
      return;
    }
    this.menuBg.stop();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (this.mode === 'menu') this.menuBg.start();
      el.classList.add('fade-out');
      setTimeout(() => el.classList.add('hidden'), 460);
    };

    el.addEventListener('click', () => {
      this.engine.audio.ensureStarted();
      finish();
    }, { once: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        finish();
        window.removeEventListener('keydown', onKey);
      }
    };
    window.addEventListener('keydown', onKey);

    setTimeout(() => this.engine.audio.playSplashLogo(), 120);
    setTimeout(() => {
      window.removeEventListener('keydown', onKey);
      finish();
    }, 2050);
  }

  /** Original Epic 4-Beat Subterranean Intro: Blocks -> Ant Colony -> One Sugar -> Launch! */
  private playPreGameIntro(onComplete: () => void) {
    this.cancelPreGameIntro();
    this.engine.introActive = true;
    this.menuBg.stop();
    // Hide HUD layers underneath the opaque intro so mobile GPU composites ONLY the intro!
    this.hudTopEl.classList.add('hidden');
    this.hudBottomEl.classList.add('hidden');
    this.beaconDockEl.classList.add('hidden');
    this.touchCamControlsEl.classList.add('hidden');
    this.epicClearBannerEl.classList.add('hidden');
    this.epicReopenBtnEl?.classList.add('hidden');
    const isMobile = isTouchPrimaryDevice();

    const lvl = this.engine.world.level;
    const lvlIdx = Math.max(0, LEVELS.findIndex((l) => l.id === lvl.id));
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][lvlIdx] || String(lvlIdx + 1);
    const totalBlocks = Math.max(1000, this.engine.world.stats.totalBreakable);
    const lvlDisplayName = loc(lvl.name, lvl.nameEn).toUpperCase();
    const blocksWord = t('introBlocksWord');

    // 100% original Sugar Ants pixel-geometric SVG emblems for each beat
    const svgBlocks = `<svg viewBox="0 0 96 96" shape-rendering="crispEdges">
      <rect x="20" y="20" width="56" height="56" rx="4" fill="#1b1410" stroke="#ffad42" stroke-width="3"/>
      <rect x="24" y="24" width="48" height="12" fill="#4f3622"/>
      <rect x="24" y="36" width="48" height="12" fill="#6b4428"/>
      <rect x="24" y="48" width="48" height="12" fill="#4e525c"/>
      <rect x="24" y="60" width="48" height="12" fill="#2a2038"/>
      <path d="M48 20 L44 36 L53 46 L42 62 L49 76" fill="none" stroke="#ffe26a" stroke-width="3"/>
      <path d="M22 48 L38 45 L44 36" fill="none" stroke="#ffad42" stroke-width="2"/>
      <path d="M74 54 L58 52 L53 46" fill="none" stroke="#ffad42" stroke-width="2"/>
      <rect x="46" y="44" width="6" height="6" fill="#ffffff"/>
    </svg>`;

    const svgColony = `<svg viewBox="0 0 96 96" shape-rendering="crispEdges">
      <circle cx="48" cy="48" r="13" fill="#0d2b1a" stroke="#3ce87a" stroke-width="3"/>
      <circle cx="48" cy="48" r="5" fill="#7dffb2"/>
      <g class="swarm-ring">
        <g transform="translate(48 16)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
        <g transform="translate(76 32) rotate(60)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
        <g transform="translate(76 64) rotate(120)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
        <g transform="translate(48 80) rotate(180)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
        <g transform="translate(20 64) rotate(240)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
        <g transform="translate(20 32) rotate(300)"><rect x="-3" y="-6" width="6" height="4" fill="#7dffb2"/><rect x="-2" y="-1" width="4" height="4" fill="#3ce87a"/><rect x="-3" y="4" width="6" height="5" fill="#25b85c"/></g>
      </g>
    </svg>`;

    const svgSugar = `<svg viewBox="0 0 96 96" shape-rendering="crispEdges">
      <circle cx="48" cy="48" r="38" fill="none" stroke="#ffe26a" stroke-opacity="0.28" stroke-width="1.5" stroke-dasharray="5 5"/>
      <circle cx="48" cy="48" r="26" fill="none" stroke="#ffe26a" stroke-opacity="0.52" stroke-width="2"/>
      <g class="sugar-float">
        <rect x="30" y="30" width="36" height="36" fill="#ffcf4a"/>
        <rect x="33" y="33" width="30" height="30" fill="#ffe985"/>
        <rect x="36" y="36" width="24" height="24" fill="#fff7cc"/>
        <rect x="39" y="39" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="10" width="4" height="10" fill="#fff7cc"/>
        <rect x="46" y="76" width="4" height="10" fill="#fff7cc"/>
        <rect x="10" y="46" width="10" height="4" fill="#fff7cc"/>
        <rect x="76" y="46" width="10" height="4" fill="#fff7cc"/>
      </g>
    </svg>`;

    const svgLaunch = `<svg viewBox="0 0 96 96" fill="none">
      <polygon points="48,10 82,48 48,86 14,48" stroke="#7dffb2" stroke-width="3" fill="rgba(60,232,122,0.14)"/>
      <polygon points="48,22 70,48 48,74 26,48" stroke="#ffe26a" stroke-width="2.5" fill="rgba(255,226,106,0.18)"/>
      <circle cx="48" cy="48" r="8" fill="#ffffff"/>
    </svg>`;

    const beats: {
      step: 0 | 1 | 2 | 3;
      delayMs: number;
      kicker: string;
      big: string;
      small: string;
      svg: string;
      rollTo?: number;
    }[] = [
      {
        step: 0,
        delayMs: 0,
        kicker: t('introBeat0Kicker'),
        big: `${formatNum(totalBlocks)} ${blocksWord}`,
        small: t('introBeat0Small'),
        svg: svgBlocks,
        rollTo: totalBlocks
      },
      {
        step: 1,
        delayMs: 2300,
        kicker: t('introBeat1Kicker'),
        big: t('introBeat1Big'),
        small: t('introBeat1Small'),
        svg: svgColony
      },
      {
        step: 2,
        delayMs: 4700,
        kicker: t('introBeat2Kicker'),
        big: t('introBeat2Big'),
        small: t('introBeat2Small'),
        svg: svgSugar
      },
      {
        step: 3,
        delayMs: 7100,
        kicker: `${t('introMapWord')} ${roman} • ${lvlDisplayName}`,
        big: t('introBeat3Big'),
        small: t('introBeat3Small'),
        svg: svgLaunch
      }
    ];

    const el = this.introOverlayEl;
    el.style.setProperty('--map-accent', lvl.palette.accentHex);
    el.classList.remove('hidden', 'fade-out');

    const dots = Array.from(this.introDotsEl.querySelectorAll<HTMLElement>('.intro-dot'));
    const waves = Array.from(this.introShockwavesEl.querySelectorAll<HTMLElement>('.intro-wave'));

    const showBeat = (b: (typeof beats)[number]) => {
      if (this.introRafId) {
        cancelAnimationFrame(this.introRafId);
        this.introRafId = 0;
      }

      el.dataset.beat = String(b.step);
      this.introVisualEl.innerHTML = b.svg;
      this.introKickerEl.textContent = b.kicker;
      this.introSmallEl.textContent = b.small;

      if (!isMobile) {
        el.classList.remove('beat-impact');
        for (const w of waves) w.style.animation = 'none';
        this.introStageEl.style.animation = 'none';
        // ONE batched layout flush instead of 5 separate synchronous reflows per beat!
        void this.introStageEl.offsetWidth;
        el.classList.add('beat-impact');
        for (const w of waves) w.style.animation = '';
        this.introStageEl.style.animation = '';
      } else {
        // Lightweight pure GPU-composited stage swap on mobile (zero shockwaves/shake reflow!)
        this.introStageEl.style.animation = 'none';
        void this.introStageEl.offsetWidth;
        this.introStageEl.style.animation = '';
      }

      // Update progress segments
      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === b.step);
        dot.classList.toggle('done', idx < b.step);
      });

      this.engine.audio.playIntroBeat(b.step);

      // Odometer count-up for real block count on Beat 0 (throttled to ~20 Hz on mobile for zero DOM jank!)
      if (b.rollTo !== undefined) {
        const target = b.rollTo;
        const startMs = performance.now();
        const durMs = 900;
        const minStepMs = isMobile ? 52 : 24;
        let lastDrawMs = -minStepMs;
        const tick = (now: number) => {
          const p = Math.min(1, (now - startMs) / durMs);
          if (p >= 1 || now - lastDrawMs >= minStepMs) {
            lastDrawMs = now;
            const eased = 1 - Math.pow(1 - p, 3);
            const cur = Math.round(target * eased);
            this.introBigEl.textContent = `${formatNum(cur)} ${blocksWord}`;
          }
          if (p < 1) {
            this.introRafId = requestAnimationFrame(tick);
          } else {
            this.introRafId = 0;
          }
        };
        this.introBigEl.textContent = `0 ${blocksWord}`;
        this.introRafId = requestAnimationFrame(tick);
      } else {
        this.introBigEl.textContent = b.big;
      }
    };

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this.engine.introActive = false;
      this.clearIntroTimers();
      window.removeEventListener('keydown', onKey);
      el.removeEventListener('click', finish);
      this.introCancelFn = null;
      el.classList.add('fade-out');
      setTimeout(() => el.classList.add('hidden'), isMobile ? 300 : 420);
      onComplete();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        finish();
      }
    };

    this.introCancelFn = finish;
    el.addEventListener('click', finish);
    window.addEventListener('keydown', onKey);

    // Wait 1 paint frame before launching Beat 0 so synchronous World generation GC finishes BEFORE animations start!
    this.introRafId = requestAnimationFrame(() => {
      this.introRafId = 0;
      if (done) return;
      for (const b of beats) {
        if (b.delayMs === 0) {
          showBeat(b);
        } else {
          this.introTimers.push(window.setTimeout(() => showBeat(b), b.delayMs));
        }
      }
      this.introTimers.push(window.setTimeout(finish, 9300));
    });
  }

  private clearIntroTimers() {
    for (const t of this.introTimers) window.clearTimeout(t);
    this.introTimers = [];
    if (this.introRafId) {
      cancelAnimationFrame(this.introRafId);
      this.introRafId = 0;
    }
  }

  private cancelPreGameIntro() {
    this.engine.introActive = false;
    this.clearIntroTimers();
    if (this.introCancelFn) {
      const fn = this.introCancelFn;
      this.introCancelFn = null;
      fn();
    }
    this.introOverlayEl.classList.add('hidden');
  }

  private bindButtons() {
    // Main menu buttons
    document.getElementById('menu-btn-lang')!.addEventListener('click', () => {
      this.toggleLanguage();
    });

    document.getElementById('menu-play-classic')!.addEventListener('click', () => {
      this.engine.audio.ensureStarted();
      const saved = this.engine.getSavedRunSummary();
      if (saved) {
        // Seamlessly resume saved mid-map run right where the player left off!
        this.enterClassicGame();
        if (saved.digPct > 0) {
          this.showToast(t('toastResumeRun', { name: saved.levelName, pct: saved.digPct }));
        }
      } else {
        const targetLvl = this.engine.skillTree.state.currentLevelId;
        const resolvedId = this.engine.skillTree.isLevelUnlocked(targetLvl) ? targetLvl : LEVELS[0].id;
        this.launchLevelWithDoctrinePrompt(resolvedId);
      }
    });

    document.getElementById('menu-btn-challenges')?.addEventListener('click', () => {
      this.engine.audio.ensureStarted();
      this.openChallengesModal();
    });

    document.getElementById('menu-btn-changelog')!.addEventListener('click', () => this.openChangelogModal());
    document.getElementById('menu-currency-pill')!.addEventListener('click', () => this.openShopModal());
    document.getElementById('menu-blessings-pill')!.addEventListener('click', () => this.openBlessingsModal());
    document.getElementById('menu-btn-shop')!.addEventListener('click', () => this.openShopModal());
    document.getElementById('menu-btn-codex')?.addEventListener('click', () => {
      const hasPending = (this.engine.skillTree.state.pendingMutationPicks || 0) > 0 && this.engine.skillTree.state.mutations.length < MUTATIONS.length;
      this.openCodexModal(hasPending ? 'mutations' : 'guide');
    });
    document.getElementById('menu-btn-blessings')?.addEventListener('click', () => this.openBlessingsModal());
    document.getElementById('menu-btn-artifacts')?.addEventListener('click', () => this.openCodexModal('artifacts'));
    document.getElementById('menu-btn-achievements')?.addEventListener('click', () => this.openCodexModal('achievements'));
    document.getElementById('menu-btn-guide')?.addEventListener('click', () => this.openCodexModal('guide'));
    document.getElementById('menu-btn-levels')!.addEventListener('click', () => this.openLevelsModal());
    document.getElementById('menu-btn-gallery')?.addEventListener('click', () => this.openCodexModal('gallery'));
    document.getElementById('menu-btn-stats')?.addEventListener('click', () => this.openCodexModal('stats'));
    document.getElementById('menu-btn-mutations')?.addEventListener('click', () => this.openCodexModal('mutations'));
    document.getElementById('menu-btn-settings')!.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('menu-btn-credits')?.addEventListener('click', () => this.openCodexModal('credits'));
    document.getElementById('menu-btn-exit')?.addEventListener('click', () => {
      this.engine.saveRunProgress();
      if (!exitGameApp()) {
        this.showToast(t('exitWebToast'));
      }
    });
    document.getElementById('menu-boosty-link')?.addEventListener('click', () => {
      this.openFullGameModal();
    });
    document.getElementById('menu-tg-link')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_telegram');
      this.syncMenuSummary();
    });
    // Secret easter egg: boop a crawling background ant in the Main Menu!
    this.mainMenuEl.addEventListener('pointerdown', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('button, a, .full-game-wrap, .menu-title-frame')) return;
      if (this.menuBg.hitTestAndBoop(e.clientX, e.clientY)) {
        this.engine.audio.ensureStarted();
        this.engine.audio.playRevealPop(1);
        this.engine.skillTree.unlockAchievement('menu_ant_boop');
      }
    });

    // Easter Egg #5 ("Искрящаяся вывеска"): Clicking the SUGAR ANTS title plaque makes it sparkle & burst!
    const titleFrameEl = this.mainMenuEl.querySelector('.menu-title-frame') as HTMLElement | null;
    if (titleFrameEl) {
      titleFrameEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.engine.audio.ensureStarted();
        this.logoSparkClicks++;
        const isMega = this.logoSparkClicks === 7;
        this.engine.audio.playLogoSpark(this.logoSparkClicks);
        titleFrameEl.classList.add('logo-sparkling');
        window.setTimeout(() => titleFrameEl.classList.remove('logo-sparkling'), isMega ? 700 : 280);

        const originX = e.clientX;
        const originY = e.clientY;
        const count = isMega ? 28 : 11;
        const colors = ['#ffe878', '#63f5a4', '#ffffff', '#ffbe4d', '#7cf2ff'];
        for (let i = 0; i < count; i++) {
          const sp = document.createElement('span');
          sp.className = 'logo-spark-particle';
          const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
          const dist = (isMega ? 58 : 28) + Math.random() * (isMega ? 78 : 42);
          sp.style.left = `${originX + (Math.random() - 0.5) * 28}px`;
          sp.style.top = `${originY + (Math.random() - 0.5) * 14}px`;
          sp.style.background = colors[i % colors.length];
          sp.style.boxShadow = `0 0 8px ${colors[i % colors.length]}`;
          sp.style.setProperty('--sx', `${Math.round(Math.cos(ang) * dist)}px`);
          sp.style.setProperty('--sy', `${Math.round(Math.sin(ang) * dist - 14)}px`);
          this.mainMenuEl.appendChild(sp);
          window.setTimeout(() => sp.remove(), 820);
        }

        if (isMega) {
          this.engine.audio.playSecretChime();
          const unlockedNow = this.engine.skillTree.unlockAchievement('secret_logo_sparks');
          if (unlockedNow) {
            this.showToast(t('toastSecretLogoSparks'));
            this.syncMenuSummary();
          }
          this.logoSparkClicks = 0;
        }
      });
    }

    // Easter Egg #1 ("Хранитель очага"): Click 5× on the Brazier (Guide Book) or Golden Mandala (Blessings)!
    this.modalSceneCanvasEl.addEventListener('click', (e) => {
      const rect = this.modalSceneCanvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      if (this.modalSceneBanner.handleClick(nx, ny)) {
        this.engine.audio.ensureStarted();
        this.hearthClickCount++;
        this.engine.audio.playLogoSpark(this.hearthClickCount);
        if (this.hearthClickCount >= 5) {
          this.hearthClickCount = 0;
          this.modalSceneBanner.triggerHearthEasterEgg();
          this.engine.audio.playSecretChime();
          const unlockedNow = this.engine.skillTree.unlockAchievement('secret_hearth_keeper');
          if (unlockedNow) {
            this.showToast(t('toastSecretHearth'));
            this.syncMenuSummary();
            this.sync();
          }
        }
      }
    });

    // Easter Egg #2 ("Сердце муравейника"): Click the Golden Sugar Heart or catch a patrolling ant on Skill Tree backdrop!
    this.stOverlayEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('.st-node, .st-general-panel, .st-inspector-panel, .st-top-bar, button')) return;
      const rect = this.stBgCanvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      if (this.skillTreeBackdrop.tryClickAnthillSecret(nx, ny)) {
        this.engine.audio.ensureStarted();
        this.engine.audio.playSecretChime();
        const unlockedNow = this.engine.skillTree.unlockAchievement('secret_anthill_heart');
        if (unlockedNow) {
          this.showToast(t('toastSecretAnthill'));
          this.syncMenuSummary();
          this.sync();
        }
      }
    });

    // Classic HUD buttons
    document.getElementById('btn-menu')!.addEventListener('click', () => this.showMainMenu());
    this.btnAutoSummonEl.addEventListener('click', () => {
      const next = !this.engine.skillTree.state.settings.autoSummon;
      this.engine.skillTree.updateSettings({ autoSummon: next });
      this.sync();
      if (this.autoPopoverOpen) this.renderAutoPopover();
      this.showToast(next ? t('setAutoSummonOn') : t('setAutoSummonOff'));
    });
    this.btnAutoConfigEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleAutoPopover();
    });
    document.getElementById('auto-pop-close')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeAutoPopover();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!this.autoPopoverOpen) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('#auto-popover') || target.closest('#btn-auto-config') || target.closest('#btn-auto-summon')) {
        return;
      }
      this.closeAutoPopover();
    });
    this.btnBeaconEl.addEventListener('click', () => {
      this.closeAutoPopover();
      this.engine.toggleBeaconMode();
    });
    this.btnCrushAntsEl.addEventListener('click', () => {
      this.closeAutoPopover();
      this.engine.crushAllAnts();
    });
    this.btnOverdriveEl.addEventListener('click', () => {
      this.closeAutoPopover();
      this.engine.triggerOverdrivePulse();
    });
    this.btnOverviewEl?.addEventListener('click', () => {
      this.engine.toggleOverview();
    });
    this.doctrineChipEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.doctrineChipEl.classList.toggle('tooltip-open');
    });
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('#doctrine-chip')) {
        this.doctrineChipEl?.classList.remove('tooltip-open');
      }
    });
    document.getElementById('btn-codex-hud')?.addEventListener('click', () => {
      const hasPending = (this.engine.skillTree.state.pendingMutationPicks || 0) > 0 && this.engine.skillTree.state.mutations.length < MUTATIONS.length;
      this.openCodexModal(hasPending ? 'mutations' : 'guide');
    });
    document.getElementById('btn-guide-hud')?.addEventListener('click', () => this.openCodexModal('guide'));
    document.getElementById('btn-settings-hud')!.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('btn-reset-cam')!.addEventListener('click', () => {
      this.engine.setOverview(false);
      this.engine.resetCamera();
    });
    this.stBtnRespecEl?.addEventListener('click', () => {
      if (this.mode !== 'classic') return;
      const res = this.engine.respecSkillTree();
      if (res.ok) {
        this.engine.audio.playEvolutionUnlock();
        this.showToast(t('respecToast', { sp: res.refundedSp }));
        this.renderSkillTree(false);
      } else if (res.alreadyUsed) {
        this.showToast(t('respecUsed'));
      } else {
        this.showToast(t('respecNothing'));
      }
    });
    document.getElementById('btn-upgrades')!.addEventListener('click', () => this.openSkillTree());
    document.getElementById('btn-mutations')?.addEventListener('click', () => this.openCodexModal('mutations'));
    document.getElementById('btn-blessings')!.addEventListener('click', () => this.openBlessingsModal());
    document.getElementById('btn-artifacts')?.addEventListener('click', () => this.openCodexModal('artifacts'));
    document.getElementById('btn-achievements')?.addEventListener('click', () => this.openCodexModal('achievements'));
    document.getElementById('btn-levels')!.addEventListener('click', () => this.openLevelsModal());

    // Mobile Touch Camera Controls (Classic: zoom only; 1-finger pan is always active when no ant/beacon selected!)
    document.getElementById('btn-zoom-in')!.addEventListener('click', () => this.engine.zoomBy(1.32));
    document.getElementById('btn-zoom-out')!.addEventListener('click', () => this.engine.zoomBy(0.76));

    // Mobile Touch Camera Controls (Multiplayer: zoom only; 1-finger pan is default when no ant/ping selected!)
    document.getElementById('mp-btn-zoom-in')!.addEventListener('click', () => this.mp.zoomBy(1.32));
    document.getElementById('mp-btn-zoom-out')!.addEventListener('click', () => this.mp.zoomBy(0.76));

    // Epic Diamond-Sugar Found Celebration CTA -> smoothly opens Mutation choice!
    this.sugarFoundCtaEl.addEventListener('click', () => {
      const lvl = this.pendingSugarLevel || this.engine.world.level;
      this.pendingSugarLevel = null;
      this.sugarFoundOverlayEl.classList.add('hidden');
      this.openSugarMutationModal(lvl);
    });

    // Epic 100% Clear Banner buttons
    this.epicBtnTimelapseEl?.addEventListener('click', () => {
      const lvl = this.epicCurrentLevel || this.engine.world.level;
      const tl = this.engine.timelapse.exportData() || loadSavedTimelapse(lvl.id);
      if (tl) this.openTimelapseModal(lvl, tl);
    });
    this.epicBtnSavePngEl.addEventListener('click', () => {
      const lvl = this.epicCurrentLevel || this.engine.world.level;
      if (downloadArtworkPng(lvl, true, getLang())) {
        this.showToast(t('gallerySavedToast', { name: loc(lvl.name, lvl.nameEn) }));
      }
    });
    document.getElementById('epic-btn-admire')!.addEventListener('click', () => {
      this.epicClearBannerEl.classList.add('hidden');
      this.epicReopenBtnEl?.classList.remove('hidden');
    });
    this.epicReopenBtnEl?.addEventListener('click', () => {
      this.epicReopenBtnEl?.classList.add('hidden');
      this.epicClearBannerEl.classList.remove('hidden');
    });
    this.epicBtnNextEl.addEventListener('click', () => {
      this.epicClearBannerEl.classList.add('hidden');
      this.epicReopenBtnEl?.classList.add('hidden');
      this.epicNextAction?.();
    });

    // Multiplayer HUD buttons
    document.getElementById('mp-btn-menu')!.addEventListener('click', () => {
      this.leaveMultiplayerRoom();
      this.showMainMenu();
    });
    document.getElementById('mp-btn-ping')!.addEventListener('click', () => this.mp.togglePingMode());
    document.getElementById('mp-btn-chat-toggle')!.addEventListener('click', () => {
      this.chatOpen = !this.chatOpen;
      this.mpChatBoxEl.classList.toggle('hidden', !this.chatOpen);
      if (this.chatOpen) {
        this.mpBtnChatToggleEl.classList.remove('ping-active');
        this.renderChatLogs();
      }
    });
    document.getElementById('mp-btn-settings')!.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('mp-btn-reset-cam')!.addEventListener('click', () => this.mp.resetCamera());
    document.getElementById('mp-btn-skills')!.addEventListener('click', () => this.openSkillTree());

    // In-game chat form & emoji buttons
    this.mpChatFormEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.mpChatInputEl.value.trim();
      if (!text) return;
      this.mpChatInputEl.value = '';
      this.sendChatMessage(text);
    });

    this.mpChatBoxEl.querySelectorAll('.emoji-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const em = (btn as HTMLElement).dataset.emoji || '🐜';
        this.sendChatMessage(em);
      });
    });

    // Skill tree buttons
    document.getElementById('skill-tree-close')!.addEventListener('click', () => this.closeSkillTree());
    this.stTtBuyEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryBuySkillNode(this.selectedNodeId);
    });
    // Guarantee mobile / Android APK / touch-web ALWAYS selects skills to read first instead of buying on 1 tap!
    window.addEventListener('touchstart', () => {
      this.touchSkillMode = true;
    }, { passive: true, capture: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        this.touchSkillMode = true;
      }
    }, { passive: true, capture: true });
    window.addEventListener('resize', () => {
      if (this.skillTreeOpen) this.fitSkillTreeCanvas();
    });

    // Modal close
    document.getElementById('modal-close')!.addEventListener('click', () => this.closeModal());
    this.modalBackdropEl.addEventListener('click', (e) => {
      if (e.target === this.modalBackdropEl) this.closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;

      // Easter Egg #3 ("Код колонии"): Typing SUGAR or Konami ↑↑↓↓←→←→ in Main Menu summons a Golden Queen Procession!
      if (
        this.mode === 'menu' &&
        !this.mainMenuEl.classList.contains('hidden') &&
        this.modalBackdropEl.classList.contains('hidden')
      ) {
        const konamiSeq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
        if (e.key === konamiSeq[this.konamiStep]) {
          this.konamiStep++;
        } else {
          this.konamiStep = e.key === konamiSeq[0] ? 1 : 0;
        }
        const ch = e.key.length === 1 ? e.key.toUpperCase() : '';
        if (ch >= 'A' && ch <= 'Z') {
          this.secretCodeBuf = (this.secretCodeBuf + ch).slice(-5);
        }
        if (this.secretCodeBuf === 'SUGAR' || this.konamiStep >= konamiSeq.length) {
          this.secretCodeBuf = '';
          this.konamiStep = 0;
          this.engine.audio.ensureStarted();
          this.engine.audio.playSecretChime();
          this.menuBg.triggerGoldenProcession();
          this.showToast(t('toastSecretSugarCode'));
          this.engine.skillTree.unlockAchievement('secret_sugar_code');
          this.syncMenuSummary();
        }
      }
      if (!this.sugarFoundOverlayEl.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.sugarFoundCtaEl.click();
        }
        return;
      }
      if (e.key === 'v' || e.key === 'V' || e.key === 'м' || e.key === 'М') {
        if (this.mode === 'classic' && !this.skillTreeOpen && this.modalBackdropEl.classList.contains('hidden')) {
          this.engine.triggerOverdrivePulse();
        }
        return;
      }
      if (e.key === 'Tab' || e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
        if (this.mode === 'classic' && this.modalBackdropEl.classList.contains('hidden')) {
          e.preventDefault();
          if (this.skillTreeOpen) this.closeSkillTree();
          else this.openSkillTree();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (!this.modalBackdropEl.classList.contains('hidden')) {
          this.closeModal();
        } else if (this.autoPopoverOpen) {
          this.closeAutoPopover();
        } else if (this.skillTreeOpen) {
          this.closeSkillTree();
        } else if (this.mode === 'classic' && this.engine.beaconMode) {
          this.engine.toggleBeaconMode();
        } else if (this.mode !== 'menu') {
          this.showMainMenu();
        }
      }
    });

    // Auto-reconnect MQTT & resync exact map/chat/vote ONLY when in an active Multiplayer match!
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || this.mode !== 'mp') return;
      onlineDirectory.ensureLiveConnection();
      if (this.mode === 'mp' && this.mpTransport && !this.mpTransport.isHost) {
        setTimeout(() => {
          if (!this.mpTransport || this.mpTransport.isHost || this.mode !== 'mp') return;
          if (this.mpSyncedWithHost) {
            this.mpTransport.send({ type: 'resync_req', playerId: this.mpTransport.localId });
          } else {
            this.mpTransport.send({
              type: 'hello',
              player: this.makeLocalPlayerInfo(this.mpTransport.localId, false),
              password: ''
            });
          }
        }, 350);
      }
    });
  }

  private clearForceJoinRetry() {
    if (this.forceJoinRetryTimer !== null) {
      window.clearInterval(this.forceJoinRetryTimer);
      this.forceJoinRetryTimer = null;
    }
  }

  private clearPendingRleSync() {
    if (this.pendingRleSync) {
      window.clearTimeout(this.pendingRleSync.fallbackTimer);
      this.pendingRleSync = null;
    }
  }

  private leaveMultiplayerRoom() {
    this.clearForceJoinRetry();
    this.clearPendingRleSync();
    this.mpSyncedWithHost = false;
    this.mpTransport?.close();
    this.mpTransport = null;
    this.inLobbyRoom = false;
    this.lobbyPlayers = [];
  }

  showMainMenu(startBg = true) {
    // Save active mid-map Classic progress (or cleanly restore Classic if exiting a Challenge or Endless Rift!)
    if (this.mode === 'classic') {
      this.engine.cancelPendingCinematics();
      if (this.engine.skillTree.activeChallenge || this.engine.isProceduralRift || this.engine.skillTree.activeRift) {
        this.engine.exitChallengeAndRestore();
      } else {
        this.engine.saveRunProgress();
      }
    }
    this.mode = 'menu';
    this.closeAutoPopover();
    this.closeSkillTree();
    this.hideSugarCinematic();
    this.engine.paused = true;
    notifyYandexGameplayStop();
    this.mp.stop();

    this.hudTopEl.classList.add('hidden');
    this.hudBottomEl.classList.add('hidden');
    this.beaconDockEl.classList.add('hidden');
    this.touchCamControlsEl.classList.add('hidden');
    this.mpTouchCamControlsEl.classList.add('hidden');
    this.tutorialHintEl.classList.add('hidden');
    this.sugarFoundOverlayEl.classList.add('hidden');
    this.epicClearBannerEl.classList.add('hidden');
    this.epicReopenBtnEl?.classList.add('hidden');
    this.rockInspectorEl?.classList.add('hidden');
    this.mpHudTopEl.classList.add('hidden');
    this.mpHudBottomEl.classList.add('hidden');
    this.mpVoteBannerEl.classList.add('hidden');
    this.mpChatBoxEl.classList.add('hidden');
    this.mpCanvasEl.classList.add('hidden');
    this.gameCanvasEl.classList.remove('hidden');

    this.mainMenuEl.classList.remove('hidden');
    this.syncMenuSummary();
    if (startBg) {
      this.menuBg.start();
    } else {
      this.menuBg.stop();
    }
  }

  enterClassicGame() {
    this.mode = 'classic';
    this.closeModal();
    this.closeAutoPopover();
    this.hideSugarCinematic();
    this.mp.stop();
    this.menuBg.stop();

    this.mainMenuEl.classList.add('hidden');
    this.sugarFoundOverlayEl.classList.add('hidden');
    this.epicClearBannerEl.classList.add('hidden');
    this.epicReopenBtnEl?.classList.add('hidden');
    this.rockInspectorEl?.classList.add('hidden');
    this.mpHudTopEl.classList.add('hidden');
    this.mpHudBottomEl.classList.add('hidden');
    this.mpTouchCamControlsEl.classList.add('hidden');
    this.mpVoteBannerEl.classList.add('hidden');
    this.mpChatBoxEl.classList.add('hidden');
    this.mpCanvasEl.classList.add('hidden');

    this.gameCanvasEl.classList.remove('hidden');
    this.hudTopEl.classList.remove('hidden');
    this.hudBottomEl.classList.remove('hidden');
    this.beaconDockEl.classList.remove('hidden');
    this.touchCamControlsEl.classList.remove('hidden');
    this.engine.paused = false;
    notifyYandexGameplayStart();
    this.sync();
    this.renderTutorialHint();
  }

  enterMultiplayerMatch(opts: {
    seed: number;
    levelId: string;
    mpMode: MpMode;
    vsBot: boolean;
    localPlayerId: string;
    players: MpPlayerInfo[];
    width?: number;
    height?: number;
    transport: MpTransport | null;
    emptyRle?: string;
    sugarFound?: boolean;
    activeVote?: SyncedVotePayload | null;
    startingSp?: number;
    preserveExistingBases?: boolean;
  }) {
    this.mode = 'mp';
    this.inLobbyRoom = false;
    // Start with chat collapsed on small mobile screens so the map stays unobstructed!
    this.chatOpen = !isMobileDevice();
    this.mpBtnChatToggleEl.classList.remove('ping-active');
    this.closeModal();
    this.closeAutoPopover();
    this.closeSkillTree();
    this.hideSugarCinematic();
    this.engine.paused = true;
    this.menuBg.stop();

    this.mainMenuEl.classList.add('hidden');
    this.hudTopEl.classList.add('hidden');
    this.hudBottomEl.classList.add('hidden');
    this.beaconDockEl.classList.add('hidden');
    this.touchCamControlsEl.classList.add('hidden');
    this.tutorialHintEl.classList.add('hidden');
    this.sugarFoundOverlayEl.classList.add('hidden');
    this.epicClearBannerEl.classList.add('hidden');
    this.epicReopenBtnEl?.classList.add('hidden');
    this.rockInspectorEl?.classList.add('hidden');
    this.gameCanvasEl.classList.add('hidden');

    this.mpCanvasEl.classList.remove('hidden');
    this.mpHudTopEl.classList.remove('hidden');
    this.mpHudBottomEl.classList.remove('hidden');
    this.mpTouchCamControlsEl.classList.remove('hidden');
    this.mpChatBoxEl.classList.toggle('hidden', !this.chatOpen);

    // Unlock multiplayer achievement & apply permanent +1% per achievement speed bonus + artifact SP bonus!
    this.engine.skillTree.unlockAchievement('coop_play');
    const artifactBonus = this.engine.skillTree.state.artifacts.length;
    const achSpeedMult = this.engine.skillTree.getAchievementSpeedMult();
    const baseSp = opts.startingSp ?? 3;
    this.mp.startMatch({
      ...opts,
      startingSp: baseSp + artifactBonus,
      achievementSpeedMult: achSpeedMult
    });
    this.syncMpHud();
    this.syncMpVoteBanner();
    this.renderChatLogs();
  }

  private syncMenuSummary() {
    const { skillTree } = this.engine;
    const saved = this.engine.getSavedRunSummary();
    if (saved) {
      this.menuPlayLabelEl.textContent = t('continueRun');
      this.menuContinueSubEl.textContent = `${saved.levelName} • ${saved.digPct}%`;
    } else {
      const lvl = LEVELS.find((l) => l.id === skillTree.state.currentLevelId) || LEVELS[0];
      this.menuPlayLabelEl.textContent = t('play');
      this.menuContinueSubEl.textContent = loc(lvl.name, lvl.nameEn);
    }
    const maxMaps = isDemoVersion ? DEMO_MAX_LEVELS : LEVELS.length;
    const completedInScope = isDemoVersion
      ? skillTree.state.completedLevels.filter((id) => LEVELS.findIndex((l) => l.id === id) < DEMO_MAX_LEVELS).length
      : skillTree.state.completedLevels.length;
    this.menuProgressCountEl.textContent = `${completedInScope}/${maxMaps}`;
    if (this.menuGalleryCountEl) {
      this.menuGalleryCountEl.textContent = `${skillTree.getDiscoveredGalleryCount()}/${LEVELS.length}`;
    }
    const pendingMut = skillTree.state.pendingMutationPicks || 0;
    const hasPendingMut = pendingMut > 0 && skillTree.state.mutations.length < MUTATIONS.length;
    if (this.menuMutCountEl) {
      this.menuMutCountEl.textContent = hasPendingMut
        ? `${skillTree.state.mutations.length} (+${pendingMut})`
        : String(skillTree.state.mutations.length);
    }
    this.menuCodexDotEl?.classList.toggle('hidden', !hasPendingMut);
    document.getElementById('menu-btn-mutations')?.classList.toggle('mutations-available', hasPendingMut);
    const artCnt = skillTree.state.artifacts.length;
    if (this.menuArtCountEl) this.menuArtCountEl.textContent = `${artCnt}/${SECRET_ARTIFACTS.length}`;
    const achCnt = skillTree.state.achievements.length;
    if (this.menuAchCountEl) this.menuAchCountEl.textContent = `${achCnt}/${ACHIEVEMENTS.length}`;
    const cur = skillTree.state.sugarCurrency;
    this.menuCurrencyValEl.textContent = String(cur);
    this.menuBlessingsValEl.textContent = String(skillTree.state.blessingPoints);
    const hasBlessingsAvail =
      skillTree.state.blessingPoints > 0 && skillTree.state.unlockedBlessings.length < BLESSINGS.length;
    document.getElementById('menu-blessings-pill')?.classList.toggle('blessings-available', hasBlessingsAvail);
    document.getElementById('menu-btn-blessings')?.classList.toggle('blessings-available', hasBlessingsAvail);
    this.menuShopMetaEl.textContent = String(cur);
    const doneCh = (skillTree.state.completedChallenges || []).length;
    if (this.menuChallengesCountEl) {
      this.menuChallengesCountEl.textContent = `${doneCh}/${CHALLENGES.length}`;
    }
    this.syncMenuBgProgress();
  }

  private syncMenuBgProgress() {
    const st = this.engine.skillTree.state;
    this.menuBg.setProgress(
      st.completedLevels.length,
      st.artifacts.length,
      st.blessingClaimedLevels.length
    );
  }

  /* =========================================================
     INTERACTIVE 3-STEP CONTEXTUAL TUTORIAL HINTS (like reference!)
     ========================================================= */
  notifyTutorialAction(action: 'launch' | 'zoom' | 'pan') {
    if (this.mode !== 'classic' || this.tutorialStep === 'done') return;
    if (action !== this.tutorialStep) return;

    this.engine.audio.playHintDone();
    if (this.tutorialStep === 'launch') {
      this.tutorialStep = 'zoom';
    } else if (this.tutorialStep === 'zoom') {
      this.tutorialStep = 'pan';
    } else if (this.tutorialStep === 'pan') {
      this.tutorialStep = 'done';
      try {
        localStorage.setItem(HINTS_DONE_KEY, '1');
      } catch {
        // Ignore
      }
    }
    this.renderTutorialHint();
  }

  private renderTutorialHint() {
    if (
      this.mode !== 'classic' ||
      this.tutorialStep === 'done' ||
      this.engine.skillTree.state.completedLevels.length > 0
    ) {
      this.tutorialHintEl.classList.add('hidden');
      return;
    }

    const isTouch = isTouchPrimaryDevice();
    this.tutorialHintEl.classList.remove('hidden');
    this.tutorialHintEl.style.animation = 'none';
    void this.tutorialHintEl.offsetWidth;
    this.tutorialHintEl.style.animation = '';

    if (this.tutorialStep === 'launch') {
      this.tutorialHintIconEl.innerHTML = `<svg viewBox="0 0 28 28" fill="none">
        <circle cx="9" cy="19" r="3.2" fill="#3ce87a"/>
        <line x1="12" y1="16" x2="21" y2="7" stroke="#ffe26a" stroke-width="2" stroke-dasharray="3 2.5"/>
        <polygon points="23,5 17,6.5 21.5,11" fill="#ffe26a"/>
        <path d="M16 17l3.2 8.5 1.7-3.1 3.1-1.7L16 17z" fill="#ffffff" stroke="#08140d" stroke-width="1"/>
      </svg>`;
      this.tutorialHintTextEl.textContent = `1/3 • ${isTouch ? t('hintLaunchTouch') : t('hintLaunchDesktop')}`;
    } else if (this.tutorialStep === 'zoom') {
      // Crisp pixel Mouse with highlighted scrolling wheel (exact reference style!)
      this.tutorialHintIconEl.innerHTML = `<svg viewBox="0 0 28 28" shape-rendering="crispEdges">
        <rect x="8" y="3" width="12" height="22" rx="5" fill="#102419" stroke="#e8fff2" stroke-width="2"/>
        <line x1="8" y1="12" x2="20" y2="12" stroke="#e8fff2" stroke-width="1.5"/>
        <line x1="14" y1="3" x2="14" y2="12" stroke="#e8fff2" stroke-width="1.5"/>
        <rect x="12.5" y="5.5" width="3" height="5.5" rx="1" fill="#ffad42"/>
      </svg>`;
      this.tutorialHintTextEl.textContent = `2/3 • ${isTouch ? t('hintZoomTouch') : t('hintZoomDesktop')}`;
    } else if (this.tutorialStep === 'pan') {
      // Crisp pixel Mouse with highlighted Right Mouse Button (exact reference style!)
      this.tutorialHintIconEl.innerHTML = `<svg viewBox="0 0 28 28" shape-rendering="crispEdges">
        <rect x="8" y="3" width="12" height="22" rx="5" fill="#102419" stroke="#e8fff2" stroke-width="2"/>
        <path d="M14 4h2.5a3.5 3.5 0 0 1 3.5 3.5V12h-6V4z" fill="#ffad42"/>
        <line x1="8" y1="12" x2="20" y2="12" stroke="#e8fff2" stroke-width="1.5"/>
        <line x1="14" y1="3" x2="14" y2="12" stroke="#e8fff2" stroke-width="1.5"/>
      </svg>`;
      this.tutorialHintTextEl.textContent = `3/3 • ${isTouch ? t('hintPanTouch') : t('hintPanDesktop')}`;
    }
  }

  private lastToastMsg = '';
  private lastToastAtMs = 0;

  showToast(message: string, variant: 'default' | 'ach' = 'default') {
    const now = performance.now();
    // Deduplicate rapid identical non-achievement toasts so DOM compositor NEVER gets flooded!
    if (variant !== 'ach' && message === this.lastToastMsg && now - this.lastToastAtMs < 1800) {
      return;
    }
    this.lastToastMsg = message;
    this.lastToastAtMs = now;
    while (this.toastContainerEl.childElementCount >= 3 && this.toastContainerEl.firstElementChild) {
      this.toastContainerEl.firstElementChild.remove();
    }
    const el = document.createElement('div');
    el.className = variant === 'ach' ? 'toast toast-ach' : 'toast';
    el.textContent = message;
    this.toastContainerEl.appendChild(el);
    setTimeout(() => el.remove(), variant === 'ach' ? 4100 : 3100);
  }

  private handleAchievementUnlocked(ach: AchievementDef) {
    this.engine.audio.playAchievementUnlock();
    const curSuffix = ach.currencyReward ? ` +${ach.currencyReward} 🍬` : '';
    this.showToast(`${t('achUnlockedToast', { name: loc(ach.name, ach.nameEn) })}${curSuffix}`, 'ach');
    this.syncMenuSummary();
    if (this.statAchCountEl) {
      this.statAchCountEl.textContent = `${this.engine.skillTree.state.achievements.length}/${ACHIEVEMENTS.length}`;
    }
  }

  /* =========================================================
     MULTIPLAYER CHAT (LOBBY + IN-GAME!)
     ========================================================= */
  pushSystemChat(text: string, broadcast = false) {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      senderNick: 'Система',
      senderColor: '#88d9c4',
      text,
      system: true,
      ts: Date.now()
    };
    this.appendChatUnique(msg);
    if (broadcast) {
      this.mpTransport?.send({ type: 'chat', msg });
    }
  }

  private appendChatUnique(msg: ChatMessage, isIncomingRemote = false) {
    if (this.chatMessages.some((m) => m.id === msg.id)) return;
    this.chatMessages.push(msg);
    this.chatMessages.sort((a, b) => a.ts - b.ts);
    if (this.chatMessages.length > 60) this.chatMessages.shift();
    this.renderChatLogs();
    if (isIncomingRemote && !msg.system && this.mode === 'mp' && !this.chatOpen) {
      this.mpBtnChatToggleEl.classList.add('ping-active');
      this.showToast(`💬 ${msg.senderNick}: ${msg.text.slice(0, 60)}`);
    }
  }

  private sendChatMessage(text: string) {
    const col = PLAYER_COLORS[this.localColorIndex % PLAYER_COLORS.length].hex;
    const msg: ChatMessage = {
      id: `m_${this.mpTransport?.localId || 'loc'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderNick: this.localNick,
      senderColor: col,
      text,
      ts: Date.now()
    };
    this.appendChatUnique(msg);
    this.mpTransport?.send({ type: 'chat', msg });
  }

  private renderChatLogs() {
    const html = this.chatMessages
      .map((m) =>
        m.system
          ? `<div class="chat-line sys">${escapeHtml(m.text)}</div>`
          : `<div class="chat-line"><strong style="color:${m.senderColor}">${escapeHtml(m.senderNick)}:</strong> ${escapeHtml(m.text)}</div>`
      )
      .join('');

    this.mpChatLogEl.innerHTML = html;
    this.mpChatLogEl.scrollTop = this.mpChatLogEl.scrollHeight;

    const lobbyLog = document.getElementById('lobby-chat-log');
    if (lobbyLog) {
      lobbyLog.innerHTML = html;
      lobbyLog.scrollTop = lobbyLog.scrollHeight;
    }
  }

  /* =========================================================
     MULTIPLAYER LOBBY BROWSER & PRE-GAME ROOM
     ========================================================= */
  private makeLocalPlayerInfo(id: string, isHost: boolean): MpPlayerInfo {
    return {
      id,
      nick: this.localNick,
      colorIndex: this.localColorIndex,
      skin: this.localSkin,
      isHost,
      dug: 0,
      baseX: 0,
      baseY: 0
    };
  }

  private pickFreeColorIndex(players: MpPlayerInfo[], preferred: number): number {
    const taken = new Set(players.map((p) => p.colorIndex));
    if (!taken.has(preferred)) return preferred;
    for (let i = 0; i < PLAYER_COLORS.length; i++) {
      if (!taken.has(i)) return i;
    }
    return preferred;
  }

  openMultiplayerLobbyModal() {
    this.openModal(
      this.inLobbyRoom
        ? t('mpLobbyRoomTitle', { code: this.mpTransport?.roomCode || '' })
        : t('mpLobbyTitle')
    );
    if (this.inLobbyRoom) {
      this.lobbyBrowserOpen = false;
      this.stopLobbyBrowserRefresh();
      this.renderLobbyRoomScreen();
    } else {
      this.lobbyBrowserOpen = true;
      if (!this.unsubOnlineLobbies) {
        this.unsubOnlineLobbies = onlineDirectory.onLobbiesUpdated(() => {
          if (this.lobbyBrowserOpen && !this.inLobbyRoom && !this.modalBackdropEl.classList.contains('hidden')) {
            this.refreshOpenLobbiesList();
          }
        });
      }
      this.stopLobbyBrowserRefresh();
      this.lobbyBrowserRefreshTimer = window.setInterval(() => {
        if (this.lobbyBrowserOpen && !this.inLobbyRoom && !this.modalBackdropEl.classList.contains('hidden')) {
          this.refreshOpenLobbiesList();
        }
      }, 5000);
      this.renderMpBrowserScreen();
    }
  }

  private stopLobbyBrowserRefresh() {
    if (this.lobbyBrowserRefreshTimer !== null) {
      window.clearInterval(this.lobbyBrowserRefreshTimer);
      this.lobbyBrowserRefreshTimer = null;
    }
  }

  private renderProfileCustomizer(container: HTMLElement, takenColors: Set<number>, onUpdate?: () => void) {
    const wrap = document.createElement('div');
    wrap.className = 'settings-group';
    wrap.innerHTML = `<div class="settings-label">${t('mpProfileLabel')}</div>`;

    // Nick input
    const nickRow = document.createElement('div');
    nickRow.style.display = 'flex';
    nickRow.style.gap = '8px';
    const nickInput = document.createElement('input');
    nickInput.className = 'mp-input';
    nickInput.style.textTransform = 'none';
    nickInput.style.letterSpacing = '0';
    nickInput.placeholder = t('mpNickPlaceholder');
    nickInput.maxLength = 18;
    nickInput.value = this.localNick;
    nickInput.addEventListener('change', () => {
      const v = nickInput.value.trim();
      if (v) {
        this.localNick = v;
        localStorage.setItem(NICK_STORAGE_KEY, v);
        onUpdate?.();
      }
    });
    nickRow.appendChild(nickInput);
    wrap.appendChild(nickRow);

    // 3 Skins selector
    const skinGrid = document.createElement('div');
    skinGrid.className = 'skin-grid';
    for (const sk of SKIN_OPTIONS) {
      const btn = document.createElement('button');
      btn.className = `track-card${this.localSkin === sk.id ? ' active' : ''}`;
      btn.style.textAlign = 'center';
      btn.style.padding = '7px 6px';
      btn.innerHTML = `<strong style="margin:0">${loc(sk.name, sk.nameEn)}</strong>`;
      btn.addEventListener('click', () => {
        this.localSkin = sk.id;
        onUpdate?.();
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
        else this.renderMpBrowserScreen();
      });
      skinGrid.appendChild(btn);
    }
    wrap.appendChild(skinGrid);

    // 10 Color swatches
    const swatchGrid = document.createElement('div');
    swatchGrid.className = 'color-swatch-grid';
    PLAYER_COLORS.forEach((col, idx) => {
      const isMine = this.localColorIndex === idx;
      const isTaken = !isMine && takenColors.has(idx);
      const sw = document.createElement('button');
      sw.className = `color-swatch${isMine ? ' active' : ''}`;
      sw.style.background = col.hex;
      sw.style.color = col.hex;
      sw.disabled = isTaken;
      const colName = loc(col.name, col.nameEn);
      sw.title = isTaken ? `${colName} (${t('mpTaken')})` : colName;
      sw.addEventListener('click', () => {
        this.localColorIndex = idx;
        onUpdate?.();
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
        else this.renderMpBrowserScreen();
      });
      swatchGrid.appendChild(sw);
    });
    wrap.appendChild(swatchGrid);

    container.appendChild(wrap);
  }

  private renderMpBrowserScreen() {
    this.modalTitleEl.textContent = t('mpLobbyTitle');
    this.modalBodyEl.innerHTML = '';

    // 1. Player Profile (Nick + 3 Skins + 10 Colors)
    this.renderProfileCustomizer(this.modalBodyEl, new Set());

    // 2. Mode & Map selector for creating a room
    const modeGrid = document.createElement('div');
    modeGrid.className = 'track-grid';
    const coopCard = document.createElement('button');
    coopCard.className = `track-card${this.lobbyMpMode === 'coop' ? ' active' : ''}`;
    coopCard.innerHTML = `<strong>${t('mpCoopTitle')}</strong><small>${t('mpCoopSub')}</small>`;
    coopCard.addEventListener('click', () => {
      this.lobbyMpMode = 'coop';
      this.renderMpBrowserScreen();
    });

    const vsCard = document.createElement('button');
    vsCard.className = `track-card${this.lobbyMpMode === 'versus' ? ' active' : ''}`;
    vsCard.innerHTML = `<strong>${t('mpVsTitle')}</strong><small>${t('mpVsSub')}</small>`;
    vsCard.addEventListener('click', () => {
      this.lobbyMpMode = 'versus';
      this.renderMpBrowserScreen();
    });
    modeGrid.appendChild(coopCard);
    modeGrid.appendChild(vsCard);
    this.modalBodyEl.appendChild(modeGrid);

    // Map + Optional Password (empty by default = passwordless!)
    const createRow = document.createElement('div');
    createRow.className = 'card-row';
    createRow.style.flexWrap = 'wrap';
    const mapSel = document.createElement('select');
    mapSel.className = 'mp-input';
    mapSel.style.textTransform = 'none';
    mapSel.style.letterSpacing = '0';
    mapSel.style.minWidth = '150px';
    for (const lvl of LEVELS) {
      const opt = document.createElement('option');
      opt.value = lvl.id;
      opt.textContent = loc(lvl.name, lvl.nameEn);
      if (lvl.id === this.lobbyLevelId) opt.selected = true;
      mapSel.appendChild(opt);
    }
    mapSel.addEventListener('change', () => (this.lobbyLevelId = mapSel.value));

    const passInput = document.createElement('input');
    passInput.className = 'mp-input';
    passInput.style.textTransform = 'none';
    passInput.style.letterSpacing = '0';
    passInput.style.maxWidth = '150px';
    passInput.placeholder = t('mpPassPlaceholder');

    const createBtn = document.createElement('button');
    createBtn.className = 'action-btn primary';
    createBtn.textContent = t('mpCreateBtn');
    createBtn.addEventListener('click', () => {
      this.createHostLobby(passInput.value);
    });

    createRow.appendChild(mapSel);
    createRow.appendChild(passInput);
    createRow.appendChild(createBtn);
    this.modalBodyEl.appendChild(createRow);

    // 3. Instant Solo vs AI Rival Colony
    const botRow = document.createElement('div');
    botRow.className = 'card-row';
    botRow.innerHTML = `
      <div class="card-row-info">
        <div class="card-row-title">${t('mpBotTitle')}</div>
        <div class="card-row-desc">${t('mpBotDesc')}</div>
      </div>
    `;
    const botBtn = document.createElement('button');
    botBtn.className = 'action-btn';
    botBtn.textContent = t('mpBotBtn');
    botBtn.addEventListener('click', () => {
      this.leaveMultiplayerRoom();
      this.chatMessages = [];
      const me = this.makeLocalPlayerInfo('local_1', true);
      const botColor = this.pickFreeColorIndex([me], 1);
      const bot: MpPlayerInfo = {
        id: 'bot_rival',
        nick: getLang() === 'en' ? 'AI Colony' : 'ИИ-Колония',
        colorIndex: botColor,
        skin: 'cyber',
        isHost: false,
        dug: 0,
        baseX: 0,
        baseY: 0
      };
      this.enterMultiplayerMatch({
        seed: Math.floor(Math.random() * 1_000_000),
        levelId: this.lobbyLevelId,
        mpMode: 'versus',
        vsBot: true,
        localPlayerId: me.id,
        players: [me, bot],
        transport: null
      });
    });
    botRow.appendChild(botBtn);
    this.modalBodyEl.appendChild(botRow);

    // 4. Open Online Lobbies List (isolated container so refreshes never steal input focus!)
    const lobbiesWrap = document.createElement('div');
    lobbiesWrap.id = 'mp-open-lobbies-wrap';
    lobbiesWrap.style.display = 'flex';
    lobbiesWrap.style.flexDirection = 'column';
    lobbiesWrap.style.gap = '8px';
    this.modalBodyEl.appendChild(lobbiesWrap);
    this.refreshOpenLobbiesList();

    // 5. Direct Join by Room Code
    const joinRow = document.createElement('div');
    joinRow.className = 'card-row';
    const codeInput = document.createElement('input');
    codeInput.className = 'mp-input';
    codeInput.placeholder = t('mpCodePlaceholder');
    const joinBtn = document.createElement('button');
    joinBtn.className = 'action-btn primary';
    joinBtn.textContent = t('mpJoinBtn');
    joinBtn.addEventListener('click', () => {
      if (codeInput.value.trim()) {
        this.joinExistingLobby(codeInput.value.trim(), passInput.value);
      }
    });
    joinRow.appendChild(codeInput);
    joinRow.appendChild(joinBtn);
    this.modalBodyEl.appendChild(joinRow);
  }

  private refreshOpenLobbiesList() {
    const wrap = document.getElementById('mp-open-lobbies-wrap');
    if (!wrap) return;
    wrap.innerHTML = '';

    const listHeader = document.createElement('div');
    listHeader.style.display = 'flex';
    listHeader.style.justifyContent = 'space-between';
    listHeader.style.alignItems = 'center';
    const isOnline = onlineDirectory.isConnected();
    listHeader.innerHTML = `<div class="settings-label">${t('mpOpenLobbies')} • <span style="color:${isOnline ? '#3ce87a' : '#ffd845'}">${isOnline ? t('mpOnline') : t('mpConnecting')}</span></div>`;
    const refBtn = document.createElement('button');
    refBtn.className = 'action-btn';
    refBtn.style.padding = '4px 10px';
    refBtn.textContent = t('mpRefresh');
    refBtn.addEventListener('click', () => {
      onlineDirectory.ensureLiveConnection();
      this.refreshOpenLobbiesList();
    });
    listHeader.appendChild(refBtn);
    wrap.appendChild(listHeader);

    const lobbies = listOpenLobbies();
    if (lobbies.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card-row-desc';
      empty.textContent = isOnline ? t('mpNoLobbiesOnline') : t('mpNoLobbiesOffline');
      wrap.appendChild(empty);
    } else {
      for (const lob of lobbies) {
        const lvlObj = LEVELS.find((l) => l.id === lob.levelId);
        const lvlName = lvlObj ? loc(lvlObj.name, lvlObj.nameEn) : lob.levelId;
        const row = document.createElement('div');
        row.className = 'card-row';
        row.innerHTML = `
          <div class="card-row-info">
            <div class="card-row-title">
              <span>${lob.hasPassword ? '🔒 ' : ''}${lob.code} • ${escapeHtml(lob.hostNick)}</span>
              <span class="badge-done">${lob.playerCount}/${lob.maxPlayers}</span>
            </div>
            <div class="card-row-desc">${lob.mpMode === 'coop' ? t('mpCoopShort') : '⚔ 1v1'} • ${lvlName} • ${lob.inGame ? t('mpInGame') : t('mpInLobby')}</div>
          </div>
        `;
        const jBtn = document.createElement('button');
        jBtn.className = 'action-btn primary';
        jBtn.textContent = t('mpJoinBtn');
        jBtn.addEventListener('click', () => {
          const pw = lob.hasPassword
            ? window.prompt(getLang() === 'en' ? 'Enter lobby password:' : 'Введите пароль лобби:') || ''
            : '';
          this.joinExistingLobby(lob.code, pw);
        });
        row.appendChild(jBtn);
        wrap.appendChild(row);
      }
    }
  }

  private createHostLobby(password = '') {
    this.leaveMultiplayerRoom();
    this.chatMessages = [];

    const transport = new MpTransport({
      onStatus: (st) => {
        this.lobbyStatus = st;
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      },
      onMessage: (msg, fromPeerId) => this.handleHostMessage(msg, fromPeerId),
      onPeerDisconnected: (peerId) => {
        const left = this.lobbyPlayers.find((p) => p.id === peerId);
        this.lobbyPlayers = this.lobbyPlayers.filter((p) => p.id !== peerId);
        if (left) {
          this.pushSystemChat(`${left.nick} покинул лобби.`);
          this.broadcastLobbyState();
        }
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      }
    });

    const hostPlayer = this.makeLocalPlayerInfo(transport.localId, true);
    this.lobbyPlayers = [hostPlayer];
    this.mpTransport = transport;
    this.inLobbyRoom = true;

    transport.createRoom({
      hostNick: this.localNick,
      mpMode: this.lobbyMpMode,
      levelId: this.lobbyLevelId,
      password,
      getListingMeta: () => ({
        playerCount: this.mode === 'mp' ? this.mp.state.players.length : this.lobbyPlayers.length,
        inGame: this.mode === 'mp',
        levelId: this.mode === 'mp' ? this.mp.state.level.id : this.lobbyLevelId,
        mpMode: this.lobbyMpMode
      })
    });

    this.pushSystemChat(`Лобби ${transport.roomCode} создано! Делитесь кодом с друзьями.`);
    this.openMultiplayerLobbyModal();
  }

  private joinExistingLobby(code: string, password = '') {
    this.leaveMultiplayerRoom();
    this.chatMessages = [];

    const transport = new MpTransport({
      onStatus: (st) => {
        this.lobbyStatus = st;
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      },
      onMessage: (msg) => this.handleGuestMessage(msg),
      onPeerDisconnected: (_peerId, wasHost) => {
        if (wasHost) {
          this.showToast('Хост закрыл лобби');
          this.pushSystemChat('Хост закрыл лобби.');
        }
      }
    });

    const me = this.makeLocalPlayerInfo(transport.localId, false);
    this.lobbyPlayers = [me];
    this.mpTransport = transport;
    this.inLobbyRoom = true;
    transport.joinRoom(code, me, password);
    this.openMultiplayerLobbyModal();
  }

  private broadcastLobbyState() {
    if (!this.mpTransport?.isHost) return;
    this.mpTransport.send({
      type: 'lobby_state',
      players: this.lobbyPlayers,
      mpMode: this.lobbyMpMode,
      levelId: this.lobbyLevelId,
      mapSizePreset: this.lobbyMapSize,
      inGame: this.mode === 'mp',
      code: this.mpTransport.roomCode,
      chatHistory: this.chatMessages.slice(-30)
    });
  }

  /** Sends compact pixel-exact RLE map + active vote + chat history to a late-joining or resyncing guest! */
  private sendLateSyncTo(peerId: string) {
    if (!this.mpTransport || !this.mpTransport.isHost || this.mode !== 'mp') return;
    const rle = this.mp.encodeEmptyRle();
    const activeVote = this.mp.getActiveVotePayload();
    const chatHistory = this.chatMessages.slice(-30);

    if (rle.length <= 8000) {
      this.mpTransport.sendTo(peerId, {
        type: 'late_sync',
        seed: this.mp.seed,
        levelId: this.mp.state.level.id,
        mpMode: this.mp.state.mpMode,
        players: this.mp.state.players,
        width: this.mp.width,
        height: this.mp.height,
        emptyRle: rle,
        sugarFound: this.mp.state.sugarFound,
        activeVote,
        chatHistory
      });
    } else {
      const chunkSize = 7500;
      const syncId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const total = Math.ceil(rle.length / chunkSize);
      this.mpTransport.sendTo(peerId, {
        type: 'late_sync',
        syncId,
        seed: this.mp.seed,
        levelId: this.mp.state.level.id,
        mpMode: this.mp.state.mpMode,
        players: this.mp.state.players,
        width: this.mp.width,
        height: this.mp.height,
        emptyRle: '',
        rleChunksTotal: total,
        sugarFound: this.mp.state.sugarFound,
        activeVote,
        chatHistory
      });
      for (let i = 0; i < total; i++) {
        this.mpTransport.sendTo(peerId, {
          type: 'rle_chunk',
          syncId,
          index: i,
          total,
          data: rle.slice(i * chunkSize, (i + 1) * chunkSize)
        });
      }
    }
  }

  private handleHostMessage(msg: MpMessage, fromPeerId: string) {
    if (!this.mpTransport) return;

    if (msg.type === 'resync_req') {
      if (this.mode === 'mp') {
        this.sendLateSyncTo(fromPeerId);
      }
      return;
    }

    if (msg.type === 'hello') {
      if (this.mpTransport.password && msg.password !== this.mpTransport.password) {
        this.mpTransport.sendTo(fromPeerId, { type: 'reject', reason: 'Неверный пароль лобби!' });
        return;
      }

      if (this.mode === 'mp') {
        const existing = this.mp.state.players.find((p) => p.id === msg.player.id);
        if (existing) {
          // Returning or retrying guest -> immediately resend fresh pixel-exact snapshot!
          this.sendLateSyncTo(fromPeerId);
          return;
        }
        const maxP = this.lobbyMpMode === 'coop' ? 10 : 2;
        if (this.mp.state.players.length >= maxP) {
          this.mpTransport.sendTo(fromPeerId, { type: 'reject', reason: `Лобби заполнено (${maxP}/${maxP})` });
          return;
        }

        const assignedColor = this.pickFreeColorIndex(this.mp.state.players, msg.player.colorIndex);
        const joined: MpPlayerInfo = { ...msg.player, colorIndex: assignedColor, isHost: false };

        // MID-GAME LATE JOIN! Carve their base, notify all players & send compact RLE sync!
        const added = this.mp.addLateJoinPlayer(joined);
        this.lobbyPlayers = this.mp.state.players;
        this.pushSystemChat(`${added.nick} подключился к игре!`, true);
        this.mpTransport.send({ type: 'players_update', players: this.mp.state.players });
        this.sendLateSyncTo(fromPeerId);
        this.broadcastLobbyState();
        this.showToast(`${added.nick} вошёл в идущую игру!`);
      } else {
        const alreadyIn = this.lobbyPlayers.some((p) => p.id === msg.player.id);
        const maxP = this.lobbyMpMode === 'coop' ? 10 : 2;
        if (!alreadyIn && this.lobbyPlayers.length >= maxP) {
          this.mpTransport.sendTo(fromPeerId, { type: 'reject', reason: `Лобби заполнено (${maxP}/${maxP})` });
          return;
        }
        const others = this.lobbyPlayers.filter((p) => p.id !== msg.player.id);
        const assignedColor = this.pickFreeColorIndex(others, msg.player.colorIndex);
        const joined: MpPlayerInfo = { ...msg.player, colorIndex: assignedColor, isHost: false };
        this.lobbyPlayers = [...others, joined];
        if (!alreadyIn) {
          this.pushSystemChat(`${joined.nick} вошёл в лобби!`, true);
        }
        this.broadcastLobbyState();
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      }
      return;
    }

    if (msg.type === 'update_profile') {
      const target = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (target) {
        const others = this.lobbyPlayers.filter((p) => p.id !== msg.playerId);
        target.nick = msg.nick;
        target.skin = msg.skin;
        target.colorIndex = this.pickFreeColorIndex(others, msg.colorIndex);
        this.broadcastLobbyState();
        if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      }
      return;
    }

    if (msg.type === 'chat') {
      this.appendChatUnique(msg.msg, true);
      return;
    }

    // All peers receive room pub/sub directly — apply locally only while in an active match!
    if (this.mode === 'mp') {
      this.mp.handleRemoteMessage(msg);
    }
  }

  private applyIncomingLateSync(msg: Extract<MpMessage, { type: 'late_sync' }>, fullRle: string) {
    if (!this.mpTransport) return;
    this.mpSyncedWithHost = true;
    this.clearForceJoinRetry();
    this.clearPendingRleSync();

    this.lobbyPlayers = msg.players;
    this.lobbyMpMode = msg.mpMode;
    this.lobbyLevelId = msg.levelId;

    const me = msg.players.find((p) => p.id === this.mpTransport!.localId);
    if (me) this.localColorIndex = me.colorIndex;

    if (msg.chatHistory && msg.chatHistory.length > 0) {
      for (const cm of msg.chatHistory) this.appendChatUnique(cm, false);
    }

    // If already playing the exact same map & seed (e.g. tab wake-up resync), patch in-place!
    if (
      this.mode === 'mp' &&
      this.mp.active &&
      this.mp.seed === msg.seed &&
      this.mp.state.level.id === msg.levelId &&
      this.mp.width === msg.width &&
      this.mp.height === msg.height
    ) {
      this.mp.applyResyncSnapshot({
        players: msg.players,
        emptyRle: fullRle,
        sugarFound: msg.sugarFound,
        activeVote: msg.activeVote
      });
      this.renderChatLogs();
      return;
    }

    // Otherwise load Host's exact map, seed, bases, RLE tunnels, active vote & chat history!
    this.enterMultiplayerMatch({
      seed: msg.seed,
      levelId: msg.levelId,
      mpMode: msg.mpMode,
      vsBot: false,
      localPlayerId: this.mpTransport.localId,
      players: msg.players,
      width: msg.width,
      height: msg.height,
      transport: this.mpTransport,
      emptyRle: fullRle,
      sugarFound: msg.sugarFound,
      activeVote: msg.activeVote,
      startingSp: 5,
      preserveExistingBases: true
    });
  }

  private handleGuestMessage(msg: MpMessage) {
    if (msg.type === 'reject') {
      this.showToast(msg.reason);
      this.leaveMultiplayerRoom();
      this.renderMpBrowserScreen();
      return;
    }
    if (msg.type === 'lobby_state') {
      this.lobbyPlayers = msg.players;
      this.lobbyMpMode = msg.mpMode;
      this.lobbyLevelId = msg.levelId;
      this.lobbyMapSize = msg.mapSizePreset || 'auto';
      const me = msg.players.find((p) => p.id === this.mpTransport?.localId);
      if (me) this.localColorIndex = me.colorIndex;
      if (msg.chatHistory) {
        for (const cm of msg.chatHistory) this.appendChatUnique(cm, false);
      }
      if (this.inLobbyRoom) this.renderLobbyRoomScreen();
      return;
    }
    if (msg.type === 'chat') {
      this.appendChatUnique(msg.msg, true);
      return;
    }
    if (msg.type === 'start') {
      this.mpSyncedWithHost = true;
      this.clearForceJoinRetry();
      this.enterMultiplayerMatch({
        seed: msg.seed,
        levelId: msg.levelId,
        mpMode: msg.mpMode,
        vsBot: false,
        localPlayerId: this.mpTransport!.localId,
        players: msg.players,
        width: msg.width,
        height: msg.height,
        transport: this.mpTransport
      });
      return;
    }
    if (msg.type === 'late_sync') {
      if (msg.rleChunksTotal && msg.rleChunksTotal > 0 && msg.syncId) {
        this.clearPendingRleSync();
        const syncId = msg.syncId;
        const fallbackTimer = window.setTimeout(() => {
          if (this.pendingRleSync && this.pendingRleSync.syncId === syncId) {
            const p = this.pendingRleSync;
            this.applyIncomingLateSync(p.payload, '');
          }
        }, 3000);
        this.pendingRleSync = {
          syncId,
          total: msg.rleChunksTotal,
          parts: new Map(),
          payload: msg,
          fallbackTimer
        };
      } else {
        this.applyIncomingLateSync(msg, msg.emptyRle || '');
      }
      return;
    }
    if (msg.type === 'rle_chunk') {
      if (this.pendingRleSync && this.pendingRleSync.syncId === msg.syncId) {
        this.pendingRleSync.parts.set(msg.index, msg.data);
        if (this.pendingRleSync.parts.size >= this.pendingRleSync.total) {
          let fullRle = '';
          for (let i = 0; i < this.pendingRleSync.total; i++) {
            fullRle += this.pendingRleSync.parts.get(i) || '';
          }
          const payload = this.pendingRleSync.payload;
          this.applyIncomingLateSync(payload, fullRle);
        }
      }
      return;
    }

    if (this.mode === 'mp') {
      this.mp.handleRemoteMessage(msg);
    }
  }

  private renderLobbyRoomScreen() {
    if (!this.mpTransport) return;
    const isHost = this.mpTransport.isHost;
    const maxP = this.lobbyMpMode === 'coop' ? 10 : 2;
    const dims = computeCoopMapSize(this.lobbyPlayers.length, this.lobbyMpMode, this.lobbyMapSize);
    const en = getLang() === 'en';

    this.modalTitleEl.textContent = t('mpLobbyRoomTitle', { code: this.mpTransport.roomCode });
    this.modalBodyEl.innerHTML = '';

    // Room Code + Copy
    const codeBox = document.createElement('div');
    codeBox.className = 'mp-code-pill';
    codeBox.textContent = `${this.mpTransport.roomCode}  (${this.lobbyPlayers.length}/${maxP} • ${en ? 'Map' : 'Карта'} ${dims.width}×${dims.height})`;
    codeBox.title = en ? 'Click to copy room code' : 'Нажмите, чтобы скопировать код';
    codeBox.addEventListener('click', () => {
      navigator.clipboard?.writeText(this.mpTransport!.roomCode).catch(() => {});
      this.showToast(en ? `Copied ${this.mpTransport!.roomCode}!` : `Код ${this.mpTransport!.roomCode} скопирован!`);
    });
    this.modalBodyEl.appendChild(codeBox);

    // Map & Map Size selector INSIDE the created lobby!
    const settingsRow = document.createElement('div');
    settingsRow.className = 'card-row';
    settingsRow.style.flexWrap = 'wrap';
    if (isHost) {
      const mapSel = document.createElement('select');
      mapSel.className = 'mp-input';
      mapSel.style.textTransform = 'none';
      mapSel.style.letterSpacing = '0';
      mapSel.style.minWidth = '150px';
      for (const lvl of LEVELS) {
        const opt = document.createElement('option');
        opt.value = lvl.id;
        opt.textContent = `${en ? 'Map' : 'Карта'}: ${loc(lvl.name, lvl.nameEn)}`;
        if (lvl.id === this.lobbyLevelId) opt.selected = true;
        mapSel.appendChild(opt);
      }
      mapSel.addEventListener('change', () => {
        this.lobbyLevelId = mapSel.value;
        this.broadcastLobbyState();
        this.renderLobbyRoomScreen();
      });
      settingsRow.appendChild(mapSel);

      if (this.lobbyMpMode === 'coop') {
        const sizeSel = document.createElement('select');
        sizeSel.className = 'mp-input';
        sizeSel.style.textTransform = 'none';
        sizeSel.style.letterSpacing = '0';
        sizeSel.style.minWidth = '175px';
        const presets: { id: MpMapSizePreset; label: string }[] = [
          { id: 'auto', label: en ? 'Size: Auto (5+ players)' : 'Размер: Авто (от 5 игр.)' },
          { id: 'compact', label: en ? 'Size: Compact (400×250)' : 'Размер: Компактная (400×250)' },
          { id: 'large', label: en ? 'Size: Large (520×330)' : 'Размер: Большая (520×330)' },
          { id: 'huge', label: en ? 'Size: Huge (640×400)' : 'Размер: Гигантская (640×400)' }
        ];
        for (const pr of presets) {
          const opt = document.createElement('option');
          opt.value = pr.id;
          opt.textContent = pr.label;
          if (pr.id === this.lobbyMapSize) opt.selected = true;
          sizeSel.appendChild(opt);
        }
        sizeSel.addEventListener('change', () => {
          this.lobbyMapSize = sizeSel.value as MpMapSizePreset;
          this.broadcastLobbyState();
          this.renderLobbyRoomScreen();
        });
        settingsRow.appendChild(sizeSel);
      }
    } else {
      const lvlObj = LEVELS.find((l) => l.id === this.lobbyLevelId);
      const lvlName = lvlObj ? loc(lvlObj.name, lvlObj.nameEn) : this.lobbyLevelId;
      settingsRow.innerHTML = `<div class="card-row-desc">${en ? 'Map' : 'Карта'}: <strong>${lvlName}</strong> • ${en ? 'Size' : 'Размер'}: <strong>${dims.width}×${dims.height}</strong></div>`;
    }
    this.modalBodyEl.appendChild(settingsRow);

    if (this.lobbyStatus) {
      const st = document.createElement('div');
      st.className = 'card-row-desc';
      st.style.textAlign = 'center';
      st.style.color = 'var(--accent-cyan)';
      st.textContent = this.lobbyStatus;
      this.modalBodyEl.appendChild(st);
    }

    // Player roster
    const roster = document.createElement('div');
    roster.className = 'settings-group';
    roster.innerHTML = `<div class="settings-label">${t('mpPlayersInLobby')}</div>`;
    for (const pl of this.lobbyPlayers) {
      const col = PLAYER_COLORS[pl.colorIndex % PLAYER_COLORS.length];
      const skObj = SKIN_OPTIONS.find((s) => s.id === pl.skin);
      const skName = skObj ? loc(skObj.name, skObj.nameEn) : loc('Классик', 'Classic');
      const row = document.createElement('div');
      row.className = 'card-row';
      row.style.padding = '7px 12px';
      row.innerHTML = `
        <div class="card-row-title" style="font-size:13px;">
          <span style="width:11px;height:11px;border-radius:50%;background:${col.hex};display:inline-block;"></span>
          <span>${escapeHtml(pl.nick)} ${pl.isHost ? '👑' : ''}</span>
        </div>
        <span style="font-size:11px;color:var(--text-muted);">${skName} • ${loc(col.name, col.nameEn)}</span>
      `;
      roster.appendChild(row);
    }
    this.modalBodyEl.appendChild(roster);

    // Profile customizer inside lobby (with live taken colors!)
    const taken = new Set(
      this.lobbyPlayers.filter((p) => p.id !== this.mpTransport?.localId).map((p) => p.colorIndex)
    );
    this.renderProfileCustomizer(this.modalBodyEl, taken, () => {
      if (!this.mpTransport) return;
      const myId = this.mpTransport.localId;
      const me = this.lobbyPlayers.find((p) => p.id === myId);
      if (me) {
        me.nick = this.localNick;
        me.colorIndex = this.localColorIndex;
        me.skin = this.localSkin;
      }
      if (this.mpTransport.isHost) {
        this.broadcastLobbyState();
      } else {
        this.mpTransport.send({
          type: 'update_profile',
          playerId: myId,
          nick: this.localNick,
          colorIndex: this.localColorIndex,
          skin: this.localSkin
        });
      }
    });

    // LIVE LOBBY CHAT!
    const chatWrap = document.createElement('div');
    chatWrap.className = 'settings-group';
    chatWrap.innerHTML = `<div class="settings-label">${t('mpLobbyChat')}</div>`;
    const log = document.createElement('div');
    log.id = 'lobby-chat-log';
    log.className = 'lobby-chat-log';
    chatWrap.appendChild(log);

    const form = document.createElement('form');
    form.style.display = 'flex';
    form.style.gap = '6px';
    const inp = document.createElement('input');
    inp.className = 'mp-chat-input';
    inp.placeholder = t('mpLobbyChatPh');
    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'action-btn primary';
    sendBtn.textContent = t('mpSend');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      this.sendChatMessage(txt);
    });
    form.appendChild(inp);
    form.appendChild(sendBtn);
    chatWrap.appendChild(form);
    this.modalBodyEl.appendChild(chatWrap);
    this.renderChatLogs();

    // Footer buttons (Host Start / Leave)
    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.justifyContent = 'space-between';
    actions.style.gap = '10px';

    const leaveBtn = document.createElement('button');
    leaveBtn.className = 'action-btn danger';
    leaveBtn.textContent = t('mpLeaveLobby');
    leaveBtn.addEventListener('click', () => {
      this.leaveMultiplayerRoom();
      this.renderMpBrowserScreen();
    });
    actions.appendChild(leaveBtn);

    if (isHost) {
      const startBtn = document.createElement('button');
      startBtn.className = 'action-btn primary';
      startBtn.textContent = t('mpStartGame');
      startBtn.addEventListener('click', () => {
        const seed = Math.floor(Math.random() * 1_000_000);
        const mapDims = computeCoopMapSize(this.lobbyPlayers.length, this.lobbyMpMode, this.lobbyMapSize);
        this.mpTransport!.send({
          type: 'start',
          seed,
          levelId: this.lobbyLevelId,
          mpMode: this.lobbyMpMode,
          players: this.lobbyPlayers,
          width: mapDims.width,
          height: mapDims.height
        });
        this.enterMultiplayerMatch({
          seed,
          levelId: this.lobbyLevelId,
          mpMode: this.lobbyMpMode,
          vsBot: false,
          localPlayerId: this.mpTransport!.localId,
          players: this.lobbyPlayers,
          width: mapDims.width,
          height: mapDims.height,
          transport: this.mpTransport
        });
      });
      actions.appendChild(startBtn);
    } else {
      // Guest: Force-Join button so mobile players NEVER get stuck in lobby!
      const forceBtn = document.createElement('button');
      forceBtn.className = 'action-btn primary';
      forceBtn.textContent = t('mpForceJoin');
      forceBtn.addEventListener('click', () => {
        if (!this.mpTransport) return;
        const me = this.makeLocalPlayerInfo(this.mpTransport.localId, false);
        this.mpSyncedWithHost = false;
        this.clearForceJoinRetry();
        // Ping host for full late_sync AND retry until Host's exact map arrives!
        this.mpTransport.send({ type: 'hello', player: me, password: '' });
        let tries = 0;
        this.forceJoinRetryTimer = window.setInterval(() => {
          tries++;
          if (this.mpSyncedWithHost || !this.mpTransport || this.mode !== 'mp' || tries > 6) {
            this.clearForceJoinRetry();
            return;
          }
          onlineDirectory.ensureLiveConnection();
          this.mpTransport.send({ type: 'hello', player: me, password: '' });
        }, 2500);

        const fallbackSeed = hashRoomCode(this.mpTransport.roomCode);
        const mapDims = computeCoopMapSize(Math.max(5, this.lobbyPlayers.length), this.lobbyMpMode, this.lobbyMapSize);
        const roster = this.lobbyPlayers.some((p) => p.id === me.id)
          ? this.lobbyPlayers
          : [...this.lobbyPlayers, me];
        this.enterMultiplayerMatch({
          seed: fallbackSeed,
          levelId: this.lobbyLevelId,
          mpMode: this.lobbyMpMode,
          vsBot: false,
          localPlayerId: me.id,
          players: roster,
          width: mapDims.width,
          height: mapDims.height,
          transport: this.mpTransport
        });
      });
      actions.appendChild(forceBtn);
    }

    this.modalBodyEl.appendChild(actions);
  }

  /* =========================================================
     IN-GAME MULTIPLAYER HUD & VOTING
     ========================================================= */
  syncMpHud() {
    if (this.mode !== 'mp') return;
    const st = this.mp.state;

    this.mpModeLabelEl.textContent =
      st.mpMode === 'coop'
        ? `${t('mpCoopShort')} • ${loc(st.level.name, st.level.nameEn)}`
        : st.vsBot
          ? t('mpRaceAi')
          : t('mpRace1v1');
    const digPct = Math.min(100, Math.round((st.dugBreakable / st.totalBreakable) * 100));
    this.mpDigPctEl.textContent = `${digPct}%`;
    this.mpPlayerCountEl.textContent = String(st.players.length);
    this.mpLocalSpEl.textContent = String(st.localSp);

    const rem = st.nextSpDropSec;
    this.mpSpTimerEl.textContent = `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;

    this.mpBtnPingEl.classList.toggle('ping-active', st.pingMode);
    this.mpSkillBadgeEl.classList.toggle('hidden', !this.mp.hasAffordableSkill());

    this.mpAntBarEl.innerHTML = '';
    for (const id of PLAYABLE_ANTS) {
      if (id === 'phantom') continue;
      const cfg = ANT_TYPES[id];
      const unlocked = this.mp.isAntUnlocked(id);
      const activeCount = this.mp.countAnts(st.localPlayerId, id);
      const maxCount = this.mp.getCap(id);

      let sub = unlocked ? `${activeCount}/${maxCount}` : '—';
      let onCooldown = false;
      if (id === 'compass') {
        if (st.compassCd > 0) {
          onCooldown = true;
          const s = Math.ceil(st.compassCd);
          sub = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        } else {
          sub = t('ready');
        }
      }

      const btn = document.createElement('button');
      btn.className = `ant-btn${st.selectedAnt === id && unlocked ? ' active' : ''}${!unlocked || onCooldown ? ' locked' : ''}`;
      btn.style.setProperty('--ant-color', cfg.color);
      const iconType: SkillIcon = id === 'queen' ? 'queen' : id === 'compass' ? 'compass' : 'ant';
      const shortNm = loc(cfg.shortName, cfg.shortNameEn);
      btn.innerHTML = `
        <span class="ant-icon-svg" style="color:${cfg.color}">${renderSkillSvg(iconType)}</span>
        <span class="ant-name">${unlocked ? shortNm : '🔒 ' + shortNm}</span>
        <span class="ant-count">${sub}</span>
      `;
      btn.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'touch' || ev.pointerType === 'pen') {
          this.touchSkillMode = true;
          this.mp.markTouchInput();
        }
      });
      btn.addEventListener('click', () => {
        if (unlocked) this.mp.selectAnt(id, this.mp.isTouchControlMode() || this.isTouchSkillInteraction());
        else this.openSkillTree();
      });
      this.mpAntBarEl.appendChild(btn);
    }

    if (this.skillTreeOpen && this.lastRenderedSp !== st.localSp) {
      this.renderSkillTree(false);
    }
  }

  syncMpVoteBanner() {
    const v = this.mp.state.vote;
    if (!v.active || this.mode !== 'mp') {
      this.mpVoteBannerEl.classList.add('hidden');
      return;
    }
    this.mpVoteBannerEl.classList.remove('hidden');
    this.mpVoteTextEl.textContent = v.reason;
    this.mpVoteActionsEl.innerHTML = '';

    const countFor = (ch: string) => Object.values(v.votes).filter((x) => x === ch).length;

    // Buttons for each candidate next map!
    for (const mapId of v.options) {
      const lvl = LEVELS.find((l) => l.id === mapId);
      if (!lvl) continue;
      const cnt = countFor(mapId);
      const btn = document.createElement('button');
      btn.className = `action-btn${v.myChoice === mapId ? ' primary' : ''}`;
      btn.disabled = v.myChoice !== null;
      btn.textContent = `${loc(lvl.name, lvl.nameEn)}${cnt > 0 ? ` (${cnt})` : ''}`;
      btn.addEventListener('click', () => this.mp.castVote(mapId));
      this.mpVoteActionsEl.appendChild(btn);
    }

    // Stay & keep digging button
    const stayCnt = countFor('stay');
    const stayBtn = document.createElement('button');
    stayBtn.className = `action-btn${v.myChoice === 'stay' ? ' primary' : ''}`;
    stayBtn.disabled = v.myChoice !== null;
    stayBtn.textContent = `${t('mpStayVote')}${stayCnt > 0 ? ` (${stayCnt})` : ''}`;
    stayBtn.addEventListener('click', () => this.mp.castVote('stay'));
    this.mpVoteActionsEl.appendChild(stayBtn);

    const totalHumans = Math.max(1, this.mp.state.players.filter((p) => !p.id.startsWith('bot_')).length);
    const castCount = Object.keys(v.votes).length;
    const secs = Math.max(0, Math.ceil(v.timeLeft));
    this.mpVoteTallyEl.textContent = `⏱ ${secs}${t('secShort')} • ${t('mpVoted')}: ${castCount}/${totalHumans}`;
  }

  openMpVersusEndModal(winnerNick: string, iWon: boolean) {
    this.openModal(iWon ? t('mpVsWinTitle') : t('mpVsLoseTitle'));
    this.modalBodyEl.innerHTML = `
      <div class="story-preview-box">
        <p><strong>${iWon ? t('mpVsWinBody') : t('mpVsLoseBody', { nick: escapeHtml(winnerNick) })}</strong></p>
      </div>
    `;
    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '10px';
    actions.style.justifyContent = 'flex-end';

    const rematchBtn = document.createElement('button');
    rematchBtn.className = 'action-btn primary';
    rematchBtn.textContent = t('mpNewMap');
    rematchBtn.addEventListener('click', () => {
      this.closeModal();
      this.mp.advanceToNextCoopLevel();
    });

    const menuBtn = document.createElement('button');
    menuBtn.className = 'action-btn';
    menuBtn.textContent = t('mpToMenu');
    menuBtn.addEventListener('click', () => {
      this.leaveMultiplayerRoom();
      this.closeModal();
      this.showMainMenu();
    });

    actions.appendChild(menuBtn);
    actions.appendChild(rematchBtn);
    this.modalBodyEl.appendChild(actions);
  }

  showClassicEpicClearBanner(level: LevelDefinition) {
    const en = getLang() === 'en';
    const idx = LEVELS.findIndex((l) => l.id === level.id);
    const isDemoCap = !this.engine.isProceduralRift && isDemoVersion && idx >= DEMO_MAX_LEVELS - 1;
    this.epicCurrentLevel = level;
    this.epicClearTitleEl.textContent = loc(level.name, level.nameEn);
    this.epicReopenBtnEl?.classList.add('hidden');

    // Render per-run breakdown: Time, Crystals, Top Damage MVP & deployed counts per ant type!
    const runStats = this.engine.getRunClearStats();
    const runTimeStr = formatRecordTime(Math.max(1, this.engine.runElapsedSec));
    const crysGot = this.engine.world.stats.crystalsCollected;
    const crysTot = this.engine.world.stats.totalCrystals;
    const metaRowHtml = `<div class="epic-spawns-row" style="margin-bottom:4px;">
      <span class="epic-stat-chip" style="--ec-col:#f2cc70">${en ? 'Time' : 'Время'} <strong>${escapeHtml(runTimeStr)}</strong></span>
      <span class="epic-stat-chip" style="--ec-col:#7ef5b4">${en ? 'Crystals' : 'Кристаллы'} <strong>${crysGot}/${crysTot}</strong></span>
    </div>`;
    const spawnChips = runStats.spawns
      .map((s) => {
        const cfg = ANT_TYPES[s.type];
        return `<span class="epic-stat-chip" style="--ec-col:${cfg.color}">${escapeHtml(loc(cfg.shortName, cfg.shortNameEn))} <strong>×${s.count}</strong></span>`;
      })
      .join('');
    const mvpHtml = runStats.topDamage
      ? `<div class="epic-mvp-line">${t('epicTopDmg')}: <strong style="color:${ANT_TYPES[runStats.topDamage.type].color}">${escapeHtml(loc(ANT_TYPES[runStats.topDamage.type].name, ANT_TYPES[runStats.topDamage.type].nameEn))}</strong> — <span>${formatNum(runStats.topDamage.damage)} ${t('epicDmgUnit')}</span></div>`
      : '';
    const spawnsHtml = spawnChips
      ? `<div class="epic-spawns-row"><span class="epic-spawns-lbl">${t('epicSpawnedLabel')}:</span> ${spawnChips}</div>`
      : '';
    const chronPills: string[] = [];
    if (runStats.chronicle.sugarFoundSec !== null) {
      const sTime = formatRecordTime(Math.max(1, runStats.chronicle.sugarFoundSec));
      chronPills.push(`<span class="epic-chronicle-pill">${en ? 'Sugar found' : 'Сахар найден'}: <strong>${escapeHtml(sTime)}</strong></span>`);
    }
    if (runStats.chronicle.maxBurstBlocks >= 6) {
      chronPills.push(`<span class="epic-chronicle-pill">${en ? 'Biggest collapse' : 'Макс. обвал'}: <strong>+${runStats.chronicle.maxBurstBlocks}</strong></span>`);
    }
    if (runStats.chronicle.farthestAnt && runStats.chronicle.farthestAnt.dist >= 25) {
      const faCfg = ANT_TYPES[runStats.chronicle.farthestAnt.type];
      chronPills.push(`<span class="epic-chronicle-pill">${en ? 'Farthest scout' : 'Дальше всех'}: <strong style="color:${faCfg.color}">${escapeHtml(loc(faCfg.shortName, faCfg.shortNameEn))}</strong> (${runStats.chronicle.farthestAnt.dist}px)</span>`);
    }
    const chronHtml = chronPills.length > 0 ? `<div class="epic-chronicle-row">${chronPills.join('')}</div>` : '';
    this.epicClearStatsEl.innerHTML = `${metaRowHtml}${mvpHtml}${spawnsHtml}${chronHtml}`;
    this.epicClearStatsEl.classList.remove('hidden');

    if (this.engine.isProceduralRift) {
      const nextFloor = this.engine.riftFloor + 1;
      this.epicBtnNextEl.textContent = en ? `Floor ${nextFloor} →` : `Этаж ${nextFloor} →`;
      this.epicNextAction = () => {
        const seed = this.engine.riftSeed || Math.floor(1000 + Math.random() * 8999);
        this.launchRiftWithDoctrinePrompt(seed, nextFloor);
      };
    } else if (isDemoCap) {
      this.epicBtnNextEl.textContent = t('demoUnlockCta');
      this.epicNextAction = () => {
        this.openDemoCompleteModal();
      };
    } else {
      const nextLvl = LEVELS[(idx + 1) % LEVELS.length];
      this.epicBtnNextEl.textContent = t('epicNextNamed', { name: loc(nextLvl.name, nextLvl.nameEn) });
      this.epicNextAction = () => {
        this.launchLevelWithDoctrinePrompt(nextLvl.id);
      };
    }
    this.epicClearBannerEl.classList.remove('hidden');
  }

  showMpEpicClearBanner() {
    this.epicCurrentLevel = this.mp.state.level;
    this.epicClearTitleEl.textContent = loc(this.mp.state.level.name, this.mp.state.level.nameEn);
    this.epicClearStatsEl.classList.add('hidden');
    this.epicReopenBtnEl?.classList.add('hidden');
    this.epicBtnNextEl.textContent = t('epicNext');
    this.epicNextAction = () => {
      this.mp.advanceToNextCoopLevel();
    };
    this.epicClearBannerEl.classList.remove('hidden');
  }

  /* =========================================================
     SECRET COLLECTIBLE ARTIFACTS + GALLERY + STATS + CREDITS
     ========================================================= */
  openArtifactFoundModal(artifact: ArtifactDef) {
    this.openModal(t('artifactFoundTitle'), 'artifacts');
    const artName = loc(artifact.name, artifact.nameEn);
    const artDesc = loc(artifact.description, artifact.descriptionEn);
    this.modalBodyEl.innerHTML = `
      <div class="artifact-hero">
        <div class="artifact-hero-icon" style="--art-color:${artifact.accent}">
          ${renderArtifactSvg(artifact.id)}
        </div>
        <h3 style="font-size:20px;color:${artifact.accent};margin:0;">${escapeHtml(artName)}</h3>
        <p style="font-size:13.5px;color:#d8eee2;line-height:1.5;max-width:340px;">
          ${escapeHtml(artDesc)}
        </p>
        <div class="badge-done" style="font-size:12.5px;padding:6px 14px;">
          ${t('artifactFoundBonus')}
        </div>
        ${
          artifact.buffRu
            ? `<div class="artifact-buff-pill" style="font-size:12px;padding:5px 12px;">
                ✦ ${escapeHtml(loc(artifact.buffRu, artifact.buffEn || artifact.buffRu))}
              </div>`
            : ''
        }
      </div>
    `;
    const btn = document.createElement('button');
    btn.className = 'action-btn primary';
    btn.style.marginTop = '10px';
    btn.style.width = '100%';
    btn.textContent = t('artifactCollectBtn');
    btn.addEventListener('click', () => this.closeModal());
    this.modalBodyEl.appendChild(btn);
  }

  openArtifactsModal() {
    const owned = this.engine.skillTree.state.artifacts;
    this.openModal(t('artifactsTitle', { n: owned.length, total: SECRET_ARTIFACTS.length }), 'artifacts');
    this.modalBodyEl.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'story-preview-box';
    summary.innerHTML = `
      <p><strong>${t('artifactsSummaryTitle', { n: owned.length })}</strong></p>
      <p style="margin-top:4px;font-size:12.5px;color:var(--text-muted);">
        ${t('artifactsSummaryDesc', { total: SECRET_ARTIFACTS.length })}
      </p>
    `;
    this.modalBodyEl.appendChild(summary);

    for (const art of SECRET_ARTIFACTS) {
      const found = owned.includes(art.id);
      const lvlObj = LEVELS.find((l) => l.id === art.levelId);
      const lvlName = lvlObj ? loc(lvlObj.name, lvlObj.nameEn) : art.levelId;
      const card = document.createElement('div');
      card.className = `artifact-card ${found ? 'found' : 'locked'}`;
      card.style.setProperty('--art-color', art.accent);
      card.innerHTML = `
        <div class="artifact-icon-box">${renderArtifactSvg(art.id)}</div>
        <div class="card-row-info">
          <div class="card-row-title">
            <span style="color:${found ? art.accent : 'var(--text-muted)'}">${found ? escapeHtml(loc(art.name, art.nameEn)) : t('artifactLockedName')}</span>
            ${found ? `<span class="badge-done">${t('artifactForeverBadge')}</span>` : ''}
          </div>
          <div class="card-row-desc">
            ${found ? escapeHtml(loc(art.description, art.descriptionEn)) : t('artifactHiddenOn', { name: lvlName })}
          </div>
          ${found && art.buffRu ? `<span class="artifact-buff-pill">✦ ${escapeHtml(loc(art.buffRu, art.buffEn || art.buffRu))}</span>` : ''}
        </div>
      `;
      this.modalBodyEl.appendChild(card);
    }
  }

  openGalleryModal() {
    const { skillTree } = this.engine;
    const discoveredCount = skillTree.getDiscoveredGalleryCount();
    this.openModal(t('galleryTitle', { n: discoveredCount, total: LEVELS.length }), 'gallery');
    this.modalBodyEl.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'story-preview-box';
    summary.innerHTML = `<p style="font-size:12.5px;color:#d6ede0;line-height:1.45;">${t('gallerySummary')}</p>`;
    this.modalBodyEl.appendChild(summary);

    const grid = document.createElement('div');
    grid.className = 'gallery-grid';

    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const rec = skillTree.getRecord(lvl.id);
      const discovered = skillTree.isLevelDiscoveredInGallery(lvl.id);
      const cleared100 = Boolean(rec.cleared100);
      const lvlName = loc(lvl.name, lvl.nameEn);
      const diffBadge =
        lvl.difficultyLabel === 'extreme'
          ? `<span class="diff-badge extreme">${t('badgeExtreme')}</span>`
          : lvl.difficultyLabel === 'hard'
            ? `<span class="diff-badge hard">${t('badgeHard')}</span>`
            : '';

      const card = document.createElement('div');
      card.className = `gallery-card ${discovered ? 'discovered' : 'locked'}${cleared100 ? ' cleared100' : ''}`;
      card.style.setProperty('--gal-accent', lvl.palette.accentHex);

      if (discovered) {
        const previewWrap = document.createElement('div');
        previewWrap.className = 'gallery-canvas-wrap';
        const thumb = renderArtworkToCanvas(lvl, {
          cleared100,
          scale: 1.2,
          withFrame: false,
          lang: getLang()
        });
        previewWrap.appendChild(thumb);
        previewWrap.addEventListener('click', () => this.openGalleryLightbox(lvl, cleared100));
        card.appendChild(previewWrap);

        const body = document.createElement('div');
        body.className = 'gallery-card-body';
        body.innerHTML = `
          <div class="gallery-card-title">
            <span style="width:8px;height:8px;border-radius:50%;background:${lvl.palette.accentHex};display:inline-block;flex-shrink:0;"></span>
            <span>${i + 1}. ${escapeHtml(lvlName)}</span>
            ${diffBadge}
          </div>
          <div class="gallery-card-meta">
            ${cleared100 ? `<span style="color:#ffe26a;font-weight:700;">${t('galleryClearedBadge')}</span>` : t('galleryDiscoveredBadge')}
            ${rec.bestSugarSec ? ` • 🧊 ${formatRecordTime(rec.bestSugarSec)}` : ''}
            ${rec.bestClearSec ? ` • ✨ ${formatRecordTime(rec.bestClearSec)}` : ''}
          </div>
        `;

        const actions = document.createElement('div');
        actions.className = 'gallery-card-actions';

        const viewBtn = document.createElement('button');
        viewBtn.className = 'action-btn';
        viewBtn.textContent = t('galleryPreview');
        viewBtn.addEventListener('click', () => this.openGalleryLightbox(lvl, cleared100));

        const pngBtn = document.createElement('button');
        pngBtn.className = 'action-btn primary';
        pngBtn.textContent = t('gallerySavePng');
        pngBtn.addEventListener('click', () => {
          if (downloadArtworkPng(lvl, cleared100, getLang())) {
            this.showToast(t('gallerySavedToast', { name: lvlName }));
          }
        });

        actions.appendChild(viewBtn);
        if (hasSavedTimelapse(lvl.id)) {
          const tlBtn = document.createElement('button');
          tlBtn.className = 'action-btn';
          tlBtn.textContent = '▶';
          tlBtn.title = t('timelapseTitle');
          tlBtn.addEventListener('click', () => {
            const tl = loadSavedTimelapse(lvl.id);
            if (tl) this.openTimelapseModal(lvl, tl, true);
          });
          actions.appendChild(tlBtn);
        }
        actions.appendChild(pngBtn);
        body.appendChild(actions);
        card.appendChild(body);
      } else {
        const lockBox = document.createElement('div');
        lockBox.className = 'gallery-locked-box';
        lockBox.innerHTML = `<span>🔒</span><span style="font-size:11px;letter-spacing:1.5px;">#${i + 1}</span>`;
        card.appendChild(lockBox);

        const body = document.createElement('div');
        body.className = 'gallery-card-body';
        body.innerHTML = `
          <div class="gallery-card-title" style="color:var(--text-muted);">
            <span>${i + 1}. ${t('galleryLockedTitle')}</span>
            ${diffBadge}
          </div>
          <div class="gallery-card-meta">${t('galleryLockedHint', { name: lvlName })}</div>
        `;
        card.appendChild(body);
      }

      grid.appendChild(card);
    }

    this.modalBodyEl.appendChild(grid);
  }

  private openGalleryLightbox(level: LevelDefinition, cleared100: boolean) {
    const lvlName = loc(level.name, level.nameEn);
    this.openModal(`🖼 ${lvlName}`, 'gallery');
    this.modalBodyEl.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'gallery-lightbox';

    const frame = document.createElement('div');
    frame.className = 'gallery-lightbox-frame';
    const hiRes = renderArtworkToCanvas(level, {
      cleared100,
      scale: 2,
      withFrame: true,
      lang: getLang()
    });
    frame.appendChild(hiRes);
    wrap.appendChild(frame);

    const desc = document.createElement('div');
    desc.className = 'card-row-desc';
    desc.style.textAlign = 'center';
    desc.textContent = loc(level.subtitle, level.subtitleEn);
    wrap.appendChild(desc);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '10px';
    actions.style.width = '100%';

    const backBtn = document.createElement('button');
    backBtn.className = 'action-btn';
    backBtn.style.flex = '1';
    backBtn.textContent = t('galleryBack');
    backBtn.addEventListener('click', () => this.openGalleryModal());

    const pngBtn = document.createElement('button');
    pngBtn.className = 'action-btn primary';
    pngBtn.style.flex = '1';
    pngBtn.textContent = t('gallerySavePng');
    pngBtn.addEventListener('click', () => {
      if (downloadArtworkPng(level, cleared100, getLang())) {
        this.showToast(t('gallerySavedToast', { name: lvlName }));
      }
    });

    actions.appendChild(backBtn);
    actions.appendChild(pngBtn);
    wrap.appendChild(actions);
    this.modalBodyEl.appendChild(wrap);
  }

  openStatsModal() {
    const { skillTree } = this.engine;
    const st = skillTree.state;
    const c = st.career;

    // Determine favorite ant by spawn count
    let favAnt: PlayableAntId | null = null;
    let favCount = 0;
    for (const id of PLAYABLE_ANTS) {
      const cnt = c.antSpawnsByType[id] || 0;
      if (cnt > favCount) {
        favCount = cnt;
        favAnt = id;
      }
    }
    const favDisplay = favAnt
      ? `<span style="color:${ANT_TYPES[favAnt].color}">${escapeHtml(loc(ANT_TYPES[favAnt].name, ANT_TYPES[favAnt].nameEn))}</span> <small style="font-size:11px;color:var(--text-muted);">(${formatNum(favCount)})</small>`
      : `<span style="color:var(--text-muted);">${t('statNone')}</span>`;

    this.openModal(t('statsTitle'), 'stats');
    this.modalBodyEl.innerHTML = '';

    // 1. Hero 6 KPI grid
    const kpi = document.createElement('div');
    kpi.className = 'stats-kpi-grid';
    kpi.innerHTML = `
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">⛏ ${t('statTotalBlocks')}</span>
        <span class="stat-kpi-val" style="color:#ffad42;">${formatNum(c.blocksDug)}</span>
      </div>
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">🐜 ${t('statTotalAnts')}</span>
        <span class="stat-kpi-val" style="color:#3ce87a;">${formatNum(c.antsSpawned)}</span>
      </div>
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">⏱ ${t('statTotalTime')}</span>
        <span class="stat-kpi-val" style="color:#78e6ff;">${formatPlayTime(c.totalPlaySec)}</span>
      </div>
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">💎 ${t('statTotalCrystals')}</span>
        <span class="stat-kpi-val" style="color:#5ce8ff;">${formatNum(c.crystalsCollected)}</span>
      </div>
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">🧊 ${t('statTotalSugars')}</span>
        <span class="stat-kpi-val" style="color:#ffe26a;">${formatNum(c.sugarsFound)}</span>
      </div>
      <div class="stat-kpi-card">
        <span class="stat-kpi-label">★ ${t('statFavAnt')}</span>
        <span class="stat-kpi-val" style="font-size:14px;">${favDisplay}</span>
      </div>
    `;
    this.modalBodyEl.appendChild(kpi);

    // 2. Underground Finds & Permanent Bonuses
    const findsGroup = document.createElement('div');
    findsGroup.className = 'settings-group';
    findsGroup.innerHTML = `
      <div class="settings-label">${t('statUndergroundTitle')}</div>
      <div class="stats-mini-strip">
        <div class="stats-mini-item"><span>💥 ${t('statSpores')}</span><strong>${formatNum(c.sporesBlasted)}</strong></div>
        <div class="stats-mini-item"><span>✨ ${t('statDust')}</span><strong>${formatNum(c.sugarDustFound)}</strong></div>
        <div class="stats-mini-item"><span>🥚 ${t('statCocoons')}</span><strong>${formatNum(c.cocoonsHatched)}</strong></div>
        <div class="stats-mini-item"><span>⚡ ${t('statSpeedBonus')}</span><strong style="color:#ffe26a;">+${st.achievements.length}%</strong></div>
        <div class="stats-mini-item"><span>♦ ${t('statStartSpBonus')}</span><strong style="color:#ff8ea0;">+${st.artifacts.length}</strong></div>
        <div class="stats-mini-item"><span>✨ ${t('statClearedMaps')}</span><strong style="color:#42f5c5;">${c.mapsCleared}/${LEVELS.length}</strong></div>
      </div>
    `;
    this.modalBodyEl.appendChild(findsGroup);

    // 3. Personal Records by Map (All 8 Maps!)
    const recGroup = document.createElement('div');
    recGroup.className = 'settings-group';
    recGroup.innerHTML = `<div class="settings-label">${t('recordsTitle')}</div>`;

    const list = document.createElement('div');
    list.className = 'records-list';

    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const rec = skillTree.getRecord(lvl.id);
      const isDone = st.completedLevels.includes(lvl.id) || rec.sugarFound;
      const diffBadge =
        lvl.difficultyLabel === 'extreme'
          ? `<span class="diff-badge extreme">${t('badgeExtreme')}</span>`
          : lvl.difficultyLabel === 'hard'
            ? `<span class="diff-badge hard">${t('badgeHard')}</span>`
            : '';

      const row = document.createElement('div');
      row.className = 'record-row';
      row.innerHTML = `
        <div class="record-row-top">
          <div class="card-row-title" style="font-size:13px;">
            <span style="width:9px;height:9px;border-radius:50%;background:${lvl.palette.accentHex};display:inline-block;"></span>
            <span>${i + 1}. ${escapeHtml(loc(lvl.name, lvl.nameEn))}</span>
            ${diffBadge}
          </div>
          <div style="display:flex;gap:5px;align-items:center;">
            ${rec.cleared100 ? `<span class="badge-done" style="border-color:rgba(255,226,106,0.55);color:#ffe26a;">${t('badge100')}</span>` : isDone ? `<span class="badge-done">${t('badgeDone')}</span>` : ''}
          </div>
        </div>
        <div class="record-metrics">
          <div class="record-metric">
            <span>🧊 ${t('recSugarBest')}</span>
            <strong>${formatRecordTime(rec.bestSugarSec)}</strong>
          </div>
          <div class="record-metric">
            <span>✨ ${t('recClearBest')}</span>
            <strong>${formatRecordTime(rec.bestClearSec)}</strong>
          </div>
          <div class="record-metric">
            <span>▦ ${t('recMaxDig')}</span>
            <strong>${rec.maxDigPct}%</strong>
          </div>
          <div class="record-metric">
            <span>◈ ${t('recMaxArt')}</span>
            <strong>${rec.maxArtPct}%</strong>
          </div>
        </div>
      `;
      list.appendChild(row);
    }

    recGroup.appendChild(list);
    this.modalBodyEl.appendChild(recGroup);
  }

  openAchievementsModal() {
    const state = this.engine.skillTree.state;
    const unlockedIds = state.achievements;
    const unlockedCount = unlockedIds.length;
    const total = ACHIEVEMENTS.length;
    const pct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0;

    this.openModal(t('achTitle', { n: unlockedCount, total }), 'achievements');
    this.modalBodyEl.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'ach-summary-bar';
    summary.innerHTML = `
      <div class="ach-summary-top">
        <strong style="font-size:14px;color:#fff6cc;">${t('achSpeedTitle')}</strong>
        <span class="ach-bonus-pill">${t('achSpeedPill', { n: unlockedCount })}</span>
      </div>
      <div class="ach-progress-track">
        <div class="ach-progress-fill" style="width:${pct}%"></div>
      </div>
      <div style="font-size:12px;color:var(--text-muted);line-height:1.4;">
        ${t('achSummaryDesc')}
      </div>
    `;
    this.modalBodyEl.appendChild(summary);

    for (const ach of ACHIEVEMENTS) {
      const isDone = unlockedIds.includes(ach.id);
      const isHiddenSecret = Boolean(ach.secret && !isDone);
      const rawProg = Math.max(0, Math.min(ach.goal, ach.getProgress(state)));
      const progPct = ach.goal > 0 ? Math.round((rawProg / ach.goal) * 100) : 0;

      const card = document.createElement('div');
      card.className = `ach-card ${isDone ? 'unlocked' : 'locked'}${ach.secret ? ' secret' : ''}`;
      card.style.setProperty('--ach-color', ach.accent);
      const wipNote =
        !isDone && ach.id === 'coop_play'
          ? ` (${getLang() === 'en' ? 'in development' : 'в разработке'})`
          : '';
      const displayName = isHiddenSecret ? t('achSecretName') : escapeHtml(loc(ach.name, ach.nameEn));
      const displayDesc = isHiddenSecret ? t('achSecretDesc') : `${escapeHtml(loc(ach.description, ach.descriptionEn))}${wipNote}`;
      const curPill = ach.currencyReward
        ? `<span class="ach-currency-pill">${isDone ? '✓ ' : ''}🍬 +${ach.currencyReward}</span>`
        : '';
      card.innerHTML = `
        <div class="ach-icon-box">${isHiddenSecret ? '🔒' : ach.icon}</div>
        <div class="card-row-info" style="flex:1;min-width:0;">
          <div class="card-row-title">
            <span style="color:${isDone ? ach.accent : 'var(--text-main)'}">${displayName}</span>
            <span style="display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap;">
              ${curPill}
              ${isDone ? '<span class="badge-done">✓ +1% ⚡</span>' : '<span style="font-size:11px;color:var(--text-muted);">+1% ⚡</span>'}
            </span>
          </div>
          <div class="card-row-desc">${displayDesc}</div>
          ${
            !isDone && !isHiddenSecret && ach.goal > 1
              ? `<div class="ach-mini-bar">
                  <div class="ach-mini-track"><div class="ach-mini-fill" style="width:${progPct}%"></div></div>
                  <span class="ach-mini-num">${formatNum(rawProg)} / ${formatNum(ach.goal)}</span>
                </div>`
              : ''
          }
        </div>
      `;
      this.modalBodyEl.appendChild(card);
    }
  }

  /** Interactive 4-Tab Illuminated Colony Guide Codex (Animated Ant Icons + Pixel-Textured Zooming Rock Blocks!) */
  openGuideModal(activeTab: 'ants' | 'blocks' | 'finds' | 'tips' = 'ants') {
    this.openModal(t('guideTitle'), 'guide');
    this.renderGuideContent(activeTab);
  }

  private renderGuideContent(activeTab: 'ants' | 'blocks' | 'finds' | 'tips') {
    const en = getLang() === 'en';
    this.modalTitleEl.textContent = t('guideTitle');
    this.modalBodyEl.innerHTML = '';

    const codex = document.createElement('div');
    codex.className = 'guide-codex';

    const tabsBar = document.createElement('div');
    tabsBar.className = 'guide-tabs';
    const tabs: { id: 'ants' | 'blocks' | 'finds' | 'tips'; label: string }[] = [
      { id: 'ants', label: t('guideTabAnts') },
      { id: 'blocks', label: t('guideTabBlocks') },
      { id: 'finds', label: t('guideTabFinds') },
      { id: 'tips', label: t('guideTabTips') }
    ];
    for (const tb of tabs) {
      const btn = document.createElement('button');
      btn.className = `guide-tab${activeTab === tb.id ? ' active' : ''}`;
      btn.dataset.guideTab = tb.id;
      btn.textContent = tb.label;
      btn.addEventListener('click', () => this.renderGuideContent(tb.id));
      tabsBar.appendChild(btn);
    }
    codex.appendChild(tabsBar);

    const content = document.createElement('div');
    content.className = 'guide-content';

    if (activeTab === 'ants') {
      const antEntries: {
        id: string;
        color: string;
        name: string;
        role: string;
        stats: string[];
        evo?: string;
      }[] = [
        {
          id: 'worker',
          color: ANT_TYPES.worker.color,
          name: loc(ANT_TYPES.worker.name, ANT_TYPES.worker.nameEn),
          role: en ? 'Steady digger for soil and medium rock.' : 'Выносливый копатель мягких и средних пород.',
          stats: en ? ['DMG 1', 'SPD 10', 'CAP 6', '75s'] : ['УРОН 1', 'СКОР 10', 'ЛИМИТ 6', '75с'],
          evo: en ? 'Titan Worker / Ant Rider' : 'Титан-труженик / Муравей-наездник'
        },
        {
          id: 'warrior',
          color: ANT_TYPES.warrior.color,
          name: loc(ANT_TYPES.warrior.name, ANT_TYPES.warrior.nameEn),
          role: en ? 'Straight-line heavy ram. Counters parasites.' : 'Таран по прямой. Лучший против паразитов.',
          stats: en ? ['DMG 3', 'SPD 7.4', 'CLEAVE', 'ANTI-PARASITE'] : ['УРОН 3', 'СКОР 7.4', 'ЗАХВАТ', 'ПРОТИВ ПАРАЗИТОВ'],
          evo: en ? 'Wall-Splitter / Seismic Hammer' : 'Расщепляющий таран / Сейсмический молот'
        },
        {
          id: 'scout',
          color: ANT_TYPES.scout.color,
          name: loc(ANT_TYPES.scout.name, ANT_TYPES.scout.nameEn),
          role: en ? 'Fast ricochet explorer with acid venom.' : 'Быстрый рикошетчик с кислотным ядом.',
          stats: en ? ['DMG 1', 'SPD 19.4', 'CAP 4', 'VENOM'] : ['УРОН 1', 'СКОР 19.4', 'ЛИМИТ 4', 'ЯД'],
          evo: en ? 'Acid Volley / Plasma Ricochet' : 'Кислотный залп / Плазменный рикошет'
        },
        {
          id: 'queen',
          color: ANT_TYPES.queen.color,
          name: loc(ANT_TYPES.queen.name, ANT_TYPES.queen.nameEn),
          role: en ? 'Hatches brood and buffs nearby allies.' : 'Рождает выводок и усиливает союзников рядом.',
          stats: en ? ['AURA +35% / +1', 'CAP 1', '135s'] : ['АУРА +35% / +1', 'ЛИМИТ 1', '135с'],
          evo: en ? 'Swarm Empress / Brood Matriarch' : 'Императрица роя / Матриарх-титан'
        },
        {
          id: 'compass',
          color: ANT_TYPES.compass.color,
          name: loc(ANT_TYPES.compass.name, ANT_TYPES.compass.nameEn),
          role: en ? 'Follows the Sugar scent and leaves a golden trail.' : 'Бежит по следу Сахара, оставляя золотой след.',
          stats: en ? ['DMG 3', 'RUN 6.5s', 'CD 2m'] : ['УРОН 3', 'БЕГ 6.5с', 'КД 2м']
        },
        {
          id: 'phantom',
          color: ANT_TYPES.phantom.color,
          name: `${loc(ANT_TYPES.phantom.name, ANT_TYPES.phantom.nameEn)} (🍬 2)`,
          role: en ? 'Blinks through rock every 6s and leaves buffing Rifts.' : 'Телепорт сквозь породу раз в 6с + Разлом с бафом.',
          stats: en ? ['DMG 2', 'CAP 2', 'KEY 6', 'RIFT +40%/+1'] : ['УРОН 2', 'ЛИМИТ 2', 'КЛАВ. 6', 'РАЗЛОМ +40%/+1'],
          evo: en ? 'Quantum Sparks / Singularity Rift' : 'Квантовые искры / Разлом сингулярности'
        },
        {
          id: 'beetle',
          color: ANT_TYPES.beetle.color,
          name: loc(ANT_TYPES.beetle.name, ANT_TYPES.beetle.nameEn),
          role: en ? 'Explodes on rock contact (from Swarm Empress).' : 'Взрывается о породу (от Императрицы роя).',
          stats: en ? ['BLAST 12+', 'R 7.8', '10% HATCH'] : ['ВЗРЫВ 12+', 'R 7.8', 'ШАНС 10%']
        }
      ];

      for (const item of antEntries) {
        const card = document.createElement('div');
        card.className = 'guide-card guide-ant-card';
        card.style.setProperty('--g-color', item.color);
        card.innerHTML = `
          <div class="guide-card-head">
            <div class="guide-icon-box guide-ant-icon-box">${renderGuideAntSvg(item.id, item.color)}</div>
            <div class="guide-card-head-info">
              <div class="guide-card-title">${escapeHtml(item.name)}</div>
              <div class="guide-stat-chips">${item.stats.map((s) => `<span class="guide-chip">${escapeHtml(s)}</span>`).join('')}</div>
            </div>
          </div>
          <div class="guide-card-desc">${escapeHtml(item.role)}</div>
          ${item.evo ? `<div class="guide-evo-box">✦ ${escapeHtml(item.evo)}</div>` : ''}
        `;
        content.appendChild(card);
      }
    } else if (activeTab === 'blocks') {
      const blocks: { kind: 'soil' | 'clay' | 'stone' | 'obsidian' | 'art'; accent: string; name: string; hp: string; desc: string }[] = [
        { kind: 'soil', accent: '#9a7149', name: en ? 'Soft Soil' : 'Мягкая земля', hp: '3 HP', desc: en ? 'Light starting layer in the center.' : 'Мягкий стартовый слой породы.' },
        { kind: 'clay', accent: '#c97446', name: en ? 'Dense Clay' : 'Плотная глина', hp: '8 HP', desc: en ? 'Mid-map rock veins.' : 'Средняя порода в глубине.' },
        { kind: 'stone', accent: '#90a4b8', name: en ? 'Ancient Stone' : 'Камень', hp: '18 HP', desc: en ? 'Tough rock — Warriors & venom excel.' : 'Твёрдая порода — для Воинов и яда.' },
        { kind: 'obsidian', accent: '#b46eff', name: en ? 'Obsidian' : 'Обсидиан', hp: '36–58 HP', desc: en ? 'Deep volcanic glass.' : 'Сверхпрочная глубинная порода.' },
        { kind: 'art', accent: '#7de8ff', name: en ? 'Quartz Vein (Lvl 3+)' : 'Кварцевая жила (Ур. 3+)', hp: en ? '14 HP • Fog Flash' : '14 HP • Вспышка обзора', desc: en ? 'Clears wide fog-of-war on break.' : 'Широко снимает туман при поломке.' },
        { kind: 'stone', accent: '#ff9d42', name: en ? 'Cracked Basalt (Lvl 6+)' : 'Треснувший базальт (Ур. 6+)', hp: en ? '28 HP • 4-Way Crack' : '28 HP • Скол 4 соседей', desc: en ? 'Damages 4 adjacent blocks on break.' : 'При поломке бьёт 4 соседних блока.' },
        { kind: 'obsidian', accent: '#ff5a36', name: en ? 'Magma Obsidian (Lvl 8+)' : 'Магматический обсидиан (Ур. 8+)', hp: en ? '48 HP • 8-Way Sear' : '48 HP • Жар по 8 соседям', desc: en ? 'Sears all 8 neighbors on break.' : 'При поломке обжигает 8 соседей.' },
        { kind: 'art', accent: '#6effb8', name: en ? 'Hidden Artwork' : 'Скрытая картина', hp: en ? '∞ Indestructible' : '∞ Нерушимый', desc: en ? 'Forms the map relief and guides ants.' : 'Нерушимый рельеф тайной картины.' }
      ];

      for (const blk of blocks) {
        const card = document.createElement('div');
        card.className = 'guide-card guide-block-card';
        card.style.setProperty('--g-color', blk.accent);
        card.innerHTML = `
          <div class="guide-card-head">
            <div class="guide-block-preview">${renderGuideBlockSvg(blk.kind)}</div>
            <div class="guide-card-head-info">
              <div class="guide-card-title">${escapeHtml(blk.name)}</div>
              <div class="guide-stat-chips"><span class="guide-chip guide-chip-hp">${escapeHtml(blk.hp)}</span></div>
            </div>
          </div>
          <div class="guide-card-desc">${escapeHtml(blk.desc)}</div>
        `;
        content.appendChild(card);
      }
    } else if (activeTab === 'finds') {
      const finds: { color: string; icon: PixelIconId; name: string; badge: string; desc: string }[] = [
        { color: '#ffe26a', icon: 'sugar', name: en ? 'Sugar Cube' : 'Кристалл Сахара', badge: '+1 • +1 Mut', desc: en ? 'Main map goal: unlocks next map, currency & mutation.' : 'Главная цель: открывает следующую карту, валюту и мутацию.' },
        { color: '#5ce8ff', icon: 'crystal', name: en ? 'Skill Crystal' : 'Кристалл навыков', badge: '+1..+5 ♦', desc: en ? 'Each unlocked ant class (+ Phase) adds +1 ♦ per crystal.' : 'Каждый открытый класс муравья (+ Фазовый) даёт +1 ♦.' },
        { color: '#ffd845', icon: 'golden_vein', name: en ? 'Golden Vein' : 'Золотая жила', badge: '+2 ♦ • Chain', desc: en ? 'Rare nugget: shatters nearby blocks & grants +2 ♦.' : 'Редкий самородок: цепной скол вокруг и +2 ♦.' },
        { color: '#63f5ea', icon: 'echo_crystal', name: en ? 'Echo Crystal' : 'Эхо-кристалл', badge: 'Sonar • Ping', desc: en ? 'Pulses wide fog-of-war & highlights nearest crystal.' : 'Сонарная волна: снимает туман и подсвечивает кристалл.' },
        { color: '#ff7644', icon: 'spore', name: en ? 'Explosive Spore' : 'Взрывная спора', badge: 'Cavern Blast', desc: en ? 'Detonates and clears a round cavern.' : 'Взрывается и расчищает пещеру.' },
        { color: '#ffe25c', icon: 'rush', name: en ? 'Sugar Dust' : 'Сахарная пыль', badge: '×1.6 SPD • 15s', desc: en ? 'Boosts all ant speed ×1.6 for 15s.' : 'Ускоряет всех муравьёв ×1.6 на 15 сек.' },
        { color: '#73f5b8', icon: 'cocoon', name: en ? 'Ancient Cocoon' : 'Древний кокон', badge: '+3 Ants', desc: en ? 'Frees 3 bonus allied ants.' : 'Освобождает 3 бесплатных союзников.' },
        { color: '#b875ff', icon: 'geode', name: en ? 'Energy Geode (Lvl 5+)' : 'Энерго-жеода (Ур. 5+)', badge: '−50% CD', desc: en ? 'Halves Bloodhound & Beacon cooldowns.' : 'Вдвое сокращает КД Ищейки и Маяка.' },
        { color: '#ffd845', icon: 'outpost', name: en ? 'Outpost (Maps 9–10)' : 'Форпост (Карты 9–10)', badge: 'Auto-Spawn', desc: en ? 'Click once captured to assign role (Barracks / Synthesizer / Accelerator).' : 'После захвата кликни, чтобы выбрать роль (Казарма / Синтезатор / Ускоритель).' },
        { color: '#ff4d88', icon: 'parasite', name: en ? 'Parasites (Lvl 4+)' : 'Паразиты (Ур. 4+)', badge: '+1/+2 ♦', desc: en ? 'Refill tunnels & eat ants. Kill with Warriors or venom.' : 'Засыпают ходы и едят муравьёв. Бей Воинами или ядом.' },
        { color: '#ff8ea0', icon: 'artifacts', name: en ? 'Secret Artifact' : 'Секретная находка', badge: '+1 ♦ Start', desc: en ? '1 per map: permanent +1 start SP & ant buff.' : '1 на карту: +1 стартовое ♦ и постоянный баф.' },
        { color: '#ffe26a', icon: 'blessing', name: en ? 'Blessings (100% Clear)' : 'Благословения (100%)', badge: '+1 ✨ / Map', desc: en ? 'Clear any map to 100% to unlock permanent mechanics.' : 'Очистка карты на 100% даёт +1 ✨ в Алтаре.' }
      ];

      for (const f of finds) {
        const card = document.createElement('div');
        card.className = 'guide-card';
        card.style.setProperty('--g-color', f.color);
        card.innerHTML = `
          <div class="guide-card-head">
            <div class="guide-icon-box">${renderPixelIcon(f.icon)}</div>
            <div class="guide-card-head-info">
              <div class="guide-card-title">${escapeHtml(f.name)}</div>
              <div class="guide-stat-chips"><span class="guide-chip">${escapeHtml(f.badge)}</span></div>
            </div>
          </div>
          <div class="guide-card-desc">${escapeHtml(f.desc)}</div>
        `;
        content.appendChild(card);
      }
    } else {
      const tips: { icon: PixelIconId; title: string; desc: string }[] = [
        { icon: 'overview', title: en ? 'Quick Map Overview (Space)' : 'Быстрый обзор карты (Space)', desc: en ? 'Hold Space or click the Eye icon top-right to zoom out on the whole map.' : 'Удерживай Space или нажми на глаз сверху справа, чтобы увидеть всю карту.' },
        { icon: 'respec', title: en ? 'Skill Tree Respec (1× / Map)' : 'Сброс древа (1× на карту)', desc: en ? 'Try alternative Evolutions anytime — refund 100% SP once per map.' : 'Меняй ветку эволюции прямо в игре: 100% возврат ♦ раз за карту.' },
        { icon: 'beacon', title: en ? 'Flow-Field Beacon (B)' : 'Феромонная метка (B)', desc: en ? 'Routes Workers, Phase Ants & Brood around walls for 30s.' : 'Ведёт Рабочих, Фазовых и выводок в обход стен на 30 сек.' },
        { icon: 'crush', title: en ? 'Crush All (X)' : 'Раздавить всех (X)', desc: en ? 'Clears active ants (1m CD) to redeploy your swarm elsewhere.' : 'Сбрасывает активных муравьёв (КД 1м) для переброски роя.' },
        { icon: 'challenges', title: en ? 'Challenges & Colony Shop' : 'Испытания и Лавка', desc: en ? 'Beat Challenges & find Sugars to earn Sugar Currency for skins, trails & Phase Ant.' : 'Проходи Испытания и находи Сахар, чтобы тратить валюту в Лавке.' }
      ];

      for (const tip of tips) {
        const card = document.createElement('div');
        card.className = 'guide-card';
        card.innerHTML = `
          <div class="guide-card-head">
            <div class="guide-icon-box">${renderPixelIcon(tip.icon)}</div>
            <div class="guide-card-head-info">
              <div class="guide-card-title">${escapeHtml(tip.title)}</div>
            </div>
          </div>
          <div class="guide-card-desc">${escapeHtml(tip.desc)}</div>
        `;
        content.appendChild(card);
      }
    }

    codex.appendChild(content);
    this.modalBodyEl.appendChild(codex);
  }

  private stopShopPreviewLoop() {
    if (this.shopPreviewRafId) {
      cancelAnimationFrame(this.shopPreviewRafId);
      this.shopPreviewRafId = 0;
    }
  }

  /** Colony Shop: Spend Sugar Currency (max 10) on Alien & Cosmic skins (with LIVE animated previews!) & Secret Phase Ant! */
  openShopModal() {
    this.openModal(t('shopTitle'), 'shop');
    this.renderShopContent();
  }

  private renderShopContent() {
    this.stopShopPreviewLoop();
    const { skillTree } = this.engine;
    const st = skillTree.state;
    const cur = st.sugarCurrency;
    const activeSkin = st.settings.selectedSkin || 'classic';
    const activeTrail = st.settings.selectedTrail || 'classic';
    const unlockedTrails = st.unlockedTrails || ['classic'];
    const maxTotal = isDemoVersion
      ? hideExternalLinks
        ? 4 + CHALLENGES.length
        : 6 + CHALLENGES.length
      : hideExternalLinks
        ? LEVELS.length + CHALLENGES.length
        : LEVELS.length + 2 + CHALLENGES.length;

    this.modalTitleEl.textContent = t('shopTitle');
    this.modalBodyEl.innerHTML = '';

    // Balance Header (crisp Sanctuary emblem instead of raw OS emoji)
    const sugarIco = `<span class="shop-inline-ico">${renderPixelIcon('sugar')}</span>`;
    const hero = document.createElement('div');
    hero.className = 'shop-balance-bar';
    hero.innerHTML = `
      <div class="shop-balance-top">
        <strong style="display:inline-flex;align-items:center;gap:7px;">${sugarIco}${t('shopBalance')}</strong>
        <span class="shop-balance-pill" style="display:inline-flex;align-items:center;gap:6px;">${sugarIco}${cur} <small>(${skillTree.getTotalCurrencyEarned()}/${maxTotal})</small></span>
      </div>
      <div class="shop-balance-hint">${hideExternalLinks ? t('shopHintStore') : t('shopHint')}</div>
    `;
    this.modalBodyEl.appendChild(hero);

    const previewJobs: {
      canvas: HTMLCanvasElement;
      skin: AntSkinId;
      mode: 'trio' | 'phantom' | 'trail';
      trail?: TrailStyleId;
    }[] = [];

    // Section 1: Secret Ant (2 currency)
    const secAntHead = document.createElement('div');
    secAntHead.className = 'settings-label';
    secAntHead.textContent = t('shopSectionAnts');
    this.modalBodyEl.appendChild(secAntHead);

    const phaseCard = document.createElement('div');
    phaseCard.className = `shop-item-card${st.secretAntUnlocked ? ' owned' : ''}`;
    const phaseCanvas = document.createElement('canvas');
    phaseCanvas.className = 'shop-preview-canvas';
    phaseCanvas.width = 160;
    phaseCanvas.height = 68;
    previewJobs.push({ canvas: phaseCanvas, skin: activeSkin, mode: 'phantom' });

    const phaseInfo = document.createElement('div');
    phaseInfo.className = 'shop-item-info';
    phaseInfo.innerHTML = `
      <div class="shop-item-title" style="display:inline-flex;align-items:center;gap:6px;"><span class="shop-inline-ico">${renderPixelIcon('rift')}</span>${t('shopPhaseName')}</div>
      <div class="shop-item-desc">${t('shopPhaseDesc')}</div>
    `;

    const phaseAct = document.createElement('button');
    if (st.secretAntUnlocked) {
      phaseAct.className = 'action-btn primary';
      phaseAct.disabled = true;
      phaseAct.textContent = t('shopUnlocked');
    } else {
      phaseAct.className = `action-btn${cur >= 2 ? ' primary' : ''}`;
      phaseAct.textContent = `${t('shopBuy')} • 2`;
      phaseAct.addEventListener('click', () => {
        if (skillTree.buySecretAnt()) {
          this.engine.audio.playShopPurchase();
          this.showToast(t('toastSecretAntBought'));
          this.syncMenuSummary();
          this.renderShopContent();
        } else {
          this.showToast(t('toastNeedCurrency', { cost: 2 }));
        }
      });
    }
    phaseCard.appendChild(phaseCanvas);
    phaseCard.appendChild(phaseInfo);
    phaseCard.appendChild(phaseAct);
    this.modalBodyEl.appendChild(phaseCard);

    // Section 2: Cosmetic Skins with Live Side-by-Side Cavern Comparison!
    const secSkinHead = document.createElement('div');
    secSkinHead.className = 'settings-label';
    secSkinHead.textContent = t('shopSectionSkins');
    this.modalBodyEl.appendChild(secSkinHead);

    const skins: { id: 'classic' | 'royal' | 'cyber' | 'alien' | 'cosmic'; name: string; desc: string; cost: number; fullOnly?: boolean }[] = [
      { id: 'classic', name: t('shopSkinClassicName'), desc: t('shopSkinClassicDesc'), cost: 0 },
      { id: 'royal', name: t('shopSkinRoyalName'), desc: t('shopSkinRoyalDesc'), cost: 2 },
      { id: 'cyber', name: t('shopSkinCyberName'), desc: t('shopSkinCyberDesc'), cost: 2 },
      { id: 'alien', name: t('shopSkinAlienName'), desc: t('shopSkinAlienDesc'), cost: 4 },
      { id: 'cosmic', name: t('shopSkinCosmicName'), desc: t('shopSkinCosmicDesc'), cost: 4, fullOnly: isDemoVersion }
    ];

    const enShop = getLang() === 'en';
    const compareTarget = this.shopCompareSkin && this.shopCompareSkin !== activeSkin ? this.shopCompareSkin : null;
    if (compareTarget) {
      const curName = skins.find((s) => s.id === activeSkin)?.name || activeSkin;
      const cmpName = skins.find((s) => s.id === compareTarget)?.name || compareTarget;
      const cmpBar = document.createElement('div');
      cmpBar.className = 'shop-compare-bar';
      const c1 = document.createElement('canvas');
      c1.className = 'shop-compare-canvas';
      c1.width = 180;
      c1.height = 62;
      const c2 = document.createElement('canvas');
      c2.className = 'shop-compare-canvas';
      c2.width = 180;
      c2.height = 62;
      previewJobs.push({ canvas: c1, skin: activeSkin, mode: 'trio' });
      previewJobs.push({ canvas: c2, skin: compareTarget, mode: 'trio' });

      const col1 = document.createElement('div');
      col1.className = 'shop-compare-col';
      col1.innerHTML = `<div class="shop-compare-lbl">${enShop ? 'Equipped' : 'Текущий'}: ${escapeHtml(curName)}</div>`;
      col1.appendChild(c1);

      const vs = document.createElement('div');
      vs.className = 'shop-compare-vs';
      vs.textContent = 'VS';

      const col2 = document.createElement('div');
      col2.className = 'shop-compare-col';
      col2.innerHTML = `<div class="shop-compare-lbl">${enShop ? 'Preview' : 'Примерка'}: ${escapeHtml(cmpName)}</div>`;
      col2.appendChild(c2);

      cmpBar.appendChild(col1);
      cmpBar.appendChild(vs);
      cmpBar.appendChild(col2);
      this.modalBodyEl.appendChild(cmpBar);
    }

    for (const sk of skins) {
      const owned = st.unlockedSkins.includes(sk.id);
      const equipped = activeSkin === sk.id;
      const card = document.createElement('div');
      card.className = `shop-item-card${equipped ? ' equipped' : owned ? ' owned' : ''}`;

      const cv = document.createElement('canvas');
      cv.className = 'shop-preview-canvas';
      cv.width = 160;
      cv.height = 68;
      previewJobs.push({ canvas: cv, skin: sk.id, mode: 'trio' });

      const info = document.createElement('div');
      info.className = 'shop-item-info';
      info.innerHTML = `
        <div class="shop-item-title">${escapeHtml(sk.name)}</div>
        <div class="shop-item-desc">${escapeHtml(sk.desc)}</div>
      `;

      const actCol = document.createElement('div');
      actCol.className = 'shop-item-actions';

      const btn = document.createElement('button');
      if (sk.fullOnly && !owned) {
        btn.className = 'action-btn demo-full-btn';
        btn.textContent = t('shopFullOnly');
        btn.addEventListener('click', () => this.openFullGameModal());
      } else if (equipped) {
        btn.className = 'action-btn primary';
        btn.disabled = true;
        btn.textContent = t('shopEquipped');
      } else if (owned) {
        btn.className = 'action-btn';
        btn.textContent = t('shopEquip');
        btn.addEventListener('click', () => {
          if (skillTree.selectSkin(sk.id)) {
            this.shopCompareSkin = null;
            this.menuBg.setSkin(sk.id);
            this.applySkinTheme(sk.id);
            this.engine.audio.playUiClick();
            this.showToast(t('toastSkinEquipped', { name: sk.name }));
            this.renderShopContent();
          }
        });
      } else {
        btn.className = `action-btn${cur >= sk.cost ? ' primary' : ''}`;
        btn.textContent = `${t('shopBuy')} • ${sk.cost}`;
        btn.addEventListener('click', () => {
          if (sk.id !== 'classic' && skillTree.buySkin(sk.id)) {
            this.shopCompareSkin = null;
            this.menuBg.setSkin(sk.id);
            this.applySkinTheme(sk.id);
            this.engine.audio.playShopPurchase();
            this.showToast(t('toastSkinBought', { name: sk.name }));
            this.syncMenuSummary();
            this.renderShopContent();
          } else {
            this.showToast(t('toastNeedCurrency', { cost: sk.cost }));
          }
        });
      }
      actCol.appendChild(btn);

      if (!equipped) {
        const cmpBtn = document.createElement('button');
        const isComparing = this.shopCompareSkin === sk.id;
        cmpBtn.type = 'button';
        cmpBtn.className = `action-btn shop-preview-btn${isComparing ? ' primary' : ''}`;
        cmpBtn.textContent = isComparing
          ? enShop ? 'Previewing ✓' : 'В примерке ✓'
          : enShop ? 'Compare' : 'Сравнить';
        cmpBtn.addEventListener('click', () => {
          this.shopCompareSkin = isComparing ? null : sk.id;
          this.menuBg.setSkin(this.shopCompareSkin || activeSkin);
          this.engine.audio.playUiClick();
          this.renderShopContent();
        });
        actCol.appendChild(cmpBtn);
      }

      card.appendChild(cv);
      card.appendChild(info);
      card.appendChild(actCol);
      this.modalBodyEl.appendChild(card);
    }

    // Section 3: Cosmetic Trails & Nest Glow (with live animated trail canvases!)
    const secTrailHead = document.createElement('div');
    secTrailHead.className = 'settings-label';
    secTrailHead.textContent = t('shopSectionTrails');
    this.modalBodyEl.appendChild(secTrailHead);

    const trailGrid = document.createElement('div');
    trailGrid.className = 'shop-trail-grid';
    const trails: { id: TrailStyleId; name: string; desc: string; cost: number }[] = [
      { id: 'classic', name: t('shopTrailClassicName'), desc: t('shopTrailClassicDesc'), cost: 0 },
      { id: 'stardust', name: t('shopTrailStardustName'), desc: t('shopTrailStardustDesc'), cost: 1 },
      { id: 'ember', name: t('shopTrailEmberName'), desc: t('shopTrailEmberDesc'), cost: 1 }
    ];
    for (const tr of trails) {
      const owned = unlockedTrails.includes(tr.id);
      const equipped = activeTrail === tr.id;
      const tCard = document.createElement('div');
      tCard.className = `shop-trail-card${equipped ? ' equipped' : owned ? ' owned' : ''}`;

      const tCv = document.createElement('canvas');
      tCv.className = 'shop-trail-preview';
      tCv.width = 160;
      tCv.height = 58;
      previewJobs.push({ canvas: tCv, skin: activeSkin, mode: 'trail', trail: tr.id });
      tCard.appendChild(tCv);

      const tMeta = document.createElement('div');
      tMeta.innerHTML = `
        <div class="shop-trail-name">${escapeHtml(tr.name)}</div>
        <div class="shop-trail-desc">${escapeHtml(tr.desc)}</div>
      `;
      tCard.appendChild(tMeta);

      const tBtn = document.createElement('button');
      if (equipped) {
        tBtn.className = 'action-btn primary';
        tBtn.disabled = true;
        tBtn.textContent = t('shopEquipped');
      } else if (owned) {
        tBtn.className = 'action-btn';
        tBtn.textContent = t('shopEquip');
        tBtn.addEventListener('click', () => {
          if (skillTree.selectTrail(tr.id)) {
            this.engine.audio.playUiClick();
            this.showToast(t('toastTrailEquipped', { name: tr.name }));
            this.renderShopContent();
          }
        });
      } else {
        tBtn.className = `action-btn${cur >= tr.cost ? ' primary' : ''}`;
        tBtn.textContent = `${t('shopBuy')} • ${tr.cost}`;
        tBtn.addEventListener('click', () => {
          if (tr.id !== 'classic' && skillTree.buyTrail(tr.id)) {
            this.engine.audio.playShopPurchase();
            this.showToast(t('toastTrailBought', { name: tr.name }));
            this.syncMenuSummary();
            this.renderShopContent();
          } else {
            this.showToast(t('toastNeedCurrency', { cost: tr.cost }));
          }
        });
      }
      tCard.appendChild(tBtn);
      trailGrid.appendChild(tCard);
    }
    this.modalBodyEl.appendChild(trailGrid);

    // Live animated preview loop for skins, Phase Ant & Colony Trails!
    let t0 = performance.now();
    const renderPreviews = (now: number) => {
      if (this.modalBackdropEl.classList.contains('hidden')) {
        this.shopPreviewRafId = 0;
        return;
      }
      const sec = (now - t0) / 1000;
      for (const job of previewJobs) {
        const g = job.canvas.getContext('2d');
        if (!g) continue;
        const cw = job.canvas.width;
        const ch = job.canvas.height;
        if (job.mode === 'trail') {
          const trId = job.trail || 'classic';
          g.fillStyle = trId === 'stardust' ? '#090d20' : trId === 'ember' ? '#1c0c08' : '#091610';
          g.fillRect(0, 0, cw, ch);
          const prog = (sec * 0.36) % 1;
          const ax = 18 + prog * (cw - 34);
          const ay = ch * 0.52 + Math.sin(sec * 3.2) * 5;
          for (let i = 1; i <= 14; i++) {
            const backX = Math.round(ax - i * 6.5);
            if (backX < 4) continue;
            const frac = 1 - i / 15;
            const wobbleY = Math.round(ay + Math.sin(sec * 3.2 - i * 0.45) * 5 + Math.cos(i * 2.1 + sec * 4) * 3.0);
            const sz = Math.max(2, Math.round(1.4 + frac * 2.2));
            if (trId === 'stardust') {
              g.fillStyle = i % 3 === 0
                ? `rgba(218,248,255,${(frac * 0.9).toFixed(2)})`
                : i % 3 === 1
                  ? `rgba(176,162,255,${(frac * 0.85).toFixed(2)})`
                  : `rgba(255,236,170,${(frac * 0.78).toFixed(2)})`;
            } else if (trId === 'ember') {
              g.fillStyle = i % 3 === 0
                ? `rgba(255,224,132,${(frac * 0.9).toFixed(2)})`
                : i % 3 === 1
                  ? `rgba(255,138,52,${(frac * 0.85).toFixed(2)})`
                  : `rgba(220,74,38,${(frac * 0.72).toFixed(2)})`;
            } else {
              g.fillStyle = `rgba(92,232,146,${(frac * 0.34).toFixed(2)})`;
            }
            g.fillRect(backX - (sz >> 1), wobbleY - (sz >> 1), sz, sz);
          }
          drawDetailedAnt(g, 'worker', ax, ay, 0, sec * 9, 0, 4.4, job.skin);
        } else {
          g.fillStyle =
            job.skin === 'cosmic'
              ? '#090e22'
              : job.skin === 'alien'
                ? '#140b18'
                : job.skin === 'royal'
                  ? '#191208'
                  : job.skin === 'cyber'
                    ? '#071422'
                    : '#08170f';
          g.fillRect(0, 0, cw, ch);
          if (job.mode === 'phantom') {
            const blink = (sec * 0.55) % 1;
            const ax = 42 + blink * 76;
            g.strokeStyle = 'rgba(130, 235, 255, 0.32)';
            g.lineWidth = 1.5;
            g.setLineDash([4, 4]);
            g.beginPath();
            g.moveTo(26, ch * 0.5);
            g.lineTo(134, ch * 0.5);
            g.stroke();
            g.setLineDash([]);
            drawDetailedAnt(g, 'phantom', ax, ch * 0.5 + Math.sin(sec * 3) * 3, 0, sec * 10, 0, 5.4, job.skin);
          } else {
            drawDetailedAnt(g, 'worker', 36, ch * 0.52, -0.15 + Math.sin(sec * 1.4) * 0.14, sec * 8, 0, 4.8, job.skin);
            drawDetailedAnt(g, 'warrior', 82, ch * 0.52, 0.08 + Math.cos(sec * 1.2) * 0.12, sec * 7, Math.sin(sec * 4) > 0.7 ? 1 : 0, 4.7, job.skin);
            drawDetailedAnt(g, 'queen', 128, ch * 0.52, -0.08 + Math.sin(sec * 0.9) * 0.1, sec * 4.5, 0, 4.2, job.skin);
          }
        }
      }
      this.shopPreviewRafId = requestAnimationFrame(renderPreviews);
    };
    this.shopPreviewRafId = requestAnimationFrame(renderPreviews);
  }

  /** Altar of Blessings: Spend +1 ✨ Blessing per 100%-cleared map to permanently unlock new gameplay mechanics! */
  openBlessingsModal() {
    this.openModal(t('blessingsTitle'), 'blessings', this.engine.skillTree.state.unlockedBlessings.length);
    this.renderBlessingsContent();
  }

  private renderBlessingsContent() {
    const { skillTree } = this.engine;
    const pts = skillTree.state.blessingPoints;
    const unlocked = skillTree.state.unlockedBlessings;
    const cleared100 = skillTree.state.blessingClaimedLevels.length;

    this.modalTitleEl.textContent = t('blessingsTitle');
    this.modalBodyEl.innerHTML = '';

    const hero = document.createElement('div');
    hero.className = 'shop-balance-bar';
    hero.innerHTML = `
      <div class="shop-balance-top">
        <strong>${t('blessingsSummaryTitle', { n: pts })}</strong>
        <span class="shop-balance-pill">✨ ${unlocked.length}/${BLESSINGS.length} <small>(100%: ${cleared100}/${LEVELS.length})</small></span>
      </div>
      <div class="shop-balance-hint">${t('blessingsSummaryDesc')}</div>
    `;
    this.modalBodyEl.appendChild(hero);

    for (const b of BLESSINGS) {
      const owned = skillTree.hasBlessing(b.id);
      const card = document.createElement('div');
      card.className = `blessing-card${owned ? ' owned' : ''}`;
      card.style.setProperty('--bl-accent', b.accent);
      card.innerHTML = `
        <div class="blessing-icon-box">${renderPixelIcon(b.icon as PixelIconId)}</div>
        <div class="card-row-info" style="flex:1;min-width:0;">
          <div class="card-row-title">
            <span style="color:${owned ? b.accent : 'var(--text-main)'}">${escapeHtml(loc(b.name, b.nameEn))}</span>
          </div>
          <div class="card-row-desc">${escapeHtml(loc(b.description, b.descriptionEn))}</div>
          <div class="blessing-formula">${escapeHtml(loc(b.formulaRu, b.formulaEn))}</div>
        </div>
      `;

      const btn = document.createElement('button');
      if (owned) {
        btn.className = 'action-btn primary';
        btn.disabled = true;
        btn.textContent = t('blessingOwned');
      } else {
        btn.className = `action-btn${pts >= b.cost ? ' primary' : ''}`;
        btn.textContent = t('blessingUnlock', { cost: b.cost });
        btn.addEventListener('click', () => {
          if (skillTree.buyBlessing(b.id)) {
            this.engine.syncWorldUpgrades();
            this.engine.audio.playBlessingUnlock();
            this.showToast(t('toastBlessingUnlocked', { name: loc(b.name, b.nameEn) }));
            this.syncMenuSummary();
            this.sync();
            this.renderBlessingsContent();
          } else {
            this.showToast(t('toastNeedBlessing', { cost: b.cost }));
          }
        });
      }
      card.appendChild(btn);
      this.modalBodyEl.appendChild(card);
    }
  }

  /** Versioned Changelog Modal (Newest updates & key highlights at the top!) */
  openChangelogModal() {
    const en = getLang() === 'en';
    this.openModal(t('changelogTitle'));
    this.modalBodyEl.innerHTML = '';

    for (const entry of CHANGELOG) {
      const box = document.createElement('div');
      box.className = 'changelog-entry';
      const items = en ? entry.highlightsEn : entry.highlightsRu;
      box.innerHTML = `
        <div class="changelog-head">
          <span class="changelog-ver">${escapeHtml(entry.version)}</span>
          <span class="changelog-date">${escapeHtml(entry.date)}</span>
        </div>
        <div class="changelog-title">${escapeHtml(en ? entry.titleEn : entry.titleRu)}</div>
        <ul class="changelog-list">
          ${items.map((txt) => `<li>${escapeHtml(txt)}</li>`).join('')}
        </ul>
      `;
      this.modalBodyEl.appendChild(box);
    }
  }

  /** Full Game Showcase Modal (4 massive levels, more finds, Cosmic skin, one-time purchase forever + Boosty QR!) */
  openFullGameModal() {
    if (hideExternalLinks) return;
    this.openModal(t('fullGameModalTitle'));
    this.modalBodyEl.innerHTML = `
      <div class="full-game-modal">
        <div class="full-game-lead-pill">${t('fullGameLead')}</div>
        <ul class="full-game-feats">
          <li>${t('fullGameFeat1')}</li>
          <li>${t('fullGameFeat2')}</li>
          <li>${t('fullGameFeat3')}</li>
          <li>${t('fullGameFeat4')}</li>
        </ul>
        <div class="demo-qr-grid">
          <div class="demo-qr-card demo-qr-boosty">
            <div class="demo-qr-frame">${BOOSTY_QR_SVG}</div>
            <div class="demo-qr-title">${t('fullGameBtn')} • Boosty</div>
            <div class="demo-qr-hint">${t('demoQrBoostyHint')}</div>
            <a
              id="fg-link-boosty"
              href="${BOOSTY_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="demo-qr-btn boosty"
            >
              <span>boosty.to/graxstudio ↗</span>
            </a>
          </div>
          <div class="demo-qr-card demo-qr-tg">
            <div class="demo-qr-frame">${TELEGRAM_QR_SVG}</div>
            <div class="demo-qr-title">${t('demoQrTgTitle')}</div>
            <div class="demo-qr-hint">${t('demoQrTgHint')}</div>
            <a
              id="fg-link-tg"
              href="${TELEGRAM_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="demo-qr-btn tg"
            >
              <span>t.me/graxstudio ↗</span>
            </a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('fg-link-boosty')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_boosty');
      this.syncMenuSummary();
    });
    document.getElementById('fg-link-tg')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_telegram');
      this.syncMenuSummary();
    });
  }

  openCreditsModal() {
    this.openModal(t('creditsTitle'), 'credits');
    const tgBlock = hideExternalLinks
      ? ''
      : `<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:12px;">
          <a id="credits-boosty-link" data-external-link="boosty" href="${BOOSTY_URL}" target="_blank" rel="noopener noreferrer" class="boosty-link-btn" style="padding:8px 16px;font-size:13px;">
            <svg class="boosty-ico-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M13.4 2.2 6.8 13.1c-.9 1.5-.3 3.5 1.3 4.2l1.2.5-1.1 3.7c-.2.6.5 1.1 1 .7l7.9-6.6c1.2-1 1.4-2.8.4-4l-1.5-1.8 1.6-6.2c.2-.8-.8-1.3-1.3-.7l-2.9 3.6V2.5c0-.6-.7-.9-1-.3z" />
            </svg>
            <span>${t('fullGameBtn')}</span>
          </a>
          <a id="credits-tg-link" data-external-link="telegram" href="${TELEGRAM_URL}" target="_blank" rel="noopener noreferrer" class="tg-donate-btn" style="padding:8px 16px;font-size:13px;">
            <svg class="tg-ico-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M21.9 4.6c.3-1.2-.8-2.2-1.9-1.7L2.6 9.8c-1.2.5-1.1 2.2.1 2.6l4.4 1.4 1.7 5.3c.3 1 1.6 1.3 2.4.6l2.6-2.4 4.6 3.4c.9.7 2.2.2 2.4-.9L21.9 4.6zm-4.1 3.7-7.7 6.8-.5 3.1-1.2-3.9 9.4-6z" />
            </svg>
            <span>${t('creditsTgBtn')}</span>
          </a>
        </div>`;

    this.modalBodyEl.innerHTML = `
      <div class="credits-roll-box">
        <div class="credits-roll-inner">
          <div style="font-size:22px;font-weight:900;letter-spacing:4px;color:#7bffb3;">SUGAR ANTS</div>
          <div style="font-size:12px;color:var(--text-muted);">${t('creditsSub')}</div>
          <div style="margin-top:8px;font-size:11px;letter-spacing:2px;color:#ffe26a;">${t('creditsAuthorLbl')}</div>
          <div style="font-size:18px;font-weight:800;color:#ffffff;">GrAx</div>
          <div style="margin-top:8px;font-size:11px;letter-spacing:2px;color:#5ce8ff;">${t('creditsAudioLbl')}</div>
          <div style="font-size:13px;color:#d6ede0;">${t('creditsAudioVal')}</div>
          <div style="margin-top:8px;font-size:11px;letter-spacing:2px;color:#7dffb2;">${t('creditsTestersLbl')}</div>
          <div style="font-size:15px;font-weight:800;color:#b8ffdb;">${t('creditsTestersName')}</div>
          <div style="margin-top:8px;font-size:11px;letter-spacing:2px;color:#ff8ea0;">${t('creditsThanksLbl')}</div>
          <div style="font-size:14px;font-weight:700;color:#ffc2cb;">${t('creditsThanksName')}</div>
          <div style="font-size:12px;color:var(--text-muted);">${t('creditsThanksPlayers')}</div>
          <div style="margin-top:12px;font-size:11.5px;color:#8fb8a4;opacity:0.88;">${t('creditsInspired')}</div>
        </div>
        <button id="credits-secret-ant" class="credits-secret-ant" type="button" aria-label="Secret Ant" title="🐜">
          ${renderGuideAntSvg('worker', '#3ce87a')}
        </button>
      </div>
      <div class="credits-inspired-note">${t('creditsInspired')}</div>
      ${tgBlock}
    `;

    document.getElementById('credits-secret-ant')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.currentTarget as HTMLElement;
      btn.classList.add('caught');
      this.engine.audio.ensureStarted();
      this.engine.audio.playCrystal();
      this.engine.skillTree.unlockAchievement('credits_ant_click');
      window.setTimeout(() => btn.classList.remove('caught'), 500);
    });
    document.getElementById('credits-boosty-link')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_boosty');
      this.syncMenuSummary();
    });
    document.getElementById('credits-tg-link')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_telegram');
      this.syncMenuSummary();
    });
  }

  /* =========================================================
     CLASSIC MODE HUD SYNC
     ========================================================= */
  sync() {
    const { world, skillTree } = this.engine;
    const stats = world.stats;

    this.levelNameEl.textContent = loc(world.level.name, world.level.nameEn);
    const pendingMut = skillTree.state.pendingMutationPicks || 0;
    const hasPendingMut = pendingMut > 0 && skillTree.state.mutations.length < MUTATIONS.length;
    if (this.statMutCountEl) {
      this.statMutCountEl.textContent = hasPendingMut
        ? `${skillTree.state.mutations.length}+${pendingMut}`
        : String(skillTree.state.mutations.length);
    }
    this.hudCodexBadgeEl?.classList.toggle('hidden', !hasPendingMut);
    document.getElementById('btn-mutations')?.classList.toggle('mutations-available', hasPendingMut);
    this.statBlessingsCountEl.textContent = String(skillTree.state.blessingPoints);
    const hasBlessingsAvail =
      skillTree.state.blessingPoints > 0 && skillTree.state.unlockedBlessings.length < BLESSINGS.length;
    document.getElementById('btn-blessings')?.classList.toggle('blessings-available', hasBlessingsAvail);
    if (this.statArtifactsCountEl) {
      this.statArtifactsCountEl.textContent = `${skillTree.state.artifacts.length}/${SECRET_ARTIFACTS.length}`;
    }
    if (this.statAchCountEl) {
      this.statAchCountEl.textContent = `${skillTree.state.achievements.length}/${ACHIEVEMENTS.length}`;
    }
    this.statSpEl.textContent = String(skillTree.state.skillPoints);
    const spSec = Math.max(0, Math.ceil(this.engine.bonusSpTimerSec));
    this.statSpTimerEl.textContent = `${Math.floor(spSec / 60)}:${String(spSec % 60).padStart(2, '0')}`;

    const artPct = stats.mapCleared
      ? 100
      : stats.totalArt > 0
        ? Math.min(99, Math.floor((stats.revealedArt / stats.totalArt) * 100))
        : 0;
    const rawDigFrac = stats.totalBreakable > 0 ? (stats.dugBreakable / stats.totalBreakable) * 100 : 0;
    const digLabel = stats.mapCleared
      ? '100%'
      : rawDigFrac >= 99
        ? `${Math.min(99.4, Math.floor(rawDigFrac * 10) / 10).toFixed(1)}%`
        : `${Math.floor(rawDigFrac)}%`;

    this.statArtEl.textContent = `${artPct}%`;
    this.statDigEl.textContent = digLabel;
    if (this.digTooltipEl) {
      const remBlocks = Math.max(0, stats.totalBreakable - stats.dugBreakable);
      const en = getLang() === 'en';
      this.digTooltipEl.innerHTML = stats.mapCleared
        ? `<strong>100%</strong> • ${en ? 'All blocks excavated!' : 'Вся порода выкопана!'}`
        : `<div>${en ? 'Dug' : 'Выкопано'}: <strong>${formatNum(stats.dugBreakable)}</strong> / ${formatNum(stats.totalBreakable)}</div>
           <div class="dig-tt-rem">${en ? 'Remaining' : 'Осталось до 100%'}: ${formatNum(remBlocks)} ${en ? 'blocks' : 'бл.'}</div>
           <div style="opacity:0.8;margin-top:2px;">${en ? 'Artwork revealed' : 'Рисунок открыт'}: ${artPct}%</div>`;
    }

    if (stats.sugarFound) {
      this.sugarChipEl.classList.remove('sugar-searching');
      this.sugarChipEl.classList.add('sugar-found');
      this.statSugarEl.textContent = t('sugarFoundShort');
    } else {
      this.sugarChipEl.classList.add('sugar-searching');
      this.sugarChipEl.classList.remove('sugar-found');
      this.statSugarEl.textContent = t('sugarSearching');
    }

    const activeCh = skillTree.activeChallenge;
    this.challengeChipEl?.classList.toggle('hidden', !activeCh);
    if (activeCh && this.statChallengeTextEl) {
      if (this.engine.challengeTimeLeft !== null) {
        const sec = Math.max(0, Math.ceil(this.engine.challengeTimeLeft));
        const timeStr = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        this.statChallengeTextEl.textContent = `${loc(activeCh.name, activeCh.nameEn)} • ${timeStr}`;
        this.challengeChipEl.classList.toggle('urgent', sec <= 30);
      } else {
        this.statChallengeTextEl.textContent = loc(activeCh.name, activeCh.nameEn);
        this.challengeChipEl.classList.remove('urgent');
      }
    }
    const activeDoc =
      !activeCh && skillTree.areDoctrinesUnlocked()
        ? skillTree.state.settings.selectedDoctrine || 'balanced'
        : 'balanced';
    this.doctrineChipEl?.classList.toggle('hidden', activeDoc === 'balanced');
    if (activeDoc !== 'balanced' && this.statDoctrineTextEl) {
      const dDef = getDoctrineDef(activeDoc);
      const docName = loc(dDef.name, dDef.nameEn);
      this.statDoctrineTextEl.textContent = docName;
      this.doctrineChipEl.style.setProperty('--doc-accent', dDef.accent);
      if (this.doctrineTooltipEl) {
        const prosText = loc(dDef.pros, dDef.prosEn);
        const consText = loc(dDef.cons, dDef.consEn);
        const ttKey = `${dDef.id}:${getLang()}`;
        if (this.doctrineTooltipEl.dataset.key !== ttKey) {
          this.doctrineTooltipEl.dataset.key = ttKey;
          this.doctrineTooltipEl.innerHTML = `
            <div class="doc-tt-head">${escapeHtml(docName)}</div>
            <div class="doc-tt-pros">▲ ${escapeHtml(prosText)}</div>
            <div class="doc-tt-cons">▼ ${escapeHtml(consText)}</div>
          `;
        }
      }
    }
    this.btnOverviewEl?.classList.toggle('active', this.engine.overviewActive);

    const rushSec = Math.ceil(this.engine.sugarRushTimer);
    this.rushChipEl.classList.toggle('hidden', rushSec <= 0);
    if (rushSec > 0) this.statRushEl.textContent = `${rushSec}${t('secShort')}`;

    const colStats = skillTree.getColonyStats();
    const toolsLocked = Boolean(activeCh?.modifiers.disableTools);
    const autoDisabledByDoctrine = Boolean(colStats.doctrineDisableAuto);
    const beaconDisabledByDoctrine = Boolean(colStats.doctrineDisableBeacon);
    this.btnAutoSummonEl.parentElement?.classList.toggle('hidden', toolsLocked || autoDisabledByDoctrine);
    this.btnBeaconEl.classList.toggle('hidden', toolsLocked || beaconDisabledByDoctrine);

    const autoOn = skillTree.state.settings.autoSummon && !autoDisabledByDoctrine;
    const autoMode = skillTree.state.settings.autoSummonMode || 'smart';
    const modeShort =
      autoMode === 'cleanup'
        ? t('autoModeCleanup')
        : autoMode === 'cursor'
          ? t('autoModeCursor')
          : autoMode === 'beacon'
            ? t('autoModeBeacon')
            : autoMode === 'nest'
              ? t('autoModeNest')
              : t('autoModeSmart');
    this.btnAutoSummonEl.classList.toggle('auto-on', autoOn);
    this.btnAutoConfigEl.classList.toggle('active', this.autoPopoverOpen);
    this.autoFabStatusEl.textContent = autoOn ? modeShort : t('setOff');

    // Left-side Pheromone Beacon button (30s active duration -> cooldown!) with vertical charge fill
    const beaconActive = Boolean(this.engine.beacon && this.engine.beacon.timeLeft > 0);
    const beaconCd = !beaconActive && this.engine.beaconCooldown > 0;
    this.btnBeaconEl.classList.toggle('beacon-active', this.engine.beaconMode);
    this.btnBeaconEl.classList.toggle('beacon-set', beaconActive && !this.engine.beaconMode);
    this.btnBeaconEl.classList.toggle('beacon-cooldown', beaconCd && !this.engine.beaconMode);
    if (this.engine.beaconMode) {
      this.beaconFabStatusEl.textContent = t('beaconAim');
      this.btnBeaconEl.style.setProperty('--cd-pct', '1');
    } else if (beaconActive && this.engine.beacon) {
      this.beaconFabStatusEl.textContent = `${Math.ceil(this.engine.beacon.timeLeft)}${t('secShort')}`;
      this.btnBeaconEl.style.setProperty('--cd-pct', String(Math.max(0.05, this.engine.beacon.timeLeft / Math.max(1, this.engine.beacon.maxDuration))));
    } else if (beaconCd) {
      const sec = Math.ceil(this.engine.beaconCooldown);
      this.beaconFabStatusEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      this.btnBeaconEl.style.setProperty('--cd-pct', String(Math.max(0, Math.min(1, 1 - this.engine.beaconCooldown / Math.max(1, colStats.beaconCooldownSec)))));
    } else {
      this.beaconFabStatusEl.textContent = t('ready');
      this.btnBeaconEl.style.setProperty('--cd-pct', '1');
    }

    // Left-side Crush All Ants button (1 min cooldown!) with vertical charge fill
    const crushCd = this.engine.crushCooldown > 0;
    const hasAnts = this.engine.ants.ants.length > 0;
    this.btnCrushAntsEl.classList.toggle('beacon-cooldown', crushCd);
    this.btnCrushAntsEl.classList.toggle('crush-ready', !crushCd && hasAnts);
    if (crushCd) {
      const sec = Math.ceil(this.engine.crushCooldown);
      this.crushFabStatusEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      this.btnCrushAntsEl.style.setProperty('--cd-pct', String(Math.max(0, Math.min(1, 1 - this.engine.crushCooldown / 60))));
    } else {
      this.crushFabStatusEl.textContent = t('ready');
      this.btnCrushAntsEl.style.setProperty('--cd-pct', '1');
    }

    // Left-side Colony Overdrive Pulse button (visible when Blessing is unlocked!) with vertical charge fill
    const hasOverdrive = skillTree.hasBlessing('blessing_overdrive_pulse');
    this.btnOverdriveEl.classList.toggle('hidden', !hasOverdrive);
    if (hasOverdrive) {
      const odActive = this.engine.overdriveTimer > 0;
      const odCd = !odActive && this.engine.overdriveCooldown > 0;
      this.btnOverdriveEl.classList.toggle('overdrive-active', odActive);
      this.btnOverdriveEl.classList.toggle('beacon-cooldown', odCd);
      if (odActive) {
        this.overdriveFabStatusEl.textContent = `${Math.ceil(this.engine.overdriveTimer)}${t('secShort')}`;
        this.btnOverdriveEl.style.setProperty('--cd-pct', String(Math.max(0.05, this.engine.overdriveTimer / 10)));
      } else if (odCd) {
        const sec = Math.ceil(this.engine.overdriveCooldown);
        this.overdriveFabStatusEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        this.btnOverdriveEl.style.setProperty('--cd-pct', String(Math.max(0, Math.min(1, 1 - this.engine.overdriveCooldown / 90))));
      } else {
        this.overdriveFabStatusEl.textContent = t('ready');
        this.btnOverdriveEl.style.setProperty('--cd-pct', '1');
      }
    }

    this.upgradeBadgeEl.classList.toggle('hidden', !skillTree.hasAffordableNode());

    // New-player Beacon hint: if a new player digs >= 10% (or plays 75s) without ever using Beacon, pulse & hint ONCE!
    if (
      this.mode === 'classic' &&
      !this.beaconHintShownThisSession &&
      this.isNewPlayer() &&
      localStorage.getItem(HINT_BEACON_KEY) !== '1' &&
      !beaconActive &&
      !beaconCd &&
      (rawDigFrac >= 10 || this.engine.runElapsedSec >= 75)
    ) {
      this.beaconHintShownThisSession = true;
      this.btnBeaconEl.classList.add('hint-glow-beacon');
      this.showToast(t('hintBeaconUnused'));
    }

    this.renderAntBar();
    if (this.mode === 'menu') {
      this.syncMenuSummary();
    }

    if (this.skillTreeOpen && this.mode === 'classic' && this.lastRenderedSp !== skillTree.state.skillPoints) {
      this.renderSkillTree(false);
    }
  }

  private renderAntBar() {
    const { skillTree, selectedAnt, ants } = this.engine;
    const colStats = skillTree.getColonyStats();
    const visibleAnts = PLAYABLE_ANTS.filter((id) => id !== 'phantom' || skillTree.state.secretAntUnlocked);

    // Build the ant dock buttons ONCE (or when Secret Phase Ant unlocks!) and update text/classes in place!
    if (this.antBarButtons.size !== visibleAnts.length) {
      this.antBarEl.innerHTML = '';
      this.antBarButtons.clear();
      for (const id of visibleAnts) {
        const cfg = ANT_TYPES[id];
        const btn = document.createElement('button');
        btn.className = 'ant-btn';
        btn.style.setProperty('--ant-color', cfg.color);
        const iconType: SkillIcon = id === 'queen' ? 'queen' : id === 'compass' ? 'compass' : id === 'phantom' ? 'phase' : 'ant';
        btn.innerHTML = `
          <span class="ant-key">${cfg.hotkey}</span>
          <span class="ant-evo-pip" aria-hidden="true">✦</span>
          <span class="ant-icon-svg" style="color:${cfg.color}">${renderSkillSvg(iconType)}</span>
          <span class="ant-name"></span>
          <span class="ant-count"></span>
          <div class="ant-build-tooltip" role="tooltip"></div>
        `;
        btn.addEventListener('pointerdown', (ev) => {
          if (ev.pointerType === 'touch' || ev.pointerType === 'pen') {
            this.touchSkillMode = true;
            this.engine.markTouchInput();
          }
        });
        btn.addEventListener('click', () => {
          if (this.engine.skillTree.isAntUnlocked(id)) {
            this.engine.selectAnt(id, this.engine.isTouchControlMode() || this.isTouchSkillInteraction());
          } else {
            this.openSkillTree();
          }
        });
        this.antBarEl.appendChild(btn);
        this.antBarButtons.set(id, {
          btn,
          nameEl: btn.querySelector('.ant-name') as HTMLElement,
          countEl: btn.querySelector('.ant-count') as HTMLElement,
          tooltipEl: btn.querySelector('.ant-build-tooltip') as HTMLElement
        });
      }
    }

    for (const id of visibleAnts) {
      const entry = this.antBarButtons.get(id)!;
      const cfg = ANT_TYPES[id];
      const unlocked = skillTree.isAntUnlocked(id);
      const activeCount = ants.countPlayerByType(id);
      const queenBonus = ants.countQueenBornByType(id);
      const maxCount = ants.getMaxActive(id, colStats);

      let subText = unlocked
        ? queenBonus > 0
          ? `${activeCount}/${maxCount} +${queenBonus}♛`
          : `${activeCount}/${maxCount}`
        : '—';
      let onCooldown = false;
      if (id === 'compass') {
        if (ants.compassCooldown > 0) {
          onCooldown = true;
          const sec = Math.ceil(ants.compassCooldown);
          subText = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        } else {
          subText = t('ready');
        }
      }

      const hasEvo =
        (id === 'worker' && (colStats.worker.evolved || Boolean(colStats.worker.riderEvolved))) ||
        (id === 'warrior' && (colStats.warrior.evolved || Boolean(colStats.warrior.seismicEvolved))) ||
        (id === 'scout' && (colStats.scout.evolved || Boolean(colStats.scout.plasmaEvolved))) ||
        (id === 'queen' && (colStats.queen.evolved || Boolean(colStats.queen.matriarchEvolved))) ||
        (id === 'phantom' && Boolean(colStats.phantom?.evolved || colStats.phantom?.riftEvolved));
      const nextClass = `ant-btn${selectedAnt === id ? ' active' : ''}${hasEvo ? ' has-evo' : ''}${!unlocked || onCooldown ? ' locked' : ''}`;
      if (entry.btn.className !== nextClass) entry.btn.className = nextClass;

      const shortNm = loc(cfg.shortName, cfg.shortNameEn);
      const nextName = unlocked ? shortNm : `🔒 ${shortNm}`;
      if (entry.nameEl.textContent !== nextName) entry.nameEl.textContent = nextName;
      if (entry.countEl.textContent !== subText) entry.countEl.textContent = subText;

      // One-click / hover Quick Build Inspector right above the ant slot!
      const enTt = getLang() === 'en';
      let evoName = '';
      let dmgVal = Math.max(1, Math.round(cfg.baseDamage * colStats.globalDmgMult));
      let spdMult = colStats.globalSpeedMult;
      let lifeVal = Math.round(cfg.baseLifespan * colStats.globalLifeMult);
      if (id === 'worker') {
        dmgVal = Math.max(1, Math.round((cfg.baseDamage + colStats.worker.dmgBonus) * (colStats.worker.dmgMult || 1) * colStats.globalDmgMult));
        spdMult = colStats.worker.speedMult;
        lifeVal = Math.round(cfg.baseLifespan * colStats.worker.lifeMult * colStats.globalLifeMult);
        if (colStats.worker.riderEvolved) evoName = enTt ? 'Ant Rider' : 'Муравей-наездник';
        else if (colStats.worker.evolved) evoName = enTt ? 'Titan Worker' : 'Титан-труженик';
      } else if (id === 'warrior') {
        dmgVal = Math.max(1, Math.round((cfg.baseDamage + colStats.warrior.dmgBonus) * (colStats.warrior.dmgMult || 1) * colStats.globalDmgMult));
        spdMult = colStats.warrior.speedMult;
        lifeVal = Math.round(cfg.baseLifespan * colStats.globalLifeMult);
        if (colStats.warrior.seismicEvolved) evoName = enTt ? 'Seismic Hammer' : 'Сейсмический молот';
        else if (colStats.warrior.evolved) evoName = enTt ? 'Wall-Splitter' : 'Расщепляющий таран';
      } else if (id === 'scout') {
        dmgVal = Math.max(1, Math.round((cfg.baseDamage + colStats.scout.dmgBonus) * (colStats.scout.dmgMult || 1) * colStats.globalDmgMult));
        spdMult = colStats.scout.speedMult;
        lifeVal = Math.round(cfg.baseLifespan * colStats.scout.lifeMult * colStats.globalLifeMult);
        if (colStats.scout.plasmaEvolved) evoName = enTt ? 'Plasma Ricochet' : 'Плазменный рикошет';
        else if (colStats.scout.evolved) evoName = enTt ? 'Acid Volley' : 'Кислотный залп';
      } else if (id === 'queen') {
        dmgVal = Math.max(1, Math.round((cfg.baseDamage + colStats.queen.broodDmgBonus) * colStats.globalDmgMult));
        lifeVal = Math.round(cfg.baseLifespan * colStats.queen.broodLifeMult * colStats.globalLifeMult);
        if (colStats.queen.matriarchEvolved) evoName = enTt ? 'Brood Matriarch' : 'Матриарх-титан';
        else if (colStats.queen.evolved) evoName = enTt ? 'Swarm Empress' : 'Императрица роя';
      } else if (id === 'phantom') {
        dmgVal = Math.max(1, Math.round((cfg.baseDamage + (colStats.phantom?.dmgBonus || 0)) * (colStats.phantom?.dmgMult || 1) * colStats.globalDmgMult));
        spdMult = colStats.phantom?.speedMult || colStats.globalSpeedMult;
        lifeVal = Math.round(cfg.baseLifespan * colStats.globalLifeMult);
        if (colStats.phantom?.riftEvolved) evoName = enTt ? 'Singularity Rift' : 'Разлом сингулярности';
        else if (colStats.phantom?.evolved) evoName = enTt ? 'Quantum Sparks' : 'Квантовые искры';
      }
      const activeMuts = skillTree.state.mutations.length;
      const ttKey = `${id}:${unlocked}:${dmgVal}:${Math.round(spdMult * 100)}:${lifeVal}:${evoName}:${activeMuts}:${getLang()}`;
      if (entry.tooltipEl.dataset.key !== ttKey) {
        entry.tooltipEl.dataset.key = ttKey;
        const fullNm = loc(cfg.name, cfg.nameEn);
        if (!unlocked) {
          entry.tooltipEl.innerHTML = `<div class="abt-title">${escapeHtml(fullNm)}</div><div class="abt-stats">${enTt ? 'Unlock in Skill Tree (Tab)' : 'Откройте в Древе навыков (Tab)'}</div>`;
        } else {
          entry.tooltipEl.innerHTML = `
            <div class="abt-title">${escapeHtml(fullNm)}</div>
            <div class="abt-stats">
              <span>⚔ ${dmgVal}</span>
              <span>⚡ ×${spdMult.toFixed(2)}</span>
              <span>⏳ ${lifeVal}${t('secShort')}</span>
            </div>
            ${evoName ? `<div class="abt-evo">✦ ${escapeHtml(evoName)}</div>` : ''}
            ${activeMuts > 0 ? `<div class="abt-mut">${enTt ? `Mutations active: ${activeMuts}` : `Мутаций колонии: ${activeMuts}`}</div>` : ''}
          `;
        }
      }
    }
  }

  /** Live Hovered Rock Strength Inspector: updates cleanly on mouse move, hidden over fog of war! */
  private bindRockInspector() {
    this.gameCanvasEl.addEventListener('pointermove', (e) => {
      if (this.mode !== 'classic' || !this.rockInspectorEl) return;
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        this.rockInspectorEl.classList.add('hidden');
        return;
      }
      const now = performance.now();
      if (now - this.rockInspLastMs < 65) return;
      this.rockInspLastMs = now;
      this.updateRockInspector();
    });
    this.gameCanvasEl.addEventListener('pointerleave', () => {
      this.rockInspectorEl?.classList.add('hidden');
    });
  }

  private updateRockInspector() {
    if (!this.rockInspectorEl || !this.rockInspDotEl || !this.rockInspNameEl || !this.rockInspHpEl || !this.rockInspFillEl) {
      return;
    }
    const info = this.engine.getHoveredRockInfo();
    if (!info) {
      this.rockInspectorEl.classList.add('hidden');
      return;
    }
    const en = getLang() === 'en';
    const pal = this.engine.world.level.palette;
    const toCss = (rgb: [number, number, number]) => `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    let name = en ? 'Soil' : 'Почва';
    let color = toCss(pal.softRgb);
    let indestructible = false;
    switch (info.cell) {
      case CellType.SoftSoil:
        name = en ? 'Soft Soil' : 'Мягкая почва';
        color = toCss(pal.softRgb);
        break;
      case CellType.Clay:
        name = en ? 'Clay' : 'Глина';
        color = toCss(pal.clayRgb);
        break;
      case CellType.Stone:
        name = en ? 'Granite' : 'Гранит';
        color = toCss(pal.stoneRgb);
        break;
      case CellType.Obsidian:
        name = en ? 'Obsidian' : 'Обсидиан';
        color = toCss(pal.obsidianRgb);
        break;
      case CellType.QuartzVein:
        name = en ? 'Quartz Vein' : 'Кварцевая жила';
        color = '#9ef2ff';
        break;
      case CellType.CrackedBasalt:
        name = en ? 'Cracked Basalt' : 'Треснувший базальт';
        color = '#8a94a8';
        break;
      case CellType.MagmaObsidian:
        name = en ? 'Magma Obsidian' : 'Магматический обсидиан';
        color = '#ff7b3b';
        break;
      case CellType.SkillCrystal:
        name = en ? 'Skill Crystal' : 'Кристалл навыков';
        color = '#5ce8ff';
        break;
      case CellType.ExplosiveSpore:
        name = en ? 'Explosive Spore' : 'Взрывная спора';
        color = '#ff8642';
        break;
      case CellType.SugarDust:
        name = en ? 'Sugar Dust' : 'Сахарная пыль';
        color = '#ffe066';
        break;
      case CellType.AncientCocoon:
        name = en ? 'Ancient Cocoon' : 'Древний кокон';
        color = '#c7a4ff';
        break;
      case CellType.EnergyGeode:
        name = en ? 'Energy Geode' : 'Энерго-жеода';
        color = '#c580ff';
        break;
      case CellType.GoldenVein:
        name = en ? 'Golden Vein' : 'Золотая жила';
        color = '#ffd54a';
        break;
      case CellType.EchoCrystal:
        name = en ? 'Echo Crystal' : 'Эхо-кристалл';
        color = '#52f2dc';
        break;
      case CellType.HiddenArt:
        name = en ? 'Artwork Relief' : 'Рельеф картины';
        color = toCss(pal.artGlowRgb);
        indestructible = true;
        break;
    }
    this.rockInspDotEl.style.background = color;
    this.rockInspNameEl.textContent = name;
    if (indestructible) {
      this.rockInspHpEl.textContent = en ? 'Solid' : 'Неразрушим';
      this.rockInspFillEl.style.width = '100%';
    } else {
      this.rockInspHpEl.textContent = `${info.hp}/${info.maxHp} HP`;
      const pct = Math.max(0, Math.min(100, (info.hp / Math.max(1, info.maxHp)) * 100));
      this.rockInspFillEl.style.width = `${pct.toFixed(0)}%`;
    }
    this.rockInspectorEl.classList.remove('hidden');
  }

  /* =========================================================
     ON-SCREEN SMART AUTO-SUMMON POPOVER
     ========================================================= */
  private toggleAutoPopover() {
    this.autoPopoverOpen = !this.autoPopoverOpen;
    this.autoPopoverEl.classList.toggle('hidden', !this.autoPopoverOpen);
    this.btnAutoConfigEl.classList.toggle('active', this.autoPopoverOpen);
    if (this.autoPopoverOpen) {
      this.renderAutoPopover();
    }
  }

  private closeAutoPopover() {
    if (!this.autoPopoverOpen) return;
    this.autoPopoverOpen = false;
    this.autoPopoverEl.classList.add('hidden');
    this.btnAutoConfigEl.classList.remove('active');
  }

  private renderAutoPopover() {
    const { skillTree } = this.engine;
    const s = skillTree.state.settings;
    const curMode: AutoSummonMode = s.autoSummonMode || 'smart';

    const modes: { id: AutoSummonMode; icon: PixelIconId; label: string; hint: string }[] = [
      { id: 'smart', icon: 'auto', label: t('autoModeSmart'), hint: t('autoModeSmartHint') },
      { id: 'cleanup', icon: 'cleanup', label: t('autoModeCleanup'), hint: t('autoModeCleanupHint') },
      { id: 'cursor', icon: 'cursor_tap', label: t('autoModeCursor'), hint: t('autoModeCursorHint') },
      { id: 'beacon', icon: 'beacon', label: t('autoModeBeacon'), hint: t('autoModeBeaconHint') },
      { id: 'nest', icon: 'center', label: t('autoModeNest'), hint: t('autoModeNestHint') }
    ];

    this.autoPopModesEl.innerHTML = '';
    for (const m of modes) {
      const btn = document.createElement('button');
      btn.className = `auto-mode-chip${curMode === m.id ? ' active' : ''}`;
      btn.dataset.mode = m.id;
      btn.innerHTML = `${renderPixelIcon(m.icon)}<span>${escapeHtml(m.label)}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        skillTree.updateSettings({ autoSummonMode: m.id, autoSummon: true });
        this.renderAutoPopover();
        this.sync();
      });
      this.autoPopModesEl.appendChild(btn);
    }

    const activeHint = modes.find((m) => m.id === curMode)?.hint || '';
    this.autoPopHintEl.textContent = activeHint;

    this.autoPopAntsEl.innerHTML = '';
    for (const id of PLAYABLE_ANTS) {
      if (id === 'phantom' && !skillTree.state.secretAntUnlocked) continue;
      const cfg = ANT_TYPES[id];
      const unlocked = skillTree.isAntUnlocked(id);
      const enabled = Boolean(s.autoSummonTypes[id]);
      const iconType: SkillIcon = id === 'queen' ? 'queen' : id === 'compass' ? 'compass' : id === 'phantom' ? 'phase' : 'ant';
      const chip = document.createElement('button');
      chip.className = `auto-ant-chip${enabled ? ' enabled' : ''}${unlocked ? '' : ' ant-locked'}`;
      chip.dataset.ant = id;
      chip.style.setProperty('--ant-color', cfg.color);
      chip.title = loc(cfg.name, cfg.nameEn);
      chip.innerHTML = `
        <span class="auto-ant-ico">${renderSkillSvg(iconType)}</span>
        <span class="auto-ant-name">${escapeHtml(loc(cfg.shortName, cfg.shortNameEn))}</span>
        <span class="auto-ant-state">${enabled ? '✓' : '—'}</span>
      `;
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextTypes = { ...skillTree.state.settings.autoSummonTypes, [id]: !enabled };
        skillTree.updateSettings({ autoSummonTypes: nextTypes });
        this.renderAutoPopover();
        this.sync();
      });
      this.autoPopAntsEl.appendChild(chip);
    }
  }

  /* =========================================================
     NEW-PLAYER CONTEXTUAL HINTS & NEST EASTER EGG
     ========================================================= */
  private isNewPlayer(): boolean {
    return this.engine.skillTree.state.completedLevels.length === 0;
  }

  /** After collecting the 1st Crystal (new players only), glow the Skills button until opened! */
  notifyCrystalCollected(_gainedSp: number) {
    if (!this.isNewPlayer()) return;
    try {
      if (localStorage.getItem(HINT_FIRST_CRYSTAL_KEY) === '1') return;
      localStorage.setItem(HINT_FIRST_CRYSTAL_KEY, '1');
    } catch {
      return;
    }
    document.getElementById('btn-upgrades')?.classList.add('hint-glow-skills');
    this.showToast(t('hintFirstCrystal'));
  }

  /** If a new player launches a Warrior via plain click/tap instead of drag-aiming, show a gentle tip (max 2 times!). */
  notifyWarriorDeployed(dragged: boolean) {
    if (!this.isNewPlayer()) return;
    try {
      const cur = localStorage.getItem(HINT_WARRIOR_DRAG_KEY);
      if (dragged) {
        localStorage.setItem(HINT_WARRIOR_DRAG_KEY, 'done');
        return;
      }
      if (cur === 'done') return;
      const shown = Number(cur || '0') || 0;
      if (shown >= 2) return;
      localStorage.setItem(HINT_WARRIOR_DRAG_KEY, String(shown + 1));
      this.showToast(t('hintWarriorDrag'));
    } catch {
      // Ignore storage errors
    }
  }

  /** Clear Beacon hint glow permanently once the player places a Beacon! */
  notifyBeaconUsed() {
    this.btnBeaconEl.classList.remove('hint-glow-beacon');
    try {
      localStorage.setItem(HINT_BEACON_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }

  /** Easter Egg #4 ("Поклон Гнезду"): Clicking 10× directly on the center of the Nest triggers golden Nest fireworks! */
  notifyNestClicked() {
    this.nestClickCount++;
    if (this.nestClickCount >= 10) {
      this.nestClickCount = 0;
      this.engine.triggerNestFireworks();
      this.engine.audio.ensureStarted();
      this.engine.audio.playSecretChime();
      this.showToast(t('toastSecretNestBow'));
      this.engine.skillTree.unlockAchievement('secret_nest_bow');
      this.sync();
    }
  }

  /* =========================================================
     SHARED VISUAL SKILL TREE (WORKS IN BOTH CLASSIC & CO-OP!)
     ========================================================= */
  openSkillTree() {
    document.getElementById('btn-upgrades')?.classList.remove('hint-glow-skills');
    try {
      localStorage.setItem(HINT_FIRST_CRYSTAL_KEY, '1');
    } catch {
      // Ignore
    }
    this.closeModal();
    this.closeAutoPopover();
    this.skillTreeOpen = true;
    if (this.mode === 'classic') {
      this.engine.paused = true;
      notifyYandexGameplayStop();
    } else if (this.mode === 'mp') {
      this.mp.renderPaused = true;
    }
    this.lastBoughtNodeId = null;
    this.stOverlayEl.classList.remove('hidden');
    this.skillTreeBackdrop.start();
    // Skip staggered 45-node entry animation on mobile for instant 0ms open!
    this.renderSkillTree(!isTouchPrimaryDevice());
    requestAnimationFrame(() => this.fitSkillTreeCanvas());
  }

  /** Renders Ref-2 style segmented retro digit tiles (e.g. [0][0][1][2]) for available Skill Points */
  private renderSpDigits(sp: number) {
    const str = String(Math.max(0, Math.floor(sp))).padStart(5, '0');
    const firstNonZero = str.search(/[1-9]/);
    let html = '';
    for (let i = 0; i < str.length; i++) {
      const dim = firstNonZero === -1 ? i < str.length - 1 : i < firstNonZero;
      html += `<span class="st-digit${dim ? ' dim' : ''}">${str[i]}</span>`;
    }
    this.stPointsDigitsEl.innerHTML = html;
  }

  /** Dynamically fits the 512x512 skill tree canvas cleanly inside the live viewport! */
  private fitSkillTreeCanvas() {
    const vp = this.stCanvasWrapEl.parentElement;
    if (!vp) return;
    const availW = Math.max(200, vp.clientWidth - 12);
    const availH = Math.max(200, vp.clientHeight - 16);
    const scale = Math.max(0.42, Math.min(1, availW / ST_CANVAS_SIZE, availH / ST_CANVAS_SIZE));
    this.stCanvasWrapEl.style.setProperty('--st-scale', scale.toFixed(3));
    this.stLinksEl.setAttribute('viewBox', `0 0 ${ST_CANVAS_SIZE} ${ST_CANVAS_SIZE}`);
  }

  /** Bulletproof touch / Android APK WebView / mobile-web detection so tapping a skill ALWAYS lets you read it first! */
  private isTouchSkillInteraction(pointerType?: string): boolean {
    if (this.touchSkillMode) return true;
    if (pointerType === 'touch' || pointerType === 'pen') return true;
    return isTouchPrimaryDevice();
  }

  closeSkillTree() {
    this.skillTreeOpen = false;
    this.skillTreeBackdrop.stop();
    if (this.mode === 'classic') {
      this.engine.paused = false;
      notifyYandexGameplayStart();
    } else if (this.mode === 'mp') {
      this.mp.renderPaused = false;
    }
    this.stOverlayEl.classList.add('hidden');
    if (this.mode === 'classic') this.sync();
    if (this.mode === 'mp') this.syncMpHud();
  }

  private getSkillAdapter() {
    if (this.mode === 'mp') {
      return {
        sp: this.mp.state.localSp,
        getRank: (id: string) => this.mp.getSkillRank(id),
        isVisible: (n: SkillNodeDef) => this.mp.isSkillVisible(n),
        isLevelUnlocked: (_n: SkillNodeDef) => true,
        isSecretLocked: (_n: SkillNodeDef) => false,
        isExcluded: (_n: SkillNodeDef) => false,
        getCost: (n: SkillNodeDef) => this.mp.getSkillCost(n),
        canBuy: (n: SkillNodeDef) => this.mp.canBuySkill(n),
        buy: (id: string) => this.mp.buySkill(id)
      };
    }
    const st = this.engine.skillTree;
    return {
      sp: st.state.skillPoints,
      getRank: (id: string) => st.getRank(id),
      isVisible: (n: SkillNodeDef) => st.isNodeVisible(n),
      isLevelUnlocked: (n: SkillNodeDef) => st.isNodeLevelUnlocked(n),
      isSecretLocked: (n: SkillNodeDef) => st.isNodeSecretLocked(n),
      isExcluded: (n: SkillNodeDef) => st.isNodeExcluded(n),
      getCost: (n: SkillNodeDef) => st.getNodeCost(n),
      canBuy: (n: SkillNodeDef) => st.canBuyNode(n),
      buy: (id: string) => st.buyNode(id)
    };
  }

  private tryBuySkillNode(nodeId: string) {
    const adapter = this.getSkillAdapter();
    if (adapter.buy(nodeId)) {
      this.lastBoughtNodeId = nodeId;
      if (nodeId === 'warrior_unlock' || nodeId === 'scout_unlock' || nodeId === 'queen_unlock') {
        this.engine.audio.playAntUnlock();
      } else if (nodeId.includes('_evo')) {
        this.engine.audio.playEvolutionUnlock();
      } else {
        this.engine.audio.playUpgrade();
      }
      if (this.mode === 'classic') {
        if (!this.engine.isTouchControlMode() && !this.isTouchSkillInteraction()) {
          if (nodeId === 'warrior_unlock') this.engine.selectAnt('warrior');
          if (nodeId === 'scout_unlock') this.engine.selectAnt('scout');
          if (nodeId === 'queen_unlock') this.engine.selectAnt('queen');
        }
        this.engine.syncWorldUpgrades();
        this.sync();
      } else {
        this.syncMpHud();
      }
      this.renderSkillTree(false);
    }
  }

  private renderSkillTree(animateEnter = false) {
    const adapter = this.getSkillAdapter();
    this.lastRenderedSp = adapter.sp;
    this.stPointsNumEl.textContent = String(adapter.sp);
    this.renderSpDigits(adapter.sp);
    if (this.stBtnRespecEl) {
      const isClassic = this.mode === 'classic';
      this.stBtnRespecEl.classList.toggle('hidden', !isClassic);
      if (isClassic) {
        const used = this.engine.respecUsedThisMap;
        const spent = this.engine.skillTree.getSpentSpThisRun();
        this.stBtnRespecEl.disabled = used || spent <= 0;
        this.stBtnRespecEl.classList.toggle('used', used);
        this.stRespecLabelEl.textContent = used ? t('respecUsed') : t('respecBtn');
      }
    }

    const visibleNodes = SKILL_NODES.filter((n) => n.panel !== 'side' && adapter.isVisible(n));
    const sideNodes = SKILL_NODES.filter((n) => n.panel === 'side');
    const allDisplayed = [...visibleNodes, ...sideNodes];
    const visibleSet = new Set(visibleNodes.map((n) => n.id));
    if (!allDisplayed.some((n) => n.id === this.selectedNodeId)) this.selectedNodeId = 'worker_root';

    const layoutKey = `${this.mode}|${visibleNodes.map((n) => n.id).join(',')}|${sideNodes.map((n) => n.id).join(',')}`;
    const canReuseDom = layoutKey === this.stBuiltKey && !animateEnter && this.stNodeMap.size === allDisplayed.length;

    const computeNodeVisual = (node: SkillNodeDef, isSide: boolean) => {
      const rank = adapter.getRank(node.id);
      const isMaxed = rank >= node.maxRank;
      const secretLocked = isSide ? false : adapter.isSecretLocked(node);
      const levelUnlocked = adapter.isLevelUnlocked(node);
      const excluded = isSide ? false : adapter.isExcluded(node);
      const canBuy = adapter.canBuy(node);
      let stateClass = 'state-locked';
      if (isMaxed) stateClass = 'state-maxed';
      else if (excluded) stateClass = 'state-locked state-excluded';
      else if (secretLocked || !levelUnlocked) stateClass = 'state-locked state-level-locked';
      else if (canBuy) stateClass = 'state-available';
      else if (rank > 0) stateClass = 'state-owned';

      const basePrefix = isSide ? `st-node st-general-node shape-${node.shape}` : `st-node shape-${node.shape}`;
      const className = `${basePrefix} ${stateClass}${this.selectedNodeId === node.id ? ' selected' : ''}${this.lastBoughtNodeId === node.id ? ' just-bought' : ''}`;
      const lockedBadge = (secretLocked || !levelUnlocked) && rank === 0;
      return { rank, secretLocked, lockedBadge, className };
    };

    const buildNodeInnerHtml = (node: SkillNodeDef, rank: number, secretLocked: boolean, lockedBadge: boolean) => {
      const rankOrLock = lockedBadge
        ? '<span class="st-node-lock">🔒</span>'
        : node.maxRank > 1
          ? `<span class="st-node-rank">${rank}/${node.maxRank}</span>`
          : '';
      const iconHtml = secretLocked
        ? `<svg viewBox="0 0 28 28" fill="none"><text x="14" y="20" text-anchor="middle" fill="currentColor" font-size="18" font-weight="800" font-family="system-ui,sans-serif">?</text></svg>`
        : renderSkillSvg(node.icon);
      return `${iconHtml}${rankOrLock}`;
    };

    if (canReuseDom) {
      // Zero-teardown fast in-place update (<0.3ms on mobile when buying skills or receiving SP!)
      this.stNodesEl.classList.remove('st-entering');
      this.stGeneralNodesEl.classList.remove('st-entering');
      for (const link of this.stLinkLines) {
        const bothOwned = adapter.getRank(link.nodeId) > 0 && adapter.getRank(link.reqId) > 0;
        if (bothOwned !== link.owned) {
          link.owned = bothOwned;
          link.line.setAttribute('stroke', bothOwned ? link.branchColor : 'rgba(130, 122, 168, 0.34)');
          link.line.setAttribute('stroke-width', bothOwned ? '4' : '2.5');
          if (bothOwned) {
            link.line.classList.add('st-link-flow');
            link.line.removeAttribute('stroke-dasharray');
          } else {
            link.line.classList.remove('st-link-flow');
            link.line.setAttribute('stroke-dasharray', '5 4');
          }
        }
      }
      for (const node of sideNodes) {
        const entry = this.stNodeMap.get(node.id);
        if (!entry) continue;
        const v = computeNodeVisual(node, true);
        if (entry.className !== v.className) {
          entry.btn.className = v.className;
          entry.className = v.className;
        }
        if (entry.lockedBadge !== v.lockedBadge) {
          entry.lockedBadge = v.lockedBadge;
          entry.rank = v.rank;
          entry.btn.innerHTML = buildNodeInnerHtml(node, v.rank, false, v.lockedBadge);
        } else if (entry.rank !== v.rank) {
          entry.rank = v.rank;
          const badge = entry.btn.querySelector('.st-node-rank');
          if (badge) badge.textContent = `${v.rank}/${node.maxRank}`;
          else entry.btn.innerHTML = buildNodeInnerHtml(node, v.rank, false, v.lockedBadge);
        }
      }
      for (const node of visibleNodes) {
        const entry = this.stNodeMap.get(node.id);
        if (!entry) continue;
        const v = computeNodeVisual(node, false);
        if (entry.className !== v.className) {
          entry.btn.className = v.className;
          entry.className = v.className;
        }
        if (entry.secretLocked !== v.secretLocked || entry.lockedBadge !== v.lockedBadge) {
          entry.secretLocked = v.secretLocked;
          entry.lockedBadge = v.lockedBadge;
          entry.rank = v.rank;
          entry.btn.innerHTML = buildNodeInnerHtml(node, v.rank, v.secretLocked, v.lockedBadge);
        } else if (entry.rank !== v.rank) {
          entry.rank = v.rank;
          const badge = entry.btn.querySelector('.st-node-rank');
          if (badge) badge.textContent = `${v.rank}/${node.maxRank}`;
          else if (node.maxRank > 1) entry.btn.innerHTML = buildNodeInnerHtml(node, v.rank, v.secretLocked, v.lockedBadge);
        }
      }
      const sel = SKILL_NODES.find((n) => n.id === this.selectedNodeId) || visibleNodes[0];
      if (sel) this.updateInspector(sel);
      return;
    }

    // Full build via DocumentFragments (single batched DOM paint on first open or new branch unlock!)
    this.stBuiltKey = layoutKey;
    this.stNodeMap.clear();
    this.stLinkLines = [];
    this.stNodesEl.classList.toggle('st-entering', animateEnter);
    this.stGeneralNodesEl.classList.toggle('st-entering', animateEnter);
    this.stNodesEl.innerHTML = '';
    this.stLinksEl.innerHTML = '';
    this.stGeneralNodesEl.innerHTML = '';

    const clearSelectedHighlight = () => {
      for (const entry of this.stNodeMap.values()) {
        if (entry.btn.classList.contains('selected')) {
          entry.btn.classList.remove('selected');
          entry.className = entry.btn.className;
        }
      }
    };

    const bindNodeHandlers = (btn: HTMLButtonElement, node: SkillNodeDef) => {
      btn.addEventListener('pointerdown', (e) => {
        this.lastSkillPointerType = e.pointerType || 'mouse';
        if (e.pointerType === 'touch' || e.pointerType === 'pen') this.touchSkillMode = true;
      });
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && !this.isTouchSkillInteraction('mouse')) {
          this.selectedNodeId = node.id;
          this.updateInspector(node);
          clearSelectedHighlight();
          btn.classList.add('selected');
          const entry = this.stNodeMap.get(node.id);
          if (entry) entry.className = btn.className;
        }
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pType = (e as PointerEvent).pointerType || this.lastSkillPointerType;
        if (this.isTouchSkillInteraction(pType) || this.selectedNodeId !== node.id) {
          this.selectedNodeId = node.id;
          this.updateInspector(node);
          clearSelectedHighlight();
          btn.classList.add('selected');
          const entry = this.stNodeMap.get(node.id);
          if (entry) entry.className = btn.className;
          return;
        }
        const liveAdapter = this.getSkillAdapter();
        if (liveAdapter.canBuy(node)) {
          this.selectedNodeId = node.id;
          this.tryBuySkillNode(node.id);
        } else {
          this.selectedNodeId = node.id;
          this.updateInspector(node);
          clearSelectedHighlight();
          btn.classList.add('selected');
          const entry = this.stNodeMap.get(node.id);
          if (entry) entry.className = btn.className;
        }
      });
    };

    // Render General Colony Upgrades as matching glowing skill-tree cells (ячейки)!
    const genFrag = document.createDocumentFragment();
    sideNodes.forEach((node, idx) => {
      const colors = BRANCH_COLORS[node.branch];
      const v = computeNodeVisual(node, true);
      const btn = document.createElement('button');
      btn.className = v.className;
      btn.style.setProperty('--node-color', colors.main);
      btn.style.setProperty('--node-glow', colors.glow);
      btn.style.setProperty('--node-bg', colors.bg);
      btn.style.setProperty('--enter-delay', `${Math.min(200, idx * 28)}ms`);
      btn.dataset.nodeId = node.id;
      btn.title = loc(node.title, node.titleEn);
      btn.innerHTML = buildNodeInnerHtml(node, v.rank, false, v.lockedBadge);
      bindNodeHandlers(btn, node);
      this.stNodeMap.set(node.id, { btn, secretLocked: false, lockedBadge: v.lockedBadge, rank: v.rank, className: v.className });
      genFrag.appendChild(btn);
    });
    this.stGeneralNodesEl.appendChild(genFrag);

    const linksFrag = document.createDocumentFragment();
    for (const node of visibleNodes) {
      const x1 = ORIGIN_X + node.gx * NODE_STEP;
      const y1 = ORIGIN_Y + node.gy * NODE_STEP;
      const branchColor = BRANCH_COLORS[node.branch].main;
      for (const reqId of node.requires) {
        if (!visibleSet.has(reqId)) continue;
        const parent = SKILL_NODES.find((p) => p.id === reqId);
        if (!parent) continue;
        const x2 = ORIGIN_X + parent.gx * NODE_STEP;
        const y2 = ORIGIN_Y + parent.gy * NODE_STEP;
        const bothOwned = adapter.getRank(node.id) > 0 && adapter.getRank(parent.id) > 0;
        // Dark outer casing line so golden/branch veins look forged like Ref 2!
        const casing = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        casing.setAttribute('x1', String(x2));
        casing.setAttribute('y1', String(y2));
        casing.setAttribute('x2', String(x1));
        casing.setAttribute('y2', String(y1));
        casing.setAttribute('stroke', 'rgba(8, 7, 16, 0.88)');
        casing.setAttribute('stroke-width', '7');
        casing.setAttribute('stroke-linecap', 'round');
        linksFrag.appendChild(casing);

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(x2));
        line.setAttribute('y1', String(y2));
        line.setAttribute('x2', String(x1));
        line.setAttribute('y2', String(y1));
        line.setAttribute('stroke', bothOwned ? branchColor : 'rgba(130, 122, 168, 0.34)');
        line.setAttribute('stroke-width', bothOwned ? '4' : '2.5');
        line.setAttribute('stroke-linecap', 'round');
        if (bothOwned) line.classList.add('st-link-flow');
        else line.setAttribute('stroke-dasharray', '5 4');
        this.stLinkLines.push({ line, nodeId: node.id, reqId: parent.id, branchColor, owned: bothOwned });
        linksFrag.appendChild(line);
      }
    }
    this.stLinksEl.appendChild(linksFrag);

    const nodesFrag = document.createDocumentFragment();
    visibleNodes.forEach((node, idx) => {
      const colors = BRANCH_COLORS[node.branch];
      const v = computeNodeVisual(node, false);
      const el = document.createElement('button');
      el.className = v.className;
      el.style.left = `${ORIGIN_X + node.gx * NODE_STEP}px`;
      el.style.top = `${ORIGIN_Y + node.gy * NODE_STEP}px`;
      el.style.setProperty('--node-color', colors.main);
      el.style.setProperty('--node-glow', colors.glow);
      el.style.setProperty('--node-bg', colors.bg);
      el.style.setProperty('--enter-delay', `${Math.min(240, idx * 22)}ms`);
      el.dataset.nodeId = node.id;
      el.innerHTML = buildNodeInnerHtml(node, v.rank, v.secretLocked, v.lockedBadge);
      bindNodeHandlers(el, node);
      this.stNodeMap.set(node.id, { btn: el, secretLocked: v.secretLocked, lockedBadge: v.lockedBadge, rank: v.rank, className: v.className });
      nodesFrag.appendChild(el);
    });
    this.stNodesEl.appendChild(nodesFrag);

    this.fitSkillTreeCanvas();
    const sel = SKILL_NODES.find((n) => n.id === this.selectedNodeId) || visibleNodes[0];
    if (sel) this.updateInspector(sel);
  }

  private updateInspector(node: SkillNodeDef) {
    const adapter = this.getSkillAdapter();
    const rank = adapter.getRank(node.id);
    const isMaxed = rank >= node.maxRank;
    const secretLocked = adapter.isSecretLocked(node);
    const levelUnlocked = adapter.isLevelUnlocked(node);
    const excluded = adapter.isExcluded(node);
    const cost = adapter.getCost(node);
    const canBuy = adapter.canBuy(node);
    const colors = BRANCH_COLORS[node.branch];

    this.stTooltipEl.style.setProperty('--tt-color', colors.main);
    if (secretLocked && node.requiredClearLevelIndex !== undefined) {
      const reqLvl = LEVELS[node.requiredClearLevelIndex];
      const reqName = reqLvl ? loc(reqLvl.name, reqLvl.nameEn) : `#${node.requiredClearLevelIndex + 1}`;
      this.stTtCatEl.textContent = t('stSecretCat');
      this.stTtTitleEl.textContent = t('stSecretTitle');
      this.stTtDescEl.textContent = t('stSecretDesc', { n: node.requiredClearLevelIndex + 1, name: reqName });
      if (this.stTtTagsEl) this.stTtTagsEl.innerHTML = '';
      this.stTtCostEl.textContent = '🔒 ???';
      this.stTtCostEl.className = 'st-tt-cost locked-lvl';
      this.stTtBuyEl.classList.remove('hidden');
      this.stTtBuyEl.textContent = '🔒 ???';
      this.stTtBuyEl.disabled = true;
      return;
    }

    const title = loc(node.title, node.titleEn);
    this.stTtCatEl.textContent = loc(node.category, node.categoryEn);
    this.stTtTitleEl.textContent = node.maxRank > 1 ? `${title} (${rank}/${node.maxRank})` : title;
    this.stTtDescEl.textContent = loc(node.description, node.descriptionEn);
    if (this.stTtTagsEl) {
      const tags: string[] = [];
      if (node.requiredLevelIndex !== undefined) {
        tags.push(`<span class="st-tag${levelUnlocked ? ' ok' : ' lock'}">${escapeHtml(t('stNeedLevel', { n: node.requiredLevelIndex + 1 }))}</span>`);
      }
      if (node.exclusiveWith) {
        const sib = SKILL_NODES.find((s) => s.id === node.exclusiveWith);
        if (sib) {
          tags.push(`<span class="st-tag alt">${escapeHtml(t('stExcludesTag', { name: loc(sib.title, sib.titleEn) }))}</span>`);
        }
      }
      this.stTtTagsEl.innerHTML = tags.join('');
    }

    if (isMaxed) {
      this.stTtCostEl.textContent = t('stMaxed');
      this.stTtCostEl.className = 'st-tt-cost maxed';
      this.stTtBuyEl.classList.add('hidden');
    } else if (excluded) {
      this.stTtCostEl.textContent = t('stExcluded');
      this.stTtCostEl.className = 'st-tt-cost locked-lvl';
      this.stTtBuyEl.classList.remove('hidden');
      this.stTtBuyEl.textContent = `✕ ♦ ${cost}`;
      this.stTtBuyEl.disabled = true;
    } else if (!levelUnlocked && node.requiredLevelIndex !== undefined) {
      if (isDemoVersion && (node.id === 'queen_evo' || node.id === 'queen_evo_matriarch')) {
        this.stTtCostEl.textContent = t('demoQueenEvoLocked');
      } else {
        const reqLvl = LEVELS[node.requiredLevelIndex];
        const reqName = reqLvl ? loc(reqLvl.name, reqLvl.nameEn) : `#${node.requiredLevelIndex + 1}`;
        this.stTtCostEl.textContent = t('stNeedLevel', { n: node.requiredLevelIndex + 1, name: reqName });
      }
      this.stTtCostEl.className = 'st-tt-cost locked-lvl';
      this.stTtBuyEl.classList.remove('hidden');
      this.stTtBuyEl.textContent = `🔒 ♦ ${cost}`;
      this.stTtBuyEl.disabled = true;
    } else {
      this.stTtCostEl.textContent = `♦ ${cost}`;
      this.stTtCostEl.className = `st-tt-cost${canBuy ? ' affordable' : ''}`;
      this.stTtBuyEl.classList.remove('hidden');
      this.stTtBuyEl.textContent = rank === 0 ? t('stLearn') : t('stUpgrade');
      this.stTtBuyEl.disabled = !canBuy;
    }
  }

  /* =========================================================
     MODALS: LEVELS / SUGAR + MUTATIONS / MUTATIONS / SETTINGS
     ========================================================= */
  /** Opens the unified Sanctuary Codex modal with top navigation tabs across Guide, Finds, Mutations, Badges, Gallery, Stats & Credits! */
  openCodexModal(tab: 'guide' | 'artifacts' | 'mutations' | 'achievements' | 'gallery' | 'stats' | 'credits' = 'guide') {
    if (tab === 'guide') this.openGuideModal('ants');
    else if (tab === 'artifacts') this.openArtifactsModal();
    else if (tab === 'mutations') this.openMutationsModal();
    else if (tab === 'achievements') this.openAchievementsModal();
    else if (tab === 'gallery') this.openGalleryModal();
    else if (tab === 'stats') this.openStatsModal();
    else this.openCreditsModal();
    this.renderCodexNavBar(tab);
  }

  private renderCodexNavBar(active: 'guide' | 'artifacts' | 'mutations' | 'achievements' | 'gallery' | 'stats' | 'credits') {
    if (!this.codexNavBarEl) {
      this.codexNavBarEl = document.createElement('nav');
      this.codexNavBarEl.className = 'codex-nav-bar';
      this.modalCardEl.insertBefore(this.codexNavBarEl, this.modalBodyEl);
    }
    const en = getLang() === 'en';
    const { skillTree } = this.engine;
    const pendingMut = skillTree.state.pendingMutationPicks || 0;
    const hasPendingMut = pendingMut > 0 && skillTree.state.mutations.length < MUTATIONS.length;
    const tabs: { id: typeof active; label: string; icon: 'guide' | 'artifacts' | 'mutations' | 'achievements' | 'gallery' | 'stats' | 'credits'; badge?: string }[] = [
      { id: 'guide', label: en ? 'Guide' : 'Гайд', icon: 'guide' },
      { id: 'artifacts', label: en ? 'Finds' : 'Находки', icon: 'artifacts', badge: `${skillTree.state.artifacts.length}/${SECRET_ARTIFACTS.length}` },
      { id: 'mutations', label: en ? 'Mutations' : 'Мутации', icon: 'mutations', badge: hasPendingMut ? `+${pendingMut}` : String(skillTree.state.mutations.length) },
      { id: 'achievements', label: en ? 'Badges' : 'Ачивки', icon: 'achievements', badge: `${skillTree.state.achievements.length}/${ACHIEVEMENTS.length}` },
      { id: 'gallery', label: en ? 'Gallery' : 'Галерея', icon: 'gallery', badge: `${skillTree.getDiscoveredGalleryCount()}/${LEVELS.length}` },
      { id: 'stats', label: en ? 'Stats' : 'Статы', icon: 'stats' },
      { id: 'credits', label: en ? 'Credits' : 'Авторы', icon: 'credits' }
    ];
    this.codexNavBarEl.innerHTML = '';
    for (const tb of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `codex-tab${active === tb.id ? ' active' : ''}`;
      btn.innerHTML = `${renderPixelIcon(tb.icon)}<span>${tb.label}</span>${tb.badge ? `<span style="opacity:.72;font-size:10px;">${tb.badge}</span>` : ''}`;
      btn.addEventListener('click', () => this.openCodexModal(tb.id));
      this.codexNavBarEl.appendChild(btn);
    }
    this.codexNavBarEl.classList.remove('hidden');
  }

  private openModal(title: string, scene: SanctuarySceneId = 'default', metaCount = 0) {
    this.closeAutoPopover();
    if (this.mode === 'menu') this.menuBg.stop();
    this.codexNavBarEl?.classList.add('hidden');
    this.modalTitleEl.textContent = title;
    this.modalCardEl.dataset.scene = scene;
    this.modalSceneWrapEl.classList.remove('hidden');
    this.modalBackdropEl.classList.remove('hidden');
    this.modalSceneBanner.start(scene, metaCount);
  }

  closeModal() {
    this.codexNavBarEl?.classList.add('hidden');
    this.stopShopPreviewLoop();
    if (this.shopCompareSkin) {
      this.shopCompareSkin = null;
      this.menuBg.setSkin(this.engine.skillTree.state.settings.selectedSkin || 'classic');
    }
    if (this.timelapseCtrl) {
      this.timelapseCtrl.stop();
      this.timelapseCtrl = null;
    }
    this.modalSceneBanner.stop();
    this.lobbyBrowserOpen = false;
    this.stopLobbyBrowserRefresh();
    this.modalBackdropEl.classList.add('hidden');
    // Never leave the player stranded on a frozen ended Challenge screen or without the 100% reopen pill!
    if (this.mode === 'classic') {
      if (this.engine.skillTree.activeChallenge && this.engine.challengeEnded) {
        this.showMainMenu(true);
        return;
      }
      if (
        this.engine.world.stats.mapCleared &&
        this.epicClearBannerEl.classList.contains('hidden')
      ) {
        this.epicReopenBtnEl?.classList.remove('hidden');
      }
    }
    if (
      this.mode === 'menu' &&
      !this.mainMenuEl.classList.contains('hidden') &&
      this.splashOverlayEl.classList.contains('hidden') &&
      this.introOverlayEl.classList.contains('hidden')
    ) {
      this.menuBg.start();
    }
  }

  openTimelapseModal(level: LevelDefinition, data: SavedTimelapse, returnToGallery = false) {
    const en = getLang() === 'en';
    this.openModal(`${t('timelapseTitle')} — ${loc(level.name, level.nameEn)}`, 'gallery');
    this.modalBodyEl.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'timelapse-wrap';

    const cv = document.createElement('canvas');
    cv.className = 'timelapse-canvas';
    cv.width = 720;
    cv.height = 480;

    const controls = document.createElement('div');
    controls.className = 'timelapse-controls';

    const scrubber = document.createElement('input');
    scrubber.type = 'range';
    scrubber.min = '0';
    scrubber.max = '1000';
    scrubber.value = '0';
    scrubber.className = 'timelapse-scrubber';

    const status = document.createElement('div');
    status.className = 'timelapse-status';
    status.textContent = '0%';

    controls.appendChild(scrubber);
    controls.appendChild(status);

    const actions = document.createElement('div');
    actions.className = 'timelapse-actions';

    if (this.timelapseCtrl) this.timelapseCtrl.stop();
    let dragging = false;
    const ctrl = createTimelapsePlayer(cv, data, level, (tNorm, pct) => {
      if (!dragging) scrubber.value = String(Math.round(tNorm * 1000));
      status.textContent = `${pct}%`;
    });
    this.timelapseCtrl = ctrl;

    scrubber.addEventListener('pointerdown', () => { dragging = true; });
    scrubber.addEventListener('pointerup', () => { dragging = false; });
    scrubber.addEventListener('input', () => {
      ctrl.setProgress(Number(scrubber.value) / 1000);
    });

    const replayBtn = document.createElement('button');
    replayBtn.className = 'action-btn primary';
    replayBtn.textContent = t('timelapseReplay');
    replayBtn.addEventListener('click', () => ctrl.replay());
    actions.appendChild(replayBtn);

    let speed2x = false;
    const speedBtn = document.createElement('button');
    speedBtn.className = 'action-btn';
    speedBtn.textContent = '1×';
    speedBtn.addEventListener('click', () => {
      speed2x = !speed2x;
      ctrl.setSpeed(speed2x ? 2 : 1);
      speedBtn.textContent = speed2x ? '2×' : '1×';
    });
    actions.appendChild(speedBtn);

    const webmBtn = document.createElement('button');
    webmBtn.className = 'action-btn';
    webmBtn.textContent = en ? '⬇ Video (WebM)' : '⬇ Видео (WebM)';
    webmBtn.addEventListener('click', async () => {
      webmBtn.disabled = true;
      webmBtn.textContent = en ? 'Recording…' : 'Запись…';
      const ok = await ctrl.exportWebm(`sugar-ants-${level.id}-timelapse.webm`);
      webmBtn.disabled = false;
      webmBtn.textContent = en ? '⬇ Video (WebM)' : '⬇ Видео (WebM)';
      if (ok) {
        this.showToast(en ? 'Timelapse video saved!' : 'Видео таймлапса сохранено!');
      } else {
        this.showToast(en ? 'WebM export unavailable here' : 'Экспорт WebM недоступен');
      }
    });
    actions.appendChild(webmBtn);

    if (returnToGallery) {
      const backBtn = document.createElement('button');
      backBtn.className = 'action-btn';
      backBtn.textContent = t('galleryBack');
      backBtn.addEventListener('click', () => this.openGalleryModal());
      actions.appendChild(backBtn);
    }

    wrap.appendChild(cv);
    wrap.appendChild(controls);
    wrap.appendChild(actions);
    this.modalBodyEl.appendChild(wrap);
  }

  openChallengesModal() {
    const { skillTree } = this.engine;
    const done = skillTree.state.completedChallenges || [];
    this.openModal(`${t('challengesTitle')} (${done.length}/${CHALLENGES.length})`, 'levels');
    this.modalBodyEl.innerHTML = '';

    const list = document.createElement('div');
    list.className = 'challenges-list';

    for (const ch of CHALLENGES) {
      const cleared = done.includes(ch.id);
      const lvl = LEVELS.find((l) => l.id === ch.levelId) || LEVELS[0];
      const card = document.createElement('div');
      card.className = `challenge-card${cleared ? ' cleared' : ''}`;
      card.style.setProperty('--ch-accent', ch.accent);
      card.innerHTML = `
        <div class="challenge-icon">${renderPixelIcon(ch.icon as PixelIconId)}</div>
        <div class="challenge-info">
          <div class="challenge-head">
            <span class="challenge-name">${escapeHtml(loc(ch.name, ch.nameEn))}</span>
            <span class="challenge-map-tag">${escapeHtml(loc(lvl.name, lvl.nameEn))}</span>
          </div>
          <div class="challenge-rule">${escapeHtml(loc(ch.rule, ch.ruleEn))}</div>
        </div>
        <div class="challenge-right">
          <span class="challenge-reward${cleared ? ' done' : ''}">${cleared ? t('challengeDone') : `+${ch.reward} ${renderPixelIcon('sugar')}`}</span>
          <button class="action-btn primary">${t('btnPlay')}</button>
        </div>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        this.engine.audio.ensureStarted();
        this.engine.audio.playUiClick();
        this.closeModal();
        this.engine.startChallenge(ch);
        this.enterClassicGame();
        this.engine.playNestRevealBurst();
      });
      list.appendChild(card);
    }

    this.modalBodyEl.appendChild(list);
  }

  openChallengeResultModal(ch: ChallengeDef, won: boolean, firstTime: boolean, reward: number) {
    this.openModal(won ? t('challengeWinTitle') : t('challengeFailTitle'), won ? 'blessings' : 'default');
    this.modalBodyEl.innerHTML = '';

    const box = document.createElement('div');
    box.className = 'challenge-result-box';
    box.innerHTML = `
      <div class="challenge-result-icon" style="color:${ch.accent}">${renderPixelIcon(ch.icon as PixelIconId)}</div>
      <div class="challenge-result-title">${escapeHtml(loc(ch.name, ch.nameEn))}</div>
      <div class="challenge-result-meta">${won ? (firstTime ? `+${reward} ${t('shopBalance')}` : t('challengeDone')) : escapeHtml(loc(ch.rule, ch.ruleEn))}</div>
    `;

    const actions = document.createElement('div');
    actions.className = 'challenge-result-actions';

    const retryBtn = document.createElement('button');
    retryBtn.className = 'action-btn';
    retryBtn.textContent = t('challengeRetry');
    retryBtn.addEventListener('click', () => {
      this.closeModal();
      this.engine.startChallenge(ch);
      this.enterClassicGame();
    });

    const listBtn = document.createElement('button');
    listBtn.className = 'action-btn primary';
    listBtn.textContent = t('challengeListBtn');
    listBtn.addEventListener('click', () => {
      this.engine.exitChallengeAndRestore();
      this.showMainMenu(true);
      this.openChallengesModal();
    });

    const menuBtn = document.createElement('button');
    menuBtn.className = 'action-btn';
    menuBtn.textContent = t('demoToMenu');
    menuBtn.addEventListener('click', () => {
      this.closeModal();
      this.showMainMenu(true);
    });

    actions.appendChild(retryBtn);
    actions.appendChild(listBtn);
    actions.appendChild(menuBtn);
    box.appendChild(actions);
    this.modalBodyEl.appendChild(box);
    this.syncMenuSummary();
  }

  private launchLevelWithDoctrinePrompt(levelId: string) {
    const startMap = () => {
      this.engine.audio.ensureStarted();
      this.closeModal();
      this.engine.loadLevel(levelId, true);
      this.engine.paused = true;
      this.menuBg.stop();
      this.mainMenuEl.classList.add('hidden');
      this.playPreGameIntro(() => {
        this.enterClassicGame();
        this.engine.playNestRevealBurst();
      });
    };
    if (!this.engine.skillTree.areDoctrinesUnlocked()) {
      startMap();
      return;
    }
    const lvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.openPreMapDoctrineModal(loc(lvl.name, lvl.nameEn), startMap);
  }

  private launchRiftWithDoctrinePrompt(seed: number, floor: number) {
    const startRift = () => {
      this.engine.audio.ensureStarted();
      this.closeModal();
      this.engine.startProceduralRift(seed, floor);
      this.enterClassicGame();
      this.engine.playNestRevealBurst();
    };
    if (!this.engine.skillTree.areDoctrinesUnlocked()) {
      startRift();
      return;
    }
    const en = getLang() === 'en';
    const label = en ? `Abyssal Rift • Floor ${floor}` : `Разлом • Этаж ${floor}`;
    this.openPreMapDoctrineModal(label, startRift);
  }

  /** Pre-map Doctrine picker shown before every excavation once Doctrines unlock (after 3 completed maps). */
  private openPreMapDoctrineModal(mapLabel: string, onLaunch: () => void) {
    const en = getLang() === 'en';
    this.openModal(en ? `Doctrine — ${mapLabel}` : `Доктрина — ${mapLabel}`, 'levels');
    const renderPicker = () => {
      this.modalBodyEl.innerHTML = '';
      const curDoc = this.engine.skillTree.state.settings.selectedDoctrine || 'balanced';

      const lead = document.createElement('div');
      lead.className = 'card-row-desc';
      lead.style.marginBottom = '8px';
      lead.textContent = en
        ? 'Choose your colony doctrine for this run, or keep Balanced Standard:'
        : 'Выбери доктрину колонии на этот забег или оставь классический баланс:';
      this.modalBodyEl.appendChild(lead);

      const balBtn = document.createElement('button');
      balBtn.type = 'button';
      balBtn.className = `doctrine-balanced-btn${curDoc === 'balanced' ? ' selected' : ''}`;
      balBtn.innerHTML = `
        <strong>${escapeHtml(loc(BALANCED_DOCTRINE.name, BALANCED_DOCTRINE.nameEn))}${curDoc === 'balanced' ? ' ✓' : ''}</strong>
        <span>${escapeHtml(loc(BALANCED_DOCTRINE.pros, BALANCED_DOCTRINE.prosEn))}</span>
      `;
      balBtn.addEventListener('click', () => {
        this.engine.skillTree.updateSettings({ selectedDoctrine: 'balanced' });
        this.engine.audio.playUiClick();
        renderPicker();
      });
      this.modalBodyEl.appendChild(balBtn);

      const docGrid = document.createElement('div');
      docGrid.className = 'doctrine-grid';
      docGrid.style.margin = '10px 0 12px';
      for (const d of DOCTRINES) {
        const selected = curDoc === d.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `doctrine-card${selected ? ' selected' : ''}`;
        card.style.setProperty('--doc-accent', d.accent);
        const artCv = createDoctrineArtCanvas(d.id);
        artCv.className = 'doctrine-art-canvas';
        card.appendChild(artCv);
        const meta = document.createElement('div');
        meta.innerHTML = `
          <div class="doctrine-name">${escapeHtml(loc(d.name, d.nameEn))}${selected ? ' ✓' : ''}</div>
          <div class="doctrine-pros">${escapeHtml(loc(d.pros, d.prosEn))}</div>
          <div class="doctrine-cons">${escapeHtml(loc(d.cons, d.consEn))}</div>
        `;
        card.appendChild(meta);
        card.addEventListener('click', () => {
          this.engine.skillTree.updateSettings({ selectedDoctrine: selected ? 'balanced' : d.id });
          this.engine.audio.playUiClick();
          renderPicker();
        });
        docGrid.appendChild(card);
      }
      this.modalBodyEl.appendChild(docGrid);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.justifyContent = 'flex-end';
      actions.style.gap = '10px';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'action-btn';
      backBtn.textContent = en ? 'Cancel' : 'Отмена';
      backBtn.addEventListener('click', () => this.closeModal());
      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'action-btn primary';
      goBtn.textContent = en ? 'Start Excavation →' : 'Начать раскопки →';
      goBtn.addEventListener('click', () => onLaunch());
      actions.appendChild(backBtn);
      actions.appendChild(goBtn);
      this.modalBodyEl.appendChild(actions);
    };
    renderPicker();
  }

  openLevelsModal() {
    const en = getLang() === 'en';
    this.openModal(t('mapsTitle'), 'levels');
    this.modalBodyEl.innerHTML = '';
    const savedRun = this.engine.getSavedRunSummary();
    const completedCount = this.engine.skillTree.state.completedLevels.length;
    const doctrinesUnlocked = this.engine.skillTree.areDoctrinesUnlocked();

    // Handcrafted Pixel-Art Tarot Colony Doctrines (unlocked after completing 3 maps!)
    if (doctrinesUnlocked) {
      const curDoc = this.engine.skillTree.state.settings.selectedDoctrine || 'balanced';
      const docLabel = document.createElement('div');
      docLabel.className = 'settings-label';
      docLabel.style.marginTop = '0';
      docLabel.textContent = en
        ? 'Colony Doctrine — choose a playstyle before any map (click active to reset)'
        : 'Доктрина колонии — стиль игры перед картой (повторный клик сбрасывает)';
      this.modalBodyEl.appendChild(docLabel);

      const docGrid = document.createElement('div');
      docGrid.className = 'doctrine-grid';
      docGrid.style.marginBottom = '10px';
      for (const d of DOCTRINES) {
        const selected = curDoc === d.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `doctrine-card${selected ? ' selected' : ''}`;
        card.style.setProperty('--doc-accent', d.accent);
        const artCv = createDoctrineArtCanvas(d.id);
        artCv.className = 'doctrine-art-canvas';
        card.appendChild(artCv);
        const meta = document.createElement('div');
        meta.innerHTML = `
          <div class="doctrine-name">${escapeHtml(loc(d.name, d.nameEn))}${selected ? ' ✓' : ''}</div>
          <div class="doctrine-pros">${escapeHtml(loc(d.pros, d.prosEn))}</div>
          <div class="doctrine-cons">${escapeHtml(loc(d.cons, d.consEn))}</div>
        `;
        card.appendChild(meta);
        card.addEventListener('click', () => {
          const nextDoc: DoctrineId = selected ? 'balanced' : d.id;
          this.engine.skillTree.updateSettings({ selectedDoctrine: nextDoc });
          this.engine.audio.playUiClick();
          this.openLevelsModal();
        });
        docGrid.appendChild(card);
      }
      this.modalBodyEl.appendChild(docGrid);
    } else {
      const lockNote = document.createElement('div');
      lockNote.className = 'doctrine-locked-note';
      lockNote.innerHTML = `
        <span class="mbtn-ico-socket">${renderPixelIcon('blessing')}</span>
        <div>
          <strong>${en ? 'Colony Doctrines' : 'Доктрины колонии'} (${completedCount}/3)</strong>
          <span>${en ? 'Complete 3 campaign maps to unlock radical colony playstyles before each expedition.' : 'Пройдите 3 карты кампании, чтобы открыть особые стили игры перед каждой картой.'}</span>
        </div>
      `;
      this.modalBodyEl.appendChild(lockNote);
    }

    // Endless Procedural Rift Mode Banner (unlocks after completing Map 1 so new players focus on the campaign first!)
    if (!isDemoVersion) {
      const riftUnlocked = completedCount >= 1;
      const bestFloor = this.engine.skillTree.state.bestRiftFloor || 0;
      const floorBadge = bestFloor > 0
        ? `<span class="badge-done badge-gold" style="margin-left:6px;">${en ? `Best: Floor ${bestFloor}` : `Рекорд: Этаж ${bestFloor}`}</span>`
        : '';
      const riftCard = document.createElement('div');
      riftCard.className = `rift-banner-card${riftUnlocked ? '' : ' locked-row'}`;
      riftCard.innerHTML = `
        <div class="rift-banner-left">
          <span class="mbtn-ico-socket">${renderPixelIcon('rift')}</span>
          <div>
            <div class="rift-banner-title">${riftUnlocked ? '' : '🔒 '}${en ? 'Abyssal Rift — Endless Sculptural Mode' : 'Заброшенный Разлом — Бесконечный режим'}${floorBadge}</div>
            <div class="rift-banner-desc">${
              riftUnlocked
                ? en
                  ? '8 carved pixel monuments, hidden corner mini-relics (+2 ♦) & infinite depth floors'
                  : '8 монументов, тайные мини-реликвии по углам (+2 ♦) и бесконечные этажи'
                : en
                  ? 'Complete Map 1 (Find the Sugar) to unlock the Endless Rift.'
                  : 'Найдите Сахар на 1-й карте, чтобы открыть Бесконечный Разлом.'
            }</div>
          </div>
        </div>
        <button class="action-btn${riftUnlocked ? ' primary' : ''}" type="button"${riftUnlocked ? '' : ' disabled'}>${riftUnlocked ? t('btnPlay') : t('btnLocked')}</button>
      `;
      if (riftUnlocked) {
        riftCard.querySelector('button')!.addEventListener('click', () => {
          this.engine.audio.ensureStarted();
          this.engine.audio.playUiClick();
          this.launchRiftWithDoctrinePrompt(Math.floor(1000 + Math.random() * 8999), 1);
        });
      }
      this.modalBodyEl.appendChild(riftCard);
    }

    const MAP_TEASERS_RU = [
      '✦ Старт: Тайники кристаллов и взрывные споры • За сахар: Титан-труженик, Лавка и Разлом',
      '✦ Увеличенная карта и звёздная палитра • За сахар: Муравей-наездник',
      '✦ Новая порода «Кварцевая жила» • За сахар: Расщепляющий таран Воина и Доктрины',
      '✦ Спящие подземные паразиты (3) • За сахар: Кислотный залп Разведчика',
      '✦ Больше паразитов (4) и находки на сокращение КД • За сахар: Эволюции Матки',
      '✦ Новая порода «Треснувший базальт» и паразиты (5) • За сахар: Сейсмический молот Воина',
      '✦ Усиленная порода (×1.5 HP) и паразиты (6) • За сахар: Плазменный рикошет Разведчика',
      '✦ Новая порода «Магматический обсидиан» (×1.5 HP) • За сахар: Мега-карта ×5 и Форпосты',
      '✦ ×5 Мега-карта • 4 Подземных форпоста (Казарма / Синтезатор / Ускоритель)',
      '✦ Финальная ×5 Мега-карта (×1.6 HP) • Бонус мастера колонии (+10% к урону)'
    ];
    const MAP_TEASERS_EN = [
      '✦ Start: Crystal Vaults & Spores • Sugar unlocks: Titan Worker, Shop & Endless Rift',
      '✦ Larger map & cosmic strata • Sugar unlocks: Ant Rider',
      '✦ New rock: Quartz Vein • Sugar unlocks: Warrior Wall-Splitter & Colony Doctrines',
      '✦ Sleeping Subterranean Parasites (3) • Sugar unlocks: Scout Acid Volley',
      '✦ Tougher depths & CD-halving finds • Sugar unlocks: Queen Evolutions',
      '✦ New rock: Cracked Basalt & Parasites (5) • Sugar unlocks: Warrior Seismic Hammer',
      '✦ Reinforced rock (×1.5 HP) & Parasites (6) • Sugar unlocks: Scout Plasma Ricochet',
      '✦ New rock: Magma Obsidian (×1.5 HP) • Sugar unlocks: 5× Mega-Map & Outposts',
      '✦ 5× Mega-Map • 4 Subterranean Outposts (Barracks / Synthesizer / Accelerator)',
      '✦ Final 5× Mega-Map (×1.6 HP) • Colony Master bonus (+10% all damage)'
    ];

    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const demoLocked = isDemoVersion && i >= DEMO_MAX_LEVELS;
      const unlocked = !demoLocked && this.engine.skillTree.isLevelUnlocked(lvl.id);
      const isDone = this.engine.skillTree.state.completedLevels.includes(lvl.id);
      const rec = this.engine.skillTree.getRecord(lvl.id);
      const isSavedRun = Boolean(savedRun && savedRun.levelId === lvl.id);
      const lvlName = loc(lvl.name, lvl.nameEn);
      const lvlSub = loc(lvl.subtitle, lvl.subtitleEn);
      const diffBadge =
        lvl.difficultyLabel === 'extreme'
          ? `<span class="diff-badge extreme">${t('badgeExtreme')}</span>`
          : lvl.difficultyLabel === 'hard'
            ? `<span class="diff-badge hard">${t('badgeHard')}</span>`
            : '';

      const row = document.createElement('div');
      row.className = `card-row map-level-row${unlocked ? '' : ' locked-row'}${rec.cleared100 ? ' cleared-100' : ''}`;
      row.style.setProperty('--map-accent', lvl.palette.accentHex);

      // Mini Pixel-Art Biome Diorama Strip (Ref 1 stacked dungeon strips!)
      const biomeWrap = document.createElement('div');
      biomeWrap.className = 'map-biome-thumb';
      biomeWrap.appendChild(createMapBiomeStripCanvas(lvl, i, unlocked, rec.cleared100));
      const idxBadge = document.createElement('span');
      idxBadge.className = 'map-biome-idx';
      idxBadge.textContent = String(i + 1);
      biomeWrap.appendChild(idxBadge);
      row.appendChild(biomeWrap);

      const teaser = en ? MAP_TEASERS_EN[i] || '' : MAP_TEASERS_RU[i] || '';
      const info = document.createElement('div');
      info.className = 'card-row-info';
      info.innerHTML = `
        <div class="card-row-title">
          <span class="map-accent-gem" style="background:${lvl.palette.accentHex};"></span>
          <span>${unlocked ? escapeHtml(lvlName) : '🔒 ' + escapeHtml(lvlName)}</span>
          ${diffBadge}
          ${rec.cleared100 ? `<span class="badge-done badge-gold">${t('badge100')}</span>` : isDone ? `<span class="badge-done">${t('badgeDone')}</span>` : ''}
          ${isSavedRun && savedRun ? `<span class="badge-done badge-save">💾 ${savedRun.digPct}%</span>` : ''}
        </div>
        <div class="card-row-desc">${unlocked ? escapeHtml(lvlSub) : demoLocked ? t('demoMapLockedDesc') : t('mapLockedDesc')}</div>
        ${teaser ? `<div class="map-teaser-pill">${escapeHtml(teaser)}</div>` : ''}
      `;
      row.appendChild(info);

      const actionsWrap = document.createElement('div');
      actionsWrap.style.display = 'flex';
      actionsWrap.style.gap = '6px';
      actionsWrap.style.flexShrink = '0';

      if (demoLocked) {
        const demoBtn = document.createElement('button');
        demoBtn.className = 'action-btn demo-full-btn';
        demoBtn.textContent = t('demoBtnFull');
        demoBtn.addEventListener('click', () => {
          this.openDemoCompleteModal();
        });
        actionsWrap.appendChild(demoBtn);
      } else {
        if (unlocked && isSavedRun) {
          const contBtn = document.createElement('button');
          contBtn.className = 'action-btn primary';
          contBtn.textContent = t('btnContinue');
          contBtn.addEventListener('click', () => {
            this.engine.audio.ensureStarted();
            this.closeModal();
            this.enterClassicGame();
          });
          actionsWrap.appendChild(contBtn);
        }

        const btn = document.createElement('button');
        btn.className = `action-btn${unlocked && !isSavedRun ? ' primary' : ''}`;
        btn.disabled = !unlocked;
        btn.textContent = !unlocked ? t('btnLocked') : isSavedRun ? t('btnRestart') : t('btnPlay');
        btn.addEventListener('click', () => {
          this.launchLevelWithDoctrinePrompt(lvl.id);
        });
        actionsWrap.appendChild(btn);
      }
      row.appendChild(actionsWrap);
      this.modalBodyEl.appendChild(row);
    }
  }

  /** Triggers sleek cinema letterbox bars & golden discovery banner right as Sugar is struck! */
  startSugarCinematic(level: LevelDefinition) {
    if (this.mode !== 'classic') return;
    this.closeAutoPopover();
    this.sugarCinemaBannerEl.textContent = t('sugarCinemaBanner');
    this.sugarCinemaSubEl.textContent = loc(level.name, level.nameEn);
    this.sugarCinemaOverlayEl.classList.remove('hidden', 'cinema-fade');
  }

  private hideSugarCinematic() {
    this.sugarCinemaOverlayEl.classList.add('hidden');
    this.sugarCinemaOverlayEl.classList.remove('cinema-fade');
  }

  /** Epic Cinematic "Found a Diamond!" celebration showcase before transitioning to Mutation choice! */
  openSugarFoundModal(level: LevelDefinition, isNewRecord = false) {
    if (this.mode !== 'classic') return;
    this.pendingSugarLevel = level;
    this.sugarCinemaOverlayEl.classList.add('cinema-fade');
    window.setTimeout(() => this.hideSugarCinematic(), 380);

    const { world, skillTree } = this.engine;
    const stats = world.stats;
    const digPct =
      stats.totalBreakable > 0
        ? Math.min(100, Math.round((stats.dugBreakable / stats.totalBreakable) * 100))
        : 0;
    const artPct =
      stats.totalArt > 0 ? Math.min(100, Math.round((stats.revealedArt / stats.totalArt) * 100)) : 0;

    this.sugarRecordBadgeEl.textContent = t('sugarNewRecord');
    this.sugarRecordBadgeEl.classList.toggle('hidden', !isNewRecord);
    this.sugarFoundSubEl.textContent = t('sugarSub', { name: loc(level.name, level.nameEn) });
    this.sugarFoundStatsEl.innerHTML = `
      <div class="sugar-stat-pill" style="--st-idx:0"><strong>${digPct}%</strong><small>${t('statDug')}</small></div>
      <div class="sugar-stat-pill" style="--st-idx:1"><strong>${artPct}%</strong><small>${t('statArt')}</small></div>
      <div class="sugar-stat-pill" style="--st-idx:2"><strong>${stats.crystalsCollected}</strong><small>${t('statCrystals')}</small></div>
      <div class="sugar-stat-pill" style="--st-idx:3"><strong>${formatRecordTime(this.engine.runElapsedSec)}</strong><small>${t('statTime')}</small></div>
    `;

    const alreadyClaimed = skillTree.hasClaimedMutationForLevel(level.id);
    const hasChoices = !alreadyClaimed && pickMutationChoices(skillTree.state.mutations, 3).length > 0;
    this.sugarFoundCtaEl.textContent = hasChoices ? t('chooseMutationBtn') : t('continueBtn');
    // Gentle 850ms settle protection so an accidental click right as the card blooms never skips the celebration!
    this.sugarFoundCtaEl.disabled = true;
    this.sugarFoundCtaEl.classList.add('cta-settling');
    this.sugarFoundOverlayEl.classList.remove('hidden');
    window.setTimeout(() => {
      this.sugarFoundCtaEl.disabled = false;
      this.sugarFoundCtaEl.classList.remove('cta-settling');
    }, 850);
  }

  private openSugarMutationModal(level: LevelDefinition) {
    const { skillTree } = this.engine;
    const alreadyClaimed = skillTree.hasClaimedMutationForLevel(level.id);
    let choices = alreadyClaimed ? [] : pickMutationChoices(skillTree.state.mutations, 3);
    const lvlName = loc(level.name, level.nameEn);

    if (choices.length > 0) {
      let rerollUsed = false;
      const totalUnowned = MUTATIONS.filter((m) => !skillTree.state.mutations.includes(m.id)).length;

      const renderMutationChoiceBody = () => {
        this.modalBodyEl.innerHTML = '';

        const intro = document.createElement('div');
        intro.className = 'card-row-desc';
        intro.innerHTML = t('mutChoiceIntro', { name: escapeHtml(lvlName) });
        this.modalBodyEl.appendChild(intro);

        const grid = document.createElement('div');
        grid.className = 'mutation-grid';
        for (const mut of choices) {
          const mutName = loc(mut.name, mut.nameEn);
          const mutDesc = loc(mut.description, mut.descriptionEn);
          const card = document.createElement('button');
          card.className = 'mutation-choice';
          card.style.setProperty('--mut-color', mut.accent);
          card.innerHTML = `
            <div class="mutation-icon" style="--mut-color:${mut.accent}">${renderMutationSvg(mut.id)}</div>
            <div class="card-row-info">
              <div class="card-row-title">${escapeHtml(mutName)}</div>
              <div class="card-row-desc">${escapeHtml(mutDesc)}</div>
            </div>
          `;
          card.addEventListener('click', () => {
            skillTree.addMutation(mut.id, level.id);
            this.engine.audio.playEvolutionUnlock();
            this.showToast(t('mutGotToast', { name: mutName }));
            this.sync();
            this.openPostSugarNextModal(level);
          });
          grid.appendChild(card);
        }
        this.modalBodyEl.appendChild(grid);

        if (totalUnowned > choices.length) {
          const rerollRow = document.createElement('div');
          rerollRow.className = 'mut-reroll-row';
          const rerollBtn = document.createElement('button');
          rerollBtn.className = `action-btn mut-reroll-btn${rerollUsed ? '' : ' primary'}`;
          rerollBtn.disabled = rerollUsed;
          rerollBtn.textContent = rerollUsed ? t('mutRerollUsed') : t('mutRerollBtn');
          rerollBtn.addEventListener('click', () => {
            if (rerollUsed) return;
            rerollUsed = true;
            const prevIds = new Set(choices.map((c) => c.id));
            const excluded = [...skillTree.state.mutations, ...Array.from(prevIds)];
            let fresh = pickMutationChoices(excluded, 3);
            if (fresh.length < 3) {
              const fallback = pickMutationChoices(
                [...skillTree.state.mutations, ...fresh.map((f) => f.id)],
                3 - fresh.length
              );
              fresh = [...fresh, ...fallback];
            }
            choices = fresh;
            this.engine.audio.playRevealPop(2);
            renderMutationChoiceBody();
          });
          rerollRow.appendChild(rerollBtn);
          this.modalBodyEl.appendChild(rerollRow);
        }
      };

      this.openModal(t('mutChoiceTitle'), 'mutations');
      renderMutationChoiceBody();
    } else {
      this.openPostSugarNextModal(level);
    }
  }

  private openPostSugarNextModal(level: LevelDefinition) {
    const idx = LEVELS.findIndex((l) => l.id === level.id);
    if (isDemoVersion && idx >= DEMO_MAX_LEVELS - 1) {
      this.openDemoCompleteModal();
      return;
    }

    this.openModal(t('postSugarTitle'));
    this.modalBodyEl.innerHTML = '';
    const nextLevel = idx >= 0 && idx + 1 < LEVELS.length ? LEVELS[idx + 1] : null;

    const box = document.createElement('div');
    box.className = 'story-preview-box';
    const unlockNotesRu = [
      'Открыта Карта 2, Бесконечный Разлом, Эволюция Рабочего «Титан-труженик» (15 ♦) и Лавка колонии!',
      'Открыта альт-эволюция Рабочего «Муравей-наездник» (50 ♦) + новая порода «Кварцевая жила» на Карте 3!',
      'Открыты Доктрины колонии, Эволюция Воина «Расщепляющий таран» (20 ♦) + Спящие паразиты на Карте 4!',
      'Открыта Эволюция Разведчика «Кислотный залп» (20 ♦) и более глубокие породы на Карте 5!',
      'Открыты Эволюции Матки «Императрица роя» и «Матриарх-титан» (31 ♦) + «Треснувший базальт» на Карте 6!',
      'Открыта альт-эволюция Воина «Сейсмический молот» (24 ♦), навык «Синергия роя» + усиленная порода на Карте 7!',
      'Открыта альт-эволюция Разведчика «Плазменный рикошет» (24 ♦) + «Магматический обсидиан» на Карте 8!',
      'Открыта МЕГА-КАРТА 9 «Эпоха Гигантов» (×5 масштаб!), 4 Подземных форпоста и навык «Экспресс-тоннели»!',
      'Открыта финальная МЕГА-КАРТА 10 «Ковчег Пришельцев» (×5 масштаб!) и навык «Квантовый усилитель»!',
      'Вы покорили ВСЕ 10 карт! Получен вечный бонус мастера колонии: +10% к урону всех муравьёв!'
    ];
    const unlockNotesEn = [
      'Unlocked Map 2, Endless Rift, Worker Evolution "Titan Worker" (15 SP), and the Colony Shop!',
      'Unlocked Worker Alt-Evolution "Ant Rider" (50 SP) + Quartz Vein rock starting on Map 3!',
      'Unlocked Colony Doctrines, Warrior Evolution "Wall-Splitter" (20 SP) + Sleeping Parasites on Map 4!',
      'Unlocked Scout Evolution "Acid Volley" (20 SP) and deeper strata on Map 5!',
      'Unlocked Queen Evolutions "Swarm Empress" & "Brood Matriarch" (31 SP) + Cracked Basalt on Map 6!',
      'Unlocked Warrior Alt-Evolution "Seismic Hammer" (24 SP), "Swarm Synergy" + tougher rock on Map 7!',
      'Unlocked Scout Alt-Evolution "Plasma Ricochet" (24 SP) + Magma Obsidian rock on Map 8!',
      'Unlocked 5× MEGA-MAP 9 "Age of Giants", 4 Subterranean Outposts & "Tunnel Express" skill!',
      'Unlocked final 5× MEGA-MAP 10 "Alien Ark" & "Quantum Amplifier" cap boost skill!',
      'You conquered ALL 10 maps! Earned permanent Colony Master bonus: +10% damage for all ants!'
    ];
    const en = getLang() === 'en';
    const already100 = this.engine.skillTree.state.blessingClaimedLevels.includes(level.id);
    const blessingCallout = !this.engine.isProceduralRift && !already100
      ? `<div class="sugar-blessing-callout">
          <strong>${en ? 'Stay for 100% Clear → +1 Altar Blessing ✨' : 'Можно остаться до 100% → +1 Благословение Алтаря ✨'}</strong>
          <div>${en ? 'You do not have to leave right now! Clearing 100% of this map unveils the full hidden artwork and awards a permanent Blessing point.' : 'Переходить на следующую карту сразу не обязательно! Если докопать карту до 100%, откроется полный рисунок, а колония получит очко Благословения для Алтаря.'}</div>
        </div>`
      : '';

    const unlockNote = idx >= 0 && idx < unlockNotesRu.length ? (en ? unlockNotesEn[idx] : unlockNotesRu[idx]) : '';
    box.innerHTML = `<p>${t('postSugarText', { name: escapeHtml(loc(level.name, level.nameEn)) })}</p>${blessingCallout}${
      unlockNote
        ? `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(60,232,122,0.12);border:1px solid rgba(60,232,122,0.34);font-size:12.5px;"><strong style="color:#7dffb2;">${t('newUnlockHeading')}</strong><div style="margin-top:4px;color:var(--text-main);">${escapeHtml(unlockNote)}</div></div>`
        : ''
    }`;
    this.modalBodyEl.appendChild(box);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '10px';
    actions.style.justifyContent = 'flex-end';
    actions.style.flexWrap = 'wrap';

    const stayBtn = document.createElement('button');
    stayBtn.className = 'action-btn primary';
    stayBtn.textContent = !this.engine.isProceduralRift && !already100
      ? en ? 'Stay for 100% (+1 ✨)' : 'Остаться до 100% (+1 ✨)'
      : t('stayAndDig');
    stayBtn.addEventListener('click', () => this.closeModal());
    actions.appendChild(stayBtn);

    if (this.engine.isProceduralRift) {
      const nextFloor = this.engine.riftFloor + 1;
      const diveBtn = document.createElement('button');
      diveBtn.className = 'action-btn primary';
      diveBtn.textContent = en ? `Dive Deeper (Floor ${nextFloor}) →` : `Нырнуть глубже (Этаж ${nextFloor}) →`;
      diveBtn.addEventListener('click', () => {
        this.launchRiftWithDoctrinePrompt(this.engine.riftSeed || Math.floor(1000 + Math.random() * 8999), nextFloor);
      });
      actions.appendChild(diveBtn);
    } else if (nextLevel) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'action-btn';
      nextBtn.textContent = t('epicNextNamed', { name: loc(nextLevel.name, nextLevel.nameEn) });
      nextBtn.addEventListener('click', () => {
        this.launchLevelWithDoctrinePrompt(nextLevel.id);
      });
      actions.appendChild(nextBtn);
    }
    this.modalBodyEl.appendChild(actions);
  }

  /** Demo completion showcase: 2 scannable QR codes (Boosty & Telegram) + clickable links! */
  openDemoCompleteModal() {
    if (hideExternalLinks) return;
    this.openModal(t('demoCompleteTitle'));
    this.modalBodyEl.innerHTML = `
      <div class="demo-complete-wrap">
        <p class="demo-complete-sub">${t('demoCompleteSub')}</p>
        <div class="demo-qr-grid">
          <div class="demo-qr-card demo-qr-boosty">
            <div class="demo-qr-frame">${BOOSTY_QR_SVG}</div>
            <div class="demo-qr-title">${t('demoQrBoostyTitle')}</div>
            <div class="demo-qr-hint">${t('demoQrBoostyHint')}</div>
            <a
              id="demo-link-boosty"
              href="${BOOSTY_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="demo-qr-btn boosty"
            >
              <svg class="boosty-ico-svg" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M13.4 2.2 6.8 13.1c-.9 1.5-.3 3.5 1.3 4.2l1.2.5-1.1 3.7c-.2.6.5 1.1 1 .7l7.9-6.6c1.2-1 1.4-2.8.4-4l-1.5-1.8 1.6-6.2c.2-.8-.8-1.3-1.3-.7l-2.9 3.6V2.5c0-.6-.7-.9-1-.3z" />
              </svg>
              <span>boosty.to/graxstudio ↗</span>
            </a>
          </div>
          <div class="demo-qr-card demo-qr-tg">
            <div class="demo-qr-frame">${TELEGRAM_QR_SVG}</div>
            <div class="demo-qr-title">${t('demoQrTgTitle')}</div>
            <div class="demo-qr-hint">${t('demoQrTgHint')}</div>
            <a
              id="demo-link-tg"
              href="${TELEGRAM_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="demo-qr-btn tg"
            >
              <svg class="tg-ico-svg" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M21.9 4.6c.3-1.2-.8-2.2-1.9-1.7L2.6 9.8c-1.2.5-1.1 2.2.1 2.6l4.4 1.4 1.7 5.3c.3 1 1.6 1.3 2.4.6l2.6-2.4 4.6 3.4c.9.7 2.2.2 2.4-.9L21.9 4.6zm-4.1 3.7-7.7 6.8-.5 3.1-1.2-3.9 9.4-6z" />
              </svg>
              <span>t.me/graxstudio ↗</span>
            </a>
          </div>
        </div>
      </div>
    `;

    const actions = document.createElement('div');
    actions.className = 'demo-complete-actions';

    if (this.mode === 'classic') {
      const stayBtn = document.createElement('button');
      stayBtn.className = 'action-btn';
      stayBtn.textContent = t('stayAndDig');
      stayBtn.addEventListener('click', () => this.closeModal());
      actions.appendChild(stayBtn);

      const menuBtn = document.createElement('button');
      menuBtn.className = 'action-btn primary';
      menuBtn.textContent = t('demoToMenu');
      menuBtn.addEventListener('click', () => {
        this.closeModal();
        this.showMainMenu();
      });
      actions.appendChild(menuBtn);
    } else {
      const closeBtn = document.createElement('button');
      closeBtn.className = 'action-btn primary';
      closeBtn.textContent = t('continueBtn');
      closeBtn.addEventListener('click', () => this.closeModal());
      actions.appendChild(closeBtn);
    }

    this.modalBodyEl.appendChild(actions);

    document.getElementById('demo-link-boosty')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_boosty');
      this.syncMenuSummary();
    });
    document.getElementById('demo-link-tg')?.addEventListener('click', () => {
      this.engine.skillTree.unlockAchievement('visit_telegram');
      this.syncMenuSummary();
    });
  }

  openPendingMutationPicker() {
    const { skillTree } = this.engine;
    const pending = skillTree.state.pendingMutationPicks || 0;
    let choices = pending > 0 ? pickMutationChoices(skillTree.state.mutations, 3) : [];
    if (choices.length === 0) {
      if (pending > 0) {
        skillTree.state.pendingMutationPicks = 0;
        skillTree.save();
        this.syncMenuSummary();
        this.sync();
      }
      this.openMutationsModal();
      return;
    }

    let rerollUsed = false;
    const totalUnowned = MUTATIONS.filter((m) => !skillTree.state.mutations.includes(m.id)).length;

    const renderPickerBody = () => {
      const rem = skillTree.state.pendingMutationPicks || 0;
      this.modalTitleEl.textContent = t('mutPendingPickerTitle', { n: rem });
      this.modalBodyEl.innerHTML = '';

      const intro = document.createElement('div');
      intro.className = 'card-row-desc';
      intro.textContent = t('mutPendingPickerIntro');
      this.modalBodyEl.appendChild(intro);

      const grid = document.createElement('div');
      grid.className = 'mutation-grid';
      for (const mut of choices) {
        const mutName = loc(mut.name, mut.nameEn);
        const mutDesc = loc(mut.description, mut.descriptionEn);
        const card = document.createElement('button');
        card.className = 'mutation-choice';
        card.style.setProperty('--mut-color', mut.accent);
        card.innerHTML = `
          <div class="mutation-icon" style="--mut-color:${mut.accent}">${renderMutationSvg(mut.id)}</div>
          <div class="card-row-info">
            <div class="card-row-title">${escapeHtml(mutName)}</div>
            <div class="card-row-desc">${escapeHtml(mutDesc)}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          if (skillTree.claimPendingMutation(mut.id)) {
            this.engine.audio.playEvolutionUnlock();
            this.showToast(t('mutGotToast', { name: mutName }));
            this.syncMenuSummary();
            this.sync();
            if ((skillTree.state.pendingMutationPicks || 0) > 0 && skillTree.state.mutations.length < MUTATIONS.length) {
              this.openPendingMutationPicker();
            } else {
              this.openMutationsModal();
            }
          }
        });
        grid.appendChild(card);
      }
      this.modalBodyEl.appendChild(grid);

      if (totalUnowned > choices.length) {
        const rerollRow = document.createElement('div');
        rerollRow.className = 'mut-reroll-row';
        const rerollBtn = document.createElement('button');
        rerollBtn.className = `action-btn mut-reroll-btn${rerollUsed ? '' : ' primary'}`;
        rerollBtn.disabled = rerollUsed;
        rerollBtn.textContent = rerollUsed ? t('mutRerollUsed') : t('mutRerollBtn');
        rerollBtn.addEventListener('click', () => {
          if (rerollUsed) return;
          rerollUsed = true;
          const prevIds = new Set(choices.map((c) => c.id));
          const excluded = [...skillTree.state.mutations, ...Array.from(prevIds)];
          let fresh = pickMutationChoices(excluded, 3);
          if (fresh.length < 3) {
            const fallback = pickMutationChoices(
              [...skillTree.state.mutations, ...fresh.map((f) => f.id)],
              3 - fresh.length
            );
            fresh = [...fresh, ...fallback];
          }
          choices = fresh;
          this.engine.audio.playRevealPop(2);
          renderPickerBody();
        });
        rerollRow.appendChild(rerollBtn);
        this.modalBodyEl.appendChild(rerollRow);
      }
    };

    this.openModal(t('mutPendingPickerTitle', { n: pending }), 'mutations');
    renderPickerBody();
  }

  openSaveImportedModal(summary: {
    maps: number;
    achievements: number;
    mutations: number;
    pendingMutations: number;
    artifacts: number;
    blessingPoints: number;
    unlockedBlessings: number;
    currency: number;
  }) {
    const en = getLang() === 'en';
    this.openModal(t('saveLoadedModalTitle'), 'blessings', summary.blessingPoints + summary.unlockedBlessings);
    this.modalBodyEl.innerHTML = '';

    const hero = document.createElement('div');
    hero.className = 'save-loaded-hero';

    const sub = document.createElement('div');
    sub.className = 'card-row-desc';
    sub.textContent = t('saveLoadedModalSub');
    hero.appendChild(sub);

    const grid = document.createElement('div');
    grid.className = 'save-loaded-grid';
    const items: { label: string; val: string }[] = [
      { label: en ? '🗺 Maps Cleared' : '🗺 Пройдено карт', val: `${summary.maps}/${LEVELS.length}` },
      { label: en ? '🏺 Secret Finds' : '🏺 Секретные находки', val: `${summary.artifacts}/${SECRET_ARTIFACTS.length}` },
      { label: en ? '🍬 Shop Currency' : '🍬 Баланс лавки', val: String(summary.currency) },
      {
        label: en ? '🧬 Mutations' : '🧬 Мутации',
        val:
          summary.pendingMutations > 0
            ? `${summary.mutations} (+${summary.pendingMutations} ${en ? 'to pick!' : 'к выбору!'})`
            : String(summary.mutations)
      },
      {
        label: en ? '✨ Blessings' : '✨ Благословения',
        val:
          summary.blessingPoints > 0
            ? `${summary.blessingPoints} ${en ? 'available' : 'доступно'}`
            : `${summary.unlockedBlessings}/${BLESSINGS.length}`
      },
      { label: en ? '🏆 Achievements' : '🏆 Достижения', val: `${summary.achievements}/${ACHIEVEMENTS.length}` }
    ];
    for (const it of items) {
      const box = document.createElement('div');
      box.className = 'save-loaded-stat';
      box.innerHTML = `<span>${it.label}</span><strong>${escapeHtml(it.val)}</strong>`;
      grid.appendChild(box);
    }
    hero.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'save-loaded-actions';

    if (summary.pendingMutations > 0 && this.engine.skillTree.state.mutations.length < MUTATIONS.length) {
      const mutBtn = document.createElement('button');
      mutBtn.className = 'action-btn primary';
      mutBtn.textContent = t('mutPendingPickBtn', { n: summary.pendingMutations });
      mutBtn.addEventListener('click', () => this.openPendingMutationPicker());
      actions.appendChild(mutBtn);
    }

    if (summary.blessingPoints > 0 && this.engine.skillTree.state.unlockedBlessings.length < BLESSINGS.length) {
      const blBtn = document.createElement('button');
      blBtn.className = `action-btn${summary.pendingMutations === 0 ? ' primary' : ''}`;
      blBtn.textContent = `✨ ${t('blessingsBtn')} (${summary.blessingPoints})`;
      blBtn.addEventListener('click', () => this.openBlessingsModal());
      actions.appendChild(blBtn);
    }

    const okBtn = document.createElement('button');
    okBtn.className = `action-btn${summary.pendingMutations === 0 && summary.blessingPoints === 0 ? ' primary' : ''}`;
    okBtn.textContent = t('saveLoadedOkBtn');
    okBtn.addEventListener('click', () => this.closeModal());
    actions.appendChild(okBtn);

    hero.appendChild(actions);
    this.modalBodyEl.appendChild(hero);
  }

  openMutationsModal() {
    const owned = this.engine.skillTree.state.mutations;
    const pending = this.engine.skillTree.state.pendingMutationPicks || 0;
    const en = getLang() === 'en';
    this.openModal(`${t('mutTitle')} (${owned.length}/${MUTATIONS.length})`, 'mutations');
    this.modalBodyEl.innerHTML = '';

    if (pending > 0 && owned.length < MUTATIONS.length) {
      const banner = document.createElement('div');
      banner.className = 'mut-pending-banner';
      banner.innerHTML = `
        <div class="card-row-info" style="flex:1;min-width:200px;">
          <div class="card-row-title" style="color:#f0b8ff;">${t('mutPendingBannerTitle', { n: pending })}</div>
          <div class="card-row-desc">${t('mutPendingBannerDesc')}</div>
        </div>
      `;
      const pickBtn = document.createElement('button');
      pickBtn.id = 'btn-pick-pending-mutation';
      pickBtn.className = 'action-btn primary';
      pickBtn.textContent = t('mutPendingPickBtn', { n: pending });
      pickBtn.addEventListener('click', () => this.openPendingMutationPicker());
      banner.appendChild(pickBtn);
      this.modalBodyEl.appendChild(banner);
    }

    if (owned.length === 0 && pending === 0) {
      const hint = document.createElement('div');
      hint.className = 'story-preview-box';
      hint.innerHTML = `<p><strong>${t('mutEmptyTitle')}</strong></p><p style="margin-top:4px;color:var(--text-muted);font-size:12.5px;">${t('mutEmptyDesc')}</p>`;
      this.modalBodyEl.appendChild(hint);
    }

    // Active owned mutations first (bright glowing animated icons!), then discoverable mutations below!
    const sorted = [
      ...MUTATIONS.filter((m) => owned.includes(m.id)),
      ...MUTATIONS.filter((m) => !owned.includes(m.id))
    ];
    for (const mut of sorted) {
      const isOwned = owned.includes(mut.id);
      const row = document.createElement('div');
      row.className = `card-row${isOwned ? '' : ' locked-row'}`;
      if (isOwned) {
        row.style.borderColor = mut.accent;
        row.style.boxShadow = `0 6px 20px color-mix(in srgb, ${mut.accent} 22%, transparent)`;
      }
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;width:100%;">
          <div class="mutation-icon" style="--mut-color:${mut.accent}${isOwned ? '' : ';opacity:0.65;filter:saturate(0.55);'}">${renderMutationSvg(mut.id)}</div>
          <div class="card-row-info" style="flex:1;">
            <div class="card-row-title">
              <span style="color:${isOwned ? mut.accent : 'var(--text-main)'}">${escapeHtml(loc(mut.name, mut.nameEn))}</span>
              ${isOwned ? `<span class="badge-done">✓ ${en ? 'Active' : 'Активна'}</span>` : `<span style="font-size:10.5px;color:var(--text-muted);">🔒 ${en ? 'Find Sugar' : 'За сахар'}</span>`}
            </div>
            <div class="card-row-desc">${escapeHtml(loc(mut.description, mut.descriptionEn))}</div>
          </div>
        </div>
      `;
      this.modalBodyEl.appendChild(row);
    }
  }

  /** Interactive picker modal for captured Subterranean Outposts (3 Roles: Barracks / Synthesizer / Accelerator)! */
  openOutpostModal(outpost: SubterraneanOutpost) {
    const en = getLang() === 'en';
    this.openModal(`${t('outpostTitle')} #${outpost.id}`, 'outpost');
    this.modalBodyEl.innerHTML = '';

    const curRole: OutpostRole = outpost.role || 'barracks';
    const roleGrid = document.createElement('div');
    roleGrid.className = 'outpost-role-grid';
    const roles: { id: OutpostRole; title: string; desc: string }[] = [
      {
        id: 'barracks',
        title: en ? 'Barracks' : 'Казарма',
        desc: en ? 'Auto-spawns bonus ants beyond cap' : 'Авто-спавн доп. муравьёв сверх лимита'
      },
      {
        id: 'synthesizer',
        title: en ? 'Synthesizer' : 'Синтезатор',
        desc: en ? '+1 ♦ every 90s automatically' : '+1 ♦ каждые 90 сек автоматически'
      },
      {
        id: 'accelerator',
        title: en ? 'Accelerator' : 'Ускоритель',
        desc: en ? '+45% spd & +1 dmg aura (34 px)' : 'Аура +45% скор. и +1 урон (34 пикс.)'
      }
    ];
    for (const r of roles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `outpost-role-btn${curRole === r.id ? ' active' : ''}`;
      btn.innerHTML = `
        <div class="outpost-role-title">${escapeHtml(r.title)}${curRole === r.id ? ' ✓' : ''}</div>
        <div class="outpost-role-desc">${escapeHtml(r.desc)}</div>
      `;
      btn.addEventListener('click', () => {
        if (r.id === 'barracks') {
          this.engine.assignOutpostRole(outpost.id, 'barracks', outpost.assignedAnt || 'worker');
          this.openOutpostModal(outpost);
        } else {
          this.engine.assignOutpostRole(outpost.id, r.id);
          this.engine.audio.playUpgrade();
          this.showToast(`${r.title} ✓`);
          this.closeModal();
        }
      });
      roleGrid.appendChild(btn);
    }
    this.modalBodyEl.appendChild(roleGrid);

    if (curRole !== 'barracks') return;

    const desc = document.createElement('div');
    desc.className = 'card-row-desc';
    desc.style.marginBottom = '10px';
    desc.textContent = t('outpostDesc');
    this.modalBodyEl.appendChild(desc);

    const choices: OutpostAntChoice[] = ['worker', 'scout', 'warrior', 'phantom'];
    const riderActive = this.engine.skillTree.getRank('worker_evo_rider') > 0;
    for (const antType of choices) {
      const unlocked = this.engine.skillTree.isAntUnlocked(antType);
      const cfg = ANT_TYPES[antType];
      const quota = antType === 'worker' && riderActive ? 1 : OUTPOST_QUOTAS[antType];
      const interval = OUTPOST_SPAWN_INTERVALS[antType];
      const isSelected = outpost.assignedAnt === antType;
      const alive = this.engine.ants.countOutpostAnts(outpost.id, antType);

      const row = document.createElement('div');
      row.className = `card-row${!unlocked ? ' locked-row' : ''}`;
      row.style.borderColor = isSelected ? cfg.color : '';
      const name = antType === 'worker' && riderActive ? (en ? 'Ant Rider' : 'Муравей-наездник') : loc(cfg.name, cfg.nameEn);
      const sub = unlocked
        ? en
          ? `+${quota} bonus ${name}${quota > 1 ? 's' : ''} (respawns ${interval}s after death • active: ${alive}/${quota})`
          : `+${quota} доп. «${name}» (новый через ${interval}с после гибели • активно: ${alive}/${quota})`
        : en
          ? 'Unlock this ant first in the Skill Tree / Shop'
          : 'Сначала откройте этого муравья в древе навыков / лавке';

      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;width:100%;">
          <div class="guide-icon-box" style="width:40px;height:40px;border-color:${cfg.color};">${renderGuideAntSvg(antType, cfg.color)}</div>
          <div class="card-row-info" style="flex:1;">
            <div class="card-row-title" style="color:${cfg.color};">${escapeHtml(name)} <span class="badge-done" style="margin-left:6px;">+${quota}</span></div>
            <div class="card-row-desc">${escapeHtml(sub)}</div>
          </div>
          <button class="action-btn${isSelected ? ' primary' : ''}" ${!unlocked ? 'disabled' : ''}>
            ${isSelected ? (en ? '✓ Active' : '✓ Активен') : en ? 'Assign' : 'Выбрать'}
          </button>
        </div>
      `;
      const btn = row.querySelector('button')!;
      if (unlocked) {
        btn.addEventListener('click', () => {
          this.engine.assignOutpostAnt(outpost.id, antType);
          this.engine.audio.playUpgrade();
          this.showToast(t('toastOutpostAssigned', { n: quota, name }));
          this.closeModal();
        });
      }
      this.modalBodyEl.appendChild(row);
    }
  }

  openSettingsModal() {
    this.openModal(t('settingsTitle'), 'settings');
    this.renderSettingsContent();
  }

  private renderSettingsContent() {
    const { skillTree, audio } = this.engine;
    const s = skillTree.state.settings;
    this.modalTitleEl.textContent = t('settingsTitle');
    this.modalBodyEl.innerHTML = '';

    // 1. Language Switcher (RU / EN)
    const langRow = document.createElement('div');
    langRow.className = 'card-row';
    langRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setLangTitle')}</div></div>`;
    const langWrap = document.createElement('div');
    langWrap.className = 'lang-seg-wrap';
    for (const opt of [
      { id: 'ru' as Language, label: 'Русский' },
      { id: 'en' as Language, label: 'English' }
    ]) {
      const btn = document.createElement('button');
      btn.className = `action-btn${s.language === opt.id ? ' primary' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (s.language === opt.id) return;
        this.setLanguage(opt.id);
        this.renderSettingsContent();
      });
      langWrap.appendChild(btn);
    }
    langRow.appendChild(langWrap);
    this.modalBodyEl.appendChild(langRow);

    // 1a. Subterranean Parasites toggle (Level 4+ — default ON, toggleable for pure zen mode!)
    const paraRow = document.createElement('div');
    paraRow.className = 'card-row';
    paraRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setParasitesTitle')}</div><div class="card-row-desc">${t('setParasitesDesc')}</div></div>`;
    const paraOn = s.parasitesEnabled !== false;
    const paraBtn = document.createElement('button');
    paraBtn.className = `action-btn${paraOn ? ' primary' : ''}`;
    paraBtn.textContent = paraOn ? (getLang() === 'en' ? 'On' : 'Вкл') : getLang() === 'en' ? 'Off' : 'Выкл';
    paraBtn.addEventListener('click', () => {
      skillTree.updateSettings({ parasitesEnabled: !paraOn });
      this.renderSettingsContent();
    });
    paraRow.appendChild(paraBtn);
    this.modalBodyEl.appendChild(paraRow);

    // 1b. PC / Desktop Display Mode (Fullscreen / Windowed) & Resolution Selector!
    if (isDesktopApp() || !isMobileDevice()) {
      const activeMode: DisplayMode = getCurrentDisplayMode(s.displayMode || 'fullscreen');
      const dispRow = document.createElement('div');
      dispRow.className = 'card-row';
      dispRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setDisplayModeTitle')}</div></div>`;
      const dispWrap = document.createElement('div');
      dispWrap.className = 'lang-seg-wrap';
      for (const opt of [
        { id: 'fullscreen' as DisplayMode, label: t('setFullscreen') },
        { id: 'windowed' as DisplayMode, label: t('setWindowed') }
      ]) {
        const btn = document.createElement('button');
        btn.className = `action-btn${activeMode === opt.id ? ' primary' : ''}`;
        btn.dataset.displayMode = opt.id;
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          skillTree.updateSettings({ displayMode: opt.id });
          applyDisplaySettings(opt.id, skillTree.state.settings.resolution, true);
          this.engine.resize();
          this.renderSettingsContent();
        });
        dispWrap.appendChild(btn);
      }
      dispRow.appendChild(dispWrap);
      this.modalBodyEl.appendChild(dispRow);

      const resRow = document.createElement('div');
      resRow.className = 'card-row';
      resRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setResolutionTitle')}</div></div>`;
      const resSel = document.createElement('select');
      resSel.className = 'settings-select';
      resSel.id = 'settings-resolution-select';
      const isEn = getLang() === 'en';
      for (const preset of RESOLUTION_PRESETS) {
        const o = document.createElement('option');
        o.value = preset.id;
        o.textContent = isEn ? preset.labelEn : preset.labelRu;
        if ((s.resolution || 'auto') === preset.id) o.selected = true;
        resSel.appendChild(o);
      }
      resSel.addEventListener('change', () => {
        const nextRes = resSel.value as ResolutionId;
        const curMode = getCurrentDisplayMode(skillTree.state.settings.displayMode || 'fullscreen');
        skillTree.updateSettings({ resolution: nextRes });
        applyDisplaySettings(curMode, nextRes, true);
        this.engine.resize();
      });
      resRow.appendChild(resSel);
      this.modalBodyEl.appendChild(resRow);
    }

    // 1c. UI Scale Slider (85%–120%)
    const uiScale = typeof s.uiScale === 'number' ? s.uiScale : 1;
    const scaleRow = document.createElement('div');
    scaleRow.className = 'card-row ui-scale-row';
    scaleRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setUiScaleTitle')}</div><div class="card-row-desc">${Math.round(uiScale * 100)}%</div></div>`;
    const scaleSlider = document.createElement('input');
    scaleSlider.type = 'range';
    scaleSlider.min = '85';
    scaleSlider.max = '120';
    scaleSlider.step = '5';
    scaleSlider.value = String(Math.round(uiScale * 100));
    scaleSlider.className = 'range-slider';
    scaleSlider.addEventListener('input', () => {
      const next = Number(scaleSlider.value) / 100;
      skillTree.updateSettings({ uiScale: next });
      this.applyUiScale(next);
      scaleRow.querySelector('.card-row-desc')!.textContent = `${Math.round(next * 100)}%`;
    });
    scaleRow.appendChild(scaleSlider);
    this.modalBodyEl.appendChild(scaleRow);

    // 2. Integrated Volume & Mute Controls: click the icon OR plaque background to toggle mute/unmute!
    const addVolumeRow = (
      title: string,
      iconOn: string,
      val: number,
      enabled: boolean,
      onChangeVol: (nextVal: number) => void,
      onToggleMute: () => void
    ) => {
      const row = document.createElement('div');
      row.className = `card-row vol-slider-row${enabled ? '' : ' is-muted'}`;
      row.innerHTML = `
        <div class="vol-left-wrap">
          <button type="button" class="vol-mute-btn" aria-label="${escapeHtml(title)}">${enabled ? iconOn : '🔇'}</button>
          <div class="card-row-info">
            <div class="card-row-title">${title}</div>
            <div class="card-row-desc">${enabled ? `${Math.round(val * 100)}% • ${t('setClickToMute')}` : t('setMutedLabel')}</div>
          </div>
        </div>
      `;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(Math.round(val * 100));
      slider.className = 'range-slider';
      slider.addEventListener('click', (e) => e.stopPropagation());
      slider.addEventListener('pointerdown', (e) => e.stopPropagation());
      slider.addEventListener('input', () => {
        const next = Number(slider.value) / 100;
        onChangeVol(next);
        const nowEnabled = next > 0;
        row.classList.toggle('is-muted', !nowEnabled);
        const btnEl = row.querySelector('.vol-mute-btn');
        if (btnEl) btnEl.textContent = nowEnabled ? iconOn : '🔇';
        row.querySelector('.card-row-desc')!.textContent = nowEnabled
          ? `${Math.round(next * 100)}% • ${t('setClickToMute')}`
          : t('setMutedLabel');
      });
      const muteBtn = row.querySelector('.vol-mute-btn') as HTMLButtonElement;
      muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onToggleMute();
      });
      row.addEventListener('click', () => {
        onToggleMute();
      });
      row.appendChild(slider);
      this.modalBodyEl.appendChild(row);
    };

    const musicVol = typeof s.musicVolume === 'number' ? s.musicVolume : (s.volume ?? 0.42);
    const sfxVol = typeof s.sfxVolume === 'number' ? s.sfxVolume : (s.volume ?? 0.9);

    addVolumeRow(
      t('setMusicVol'),
      '🎵',
      musicVol,
      s.musicEnabled,
      (v) => {
        skillTree.updateSettings({ musicVolume: v, musicEnabled: v > 0 });
        audio.ensureStarted();
        audio.applySettings(skillTree.state.settings);
      },
      () => {
        const nextOn = !s.musicEnabled;
        const nextVol = nextOn && musicVol <= 0.01 ? 0.42 : musicVol;
        skillTree.updateSettings({ musicEnabled: nextOn, musicVolume: nextVol });
        audio.ensureStarted();
        audio.applySettings(skillTree.state.settings);
        this.renderSettingsContent();
      }
    );

    addVolumeRow(
      t('setSfxVol'),
      '🔊',
      sfxVol,
      s.sfxEnabled,
      (v) => {
        skillTree.updateSettings({ sfxVolume: v, sfxEnabled: v > 0 });
        audio.ensureStarted();
        audio.applySettings(skillTree.state.settings);
      },
      () => {
        const nextOn = !s.sfxEnabled;
        const nextVol = nextOn && sfxVol <= 0.01 ? 0.9 : sfxVol;
        skillTree.updateSettings({ sfxEnabled: nextOn, sfxVolume: nextVol });
        audio.ensureStarted();
        audio.applySettings(skillTree.state.settings);
        this.renderSettingsContent();
      }
    );

    const addToggle = (title: string, desc: string, val: boolean, onToggle: () => void) => {
      const row = document.createElement('div');
      row.className = 'card-row';
      row.innerHTML = `<div class="card-row-info"><div class="card-row-title">${title}</div><div class="card-row-desc">${desc}</div></div>`;
      const btn = document.createElement('button');
      btn.className = `action-btn${val ? ' primary' : ''}`;
      btn.textContent = val ? t('setOn') : t('setOff');
      btn.addEventListener('click', onToggle);
      row.appendChild(btn);
      this.modalBodyEl.appendChild(row);
    };

    addToggle(t('setAutoTrack'), t('setAutoTrackDesc'), s.autoSwitchTrack, () => {
      skillTree.updateSettings({ autoSwitchTrack: !s.autoSwitchTrack });
      audio.applySettings(skillTree.state.settings);
      this.renderSettingsContent();
    });

    // 3. Soundtracks Grid
    const trackGroup = document.createElement('div');
    trackGroup.className = 'settings-group';
    trackGroup.innerHTML = `<div class="settings-label">${t('setSoundtrack')}</div>`;
    const grid = document.createElement('div');
    grid.className = 'track-grid';
    for (const track of SOUNDTRACKS) {
      const card = document.createElement('button');
      card.className = `track-card${s.soundtrack === track.id ? ' active' : ''}`;
      card.innerHTML = `<strong>${escapeHtml(loc(track.name, track.nameEn))}</strong>`;
      card.addEventListener('click', () => {
        skillTree.updateSettings({ soundtrack: track.id, musicEnabled: true });
        audio.ensureStarted();
        audio.applySettings(skillTree.state.settings);
        this.renderSettingsContent();
      });
      grid.appendChild(card);
    }
    trackGroup.appendChild(grid);
    this.modalBodyEl.appendChild(trackGroup);

    // 4. Smart Auto-Summon Controls (Toggle + Strategy + Per-Ant Filters)
    addToggle(t('setAutoSummon'), t('setAutoSummonDesc'), s.autoSummon, () => {
      skillTree.updateSettings({ autoSummon: !s.autoSummon });
      this.renderSettingsContent();
      if (this.autoPopoverOpen) this.renderAutoPopover();
      this.sync();
      this.showToast(
        skillTree.state.settings.autoSummon ? t('setAutoSummonOn') : t('setAutoSummonOff')
      );
    });

    const autoGroup = document.createElement('div');
    autoGroup.className = 'settings-group';
    const curMode: AutoSummonMode = s.autoSummonMode || 'smart';
    autoGroup.innerHTML = `<div class="settings-label">${t('autoModeLabel')} • ${t('autoAntsLabel')}</div>`;

    const modesRow = document.createElement('div');
    modesRow.className = 'auto-pop-modes';
    for (const m of [
      { id: 'smart' as AutoSummonMode, icon: 'auto' as PixelIconId, label: t('autoModeSmart') },
      { id: 'cleanup' as AutoSummonMode, icon: 'cleanup' as PixelIconId, label: t('autoModeCleanup') },
      { id: 'cursor' as AutoSummonMode, icon: 'cursor_tap' as PixelIconId, label: t('autoModeCursor') },
      { id: 'beacon' as AutoSummonMode, icon: 'beacon' as PixelIconId, label: t('autoModeBeacon') },
      { id: 'nest' as AutoSummonMode, icon: 'center' as PixelIconId, label: t('autoModeNest') }
    ]) {
      const mBtn = document.createElement('button');
      mBtn.className = `auto-mode-chip${curMode === m.id ? ' active' : ''}`;
      mBtn.innerHTML = `${renderPixelIcon(m.icon)}<span>${escapeHtml(m.label)}</span>`;
      mBtn.addEventListener('click', () => {
        skillTree.updateSettings({ autoSummonMode: m.id });
        this.renderSettingsContent();
        if (this.autoPopoverOpen) this.renderAutoPopover();
        this.sync();
      });
      modesRow.appendChild(mBtn);
    }
    autoGroup.appendChild(modesRow);

    const antsRow = document.createElement('div');
    antsRow.className = 'auto-pop-ants';
    for (const id of PLAYABLE_ANTS) {
      if (id === 'phantom' && !skillTree.state.secretAntUnlocked) continue;
      const cfg = ANT_TYPES[id];
      const enabled = Boolean(s.autoSummonTypes[id]);
      const iconType: SkillIcon = id === 'queen' ? 'queen' : id === 'compass' ? 'compass' : id === 'phantom' ? 'phase' : 'ant';
      const chip = document.createElement('button');
      chip.className = `auto-ant-chip${enabled ? ' enabled' : ''}`;
      chip.style.setProperty('--ant-color', cfg.color);
      chip.innerHTML = `
        <span class="auto-ant-ico">${renderSkillSvg(iconType)}</span>
        <span class="auto-ant-name">${escapeHtml(loc(cfg.shortName, cfg.shortNameEn))}</span>
        <span class="auto-ant-state">${enabled ? '✓' : '—'}</span>
      `;
      chip.addEventListener('click', () => {
        const nextTypes = { ...skillTree.state.settings.autoSummonTypes, [id]: !enabled };
        skillTree.updateSettings({ autoSummonTypes: nextTypes });
        this.renderSettingsContent();
        if (this.autoPopoverOpen) this.renderAutoPopover();
        this.sync();
      });
      antsRow.appendChild(chip);
    }
    autoGroup.appendChild(antsRow);
    this.modalBodyEl.appendChild(autoGroup);

    // 4b. Save Transfer (Export / Import Player Code SA1-...)
    const saveBox = document.createElement('div');
    saveBox.className = 'settings-group save-transfer-box';
    saveBox.innerHTML = `
      <div class="card-row-title">${t('saveTransferTitle')}</div>
      <div class="card-row-desc">${t('saveTransferDesc')}</div>
    `;
    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.id = 'settings-save-code-input';
    codeInput.className = 'save-code-input';
    codeInput.placeholder = t('saveCodePlaceholder');
    codeInput.autocomplete = 'off';
    codeInput.spellcheck = false;
    codeInput.addEventListener('focus', () => {
      if (codeInput.value.startsWith('SA1-')) codeInput.select();
    });
    saveBox.appendChild(codeInput);

    const saveActions = document.createElement('div');
    saveActions.className = 'save-transfer-actions';

    const copyBtn = document.createElement('button');
    copyBtn.id = 'settings-save-copy-btn';
    copyBtn.type = 'button';
    copyBtn.className = 'action-btn primary';
    copyBtn.textContent = t('saveCopyBtn');
    copyBtn.addEventListener('click', async () => {
      const code = skillTree.exportSaveCode();
      codeInput.value = code;
      codeInput.focus();
      codeInput.select();
      let copied = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
      }
      this.engine.audio.playCrystal();
      this.showToast(copied ? t('saveCopiedToast') : t('saveCopiedManualToast'));
    });

    const importBtn = document.createElement('button');
    importBtn.id = 'settings-save-import-btn';
    importBtn.type = 'button';
    importBtn.className = 'action-btn';
    importBtn.textContent = t('saveImportBtn');
    importBtn.addEventListener('click', () => {
      const res = skillTree.importSaveCode(codeInput.value);
      if (!res.ok) {
        const errKey =
          res.reason === 'empty'
            ? 'saveImportErrEmpty'
            : res.reason === 'checksum'
              ? 'saveImportErrChecksum'
              : res.reason === 'format'
                ? 'saveImportErrFormat'
                : 'saveImportErrData';
        this.showToast(t(errKey));
        return;
      }
      this.engine.clearSavedRun();
      const importedSkin = skillTree.state.settings.selectedSkin || 'classic';
      this.menuBg.setSkin(importedSkin);
      this.applySkinTheme(importedSkin);
      this.engine.audio.applySettings(skillTree.state.settings);
      if (skillTree.state.completedLevels.length > 0 || skillTree.state.career.antsSpawned >= 6) {
        this.tutorialStep = 'done';
        try {
          localStorage.setItem(HINTS_DONE_KEY, '1');
        } catch {
          // Ignore
        }
      }
      if (this.mode === 'classic') {
        const targetLvl = skillTree.isLevelUnlocked(skillTree.state.currentLevelId)
          ? skillTree.state.currentLevelId
          : skillTree.getHighestUnlockedLevelId();
        this.engine.loadLevel(targetLvl, true);
        this.engine.clearSavedRun();
      }
      this.engine.audio.playShopPurchase();
      this.syncMenuSummary();
      this.sync();
      this.openSaveImportedModal(res.summary);
    });

    saveActions.appendChild(copyBtn);
    saveActions.appendChild(importBtn);
    saveBox.appendChild(saveActions);
    this.modalBodyEl.appendChild(saveBox);

    // 5. Reset Progress
    const resetRow = document.createElement('div');
    resetRow.className = 'card-row';
    resetRow.innerHTML = `<div class="card-row-info"><div class="card-row-title">${t('setResetTitle')}</div><div class="card-row-desc">${t('setResetDesc')}</div></div>`;
    const resetBtn = document.createElement('button');
    resetBtn.className = 'action-btn danger';
    resetBtn.textContent = t('setResetBtn');
    resetBtn.addEventListener('click', () => {
      skillTree.resetAllProgress();
      this.engine.clearSavedRun();
      this.menuBg.setSkin('classic');
      this.applySkinTheme('classic');
      this.tutorialStep = 'launch';
      try {
        localStorage.removeItem(HINTS_DONE_KEY);
        localStorage.removeItem(HINT_FIRST_CRYSTAL_KEY);
        localStorage.removeItem(HINT_WARRIOR_DRAG_KEY);
        localStorage.removeItem(HINT_BEACON_KEY);
        localStorage.removeItem('sugar_ants_parasite_tip_v1');
      } catch {
        // Ignore
      }
      this.beaconHintShownThisSession = false;
      this.engine.loadLevel(LEVELS[0].id, true);
      this.engine.clearSavedRun();
      this.showToast(t('setResetToast'));
      this.syncMenuSummary();
      this.sync();
      this.closeModal();
    });
    resetRow.appendChild(resetBtn);
    this.modalBodyEl.appendChild(resetRow);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function hashRoomCode(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1_000_000;
}
