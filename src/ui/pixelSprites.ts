import { PlayableAntId, SkillIcon } from '../core/types';

/**
 * Compact horizontal-run-merged pixel-art SVG compiler.
 * Renders crisp 24x24 / 20x20 multi-tone handcrafted sprites with zero blur or smooth vectors.
 */
export function gridToSvg(
  rows: readonly string[],
  palette: Record<string, string>,
  cls = 'px-ico'
): string {
  const h = rows.length;
  const w = rows[0]?.length || 24;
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
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/* ============================================================================
   1. 24x24 HANDCRAFTED ANT PORTRAITS (BOTTOM DOCK & AUTO-SUMMON)
   Each caste has an unmistakable silhouette, shaded chitin, mandibles & glow!
   ============================================================================ */

const WORKER_PAL: Record<string, string> = {
  o: '#07070d', // obsidian outline
  d: '#125c32', // deep shadow chitin
  m: '#26a85c', // mid emerald chitin
  l: '#5cf096', // bright highlight chitin
  w: '#d9ffe8', // specular glint
  g: '#e6a838', // gold mandibles
  h: '#ffe88a', // bright gold tip
  e: '#fff4a3'  // eyes
};

const WORKER_GRID = [
  '........o......o........',
  '.......oh......ho.......',
  '........og....go........',
  '.....o...oo..oo...o.....',
  '....om.ooollllooo.mo....',
  '...omooollwwwwlloomo....',
  '...oo..oolelleloo..oo...',
  '.......oommmmmmoo.......',
  '...ooo..ooddddoo..ooo...',
  '..ommmo.oomllmoo.ommmo..',
  '.omoo.oooolwwloooo.oomo.',
  '.oo.....oomllmoo.....oo.',
  '....oo..oomddmoo..oo....',
  '...ommo.oooddooo.ommo...',
  '..omoo.ooollllooo.oomo..',
  '..oo..oollwwwwlloo..oo..',
  '.....oommllllllmmoo.....',
  '....oomddmmmmmmddmoo....',
  '...omoommmmmmmmmmoomo...',
  '..omooooddddddddoooomo..',
  '..oo...oommmmmmoo...oo..',
  '........ooddddoo........',
  '.........oooooo.........',
  '........................'
];

const WARRIOR_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#701822',
  m: '#cf3438',
  l: '#ff6e54',
  w: '#ffd9cc',
  g: '#e6a838',
  h: '#fff099',
  s: '#cfdcf0', // steel pincer edge
  e: '#ffe666'
};

const WARRIOR_GRID = [
  '....oo............oo....',
  '...osho..........ohso...',
  '...osgo..........ogso...',
  '....osgo..oooo..ogso....',
  '....oosgoolllloogsoo....',
  '.....ooollwwwwllooo.....',
  '..oo..oolegllgeloo..oo..',
  '.ommo.oommggggmmoo.ommo.',
  'omoo.ooooddddddoooo.oomo',
  'oo...ooollllllllooo...oo',
  '....oollwwllllwwlloo....',
  '..ooommmggllllggmmmooo..',
  '.ommooommmggggmmmooommo.',
  'omoo..oooddddddooo..oomo',
  'oo...ooollllllllooo...oo',
  '....oollwwmmmmwwlloo....',
  '...oommmddddddddmmmoo...',
  '..omoommllmmmmllmmoomo..',
  '.omoooomddddddddmooomo..',
  '.oo...oommmmmmmmoo..oo..',
  '.......ooddddddoo.......',
  '........oooooooo........',
  '........................',
  '........................'
];

const SCOUT_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#13547a',
  m: '#28a7de',
  l: '#6ee8ff',
  w: '#ebfcff',
  g: '#ffe37a',
  e: '#ffffff'
};

