import { ChallengeDef, ChallengeId } from '../core/types';

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'warriors_only',
    levelId: 'prism',
    icon: 'challenges',
    accent: '#ff6b2b',
    name: 'Железный марш',
    nameEn: 'Iron March',
    rule: 'Только Воины (+8 ♦ на старте). Найди Сахар.',
    ruleEn: 'Warriors only (+8 ♦ start). Find Sugar.',
    reward: 1,
    modifiers: {
      allowedAnts: ['warrior', 'compass'],
      startNodes: ['warrior_unlock'],
      bonusStartSp: 8
    }
  },
  {
    id: 'speed_sugar',
    levelId: 'galaxy',
    icon: 'timer',
    accent: '#ffe066',
    name: 'Сладкий спринт',
    nameEn: 'Sugar Sprint',
    rule: 'Найди Сахар за 3:00. Скорость ×1.25, +10 ♦.',
    ruleEn: 'Find Sugar in 3:00. Speed ×1.25, +10 ♦.',
    reward: 1,
    modifiers: {
      timeLimitSec: 180,
      bonusStartSp: 10,
      speedMult: 1.25
    }
  },
  {
    id: 'no_beacon_auto',
    levelId: 'ant-crown',
    icon: 'compass',
    accent: '#5ce8ff',
    name: 'Дикий инстинкт',
    nameEn: 'Pure Instinct',
    rule: 'Без Маяка, Ищейки и Авто. Жизнь муравьёв ×1.5.',
    ruleEn: 'No Beacon, Hound, or Auto. Ant lifespan ×1.5.',
    reward: 1,
    modifiers: {
      disableTools: true,
      lifeMult: 1.5,
      bonusStartSp: 6
    }
  },
  {
    id: 'hard_rock_rich',
    levelId: 'moon-temple',
    icon: 'crystal',
    accent: '#c77dff',
    name: 'Кристальный шторм',
    nameEn: 'Crystal Storm',
    rule: 'Прочность породы ×1.8, но кристаллы дают ×2 ♦.',
    ruleEn: 'Rock HP ×1.8, but crystals grant ×2 ♦.',
    reward: 1,
    modifiers: {
      rockHpMult: 1.8,
      crystalSpMult: 2,
      bonusStartSp: 6
    }
  },
  {
    id: 'queen_rush',
    levelId: 'tree-of-life',
    icon: 'crown',
    accent: '#e04bff',
    name: 'Королевский гамбит',
    nameEn: 'Queen Gambit',
    rule: 'Матка со старта (+12 ♦), лимит Рабочих = 2.',
    ruleEn: 'Queen unlocked (+12 ♦), Worker cap = 2.',
    reward: 1,
    modifiers: {
      startNodes: ['queen_unlock'],
      bonusStartSp: 12,
      workerCapOverride: 2
    }
  },
  {
    id: 'scout_blitz',
    levelId: 'crystal-hydra',
    icon: 'rush',
    accent: '#3ce87a',
    name: 'Реактивный рой',
    nameEn: 'Hyper Swarm',
    rule: 'Разведчик со старта (+14 ♦), скор. ×1.35, жизнь −35%.',
    ruleEn: 'Scout unlocked (+14 ♦), speed ×1.35, life −35%.',
    reward: 1,
    modifiers: {
      startNodes: ['scout_unlock'],
      bonusStartSp: 14,
      speedMult: 1.35,
      lifeMult: 0.65
    }
  }
];

export function getChallengeById(id: ChallengeId): ChallengeDef | undefined {
  return CHALLENGES.find((c) => c.id === id);
}
