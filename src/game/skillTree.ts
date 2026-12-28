import { DEMO_MAX_LEVELS, isDemoVersion } from '../core/buildConfig';
import { setLang } from '../core/i18n';
import { LEVELS } from '../core/levels';
import {
  AchievementDef,
  AntSkinId,
  AutoSummonMode,
  BlessingId,
  CareerStats,
  ChallengeDef,
  ChallengeId,
  DisplayMode,
  DoctrineId,
  GameSettings,
  LevelRecord,
  MutationId,
  PlayableAntId,
  ResolutionId,
  SaveState,
  SkillBranch,
  SkillNodeDef,
  TrailStyleId
} from '../core/types';
import { findNewlyEarnedAchievements, getAchievementById } from './achievements';
import { getBlessingById } from './blessings';
import { getChallengeById } from './challenges';
import { getDoctrineDef } from './doctrines';

const STORAGE_KEY = isDemoVersion ? 'sugar_ants_save_demo_v3' : 'sugar_ants_save_v3';

export const BRANCH_COLORS: Record<
  SkillBranch,
  { main: string; glow: string; bg: string; label: string; labelEn: string }
> = {
  worker: {
    main: '#3ce87a',
    glow: 'rgba(60, 232, 122, 0.45)',
    bg: 'rgba(20, 72, 38, 0.55)',
    label: 'Рабочий',
    labelEn: 'Worker'
  },
  warrior: {
    main: '#ff6b2b',
    glow: 'rgba(255, 107, 43, 0.48)',
    bg: 'rgba(85, 32, 12, 0.55)',
    label: 'Воин',
    labelEn: 'Warrior'
  },
  scout: {
    main: '#35d6ff',
    glow: 'rgba(53, 214, 255, 0.45)',
    bg: 'rgba(14, 62, 82, 0.55)',
    label: 'Разведчик',
    labelEn: 'Scout'
  },
  queen: {
    main: '#e04bff',
    glow: 'rgba(224, 75, 255, 0.45)',
    bg: 'rgba(72, 18, 86, 0.55)',
    label: 'Матка',
    labelEn: 'Queen'
  },
  colony: {
    main: '#ffd845',
    glow: 'rgba(255, 216, 69, 0.45)',
    bg: 'rgba(78, 64, 14, 0.55)',
    label: 'Колония',
    labelEn: 'Colony'
  },
  phantom: {
    main: '#7cf2ff',
    glow: 'rgba(124, 242, 255, 0.48)',
    bg: 'rgba(22, 42, 74, 0.58)',
    label: 'Фазовый',
    labelEn: 'Phase Ant'
  }
};

