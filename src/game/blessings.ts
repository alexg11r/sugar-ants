import { BlessingId } from '../core/types';

export interface BlessingDef {
  id: BlessingId;
  cost: number;
  icon: string;
  accent: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
}

/**
 * 100% Map Clear Blessings (Благословения):
 * Players earn +1 Blessing for every unique map cleared to 100% (up to 10).
 * Spending Blessings permanently unlocks powerful new gameplay mechanics!
 */
export const BLESSINGS: BlessingDef[] = [
  {
    id: 'blessing_overdrive_pulse',
    cost: 1,
    icon: '⚡',
    accent: '#ffe066',
    name: 'Импульс колонии',
    nameEn: 'Colony Overdrive',
    description: 'Открывает активную кнопку «⚡ Импульс» (кулдаун 90 сек): на 10 сек ускоряет ВСЕХ муравьёв ×2 и даёт +2 к урону!',
    descriptionEn: 'Unlocks an active "⚡ Pulse" button (90s CD): boosts ALL ants ×2 speed and +2 damage for 10 seconds!'
  },
  {
    id: 'blessing_magnetic_sp',
    cost: 1,
    icon: '🧲',
    accent: '#5ce8ff',
    name: 'Магнит кристаллов',
    nameEn: 'Crystal Magnet',
    description: 'Захватывает и подсвечивает один открытый кристалл навыков рядом с тоннелями, ускоренно раскалывая и собирая его без помощи муравьёв!',
    descriptionEn: 'Locks onto and highlights one revealed Skill Crystal near dug tunnels, rapidly fracturing and collecting it automatically!'
  },
  {
    id: 'blessing_outpost_early',
    cost: 1,
    icon: '🏰',
    accent: '#ffb84d',
    name: 'Ранние форпосты',
    nameEn: 'Forward Outposts',
    description: 'Открывает 2 спящих Подземных Форпоста уже на картах 5–8 (и добавляет 5-й форпост на мега-картах 9–10)!',
    descriptionEn: 'Spawns 2 dormant Subterranean Outposts on Maps 5–8 (and adds a 5th Outpost on 5× Mega-Maps 9–10)!'
  },
  {
    id: 'blessing_crystal_echo',
    cost: 1,
    icon: '🔮',
    accent: '#42f5c5',
    name: 'Кристальный отголосок',
    nameEn: 'Crystal Echo',
    description: 'За каждые 10% прорытой карты автоматически даёт +1 ♦ очко навыков и подсвечивает сквозь туман ближайший скрытый кристалл!',
    descriptionEn: 'Every 10% of the map excavated automatically grants +1 ♦ Skill Point and reveals the nearest hidden Skill Crystal!'
  },
  {
    id: 'blessing_spore_chain',
    cost: 1,
    icon: '💥',
    accent: '#ff7644',
    name: 'Цепная детонация',
    nameEn: 'Chain Spores',
    description: 'Взрывные споры расчищают пещеру на +45% шире и с шансом 35% выбивают +1 ♦ очко навыков!',
    descriptionEn: 'Explosive Spores blast +45% wider caverns and have a 35% chance to drop +1 bonus ♦ Skill Point!'
  },
  {
    id: 'blessing_golden_veins',
    cost: 1,
    icon: '💎',
    accent: '#d88aff',
    name: 'Золотые жилы',
    nameEn: 'Golden Veins',
    description: 'Каждая открытая на 100% карта даёт +3% постоянный шанс получить +1 дополнительное ♦ очко с любого кристалла.',
    descriptionEn: 'Every 100%-cleared map grants a permanent +3% chance to earn +1 extra ♦ SP from any broken crystal.'
  },
  {
    id: 'blessing_parasite_radar',
    cost: 1,
    icon: '📡',
    accent: '#ff6b9d',
    name: 'Сонар глубин',
    nameEn: 'Abyssal Sonar',
    description: 'Раскрывает спящих паразитов, форпосты и энерго-жеоды на удвоенной дистанции обзора (+12 пикс. к чутью).',
    descriptionEn: 'Reveals sleeping Parasites, Outposts, and Energy Geodes at 2× vision range (+12 px colony sense).'
  },
  {
    id: 'blessing_ancient_memory',
    cost: 1,
    icon: '📜',
    accent: '#7dffb2',
    name: 'Древняя память',
    nameEn: 'Ancient Memory',
    description: 'Начинайте каждую карту с +2 дополнительными ♦ очками навыков, а все эволюции стоят на 10% дешевле!',
    descriptionEn: 'Start every map with +2 extra ♦ Skill Points, and all Evolutions cost 10% less!'
  },
  {
    id: 'blessing_royal_harvest',
    cost: 1,
    icon: '🍯',
    accent: '#ffcf5c',
    name: 'Щедрый рой',
    nameEn: 'Bountiful Harvest',
    description: 'Бонусное ♦ очко навыков по таймеру приходит каждые 3.5 минуты вместо 5, а Сахарная пыль и Древние коконы встречаются на +35% чаще!',
    descriptionEn: 'Periodic bonus ♦ Skill Points arrive every 3.5 min instead of 5 min, and Sugar Dust & Ancient Cocoons spawn +35% more often!'
  },
  {
    id: 'blessing_titan_jaws',
    cost: 1,
    icon: '💎',
    accent: '#82f0ff',
    name: 'Алмазные жвалы',
    nameEn: 'Diamond Mandibles',
    description: 'Все муравьи колонии наносят +20% урона по Обсидиану, Базальту, Магме и Подземным паразитам!',
    descriptionEn: 'All colony ants deal +20% bonus damage against Obsidian, Cracked Basalt, Magma Obsidian, and Subterranean Parasites!'
  }
];

export function getBlessingById(id: BlessingId): BlessingDef | undefined {
  return BLESSINGS.find((b) => b.id === id);
}
