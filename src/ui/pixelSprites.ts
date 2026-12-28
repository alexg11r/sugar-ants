import { PlayableAntId, SkillIcon } from '../core/types';

/**
 * Compact horizontal-run-merged pixel-art SVG compiler.
 * Enforces strict 1:1 square aspect ratio (preserveAspectRatio="xMidYMid meet")
 * so icons NEVER stretch or squish on any screen or scale.
 */
export function gridToSvg(
  rows: readonly string[],
  palette: Record<string, string>,
  cls = 'px-ico'
): string {
  const h = rows.length;
  const w = rows[0]?.length || 16;
  let rects = '';
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const color = palette[ch];
      if (!color) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${color}"/>`;
      x += run;
    }
  }
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/** Mirrors an 8-column left half into a mathematically symmetrical 16x16 grid! */
function sym16(leftHalf: readonly string[]): string[] {
  return leftHalf.map((row) => {
    const half = row.padEnd(8, '.').slice(0, 8);
    return half + half.split('').reverse().join('');
  });
}

/* ============================================================================
   1. CRISP 16x16 ANATOMICAL ANT PORTRAITS (INTEGER 2x = 32x32 ON BOTTOM DOCK)
   Every sprite is strictly 16x16 with >=1px breathing margin — zero clipping!
   ============================================================================ */

const WORKER_PAL: Record<string, string> = {
  o: '#07070d', // outline
  d: '#136337', // shadow chitin
  m: '#2bc46c', // main emerald
  l: '#6effad', // highlight
  w: '#e8fff2', // glint
  g: '#f0b840', // gold mandibles
  e: '#07070d'  // eye dot
};

const WORKER_16 = sym16([
  '.....o..',
  '....og..',
  '.....oo.',
  '...o.olw',
  '..om.oem',
  '..o..odm',
  '...oo.ol',
  '.oom..om',
  '.o...ood',
  '...oo.ol',
  '..om.olw',
  '..o..omm',
  '.o...odm',
  '.....ood',
  '......oo',
  '........'
]);

const WARRIOR_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#7a1922',
  m: '#e03b3b',
  l: '#ff7a5c',
  w: '#ffe6d9',
  g: '#f5c042',
  h: '#fff2a6',
  e: '#ffe666'
};

const WARRIOR_16 = sym16([
  '...oo...',
  '..ohgo..',
  '...ogo..',
  '..o.oool',
  '.om.olwg',
  '.o..oemg',
  '..oo.odm',
  'oom..olw',
  'o...ooom',
  '..oo.olg',
  '.om.olwm',
  '.o..omdm',
  'o...odmm',
  '....oood',
  '.....ooo',
  '........'
]);

const SCOUT_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#125a82',
  m: '#2cb3eb',
  l: '#7ef0ff',
  w: '#ffffff',
  g: '#ffe88a',
  e: '#ffffff'
};

const SCOUT_16 = sym16([
  '..og....',
  '...ol...',
  '....oo..',
  '..o..olw',
  '.ol..oem',
  '.o...odm',
  '..oo..ol',
  'ool...om',
  'o....ood',
  '..oo..ol',
  '.ol..olw',
  '.o...omm',
  'o....odm',
  '.....ood',
  '......oo',
  '........'
]);

const QUEEN_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#5e1a80',
  m: '#b248e6',
  l: '#ea9cff',
  w: '#ffffff',
  g: '#f2bc42',
  h: '#fff2a6',
  r: '#ff427b'
};

const QUEEN_16 = sym16([
  '....o..o',
  '...oh.oh',
  '...ogogr',
  '...oohhh',
  '..o.oolw',
  '.om.oemm',
  '..oo.odm',
  '.om..olw',
  '.o..ooom',
  '..o.ollw',
  '.om.olmm',
  '.o..omgm',
  '....odmm',
  '....oood',
  '.....ooo',
  '........'
]);

const COMPASS_PAL: Record<string, string> = {
  o: '#07070d',
  b: '#8c5616',
  g: '#e6a838',
  h: '#fff099',
  n: '#10243d',
  c: '#1d436b',
  r: '#ff4757',
  p: '#ff8a96',
  s: '#c8d8ed',
  w: '#ffffff'
};

const COMPASS_16 = [
  '.....oooooo.....',
  '...oohhhhhhoo...',
  '..ohgnnnnnngho..',
  '.ohgnnccccnngho.',
  '.ognnccnnccnngo.',
  'ognncnnnnrrncngo',
  'ognncnnnprrncngo',
  'ognncnnrwwnncngo',
  'ognncnnwwsnncngo',
  'ognncnssnnnncngo',
  'ognncnssnccnncgo',
  '.ognnccnnccnnbo.',
  '.obgnnccccnngbo.',
  '..obgnnnnnngbo..',
  '...oobbbbbbbo...',
  '.....oooooo.....'
];

