import { Language } from './types';

let currentLang: Language = 'ru';

export function getLang(): Language {
  return currentLang;
}

export function setLang(lang: Language) {
  currentLang = lang === 'en' ? 'en' : 'ru';
}

export function isEn(): boolean {
  return currentLang === 'en';
}

/** Picks localized string for bilingual data structures */
export function loc(ru: string, en?: string): string {
  return currentLang === 'en' && en ? en : ru;
}

/** Formats integer with locale thousands separator */
export function formatNum(n: number): string {
  return Math.round(n).toLocaleString(currentLang === 'en' ? 'en-US' : 'ru-RU');
}

/** Formats elapsed seconds for personal records (MM:SS or H:MM:SS) */
export function formatRecordTime(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec) || sec <= 0) return '—';
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Formats total lifetime play time cleanly (e.g. 2ч 14м / 2h 14m, or 18м / 18m, or 42с / 42s) */
export function formatPlayTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (currentLang === 'en') {
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${rem}s`;
    return `${rem}s`;
  }
  if (h > 0) return `${h}ч ${m}м`;
  if (m > 0) return `${m}м ${rem}с`;
  return `${rem}с`;
}

export const STRINGS: Record<string, { ru: string; en: string }> = {
  // Document & Main Menu
  docTitle: { ru: 'Sugar Ants — Медитативная колония', en: 'Sugar Ants — Meditative Colony' },
  skipNote: { ru: 'Нажмите, чтобы пропустить', en: 'Click or press any key to skip' },
  tagline: { ru: 'МЕДИТАТИВНАЯ СИМУЛЯЦИЯ КОЛОНИИ', en: 'MEDITATIVE COLONY SIMULATION' },
  play: { ru: 'ИГРАТЬ', en: 'PLAY' },
  continueRun: { ru: 'ПРОДОЛЖИТЬ', en: 'CONTINUE' },
  multiplayer: { ru: 'КООП-РЕЖИМ', en: 'CO-OP MODE' },
  mpMeta: { ru: '🚧 В разработке', en: '🚧 In Development' },
  mpInDevToast: {
    ru: '🚧 Кооп-режим пока в разработке — скоро вернётся!',
    en: '🚧 Co-op mode is currently in development — coming soon!'
  },
  secretFinds: { ru: 'СЕКРЕТНЫЕ НАХОДКИ', en: 'SECRET FINDS' },
  achievements: { ru: 'АЧИВКИ', en: 'ACHIEVEMENTS' },
  maps: { ru: 'Карты', en: 'Maps' },
  gallery: { ru: 'Галерея', en: 'Gallery' },
  stats: { ru: 'Статистика', en: 'Stats' },
  mutations: { ru: 'Мутации', en: 'Mutations' },
  settings: { ru: 'Настройки', en: 'Settings' },
  credits: { ru: 'Авторы', en: 'Credits' },
  ourTelegram: { ru: 'Наш Telegram', en: 'Our Telegram' },
  skills: { ru: 'Навыки', en: 'Skills' },

  // HUD Tooltips & Labels
  tipMainMenu: { ru: 'Главное меню', en: 'Main Menu' },
  tipSelectLevel: { ru: 'Выбор уровня', en: 'Select Map' },
  tipMutations: { ru: 'Активные мутации', en: 'Active Mutations' },
  tipArtifacts: { ru: 'Секретные находки (+1 стартовое очко навыков)', en: 'Secret Finds (+1 starting Skill Point each)' },
  tipAchievements: { ru: 'Ачивки (+1% к скорости и урону всех муравьёв за каждую)', en: 'Achievements (+1% all-ant speed & damage each)' },
  tipSp: { ru: 'Очки навыков (из кристаллов и находок)', en: 'Skill Points (from crystals & finds)' },
  tipSpTimer: { ru: 'Бонусное +1 очко навыков каждые 5 минут', en: 'Bonus +1 Skill Point every 5 minutes' },
  toastTimedSp: { ru: '⏳ +1 ♦ очко навыков (бонус за 5 минут)!', en: '⏳ +1 ♦ Skill Point (5-minute bonus)!' },
  tipArt: { ru: 'Открыто скрытой картины', en: 'Hidden artwork revealed' },
  tipDig: { ru: 'Прогрызено породы', en: 'Terrain excavated' },
  tipSugar: { ru: 'Статус поиска сахара', en: 'Sugar hunt status' },
  tipRush: { ru: 'Сахарная лихорадка: скорость ×1.6!', en: 'Sugar Rush: ×1.6 colony speed!' },
  tipAuto: { ru: 'Умный авто-призыв: нажми, чтобы вкл/выкл', en: 'Smart Auto-Summon: click to toggle on/off' },
  tipAutoConfig: { ru: 'Настроить умный авто-призыв (режим и муравьи)', en: 'Configure Smart Auto-Summon (mode & ants)' },
  autoFabLabel: { ru: 'Авто', en: 'Auto' },
  autoPopoverTitle: { ru: 'Умный авто-призыв', en: 'Smart Auto-Summon' },
  autoModeLabel: { ru: 'Стратегия', en: 'Strategy' },
  autoModeSmart: { ru: 'Умный', en: 'Smart' },
  autoModeCleanup: { ru: 'Дочистка', en: 'Cleanup' },
  autoModeCursor: { ru: 'Клик', en: 'Last Click' },
  autoModeBeacon: { ru: 'Метка', en: 'Beacon' },
  autoModeNest: { ru: 'Центр', en: 'Center' },
  autoModeSmartHint: {
    ru: 'Ищет кристаллы и находки, Воинов шлёт в твёрдую породу, Разведчиков — в туман, Маток — в разные крылья.',
    en: 'Hunts crystals & finds, aims Warriors at hard rock, Scouts into dark fog, and spreads Queens across tunnels.'
  },
  autoModeCleanupHint: {
    ru: 'Фронт работ: выпускает муравьёв прямо у самых мелких недокопанных островков по краям карты (идеально для 100%).',
    en: 'Edge cleanup: deploys ants right beside the smallest remaining un-dug pockets for fast 100% clears.'
  },
  autoModeCursorHint: {
    ru: 'Точка клика: автоматически продолжает выпускать муравьёв в последнюю точку, куда вы нажали мышкой.',
    en: 'Last Click: keeps deploying new ants right at the last spot where you manually clicked.'
  },
  autoModeBeaconHint: {
    ru: 'Выпускает муравьёв прямо у края тоннеля рядом с активной феромонной меткой.',
    en: 'Deploys ants right at the tunnel frontier closest to your active Pheromone Beacon.'
  },
  autoModeNestHint: {
    ru: 'Спокойно выпускает муравьёв из стартового центра карты в сторону ближайшей породы.',
    en: 'Calmly deploys ants from the starting clearing toward nearby rock.'
  },
  autoAntsLabel: { ru: 'Кого призывать', en: 'Ants to summon' },
  tipBeacon: {
    ru: 'Феромонная метка (B): 30 сек, кулдаун 2 мин — притягивает Рабочих и выводок',
    en: 'Pheromone Beacon (B): 30s active, 2m cooldown — draws Workers & Brood'
  },
  beaconLabel: { ru: 'Метка', en: 'Beacon' },
  beaconAim: { ru: 'На карту', en: 'Tap map' },
  crushLabel: { ru: 'Раздавить', en: 'Crush All' },
  tipCrush: {
    ru: 'Раздавить всех активных муравьёв (X) • кулдаун 1 мин',
    en: 'Crush all active ants (X) • 1 min cooldown'
  },
  guideBtn: { ru: 'ГАЙД-КНИГА', en: 'GUIDE BOOK' },
  guideMeta: { ru: 'Муравьи • Породы • Находки', en: 'Ants • Rocks • Finds' },
  tipGuide: { ru: 'Книга-гайд по муравьям, породам и находкам', en: 'Guide Book: ants, rocks & underground finds' },
  guideTitle: { ru: '📖 Гайд-книга колонии', en: '📖 Colony Guide Book' },
  guideTabAnts: { ru: '🐜 Муравьи', en: '🐜 Ants' },
  guideTabBlocks: { ru: '🪨 Породы', en: '🪨 Rocks' },
  guideTabFinds: { ru: '💎 Находки', en: '💎 Finds' },
  guideTabTips: { ru: '🧭 Советы', en: '🧭 Tips' },
  tipSettings: { ru: 'Настройки и саундтрек', en: 'Settings & Soundtrack' },
  tipCenterCam: { ru: 'Центрировать камеру', en: 'Center Camera' },
  tipZoomIn: { ru: 'Приблизить', en: 'Zoom In' },
  tipZoomOut: { ru: 'Отдалить', en: 'Zoom Out' },
  autoShort: { ru: '🤖 Авто', en: '🤖 Auto' },
  sugarSearching: { ru: '', en: '' },
  sugarFoundShort: { ru: '✓', en: '✓' },
  tipOverview: { ru: 'Обзор всей карты (Space)', en: 'Map Overview (Space)' },
  challengesBtn: { ru: 'Испытания', en: 'Challenges' },
  challengesTitle: { ru: '⚔ Испытания колонии', en: '⚔ Colony Challenges' },
  challengeDone: { ru: '✓ Пройдено', en: '✓ Cleared' },
  challengeWinTitle: { ru: '🏆 Испытание пройдено!', en: '🏆 Challenge Complete!' },
  challengeFailTitle: { ru: '⏱ Время вышло!', en: '⏱ Time Up!' },
  challengeRetry: { ru: 'Повторить', en: 'Retry' },
  challengeListBtn: { ru: 'К испытаниям', en: 'Challenges' },
  challengeToolsLocked: { ru: 'Инструменты отключены в этом испытании', en: 'Tools disabled in this challenge' },
  respecBtn: { ru: 'Сброс древа (1×)', en: 'Respec Tree (1×)' },
  respecUsed: { ru: 'Сброс использован', en: 'Respec Used' },
  respecToast: { ru: '↺ Возвращено ♦ +{sp}', en: '↺ Refunded ♦ +{sp}' },
  respecNothing: { ru: 'Нечего сбрасывать', en: 'Nothing to refund' },
  timelapseBtn: { ru: '▶ Таймлапс', en: '▶ Timelapse' },
  timelapseTitle: { ru: '▶ Таймлапс раскопок', en: '▶ Excavation Timelapse' },
  timelapseReplay: { ru: '↻ Ещё раз', en: '↻ Replay' },
  stDefaultDesc: {
    ru: 'Наведите на узел, чтобы увидеть эффект.',
    en: 'Hover a node to inspect its effect.'
  },
  stDefaultDescTouch: {
    ru: 'Нажмите на узел, затем «Изучить».',
    en: 'Tap a node, then tap Unlock.'
  },
  stNeedLevel: {
    ru: '🔒 Сахар на ур. {n}',
    en: '🔒 Lvl {n} Sugar'
  },
  stExcludesTag: {
    ru: '⇄ Вместо: {name}',
    en: '⇄ Replaces: {name}'
  },
  stSecretDesc: {
    ru: '🔒 Очистите карту {n} («{name}») на 100%.',
    en: '🔒 Clear Map {n} ("{name}") to 100%.'
  },
  ready: { ru: 'Готов', en: 'Ready' },
  secShort: { ru: 'с', en: 's' },

  // 4-Beat Epic Intro
  introBeat0Kicker: { ru: 'ПОД ЗЕМЛЁЙ', en: 'BENEATH THE EARTH' },
  introBlocksWord: { ru: 'БЛОКОВ', en: 'BLOCKS' },
  introBeat0Small: { ru: 'ПОРОДЫ, КАМНЯ И ОБСИДИАНА', en: 'SOIL, STONE & OBSIDIAN' },
  introBeat1Kicker: { ru: 'ТВОЯ СИЛА', en: 'YOUR FORCE' },
  introBeat1Big: { ru: 'КОЛОНИЯ МУРАВЬЁВ', en: 'AN ANT COLONY' },
  introBeat1Small: { ru: 'РАБОЧИЕ • ВОИНЫ • РАЗВЕДЧИКИ • МАТКА', en: 'WORKERS • WARRIORS • SCOUTS • QUEEN' },
  introBeat2Kicker: { ru: 'ОДНА ЦЕЛЬ', en: 'ONE GOAL' },
  introBeat2Big: { ru: 'ОДИН САХАР', en: 'ONE SUGAR CUBE' },
  introBeat2Small: { ru: 'СПРЯТАН В САМОЙ ДАЛЬНЕЙ ГЛУБИНЕ', en: 'BURIED IN THE DEEPEST REACHES' },
  introMapWord: { ru: 'КАРТА', en: 'MAP' },
  introBeat3Big: { ru: 'ПРОГРЫЗИ ПУТЬ', en: 'CARVE YOUR WAY' },
  introBeat3Small: { ru: 'РАСКРОЙ ТАЙНУЮ КАРТИНУ', en: 'UNCOVER THE HIDDEN ARTWORK' },

  // Tutorial Hints
  hintLaunchTouch: { ru: 'Выбери муравья внизу, затем тапни или потяни по карте', en: 'Select an ant below, then tap or drag to launch' },
  hintLaunchDesktop: { ru: 'Нажми или потяни — выпустить муравья', en: 'Click or drag to launch an ant' },
  hintZoomTouch: { ru: 'Щипок двумя пальцами — зум камеры', en: 'Pinch with two fingers to zoom camera' },
  hintZoomDesktop: { ru: 'Колесо мыши — приблизить / отдалить', en: 'Scroll wheel to zoom in / out' },
  hintPanTouch: { ru: 'Проведи пальцем по карте — двигать камеру', en: 'Drag with 1 finger to pan the camera' },
  hintPanDesktop: { ru: 'ПКМ или WASD / стрелки — двигать камеру', en: 'Right-Click or WASD / Arrows to pan' },

  // Sugar Found Celebration & Epic Clear
  sugarCinemaBanner: { ru: '✦ КРИСТАЛЛ САХАРА ОБНАРУЖЕН ✦', en: '✦ SUGAR CRYSTAL UNCOVERED ✦' },
  sugarNewRecord: { ru: '🏆 НОВЫЙ РЕКОРД!', en: '🏆 NEW RECORD!' },
  sugarBadge: { ru: '✦ ГЛАВНАЯ НАХОДКА КАРТЫ ✦', en: '✦ GRAND MAP DISCOVERY ✦' },
  sugarTitle: { ru: 'САХАР НАЙДЕН!', en: 'SUGAR FOUND!' },
  sugarSub: { ru: 'Карта «{name}» покорена!', en: 'Map "{name}" conquered!' },
  statDug: { ru: 'Прогрызено', en: 'Excavated' },
  statArt: { ru: 'Картина', en: 'Artwork' },
  statCrystals: { ru: 'Кристаллов', en: 'Crystals' },
  statTime: { ru: 'Время', en: 'Time' },
  chooseMutationBtn: { ru: '🧬 Выбрать мутацию →', en: '🧬 Choose Mutation →' },
  continueBtn: { ru: 'Продолжить →', en: 'Continue →' },
  epicBadge: { ru: '✨ ШЕДЕВР ОТКРЫТ НА 100% ✨', en: '✨ MASTERPIECE 100% REVEALED ✨' },
  epicSub: { ru: 'Все блоки прогрызены — картина сияет во всей красе!', en: 'Every block excavated — the artwork shines in full glory!' },
  epicAdmire: { ru: 'Любоваться', en: 'Admire' },
  epicSavePng: { ru: '⬇ PNG', en: '⬇ PNG' },
  epicNext: { ru: 'Следующая карта →', en: 'Next Map →' },
  epicNextNamed: { ru: 'Далее: {name} →', en: 'Next: {name} →' },
  epicTopDmg: { ru: '🏆 Лидер урона', en: '🏆 Top Damage' },
  epicSpawnedLabel: { ru: 'Выпущено за карту', en: 'Deployed this map' },
  epicDmgUnit: { ru: 'урона', en: 'dmg' },

  // Skill Tree Inspector & Side General Upgrades
  stTitle: { ru: 'Дерево навыков', en: 'Skill Tree' },
  stGeneralTitle: { ru: 'Общие', en: 'General' },
  stSelectNode: { ru: 'Выберите узел', en: 'Select a node' },
  stSecretCat: { ru: 'Тайный навык', en: 'Hidden Mastery' },
  stSecretTitle: { ru: '???', en: '???' },
  stAvailableSp: { ru: 'Доступно очков', en: 'Available SP' },
  stLearn: { ru: 'Изучить', en: 'Unlock' },
  stUpgrade: { ru: 'Улучшить', en: 'Upgrade' },
  stMaxed: { ru: '✓ Изучено', en: '✓ Maxed' },

  // Modals: Maps / Levels
  mapsTitle: { ru: '🗺 Карты — Классический режим', en: '🗺 Maps — Classic Mode' },
  badgeHard: { ru: '🔥 Сложная', en: '🔥 Hard' },
  badgeExtreme: { ru: '💀 Экстрим', en: '💀 Extreme' },
  badgeDone: { ru: '🧊 Пройден', en: '🧊 Cleared' },
  badge100: { ru: '✨ 100%', en: '✨ 100%' },
  mapLockedDesc: { ru: 'Найдите сахар на предыдущем уровне, чтобы открыть', en: 'Find Sugar on the previous map to unlock' },
  btnContinue: { ru: 'Продолжить', en: 'Continue' },
  btnRestart: { ru: 'Заново', en: 'Restart' },
  btnPlay: { ru: 'Играть', en: 'Play' },
  btnLocked: { ru: 'Закрыт', en: 'Locked' },

  // Modal: Gallery
  galleryTitle: { ru: '🖼 Галерея картин ({n}/{total})', en: '🖼 Artwork Gallery ({n}/{total})' },
  gallerySummary: {
    ru: 'Очищайте карты на 100% — открывайте картины, таймлапсы и экспорт PNG.',
    en: 'Clear maps to 100% to unlock artworks, timelapses & PNG export.'
  },
  galleryClearedBadge: { ru: '✨ Переливающийся шедевр (100%)', en: '✨ Iridescent Masterpiece (100%)' },
  galleryDiscoveredBadge: { ru: '🧊 Картина открыта', en: '🧊 Artwork Discovered' },
  galleryLockedTitle: { ru: '??? (Скрытая картина)', en: '??? (Hidden Artwork)' },
  galleryLockedHint: { ru: 'Очистите карту «{name}» на 100%, чтобы открыть её в галерее', en: 'Clear "{name}" to 100% to unlock this artwork in the Gallery' },
  gallerySavePng: { ru: '⬇ Сохранить PNG', en: '⬇ Save PNG' },
  galleryPreview: { ru: '🔍 Открыть', en: '🔍 View' },
  gallerySavedToast: { ru: '🖼 Картина «{name}» сохранена в PNG!', en: '🖼 Saved "{name}" as PNG!' },
  galleryBack: { ru: '← Назад в галерею', en: '← Back to Gallery' },

  // Modal: Colony Statistics & Personal Records
  statsTitle: { ru: '📊 Статистика колонии и рекорды', en: '📊 Colony Stats & Personal Records' },
  statTotalBlocks: { ru: 'Прогрызено блоков', en: 'Blocks Excavated' },
  statTotalAnts: { ru: 'Выпущено муравьёв', en: 'Ants Summoned' },
  statTotalTime: { ru: 'Время в игре', en: 'Total Play Time' },
  statTotalCrystals: { ru: 'Собрано кристаллов', en: 'Crystals Collected' },
  statTotalSugars: { ru: 'Найдено сахаров', en: 'Sugars Found' },
  statFavAnt: { ru: 'Любимый муравей', en: 'Favorite Ant' },
  statNone: { ru: 'Пока нет', en: 'None yet' },
  statUndergroundTitle: { ru: 'Подземные находки и постоянные бонусы', en: 'Underground Finds & Permanent Bonuses' },
  statSpores: { ru: 'Взрывных спор', en: 'Explosive Spores' },
  statDust: { ru: 'Сахарной пыли', en: 'Sugar Dust Veins' },
  statCocoons: { ru: 'Древних коконов', en: 'Ancient Cocoons' },
  statSpeedBonus: { ru: 'Бонус ачивок (скор. и урон)', en: 'Ach. Bonus (Spd & Dmg)' },
  statStartSpBonus: { ru: 'Старт. очки (находки)', en: 'Start SP (artifacts)' },
  statClearedMaps: { ru: 'Карт на 100%', en: '100% Cleared Maps' },
  recordsTitle: { ru: 'Личные рекорды по картам', en: 'Personal Records by Map' },
  recSugarBest: { ru: 'Рекорд сахара', en: 'Best Sugar' },
  recClearBest: { ru: 'Рекорд 100%', en: 'Best 100%' },
  recMaxDig: { ru: 'Макс. раскопки', en: 'Max Dug' },
  recMaxArt: { ru: 'Макс. картина', en: 'Max Art' },

  // Modal: Artifacts / Achievements / Mutations / Credits
  artifactFoundTitle: { ru: '✨ Секретная находка обнаружена!', en: '✨ Secret Artifact Discovered!' },
  artifactFoundBonus: {
    ru: '♦ Постоянный бонус: +1 очко навыков (сейчас и на старте каждой карты!)',
    en: '♦ Permanent Bonus: +1 Skill Point (right now & at the start of every map!)'
  },
  artifactCollectBtn: { ru: 'Забрать в коллекцию', en: 'Add to Collection' },
  artifactsTitle: { ru: '🏺 Секретные находки ({n}/{total})', en: '🏺 Secret Finds ({n}/{total})' },
  artifactsSummaryTitle: {
    ru: 'Бонус коллекции: ♦ +{n} на старте',
    en: 'Collection Bonus: ♦ +{n} start SP'
  },
  artifactsSummaryDesc: {
    ru: '1 находка на карту = +1 ♦ на старте + постоянный баф.',
    en: '1 artifact per map = +1 start ♦ & permanent buff.'
  },
  artifactLockedName: { ru: '??? (Секретная находка)', en: '??? (Secret Artifact)' },
  artifactForeverBadge: { ru: '+1 ♦ навсегда', en: '+1 ♦ forever' },
  artifactHiddenOn: { ru: 'Спрятано в породе на карте «{name}»', en: 'Hidden deep inside "{name}"' },

  achTitle: { ru: '🏆 Ачивки ({n}/{total})', en: '🏆 Achievements ({n}/{total})' },
  achSpeedTitle: { ru: 'Бонус скорости и урона муравьёв', en: 'All-Ant Speed & Damage Bonus' },
  achSpeedPill: { ru: '⚡⚔ +{n}% к скор. и урону', en: '⚡⚔ +{n}% Spd & Dmg' },
  achSummaryDesc: {
    ru: 'Каждая ачивка даёт <strong>+1% к скорости и урону</strong> всех муравьёв.',
    en: 'Each achievement grants <strong>+1% speed & damage</strong> to all ants.'
  },
  achUnlockedToast: { ru: '🏆 Ачивка: {name} (+1% к скорости и урону!)', en: '🏆 Achievement: {name} (+1% Speed & Damage!)' },

  mutTitle: { ru: '🧬 Мутации колонии', en: '🧬 Colony Mutations' },
  mutEmptyTitle: { ru: 'Пока нет мутаций', en: 'No Mutations Yet' },
  mutEmptyDesc: { ru: 'Найдите сахар на уровне, чтобы выбрать постоянную мутацию!', en: 'Find Sugar on a map to pick a permanent colony mutation!' },
  mutChoiceTitle: { ru: '🧊 Сахар найден! Выберите Мутацию', en: '🧊 Sugar Found! Choose a Mutation' },
  mutChoiceIntro: {
    ru: 'Уровень <strong>«{name}»</strong> пройден! Выберите 1 постоянную мутацию:',
    en: 'Map <strong>"{name}"</strong> cleared! Choose 1 permanent mutation:'
  },
  mutGotToast: { ru: 'Мутация получена: {name}!', en: 'Mutation acquired: {name}!' },
  postSugarTitle: { ru: '🧊 Уровень пройден!', en: '🧊 Map Cleared!' },
  postSugarText: { ru: 'Сахар на карте <strong>«{name}»</strong> найден!', en: 'Sugar found on <strong>"{name}"</strong>!' },
  stayAndDig: { ru: 'Остаться и копать', en: 'Stay & Keep Digging' },

  // Modal: Settings
  settingsTitle: { ru: '⚙ Настройки и саундтрек', en: '⚙ Settings & Soundtrack' },
  setLangTitle: { ru: '🌐 Язык интерфейса', en: '🌐 Interface Language' },
  setLangDesc: { ru: 'Переключение между русским и английским без перезагрузки', en: 'Switch between Russian and English instantly' },
  setDisplayModeTitle: { ru: '🖥 Режим экрана', en: '🖥 Display Mode' },
  setDisplayModeDesc: { ru: 'Полный экран (без рамок) или оконный режим (F11)', en: 'Borderless fullscreen or windowed mode (F11)' },
  setFullscreen: { ru: 'Полный экран', en: 'Fullscreen' },
  setWindowed: { ru: 'Оконный', en: 'Windowed' },
  setResolutionTitle: { ru: '📐 Разрешение', en: '📐 Resolution' },
  setResolutionDesc: { ru: 'Размер окна и чёткость рендера игры', en: 'Window dimensions & internal render sharpness' },
  setSoundtrack: { ru: 'Саундтрек', en: 'Soundtrack' },
  setOn: { ru: 'Вкл', en: 'On' },
  setOff: { ru: 'Выкл', en: 'Off' },
  setAutoTrack: { ru: 'Автосмена саундтреков', en: 'Auto-Switch Soundtracks' },
  setAutoTrackDesc: { ru: 'Плавно переключать треки каждые 2.5 минуты', en: 'Smoothly rotate tracks every 2.5 minutes' },
  setMusicVol: { ru: '🎵 Громкость музыки', en: '🎵 Music Volume' },
  setSfxVol: { ru: '🔊 Громкость эффектов', en: '🔊 SFX Volume' },
  setMusicToggle: { ru: 'Фоновая музыка', en: 'Background Music' },
  setMusicDesc: { ru: 'Эмбиент, трип-хоп и IDM-синтез', en: 'Ambient, trip-hop & IDM synth' },
  setSfxToggle: { ru: 'Звуковые эффекты', en: 'Sound Effects' },
  setSfxDesc: { ru: 'Муравьи вблизи, находки, кристаллы и интерфейс', en: 'Close-up ants, discoveries, crystals & UI' },
  setAutoSummon: { ru: '🤖 Умный авто-призыв', en: '🤖 Smart Auto-Summon' },
  setAutoSummonDesc: {
    ru: 'Автоматически выпускать выбранных муравьёв по стратегии (умный фронт, метка или гнездо)',
    en: 'Automatically deploy selected ants using your strategy (Smart frontier, Beacon, or Nest)'
  },
  setAutoSummonOn: { ru: '🤖 Умный авто-призыв включён', en: '🤖 Smart Auto-Summon enabled' },
  setAutoSummonOff: { ru: '🤖 Авто-призыв выключен', en: '🤖 Auto-Summon disabled' },
  setResetTitle: { ru: 'Сброс прогресса', en: 'Reset Progress' },
  setResetDesc: { ru: 'Очистить уровни, рекорды, мутации, находки и ачивки', en: 'Clear maps, records, mutations, finds & achievements' },
  setResetBtn: { ru: 'Сбросить', en: 'Reset' },
  setResetToast: { ru: 'Прогресс, рекорды, мутации, находки и ачивки сброшены', en: 'Progress, records, mutations, finds & achievements reset' },
  trackSwitchedToast: { ru: '♪ Саундтрек: {name}', en: '♪ Soundtrack: {name}' },

  // Credits
  creditsTitle: { ru: '✦ Авторы — Sugar Ants', en: '✦ Credits — Sugar Ants' },
  creditsSub: { ru: 'Медитативная симуляция колонии', en: 'Meditative Colony Simulation' },
  creditsAuthorLbl: { ru: 'АВТОР И ИДЕЯ', en: 'CREATOR & DESIGN' },
  creditsAudioLbl: { ru: 'САУНДТРЕК И СИНТЕЗ', en: 'SOUNDTRACK & SYNTHESIS' },
  creditsAudioVal: { ru: 'Процедурный Web Audio движок<br/>Эмбиент • Трип-хоп • IDM', en: 'Procedural Web Audio Engine<br/>Ambient • Trip-Hop • IDM' },
  creditsThanksLbl: { ru: 'ОСОБАЯ БЛАГОДАРНОСТЬ', en: 'SPECIAL THANKS' },
  creditsThanksName: { ru: '🦐 Креветочке Русе', en: '🦐 Rusya the Shrimp' },
  creditsTestersLbl: { ru: 'ЗА ТЕСТИРОВАНИЕ', en: 'SPECIAL THANKS FOR TESTING' },
  creditsTestersName: { ru: '🧪 pintupagar', en: '🧪 pintupagar' },
  creditsThanksPlayers: { ru: 'и всем игрокам!', en: 'and all players!' },
  creditsInspired: { ru: 'Вдохновлено игрой 10 Million Pixels', en: 'Inspired by 10 Million Pixels' },
  creditsTgBtn: { ru: 'Наш Telegram', en: 'Our Telegram' },
  allContentBoosty: { ru: 'Полная игра', en: 'Full Game' },
  fullGameBtn: { ru: 'Полная игра', en: 'Full Game' },
  fullGameTooltipTitle: { ru: '✦ Полная версия (разовая покупка навсегда)', en: '✦ Full Game (one-time purchase forever)' },
  fullGameTooltipBody: {
    ru: '6 новых масштабных и мега-карт (всего 10) • Подземные форпосты • 10 находок и 10 Благословений • разветвлённые эволюции Матки и космический скин',
    en: '6 new massive & mega maps (10 total) • Subterranean Outposts • 10 artifacts & 10 Blessings • branching Queen Evolutions & Cosmic skin'
  },
  fullGameModalTitle: { ru: '✦ Полная игра — Sugar Ants', en: '✦ Full Game — Sugar Ants' },
  fullGameLead: {
    ru: 'Разовая покупка навсегда на Boosty — без подписок, все обновления (включая v1.7.0) уже внутри!',
    en: 'One-time purchase forever on Boosty — no subscription, all updates (including v1.7.0) included!'
  },
  fullGameFeat1: {
    ru: '🗺 6 новых масштабных и мега-карт (Древо Жизни, Хрустальная Гидра, Пепельный Феникс, Бездна Левиафана, Эпоха Динозавров и Ковчег Пришельцев) с Подземными форпостами и паразитами',
    en: '🗺 6 new massive & giant mega-maps (Tree of Life, Crystal Hydra, Ember Phoenix, Void Leviathan, Dino Epoch & Alien Ark) featuring Subterranean Outposts & parasites'
  },
  fullGameFeat2: {
    ru: '🏺 Все 10 секретных находок (+10 стартовых ♦ и бафы навсегда), 10 Благословений Алтаря, 16 Мутаций и 5 тайных ромбических навыков мастерства',
    en: '🏺 All 10 underground artifacts (+10 permanent start ♦ & buffs), 10 Altar Blessings, 16 Mutations & 5 hidden diamond mastery skills'
  },
  fullGameFeat3: {
    ru: '👑 Разветвлённые эволюции Матки («Императрица роя» / «Матриарх-титан»), Рабочего-наездника и Фазового муравья + Космический скин и Галерея шедевров',
    en: '👑 Branching Queen Evolutions (Swarm Empress / Brood Matriarch), Ant Rider & Phase Ant paths + Cosmic Fleet skin & Artwork Gallery'
  },
  fullGameFeat4: {
    ru: '💎 Разовая покупка навсегда — ПК (Windows), Android APK и Web-версия в одном доступе',
    en: '💎 One-time purchase forever — PC (Windows), Android APK & Web editions all included'
  },

  // Shop, Currency, Secret Achievements, Changelog & Exit
  shopBtn: { ru: 'ЛАВКА', en: 'SHOP' },
  shopTitle: { ru: '🛍 Лавка колонии', en: '🛍 Colony Shop' },
  shopBalance: { ru: 'Сахарная валюта', en: 'Sugar Currency' },
  shopHint: {
    ru: '+1 🍬 за сахар на карте, +1 🍬 за испытание, +2 🍬 за TG/Boosty.',
    en: '+1 🍬 per map Sugar, +1 🍬 per Challenge, +2 🍬 from TG/Boosty.'
  },
  shopHintStore: {
    ru: '+1 🍬 за сахар на каждой карте и +1 🍬 за каждое испытание.',
    en: '+1 🍬 per map Sugar and +1 🍬 per Challenge.'
  },
  shopSectionSkins: { ru: 'Скины муравьёв', en: 'Ant Skins' },
  shopSectionTrails: { ru: 'След муравьёв', en: 'Ant Trails' },
  shopSectionAnts: { ru: 'Секретный муравей', en: 'Secret Ant' },
  shopSkinClassicName: { ru: 'Классический рой', en: 'Classic Colony' },
  shopSkinClassicDesc: { ru: 'Оригинальный биолюминесцентный облик.', en: 'Original bioluminescent look.' },
  shopSkinRoyalName: { ru: 'Королевский янтарь', en: 'Royal Amber' },
  shopSkinRoyalDesc: { ru: 'Золотой панцирь, короны и медовый отлив.', en: 'Golden carapace, crowns & honey sheen.' },
  shopSkinCyberName: { ru: 'Призрачный неон', en: 'Spectral Neon' },
  shopSkinCyberDesc: { ru: 'Эфирный неоновый силуэт и циановый визор.', en: 'Ethereal neon silhouette & cyan optics.' },
  shopSkinAlienName: { ru: 'Инопланетный рой', en: 'Alien Swarm' },
  shopSkinAlienDesc: { ru: 'Ксено-шипы, зазубренные жвалы и 4 глаза.', en: 'Xeno spines, jagged fangs & 4 glowing eyes.' },
  shopSkinCosmicName: { ru: 'Космический флот', en: 'Cosmic Fleet' },
  shopSkinCosmicDesc: { ru: 'Звёздный корпус, крылья и плазменный след.', en: 'Starship hull, holo fins & plasma thrusters.' },
  shopTrailClassicName: { ru: 'Обычный', en: 'Classic' },
  shopTrailClassicDesc: { ru: 'Чистый классический ход без искр.', en: 'Clean classic movement with no trail.' },
  shopTrailStardustName: { ru: 'Звёздная пыль', en: 'Stardust' },
  shopTrailStardustDesc: { ru: 'Тонкие пиксельные звёздные искры за муравьями.', en: 'Delicate pixel starlight motes behind ants.' },
  shopTrailEmberName: { ru: 'Пламя очага', en: 'Hearth Embers' },
  shopTrailEmberDesc: { ru: 'Тёплые пиксельные угольки за муравьями.', en: 'Warm pixel ember sparks behind ants.' },
  toastTrailBought: { ru: '✨ Куплен эффект «{name}»!', en: '✨ Unlocked "{name}" effect!' },
  toastTrailEquipped: { ru: '✨ Эффект: «{name}»', en: '✨ Effect: "{name}"' },
  shopPhaseName: { ru: 'Фазовый муравей', en: 'Phase Ant' },
  shopPhaseDesc: {
    ru: 'Клавиша 6, лимит 2. Скачок сквозь породу раз в 6с + Разлом (+40% скор., +1 урон союзникам).',
    en: 'Key 6, cap 2. Blinks through rock every 6s + Rift (+40% spd, +1 dmg to allies).'
  },
  shopEquipped: { ru: '✓ Выбран', en: '✓ Equipped' },
  shopEquip: { ru: 'Надеть', en: 'Equip' },
  shopUnlocked: { ru: '✓ Открыт', en: '✓ Unlocked' },
  shopBuy: { ru: 'Купить', en: 'Buy' },
  shopFullOnly: { ru: '🔒 В полной игре', en: '🔒 Full Game Only' },
  toastCurrencyGain: { ru: '🍬 +{n} сахарная валюта! Потратьте в Лавке колонии', en: '🍬 +{n} Sugar Currency! Spend in the Colony Shop' },
  toastSkinBought: { ru: '🎨 Куплен и надет скин «{name}»!', en: '🎨 Unlocked & equipped "{name}" skin!' },
  toastSkinEquipped: { ru: '🎨 Выбран скин «{name}»', en: '🎨 Equipped "{name}" skin' },
  toastSecretAntBought: { ru: '🌀 Открыт секретный Фазовый муравей! Доступен в игре (клавиша 6)', en: '🌀 Secret Phase Ant unlocked! Deploy in-game (key 6)' },
  toastNeedCurrency: { ru: 'Недостаточно сахарной валюты (нужно {cost} 🍬)', en: 'Not enough Sugar Currency (need {cost} 🍬)' },

  achSecretName: { ru: '??? (Секретная ачивка)', en: '??? (Secret Achievement)' },
  achSecretDesc: { ru: 'Тайное условие — исследуйте меню и механики игры!', en: 'Hidden condition — explore menus and game secrets!' },
  achCurrencyReward: { ru: '+1 🍬 валюты', en: '+1 🍬 currency' },

  changelogTitle: { ru: '📋 История обновлений', en: '📋 Changelog' },
  exitBtn: { ru: 'Выход', en: 'Exit' },
  exitWebToast: { ru: 'Прогресс сохранён — можно безопасно закрыть вкладку', en: 'Progress saved — you can safely close this tab' },
  demoQueenEvoLocked: { ru: '🔒 Эволюция Матки открыта только в полной игре', en: '🔒 Queen Evolution is only available in the Full Game' },

  // Demo Version
  demoBadge: { ru: 'ДЕМО', en: 'DEMO' },
  demoMapLockedDesc: { ru: 'Доступно в полной версии Sugar Ants (разовая покупка)', en: 'Available in the Full Game of Sugar Ants (one-time purchase)' },
  demoBtnFull: { ru: 'Полная игра', en: 'Full Game' },
  demoCompleteTitle: { ru: '🎉 Демо-версия пройдена!', en: '🎉 Demo Complete!' },
  demoCompleteSub: {
    ru: 'Вы прошли все 4 уровня демо-версии! В полной игре (разовая покупка навсегда) вас ждут ещё 6 масштабных и гигантских карт с Подземными форпостами, все 10 находок и Благословений, разветвлённые эволюции Матки, 5 тайных навыков и космический скин.',
    en: 'You completed all 4 demo levels! In the Full Game (one-time purchase forever), 6 more massive & giant maps with Subterranean Outposts, all 10 artifacts & Blessings, branching Queen Evolutions, 5 hidden mastery skills & the Cosmic skin await.'
  },
  demoQrBoostyTitle: { ru: 'Полная игра на Boosty', en: 'Full Game on Boosty' },
  demoQrBoostyHint: {
    ru: 'Полная версия — разовая покупка навсегда',
    en: 'Full version — one-time purchase forever'
  },
  demoQrTgTitle: { ru: 'Наш Telegram', en: 'Our Telegram' },
  demoQrTgHint: { ru: 'Новости, билды и общение', en: 'News, builds & community' },
  demoOpenLink: { ru: 'Перейти ↗', en: 'Open Link ↗' },
  demoToMenu: { ru: 'В главное меню', en: 'Main Menu' },
  demoUnlockCta: { ru: '🎁 Полная версия', en: '🎁 Full Version' },

  // Engine & Gameplay Toasts
  toastPrevMapLocked: { ru: 'Сначала пройдите предыдущий уровень!', en: 'Clear the previous map first!' },
  toastLevelStartSp: { ru: '{name} • Старт с ♦ {sp} очк. навыков!', en: '{name} • Starting with ♦ {sp} SP!' },
  toastLevelStart: { ru: 'Уровень: {name}', en: 'Map: {name}' },
  toastResumeRun: { ru: '▶ Продолжаем: {name} ({pct}%)', en: '▶ Resuming: {name} ({pct}%)' },
  toastBeaconMove: {
    ru: '📍 Нажми на карту — поставить метку на 30 сек (кулдаун 1.5 мин)',
    en: '📍 Tap the map to place a 30s Beacon (1.5 min cooldown)'
  },
  toastBeaconPlace: {
    ru: '📍 Нажми на карту — поставить умную феромонную метку (обходит стены!)',
    en: '📍 Tap the map to place a smart Flow-Field Beacon (routes around walls!)'
  },
  toastBeaconActive: {
    ru: '📍 Метка активна ещё {sec}с — рабочие и выводок идут к ней!',
    en: '📍 Beacon active for {sec}s more — Workers & Brood are heading there!'
  },
  toastBeaconCd: {
    ru: '📍 Феромонная метка перезаряжается: {time}',
    en: '📍 Pheromone Beacon recharging: {time}'
  },
  toastBeaconCleared: { ru: '📍 Феромонная метка рассеялась', en: '📍 Pheromone Beacon dissipated' },
  toastBeaconSet: {
    ru: '📍 Метка поставлена на {sec} сек! Рабочие и выводок тянутся туда',
    en: '📍 Beacon active for {sec}s! Free Workers & Brood are drawn there'
  },
  toastBloodhoundGo: {
    ru: '🧭 Ищейка взяла след сахара! Следуй за золотым хвостом!',
    en: '🧭 Bloodhound caught the Sugar scent! Follow the golden trail!'
  },
  toastBloodhoundCd: { ru: 'Ищейка перезаряжается: {time}', en: 'Bloodhound recharging: {time}' },
  toastAntCap: {
    ru: 'Лимит «{name}»: {cap}/{cap} (увеличь в дереве навыков)',
    en: '"{name}" limit: {cap}/{cap} (increase in Skill Tree)'
  },
  toastQueenAnomaly: {
    ru: '♛ Королевская аномалия: Матка родила особого муравья!',
    en: '♛ Royal Anomaly: Queen hatched a special ant!'
  },
  toastSpGain: { ru: '♦ +{n} очко навыков', en: '♦ +{n} Skill Point' },
  toastSporeBlast: { ru: '💥 Взрывная спора расчистила пещеру!', en: '💥 Explosive Spore blasted open a cavern!' },
  toastSugarDust: { ru: '✨ Сахарная пыль! Скорость роя ×1.6 на 15 сек!', en: '✨ Sugar Dust! Colony speed ×1.6 for 15s!' },
  toastCocoonHatch: { ru: '🥚 Древний кокон! Освобождены 3 союзных муравья!', en: '🥚 Ancient Cocoon! 3 allied ants freed!' },
  toastEnergyGeode: { ru: '⚡ Энерго-жеода! Кулдаун Ищейки и Маяка сокращён вдвое!', en: '⚡ Energy Geode! Bloodhound & Beacon cooldowns cut in half!' },
  toastOutpostCaptured: { ru: '🏰 Подземный форпост захвачен! Нажмите на него, чтобы выбрать доп. муравьёв!', en: '🏰 Subterranean Outpost captured! Click it to assign bonus ants!' },
  toastParasiteKilled: { ru: '👾 Подземный паразит уничтожен! ♦ +{sp} очк. навыков!', en: '👾 Subterranean Parasite defeated! ♦ +{sp} SP!' },
  toastOutpostAssigned: { ru: '🏰 Форпост настроен: +{n} «{name}» автоматически!', en: '🏰 Outpost assigned: +{n} "{name}" spawning automatically!' },
  outpostTitle: { ru: '🏰 Подземный форпост', en: '🏰 Subterranean Outpost' },
  outpostDesc: {
    ru: 'Выберите класс ДОПОЛНИТЕЛЬНЫХ муравьёв, которые будут автоматически спавниться из этого форпоста (не занимают основной лимит колонии!):',
    en: 'Choose which ADDITIONAL ant class automatically spawns from this Outpost (does NOT count toward your colony cap!):'
  },
  setParasitesTitle: { ru: '👾 Подземные паразиты (Ур. 4+)', en: '👾 Subterranean Parasites (Lvl 4+)' },
  setParasitesDesc: {
    ru: 'Спящие паразиты в породе (применяется на новых картах)',
    en: 'Sleeping subterranean predators in rock (applies on new maps)'
  },
  newUnlockHeading: { ru: '✨ Новое в колонии!', en: '✨ New Colony Unlocks!' },
  toastCrushed: { ru: '💥 Раздавлено муравьёв: {n} (кулдаун 1 мин)', en: '💥 Crushed {n} ants (1 min cooldown)' },
  toastCrushEmpty: { ru: 'На карте нет активных муравьёв', en: 'No active ants on the map right now' },
  toastCrushCd: { ru: '💥 Раздавить всех перезаряжается: {time}', en: '💥 Crush All recharging: {time}' },

  // Blessings Altar, Overdrive Pulse & Branching Evolutions
  blessingsTitle: { ru: '✨ Алтарь Благословений', en: '✨ Altar of Blessings' },
  blessingsBtn: { ru: 'Благословения', en: 'Blessings' },
  tipBlessings: {
    ru: 'Алтарь Благословений (+1 ✨ за каждую карту на 100%)',
    en: 'Altar of Blessings (+1 ✨ per 100% cleared map)'
  },
  blessingsSummaryTitle: { ru: 'Доступно: ✨ {n}', en: 'Available: ✨ {n}' },
  blessingsSummaryDesc: {
    ru: '+1 ✨ за каждую карту на 100% — постоянные механики колонии.',
    en: '+1 ✨ per 100% map clear — permanent colony mechanics.'
  },
  blessingUnlock: { ru: 'Открыть • ✨ {cost}', en: 'Unlock • ✨ {cost}' },
  blessingOwned: { ru: '✓ Активно навсегда', en: '✓ Active Forever' },
  toastBlessingGain: {
    ru: '✨ +1 Благословение за 100% карты! Откройте новую механику в Алтаре!',
    en: '✨ +1 Blessing for 100% map clear! Unlock a new mechanic in the Altar!'
  },
  toastBlessingUnlocked: {
    ru: '✨ Благословение открыто: «{name}»!',
    en: '✨ Blessing unlocked: "{name}"!'
  },
  toastNeedBlessing: {
    ru: 'Нужно ✨ {cost} Благословение (откройте ещё одну карту на 100%)',
    en: 'Need ✨ {cost} Blessing (clear another map to 100%)'
  },
  overdriveLabel: { ru: 'Импульс', en: 'Overdrive' },
  tipOverdrive: {
    ru: 'Импульс колонии (V): ×2.0 скорость и +2 урон на 10 сек (кулдаун 90с)',
    en: 'Colony Overdrive Pulse (V): ×2.0 speed & +2 damage for 10s (90s CD)'
  },
  toastOverdriveGo: {
    ru: '⚡ ИМПУЛЬС КОЛОНИИ! Скорость ×2.0 и +2 урона на 10 сек!',
    en: '⚡ COLONY OVERDRIVE! ×2.0 speed & +2 damage for 10s!'
  },
  toastOverdriveActive: {
    ru: '⚡ Импульс активен ещё {sec}с!',
    en: '⚡ Overdrive active for {sec}s more!'
  },
  toastOverdriveCd: {
    ru: '⚡ Импульс перезаряжается: {time}',
    en: '⚡ Overdrive recharging: {time}'
  },
  stExcluded: {
    ru: '✕ Выбрана альтернативная ветка мутации',
    en: '✕ Alternative mutation path chosen'
  },
  toastCrystalEcho: {
    ru: '🔮 Кристальный отголосок ({pct}%): ♦ +{n} и подсвечен ближайший кристалл!',
    en: '🔮 Crystal Echo ({pct}%): ♦ +{n} & nearest hidden Crystal revealed!'
  },
  toastFirstParasiteTip: {
    ru: '👾 Проснулся подземный паразит! Он засыпает тоннели и ест муравьёв — лучше всего с ними справляется Воин!',
    en: '👾 A Subterranean Parasite awakened! It refills tunnels & eats ants — Warriors counter them best!'
  },
  toastTimedSpMulti: {
    ru: '⏳ Бонус времени: ♦ +{n} очк. навыков!',
    en: '⏳ Timed bonus: ♦ +{n} Skill Points!'
  },
  mutRerollBtn: {
    ru: '🎲 Перебросить выбор (1)',
    en: '🎲 Reroll Choices (1)'
  },
  mutRerollUsed: {
    ru: '🎲 Переброс использован',
    en: '🎲 Reroll Used'
  },
  setUiScaleTitle: {
    ru: '📐 Масштаб интерфейса',
    en: '📐 UI Scale'
  },
  setUiScaleDesc: {
    ru: 'Размер меню, кнопок и HUD (игровое поле не меняется)',
    en: 'Size of menus, buttons & HUD (game canvas stays sharp)'
  },
  setClickToMute: {
    ru: 'нажми на плашку, чтобы выкл/вкл',
    en: 'click plaque to mute/unmute'
  },
  setMutedLabel: {
    ru: 'Выключено (нажми, чтобы включить)',
    en: 'Muted (click to unmute)'
  },
  hintFirstCrystal: {
    ru: '♦ Первый кристалл! Откройте «Навыки» (внизу справа), чтобы усилить колонию!',
    en: '♦ First crystal! Open "Skills" (bottom right) to upgrade your colony!'
  },
  hintWarriorDrag: {
    ru: '⚔ Совет: зажмите и потяните Воина в нужную сторону — он пойдёт строго по стрелке!',
    en: '⚔ Tip: press and drag when launching a Warrior to aim them straight along the arrow!'
  },
  hintBeaconUnused: {
    ru: '📍 Совет: используйте «Метку» (слева или клавиша B), чтобы направить всех Рабочих в нужную сторону!',
    en: '📍 Tip: use the Pheromone Beacon (left or key B) to guide all Workers toward a target!'
  },
  toastSecretHearth: {
    ru: '🔥 Священный сине-золотой огонь зажёгся! Секрет «Хранитель очага» открыт!',
    en: '🔥 The sacred blue-gold flame ignited! Secret "Hearth Keeper" unlocked!'
  },
  toastSecretAnthill: {
    ru: '💛 Золотое Сердце муравейника отозвалось! Секрет «Сердце муравейника» открыт!',
    en: '💛 The Golden Heart of the Anthill resonated! Secret "Heart of the Anthill" unlocked!'
  },
  toastSecretSugarCode: {
    ru: '👑 Код колонии принят! Золотая процессия Матки выходит на парад!',
    en: '👑 Colony Code accepted! The golden Queen procession marches forth!'
  },
  toastSecretNestBow: {
    ru: '🏛️ Шёпот Матки: «Колония чувствует твою заботу!» — салют Гнезда!',
    en: '🏛️ Queen\'s whisper: "The colony feels your care!" — Nest fireworks!'
  },
  toastSecretLogoSparks: {
    ru: '✨ Вывеска SUGAR ANTS вспыхнула звёздным дождём! Секрет открыт!',
    en: '✨ The SUGAR ANTS plaque erupted in golden starlight! Secret unlocked!'
  },
  saveTransferTitle: {
    ru: '💾 Перенос сохранения (Код игрока)',
    en: '💾 Save Transfer (Player Code)'
  },
  saveTransferDesc: {
    ru: 'Код переносит весь прогресс на новую версию или другое устройство.',
    en: 'Transfers all progress to a new version or another device.'
  },
  saveCodePlaceholder: {
    ru: 'Вставьте код игрока (SA1-...) или нажмите «Скопировать код»',
    en: 'Paste Player Code (SA1-...) or click "Copy Code"'
  },
  saveCopyBtn: {
    ru: '📋 Скопировать код',
    en: '📋 Copy Code'
  },
  saveImportBtn: {
    ru: '📥 Загрузить код',
    en: '📥 Import Code'
  },
  saveCopiedToast: {
    ru: '📋 Код игрока скопирован в буфер! Сохраните его в надёжном месте.',
    en: '📋 Player Code copied to clipboard! Keep it somewhere safe.'
  },
  saveCopiedManualToast: {
    ru: '📋 Код сформирован в поле — скопируйте его (Ctrl+C).',
    en: '📋 Player Code generated in the box — copy it with Ctrl+C.'
  },
  saveImportSuccessToast: {
    ru: '✅ Сохранение перенесено! Карт: {maps}, Ачивок: {ach}, Мутаций: {mut}, Артефактов: {art}',
    en: '✅ Save imported! Maps: {maps}, Achievements: {ach}, Mutations: {mut}, Artifacts: {art}'
  },
  saveImportErrEmpty: {
    ru: 'Вставьте код игрока (SA1-...) в поле перед загрузкой.',
    en: 'Paste a Player Code (SA1-...) into the box first.'
  },
  saveImportErrFormat: {
    ru: 'Неверный формат кода — код игрока должен начинаться с «SA1-».',
    en: 'Invalid code format — a Player Code must start with "SA1-".'
  },
  saveImportErrChecksum: {
    ru: 'Код повреждён или скопирован не полностью. Проверьте, что скопировали всю строку целиком.',
    en: 'Code checksum mismatch — please make sure you copied the entire string.'
  },
  saveImportErrData: {
    ru: 'Не удалось прочитать данные из этого кода сохранения.',
    en: 'Could not read save data from this code.'
  },
  saveLoadedModalTitle: {
    ru: '✅ Сохранение успешно загружено!',
    en: '✅ Save Loaded Successfully!'
  },
  saveLoadedModalSub: {
    ru: 'Весь прогресс, достижения, рекорды и ресурсы перенесены в эту версию игры.',
    en: 'All progress, achievements, records & resources have been transferred to this version.'
  },
  saveLoadedOkBtn: {
    ru: 'Отлично!',
    en: 'Awesome!'
  },
  mutPendingBannerTitle: {
    ru: '🧬 Доступно выборов мутаций: {n}',
    en: '🧬 Unspent Mutation Picks: {n}'
  },
  mutPendingBannerDesc: {
    ru: 'Выберите сами, какие постоянные мутации колонии открыть (на каждый выбор доступен 1 бесплатный переброс).',
    en: 'Choose which permanent colony mutations to unlock yourself (1 free reroll per pick).'
  },
  mutPendingPickBtn: {
    ru: '🧬 Выбрать мутацию ({n})',
    en: '🧬 Choose Mutation ({n})'
  },
  mutPendingPickerTitle: {
    ru: '🧬 Выбор мутации (осталось: {n})',
    en: '🧬 Choose a Mutation ({n} left)'
  },
  mutPendingPickerIntro: {
    ru: 'Выберите 1 из 3 постоянных мутаций для вашей колонии:',
    en: 'Choose 1 of 3 permanent mutations for your colony:'
  },

  // Multiplayer HUD & Lobby
  mpHudExit: { ru: 'Выйти в меню', en: 'Exit to Menu' },
  mpHudDig: { ru: 'Прогресс очистки карты', en: 'Map excavation progress' },
  mpHudPlayers: { ru: 'Игроки в комнате', en: 'Players in room' },
  mpHudSp: { ru: 'Ваши очки навыков', en: 'Your Skill Points' },
  mpHudTimer: { ru: 'До бонусных очков навыков (каждые 5 мин)', en: 'Until bonus SP drop (every 5 min)' },
  mpHudPing: { ru: 'Поставить маяк на карте', en: 'Place ping on map' },
  mpHudChat: { ru: 'Чат', en: 'Chat' },
  mpHudBase: { ru: 'К своей базе', en: 'Center on base' },
  mpChatPlaceholder: { ru: 'Написать в чат…', en: 'Type a message…' },
  mpLobbyTitle: { ru: '⚔ Мультиплеер — Список лобби', en: '⚔ Multiplayer — Lobby Browser' },
  mpLobbyRoomTitle: { ru: '🌐 Лобби • {code}', en: '🌐 Lobby • {code}' },
  mpProfileLabel: { ru: 'Ваш профиль (Ник, Скин, Цвет)', en: 'Your Profile (Nick, Skin, Color)' },
  mpNickPlaceholder: { ru: 'Ваш ник…', en: 'Your nickname…' },
  mpTaken: { ru: 'занят', en: 'taken' },
  mpCoopTitle: { ru: '🤝 Кооператив (до 10)', en: '🤝 Co-op (up to 10)' },
  mpCoopSub: { ru: 'Древо навыков, голосование, чат', en: 'Skill tree, map voting, chat' },
  mpVsTitle: { ru: '⚔ Гонка 1 на 1', en: '⚔ 1v1 Race' },
  mpVsSub: { ru: 'Кто первым найдёт сахар', en: 'First to reach the Sugar wins' },
  mpPassPlaceholder: { ru: 'Пароль (необяз.)', en: 'Password (optional)' },
  mpCreateBtn: { ru: '🌐 Создать лобби', en: '🌐 Create Lobby' },
  mpBotTitle: { ru: '🤖 Быстрый матч против ИИ', en: '🤖 Quick Match vs AI' },
  mpBotDesc: { ru: 'Запустить гонку 1v1 против соперника-бота прямо сейчас', en: 'Start a 1v1 race against an AI colony right now' },
  mpBotBtn: { ru: 'Старт vs ИИ', en: 'Start vs AI' },
  mpCodePlaceholder: { ru: 'Код комнаты (ANT-XXXX)', en: 'Room code (ANT-XXXX)' },
  mpJoinBtn: { ru: 'Войти', en: 'Join' },
  mpOpenLobbies: { ru: 'Открытые онлайн-лобби', en: 'Open Online Lobbies' },
  mpOnline: { ru: '🟢 Онлайн', en: '🟢 Online' },
  mpConnecting: { ru: '🟡 Подключение…', en: '🟡 Connecting…' },
  mpRefresh: { ru: '↻ Обновить', en: '↻ Refresh' },
  mpNoLobbiesOnline: {
    ru: 'Пока нет активных онлайн-лобби — создайте своё, и оно сразу появится в списке у всех игроков!',
    en: 'No active online lobbies yet — create one and it will appear for all players!'
  },
  mpNoLobbiesOffline: {
    ru: 'Подключаемся к онлайн-серверу лобби… Вы также можете создать комнату или войти по коду.',
    en: 'Connecting to lobby directory… You can also create a room or join by code.'
  },
  mpInGame: { ru: 'В игре (можно войти!)', en: 'In game (joinable!)' },
  mpInLobby: { ru: 'В лобби', en: 'In lobby' },
  mpCoopShort: { ru: '🤝 Кооп', en: '🤝 Co-op' },
  mpRaceAi: { ru: '⚔ Гонка vs ИИ', en: '⚔ Race vs AI' },
  mpRace1v1: { ru: '⚔ Гонка 1v1', en: '⚔ 1v1 Race' },
  mpPlayersInLobby: { ru: 'Игроки в лобби', en: 'Players in Lobby' },
  mpLobbyChat: { ru: 'Чат лобби', en: 'Lobby Chat' },
  mpLobbyChatPh: { ru: 'Сообщение в чат лобби…', en: 'Message lobby chat…' },
  mpSend: { ru: 'Отправить', en: 'Send' },
  mpLeaveLobby: { ru: 'Покинуть лобби', en: 'Leave Lobby' },
  mpStartGame: { ru: '▶ Начать игру', en: '▶ Start Game' },
  mpForceJoin: { ru: '⚡ Войти принудительно', en: '⚡ Force Join' },
  mpStayVote: { ru: '✕ Остаться', en: '✕ Stay' },
  mpVoted: { ru: 'Проголосовало', en: 'Voted' },
  mpVsWinTitle: { ru: '🏆 Победа вашей колонии!', en: '🏆 Victory for Your Colony!' },
  mpVsLoseTitle: { ru: '⚔ Соперник оказался быстрее!', en: '⚔ Rival Was Faster!' },
  mpVsWinBody: { ru: 'Ваши муравьи первыми добрались до сахара!', en: 'Your ants reached the Sugar first!' },
  mpVsLoseBody: { ru: 'Победил {nick}!', en: '{nick} won the race!' },
  mpNewMap: { ru: 'Новая карта', en: 'New Map' },
  mpToMenu: { ru: 'В меню', en: 'Main Menu' }
};

export function t(key: keyof typeof STRINGS, vars?: Record<string, string | number>): string {
  const entry = STRINGS[key];
  if (!entry) return String(key);
  let out = currentLang === 'en' ? entry.en : entry.ru;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return out;
}