export const SKILL_NODES: SkillNodeDef[] = [
  // CENTER — Worker (Green)
  {
    id: 'worker_root',
    gx: 0,
    gy: 0,
    branch: 'worker',
    shape: 'square',
    icon: 'ant',
    category: 'Базовый муравей',
    categoryEn: 'Base Ant',
    title: 'Рабочий',
    titleEn: 'Worker',
    description: 'Выносливый копатель мягких и средних пород.',
    descriptionEn: 'Enduring digger for soil and medium rock.',
    cost: 0,
    maxRank: 1,
    requires: []
  },
  {
    id: 'worker_spd',
    gx: 1,
    gy: 0,
    branch: 'worker',
    shape: 'square',
    icon: 'speed',
    category: 'Рабочий',
    categoryEn: 'Worker',
    title: 'Проворные лапки',
    titleEn: 'Nimble Legs',
    description: '+22% к скорости движения и частоте укусов Рабочего.',
    descriptionEn: '+22% Worker movement speed and bite rate.',
    cost: 1,
    maxRank: 3,
    requires: ['worker_root']
  },
  {
    id: 'worker_dmg',
    gx: 0,
    gy: 1,
    branch: 'worker',
    shape: 'square',
    icon: 'sword',
    category: 'Рабочий',
    categoryEn: 'Worker',
    title: 'Крепкие жвалы',
    titleEn: 'Strong Jaws',
    description: '+1 к урону каждого укуса Рабочего.',
    descriptionEn: '+1 damage per Worker bite.',
    cost: 1,
    maxRank: 3,
    requires: ['worker_root']
  },
  {
    id: 'worker_life',
    gx: 0,
    gy: -1,
    branch: 'worker',
    shape: 'square',
    icon: 'hourglass',
    category: 'Рабочий',
    categoryEn: 'Worker',
    title: 'Долгожитель',
    titleEn: 'Longevity',
    description: '+35% к длительности жизни Рабочих.',
    descriptionEn: '+35% Worker lifespan.',
    cost: 2,
    maxRank: 3,
    requires: ['worker_root']
  },
  {
    id: 'worker_cap',
    gx: 1,
    gy: -1,
    branch: 'worker',
    shape: 'square',
    icon: 'swarm',
    category: 'Рабочий',
    categoryEn: 'Worker',
    title: 'Больше рабочих',
    titleEn: 'Expanded Workforce',
    description: '+2 к максимуму одновременно активных Рабочих.',
    descriptionEn: '+2 maximum active Workers.',
    cost: 2,
    maxRank: 4,
    requires: ['worker_spd', 'worker_life']
  },
  {
    id: 'worker_evo',
    gx: 1,
    gy: -2,
    branch: 'worker',
    shape: 'circle',
    icon: 'evo',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Титан-труженик',
    titleEn: 'Titan Worker',
    description: '+12% скорость, +1 урон, +1 лимит, шире ход и 15% шанс импульса по соседям.',
    descriptionEn: '+12% speed, +1 dmg, +1 cap, wider tunnel & 15% AoE pulse.',
    cost: 15,
    maxRank: 1,
    requires: ['worker_cap'],
    requiredLevelIndex: 0,
    exclusiveWith: 'worker_evo_rider'
  },
  {
    id: 'worker_evo_rider',
    gx: 2,
    gy: -2,
    branch: 'worker',
    shape: 'circle',
    icon: 'swarm',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Муравей-наездник',
    titleEn: 'Ant Rider',
    description: 'Лимит Рабочих ÷2. Садится на союзника и усиливает все его статы и эволюцию на +25%.',
    descriptionEn: 'Worker cap ÷2. Mounts an allied ant, boosting all its stats & evolution by +25%.',
    cost: 50,
    maxRank: 1,
    requires: ['worker_cap'],
    requiredLevelIndex: 1,
    exclusiveWith: 'worker_evo'
  },
  {
    id: 'worker_mastery',
    gx: 2,
    gy: -1,
    branch: 'worker',
    shape: 'diamond',
    icon: 'sword',
    category: 'Мастерство Рабочего',
    categoryEn: 'Worker Mastery',
    title: 'Алмазные мандибулы',
    titleEn: 'Diamond Mandibles',
    description: '+1 урон по твёрдой породе и 20% шанс крита ×2.',
    descriptionEn: '+1 dmg vs dense rock & 20% chance for ×2 crit.',
    cost: 24,
    maxRank: 1,
    requires: ['worker_cap'],
    requiredClearLevelIndex: 1
  },

  // LEFT — Warrior (Orange/Red — balanced heavy line-breaker!)
  {
    id: 'warrior_unlock',
    gx: -1,
    gy: 0,
    branch: 'warrior',
    shape: 'square',
    icon: 'ant',
    category: 'Новый муравей',
    categoryEn: 'New Ant',
    title: 'Муравей-воин',
    titleEn: 'Warrior Ant',
    description: 'Тяжёлый таран по прямой, бьёт по площади. +1 ♦ к кристаллам.',
    descriptionEn: 'Heavy directional ram with AoE cleave. +1 ♦ per crystal.',
    cost: 3,
    maxRank: 1,
    requires: ['worker_root']
  },
  {
    id: 'warrior_dmg',
    gx: -2,
    gy: 0,
    branch: 'warrior',
    shape: 'square',
    icon: 'sword',
    category: 'Воин',
    categoryEn: 'Warrior',
    title: 'Сокрушительный удар',
    titleEn: 'Crushing Blow',
    description: '+1 к урону Воина по всем задетым блокам.',
    descriptionEn: '+1 Warrior damage to all hit blocks.',
    cost: 3,
    maxRank: 4,
    requires: ['warrior_unlock']
  },
  {
    id: 'warrior_cleave',
    gx: -3,
    gy: 0,
    branch: 'warrior',
    shape: 'diamond',
    icon: 'cleave',
    category: 'Воин',
    categoryEn: 'Warrior',
    title: 'Широкий захват',
    titleEn: 'Wide Cleave',
    description: '+0.85 радиуса удара Воина за ранг.',
    descriptionEn: '+0.85 Warrior strike radius per rank.',
    cost: 4,
    maxRank: 3,
    requires: ['warrior_dmg']
  },
  {
    id: 'warrior_evo',
    gx: -3,
    gy: 1,
    branch: 'warrior',
    shape: 'circle',
    icon: 'evo',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Расщепляющий таран',
    titleEn: 'Wall-Splitter',
    description: 'Первый удар о нерушимую стену выпускает 2 фланкеров вдоль контура (×0.5 силы).',
    descriptionEn: 'First wall hit splits off 2 wall-hugging flankers (0.5× strength).',
    cost: 20,
    maxRank: 1,
    requires: ['warrior_cleave'],
    requiredLevelIndex: 2,
    exclusiveWith: 'warrior_evo_seismic'
  },
  {
    id: 'warrior_evo_seismic',
    gx: -3,
    gy: 2,
    branch: 'warrior',
    shape: 'circle',
    icon: 'cleave',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Сейсмический молот',
    titleEn: 'Seismic Hammer',
    description: 'Каждый 2-й удар бьёт боковыми сейсмическими волнами (4–5 пикс.) влево и вправо по породе.',
    descriptionEn: 'Every 2nd strike blasts sideways seismic shockwaves (4–5px) left & right into rock.',
    cost: 24,
    maxRank: 1,
    requires: ['warrior_spd'],
    requiredLevelIndex: 5,
    exclusiveWith: 'warrior_evo'
  },
  {
    id: 'warrior_cap',
    gx: -1,
    gy: 1,
    branch: 'warrior',
    shape: 'square',
    icon: 'swarm',
    category: 'Воин',
    categoryEn: 'Warrior',
    title: 'Отряд воинов',
    titleEn: 'Warrior Squad',
    description: '+1 к максимуму активных Воинов в колонии.',
    descriptionEn: '+1 maximum active Warriors.',
    cost: 3,
    maxRank: 3,
    requires: ['warrior_unlock']
  },
  {
    id: 'warrior_spd',
    gx: -2,
    gy: 1,
    branch: 'warrior',
    shape: 'square',
    icon: 'speed',
    category: 'Воин',
    categoryEn: 'Warrior',
    title: 'Натиск',
    titleEn: 'Relentless Charge',
    description: '+20% к скорости шага и частоте ударов Воина.',
    descriptionEn: '+20% Warrior stride speed and attack cadence.',
    cost: 3,
    maxRank: 3,
    requires: ['warrior_dmg', 'warrior_cap']
  },
  {
    id: 'warrior_mastery',
    gx: -2,
    gy: 2,
    branch: 'warrior',
    shape: 'diamond',
    icon: 'cleave',
    category: 'Мастерство Воина',
    categoryEn: 'Warrior Mastery',
    title: 'Сейсмический пролом',
    titleEn: 'Seismic Shatter',
    description: '+2 урона Воина и +30% по обсидиану, базальту, магме и паразитам.',
    descriptionEn: '+2 Warrior dmg & +30% vs Obsidian, Basalt, Magma & parasites.',
    cost: 36,
    maxRank: 1,
    requires: ['warrior_spd'],
    requiredClearLevelIndex: 2
  },

  // RIGHT / LOWER-RIGHT — Scout (Cyan)
  {
    id: 'scout_unlock',
    gx: 1,
    gy: 1,
    branch: 'scout',
    shape: 'square',
    icon: 'bounce',
    category: 'Новый муравей',
    categoryEn: 'New Ant',
    title: 'Муравей-разведчик',
    titleEn: 'Scout Ant',
    description: 'Быстрый рикошетчик для разведки. +1 ♦ к кристаллам.',
    descriptionEn: 'Fast ricochet explorer. +1 ♦ per crystal.',
    cost: 2,
    maxRank: 1,
    requires: ['worker_spd', 'worker_dmg']
  },
  {
    id: 'scout_spd',
    gx: 2,
    gy: 1,
    branch: 'scout',
    shape: 'square',
    icon: 'speed',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Реактивный бег',
    titleEn: 'Jet Dash',
    description: '+17% к скорости полёта и рикошетов Разведчика.',
    descriptionEn: '+17% Scout dash and ricochet velocity.',
    cost: 2,
    maxRank: 4,
    requires: ['scout_unlock']
  },
  {
    id: 'scout_poison',
    gx: 3,
    gy: 1,
    branch: 'scout',
    shape: 'diamond',
    icon: 'poison',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Ядовитый рикошет',
    titleEn: 'Venomous Ricochet',
    description: 'Отравляет блоки при отскоке на 4.5с (до 3.5 урона/сек).',
    descriptionEn: 'Coats bounced blocks in acid for 4.5s (up to 3.5 DPS).',
    cost: 3,
    maxRank: 3,
    requires: ['scout_spd']
  },
  {
    id: 'scout_evo',
    gx: 3,
    gy: 2,
    branch: 'scout',
    shape: 'circle',
    icon: 'evo',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Кислотный залп',
    titleEn: 'Acid Volley',
    description: 'Касание союзника выпускает 3–4 самонаводящихся кислотных брызга.',
    descriptionEn: 'Touching any ally fires 3–4 homing Acid Globules.',
    cost: 20,
    maxRank: 1,
    requires: ['scout_poison'],
    requiredLevelIndex: 3,
    exclusiveWith: 'scout_evo_plasma'
  },
  {
    id: 'scout_evo_plasma',
    gx: 3,
    gy: 3,
    branch: 'scout',
    shape: 'circle',
    icon: 'bounce',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Плазменный рикошет',
    titleEn: 'Plasma Ricochet',
    description: 'Отскоки копят до 6 стаков (+35% урона); каждый 3-й пробивает стену лучом (4 пикс.).',
    descriptionEn: 'Bounces stack +35% dmg (max 6); every 3rd fires a piercing 4px beam.',
    cost: 24,
    maxRank: 1,
    requires: ['scout_cap'],
    requiredLevelIndex: 6,
    exclusiveWith: 'scout_evo'
  },
  {
    id: 'scout_dmg',
    gx: 1,
    gy: 2,
    branch: 'scout',
    shape: 'square',
    icon: 'sword',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Острая тычка',
    titleEn: 'Piercing Strike',
    description: '+1 к урону каждого рикошета Разведчика.',
    descriptionEn: '+1 damage on every Scout bounce impact.',
    cost: 3,
    maxRank: 3,
    requires: ['scout_unlock']
  },
  {
    id: 'scout_cap',
    gx: 2,
    gy: 2,
    branch: 'scout',
    shape: 'square',
    icon: 'swarm',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Стая разведчиков',
    titleEn: 'Scout Pack',
    description: '+2 к максимуму активных Разведчиков.',
    descriptionEn: '+2 maximum active Scouts.',
    cost: 3,
    maxRank: 3,
    requires: ['scout_spd', 'scout_dmg']
  },
  {
    id: 'scout_mastery',
    gx: 2,
    gy: 3,
    branch: 'scout',
    shape: 'diamond',
    icon: 'poison',
    category: 'Мастерство Разведчика',
    categoryEn: 'Scout Mastery',
    title: 'Едкая кислота',
    titleEn: 'Corrosive Venom',
    description: '+45% к урону яда и +2с длительности разъедания.',
    descriptionEn: '+45% venom DPS & +2s acid duration.',
    cost: 36,
    maxRank: 1,
    requires: ['scout_cap'],
    requiredClearLevelIndex: 3
  },
  {
    id: 'scout_life',
    gx: 2,
    gy: 0,
    branch: 'scout',
    shape: 'square',
    icon: 'hourglass',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Дальний рейд',
    titleEn: 'Long Expedition',
    description: '+40% к времени жизни Разведчика.',
    descriptionEn: '+40% Scout lifespan.',
    cost: 3,
    maxRank: 3,
    requires: ['scout_spd']
  },

  // BOTTOM — Queen (Magenta; all Queen upgrades +25% cost!)
  {
    id: 'queen_unlock',
    gx: 0,
    gy: 2,
    branch: 'queen',
    shape: 'square',
    icon: 'queen',
    category: 'Новый муравей',
    categoryEn: 'New Ant',
    title: 'Матка',
    titleEn: 'Queen Ant',
    description: 'Рождает выводок и бафает союзников (+35% скор., +1 урон). +1 ♦ к кристаллам.',
    descriptionEn: 'Hatches brood & buffs nearby ants (+35% spd, +1 dmg). +1 ♦ per crystal.',
    cost: 7,
    maxRank: 1,
    requires: ['worker_dmg', 'scout_unlock']
  },
  {
    id: 'queen_rate',
    gx: 0,
    gy: 3,
    branch: 'queen',
    shape: 'square',
    icon: 'brood',
    category: 'Матка',
    categoryEn: 'Queen',
    title: 'Плодовитость',
    titleEn: 'Fertility',
    description: 'Матка выпускает маленьких муравьёв на 17% чаще.',
    descriptionEn: 'Queens hatch mini-ant brood 17% more often.',
    cost: 5,
    maxRank: 3,
    requires: ['queen_unlock']
  },
  {
    id: 'queen_mastery',
    gx: 1,
    gy: 3,
    branch: 'queen',
    shape: 'diamond',
    icon: 'sword',
    category: 'Мастерство Матки',
    categoryEn: 'Queen Mastery',
    title: 'Королевская мощь',
    titleEn: 'Royal Might',
    description: '+1 урон ауры, +2 урона выводку, +6 урона взрывным жучкам.',
    descriptionEn: '+1 aura dmg, +2 brood dmg & +6 beetle blast dmg.',
    cost: 45,
    maxRank: 1,
    requires: ['queen_rate'],
    requiredClearLevelIndex: 4
  },
  {
    id: 'queen_brood_dmg',
    gx: -1,
    gy: 2,
    branch: 'queen',
    shape: 'square',
    icon: 'sword',
    category: 'Матка',
    categoryEn: 'Queen',
    title: 'Зубастый выводок',
    titleEn: 'Fierce Brood',
    description: '+1 к урону маленьких муравьёв Матки.',
    descriptionEn: '+1 damage for Queen mini-ant brood.',
    cost: 5,
    maxRank: 3,
    requires: ['queen_unlock']
  },
  {
    id: 'queen_brood_life',
    gx: -1,
    gy: 3,
    branch: 'queen',
    shape: 'square',
    icon: 'hourglass',
    category: 'Матка',
    categoryEn: 'Queen',
    title: 'Королевская свита',
    titleEn: 'Royal Retinue',
    description: '+1 к лимиту Маток и +25% к жизни маленьких муравьёв.',
    descriptionEn: '+1 max active Queens and +25% brood lifespan.',
    cost: 6,
    maxRank: 3,
    requires: ['queen_rate', 'queen_brood_dmg']
  },
  {
    id: 'queen_evo',
    gx: -1,
    gy: 4,
    branch: 'queen',
    shape: 'circle',
    icon: 'evo',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Императрица роя',
    titleEn: 'Swarm Empress',
    description: 'Аура ×2 выжигает породу и паразитов вокруг Матки + 10% взрывной жучок (×1.5 радиус).',
    descriptionEn: '×2 aura burns nearby rock & parasites + 10% Exploding Beetle (1.5× radius).',
    cost: 31,
    maxRank: 1,
    requires: ['queen_brood_life'],
    requiredLevelIndex: 4,
    exclusiveWith: 'queen_evo_matriarch'
  },
  {
    id: 'queen_evo_beetle_amp',
    gx: -2,
    gy: 4,
    branch: 'queen',
    shape: 'diamond',
    icon: 'cleave',
    category: 'Матка • Ветка Императрицы',
    categoryEn: 'Queen • Empress Upgrade',
    title: 'Взрывная кладка',
    titleEn: 'Volatile Hatchery',
    description: '+3% шанс жучка, +0.9 радиуса и +4 урона взрыва за ранг.',
    descriptionEn: '+3% beetle chance, +0.9 radius & +4 blast dmg per rank.',
    cost: 15,
    maxRank: 3,
    requires: ['queen_evo']
  },
  {
    id: 'queen_evo_matriarch',
    gx: 0,
    gy: 4,
    branch: 'queen',
    shape: 'circle',
    icon: 'queen',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Матриарх-титан',
    titleEn: 'Brood Matriarch',
    description: 'Кладка ×1.65, аура +2 урона союзникам, выводок +2 урона и +50% жизни.',
    descriptionEn: 'Hatch rate ×1.65, aura +2 dmg, brood +2 dmg & +50% lifespan.',
    cost: 31,
    maxRank: 1,
    requires: ['queen_brood_life'],
    requiredLevelIndex: 4,
    exclusiveWith: 'queen_evo'
  },
  {
    id: 'queen_evo_aura_amp',
    gx: 1,
    gy: 4,
    branch: 'queen',
    shape: 'diamond',
    icon: 'brood',
    category: 'Матка • Ветка Матриарха',
    categoryEn: 'Queen • Matriarch Upgrade',
    title: 'Королевский указ',
    titleEn: 'Royal Decree',
    description: '+12% к скорости ауры за ранг, +1 лимит Маток на 3-м ранге.',
    descriptionEn: '+12% aura speed per rank, +1 max Queen at Rank 3.',
    cost: 15,
    maxRank: 3,
    requires: ['queen_evo_matriarch']
  },

  // UPPER-LEFT — Secret Phase Ant Branch (Compact gy=-1..-2 layout so it NEVER clips!)
  {
    id: 'phantom_dmg',
    gx: -1,
    gy: -1,
    branch: 'phantom',
    shape: 'square',
    icon: 'phase',
    category: 'Фазовый муравей',
    categoryEn: 'Phase Ant',
    title: 'Фазовый импульс',
    titleEn: 'Phase Pulse',
    description: '+1 урон и +15% скорость Фазового (Разлом: +20% скор., +1 урон союзникам).',
    descriptionEn: '+1 dmg & +15% speed (Rift buffs allies: +20% spd, +1 dmg).',
    cost: 6,
    maxRank: 2,
    requires: ['worker_root']
  },
  {
    id: 'phantom_cap',
    gx: -2,
    gy: -1,
    branch: 'phantom',
    shape: 'square',
    icon: 'swarm',
    category: 'Фазовый муравей',
    categoryEn: 'Phase Ant',
    title: 'Квантовый рой',
    titleEn: 'Quantum Swarm',
    description: '+1 лимит Фазовых и −0.8с к перезарядке скачка.',
    descriptionEn: '+1 max Phase Ants & -0.8s blink cooldown.',
    cost: 5,
    maxRank: 2,
    requires: ['phantom_dmg']
  },
  {
    id: 'phantom_mastery',
    gx: -3,
    gy: -1,
    branch: 'phantom',
    shape: 'diamond',
    icon: 'phase',
    category: 'Мастерство Фазового',
    categoryEn: 'Phase Mastery',
    title: 'Квантовый резонанс',
    titleEn: 'Quantum Resonance',
    description: '+2 урона Фазового, +25% урона эволюции и +1.2 пикс. радиуса.',
    descriptionEn: '+2 Phase dmg, +25% evo damage & +1.2 px pulse radius.',
    cost: 45,
    maxRank: 1,
    requires: ['phantom_cap'],
    requiredClearLevelIndex: 5
  },
  {
    id: 'phantom_evo',
    gx: -2,
    gy: -2,
    branch: 'phantom',
    shape: 'circle',
    icon: 'evo',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Квантовые искры',
    titleEn: 'Quantum Sparks',
    description: 'Постоянные искры (+20% силы) вокруг Фазового бьют породу и паразитов.',
    descriptionEn: 'Continuous sparks (+20% power) arc into nearby rock & parasites.',
    cost: 30,
    maxRank: 1,
    requires: ['phantom_cap'],
    exclusiveWith: 'phantom_evo_rift'
  },
  {
    id: 'phantom_sparks_amp',
    gx: -3,
    gy: -2,
    branch: 'phantom',
    shape: 'diamond',
    icon: 'cleave',
    category: 'Фазовый • Ветка Искр',
    categoryEn: 'Phase • Sparks Upgrade',
    title: 'Перегрузка искр',
    titleEn: 'Spark Overload',
    description: '+2 урона и +1.4 пикс. радиуса искр за ранг.',
    descriptionEn: '+2 spark dmg & +1.4 px radius per rank.',
    cost: 12,
    maxRank: 3,
    requires: ['phantom_evo']
  },
  {
    id: 'phantom_evo_rift',
    gx: -1,
    gy: -2,
    branch: 'phantom',
    shape: 'circle',
    icon: 'phase',
    category: 'Эволюция • 1 из 2',
    categoryEn: 'Evolution • 1 of 2',
    title: 'Разлом сингулярности',
    titleEn: 'Singularity Rift',
    description: 'Скачок +60%, КД −1.2с, взрыв на старте и финише, Разлом +30% скор. / +2 урона.',
    descriptionEn: '+60% blink range, -1.2s CD, blast on both ends, Rift +30% spd / +2 dmg.',
    cost: 30,
    maxRank: 1,
    requires: ['phantom_cap'],
    exclusiveWith: 'phantom_evo'
  },
  {
    id: 'phantom_rift_amp',
    gx: 0,
    gy: -2,
    branch: 'phantom',
    shape: 'diamond',
    icon: 'radar',
    category: 'Фазовый • Ветка Разлома',
    categoryEn: 'Phase • Rift Upgrade',
    title: 'Эхо разлома',
    titleEn: 'Rift Resonance',
    description: '+0.7 радиуса, +3 урона взрыва и +2с жизни Разлома за ранг.',
    descriptionEn: '+0.7 radius, +3 blast dmg & +2s Rift duration per rank.',
    cost: 12,
    maxRank: 3,
    requires: ['phantom_evo_rift']
  },

  // SIDE PANEL — General Colony Upgrades (Displayed as Matching Glowing Skill Cells!)
  {
    id: 'colony_life',
    gx: -10,
    gy: 0,
    branch: 'colony',
    shape: 'square',
    icon: 'hourglass',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Долгая жизнь',
    titleEn: 'Enduring Colony',
    description: '+25% к времени жизни ВСЕХ муравьёв в колонии.',
    descriptionEn: '+25% lifespan for ALL ants in your colony.',
    cost: 3,
    maxRank: 4,
    requires: []
  },
  {
    id: 'colony_armor',
    gx: -10,
    gy: 1,
    branch: 'colony',
    shape: 'square',
    icon: 'cleave',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Камнееды',
    titleEn: 'Stone Eaters',
    description: '+1 бонусный урон всех муравьёв по плотной глине, камню и обсидиану.',
    descriptionEn: '+1 bonus damage for all ants against dense Clay, Stone, and Obsidian.',
    cost: 8,
    maxRank: 3,
    requires: []
  },
  {
    id: 'all_vision',
    gx: -10,
    gy: 2,
    branch: 'colony',
    shape: 'square',
    icon: 'radar',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Чутьё колонии',
    titleEn: 'Colony Sense',
    description: '+5 пикс. к обзору кристаллов и находок за ранг.',
    descriptionEn: '+5 px crystal & find vision radius per rank.',
    cost: 3,
    maxRank: 3,
    requires: []
  },
  {
    id: 'all_beacon',
    gx: -10,
    gy: 3,
    branch: 'colony',
    shape: 'square',
    icon: 'beacon',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Мощные феромоны',
    titleEn: 'Potent Pheromones',
    description: 'Маяк: +10с длительность, −15с КД, +8% скорость к нему за ранг.',
    descriptionEn: 'Beacon: +10s duration, -15s CD & +8% speed toward it per rank.',
    cost: 3,
    maxRank: 4,
    requires: []
  },
  {
    id: 'colony_synergy',
    gx: -10,
    gy: 4,
    branch: 'colony',
    shape: 'diamond',
    icon: 'swarm',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Синергия роя',
    titleEn: 'Swarm Synergy',
    description: '+1 урон муравьям, если рядом копает другой класс.',
    descriptionEn: '+1 dmg when digging near another ant class.',
    cost: 6,
    maxRank: 2,
    requires: [],
    requiredLevelIndex: 5
  },
  {
    id: 'colony_express',
    gx: -10,
    gy: 5,
    branch: 'colony',
    shape: 'square',
    icon: 'speed',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Экспресс-тоннели',
    titleEn: 'Tunnel Express',
    description: '+17% к скорости бега всех муравьёв по открытым тоннелям.',
    descriptionEn: '+17% sprint speed through open tunnels for all ants.',
    cost: 6,
    maxRank: 2,
    requires: [],
    requiredLevelIndex: 7
  },
  {
    id: 'colony_quantum_cap',
    gx: -10,
    gy: 6,
    branch: 'colony',
    shape: 'diamond',
    icon: 'phase',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Квантовый усилитель',
    titleEn: 'Quantum Amplifier',
    description: '+10% (мин. +1) к лимиту всех классов муравьёв.',
    descriptionEn: '+10% (min +1) max cap for all ant classes.',
    cost: 10,
    maxRank: 2,
    requires: [],
    requiredLevelIndex: 8
  }
];

