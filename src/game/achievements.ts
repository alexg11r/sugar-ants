import { hideExternalLinks } from '../core/buildConfig';
import { LEVELS } from '../core/levels';
import { AchievementDef, SaveState } from '../core/types';
import { SECRET_ARTIFACTS } from './artifacts';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_ant',
    name: 'Первый шаг колонии',
    nameEn: 'First Step of the Colony',
    description: 'Выпустите своего первого муравья.',
    descriptionEn: 'Deploy your very first ant.',
    icon: '🐜',
    accent: '#3ce87a',
    goal: 1,
    getProgress: (s) => s.career.antsSpawned
  },
  {
    id: 'ants_50',
    name: 'Рой просыпается',
    nameEn: 'Awakening Swarm',
    description: 'Выпустите 150 муравьёв за всё время.',
    descriptionEn: 'Summon 150 ants across all runs.',
    icon: '🌿',
    accent: '#5ce890',
    goal: 150,
    getProgress: (s) => s.career.antsSpawned
  },
  {
    id: 'ants_300',
    name: 'Повелитель муравейника',
    nameEn: 'Sovereign of the Nest',
    description: 'Выпустите 900 муравьёв.',
    descriptionEn: 'Summon 900 ants across all runs.',
    icon: '👑',
    accent: '#ffd845',
    goal: 900,
    getProgress: (s) => s.career.antsSpawned
  },
  {
    id: 'dig_1000',
    name: 'Первые тоннели',
    nameEn: 'First Tunnels',
    description: 'Прогрызите 3 000 блоков породы.',
    descriptionEn: 'Excavate 3,000 blocks of rock.',
    icon: '⛏',
    accent: '#ffad42',
    goal: 3000,
    getProgress: (s) => s.career.blocksDug
  },
  {
    id: 'dig_15000',
    name: 'Подземный архитектор',
    nameEn: 'Subterranean Architect',
    description: 'Прогрызите 45 000 блоков породы.',
    descriptionEn: 'Excavate 45,000 blocks of rock.',
    icon: '🏛',
    accent: '#ff8a3d',
    goal: 45000,
    getProgress: (s) => s.career.blocksDug
  },
  {
    id: 'dig_75000',
    name: 'Сердце горы',
    nameEn: 'Heart of the Mountain',
    description: 'Прогрызите 225 000 блоков породы.',
    descriptionEn: 'Excavate 225,000 blocks of rock.',
    icon: '🌋',
    accent: '#ff5e5e',
    goal: 225000,
    getProgress: (s) => s.career.blocksDug
  },
  {
    id: 'crystals_10',
    name: 'Искатель кристаллов',
    nameEn: 'Crystal Seeker',
    description: 'Соберите 40 кристаллов навыков.',
    descriptionEn: 'Collect 40 skill crystals.',
    icon: '💎',
    accent: '#35d6ff',
    goal: 40,
    getProgress: (s) => s.career.crystalsCollected
  },
  {
    id: 'crystals_75',
    name: 'Хранитель самоцветов',
    nameEn: 'Gemstone Keeper',
    description: 'Соберите 300 кристаллов навыков.',
    descriptionEn: 'Collect 300 skill crystals.',
    icon: '💠',
    accent: '#78e6ff',
    goal: 300,
    getProgress: (s) => s.career.crystalsCollected
  },
  {
    id: 'unlock_warrior',
    name: 'Тяжёлая кавалерия',
    nameEn: 'Heavy Cavalry',
    description: 'Откройте в древе навыков Муравья-воина.',
    descriptionEn: 'Unlock the Warrior Ant in the Skill Tree.',
    icon: '⚔',
    accent: '#ff6b2b',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('unlock_warrior') || (s.nodeRanks['warrior_unlock'] || 0) > 0 ? 1 : 0)
  },
  {
    id: 'unlock_scout',
    name: 'Быстрее ветра',
    nameEn: 'Faster than Wind',
    description: 'Откройте в древе навыков Муравья-разведчика.',
    descriptionEn: 'Unlock the Scout Ant in the Skill Tree.',
    icon: '⚡',
    accent: '#35d6ff',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('unlock_scout') || (s.nodeRanks['scout_unlock'] || 0) > 0 ? 1 : 0)
  },
  {
    id: 'unlock_queen',
    name: 'Да здравствует королева!',
    nameEn: 'Long Live the Queen!',
    description: 'Откройте в древе навыков Матку.',
    descriptionEn: 'Unlock the Queen Ant in the Skill Tree.',
    icon: '♛',
    accent: '#e04bff',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('unlock_queen') || (s.nodeRanks['queen_unlock'] || 0) > 0 ? 1 : 0)
  },
  {
    id: 'use_compass',
    name: 'Шестое чувство',
    nameEn: 'Sixth Sense',
    description: 'Запустите Ищейку на поиски сахара.',
    descriptionEn: 'Send out a Bloodhound to sniff the Sugar trail.',
    icon: '🧭',
    accent: '#ffe07d',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('use_compass') ? 1 : 0)
  },
  {
    id: 'zoom_macro',
    name: 'Микромир',
    nameEn: 'Micro World',
    description: 'Приблизьте камеру вплотную, чтобы рассмотреть работу муравьёв.',
    descriptionEn: 'Zoom in super close to watch your ants nibble blocks.',
    icon: '🔍',
    accent: '#7dffb2',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('zoom_macro') ? 1 : 0)
  },
  {
    id: 'first_sugar',
    name: 'Сладкая победа',
    nameEn: 'Sweet Victory',
    description: 'Отыщите свой первый кусочек сахара.',
    descriptionEn: 'Discover your very first Sugar cube.',
    icon: '🧊',
    accent: '#fff3b0',
    goal: 1,
    getProgress: (s) => Math.min(1, s.completedLevels.length)
  },
  {
    id: 'all_levels',
    name: 'Покоритель глубин',
    nameEn: 'Conqueror of the Depths',
    description: `Найдите сахар на всех ${LEVELS.length} картах.`,
    descriptionEn: `Find Sugar on all ${LEVELS.length} maps.`,
    icon: '🗺',
    accent: '#ffe26a',
    goal: LEVELS.length,
    getProgress: (s) => s.completedLevels.length
  },
  {
    id: 'clear_100',
    name: 'Идеальный шедевр',
    nameEn: 'Flawless Masterpiece',
    description: 'Очистите любую карту на 100% и увидьте переливающийся финал.',
    descriptionEn: 'Excavate any map to 100% and witness the iridescent finale.',
    icon: '✨',
    accent: '#ff8ef0',
    goal: 1,
    getProgress: (s) => Math.min(1, s.career.mapsCleared)
  },
  {
    id: 'rusya_shrimp',
    name: 'Привет, Руся!',
    nameEn: 'Hello, Rusya!',
    description: 'Найдите секретную Креветочку Русю на первой карте.',
    descriptionEn: 'Discover the secret Rusya the Shrimp artifact on Map 1.',
    icon: '🦐',
    accent: '#ff7a8a',
    goal: 1,
    getProgress: (s) => (s.artifacts.includes('rusya_shrimp') ? 1 : 0)
  },
  {
    id: 'all_artifacts',
    name: 'Тайный коллекционер',
    nameEn: 'Secret Collector',
    description: `Соберите все ${SECRET_ARTIFACTS.length} секретных коллекционных находок.`,
    descriptionEn: `Collect all ${SECRET_ARTIFACTS.length} hidden collectible artifacts.`,
    icon: '🏺',
    accent: '#ff96a6',
    goal: SECRET_ARTIFACTS.length,
    getProgress: (s) => s.artifacts.length
  },
  {
    id: 'mutations_3',
    name: 'Эволюция колонии',
    nameEn: 'Colony Evolution',
    description: 'Соберите 3 постоянные мутации колонии.',
    descriptionEn: 'Acquire 3 permanent colony mutations.',
    icon: '🧬',
    accent: '#d45cff',
    goal: 3,
    getProgress: (s) => s.mutations.length
  },
  {
    id: 'coop_play',
    name: 'Вместе веселее',
    nameEn: 'Better Together',
    description: 'Сыграйте матч в мультиплеере или кооперативе.',
    descriptionEn: 'Play a match in Multiplayer or Co-op.',
    icon: '🤝',
    accent: '#42f5c5',
    goal: 1,
    getProgress: (s) => (s.achievements.includes('coop_play') ? 1 : 0)
  },
  // Unique Community Currency Achievements (+1 Sugar Currency each, max 2!) — omitted in store builds (hideExternalLinks)
  ...(hideExternalLinks
    ? []
    : ([
        {
          id: 'visit_telegram',
          name: 'Гость муравейника',
          nameEn: 'Colony Telegram Guest',
          description: 'Перейдите в наш Telegram-канал (награда: +1 🍬 валюты, +1% скорости и +1% урона).',
          descriptionEn: 'Visit our Telegram channel (reward: +1 🍬 currency, +1% speed & +1% damage).',
          icon: '✈️',
          accent: '#56c8ff',
          goal: 1,
          currencyReward: 1,
          getProgress: (s) => (s.achievements.includes('visit_telegram') ? 1 : 0)
        },
        {
          id: 'visit_boosty',
          name: 'Покровитель колонии',
          nameEn: 'Patron of the Colony',
          description: 'Откройте страницу полной версии игры на Boosty (награда: +1 🍬 валюты, +1% скорости и +1% урона).',
          descriptionEn: 'Visit the Full Game page on Boosty (reward: +1 🍬 currency, +1% speed & +1% damage).',
          icon: '🔥',
          accent: '#ff8a52',
          goal: 1,
          currencyReward: 1,
          getProgress: (s) => (s.achievements.includes('visit_boosty') ? 1 : 0)
        }
      ] as AchievementDef[])),
  // Secret Easter-Egg Achievements (hidden until discovered!)
  {
    id: 'credits_ant_click',
    name: 'Любопытный наблюдатель',
    nameEn: 'Curious Observer',
    description: 'Вы поймали тайного муравья, ползущего в меню «Авторы»!',
    descriptionEn: 'You caught the sneaky ant crawling inside the Credits window!',
    icon: '🕵️',
    accent: '#7dffb2',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('credits_ant_click') ? 1 : 0)
  },
  {
    id: 'menu_ant_boop',
    name: 'Буп по усикам',
    nameEn: 'Antenna Boop',
    description: 'Вы нажали прямо на живого муравья на фоне главного меню!',
    descriptionEn: 'You booped a live crawling ant on the Main Menu background!',
    icon: '👆',
    accent: '#ffe26a',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('menu_ant_boop') ? 1 : 0)
  },
  {
    id: 'crush_master',
    name: 'Великий сброс',
    nameEn: 'The Great Reset',
    description: 'Раздавите 8 или более активных муравьёв за одно нажатие.',
    descriptionEn: 'Crush 8 or more active ants in a single press.',
    icon: '💥',
    accent: '#ff6b4a',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('crush_master') ? 1 : 0)
  },
  {
    id: 'secret_ant_summon',
    name: 'Тайная каста',
    nameEn: 'Hidden Caste',
    description: 'Откройте в лавке и выпустите на карту Фазового муравья.',
    descriptionEn: 'Unlock the Phase Ant in the Shop and deploy one on a map.',
    icon: '🌀',
    accent: '#6ef5ff',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_ant_summon') ? 1 : 0)
  },
  {
    id: 'secret_hearth_keeper',
    name: 'Хранитель очага',
    nameEn: 'Hearth Keeper',
    description: 'Вы раздули священный сине-золотой огонь в баннере Гайд-книги или Святилища Благословений!',
    descriptionEn: 'You kindled the sacred blue-gold flame in the Guide Book or Blessings Sanctuary banner!',
    icon: '🔥',
    accent: '#5cd8ff',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_hearth_keeper') ? 1 : 0)
  },
  {
    id: 'secret_anthill_heart',
    name: 'Сердце муравейника',
    nameEn: 'Heart of the Anthill',
    description: 'Вы пробудили Золотое Сердце (или поймали тайного муравья) на фоне Древа навыков!',
    descriptionEn: 'You awakened the Golden Sugar Heart (or caught a tunnel ant) in the Skill Tree backdrop!',
    icon: '💛',
    accent: '#ffe066',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_anthill_heart') ? 1 : 0)
  },
  {
    id: 'secret_sugar_code',
    name: 'Код колонии',
    nameEn: 'Colony Code',
    description: 'Вы ввели тайный шифр SUGAR в главном меню и созвали золотую процессию Матки!',
    descriptionEn: 'You entered the secret SUGAR code in the Main Menu and summoned the golden Queen procession!',
    icon: '👑',
    accent: '#ffd84d',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_sugar_code') ? 1 : 0)
  },
  {
    id: 'secret_nest_bow',
    name: 'Поклон Гнезду',
    nameEn: 'Bow to the Nest',
    description: 'Вы 10 раз почтительно коснулись сердца Гнезда — колония ответила салютом!',
    descriptionEn: 'You respectfully tapped the heart of the Nest 10 times — the colony answered with fireworks!',
    icon: '🏛️',
    accent: '#63f5a4',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_nest_bow') ? 1 : 0)
  },
  {
    id: 'secret_logo_sparks',
    name: 'Искрящаяся вывеска',
    nameEn: 'Sparkling Sign',
    description: 'Вы раззадорили вывеску SUGAR ANTS в главном меню до настоящего звёздного фейерверка!',
    descriptionEn: 'You clicked the SUGAR ANTS title plaque in the Main Menu until it erupted in golden sparks!',
    icon: '✨',
    accent: '#ffcf5c',
    goal: 1,
    secret: true,
    getProgress: (s) => (s.achievements.includes('secret_logo_sparks') ? 1 : 0)
  }
];

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Evaluates all count-based achievements against SaveState and returns any newly eligible IDs. */
export function findNewlyEarnedAchievements(state: SaveState): AchievementDef[] {
  const earned: AchievementDef[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (state.achievements.includes(ach.id)) continue;
    if (ach.getProgress(state) >= ach.goal) {
      earned.push(ach);
    }
  }
  return earned;
}
