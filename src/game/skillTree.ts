import { DEMO_MAX_LEVELS, isDemoVersion } from '../core/buildConfig';
import { setLang } from '../core/i18n';
import { LEVELS } from '../core/levels';
import {
  AchievementDef,
  AntSkinId,
  AutoSummonMode,
  BlessingId,
  CareerStats,
  DisplayMode,
  GameSettings,
  LevelRecord,
  MutationId,
  PlayableAntId,
  ResolutionId,
  SaveState,
  SkillBranch,
  SkillNodeDef
} from '../core/types';
import { findNewlyEarnedAchievements, getAchievementById } from './achievements';
import { getBlessingById } from './blessings';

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
    description: 'Живёт долго, неспешно ползёт и методично выгрызает мягкую и среднюю породу.',
    descriptionEn: 'Lives long, crawls calmly, and methodically carves through soil and medium rock.',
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
    shape: 'circle',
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
    shape: 'circle',
    icon: 'swarm',
    category: 'Рабочий',
    categoryEn: 'Worker',
    title: 'Больше рабочих',
    titleEn: 'Expanded Workforce',
    description: '+3 к максимуму одновременно активных Рабочих.',
    descriptionEn: '+3 maximum active Workers.',
    cost: 2,
    maxRank: 4,
    requires: ['worker_spd', 'worker_life']
  },
  {
    id: 'worker_evo',
    gx: 1,
    gy: -2,
    branch: 'worker',
    shape: 'square',
    icon: 'evo',
    category: 'Эволюция Рабочего (Выбор 1 из 2)',
    categoryEn: 'Worker Evolution (Choose 1 of 2)',
    title: 'Эволюция: Титан-труженик',
    titleEn: 'Evolution: Titan Worker',
    description: 'Эволюция Рабочих: +12% к скорости, +1 к урону, +1 к лимиту, чуть шире проход и 15% шанс изумрудного микро-импульса по соседним блокам. Блокирует «Муравья-наездника». (После сахара на 1-м ур.)',
    descriptionEn: 'Worker evolution: +12% speed, +1 damage, +1 cap, slightly wider tunnel, and 15% emerald micro-pulse on nearby blocks. Locks Ant Rider. (After Level 1 Sugar)',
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
    shape: 'square',
    icon: 'swarm',
    category: 'Эволюция Рабочего (Выбор 1 из 2)',
    categoryEn: 'Worker Evolution (Choose 1 of 2)',
    title: 'Эволюция: Муравей-наездник',
    titleEn: 'Evolution: Ant Rider',
    description: 'Уменьшает максимум Рабочих вдвое (÷2). Каждый Рабочий становится Наездником: находит ближайшего союзного муравья (Воина, Разведчика, Матку, Фазового или Ищейку), садится на него и усиливает ВСЕ его атрибуты и эволюцию на +25%! Блокирует «Титана-труженика». (После сахара на 2-м ур.)',
    descriptionEn: 'Halves max Workers (÷2). Each Worker becomes a Rider that mounts a nearby allied ant (Warrior, Scout, Queen, Phase Ant, or Bloodhound), boosting ALL of its attributes AND evolution power by +25%! Locks Titan Worker. (After Level 2 Sugar)',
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
    description: '+1 к урону Рабочих по твёрдым породам (глина, камень, обсидиан) и 20% шанс критического укуса ×2!',
    descriptionEn: '+1 Worker damage vs dense rock (Clay, Stone, Obsidian) and a 20% chance for a ×2 critical bite!',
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
    description: 'Тяжёлый таран: идёт строго в выбранном направлении и крушит несколько блоков сразу. Разблокировка даёт +1 ♦ за каждый кристалл и 5-мин. бонус!',
    descriptionEn: 'Heavy battering ram: marches straight along your aimed line and smashes multiple blocks at once. Unlocking grants +1 ♦ per crystal & 5-min bonus!',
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
    shape: 'circle',
    icon: 'cleave',
    category: 'Воин',
    categoryEn: 'Warrior',
    title: 'Широкий захват',
    titleEn: 'Wide Cleave',
    description: 'Заметно расширяет зону удара Воина (+0.85 радиуса за ранг), пробивая широкие коридоры.',
    descriptionEn: 'Significantly expands Warrior strike radius (+0.85 radius per rank) to carve wide corridors.',
    cost: 4,
    maxRank: 3,
    requires: ['warrior_dmg']
  },
  {
    id: 'warrior_evo',
    gx: -3,
    gy: 1,
    branch: 'warrior',
    shape: 'square',
    icon: 'evo',
    category: 'Эволюция Воина (Выбор 1 из 2)',
    categoryEn: 'Warrior Evolution (Choose 1 of 2)',
    title: 'Эволюция: Расщепляющий таран',
    titleEn: 'Evolution: Wall-Splitter',
    description: 'При первом столкновении с нерушимой стеной Воин выпускает в обе стороны вдоль неё 2 фланкеров (в 2 раза слабее Воина), огибающих и выгрызающих контур. Блокирует «Сейсмический молот». (После сахара на 3-м ур.)',
    descriptionEn: 'On first collision with an indestructible wall, Warriors split off 2 opposite-direction flankers (2× weaker than a Warrior) that hug and carve the contour. Locks Seismic Hammer. (After Level 3 Sugar)',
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
    shape: 'square',
    icon: 'cleave',
    category: 'Эволюция Воина (Выбор 1 из 2)',
    categoryEn: 'Warrior Evolution (Choose 1 of 2)',
    title: 'Эволюция: Сейсмический молот',
    titleEn: 'Evolution: Seismic Hammer',
    description: 'Каждый 3-й удар Воина вызывает округлую сейсмическую ударную волну вокруг точки удара, нанося умеренный урон всем соседним блокам и паразитам в радиусе. Блокирует «Расщепляющий таран». (После сахара на 6-м ур.)',
    descriptionEn: 'Every 3rd Warrior strike unleashes a circular seismic shockwave around the impact point, dealing moderate AoE damage to surrounding blocks and parasites. Locks Wall-Splitter. (After Level 6 Sugar)',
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
    shape: 'circle',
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
    shape: 'circle',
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
    description: '+2 к урону Воина и +30% к урону по Обсидиану, Потрескавшемуся базальту, Магме и Подземным паразитам!',
    descriptionEn: '+2 Warrior damage and +30% damage against Obsidian, Cracked Basalt, Magma Obsidian, and Subterranean Parasites!',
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
    description: 'Стремительный рикошетчик! Быстро разведывает карту и наносит серии укусов при отскоках. Разблокировка даёт +1 ♦ за каждый кристалл и 5-мин. бонус!',
    descriptionEn: 'Lightning ricochet explorer! Rapidly maps tunnels and chips rock on every bounce. Unlocking grants +1 ♦ per crystal & 5-min bonus!',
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
    shape: 'circle',
    icon: 'poison',
    category: 'Разведчик',
    categoryEn: 'Scout',
    title: 'Ядовитый рикошет',
    titleEn: 'Venomous Ricochet',
    description: 'При отскоке Разведчик отравляет задетые блоки кислотой — они разъедаются ещё 4.5 сек (до 3.5 урона/сек).',
    descriptionEn: 'On bounce, Scouts coat blocks in acid venom that corrodes rock for 4.5s (up to 3.5 DPS).',
    cost: 3,
    maxRank: 3,
    requires: ['scout_spd']
  },
  {
    id: 'scout_evo',
    gx: 3,
    gy: 2,
    branch: 'scout',
    shape: 'square',
    icon: 'evo',
    category: 'Эволюция Разведчика (Выбор 1 из 2)',
    categoryEn: 'Scout Evolution (Choose 1 of 2)',
    title: 'Эволюция: Кислотный залп',
    titleEn: 'Evolution: Acid Volley',
    description: 'При столкновении с любым союзным муравьём (включая выводок Матки!) Разведчик выпускает 3–4 самонаводящихся кислотных брызга до ближайших стен породы или паразитов. Блокирует «Плазменный рикошет». (После сахара на 4-м ур.)',
    descriptionEn: 'When colliding with any allied ant (including Queen brood!), Evolved Scouts fire 3–4 homing Acid Globules across open space onto nearby rock or parasites. Locks Plasma Ricochet. (After Level 4 Sugar)',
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
    shape: 'square',
    icon: 'bounce',
    category: 'Эволюция Разведчика (Выбор 1 из 2)',
    categoryEn: 'Scout Evolution (Choose 1 of 2)',
    title: 'Эволюция: Плазменный рикошет',
    titleEn: 'Evolution: Plasma Ricochet',
    description: 'Каждый отскок от стены даёт заряд плазмы (до 6 стаков на 3.5 сек): +35% к урону за заряд! Каждый 3-й отскок подряд пробивает стену насквозь плазменным лучом (4 пикс.) с ожогом породы и паразитов. Блокирует «Кислотный залп». (После сахара на 7-м ур.)',
    descriptionEn: 'Each wall bounce grants a Plasma stack (up to 6 stacks for 3.5s): +35% damage per stack! Every 3rd consecutive bounce fires a piercing 4 px Plasma Beam straight into the wall, scorching rock and parasites. Locks Acid Volley. (After Level 7 Sugar)',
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
    shape: 'circle',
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
    description: '+3 к максимуму активных Разведчиков.',
    descriptionEn: '+3 maximum active Scouts.',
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
    description: '+45% к урону кислотного яда Разведчиков и +2 сек к длительности разъедания блоков и паразитов!',
    descriptionEn: '+45% Scout acid venom DPS and +2s corrosion duration on rock and parasites!',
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
    shape: 'circle',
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
    description: 'Неспешно ползёт, выпускает выводок и усиливает всех союзных муравьёв в малом радиусе вокруг себя (+35% скорости, +1 урон). Разблокировка даёт +1 ♦ за каждый кристалл и 5-мин. бонус!',
    descriptionEn: 'Slowly marches, spawns brood, and buffs all nearby allied ants in a small aura (+35% speed, +1 damage). Unlocking grants +1 ♦ per crystal & 5-min bonus!',
    cost: 7,
    maxRank: 1,
    requires: ['worker_dmg', 'scout_unlock']
  },
  {
    id: 'queen_rate',
    gx: 0,
    gy: 3,
    branch: 'queen',
    shape: 'circle',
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
    description: 'Аура Матки даёт ещё +1 к урону всем союзникам вокруг, выводок получает +2 к урону, а взрывные жучки +6 к урону взрыва!',
    descriptionEn: 'Queen aura grants an extra +1 damage to nearby allies, brood gains +2 damage, and Exploding Beetles deal +6 blast damage!',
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
    shape: 'circle',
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
    shape: 'square',
    icon: 'evo',
    category: 'Эволюция Матки (Выбор 1 из 2)',
    categoryEn: 'Queen Evolution (Choose 1 of 2)',
    title: 'Эволюция: Императрица роя',
    titleEn: 'Evolution: Swarm Empress',
    description: 'Удваивает радиус ауры Матки (×2) и превращает её в обжигающую ауру, которая медленно выжигает породу и паразитов вокруг Матки (вместо усиления союзников), а также даёт 10% шанс породить взрывного жучка (радиус взрыва ×1.5!). Блокирует «Матриарха-титана». (После сахара на 5-м ур.)',
    descriptionEn: 'Doubles Queen aura radius (×2) and turns it into a Scorching Aura that slowly burns rock blocks and parasites around the Queen (instead of buffing allies), plus grants a 10% chance to hatch an Exploding Beetle (1.5× blast radius!). Locks Brood Matriarch. (After Level 5 Sugar)',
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
    shape: 'circle',
    icon: 'cleave',
    category: 'Матка • Ветка Императрицы',
    categoryEn: 'Queen • Empress Upgrade',
    title: 'Взрывная кладка',
    titleEn: 'Volatile Hatchery',
    description: '+3% к шансу появления взрывного жучка, +0.9 пикс. к радиусу и +4 к урону взрыва за ранг.',
    descriptionEn: '+3% Exploding Beetle hatch chance, +0.9 px blast radius, and +4 blast damage per rank.',
    cost: 15,
    maxRank: 3,
    requires: ['queen_evo']
  },
  {
    id: 'queen_evo_matriarch',
    gx: 0,
    gy: 4,
    branch: 'queen',
    shape: 'square',
    icon: 'queen',
    category: 'Эволюция Матки (Выбор 1 из 2)',
    categoryEn: 'Queen Evolution (Choose 1 of 2)',
    title: 'Эволюция: Матриарх-титан',
    titleEn: 'Evolution: Brood Matriarch',
    description: 'Ускоряет кладку Матки ×1.65, аура даёт +2 урона (вместо +1), а выводок получает +2 урона и +50% жизни! Блокирует «Императрицу роя». (После сахара на 5-м ур.)',
    descriptionEn: 'Boosts Queen hatch rate ×1.65, aura grants +2 damage (instead of +1), and brood gains +2 damage & +50% lifespan! Locks Swarm Empress. (After Level 5 Sugar)',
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
    shape: 'circle',
    icon: 'brood',
    category: 'Матка • Ветка Матриарха',
    categoryEn: 'Queen • Matriarch Upgrade',
    title: 'Королевский указ',
    titleEn: 'Royal Decree',
    description: '+12% к бонусу скорости от ауры Матки за ранг и +1 к лимиту Маток на 3-м ранге!',
    descriptionEn: '+12% Queen aura speed buff per rank and +1 max active Queen at Rank 3!',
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
    shape: 'circle',
    icon: 'phase',
    category: 'Фазовый муравей',
    categoryEn: 'Phase Ant',
    title: 'Фазовый импульс',
    titleEn: 'Phase Pulse',
    description: '+1 к урону Фазового и +15% скорости. (Напоминание: каждый скачок Фазового оставляет на 5с Квантовый Разлом — пролетающие через него Разведчики и Рабочие получают +20% скорости и +1 урона на 4с!)',
    descriptionEn: '+1 Phase Ant damage & +15% speed. (Each Phase blink leaves a 5s Quantum Rift: passing Scouts & Workers gain +20% speed and +1 damage for 4s!)',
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
    description: '+1 к лимиту Фазовых муравьёв и -0.8 сек к перезарядке фазового скачка (и созданию Квантовых Разломов).',
    descriptionEn: '+1 max active Phase Ants and -0.8s quantum blink & Quantum Rift cooldown.',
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
    description: '+2 к урону Фазового, +25% к урону Квантовых искр и Разлома сингулярности и +1.2 пикс. к радиусу квантового импульса!',
    descriptionEn: '+2 Phase Ant damage, +25% Quantum Sparks & Singularity blast damage, and +1.2 px quantum pulse radius!',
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
    shape: 'square',
    icon: 'evo',
    category: 'Мутация Фазового (Выбор 1 из 2)',
    categoryEn: 'Phase Mutation (Choose 1 of 2)',
    title: 'Мутация: Квантовые искры',
    titleEn: 'Mutation: Quantum Sparks',
    description: 'Вокруг Фазового постоянно бьют усиленные квантовые искры (+20% мощи!), повреждая ближайшие блоки и паразитов. Блокирует «Разлом сингулярности».',
    descriptionEn: 'Continuous supercharged quantum sparks (+20% power!) arc around Phase Ants, damaging nearby rock and parasites. Locks Singularity Rift.',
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
    shape: 'circle',
    icon: 'cleave',
    category: 'Фазовый • Ветка Искр',
    categoryEn: 'Phase • Sparks Upgrade',
    title: 'Перегрузка искр',
    titleEn: 'Spark Overload',
    description: 'Увеличивает урон квантовых искр (+2 за ранг) и расширяет их радиус (+1.4 пикс. за ранг).',
    descriptionEn: 'Increases Quantum Sparks damage (+2 per rank) and expands spark field radius (+1.4 px per rank).',
    cost: 12,
    maxRank: 3,
    requires: ['phantom_evo']
  },
  {
    id: 'phantom_evo_rift',
    gx: -1,
    gy: -2,
    branch: 'phantom',
    shape: 'square',
    icon: 'phase',
    category: 'Мутация Фазового (Выбор 1 из 2)',
    categoryEn: 'Phase Mutation (Choose 1 of 2)',
    title: 'Мутация: Разлом сингулярности',
    titleEn: 'Mutation: Singularity Rift',
    description: 'Дальность скачка +60%, КД −1.2с, мощный взрыв сингулярности срабатывает В ОБЕИХ ТОЧКАХ — на старте и при приземлении (бьёт породу и паразитов!), а Квантовый Разлом усиливает пролетающих Разведчиков и Рабочих (+30% скор., +2 урона на 4с)! Блокирует «Квантовые искры».',
    descriptionEn: '+60% blink range, -1.2s cooldown, a powerful Singularity blast detonates at BOTH departure AND arrival points (hitting rock & parasites!), and Quantum Rifts supercharge passing Scouts & Workers (+30% speed & +2 dmg for 4s)! Locks Quantum Sparks.',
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
    shape: 'circle',
    icon: 'radar',
    category: 'Фазовый • Ветка Разлома',
    categoryEn: 'Phase • Rift Upgrade',
    title: 'Эхо разлома',
    titleEn: 'Rift Resonance',
    description: 'Расширяет взрыв сингулярности (+0.7 пикс. радиуса, +3 урона) и продлевает жизнь Квантового Разлома (+2 сек за ранг).',
    descriptionEn: 'Expands Singularity blast (+0.7 px radius, +3 damage) and extends Quantum Rift lifetime (+2s per rank).',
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
    shape: 'circle',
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
    shape: 'circle',
    icon: 'radar',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Чутьё колонии',
    titleEn: 'Colony Sense',
    description: 'Увеличивает радиус обнаружения кристаллов и подземных находок вокруг тоннелей (+5 пикс. за ранг).',
    descriptionEn: 'Expands crystal & underground find vision radius around tunnels (+5 px per rank).',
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
    description: '+10 сек к длительности Маяка (база 30 сек), -15 сек к кулдауну и +8% скорости по тоннелям к Маяку за ранг.',
    descriptionEn: '+10s Beacon duration (30s base), -15s cooldown & +8% tunnel speed toward Beacon per rank.',
    cost: 3,
    maxRank: 4,
    requires: []
  },
  {
    id: 'colony_synergy',
    gx: -10,
    gy: 4,
    branch: 'colony',
    shape: 'circle',
    icon: 'swarm',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Синергия роя',
    titleEn: 'Swarm Synergy',
    description: '+1 к урону каждого муравья, когда рядом копает муравей другого класса. (Открывается после сахара на 6-м уровне)',
    descriptionEn: '+1 bonus damage whenever an ant digs near another ant of a different class. (Unlocks after Sugar on Level 6)',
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
    description: '+17% к скорости бега ВСЕХ муравьёв по уже прорытым коридорам — незаменимо на гигантских картах! (Открывается после сахара на 8-м уровне)',
    descriptionEn: '+17% sprint speed for ALL ants through open dug tunnels — essential for mega-maps! (Unlocks after Sugar on Level 8)',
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
    shape: 'circle',
    icon: 'phase',
    panel: 'side',
    category: 'Общие улучшения',
    categoryEn: 'General Upgrades',
    title: 'Квантовый усилитель',
    titleEn: 'Quantum Amplifier',
    description: '+10% (мин. +1) к максимальному лимиту ВСЕХ классов муравьёв. (Открывается после сахара на 9-м уровне)',
    descriptionEn: '+10% (min +1) max active cap for ALL ant classes. (Unlocks after Sugar on Level 9)',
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
  return {
    language: 'ru',
    soundtrack: 'emerald',
    autoSwitchTrack: true,
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.65,
    sfxVolume: 0.75,
    autoSummon: false,
    autoSummonMode: 'smart',
    autoSummonTypes: createDefaultAutoSummonTypes(),
    displayMode: 'fullscreen',
    resolution: 'auto',
    selectedSkin: 'classic',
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
      rawMode === 'beacon' || rawMode === 'nest' || rawMode === 'smart' ? rawMode : 'smart';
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

    const settings: GameSettings = {
      ...createDefaultSettings(),
      ...parsedSettings,
      language: parsedSettings.language === 'en' ? 'en' : 'ru',
      musicVolume:
        typeof parsedSettings.musicVolume === 'number'
          ? parsedSettings.musicVolume
          : (legacyVol ?? 0.65),
      sfxVolume:
        typeof parsedSettings.sfxVolume === 'number'
          ? parsedSettings.sfxVolume
          : (legacyVol ?? 0.75),
      autoSummonMode,
      autoSummonTypes: {
        ...createDefaultAutoSummonTypes(),
        ...(parsedSettings.autoSummonTypes || {})
      },
      displayMode,
      resolution,
      selectedSkin,
      parasitesEnabled: parsedSettings.parasitesEnabled !== false,
      uiScale:
        typeof parsedSettings.uiScale === 'number' && Number.isFinite(parsedSettings.uiScale)
          ? Math.max(0.85, Math.min(1.2, Math.round(parsedSettings.uiScale * 20) / 20))
          : 1
    };

    const completedLevels = Array.isArray(parsed.completedLevels) ? parsed.completedLevels.filter((x) => typeof x === 'string') : [];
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
    const blessingClaimedLevels = Array.isArray(parsed.blessingClaimedLevels) ? [...parsed.blessingClaimedLevels] : [];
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
      } else {
        unlockedBlessings.push(bid as BlessingId);
      }
    }
    for (const [lvlId, rec] of Object.entries(records)) {
      if (rec.cleared100 && !blessingClaimedLevels.includes(lvlId)) {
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
    const payload = JSON.stringify({
      v: 1,
      state: this.state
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors
    }
  }

  resetAllProgress() {
    const prevSettings = { ...this.state.settings };
    this.state = createDefaultSave();
    this.state.settings = prevSettings;
    this.save();
  }

  /** Resets skill tree & skill points for a fresh level run, applying permanent mutations & secret artifacts! */
  resetTreeForNewLevel(levelId: string) {
    this.state.currentLevelId = levelId;
    this.state.nodeRanks = { worker_root: 1 };
    const mutBonus = this.hasMutation('start_sp_3') ? 3 : 0;
    const artifactBonus = this.state.artifacts.length;
    const blessingBonus = this.hasBlessing('blessing_ancient_memory') ? 2 : 0;
    this.state.skillPoints = mutBonus + artifactBonus + blessingBonus;
    this.recordLevelStart(levelId);
    this.save();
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

  /** Permanent Main Menu Shop: Buy Alien (4) or Cosmic (4, Full Game only) cosmetic skin */
  buySkin(skin: 'alien' | 'cosmic'): boolean {
    if (skin === 'cosmic' && isDemoVersion) return false;
    if (this.state.unlockedSkins.includes(skin)) return false;
    const cost = 4;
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
    if (id === 'worker' || id === 'compass') return true;
    if (id === 'warrior') return this.getRank('warrior_unlock') > 0;
    if (id === 'scout') return this.getRank('scout_unlock') > 0;
    if (id === 'queen') return this.getRank('queen_unlock') > 0;
    if (id === 'phantom') return Boolean(this.state.secretAntUnlocked);
    return false;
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
    const boostCap = (base: number) =>
      qCapRank > 0 ? Math.max(base + qCapRank, Math.round(base * (1 + qCapRank * 0.10))) : base;
    const allMapsMasterDmg = this.state.completedLevels.length >= LEVELS.length ? 1.1 : 1.0;
    const finalGlobalSpeed = metabMult * achSpeedMult;
    const finalGlobalDmgMult = achDmgMult * allMapsMasterDmg;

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
      globalLifeMult: (1 + r('colony_life') * 0.25) * echoMult * artLifeMult,
      globalSpeedMult: finalGlobalSpeed,
      globalDmgMult: finalGlobalDmgMult,
      globalDmgBonus: 0,
      visionBonusPx: r('all_vision') * 5 + radarBonus,
      beaconDurationSec: Math.round((30 + beaconRank * 10) * (outpostEcho ? 1.25 : 1)),
      beaconCooldownSec: Math.max(40, 90 - beaconRank * 15),
      beaconTunnelSpeedMult: 1 + beaconRank * 0.08,
      beaconForwardSpawn: false,
      tunnelSpeedMult: (1 + r('colony_express') * 0.17) * (quantumTrail ? 1.22 : 1) * artTunnelSpd,
      swarmSynergyDmg: r('colony_synergy'),
      outpostSpawnRateMult: outpostEcho ? 1.35 : 1,
      venomMult: (venomSurge ? 1.4 : 1) * artVenomMult * (scoutMastery ? 1.45 : 1),
      riftDurationSec: (quantumTrail ? 7.5 : 5.0) + phantomRiftAmp * 2.0,
      parasiteDmgMult: (this.hasMutation('parasite_bane') ? 1.5 : 1) * artParasiteDmg * (this.hasBlessing('blessing_titan_jaws') ? 1.2 : 1),
      parasiteBonusSp: this.hasMutation('parasite_bane') ? 1 : 0,
      seismicSteps: this.hasMutation('seismic_steps'),
      beaconSurge: this.hasMutation('beacon_surge'),
      cocoonCount: this.hasMutation('double_cocoon') ? 5 : 3,
      sugarDustDurationSec: this.hasMutation('double_cocoon') ? 22 : 15,
      sporeChainBlessing: this.hasBlessing('blessing_spore_chain'),
      magneticCrystalBlessing: this.hasBlessing('blessing_magnetic_sp'),
      titanJawsBlessing: this.hasBlessing('blessing_titan_jaws'),
      crystalBonus: crystalUnlockBonus,
      crystalLuckChance: (this.hasMutation('crystal_luck') ? 0.25 : 0) + goldenVeinsLuck,
      hardBlockBonusDmg: r('colony_armor') + acidBonus,
      queenAnomaly: this.hasMutation('queen_anomaly'),
      farSense: this.hasMutation('far_sense'),
      compassCooldownSec: Math.max(45, (hasCompassMut ? 78 : 120) - artCompassCd),
      compassDuration: hasCompassMut ? 9.0 : 6.5,
      worker: {
        speedMult: (1 + r('worker_spd') * 0.22) * (workerEvo ? 1.12 : 1) * finalGlobalSpeed,
        dmgBonus: r('worker_dmg') + (workerEvo ? 1 : 0),
        dmgMult: artWorkerDmg,
        lifeMult: 1 + r('worker_life') * 0.35,
        maxActive: workerRider
          ? Math.max(1, Math.floor(boostCap(6 + twinBonus + r('worker_cap') * 3) / 2))
          : boostCap(6 + twinBonus + r('worker_cap') * 3 + (workerEvo ? 1 : 0)),
        evolved: workerEvo,
        riderEvolved: workerRider,
        mastery: workerMastery
      },
      warrior: {
        speedMult: (1 + r('warrior_spd') * 0.2) * finalGlobalSpeed,
        dmgBonus: r('warrior_dmg') + (warriorMastery ? 2 : 0),
        dmgMult: artWarriorDmg,
        radiusBonus: r('warrior_cleave') * 0.85 + artWarriorCleave,
        maxActive: boostCap(2 + r('warrior_cap')),
        evolved: warriorEvo,
        seismicEvolved: warriorSeismic,
        mastery: warriorMastery
      },
      scout: {
        speedMult: (1 + r('scout_spd') * 0.17) * finalGlobalSpeed,
        dmgBonus: r('scout_dmg'),
        dmgMult: artScoutDmg,
        lifeMult: 1 + r('scout_life') * 0.4,
        maxActive: boostCap(4 + r('scout_cap') * 3),
        poisonRank: r('scout_poison'),
        evolved: scoutEvo,
        plasmaEvolved: scoutPlasma,
        mastery: scoutMastery
      },
      queen: {
        spawnRateMult: (1 + r('queen_rate') * 0.17) * (queenMatriarch ? 1.65 : 1) * finalGlobalSpeed * artQueenRate,
        broodDmgBonus: r('queen_brood_dmg') + (queenMatriarch ? 2 : 0) + (queenMastery ? 2 : 0),
        broodLifeMult: (1 + r('queen_brood_life') * 0.25) * (queenMatriarch ? 1.5 : 1),
        maxActive: boostCap(1 + r('queen_brood_life') + (queenAuraAmp >= 3 ? 1 : 0)),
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