const PHANTOM_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#2c176b',
  m: '#7842f5',
  l: '#c49bff',
  c: '#4ff5ff',
  w: '#ffffff',
  g: '#ffe88a'
};

const PHANTOM_16 = sym16([
  '.g...o..',
  '....oc..',
  '.....oo.',
  '...o.olw',
  '..oc.ocm',
  '..o..odm',
  '...oo.oc',
  '.ooc..ow',
  '.o...ood',
  '...oo.ol',
  '..oc.ocw',
  '..o..omm',
  '.o...odm',
  '.....ood',
  '..w...oo',
  '........'
]);

export function renderAntPortraitSvg(id: PlayableAntId): string {
  switch (id) {
    case 'worker':
      return gridToSvg(WORKER_16, WORKER_PAL, 'px-ico ant-px-portrait');
    case 'warrior':
      return gridToSvg(WARRIOR_16, WARRIOR_PAL, 'px-ico ant-px-portrait');
    case 'scout':
      return gridToSvg(SCOUT_16, SCOUT_PAL, 'px-ico ant-px-portrait');
    case 'queen':
      return gridToSvg(QUEEN_16, QUEEN_PAL, 'px-ico ant-px-portrait');
    case 'compass':
      return gridToSvg(COMPASS_16, COMPASS_PAL, 'px-ico ant-px-portrait');
    case 'phantom':
      return gridToSvg(PHANTOM_16, PHANTOM_PAL, 'px-ico ant-px-portrait');
  }
}

/* ============================================================================
   2. CRISP 16x16 CLASSIC RPG SKILL TREE ICONS (BRANCH-COLORED + SHARP SILHOUETTE)
   Every icon is strictly 16x16 with unambiguous silhouette at 28-32px!
   ============================================================================ */

const SKILL_PAL: Record<string, string> = {
  o: '#07070d',
  c: 'currentColor',
  d: 'color-mix(in srgb, currentColor 48%, #07070d)',
  l: 'color-mix(in srgb, currentColor 58%, #ffffff)',
  w: '#ffffff',
  g: '#f0b63a',
  h: '#fff099',
  b: '#7a4b12',
  s: '#dce6f5',
  t: '#8b9bb5',
  r: '#ff4757',
  p: '#6bff3b',
  q: '#dcff9e',
  v: '#c485ff'
};

