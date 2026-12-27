import { DoctrineId } from '../core/types';

export interface DoctrineDef {
  id: DoctrineId;
  accent: string;
  nestRgb: [number, number, number];
  name: string;
  nameEn: string;
  pros: string;
  prosEn: string;
  cons: string;
  consEn: string;
  capMult: number;
  speedMult: number;
  dmgMult: number;
  lifeMult: number;
  queenRateMult: number;
  queenAuraMult: number;
  cocoonBonus: number;
  radiusMult: number;
  hardRockBonus: number;
  alchemyMult: number;
  extraFindsMult: number;
  bonusStartSp: number;
  disableAuto?: boolean;
  disableBeacon?: boolean;
  disableCompass?: boolean;
}

export const DOCTRINES: DoctrineDef[] = [
  {
    id: 'swarm',
    accent: '#42f096',
    nestRgb: [66, 240, 150],
    name: 'Рой Матриарха',
    nameEn: 'Matriarch Brood',
    pros: 'Матка ×1.8 • Аура +45% • Коконы +2 союзника',
    prosEn: 'Queen ×1.8 • Aura +45% • Cocoons +2 allies',
    cons: 'Лимит Рабочих/Разведчиков −25% • Без Ищейки',
    consEn: 'Worker/Scout caps -25% • No Bloodhound',
    capMult: 0.75,
    speedMult: 1.0,
    dmgMult: 0.92,
    lifeMult: 1.0,
    queenRateMult: 1.8,
    queenAuraMult: 1.45,
    cocoonBonus: 2,
    radiusMult: 1.0,
    hardRockBonus: 0,
    alchemyMult: 1.0,
    extraFindsMult: 1.0,
    bonusStartSp: 0,
    disableCompass: true
  },
  {
    id: 'drill',
    accent: '#ff8a3d',
    nestRgb: [255, 138, 61],
    name: 'Осадный молот',
    nameEn: 'Siege Hammer',
    pros: 'Урон ×2.1 • +3 пробитие • Шире тоннели +30%',
    prosEn: 'Damage ×2.1 • +3 pierce • +30% tunnel width',
    cons: 'Лимит всех муравьёв −40% • Без Маяка',
    consEn: 'All ant caps -40% • No Pheromone Beacon',
    capMult: 0.6,
    speedMult: 0.9,
    dmgMult: 2.1,
    lifeMult: 1.15,
    queenRateMult: 1.0,
    queenAuraMult: 1.0,
    cocoonBonus: 0,
    radiusMult: 1.3,
    hardRockBonus: 3,
    alchemyMult: 1.0,
    extraFindsMult: 1.0,
    bonusStartSp: 0,
    disableBeacon: true
  },
  {
    id: 'alchemy',
    accent: '#c07cff',
    nestRgb: [192, 124, 255],
    name: 'Едкий синтез',
    nameEn: 'Caustic Synthesis',
    pros: 'Яд/аура/синергии ×2.0 • +50% жил/спор • +4 ♦',
    prosEn: 'Acid/aura/synergies ×2.0 • +50% finds • +4 ♦',
    cons: 'Укусы −40% • Без Авто-призыва',
    consEn: 'Physical bites -40% • No Auto-Summon',
    capMult: 1.0,
    speedMult: 1.0,
    dmgMult: 0.6,
    lifeMult: 1.0,
    queenRateMult: 1.0,
    queenAuraMult: 1.0,
    cocoonBonus: 0,
    radiusMult: 1.0,
    hardRockBonus: 0,
    alchemyMult: 2.0,
    extraFindsMult: 1.5,
    bonusStartSp: 4,
    disableAuto: true
  }
];

export const BALANCED_DOCTRINE: DoctrineDef = {
  id: 'balanced',
  accent: '#5ce8a2',
  nestRgb: [74, 234, 142],
  name: 'Классическая колония',
  nameEn: 'Balanced Colony',
  pros: 'Стандартные правила без штрафов и ограничений',
  prosEn: 'Standard balanced rules with all tools available',
  cons: '',
  consEn: '',
  capMult: 1.0,
  speedMult: 1.0,
  dmgMult: 1.0,
  lifeMult: 1.0,
  queenRateMult: 1.0,
  queenAuraMult: 1.0,
  cocoonBonus: 0,
  radiusMult: 1.0,
  hardRockBonus: 0,
  alchemyMult: 1.0,
  extraFindsMult: 1.0,
  bonusStartSp: 0
};

export function getDoctrineDef(id?: DoctrineId): DoctrineDef {
  return DOCTRINES.find((d) => d.id === id) || BALANCED_DOCTRINE;
}
