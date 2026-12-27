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
  formulaRu: string;
  formulaEn: string;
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
    icon: 'overdrive',
    accent: '#ffe066',
    name: 'Импульс колонии',
    nameEn: 'Colony Overdrive',
    description: 'Кнопка [V]: ×2 скорость и +2 урон на 10с (КД 90с).',
    descriptionEn: 'Active [V]: ×2 speed & +2 dmg for 10s (90s CD).',
    formulaRu: '[V] → ×2 скор. • +2 урон • 10с (КД 90с)',
    formulaEn: '[V] → ×2 spd • +2 dmg • 10s (90s CD)'
  },
  {
    id: 'blessing_magnetic_sp',
    cost: 1,
    icon: 'magnet',
    accent: '#5ce8ff',
    name: 'Магнит кристаллов',
    nameEn: 'Crystal Magnet',
    description: 'Автоматически раскалывает и собирает ближайший открытый кристалл.',
    descriptionEn: 'Auto-fractures & collects one revealed crystal near tunnels.',
    formulaRu: 'Открытый ♦ → авто-раскол и сбор',
    formulaEn: 'Revealed ♦ → auto-break & collect'
  },
  {
    id: 'blessing_outpost_early',
    cost: 1,
    icon: 'outpost',
    accent: '#ffb84d',
    name: 'Ранние форпосты',
    nameEn: 'Forward Outposts',
    description: '+2 форпоста на картах 5–8 и +1 форпост на мега-картах 9–10.',
    descriptionEn: '+2 Outposts on Maps 5–8 & +1 Outpost on Maps 9–10.',
    formulaRu: 'Карты 5–8: +2 форпоста • 9–10: +1',
    formulaEn: 'Maps 5–8: +2 Outposts • 9–10: +1'
  },
  {
    id: 'blessing_crystal_echo',
    cost: 1,
    icon: 'echo_crystal',
    accent: '#42f5c5',
    name: 'Кристальный отголосок',
    nameEn: 'Crystal Echo',
    description: 'Каждые 10% карты: +1 ♦ и подсветка ближайшего кристалла.',
    descriptionEn: 'Every 10% dug: +1 ♦ and reveals nearest hidden crystal.',
    formulaRu: 'Каждые 10% → +1 ♦ + радар кристалла',
    formulaEn: 'Every 10% → +1 ♦ + crystal ping'
  },
  {
    id: 'blessing_spore_chain',
    cost: 1,
    icon: 'spore',
    accent: '#ff7644',
    name: 'Цепная детонация',
    nameEn: 'Chain Spores',
    description: 'Взрывные споры шире на +45% и с шансом 35% дают +1 ♦.',
    descriptionEn: 'Explosive Spores +45% wider with 35% chance for +1 ♦.',
    formulaRu: 'Спора → +45% радиус • 35% шанс +1 ♦',
    formulaEn: 'Spore → +45% radius • 35% +1 ♦'
  },
  {
    id: 'blessing_golden_veins',
    cost: 1,
    icon: 'golden_vein',
    accent: '#d88aff',
    name: 'Золотые жилы',
    nameEn: 'Golden Veins',
    description: '+3% к шансу доп. +1 ♦ с кристалла за каждую карту на 100%.',
    descriptionEn: '+3% bonus +1 ♦ crystal chance per 100%-cleared map.',
    formulaRu: '100% карта → +3% шанс доп. +1 ♦ (до +30%)',
    formulaEn: '100% map → +3% extra +1 ♦ chance (up to +30%)'
  },
  {
    id: 'blessing_parasite_radar',
    cost: 1,
    icon: 'radar',
    accent: '#ff6b9d',
    name: 'Сонар глубин',
    nameEn: 'Abyssal Sonar',
    description: 'Удваивает дальность обзора паразитов, форпостов и находок (+12 пикс.).',
    descriptionEn: '2× vision range for Parasites, Outposts & Finds (+12 px).',
    formulaRu: 'Обзор находок и угроз → ×2 (+12 пикс.)',
    formulaEn: 'Threat & find vision → ×2 (+12 px)'
  },
  {
    id: 'blessing_ancient_memory',
    cost: 1,
    icon: 'scroll',
    accent: '#7dffb2',
    name: 'Древняя память',
    nameEn: 'Ancient Memory',
    description: '+2 ♦ на старте каждой карты и −10% к цене всех эволюций.',
    descriptionEn: '+2 starting ♦ on every map & -10% cost on all Evolutions.',
    formulaRu: 'Старт карты: +2 ♦ • Эволюции: −10% цены',
    formulaEn: 'Map start: +2 ♦ • Evolutions: −10% cost'
  },
  {
    id: 'blessing_royal_harvest',
    cost: 1,
    icon: 'honey',
    accent: '#ffcf5c',
    name: 'Щедрый рой',
    nameEn: 'Bountiful Harvest',
    description: 'Таймер ♦ каждые 3.5 мин вместо 5; пыль и коконы на +35% чаще.',
    descriptionEn: 'Bonus ♦ timer every 3.5m; Sugar Dust & Cocoons +35% more often.',
    formulaRu: 'Таймер ♦: 5:00 → 3:30 • Находки +35%',
    formulaEn: '♦ Timer: 5:00 → 3:30 • Finds +35%'
  },
  {
    id: 'blessing_titan_jaws',
    cost: 1,
    icon: 'jaws',
    accent: '#82f0ff',
    name: 'Алмазные жвалы',
    nameEn: 'Diamond Mandibles',
    description: '+20% урона по Обсидиану, Базальту, Магме и паразитам.',
    descriptionEn: '+20% dmg vs Obsidian, Basalt, Magma & Parasites.',
    formulaRu: 'Обсидиан / Базальт / Паразиты → +20% урон',
    formulaEn: 'Obsidian / Basalt / Parasites → +20% dmg'
  }
];

export function getBlessingById(id: BlessingId): BlessingDef | undefined {
  return BLESSINGS.find((b) => b.id === id);
}