const SCOUT_GRID = [
  '....o..............o....',
  '...og..............go...',
  '....ol............lo....',
  '.....ol...oooo...lo.....',
  '......oloolllloool......',
  '.......oolwwwwloo.......',
  '..ooo..ooleeeeloo..ooo..',
  '.olllo.oommmmmmoo.olllo.',
  'oloo..ooooddddoooo..oolo',
  'oo....ooollllllooo....oo',
  '...ooo..olwwwwlo..ooo...',
  '..olllo.oomllmoo.olllo..',
  '.oloo...oomddmoo...oolo.',
  '.oo....ooollllooo....oo.',
  '......oollwwwwlloo......',
  '.....oommllllllmmoo.....',
  '...ooommddmmmmddmmooo...',
  '..oloooommmmmmmmooolo...',
  '.oloo...ooddddoo...olo..',
  '.oo.....oomllmoo....oo..',
  '.........ooddoo.........',
  '..........oooo..........',
  '........................',
  '........................'
];

const QUEEN_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#591a78',
  m: '#a842d9',
  l: '#e28fff',
  w: '#fcebff',
  g: '#e8aa35',
  h: '#fff08a',
  r: '#ff427b', // ruby crown jewel
  c: '#5ce8ff'  // sapphire side gem
};

const QUEEN_GRID = [
  '..........ohho..........',
  '.....oo...oggo...oo.....',
  '....ohho..oggo..ohho....',
  '....oggmoogrgmoogggo....',
  '....ogcgmggggggmgcgo....',
  '....oohhhhhhhhhhhhoo....',
  '.....ooollllllllooo.....',
  '....oollwwllllwwlloo....',
  '..oo.oolmlwwwwlmloo.oo..',
  '.ommo.oommmmmmmmoo.ommo.',
  'omoo..ooooddddoooo..oomo',
  'oo...ooollllllllooo...oo',
  '....oollwwmmmmwwlloo....',
  '..ooommmggllllggmmmooo..',
  '.ommooommmggggmmmooommo.',
  'omoo.oollwwwwwwlloo.oomo',
  'oo..oommllllllllmmoo..oo',
  '...oommmddddddddmmmoo...',
  '...oommllllllllllmmoo...',
  '....oommddddddddmmoo....',
  '.....oommmmmmmmmmmo.....',
  '......ooddddddddoo......',
  '........oooooooo........',
  '........................'
];

const SEEKER_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#8a5010',
  m: '#e09a28',
  l: '#ffda5c',
  w: '#fff9d6',
  c: '#4ce8ff', // radar crystal
  b: '#187ca6',
  r: '#ff5268'  // compass needle tip
};

const SEEKER_GRID = [
  '........o.oooo.o........',
  '.......owocccowo........',
  '........oocwcoo.........',
  '.......ooollllooo.......',
  '.....ooollwwwwllooo.....',
  '....oollmmwwwwmmlloo....',
  '...oolmmddccccddmmloo...',
  '..oolmddccccccccddmloo..',
  '..olmddcccrrrrcccdmmlo..',
  '.oolmdcccrrwwrrcccdmloo.',
  '.olmddcccrwwwwrcccdmmlo.',
  '.olmddcccbbwwbbcccdmmlo.',
  '.oolmdcccbbbbbbcccdmloo.',
  '..olmddccccccccdddmllo..',
  '..oolmddccccccccddmloo..',
  '...oolmmddddddddmmloo...',
  '....oollmmmmmmmmlloo....',
  '.....ooollllllllooo.....',
  '......ooooddddoooo......',
  '........oooooooo........',
  '....oo............oo....',
  '...oloo..........oolo...',
  '........................',
  '........................'
];

const PHANTOM_PAL: Record<string, string> = {
  o: '#07070d',
  d: '#281661',
  m: '#6d3ce6',
  l: '#b78cff',
  c: '#4ff2ff',
  w: '#ffffff',
  g: '#ffe88a'
};

const PHANTOM_GRID = [
  '...g................w...',
  '........o......o........',
  '.......oc......co.......',
  '........ol....lo........',
  '.....o...oo..oo...o.....',
  '....oc.ooollllooo.co....',
  '...ocooollcccccllooco...',
  '...oo..oolwllwloo..oo...',
  '.......oommmmmmoo.......',
  '..w.ooo.ooddddoo.ooo....',
  '..oclco.oomccmoo.oclco..',
  '.ocoo.oooolwwloooo.ooco.',
  '.oo.....oomccmoo.....oo.',
  '....oo..oomddmoo..oo..g.',
  '...oclo.ooollllooo.olco.',
  '..ocoo.ooolcccllooo.ooco',
  '..oo..oolccwwcclloo..oo.',
  '.....oommccccccmmoo.....',
  '....oomddmmmmmmddmoo....',
  '...ocoommmmmmmmmmooco...',
  '..ocoo..ooddddoo..ooco..',
  '..oo.....oooooo.....oo..',
  '....w..............g....',
  '........................'
];