export interface ColonyStats {
  globalLifeMult: number;
  globalSpeedMult: number;
  globalDmgMult: number;
  globalDmgBonus: number;
  alchemyMult?: number;
  doctrineRadiusMult?: number;
  doctrineDisableAuto?: boolean;
  doctrineDisableBeacon?: boolean;
  doctrineDisableCompass?: boolean;
  doctrineQueenAuraMult?: number;
  doctrineExtraFindsMult?: number;
  visionBonusPx: number;
  beaconDurationSec: number;
  beaconCooldownSec: number;
  beaconTunnelSpeedMult: number;
  beaconForwardSpawn: boolean;
  tunnelSpeedMult: number;
  swarmSynergyDmg: number;
  outpostSpawnRateMult: number;
  venomMult: number;
  riftDurationSec: number;
  parasiteDmgMult: number;
  parasiteBonusSp: number;
  seismicSteps: boolean;
  beaconSurge: boolean;
  cocoonCount: number;
  sugarDustDurationSec: number;
  sporeChainBlessing: boolean;
  magneticCrystalBlessing: boolean;
  titanJawsBlessing?: boolean;
  crystalBonus: number;
  crystalLuckChance: number;
  hardBlockBonusDmg: number;
  queenAnomaly: boolean;
  farSense: boolean;
  compassCooldownSec: number;
  compassDuration: number;
  worker: { speedMult: number; dmgBonus: number; dmgMult?: number; lifeMult: number; maxActive: number; evolved: boolean; riderEvolved?: boolean; mastery?: boolean };
  warrior: { speedMult: number; dmgBonus: number; dmgMult?: number; radiusBonus: number; maxActive: number; evolved: boolean; seismicEvolved?: boolean; mastery?: boolean };
  scout: { speedMult: number; dmgBonus: number; dmgMult?: number; lifeMult: number; maxActive: number; poisonRank: number; evolved: boolean; plasmaEvolved?: boolean; mastery?: boolean };
  queen: {
    spawnRateMult: number;
    broodDmgBonus: number;
    broodLifeMult: number;
    maxActive: number;
    evolved: boolean;
    burnAura?: boolean;
    matriarchEvolved?: boolean;
    mastery?: boolean;
    auraSpeedMult?: number;
    auraDmgBonus?: number;
    beetleChance?: number;
    beetleDmgBonus?: number;
    beetleRadiusBonus?: number;
  };
  phantom?: {
    speedMult: number;
    dmgBonus: number;
    dmgMult?: number;
    maxActive: number;
    blinkCdSec: number;
    blinkRangeMult?: number;
    evolved: boolean;
    riftEvolved?: boolean;
    mastery?: boolean;
    sparkDmgBonus: number;
    sparkRadius: number;
    riftBlastRadius?: number;
    riftBlastDmg?: number;
    riftBonusSec?: number;
  };
}