const SKILL_GRIDS_16: Record<SkillIcon, readonly string[]> = {
  // 1. Ant caste icon (branch colored)
  ant: WORKER_16.map((row) => row.replace(/m/g, 'c')),

  // 2. Classic sharp diagonal RPG Sword (Attack / Damage!)
  sword: [
    '...........oooo.',
    '..........oswwo.',
    '.........oswwso.',
    '........oswwso..',
    '.......oswwto...',
    '......oswwto....',
    '.....oswwto.....',
    '..oo.oswto......',
    '.ohgoosto.......',
    '..oghgoo........',
    '...ogcgo........',
    '..ooobgho.......',
    '.ocwo.ohgo......',
    '.ocdo..oo.......',
    '..oo............',
    '................'
  ],

  // 3. Classic dynamic Speed Lightning Bolt + wind streaks
  speed: [
    '.......ooooo....',
    '......ohwwwo....',
    '.....ohwwho.....',
    '.ooo.ohwho......',
    'occcoohwhoooo...',
    '.oooohwwwwhhho..',
    '....ooccccchho..',
    '..oo..ooooccho..',
    '.ollo....occho..',
    '..oo....occho...',
    '.......occho....',
    '......occho.....',
    '.....ocddo......',
    '.....oddo.......',
    '.....ooo........',
    '................'
  ],

  // 4. Symmetrical 1:1 Hourglass (Lifespan)
  hourglass: sym16([
    '..oooooo',
    '.ohhhhhh',
    '.obggggg',
    '..oooddd',
    '...osccw',
    '...osclh',
    '....osgh',
    '.....ooh',
    '.....ooh',
    '....osgh',
    '...osghh',
    '...osghh',
    '..ooodgg',
    '.ohhhhhh',
    '.obbbbbb',
    '..oooooo'
  ]),

  // 5. Heavy Seismic Warhammer (Cleave / Shockwave)
  cleave: sym16([
    '........',
    '..oooooo',
    '.oswwwwh',
    '.osssllw',
    '.otttccc',
    '.otttccc',
    '..oooodd',
    '.h...ogg',
    '.....ogg',
    '.....obg',
    '.....ogg',
    '.....obg',
    '....oohg',
    '....oogg',
    '.....ooo',
    '........'
  ]),

  // 6. Sharp Plasma Ricochet Zigzag Arrow with stone bounce wall & sparks
  bounce: [
    '..........ooooo.',
    '.........owwwho.',
    '..........oowho.',
    '.........oclwho.',
    '........oclcwoo.',
    '.......oclcdo...',
    '..ooo..oclco....',
    '.ohwho..oclco...',
    '..ooo....oclco..',
    '....oo....ohwho.',
    '...oclco...ooco.',
    '..oclcdo....oo..',
    '.oolcdo.........',
    '.ocwco..........',
    '..ooo...........',
    '................'
  ],

  // 7. Royal 3-Peak Crown (Queen)
  queen: sym16([
    '........',
    '.......o',
    '..oo..oh',
    '.ohwo.og',
    '.oggo.or',
    '.ogcoogc',
    '.ogccogw',
    '.ogclccc',
    '.ogclwcc',
    '.ogccccc',
    '.ogddddd',
    '.ohhhhhh',
    '.ogggggg',
    '.obbbbbb',
    '..oooooo',
    '........'
  ]),

  // 8. Glowing Cocoon Brood Cluster (smooth oval egg + 2 side cocoons)
  brood: sym16([
    '......oo',
    '.....olw',
    '....olwl',
    '....olcc',
    '....occc',
    '....occd',
    '..ooocdd',
    '.olwoooo',
    '.olcoolw',
    'ooccolwl',
    'ocddolcc',
    'ooddoccc',
    '.oooocdd',
    '....oood',
    '.....ooo',
    '........'
  ]),

  // 9. Faceted Skill Crystal (16x16)
  crystal: sym16([
    '.......o',
    '......ol',
    '.....olw',
    '....olww',
    '...olwwc',
    '..olwwcc',
    '..olwccc',
    '..olcccc',
    '...occcd',
    '....occd',
    '.....ocd',
    '......od',
    '.......o',
    '..h.....',
    '.hwh....',
    '..h.....'
  ]),

  // 10. Swarm Cap (Crisp Ant + Bold Golden Plus!)
  swarm: [
    '..........oo....',
    '.........ohho...',
    '........oohhoo..',
    '...oo..ohhhhhho.',
    '..o..o..oohhoo..',
    '...oo....ohho...',
    '..olwo....oo....',
    '.occcco.........',
    'oo.oc.oo........',
    '..olwo..........',
    '.ollwco...oo....',
    'oo.oc.oo.ohho...',
    '..occco..o..o...',
    '...ooo..........',
    '................',
    '................'
  ],

  // 11. Alchemical Acid/Poison Flask
  poison: sym16([
    '.....ooo',
    '....ohhh',
    '....obgg',
    '.....ool',
    '.....olw',
    '....ooll',
    '...olwcc',
    '..olcppp',
    '..olcpqp',
    '..olcppp',
    '..ocppqp',
    '..ocpppp',
    '...odppp',
    '....oodd',
    '.....ooo',
    '........'
  ]),

  // 12. Radiant 8-Point Evolution Star
  evo: sym16([
    '.......o',
    '......oh',
    '......og',
    '..o..ogl',
    '.ohooglw',
    '..oogwwc',
    '...olwwc',
    'oohgwwww',
    'oohgwwww',
    '...olwwc',
    '..oogwwc',
    '.obooglc',
    '..o..ogd',
    '......og',
    '......ob',
    '.......o'
  ]),

  // 13. Clean Round Sonar Radar with glowing sweep & red/white target blip
  radar: [
    '.....oooooo.....',
    '...oolllllloo...',
    '..olccoooooclo..',
    '.olcoooddooolco.',
    '.ocooodddoohwco.',
    'ocooddooddhhddco',
    'ocoodooodhddddco',
    'ocoooodwwddddcco',
    'ocoooodwwddddcco',
    'ocoodoooddddddco',
    'ocooddooddrrddco',
    '.ocooodddorwoco.',
    '.olcoooddooolco.',
    '..olccoooooclo..',
    '...ooddddddoo...',
    '.....oooooo.....'
  ],

  // 14. Pheromone Beacon Pin with framed signal waves
  beacon: sym16([
    '.....ooo',
    '....ollw',
    '...olwwh',
    '...olhww',
    '..oolhww',
    '.oloolhh',
    '.o.oolcc',
    '....oocc',
    '.....occ',
    '.....ocd',
    '......od',
    '.......o',
    '...ooo..',
    '..ollco.',
    '...ooo..',
    '........'
  ]),

  // 15. Explorer Compass (uses dedicated COMPASS_PAL below!)
  compass: COMPASS_16,

  // 16. Astral Phase Portal
  phase: sym16([
    '..w..ooo',
    '....ovvv',
    '...ovllc',
    '..ovcddd',
    '.ovcdoow',
    '.ocddoww',
    '.ocdowww',
    '.ocdowww',
    '.ocdowww',
    '.ocddoww',
    '.ovcdoow',
    '..ovcddd',
    '...ovllc',
    '....ovvv',
    '..h..ooo',
    '........'
  ])
};

export function renderRichSkillSvg(icon: SkillIcon): string {
  if (icon === 'compass') {
    return gridToSvg(COMPASS_16, COMPASS_PAL, 'px-ico skill-px-ico');
  }
  return gridToSvg(SKILL_GRIDS_16[icon], SKILL_PAL, 'px-ico skill-px-ico');
}