export function renderAntPortraitSvg(id: PlayableAntId): string {
  switch (id) {
    case 'worker':
      return gridToSvg(WORKER_GRID, WORKER_PAL, 'px-ico ant-px-portrait');
    case 'warrior':
      return gridToSvg(WARRIOR_GRID, WARRIOR_PAL, 'px-ico ant-px-portrait');
    case 'scout':
      return gridToSvg(SCOUT_GRID, SCOUT_PAL, 'px-ico ant-px-portrait');
    case 'queen':
      return gridToSvg(QUEEN_GRID, QUEEN_PAL, 'px-ico ant-px-portrait');
    case 'compass':
      return gridToSvg(SEEKER_GRID, SEEKER_PAL, 'px-ico ant-px-portrait');
    case 'phantom':
      return gridToSvg(PHANTOM_GRID, PHANTOM_PAL, 'px-ico ant-px-portrait');
  }
}

/* ============================================================================
   2. 24x24 RICH PIXEL-ART SKILL TREE ICONS (TINTED BY BRANCH currentColor!)
   Each sprite combines branch `currentColor` with obsidian outlines, dark/light
   overlays, gold brass trim & pure specular highlights for real RPG depth.
   ============================================================================ */

const SKILL_PAL: Record<string, string> = {
  o: '#07070d',
  c: 'currentColor',
  d: 'color-mix(in srgb, currentColor 52%, #07070d)',
  l: 'color-mix(in srgb, currentColor 55%, #ffffff)',
  w: '#ffffff',
  g: '#e6a638',
  h: '#fff099',
  b: '#6e4612',
  p: '#7bff38',
  q: '#dcff99',
  r: '#ff4d6d',
  s: '#cfdcf0',
  v: '#b87dff'
};