export function createDefaultAutoSummonTypes(): Record<PlayableAntId, boolean> {
  return {
    worker: true,
    warrior: true,
    scout: true,
    queen: true,
    compass: false,
    phantom: true
  };
}

function createDefaultSettings(): GameSettings {
  const browserLang = typeof navigator !== 'undefined' ? (navigator.language || '') : '';
  const defaultLanguage: GameSettings['language'] = /^ru\b/i.test(browserLang) ? 'ru' : 'en';
  return {
    language: defaultLanguage,
    soundtrack: 'emerald',
    autoSwitchTrack: true,
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.42,
    sfxVolume: 0.9,
    autoSummon: false,
    autoSummonMode: 'smart',
    autoSummonTypes: createDefaultAutoSummonTypes(),
    displayMode: 'fullscreen',
    resolution: 'auto',
    selectedSkin: 'classic',
    selectedTrail: 'classic',
    selectedDoctrine: 'balanced',
    parasitesEnabled: true,
    uiScale: 1
  };
}

function createDefaultAntSpawns(): Record<PlayableAntId, number> {
  return {
    worker: 0,
    warrior: 0,
    scout: 0,
    queen: 0,
    compass: 0,
    phantom: 0
  };
}

function createDefaultCareer(): CareerStats {
  return {
    antsSpawned: 0,
    blocksDug: 0,
    crystalsCollected: 0,
    mapsCleared: 0,
    totalPlaySec: 0,
    sugarsFound: 0,
    sporesBlasted: 0,
    sugarDustFound: 0,
    cocoonsHatched: 0,
    antSpawnsByType: createDefaultAntSpawns()
  };
}

export function createEmptyRecord(): LevelRecord {
  return {
    bestSugarSec: null,
    bestClearSec: null,
    maxArtPct: 0,
    maxDigPct: 0,
    cleared100: false,
    sugarFound: false,
    plays: 0,
    wins: 0,
    discoveredAt: null
  };
}

function createDefaultSave(): SaveState {
  return {
    skillPoints: 0,
    nodeRanks: { worker_root: 1 },
    completedLevels: [],
    mutationClaimedLevels: [],
    mutations: [],
    pendingMutationPicks: 0,
    artifacts: [],
    achievements: [],
    sugarCurrency: 0,
    sugarCurrencyLevels: [],
    sugarCurrencyClaims: [],
    blessingPoints: 0,
    blessingClaimedLevels: [],
    unlockedBlessings: [],
    unlockedSkins: ['classic'],
    unlockedTrails: ['classic'],
    completedChallenges: [],
    bestRiftFloor: 0,
    secretAntUnlocked: false,
    career: createDefaultCareer(),
    records: {},
    currentLevelId: 'prism',
    settings: createDefaultSettings()
  };
}

const SAVE_CODE_PREFIX = 'SA1-';