const SKILL_GRIDS: Record<SkillIcon, readonly string[]> = {
  ant: WORKER_GRID.map((r) => r.replace(/m/g, 'c').replace(/e/g, 'h')),

  compass: [
    '........oooooooo........',
    '......oogghhhhggoo......',
    '.....oghddddddddhgo.....',
    '....ogddccccccccddgo....',
    '...ogdccllllllllccdgo...',
    '..ogdcclddddddddlccdgo..',
    '..ogdcldddcrrrcddlcdgo..',
    '.ogdclddddrrwrrdddlcdgo.',
    '.ohdcldddrrwwwrrddlcdho.',
    '.ohdcldddcrrwrrdddlcdho.',
    '.ohdclddddcwwwcdddcldhо.'.replace('о', 'o'),
    '.ohdclddddlwwwldddlcdho.',
    '.ohdcldddlllllddddlcdho.',
    '.ogdclddlllcddldddlcdgo.',
    '.ogdclddllccddddddlcdgo.',
    '..ogdclddddddddddlcdgo..',
    '..ogdcclddddddddlccdgo..',
    '...ogdccllllllllccdgo...',
    '....ogddccccccccddgo....',
    '.....ogbddddddddbgo.....',
    '......oogbbbbbbgoo......',
    '........oooooooo........',
    '........................',
    '........................'
  ],

  sword: [
    '....oo............oo....',
    '...oswo..........owso...',
    '...oslo..........olso...',
    '...osco...oooo...ocso...',
    '....osco.oohhoo.ocso....',
    '....ooscoohwwhoocsoo....',
    '.....ooccohwwhoccoo.....',
    '.....oocccohhocccoo.....',
    '......oocccggcccoo......',
    '.......oocgwwgcoo.......',
    '........ooghhgoo........',
    '.....ooooggggggoooo.....',
    '....ohhhgggggggghhho....',
    '....obbbggggggggbbbo....',
    '.....ooooodggdooooo.....',
    '.........odggdo.........',
    '.........odccdo.........',
    '.........odggdo.........',
    '........oodhhdoo........',
    '........oohwwhoo........',
    '.........ooggoo.........',
    '..........oooo..........',
    '........................',
    '........................'
  ],

  speed: [
    '........................',
    '..............ooooooo...',
    '...........ooollwwwwlo..',
    '.........oolllwwllllco..',
    '..ooooo.oollwwllllccdo..',
    '.ohhhhhoooolllllccddo...',
    '..ooooo.oollllccddoo....',
    '.......oolllccddooo.....',
    '.ooooooollccddoo........',
    'ohhhhhooocddooo.........',
    '.ooooooollwwllooo.......',
    '......oolwwllllccoo.....',
    '....ooolllllllcccddo....',
    '...oollwwllllcccddo.....',
    '..oollllllllcccddo......',
    '.oollllllllccddoo.......',
    '.oocccccccdddoo.........',
    '..oodddddddoo...........',
    '...ooooooooo............',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................'
  ],

  hourglass: [
    '....oooooooooooooooo....',
    '...oghhhhhhhhhhhhhhgo...',
    '...obggggggggggggggbo...',
    '....oooddddddddddooo....',
    '.....oocllwwwwllcoo.....',
    '.....ooclwllllwlcoo.....',
    '......ooclhwwhlcoo......',
    '......oocchhhhccoo......',
    '.......oocghhgcоо.......'.replace(/о/g, 'o'),
    '........oocggcoo........',
    '.........oohhoo.........',
    '.........oohhoo.........',
    '........oocggcoo........',
    '.......ooclhhcloo.......',
    '......ooclhhhhcloo......',
    '......oocghhhhggoo......',
    '.....oocghhhhhhggoo.....',
    '.....oocgghhhhgggoo.....',
    '....ooodggggggggdooo....',
    '...oghhhhhhhhhhhhhhgo...',
    '...obbbbbbbbbbbbbbbbo...',
    '....oooooooooooooooo....',
    '........................',
    '........................'
  ],

  cleave: [
    '.........oooooo.........',
    '........ohwwwwho........',
    '........oghhhhgo........',
    '.....ooooggwwggoooo.....',
    '...ooolllgggggglllooo...',
    '..oollwwllllllllwwlloo..',
    '.oolwwlllcccccccllwwloo.',
    '.oolllccddddddddccllloo.',
    'ooolccddoooooooooocclooo',
    'oolcddoo..o..o..ooddcloo',
    'oolcdo...og..go...odcloo',
    'oocdo....og..go....odcoo',
    '.ooo....ooggggoo....ooo.',
    '.......oohwwwwhoo.......',
    '..o...oohgggggghoo...o..',
    '.oh..ooccccccccccoo..ho.',
    '..o..oocddddddddcoo..o..',
    '......oooddddddooo......',
    '.........oggggo.........',
    '.........oghhgo.........',
    '.........ogbbgo.........',
    '.........oggggo.........',
    '..........oooo..........',
    '........................'
  ],

  bounce: [
    '........................',
    '...............ooooooo..',
    '..............owwwwwhho.',
    '.............oowwwhhhho.',
    '..............ooowwhhho.',
    '.............oocclwhhho.',
    '............ooclcclwwoo.',
    '....oooo...ooclccclooo..',
    '...ohwwho.ooclccdo......',
    '..oohhhhoooclccdo.......',
    '..oocllhhooclcdo........',
    '...oocllccolcdo.........',
    '....ooclcccldo..........',
    '...ooclcccdlo...........',
    '..ooclccdooclo...oooo...',
    '.ooclccdo..oclo.ollllo..',
    '.oolccdo....oclooocccoo.',
    '..ooodo......ocloocddoo.',
    '.ooo..........ooclccdo..',
    'olwlo..........ooclco...',
    'olclo...........oooo....',
    '.ooo....................',
    '........................',
    '........................'
  ],

  queen: [
    '..........oooo..........',
    '.........ohwwho.........',
    '...ooo....oggo....ooo...',
    '..ohwho...oggo...ohwho..',
    '..ogggo..ooggоo..ogggo..'.replace('о', 'o'),
    '..ogcgo..ogrrgo..ogcgo..',
    '..ogcco..ogrggo..ogcco..',
    '..ogcccooggwwggoocccgo..',
    '..ogcllcoogrrgoogcllgo..',
    '..ogclllcggggggclllcgo..',
    '..ogcllllccggccllllcgo..',
    '..ogcllwwlcllclwwllcgo..',
    '..ogccccccccccccccccgo..',
    '..ogddccccccccccccddgo..',
    '..ogddddddddddddddddgo..',
    '..oohhhhhhhhhhhhhhhhoo..',
    '..ooggggggggggggggggoo..',
    '..oobbbbbbbbbbbbbbbboo..',
    '...oooooooooooooooooo...',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................'
  ],

  brood: [
    '........oooooooo........',
    '......ooollllllooo......',
    '.....oollwwwwwwlloo.....',
    '....oolwwllllllwwloo....',
    '....oolllccccccclloo....',
    '.ooooocclccccccclcooooo.',
    'oolllooocddddddcooollloo',
    'olwwllooooddddooollwwloo',
    'olllcccooollllooolllccoo',
    'occccccooolwwlooccccccoo',
    'ocddddcooolllloocddddcoo',
    'ooodddoooccccccooodddooo',
    '..oooo..ocddddco..oooo..',
    '.oooo...oooddooo...oooo.',
    'oolllo..ooollooo..ollloo',
    'olwwlo.ooolwwlooo.olwwlo',
    'olllco.oollwwlloo.olllco',
    'occcco.ooccccccoo.occcco',
    'ocddco.oocddddcoo.ocddco',
    'oooddo..oooddooo..oddooo',
    '..oooo...oooooo...oooo..',
    '........................',
    '........................',
    '........................'
  ],

  crystal: [
    '..........oooo..........',
    '.........oolloo.........',
    '........oolwwloo........',
    '.......oollwwlloo.......',
    '......oollwwwwlloo......',
    '.....oollwwllwwlloo.....',
    '....oollwwllllwwlloo....',
    '...oollwwllllllcccloo...',
    '..oollwwllllllllcccloo..',
    '..oolwwllllllccccccdoo..',
    '..oollllllllcccccccdoo..',
    '...oollllllcccccccddo...',
    '....oollllcccccccddo....',
    '.....oolllccccccddo.....',
    '......oollcccccddo......',
    '.......oolccccddo.......',
    '........oolccddo........',
    '.........oolcdo.........',
    '..........oodo..........',
    '...........oo...........',
    '....h..............w....',
    '...hwh............www...',
    '....h..............w....',
    '........................'
  ],

  swarm: [
    '...............oo.......',
    '..............ohho......',
    '..............ohho......',
    '...........ooohhhhooo...',
    '..........ohhhhhhhhhho..',
    '...........ooohhhhooo...',
    '....oooo......ohho......',
    '..ooollloo....ohho......',
    '.oollwwlloo....oo.......',
    '.oollcllloo.............',
    '.ooccccccoo....oooo.....',
    '..ooddddoo...ooollloo...',
    '...oooooo...oollwwlloo..',
    '..ooollloo..oollcllloo..',
    '.oollwwlloo.ooccccccoo..',
    '.oollcllloo..ooddddoo...',
    '.ooccccccoo...oooooo....',
    '..ooddddoo...ooollloo...',
    '...oooooo...oollwwlloo..',
    '............ooccccccoo..',
    '.............ooddddoo...',
    '..............oooooo....',
    '........................',
    '........................'
  ],

  poison: [
    '........oooooooo........',
    '.......oghhhhhhgo.......',
    '.......obggggggbo.......',
    '........oooddooo........',
    '.........oolloo.........',
    '.........olwwlo.........',
    '........oolllloo........',
    '.......oollwwlloo.......',
    '......oollcccccloo......',
    '.....oollcccccccloo.....',
    '....oolccppppppcccloo...',
    '...oolcpqqpppppppccloo..',
    '...oolcpqqppqqpppccloo..',
    '..oolcppppppqqpppppcloo.',
    '..oolcppqqpppppppppcloo.',
    '..oolcppqqppppqqpppcloo.',
    '..ooccppppppppqqpppccoo.',
    '...oocppppppppppppccoo..',
    '...oodppppppppppppddoo..',
    '....oodddddddddddddoo...',
    '.....ooooooooooooooo....',
    '........................',
    '........................',
    '........................'
  ],

  evo: [
    '..........oooo..........',
    '.........ohwwho.........',
    '.........oghhgo.........',
    '........ooghhgoo........',
    '...oo...ogcllcgo...oo...',
    '..ohho.oogcllcgoo.ohho..',
    '..ogghoooglwwlgooohggo..',
    '...oogloollwwlloolgoo...',
    '....oollllwwwwlllloo....',
    '.ooooglwwlwwwwlwwlgoooo.',
    'ohhhhglwwwwwwwwwwlghhhho',
    'owwwwglwwwwwwwwwwlgwwwwo',
    'ohhhhglwwlwwwwlwwlghhhho',
    '.ooooglcllwwwwllclgoooo.',
    '....oolcccwwwwcccloo....',
    '...oogdoollwwlloodgoo...',
    '..oggbooogcllcgoobggo...',
    '..obbo.oogcllcgoo.obbo..',
    '...oo...ogcddcgo...oo...',
    '........oogbbgoo........',
    '.........oghhgo.........',
    '.........ohwwho.........',
    '..........oooo..........',
    '........................'
  ],

  radar: [
    '........oooooooo........',
    '......ooollllllooo......',
    '....oollcccccccccloo....',
    '...oolccddddddddccloo...',
    '..oolcddddccccddddcloo..',
    '..olcdddccllllcdddcclo..',
    '.olcdddcclddddlcdddcclo.',
    '.olcdddclddhwhddlcddclo.',
    '.olcdddclddhhhddlcddclo.',
    '.olcdddclddhddddlcddclo.',
    '.olcdddcldhwwhddlcddclo.',
    '.olcdddclddwwdddlcddclo.',
    '.olcdddcldddddddlcddclo.',
    '.olcdddcldddddhhhcddclo.',
    '.olcdddcclddddhhhddcclo.',
    '..olcdddccllllcdddcclo..',
    '..oolcddddccccddddcloo..',
    '...oolccddddddddccloo...',
    '....oollcccccccccloo....',
    '......ooollllllooo......',
    '........oooooooo........',
    '........................',
    '........................',
    '........................'
  ],

  beacon: [
    '.........oooooo.........',
    '.......ooollllooo.......',
    '......oollwwwwlloo......',
    '.....oollwwhhwwlloo.....',
    '....oollwhwwwwhwlloo....',
    '....oolwhwwwwwwhwloo....',
    '....oolwhwwhhwwhwloo....',
    '....oollwhwwwwhwlloo....',
    '.....oollwwhhwwlloo.....',
    '......oollcccccloo......',
    '......ooolcccccloo......',
    '.......oollccccloo......',
    '........oolcccloo.......',
    '........ooolccloo.......',
    '.........oolccloo.......',
    '..........oolloo........',
    '..........oocloo........',
    '...........oooo.........',
    '......ooo........ooo....',
    '....oollo........olloo..',
    '......ooo........ooo....',
    '........................',
    '........................',
    '........................'
  ],

  phase: [
    '....w..............h....',
    '.......oooooooooo.......',
    '.....oovvvvvvvvvvoo.....',
    '....ovvllccccccclvvo....',
    '...ovllccddddddccclvo...',
    '..ovlcdddoollloodddclo..',
    '..olcdddoolwwwloodddlo..',
    '.ovlcddoolwwwwwloodclvo.',
    '.ovlcddoolwwwwwloodclvo.',
    '.ovlcddoollwwwlloodclvo.',
    '.ovlcdddoolllloodddclvo.',
    '..olcddddoooooooddddlo..',
    '..ovlcddddddddddddclvo..',
    '...ovllccddddddccclvo...',
    '....ovvllccccccclvvo....',
    '.....oovvvvvvvvvvoo.....',
    '.......oooooooooo.......',
    '........................',
    '...h................w...',
    '..hwh..............www..',
    '...h................w...',
    '........................',
    '........................',
    '........................'
  ]
};

export function renderRichSkillSvg(icon: SkillIcon): string {
  return gridToSvg(SKILL_GRIDS[icon], SKILL_PAL, 'px-ico skill-px-ico');
}