function fnv1a32Hex(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function encodeBase64UrlUtf8(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64UrlUtf8(b64url: string): string {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export type SaveImportResult =
  | {
      ok: true;
      summary: {
        maps: number;
        achievements: number;
        mutations: number;
        pendingMutations: number;
        artifacts: number;
        blessingPoints: number;
        unlockedBlessings: number;
        currency: number;
      };
    }
  | {
      ok: false;
      reason: 'empty' | 'format' | 'checksum' | 'data';
    };

export class SkillTreeManager {
  state: SaveState;
  onAchievementUnlocked: ((ach: AchievementDef) => void) | null = null;
  activeChallenge: ChallengeDef | null = null;
  activeRift = false;
  private classicBackup: { skillPoints: number; nodeRanks: Record<string, number>; currentLevelId: string } | null = null;
  private saveThrottleDirty = false;
  private lastBgSaveMs = 0;

  constructor() {
    this.state = this.load();
    setLang(this.state.settings.language);
  }

  private parseAndMigrate(parsed: Partial<SaveState>): SaveState {
    const def = createDefaultSave();
    const ranks = { ...def.nodeRanks, ...(parsed.nodeRanks || {}) };
    ranks.worker_root = 1;

    const parsedSettings = (parsed.settings || {}) as Partial<GameSettings>;
    const legacyVol = typeof parsedSettings.volume === 'number' ? parsedSettings.volume : undefined;
    const rawMode = parsedSettings.autoSummonMode;
    const autoSummonMode: AutoSummonMode =
      rawMode === 'beacon' || rawMode === 'nest' || rawMode === 'smart' || rawMode === 'cleanup' || rawMode === 'cursor'
        ? rawMode
        : 'smart';
    const rawDisplay = parsedSettings.displayMode;
    const displayMode: DisplayMode = rawDisplay === 'windowed' ? 'windowed' : 'fullscreen';
    const validRes: ResolutionId[] = ['auto', '1280x720', '1366x768', '1600x900', '1920x1080', '2560x1440'];
    const resolution: ResolutionId =
      typeof parsedSettings.resolution === 'string' && validRes.includes(parsedSettings.resolution as ResolutionId)
        ? (parsedSettings.resolution as ResolutionId)
        : 'auto';
    const validSkins: AntSkinId[] = ['classic', 'cyber', 'royal', 'alien', 'cosmic'];
    const unlockedSkins: AntSkinId[] = Array.isArray(parsed.unlockedSkins)
      ? Array.from(new Set(['classic', ...parsed.unlockedSkins.filter((sk): sk is AntSkinId => validSkins.includes(sk as AntSkinId))]))
      : ['classic'];
    const rawSkin = parsedSettings.selectedSkin;
    const selectedSkin: AntSkinId =
      typeof rawSkin === 'string' && unlockedSkins.includes(rawSkin as AntSkinId) ? (rawSkin as AntSkinId) : 'classic';
    const validTrails: TrailStyleId[] = ['classic', 'stardust', 'ember'];
    const unlockedTrails: TrailStyleId[] = Array.isArray(parsed.unlockedTrails)
      ? Array.from(new Set(['classic', ...parsed.unlockedTrails.filter((tr): tr is TrailStyleId => validTrails.includes(tr as TrailStyleId))]))
      : ['classic'];
    const rawTrail = parsedSettings.selectedTrail;
    const selectedTrail: TrailStyleId =
      typeof rawTrail === 'string' && unlockedTrails.includes(rawTrail as TrailStyleId) ? (rawTrail as TrailStyleId) : 'classic';
    const rawDoc = parsedSettings.selectedDoctrine;
    const selectedDoctrine: DoctrineId =
      rawDoc === 'swarm' || rawDoc === 'drill' || rawDoc === 'alchemy' ? rawDoc : 'balanced';
    const completedChallenges: ChallengeId[] = Array.isArray(parsed.completedChallenges)
      ? Array.from(new Set(parsed.completedChallenges.filter((cid): cid is ChallengeId => typeof cid === 'string' && Boolean(getChallengeById(cid as ChallengeId)))))
      : [];

    const settings: GameSettings = {
      ...createDefaultSettings(),
      ...parsedSettings,
      language: parsedSettings.language === 'en' ? 'en' : 'ru',
      musicVolume:
        typeof parsedSettings.musicVolume === 'number'
          ? parsedSettings.musicVolume
          : (legacyVol ?? 0.42),
      sfxVolume:
        typeof parsedSettings.sfxVolume === 'number'
          ? parsedSettings.sfxVolume
          : (legacyVol ?? 0.9),
      autoSummonMode,
      autoSummonTypes: {
        ...createDefaultAutoSummonTypes(),
        ...(parsedSettings.autoSummonTypes || {})
      },
      displayMode,
      resolution,
      selectedSkin,
      selectedTrail,
      selectedDoctrine,
      parasitesEnabled: parsedSettings.parasitesEnabled !== false,
      uiScale:
        typeof parsedSettings.uiScale === 'number' && Number.isFinite(parsedSettings.uiScale)
          ? Math.max(0.85, Math.min(1.2, Math.round(parsedSettings.uiScale * 20) / 20))
          : 1
    };

    const validLevelIds = new Set(LEVELS.map((l) => l.id));
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? Array.from(new Set(parsed.completedLevels.filter((x): x is string => typeof x === 'string' && validLevelIds.has(x))))
      : [];
    const sugarCurrencyLevels = Array.isArray(parsed.sugarCurrencyLevels) ? [...parsed.sugarCurrencyLevels] : [];
    const sugarCurrencyClaims = Array.isArray(parsed.sugarCurrencyClaims) ? [...parsed.sugarCurrencyClaims] : [];
    let sugarCurrency = typeof parsed.sugarCurrency === 'number' && Number.isFinite(parsed.sugarCurrency) ? Math.max(0, Math.floor(parsed.sugarCurrency)) : 0;
    // Seamless migration: grant +1 Sugar Currency for any previously completed levels not yet credited!
    for (const lvlId of completedLevels) {
      if (!sugarCurrencyLevels.includes(lvlId)) {
        sugarCurrencyLevels.push(lvlId);
        sugarCurrency += 1;
      }
    }
    const records: Record<string, LevelRecord> = {};
    if (parsed.records && typeof parsed.records === 'object') {
      for (const [k, v] of Object.entries(parsed.records)) {
        records[k] = { ...createEmptyRecord(), ...(v || {}) };
      }
    }
    // Migrate existing completed levels into Gallery records cleanly!
    for (const lvlId of completedLevels) {
      if (!records[lvlId]) records[lvlId] = createEmptyRecord();
      records[lvlId].sugarFound = true;
      if (!records[lvlId].discoveredAt) records[lvlId].discoveredAt = Date.now();
    }
    // Seamless migration for 100%-clear Blessings: grant +1 Blessing for any already-100%-cleared map!
    const blessingClaimedLevels = Array.isArray(parsed.blessingClaimedLevels)
      ? Array.from(new Set(parsed.blessingClaimedLevels.filter((x): x is string => typeof x === 'string' && validLevelIds.has(x))))
      : [];
    const rawUnlockedBlessings = Array.isArray(parsed.unlockedBlessings) ? (parsed.unlockedBlessings as string[]) : [];
    let blessingPoints =
      typeof parsed.blessingPoints === 'number' && Number.isFinite(parsed.blessingPoints)
        ? Math.max(0, Math.floor(parsed.blessingPoints))
        : 0;
    // Migrate removed Auto-Beacon blessing cleanly by refunding +1 Blessing Point!
    const unlockedBlessings: BlessingId[] = [];
    for (const bid of rawUnlockedBlessings) {
      if (bid === 'blessing_auto_beacon') {
        blessingPoints += 1;
      } else if (getBlessingById(bid as BlessingId) && !unlockedBlessings.includes(bid as BlessingId)) {
        unlockedBlessings.push(bid as BlessingId);
      }
    }
    for (const [lvlId, rec] of Object.entries(records)) {
      if (validLevelIds.has(lvlId) && rec.cleared100 && !blessingClaimedLevels.includes(lvlId)) {
        blessingClaimedLevels.push(lvlId);
        blessingPoints += 1;
      }
    }

    const parsedCareer = (parsed.career || {}) as Partial<CareerStats>;
    const career: CareerStats = {
      ...createDefaultCareer(),
      ...parsedCareer,
      sugarsFound:
        typeof parsedCareer.sugarsFound === 'number'
          ? parsedCareer.sugarsFound
          : completedLevels.length,
      antSpawnsByType: {
        ...createDefaultAntSpawns(),
        ...(parsedCareer.antSpawnsByType || {})
      }
    };

    return {
      skillPoints: typeof parsed.skillPoints === 'number' && Number.isFinite(parsed.skillPoints) ? Math.max(0, Math.floor(parsed.skillPoints)) : 0,
      nodeRanks: ranks,
      completedLevels,
      mutationClaimedLevels: Array.isArray(parsed.mutationClaimedLevels)
        ? parsed.mutationClaimedLevels
        : [],
      mutations: Array.isArray(parsed.mutations) ? (parsed.mutations as MutationId[]) : [],
      pendingMutationPicks:
        typeof parsed.pendingMutationPicks === 'number' && Number.isFinite(parsed.pendingMutationPicks)
          ? Math.max(0, Math.min(16, Math.floor(parsed.pendingMutationPicks)))
          : 0,
      artifacts: Array.isArray(parsed.artifacts) ? (parsed.artifacts as string[]) : [],
      achievements: Array.isArray(parsed.achievements) ? (parsed.achievements as string[]) : [],
      sugarCurrency,
      sugarCurrencyLevels,
      sugarCurrencyClaims,
      blessingPoints,
      blessingClaimedLevels,
      unlockedBlessings,
      unlockedSkins,
      unlockedTrails,
      completedChallenges,
      bestRiftFloor: typeof parsed.bestRiftFloor === 'number' && Number.isFinite(parsed.bestRiftFloor) ? Math.max(0, Math.floor(parsed.bestRiftFloor)) : 0,
      secretAntUnlocked: Boolean(parsed.secretAntUnlocked),
      career,
      records,
      currentLevelId: typeof parsed.currentLevelId === 'string' ? parsed.currentLevelId : def.currentLevelId,
      settings
    };
  }

  private load(): SaveState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return this.parseAndMigrate(parsed);
    } catch {
      return createDefaultSave();
    }
  }

  /** Exports a compact, checksum-protected Player Save Code (SA1-...) to transfer all progress & achievements across versions/devices! */
  exportSaveCode(): string {
    this.flushPendingSave();
    const stateToExport: SaveState =
      (this.activeChallenge || this.activeRift) && this.classicBackup
        ? {
            ...this.state,
            skillPoints: this.classicBackup.skillPoints,
            nodeRanks: { ...this.classicBackup.nodeRanks },
            currentLevelId: this.classicBackup.currentLevelId
          }
        : this.state;
    const payload = JSON.stringify({
      v: 1,
      state: stateToExport
    });
    const encoded = encodeBase64UrlUtf8(payload);
    const check = fnv1a32Hex(encoded);
    return `${SAVE_CODE_PREFIX}${encoded}-${check}`;
  }

  /** Validates and imports a Player Save Code (SA1-...), preserving this device's display/language/UI scale settings while transferring ALL progress! */
  importSaveCode(rawCode: string): SaveImportResult {
    const cleaned = (rawCode || '').replace(/\s+/g, '');
    if (!cleaned) return { ok: false, reason: 'empty' };
    if (!cleaned.startsWith(SAVE_CODE_PREFIX)) return { ok: false, reason: 'format' };
    const body = cleaned.slice(SAVE_CODE_PREFIX.length);
    const lastDash = body.lastIndexOf('-');
    if (lastDash <= 0) return { ok: false, reason: 'format' };
    const encoded = body.slice(0, lastDash);
    const check = body.slice(lastDash + 1).toLowerCase();
    if (check.length !== 8 || !/^[0-9a-f]{8}$/.test(check)) return { ok: false, reason: 'format' };
    if (fnv1a32Hex(encoded) !== check) return { ok: false, reason: 'checksum' };

    try {
      const json = decodeBase64UrlUtf8(encoded);
      const parsedWrapper = JSON.parse(json) as { v?: number; state?: Partial<SaveState> };
      const rawState = parsedWrapper && parsedWrapper.state && typeof parsedWrapper.state === 'object'
        ? parsedWrapper.state
        : (parsedWrapper as unknown as Partial<SaveState>);
      if (!rawState || typeof rawState !== 'object') return { ok: false, reason: 'data' };

      const prevLocal = this.state.settings;
      const migrated = this.parseAndMigrate(rawState);
      // Keep the destination device's local language, display mode, resolution & UI scale, while adopting imported skin & audio!
      migrated.settings.language = prevLocal.language;
      migrated.settings.displayMode = prevLocal.displayMode;
      migrated.settings.resolution = prevLocal.resolution;
      migrated.settings.uiScale = prevLocal.uiScale;
      if (!this.isLevelUnlockedForState(migrated, migrated.currentLevelId)) {
        migrated.currentLevelId = LEVELS[0].id;
      }

      this.activeChallenge = null;
      this.activeRift = false;
      this.classicBackup = null;
      this.state = migrated;
      this.saveThrottleDirty = false;
      this.save();

      return {
        ok: true,
        summary: {
          maps: migrated.completedLevels.length,
          achievements: migrated.achievements.length,
          mutations: migrated.mutations.length,
          pendingMutations: migrated.pendingMutationPicks || 0,
          artifacts: migrated.artifacts.length,
          blessingPoints: migrated.blessingPoints,
          unlockedBlessings: migrated.unlockedBlessings.length,
          currency: migrated.sugarCurrency
        }
      };
    } catch {
      return { ok: false, reason: 'data' };
    }
  }

  private isLevelUnlockedForState(st: SaveState, levelId: string): boolean {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    if (idx < 0) return false;
    if (isDemoVersion && idx >= DEMO_MAX_LEVELS) return false;
    if (idx === 0) return true;
    const prevLevel = LEVELS[idx - 1];
    return st.completedLevels.includes(prevLevel.id);
  }

  save() {
    try {
      // Never overwrite classic run skillPoints/nodeRanks on disk while inside a temporary Challenge or Endless Rift!
      if ((this.activeChallenge || this.activeRift) && this.classicBackup) {
        const toSave: SaveState = {
          ...this.state,
          skillPoints: this.classicBackup.skillPoints,
          nodeRanks: { ...this.classicBackup.nodeRanks },
          currentLevelId: this.classicBackup.currentLevelId
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // Ignore quota errors
    }
  }

  resetAllProgress() {
    this.activeChallenge = null;
    this.activeRift = false;
    this.classicBackup = null;
    const prevSettings = {
      ...this.state.settings,
      selectedSkin: 'classic' as AntSkinId,
      selectedTrail: 'classic' as TrailStyleId,
      selectedDoctrine: 'balanced' as DoctrineId
    };
    this.state = createDefaultSave();
    this.state.settings = prevSettings;
    this.save();
  }

  /** Resets skill tree & skill points for a fresh level run, applying permanent mutations & secret artifacts! */
  resetTreeForNewLevel(levelId: string) {
    this.endChallenge();
    this.endRift();
    this.state.currentLevelId = levelId;
    this.state.nodeRanks = { worker_root: 1 };
    const mutBonus = this.hasMutation('start_sp_3') ? 3 : 0;
    const artifactBonus = this.state.artifacts.length;
    const blessingBonus = this.hasBlessing('blessing_ancient_memory') ? 2 : 0;
    const docBonus = this.areDoctrinesUnlocked()
      ? getDoctrineDef(this.state.settings.selectedDoctrine).bonusStartSp
      : 0;
    this.state.skillPoints = mutBonus + artifactBonus + blessingBonus + docBonus;
    this.recordLevelStart(levelId);
    this.save();
  }

  /** Enters an Endless Procedural Rift run without overwriting Classic tree/SP/currentLevelId on disk! */
  beginRift() {
    this.endChallenge();
    if (!this.activeRift && !this.classicBackup) {
      this.classicBackup = {
        skillPoints: this.state.skillPoints,
        nodeRanks: { ...this.state.nodeRanks },
        currentLevelId: this.state.currentLevelId
      };
    }
    this.activeRift = true;
    this.state.nodeRanks = { worker_root: 1 };
    const mutBonus = this.hasMutation('start_sp_3') ? 3 : 0;
    const artifactBonus = this.state.artifacts.length;
    const blessingBonus = this.hasBlessing('blessing_ancient_memory') ? 2 : 0;
    const docBonus = this.areDoctrinesUnlocked()
      ? getDoctrineDef(this.state.settings.selectedDoctrine).bonusStartSp
      : 0;
    this.state.skillPoints = mutBonus + artifactBonus + blessingBonus + docBonus;
  }

  /** Exits an active Endless Procedural Rift and restores the backed-up Classic tree/SP! */
  endRift() {
    if (!this.activeRift) return;
    this.activeRift = false;
    if (this.classicBackup) {
      this.state.skillPoints = this.classicBackup.skillPoints;
      this.state.nodeRanks = { ...this.classicBackup.nodeRanks };
      this.state.currentLevelId = this.classicBackup.currentLevelId;
      this.classicBackup = null;
    }
  }

  /** Enters a Challenge run without overwriting the player's classic run tree/SP on disk! */
  beginChallenge(def: ChallengeDef) {
    this.endRift();
    if (!this.activeChallenge && !this.classicBackup) {
      this.classicBackup = {
        skillPoints: this.state.skillPoints,
        nodeRanks: { ...this.state.nodeRanks },
        currentLevelId: this.state.currentLevelId
      };
    }
    this.activeChallenge = def;
    const ranks: Record<string, number> = { worker_root: 1 };
    if (def.modifiers.startNodes) {
      for (const nid of def.modifiers.startNodes) {
        ranks[nid] = 1;
      }
    }
    this.state.nodeRanks = ranks;
    const mutBonus = this.hasMutation('start_sp_3') ? 3 : 0;
    const artifactBonus = this.state.artifacts.length;
    const blessingBonus = this.hasBlessing('blessing_ancient_memory') ? 2 : 0;
    this.state.skillPoints = mutBonus + artifactBonus + blessingBonus + (def.modifiers.bonusStartSp || 0);
  }

  /** Exits an active Challenge and restores the backed-up classic run tree/SP! */
  endChallenge() {
    if (!this.activeChallenge) return;
    this.activeChallenge = null;
    if (this.classicBackup) {
      this.state.skillPoints = this.classicBackup.skillPoints;
      this.state.nodeRanks = { ...this.classicBackup.nodeRanks };
      this.state.currentLevelId = this.classicBackup.currentLevelId;
      this.classicBackup = null;
    }
  }

  hasCompletedChallenge(id: ChallengeId): boolean {
    return (this.state.completedChallenges || []).includes(id);
  }

  completeChallenge(id: ChallengeId): { firstTime: boolean; reward: number } {
    const def = getChallengeById(id);
    if (!def) return { firstTime: false, reward: 0 };
    if (!this.state.completedChallenges) this.state.completedChallenges = [];
    if (this.state.completedChallenges.includes(id)) {
      return { firstTime: false, reward: 0 };
    }
    this.state.completedChallenges.push(id);
    const claimKey = `challenge_${id}`;
    if (!this.state.sugarCurrencyClaims.includes(claimKey)) {
      this.state.sugarCurrencyClaims.push(claimKey);
      this.state.sugarCurrency += def.reward;
    }
    this.save();
    return { firstTime: true, reward: def.reward };
  }

  /** Calculates total Skill Points spent in the current map run (excluding free start nodes) */
  getSpentSpThisRun(): number {
    const freeSet = new Set<string>(['worker_root', ...(this.activeChallenge?.modifiers.startNodes || [])]);
    const hasAncientDiscount = this.hasBlessing('blessing_ancient_memory');
    let spent = 0;
    for (const node of SKILL_NODES) {
      const rank = this.getRank(node.id);
      if (rank <= 0) continue;
      const startRank = freeSet.has(node.id) ? 1 : 0;
      const isEvo = node.icon === 'evo' || node.exclusiveWith !== undefined;
      const baseCost = isEvo && hasAncientDiscount ? Math.max(1, Math.round(node.cost * 0.90)) : node.cost;
      for (let r = startRank; r < rank; r++) {
        spent += node.maxRank <= 1 ? baseCost : Math.round(baseCost * Math.pow(1.6, r));
      }
    }
    return spent;
  }

  /** Resets all purchased nodes on the current map & refunds 100% of spent SP (caller enforces 1× per map!) */
  respecRunTree(): { ok: boolean; refundedSp: number } {
    const spent = this.getSpentSpThisRun();
    if (spent <= 0) return { ok: false, refundedSp: 0 };
    const freeRanks: Record<string, number> = { worker_root: 1 };
    if (this.activeChallenge?.modifiers.startNodes) {
      for (const nid of this.activeChallenge.modifiers.startNodes) {
        freeRanks[nid] = 1;
      }
    }
    this.state.nodeRanks = freeRanks;
    this.state.skillPoints += spent;
    this.save();
    return { ok: true, refundedSp: spent };
  }

  getRecord(levelId: string): LevelRecord {
    if (!this.state.records[levelId]) {
      this.state.records[levelId] = createEmptyRecord();
    }
    return this.state.records[levelId];
  }

  isLevelDiscoveredInGallery(levelId: string): boolean {
    const rec = this.state.records[levelId];
    return Boolean(rec && rec.cleared100);
  }

  getDiscoveredGalleryCount(): number {
    let count = 0;
    for (const lvl of LEVELS) {
      if (this.isLevelDiscoveredInGallery(lvl.id)) count++;
    }
    return count;
  }

  recordLevelStart(levelId: string) {
    const rec = this.getRecord(levelId);
    rec.plays += 1;
  }

  recordLevelProgress(levelId: string, digPct: number, artPct: number) {
    const rec = this.getRecord(levelId);
    let changed = false;
    if (digPct > rec.maxDigPct) {
      rec.maxDigPct = Math.min(100, Math.round(digPct));
      changed = true;
    }
    if (artPct > rec.maxArtPct) {
      rec.maxArtPct = Math.min(100, Math.round(artPct));
      changed = true;
    }
    if (changed) {
      this.saveThrottleDirty = true;
    }
  }

  recordSugarWin(levelId: string, runElapsedSec: number): { isNewRecord: boolean; prevBestSec: number | null; gainedCurrency: boolean } {
    const rec = this.getRecord(levelId);
    const prevBestSec = rec.bestSugarSec;
    rec.sugarFound = true;
    rec.wins += 1;
    if (!rec.discoveredAt) rec.discoveredAt = Date.now();
    let isNewRecord = false;
    if (runElapsedSec > 0 && (rec.bestSugarSec === null || runElapsedSec < rec.bestSugarSec)) {
      rec.bestSugarSec = Math.round(runElapsedSec);
      isNewRecord = true;
    }
    let gainedCurrency = false;
    if (!this.state.sugarCurrencyLevels.includes(levelId)) {
      this.state.sugarCurrencyLevels.push(levelId);
      this.state.sugarCurrency += 1;
      gainedCurrency = true;
    }
    this.state.career.sugarsFound += 1;
    this.markLevelCompleted(levelId);
    this.save();
    return { isNewRecord, prevBestSec, gainedCurrency };
  }

  recordMapClear(levelId: string, runElapsedSec: number): { gainedBlessing: boolean } {
    const rec = this.getRecord(levelId);
    rec.cleared100 = true;
    rec.sugarFound = true;
    rec.maxDigPct = 100;
    rec.maxArtPct = 100;
    if (!rec.discoveredAt) rec.discoveredAt = Date.now();
    if (runElapsedSec > 0 && (rec.bestClearSec === null || runElapsedSec < rec.bestClearSec)) {
      rec.bestClearSec = Math.round(runElapsedSec);
    }
    let gainedBlessing = false;
    if (!this.state.blessingClaimedLevels.includes(levelId)) {
      this.state.blessingClaimedLevels.push(levelId);
      this.state.blessingPoints += 1;
      gainedBlessing = true;
    }
    this.markLevelCompleted(levelId);
    this.recordCareer({ mapsCleared: 1 });
    this.save();
    return { gainedBlessing };
  }

  hasBlessing(id: BlessingId): boolean {
    return this.state.unlockedBlessings.includes(id);
  }

  buyBlessing(id: BlessingId): boolean {
    if (this.hasBlessing(id)) return false;
    const def = getBlessingById(id);
    if (!def || this.state.blessingPoints < def.cost) return false;
    this.state.blessingPoints -= def.cost;
    this.state.unlockedBlessings.push(id);
    this.save();
    return true;
  }

  recordAntSpawn(type: PlayableAntId) {
    this.state.career.antSpawnsByType[type] = (this.state.career.antSpawnsByType[type] || 0) + 1;
    this.recordCareer({ antsSpawned: 1 });
  }

  recordPlayTime(dtSec: number) {
    if (dtSec <= 0) return;
    this.state.career.totalPlaySec += dtSec;
    this.saveThrottleDirty = true;
  }

  hasArtifact(id: string): boolean {
    return this.state.artifacts.includes(id);
  }

  /** Permanently records a discovered collectible artifact and grants +1 immediate SP (+1 permanent starting SP!) */
  collectArtifact(id: string): boolean {
    if (this.state.artifacts.includes(id)) return false;
    this.state.artifacts.push(id);
    this.state.skillPoints += 1;
    this.save();
    this.evaluateAchievements();
    return true;
  }

  /** Permanent +1% DAMAGE to ALL ants for each unlocked achievement */
  getAchievementDmgMult(): number {
    return 1 + this.state.achievements.length * 0.01;
  }

  /** Permanent +1% SPEED to ALL ants for each unlocked achievement */
  getAchievementSpeedMult(): number {
    return 1 + this.state.achievements.length * 0.01;
  }

  /** Explicitly unlock a trigger-based achievement (compass, zoom_macro, visit_telegram, credits_ant_click, etc.) */
  unlockAchievement(id: string): boolean {
    if (this.state.achievements.includes(id)) return false;
    const def = getAchievementById(id);
    if (!def) return false;
    this.state.achievements.push(id);
    if (def.currencyReward && def.currencyReward > 0 && !this.state.sugarCurrencyClaims.includes(id)) {
      this.state.sugarCurrencyClaims.push(id);
      this.state.sugarCurrency += def.currencyReward;
    }
    this.save();
    this.onAchievementUnlocked?.(def);
    return true;
  }

  /** Permanent Main Menu Shop: Buy cosmetic ant skin */
  buySkin(skin: 'alien' | 'cosmic' | 'royal' | 'cyber'): boolean {
    if (skin === 'cosmic' && isDemoVersion) return false;
    if (this.state.unlockedSkins.includes(skin)) return false;
    const cost = skin === 'alien' || skin === 'cosmic' ? 4 : 2;
    if (this.state.sugarCurrency < cost) return false;
    this.state.sugarCurrency -= cost;
    this.state.unlockedSkins.push(skin);
    this.state.settings.selectedSkin = skin;
    this.save();
    return true;
  }

  selectSkin(skin: AntSkinId): boolean {
    if (!this.state.unlockedSkins.includes(skin)) return false;
    this.state.settings.selectedSkin = skin;
    this.save();
    return true;
  }

  buyTrail(trail: 'stardust' | 'ember'): boolean {
    if (!this.state.unlockedTrails) this.state.unlockedTrails = ['classic'];
    if (this.state.unlockedTrails.includes(trail)) return false;
    const cost = 1;
    if (this.state.sugarCurrency < cost) return false;
    this.state.sugarCurrency -= cost;
    this.state.unlockedTrails.push(trail);
    this.state.settings.selectedTrail = trail;
    this.save();
    return true;
  }

  selectTrail(trail: TrailStyleId): boolean {
    const unlocked = this.state.unlockedTrails || ['classic'];
    if (!unlocked.includes(trail)) return false;
    this.state.settings.selectedTrail = trail;
    this.save();
    return true;
  }

  /** Permanent Main Menu Shop: Unlock Secret Phase Ant for 2 Sugar Currency! */
  buySecretAnt(): boolean {
    if (this.state.secretAntUnlocked) return false;
    const cost = 2;
    if (this.state.sugarCurrency < cost) return false;
    this.state.sugarCurrency -= cost;
    this.state.secretAntUnlocked = true;
    this.save();
    return true;
  }

  getTotalCurrencyEarned(): number {
    return this.state.sugarCurrencyLevels.length + this.state.sugarCurrencyClaims.length;
  }

  /** Evaluates all progress-based achievements and emits callbacks for any newly earned ones */
  evaluateAchievements() {
    const newlyEarned = findNewlyEarnedAchievements(this.state);
    if (newlyEarned.length === 0) return;
    for (const ach of newlyEarned) {
      if (!this.state.achievements.includes(ach.id)) {
        this.state.achievements.push(ach.id);
      }
    }
    this.save();
    for (const ach of newlyEarned) {
      this.onAchievementUnlocked?.(ach);
    }
  }

  recordCareer(patch: Partial<CareerStats>) {
    if (patch.antsSpawned) this.state.career.antsSpawned += patch.antsSpawned;
    if (patch.blocksDug) this.state.career.blocksDug += patch.blocksDug;
    if (patch.crystalsCollected) this.state.career.crystalsCollected += patch.crystalsCollected;
    if (patch.mapsCleared) this.state.career.mapsCleared += patch.mapsCleared;
    if (patch.sporesBlasted) this.state.career.sporesBlasted += patch.sporesBlasted;
    if (patch.sugarDustFound) this.state.career.sugarDustFound += patch.sugarDustFound;
    if (patch.cocoonsHatched) this.state.career.cocoonsHatched += patch.cocoonsHatched;
    if (patch.sugarsFound) this.state.career.sugarsFound += patch.sugarsFound;

    this.evaluateAchievements();

    // Throttle frequent dig saves to once every 3s (immediate save for milestones)
    const now = Date.now();
    if (patch.mapsCleared || patch.crystalsCollected || now - this.lastBgSaveMs >= 3000) {
      this.lastBgSaveMs = now;
      this.saveThrottleDirty = false;
      this.save();
    } else {
      this.saveThrottleDirty = true;
    }
  }

  flushPendingSave() {
    if (this.saveThrottleDirty) {
      this.saveThrottleDirty = false;
      this.lastBgSaveMs = Date.now();
      this.save();
    }
  }

  hasMutation(id: MutationId): boolean {
    return this.state.mutations.includes(id);
  }

  addMutation(id: MutationId, forLevelId: string) {
    if (!this.state.mutations.includes(id)) {
      this.state.mutations.push(id);
    }
    if (!this.state.mutationClaimedLevels.includes(forLevelId)) {
      this.state.mutationClaimedLevels.push(forLevelId);
    }
    this.save();
    this.evaluateAchievements();
  }

  /** Claims one unspent mutation pick chosen manually by the player (e.g. from Save Transfer codes!) */
  claimPendingMutation(id: MutationId): boolean {
    const pending = this.state.pendingMutationPicks || 0;
    if (pending <= 0 || this.state.mutations.includes(id)) return false;
    this.state.mutations.push(id);
    this.state.pendingMutationPicks = Math.max(0, pending - 1);
    this.save();
    this.evaluateAchievements();
    return true;
  }

  hasClaimedMutationForLevel(levelId: string): boolean {
    // Fix 7/9 mutation bug: if legacy saves marked more levels claimed than actual mutations owned, allow claiming!
    if (
      this.state.mutationClaimedLevels.includes(levelId) &&
      this.state.completedLevels.length > this.state.mutations.length &&
      this.state.mutationClaimedLevels.length > this.state.mutations.length
    ) {
      return false;
    }
    return this.state.mutationClaimedLevels.includes(levelId);
  }

  isLevelUnlocked(levelId: string): boolean {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    if (idx < 0) return false;
    if (isDemoVersion && idx >= DEMO_MAX_LEVELS) return false;
    if (idx === 0) return true;
    const prevLevel = LEVELS[idx - 1];
    return this.state.completedLevels.includes(prevLevel.id);
  }

  getHighestUnlockedLevelId(): string {
    let lastUnlocked = LEVELS[0].id;
    for (const lvl of LEVELS) {
      if (this.isLevelUnlocked(lvl.id)) {
        lastUnlocked = lvl.id;
      }
    }
    return lastUnlocked;
  }

  updateSettings(patch: Partial<GameSettings>) {
    this.state.settings = { ...this.state.settings, ...patch };
    if (patch.language) {
      setLang(patch.language);
    }
    this.save();
  }

  addSkillPoints(amount: number) {
    this.state.skillPoints += amount;
    this.save();
  }

  getRank(nodeId: string): number {
    return this.state.nodeRanks[nodeId] || 0;
  }

  isNodeExcluded(node: SkillNodeDef): boolean {
    return Boolean(node.exclusiveWith && this.getRank(node.exclusiveWith) > 0);
  }

  /** True when a hidden Mastery skill's required map has NOT yet been cleared to 100% (hides its name & effect!) */
  isNodeSecretLocked(node: SkillNodeDef): boolean {
    if (node.requiredClearLevelIndex === undefined) return false;
    const reqLvl = LEVELS[node.requiredClearLevelIndex];
    if (!reqLvl) return false;
    return !Boolean(this.state.records[reqLvl.id]?.cleared100);
  }

  isNodeLevelUnlocked(node: SkillNodeDef): boolean {
    if (
      isDemoVersion &&
      (node.id === 'queen_evo' ||
        node.id === 'queen_evo_matriarch' ||
        node.id === 'warrior_evo_seismic' ||
        node.id === 'scout_evo_plasma')
    ) {
      return false;
    }
    if (this.isNodeSecretLocked(node)) return false;
    if (node.requiredLevelIndex === undefined) return true;
    const reqLvl = LEVELS[node.requiredLevelIndex];
    if (!reqLvl) return true;
    return this.state.completedLevels.includes(reqLvl.id);
  }

  isNodeVisible(node: SkillNodeDef): boolean {
    if (node.branch === 'phantom' && !this.state.secretAntUnlocked) return false;
    if (node.requires.length === 0) return true;
    if (this.getRank(node.id) > 0) return true;
    return node.requires.some((reqId) => this.getRank(reqId) > 0);
  }

  isNodeUnlockedForPurchase(node: SkillNodeDef): boolean {
    if (node.branch === 'phantom' && !this.state.secretAntUnlocked) return false;
    if (this.activeChallenge?.modifiers.allowedAnts) {
      const allowed = this.activeChallenge.modifiers.allowedAnts;
      if (node.branch !== 'colony' && !allowed.includes(node.branch as PlayableAntId)) {
        return false;
      }
    }
    if (this.activeChallenge?.modifiers.disableTools && node.id === 'all_beacon') return false;
    if (this.isNodeExcluded(node)) return false;
    if (!this.isNodeLevelUnlocked(node)) return false;
    if (node.requires.length === 0) return true;
    return node.requires.some((reqId) => this.getRank(reqId) > 0);
  }

  getNodeCost(node: SkillNodeDef): number {
    const rank = this.getRank(node.id);
    const isEvo = node.icon === 'evo' || node.exclusiveWith !== undefined;
    const baseCost =
      isEvo && this.hasBlessing('blessing_ancient_memory')
        ? Math.max(1, Math.round(node.cost * 0.90))
        : node.cost;
    if (node.maxRank <= 1) return baseCost;
    return Math.round(baseCost * Math.pow(1.6, rank));
  }

  canBuyNode(node: SkillNodeDef): boolean {
    const rank = this.getRank(node.id);
    if (rank >= node.maxRank) return false;
    if (!this.isNodeUnlockedForPurchase(node)) return false;
    return this.state.skillPoints >= this.getNodeCost(node);
  }

  buyNode(nodeId: string): boolean {
    const node = SKILL_NODES.find((n) => n.id === nodeId);
    if (!node || !this.canBuyNode(node)) return false;
    const cost = this.getNodeCost(node);
    this.state.skillPoints -= cost;
    this.state.nodeRanks[nodeId] = this.getRank(nodeId) + 1;
    this.save();
    this.evaluateAchievements();
    return true;
  }

  isAntUnlocked(id: PlayableAntId): boolean {
    if (this.activeChallenge?.modifiers.disableTools && id === 'compass') return false;
    if (id === 'compass' && this.areDoctrinesUnlocked() && !this.activeChallenge && getDoctrineDef(this.state.settings.selectedDoctrine).disableCompass) {
      return false;
    }
    if (this.activeChallenge?.modifiers.allowedAnts && !this.activeChallenge.modifiers.allowedAnts.includes(id)) {
      return false;
    }
    if (id === 'worker' || id === 'compass') return true;
    if (id === 'warrior') return this.getRank('warrior_unlock') > 0;
    if (id === 'scout') return this.getRank('scout_unlock') > 0;
    if (id === 'queen') return this.getRank('queen_unlock') > 0;
    if (id === 'phantom') return Boolean(this.state.secretAntUnlocked);
    return false;
  }

  /** Doctrines unlock gradually after completing 3 maps so new players master core colony mechanics first! */
  areDoctrinesUnlocked(): boolean {
    return this.state.completedLevels.length >= 3;
  }

  hasAffordableNode(): boolean {
    return SKILL_NODES.some((n) => this.canBuyNode(n));
  }

  markLevelCompleted(levelId: string) {
    if (!this.state.completedLevels.includes(levelId)) {
      this.state.completedLevels.push(levelId);
      this.save();
      this.evaluateAchievements();
    }
  }

  getColonyStats(): ColonyStats {
    const r = (id: string) => this.getRank(id);
    const echoMult = this.hasMutation('colony_echo') ? 1.3 : 1.0;
    const metabMult = this.hasMutation('fast_metabolism') ? 1.18 : 1.0;
    const achDmgMult = this.getAchievementDmgMult();
    const achSpeedMult = this.getAchievementSpeedMult();
    const acidBonus = this.hasMutation('acid_jaws') ? 1 : 0;
    const twinBonus = this.hasMutation('twin_workers') ? 2 : 0;
    const hasCompassMut = this.hasMutation('compass_cd');
    const workerEvo = r('worker_evo') > 0;
    const workerRider = r('worker_evo_rider') > 0;
    const workerMastery = r('worker_mastery') > 0;
    const warriorEvo = r('warrior_evo') > 0;
    const warriorSeismic = r('warrior_evo_seismic') > 0;
    const warriorMastery = r('warrior_mastery') > 0;
    const scoutEvo = r('scout_evo') > 0;
    const scoutPlasma = r('scout_evo_plasma') > 0;
    const scoutMastery = r('scout_mastery') > 0;
    const queenEvo = r('queen_evo') > 0;
    const queenMatriarch = r('queen_evo_matriarch') > 0;
    const queenMastery = r('queen_mastery') > 0;
    const crystalUnlockBonus =
      (r('warrior_unlock') > 0 ? 1 : 0) +
      (r('scout_unlock') > 0 ? 1 : 0) +
      (r('queen_unlock') > 0 ? 1 : 0) +
      (this.state.secretAntUnlocked ? 1 : 0);
    const queenBeetleAmp = r('queen_evo_beetle_amp');
    const queenAuraAmp = r('queen_evo_aura_amp');
    const phantomEvoSparks = r('phantom_evo') > 0;
    const phantomEvoRift = r('phantom_evo_rift') > 0;
    const phantomMastery = r('phantom_mastery') > 0;
    const phantomRiftAmp = r('phantom_rift_amp');
    const beaconRank = r('all_beacon');
    const outpostEcho = this.hasMutation('outpost_echo');
    const venomSurge = this.hasMutation('venom_surge');
    const quantumTrail = this.hasMutation('quantum_trail');
    const qCapRank = r('colony_quantum_cap');
    // Doctrines unlock gradually after completing 3 maps so new players always start Maps 1-3 with clean balanced colony caps!
    const doctrinesUnlocked = this.areDoctrinesUnlocked();
    const doc = this.activeChallenge || !doctrinesUnlocked
      ? getDoctrineDef('balanced')
      : getDoctrineDef(this.state.settings.selectedDoctrine);
    const boostCap = (base: number, affectedBySwarmPen = true) => {
      const qBoosted = qCapRank > 0 ? Math.max(base + qCapRank, Math.round(base * (1 + qCapRank * 0.10))) : base;
      const mult = doc.id === 'swarm' && !affectedBySwarmPen ? 1.0 : doc.capMult;
      return Math.max(1, Math.round(qBoosted * mult));
    };
    const allMapsMasterDmg = this.state.completedLevels.length >= LEVELS.length ? 1.1 : 1.0;
    const chSpeedMult = this.activeChallenge?.modifiers.speedMult ?? 1.0;
    const chLifeMult = this.activeChallenge?.modifiers.lifeMult ?? 1.0;
    const chWorkerCapOverride = this.activeChallenge?.modifiers.workerCapOverride;
    // Soft-dampened global speed keeps colony motion calm & meditative even with 20+ achievements + mutations!
    const softAchSpeed = 1 + Math.min(0.16, (achSpeedMult - 1) * 0.55);
    const finalGlobalSpeed = metabMult * softAchSpeed * chSpeedMult * doc.speedMult;
    const finalGlobalDmgMult = achDmgMult * allMapsMasterDmg * doc.dmgMult;

    // Permanent ant buffs granted by each discovered Secret Artifact (damage/utility instead of speed, keeping tunnel speed!)
    const hasArt = (id: string) => this.hasArtifact(id);
    const artWorkerDmg = hasArt('rusya_shrimp') ? 1.12 : 1;
    const artScoutDmg = hasArt('cosmic_candy') ? 1.12 : 1;
    const artWarriorDmg = hasArt('amber_seal') ? 1.10 : 1;
    const artWarriorCleave = hasArt('amber_seal') ? 0.25 : 0;
    const artQueenRate = hasArt('moon_bell') ? 1.08 : 1;
    const artLifeMult = hasArt('golden_sprout') ? 1.06 : 1;
    const artVenomMult = hasArt('frost_pearl') ? 1.1 : 1;
    const artParasiteDmg = hasArt('ember_feather') ? 1.12 : 1;
    const artCompassCd = hasArt('abyss_compass') ? 8 : 0;
    const artTunnelSpd = hasArt('amber_ammonite') ? 1.06 : 1;
    const artPhaseDmg = hasArt('xenon_core') ? 1.12 : 1;
    const artPhaseCd = hasArt('xenon_core') ? 0.3 : 0;

    const cleared100Count = this.state.blessingClaimedLevels.length;
    const goldenVeinsLuck = this.hasBlessing('blessing_golden_veins') ? cleared100Count * 0.03 : 0;
    const radarBonus = this.hasBlessing('blessing_parasite_radar') ? 12 : 0;

    return {
      globalLifeMult: (1 + r('colony_life') * 0.25) * echoMult * artLifeMult * chLifeMult * doc.lifeMult,
      globalSpeedMult: finalGlobalSpeed,
      globalDmgMult: finalGlobalDmgMult,
      globalDmgBonus: 0,
      alchemyMult: doc.alchemyMult,
      doctrineRadiusMult: doc.radiusMult,
      doctrineDisableAuto: Boolean(doc.disableAuto),
      doctrineDisableBeacon: Boolean(doc.disableBeacon),
      doctrineDisableCompass: Boolean(doc.disableCompass),
      doctrineQueenAuraMult: doc.queenAuraMult || 1,
      doctrineExtraFindsMult: doc.extraFindsMult,
      visionBonusPx: r('all_vision') * 5 + radarBonus,
      beaconDurationSec: Math.round((30 + beaconRank * 10) * (outpostEcho ? 1.25 : 1)),
      beaconCooldownSec: Math.max(40, 90 - beaconRank * 15),
      beaconTunnelSpeedMult: 1 + beaconRank * 0.08,
      beaconForwardSpawn: false,
      tunnelSpeedMult: (1 + r('colony_express') * 0.17) * (quantumTrail ? 1.22 : 1) * artTunnelSpd,
      swarmSynergyDmg: r('colony_synergy'),
      outpostSpawnRateMult: outpostEcho ? 1.35 : 1,
      venomMult: (venomSurge ? 1.4 : 1) * artVenomMult * (scoutMastery ? 1.45 : 1) * doc.alchemyMult,
      riftDurationSec: (quantumTrail ? 7.5 : 5.0) + phantomRiftAmp * 2.0,
      parasiteDmgMult: (this.hasMutation('parasite_bane') ? 1.5 : 1) * artParasiteDmg * (this.hasBlessing('blessing_titan_jaws') ? 1.2 : 1),
      parasiteBonusSp: this.hasMutation('parasite_bane') ? 1 : 0,
      seismicSteps: this.hasMutation('seismic_steps'),
      beaconSurge: this.hasMutation('beacon_surge'),
      cocoonCount: (this.hasMutation('double_cocoon') ? 5 : 3) + (doc.cocoonBonus || 0),
      sugarDustDurationSec: this.hasMutation('double_cocoon') ? 22 : 15,
      sporeChainBlessing: this.hasBlessing('blessing_spore_chain'),
      magneticCrystalBlessing: this.hasBlessing('blessing_magnetic_sp'),
      titanJawsBlessing: this.hasBlessing('blessing_titan_jaws'),
      crystalBonus: crystalUnlockBonus,
      crystalLuckChance: (this.hasMutation('crystal_luck') ? 0.25 : 0) + goldenVeinsLuck,
      hardBlockBonusDmg: r('colony_armor') + acidBonus + doc.hardRockBonus,
      queenAnomaly: this.hasMutation('queen_anomaly'),
      farSense: this.hasMutation('far_sense'),
      compassCooldownSec: Math.max(45, (hasCompassMut ? 78 : 120) - artCompassCd),
      compassDuration: hasCompassMut ? 9.0 : 6.5,
      worker: {
        speedMult: (1 + r('worker_spd') * 0.18) * (workerEvo ? 1.1 : 1) * finalGlobalSpeed,
        dmgBonus: r('worker_dmg') + (workerEvo ? 1 : 0),
        dmgMult: artWorkerDmg,
        lifeMult: 1 + r('worker_life') * 0.35,
        maxActive: chWorkerCapOverride !== undefined
          ? chWorkerCapOverride
          : workerRider
            ? Math.max(1, Math.floor(boostCap(6 + twinBonus + r('worker_cap') * 2) / 2))
            : boostCap(6 + twinBonus + r('worker_cap') * 2 + (workerEvo ? 1 : 0)),
        evolved: workerEvo,
        riderEvolved: workerRider,
        mastery: workerMastery
      },
      warrior: {
        speedMult: (1 + r('warrior_spd') * 0.16) * finalGlobalSpeed,
        dmgBonus: r('warrior_dmg') + (warriorMastery ? 2 : 0),
        dmgMult: artWarriorDmg,
        radiusBonus: r('warrior_cleave') * 0.85 + artWarriorCleave,
        maxActive: boostCap(2 + r('warrior_cap'), false),
        evolved: warriorEvo,
        seismicEvolved: warriorSeismic,
        mastery: warriorMastery
      },
      scout: {
        speedMult: (1 + r('scout_spd') * 0.14) * finalGlobalSpeed,
        dmgBonus: r('scout_dmg'),
        dmgMult: artScoutDmg,
        lifeMult: 1 + r('scout_life') * 0.4,
        maxActive: boostCap(4 + r('scout_cap') * 2),
        poisonRank: r('scout_poison'),
        evolved: scoutEvo,
        plasmaEvolved: scoutPlasma,
        mastery: scoutMastery
      },
      queen: {
        spawnRateMult: (1 + r('queen_rate') * 0.17) * (queenMatriarch ? 1.65 : 1) * finalGlobalSpeed * artQueenRate * doc.queenRateMult,
        broodDmgBonus: r('queen_brood_dmg') + (queenMatriarch ? 2 : 0) + (queenMastery ? 2 : 0),
        broodLifeMult: (1 + r('queen_brood_life') * 0.25) * (queenMatriarch ? 1.5 : 1),
        maxActive: boostCap(1 + r('queen_brood_life') + (queenAuraAmp >= 3 ? 1 : 0), false),
        evolved: queenEvo,
        burnAura: queenEvo,
        matriarchEvolved: queenMatriarch,
        mastery: queenMastery,
        auraSpeedMult: 1.35 + queenAuraAmp * 0.12,
        auraDmgBonus: (queenMatriarch ? 2 : 1) + (queenMastery ? 1 : 0),
        beetleChance: queenEvo ? 0.10 + queenBeetleAmp * 0.03 : 0,
        beetleDmgBonus: queenBeetleAmp * 4 + (queenMastery ? 6 : 0),
        beetleRadiusBonus: queenBeetleAmp * 0.9
      },
      phantom: {
        speedMult: (1 + r('phantom_dmg') * 0.15) * finalGlobalSpeed,
        dmgBonus: r('phantom_dmg') + (phantomMastery ? 2 : 0),
        dmgMult: artPhaseDmg,
        maxActive: boostCap(2 + r('phantom_cap')),
        blinkCdSec: Math.max(2.4, 6.0 - r('phantom_cap') * 0.8 - (phantomEvoRift ? 1.2 : 0) - artPhaseCd),
        blinkRangeMult: phantomEvoRift ? 1.6 : 1.0,
        evolved: phantomEvoSparks,
        riftEvolved: phantomEvoRift,
        mastery: phantomMastery,
        sparkDmgBonus: r('phantom_sparks_amp') * 2,
        sparkRadius: 5.4 + r('phantom_sparks_amp') * 1.4,
        riftBlastRadius: 4.5 + phantomRiftAmp * 0.7,
        riftBlastDmg: 7 + phantomRiftAmp * 3,
        riftBonusSec: phantomRiftAmp * 2.0
      }
    };
  }
}
