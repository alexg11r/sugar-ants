/**
 * Handcrafted 16x16 dark-fantasy pixel-art Sanctuary iconography (shape-rendering="crispEdges").
 * Cohesive obsidian outlines, hammered brass/gold bevels & bioluminescent gem palettes —
 * zero soulless wireframe vectors and zero OS system emojis!
 */

import { gridToSvg } from './pixelSprites';

export type PixelIconId =
  | 'play'
  | 'shop'
  | 'guide'
  | 'maps'
  | 'artifacts'
  | 'achievements'
  | 'gallery'
  | 'mutations'
  | 'stats'
  | 'settings'
  | 'credits'
  | 'challenges'
  | 'exit'
  | 'changelog'
  | 'sugar'
  | 'blessing'
  | 'globe'
  | 'menu'
  | 'crystal'
  | 'timer'
  | 'art'
  | 'dig'
  | 'rush'
  | 'overview'
  | 'center'
  | 'auto'
  | 'beacon'
  | 'crush'
  | 'overdrive'
  | 'rift'
  | 'respec'
  | 'timelapse'
  | 'doctrine'
  | 'compass'
  | 'crown'
  | 'magnet'
  | 'outpost'
  | 'spore'
  | 'radar'
  | 'scroll'
  | 'honey'
  | 'jaws'
  | 'cocoon'
  | 'parasite'
  | 'geode'
  | 'golden_vein'
  | 'echo_crystal'
  | 'cleanup'
  | 'cursor_tap';

const S = (body: string) =>
  `<svg class="px-ico" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

const G = (rows: readonly string[], pal: Record<string, string>) => gridToSvg(rows, pal, 'px-ico');

const RICH_HUD_PAL: Record<string, string> = {
  o: '#07070d',
  w: '#ffffff',
  h: '#fff3a8',
  g: '#f0b840',
  b: '#a66d1c',
  d: '#4f300a',
  e: '#5ef29e',
  m: '#23a65c',
  k: '#104a2a',
  c: '#6cf0ff',
  a: '#259ec4',
  n: '#10435e',
  r: '#ff5268',
  f: '#ff9638',
  x: '#b82538',
  p: '#d482ff',
  v: '#7d38c7',
  u: '#361466',
  s: '#dce6f5',
  t: '#8b9bb5',
  z: '#3a4259'
};

const PIXEL_ICONS: Record<PixelIconId, string> = {
  // Golden emerald-trimmed play arrow jewel
  play: S(`
    <rect x="4" y="2" width="2" height="12" fill="#2b1908"/>
    <rect x="6" y="3" width="2" height="10" fill="#2b1908"/>
    <rect x="8" y="4" width="2" height="8" fill="#2b1908"/>
    <rect x="10" y="5" width="2" height="6" fill="#2b1908"/>
    <rect x="12" y="6" width="2" height="4" fill="#2b1908"/>
    <rect x="5" y="3" width="2" height="10" fill="#f5c95c"/>
    <rect x="7" y="4" width="2" height="8" fill="#f5c95c"/>
    <rect x="9" y="5" width="2" height="6" fill="#ffd970"/>
    <rect x="11" y="6" width="2" height="4" fill="#ffe89c"/>
    <rect x="5" y="3" width="2" height="4" fill="#fff7d6"/>
    <rect x="7" y="4" width="2" height="3" fill="#fff7d6"/>
    <rect x="5" y="10" width="2" height="3" fill="#c48228"/>
    <rect x="7" y="9" width="2" height="3" fill="#c48228"/>
  `),

  // Sanctuary awning bazaar stall with emerald gem
  shop: S(`
    <rect x="2" y="2" width="12" height="4" fill="#2c190a"/>
    <rect x="3" y="3" width="2" height="2" fill="#ffd970"/>
    <rect x="5" y="3" width="2" height="2" fill="#d97b38"/>
    <rect x="7" y="3" width="2" height="2" fill="#ffd970"/>
    <rect x="9" y="3" width="2" height="2" fill="#d97b38"/>
    <rect x="11" y="3" width="2" height="2" fill="#ffd970"/>
    <rect x="3" y="6" width="10" height="8" fill="#181426"/>
    <rect x="3" y="6" width="1" height="8" fill="#c79440"/>
    <rect x="12" y="6" width="1" height="8" fill="#c79440"/>
    <rect x="3" y="13" width="10" height="1" fill="#8f6324"/>
    <rect x="6" y="8" width="4" height="5" fill="#d9a44c"/>
    <rect x="7" y="9" width="2" height="3" fill="#4ce898"/>
    <rect x="7" y="9" width="1" height="1" fill="#e6fff2"/>
  `),

  // Illuminated Codex Tome with brass clasp & emerald bookmark
  guide: S(`
    <rect x="2" y="2" width="12" height="12" fill="#21140a"/>
    <rect x="3" y="3" width="4" height="10" fill="#d49e48"/>
    <rect x="9" y="3" width="4" height="10" fill="#edd087"/>
    <rect x="7" y="3" width="2" height="10" fill="#6b4418"/>
    <rect x="4" y="5" width="2" height="1" fill="#472b10"/>
    <rect x="4" y="7" width="2" height="1" fill="#472b10"/>
    <rect x="10" y="5" width="2" height="1" fill="#5e3a16"/>
    <rect x="10" y="7" width="2" height="1" fill="#5e3a16"/>
    <rect x="7" y="9" width="2" height="4" fill="#3ce88a"/>
    <rect x="7" y="9" width="1" height="2" fill="#b8ffd9"/>
  `),

  // Folded subterranean parchment map with emerald compass pin
  maps: S(`
    <rect x="1" y="3" width="14" height="10" fill="#1a1626"/>
    <rect x="2" y="4" width="4" height="8" fill="#332c45"/>
    <rect x="6" y="3" width="4" height="9" fill="#443b5c"/>
    <rect x="10" y="4" width="4" height="8" fill="#2d263d"/>
    <rect x="2" y="4" width="12" height="1" fill="#d4a04a"/>
    <rect x="2" y="11" width="12" height="1" fill="#9c702c"/>
    <rect x="6" y="6" width="4" height="4" fill="#133d27"/>
    <rect x="7" y="7" width="2" height="2" fill="#58f2a2"/>
    <rect x="7" y="7" width="1" height="1" fill="#fff7cc"/>
  `),

  // Faceted ruby relic gem
  artifacts: S(`
    <rect x="6" y="1" width="4" height="2" fill="#330c18"/>
    <rect x="4" y="3" width="8" height="3" fill="#330c18"/>
    <rect x="3" y="6" width="10" height="3" fill="#330c18"/>
    <rect x="5" y="9" width="6" height="3" fill="#330c18"/>
    <rect x="7" y="12" width="2" height="3" fill="#330c18"/>
    <rect x="6" y="2" width="4" height="2" fill="#ff9eb0"/>
    <rect x="4" y="4" width="8" height="4" fill="#ff5274"/>
    <rect x="6" y="4" width="4" height="4" fill="#ff859d"/>
    <rect x="5" y="5" width="2" height="2" fill="#fff0f4"/>
    <rect x="6" y="8" width="4" height="4" fill="#d92b4e"/>
    <rect x="7" y="12" width="2" height="2" fill="#9e1934"/>
  `),

  // Hammered gold Sanctuary chalice trophy
  achievements: S(`
    <rect x="4" y="2" width="8" height="6" fill="#2e1b08"/>
    <rect x="2" y="3" width="2" height="4" fill="#c78e32"/>
    <rect x="12" y="3" width="2" height="4" fill="#c78e32"/>
    <rect x="5" y="3" width="6" height="5" fill="#f5c95c"/>
    <rect x="5" y="3" width="2" height="4" fill="#fff5cc"/>
    <rect x="6" y="8" width="4" height="2" fill="#c78e32"/>
    <rect x="7" y="10" width="2" height="2" fill="#f5c95c"/>
    <rect x="4" y="12" width="8" height="2" fill="#a87024"/>
    <rect x="5" y="12" width="6" height="1" fill="#ffe694"/>
  `),

  // Framed pixel-art landscape canvas
  gallery: S(`
    <rect x="1" y="2" width="14" height="12" fill="#2e1d0b"/>
    <rect x="2" y="3" width="12" height="10" fill="#d9a44c"/>
    <rect x="3" y="4" width="10" height="8" fill="#14192e"/>
    <rect x="10" y="5" width="2" height="2" fill="#ffe270"/>
    <rect x="4" y="9" width="4" height="3" fill="#28945e"/>
    <rect x="5" y="8" width="2" height="1" fill="#5ce8a2"/>
    <rect x="8" y="8" width="4" height="4" fill="#1e754a"/>
    <rect x="9" y="7" width="2" height="1" fill="#46cc86"/>
  `),

  // Bioluminescent pixel DNA helix
  mutations: S(`
    <rect x="4" y="2" width="2" height="2" fill="#e07dff"/>
    <rect x="10" y="2" width="2" height="2" fill="#5ce8ff"/>
    <rect x="5" y="4" width="6" height="1" fill="#fff0ff"/>
    <rect x="6" y="5" width="4" height="2" fill="#c766f2"/>
    <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
    <rect x="6" y="9" width="4" height="2" fill="#4ad6f5"/>
    <rect x="5" y="11" width="6" height="1" fill="#fff0ff"/>
    <rect x="4" y="12" width="2" height="2" fill="#5ce8ff"/>
    <rect x="10" y="12" width="2" height="2" fill="#e07dff"/>
  `),

  // Illuminated stone bar chart
  stats: S(`
    <rect x="2" y="13" width="12" height="1" fill="#c79440"/>
    <rect x="3" y="8" width="3" height="5" fill="#299c62"/>
    <rect x="3" y="8" width="2" height="2" fill="#7dffb2"/>
    <rect x="7" y="5" width="3" height="8" fill="#d99c32"/>
    <rect x="7" y="5" width="2" height="3" fill="#ffe68a"/>
    <rect x="11" y="2" width="3" height="11" fill="#2c9ec9"/>
    <rect x="11" y="2" width="2" height="4" fill="#8ef2ff"/>
  `),

  // 20x20 Forged Brass Clockwork Gear
  settings: G([
    '.......oooooo.......',
    '......ohggggho......',
    '......ogbbbbgo......',
    '..ooo.ogbbbbgo.ooo..',
    '.ohghoogssssgooghho.',
    '.ogbbossssssssobbgo.',
    '..oobsssoooossbboo..',
    'oooosssohhhhosssoooo',
    'ohggsssohwwhossgggho',
    'ogbbsssohwwhossbbbgo',
    'oooosssohhhhosssoooo',
    '..oobsssoooossbboo..',
    '.ogbbossttttssobbgo.',
    '.obbboogttttgoobbbo.',
    '..ooo.ogbbbbgo.ooo..',
    '......ogbbbbgo......',
    '......obbbbbbo......',
    '.......oooooo.......',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // Radiant golden Sanctuary star
  credits: S(`
    <rect x="7" y="1" width="2" height="14" fill="#f2c45a"/>
    <rect x="1" y="7" width="14" height="2" fill="#f2c45a"/>
    <rect x="5" y="5" width="6" height="6" fill="#ffe278"/>
    <rect x="4" y="4" width="2" height="2" fill="#c78a28"/>
    <rect x="10" y="4" width="2" height="2" fill="#c78a28"/>
    <rect x="4" y="10" width="2" height="2" fill="#c78a28"/>
    <rect x="10" y="10" width="2" height="2" fill="#c78a28"/>
    <rect x="7" y="6" width="2" height="4" fill="#ffffff"/>
    <rect x="6" y="7" width="4" height="2" fill="#ffffff"/>
  `),

  // 20x20 Crossed Forged Steel Broadswords with Ruby Jewel
  challenges: G([
    '.ooo............ooo.',
    'oswwo..........owwso',
    'osswwo........owwsso',
    '.ooswwo......owwsoo.',
    '...oswwo....owwso...',
    '....oswwo..owwso....',
    '.....oswwoowwso.....',
    '......osswwsso......',
    '.......orrrro.......',
    '......oorwwroo......',
    '.....osgorrogso.....',
    '....ooghgoogghoo....',
    '...ogghhgooghgggo...',
    '..oobbgggooggbbboo..',
    '.oohbo..oooo..obhoo.',
    '.obbo..........obbo.',
    '..oo............oo..',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // Carved stone exit arch & crimson arrow
  exit: S(`
    <rect x="2" y="2" width="7" height="2" fill="#c79440"/>
    <rect x="2" y="2" width="2" height="12" fill="#c79440"/>
    <rect x="2" y="12" width="7" height="2" fill="#996b24"/>
    <rect x="6" y="7" width="7" height="2" fill="#ff7070"/>
    <rect x="10" y="5" width="2" height="6" fill="#ff7070"/>
    <rect x="12" y="6" width="2" height="4" fill="#ff9e9e"/>
    <rect x="14" y="7" width="1" height="2" fill="#fff0f0"/>
  `),

  // Parchment chronicle scroll
  changelog: S(`
    <rect x="3" y="2" width="10" height="12" fill="#2c1c0c"/>
    <rect x="4" y="3" width="8" height="10" fill="#ebd4a7"/>
    <rect x="3" y="2" width="10" height="2" fill="#c79440"/>
    <rect x="3" y="12" width="10" height="2" fill="#a67428"/>
    <rect x="5" y="6" width="6" height="1" fill="#5c3b1a"/>
    <rect x="5" y="8" width="6" height="1" fill="#5c3b1a"/>
    <rect x="5" y="10" width="4" height="1" fill="#5c3b1a"/>
  `),

  // Iconic 20x20 Faceted Sugar Cube Jewel (multi-tone gold + crystalline speculars)
  sugar: G([
    '.........oo.........',
    '........ohho........',
    '.........oo.........',
    '....oooooooooooo....',
    '...ohwwwwwwwhhhgo...',
    '..ohwwwggggggghggo..',
    '..owwwghhhhgggbbgo..',
    '..owwghhwwhhggbbbo..',
    '..ohwghwwwwhggbbbo..',
    '..ohggghwwhgggbbbo..',
    '..ogggggggggggbbbo..',
    '..oggggggggggbbbbo..',
    '..ogggbbbbbbbbbbbo..',
    '..obbggggggggbbbbo..',
    '...obbbbbbbbbbbbo...',
    '....oooooooooooo....',
    '.........oo.........',
    '........oggo........',
    '.........oo.........',
    '....................'
  ], RICH_HUD_PAL),

  // Radiant 20x20 Celestial Altar Blessing Star
  blessing: G([
    '.........oo.........',
    '........ohho........',
    '........oggo........',
    '.......oohhoo.......',
    '.......ogwwgo.......',
    '....oo.ogwwgo.oo....',
    '...ohhoohwwhoohho...',
    '....ooghwwwwhgoo....',
    '.oooooghwwwwhgooooo.',
    'ohhhhwwwwwwwwwwhhhho',
    'oggggwwwwwwwwwwggggo',
    '.ooooogbwwwwbgooooo.',
    '....oogbwwwwbgoo....',
    '...obboohwwhoobbo...',
    '....oo.ogwwgo.oo....',
    '.......oghhgo.......',
    '.......oobboo.......',
    '........oggo........',
    '........obbo........',
    '.........oo.........'
  ], RICH_HUD_PAL),

  // Pixel celestial globe
  globe: S(`
    <rect x="5" y="2" width="6" height="12" fill="#183852"/>
    <rect x="2" y="5" width="12" height="6" fill="#183852"/>
    <rect x="3" y="3" width="10" height="10" fill="#235478"/>
    <rect x="5" y="2" width="6" height="1" fill="#8ef2ff"/>
    <rect x="5" y="13" width="6" height="1" fill="#5cc2e0"/>
    <rect x="2" y="7" width="12" height="2" fill="#63d8f2"/>
    <rect x="7" y="2" width="2" height="12" fill="#63d8f2"/>
    <rect x="4" y="4" width="2" height="2" fill="#7dffb2"/>
    <rect x="10" y="9" width="2" height="2" fill="#7dffb2"/>
  `),

  // Three carved stone bars
  menu: S(`
    <rect x="2" y="3" width="12" height="2" fill="#f0d59e"/>
    <rect x="2" y="7" width="12" height="2" fill="#f0d59e"/>
    <rect x="2" y="11" width="12" height="2" fill="#c79b52"/>
  `),

  // 20x20 Faceted Bioluminescent Skill Crystal Shard
  crystal: G([
    '.........oo.........',
    '........occo........',
    '.......ocwwco.......',
    '......occwwcco......',
    '.....occcwwccao.....',
    '....occcwwwccaao....',
    '...occcwwcccaaaao...',
    '..occcwwcccaaaaaao..',
    '..occcwcccaaaaaano..',
    '..occccccaaaaaanno..',
    '...occccaaaaaanno...',
    '....occcaaaaanno....',
    '.....occaaannno.....',
    '......ocaannno......',
    '.......oannno.......',
    '........onno........',
    '.........oo.........',
    '....h..........w....',
    '...hwh........www...',
    '....h..........w....'
  ], RICH_HUD_PAL),

  // 20x20 Forged Brass Sanctuary Hourglass
  timer: G([
    '...oooooooooooooo...',
    '..ohhhhhhhhhhhhhho..',
    '..obggggggggggggbo..',
    '...ooooddddddoooo...',
    '....oosccwwccsoo....',
    '....ooscwccwcsoo....',
    '.....oosghhgsoo.....',
    '......oosggsoo......',
    '.......oohhoo.......',
    '.......oohhoo.......',
    '......oosggsoo......',
    '.....ooshhhhsoo.....',
    '....oosghhhhggoo....',
    '....ooshhhhhhgoo....',
    '....oogghhhhgggo....',
    '...oooodggggdoooo...',
    '..ohhhhhhhhhhhhhho..',
    '..obbbbbbbbbbbbbbo..',
    '...oooooooooooooo...',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Glowing Hidden Artwork Mosaic Tablet
  art: G([
    '..oooooooooooooooo..',
    '.oeeeeeeeeeeeeeeeeo.',
    '.oeooooooooooooooeo.',
    '.oeokkkkkkkkkkkkmmo.',
    '.oeokkkkooookkkkmmo.',
    '.oeokkkoeeeookkkmmo.',
    '.oeokkoeeweeookkmmo.',
    '.oeokoeewweeookkmmo.',
    '.oeooeewwwwweeoommo.',
    '.oeooeewwwwweeoommo.',
    '.oeokoeewwceeokkmmo.',
    '.oeokkoeeceeeokkmmo.',
    '.oeokkkoeeccokkkmmo.',
    '.oeokkkkooookkkkmmo.',
    '.oeokkkkkkkkkkkkmmo.',
    '.oeooooooooooooooeo.',
    '.ommmmmmmmmmmmmmmmo.',
    '..oooooooooooooooo..',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Forged Steel Pickaxe
  dig: G([
    '.......ooooooo......',
    '.....oosssssssoo....',
    '....oswwwwsssssto...',
    '....oottttssswssto..',
    '........oosswwssto..',
    '.......oogosswssto..',
    '......ooghooosstto..',
    '.....oogbho..oosto..',
    '....oogbho....oott..',
    '...oogbho......ooo..',
    '..oogbho............',
    '..ogbho.............',
    '.ogbho..............',
    '.ogbo...............',
    '.ooo................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Golden Lightning Rush Bolt
  rush: G([
    '.........oooooo.....',
    '........ohwwwwho....',
    '.......ohwwhhho.....',
    '......ohwwhhho......',
    '.....ohwwhhho.......',
    '....ohwwhhhoooo.....',
    '...ohwwwwhhhhhho....',
    '...ogggggggghhho....',
    '....oooooogghho.....',
    '........ogghho......',
    '.......ogghho.......',
    '......ogffho........',
    '.....ogffho.........',
    '....ogffho..........',
    '....ogffo...........',
    '....offo............',
    '....ooo.............',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Watchful Cyan Sanctuary Eye
  overview: G([
    '....................',
    '......oooooooo......',
    '....ooccccccccoo....',
    '...occcwwwwwwccco...',
    '..ocwwcaaaaaacwwco..',
    '.ocwcaaooooooaacwco.',
    '.occaaoccccccoaaaco.',
    'occaaocwwcccaaoaaaco',
    'ocaaocwwcoocaaaoaaco',
    'ocaaoccccoocaaaoaaco',
    'occaaocccaaaaaoaaaco',
    '.occaaocaaaaaoaaaco.',
    '.ocaaaooooooooaaaco.',
    '..oaaaaccccccaaaao..',
    '...oaaaaaaaanaaao...',
    '....oonnnnnnnnoo....',
    '......oooooooo......',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Brass Crosshair Reticle
  center: G([
    '........oooo........',
    '........ohho........',
    '........oggo........',
    '.....oooggggooo.....',
    '....ogbboooobbgo....',
    '...ogbo.oggo.obgo...',
    '...obo..oeeo..obo...',
    '.ooob...oewo...booo.',
    'ohggo.ooewweoo.oggho',
    'ogggo.ooewweoo.ogggo',
    '.ooob...oeeo...booo.',
    '...obo..oeeo..obo...',
    '...ogbo.oggo.obgo...',
    '....ogbboooobbgo....',
    '.....oooggggooo.....',
    '........oggo........',
    '........obbo........',
    '........oooo........',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 24x24 Emerald Automaton Gear-Core for Auto-Summon
  auto: G([
    '.........oooooo.........',
    '........oehhhheo........',
    '........oemmmmeo........',
    '....ooo.oemmmmeo.ooo....',
    '...oehhoooeeeeooohheo...',
    '...oemmmeeeeeeeemmmmo...',
    '...oommmeekkkkeemmmmo...',
    '....ooeekkoooookkeeo....',
    '.oooooeekoghhgokeemoooo.',
    'oehhhheekogwwgokeemhhhho',
    'oemmmmeekogwwgokeemmmmmo',
    'oemmmmeekoghhgokeemmmmmo',
    '.oooooeekkoooookkeemooo.',
    '....ooeekkoooookkeemo...',
    '...oommmeekkkkeemmmmo...',
    '...oekkkeeeeeeeekkkko...',
    '...oekkooommmmoookkko...',
    '....ooo.oemmmmeo.ooo....',
    '........oekkkkeo........',
    '........oekkkkeo........',
    '.........oooooo.........',
    '........................',
    '........................',
    '........................'
  ], RICH_HUD_PAL),

  // 24x24 Bioluminescent Pheromone Beacon Lantern
  beacon: G([
    '.........oooooo.........',
    '........ohwwwwho........',
    '.......ooggggggoo.......',
    '......ooeewweeweoo......',
    '.....ooeewhhhhweeoo.....',
    '....ooeewhwwwwhweeoo....',
    '....ooeewhwwwwhweeoo....',
    '....ooeewhwwwwhweeoo....',
    '.....ooeewhhhhweeoo.....',
    '......ooeemmmmeeoo......',
    '.......ooggggggoo.......',
    '.......oobbbbbboo.......',
    '........oommmmoo........',
    '.........oommoo.........',
    '.........ookkoo.........',
    '..........oooo..........',
    '....ooo..........ooo....',
    '..ooeemo........omeeoo..',
    '....ooo..oooooo..ooo....',
    '........ooeemmoo........',
    '.........oooooo.........',
    '........................',
    '........................',
    '........................'
  ], RICH_HUD_PAL),

  // 24x24 Explosive Fiery Nova Starburst (Crush All)
  crush: G([
    '..........oooo..........',
    '.........orrrro.........',
    '.........orffro.........',
    '...ooo...orffro...ooo...',
    '..orffo..orhhro..offro..',
    '..oofffo.orhhro.offfoo..',
    '...oofffoofwwfoofffoo...',
    '....ooffffhwwhffffoo....',
    '.....ooffhwwwwhffoo.....',
    '.oooooffhwwwwwwhffooooo.',
    'orrrrrfhwwwwwwwwhfrrrrro',
    'oxxxxxfhwwwwwwwwhfxxxxxo',
    '.oooooffhwwwwwwhffooooo.',
    '.....ooffhwwwwhffoo.....',
    '....ooffffhwwhffffoo....',
    '...oofffoofwwfoofffoo...',
    '..oofffo.orhhro.offfoo..',
    '..orxxo..orhhro..oxxro..',
    '...ooo...orxxro...ooo...',
    '.........orxxro.........',
    '.........oxxxxo.........',
    '..........oooo..........',
    '........................',
    '........................'
  ], RICH_HUD_PAL),

  // 24x24 Solar Overdrive Crest Shield
  overdrive: G([
    '......oooooooooooo......',
    '....oohhhhhhhhhhhhoo....',
    '...ohggggggggggggggho...',
    '..ogddggggggggggggddgo..',
    '..ogdooooohhhhhoooobgo..',
    '..ogdoooohwwwwhoooobgo..',
    '..ogdooohwwhhhooooobgo..',
    '..ogdoohwwhhhoooooobgo..',
    '..ogdoohwwwwhhhhooobgo..',
    '..ogdooohggggghhooobgo..',
    '..ogdooooogghhhoooobgo..',
    '..ogdooooogffhooooobgo..',
    '...ogdoooogffooooobgo...',
    '...ogdooooffoooooobgo...',
    '....ogdoooooooooobgo....',
    '.....ogddoooooobbgo.....',
    '......ogbggggggbgo......',
    '.......oobbbbbboo.......',
    '.........oooooo.........',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................'
  ], RICH_HUD_PAL),

  // 24x24 Symmetrical Abyssal Rift Portal
  rift: G([
    '.......oooooooooo.......',
    '.....ooppppppppppoo.....',
    '....oppvvvvvvvvvvppo....',
    '...opvvvccccccccvvvpo...',
    '..opvvccuuuuuuuuccvvpo..',
    '..ovvccuuccccccuuccvvo..',
    '.opvcuuccvvvvvvccuucvpo.',
    '.opvcuucvvwwwwvvcuucvpo.',
    '.ovvcuucvwwccwwvcuucvvo.',
    '.ovvcuucvwccccwvcuucvvo.',
    '.ovvcuucvwcwwcwvcuucvvo.',
    '.ovvcuucvwcwwcwvcuucvvo.',
    '.ovvcuucvwccccwvcuucvvo.',
    '.ovvcuucvwwccwwvcuucvvo.',
    '.opvcuucvvwwwwvvcuucvpo.',
    '.opvcuuccvvvvvvccuucvpo.',
    '..ovvccuuccccccuuccvvo..',
    '..opvvccuuuuuuuuccvvpo..',
    '...opvvvccccccccvvvpo...',
    '....oppvvvvvvvvvvppo....',
    '.....ooppppppppppoo.....',
    '.......oooooooooo.......',
    '........................',
    '........................'
  ], RICH_HUD_PAL),

  // Golden circular reset arrow
  respec: S(`
    <rect x="5" y="2" width="6" height="2" fill="#ffe066"/>
    <rect x="11" y="4" width="2" height="6" fill="#f2b84b"/>
    <rect x="5" y="12" width="6" height="2" fill="#d99432"/>
    <rect x="3" y="4" width="2" height="5" fill="#ffe066"/>
    <rect x="1" y="7" width="6" height="2" fill="#fff2a6"/>
    <rect x="3" y="9" width="2" height="2" fill="#fff2a6"/>
  `),

  // Pixel reel play button
  timelapse: S(`
    <rect x="2" y="2" width="12" height="12" fill="#1b1c2e"/>
    <rect x="2" y="2" width="12" height="1" fill="#d9a44c"/>
    <rect x="2" y="13" width="12" height="1" fill="#9c702c"/>
    <rect x="2" y="2" width="1" height="12" fill="#d9a44c"/>
    <rect x="13" y="2" width="1" height="12" fill="#9c702c"/>
    <rect x="6" y="5" width="2" height="6" fill="#ffe066"/>
    <rect x="8" y="6" width="2" height="4" fill="#fff2a6"/>
    <rect x="10" y="7" width="2" height="2" fill="#ffffff"/>
  `),

  // 20x20 Heraldic Doctrine Crest Shield
  doctrine: G([
    '..oooooooooooooooo..',
    '.ohhhhhhhhhhhhhhhho.',
    '.oggggggggggggggggo.',
    '.ogouuuuuuuuuuuuogo.',
    '.ogouuuuffffuuuuogo.',
    '.ogouuuufwwfuuuuogo.',
    '.ogouufffwwfffuuogo.',
    '.ogouufwwwwwwfuuogo.',
    '.ogouufffwwfffuuogo.',
    '..ogouuufhhfuuuogo..',
    '..ogouuuffffuuuogo..',
    '...ogouuuffuuuogo...',
    '....ogouuuuuuogo....',
    '.....ogouuuuogo.....',
    '......ogouuogo......',
    '.......ogbggo.......',
    '........obbo........',
    '.........oo.........',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Brass Explorer Compass
  compass: G([
    '......oooooooo......',
    '....oohhhhhhhhoo....',
    '...ohgzzzzzzzzgho...',
    '..ogzzcccccccczzgo..',
    '..ogzcnaaaaaanczgo..',
    '.ogzcnnaaarrraanzgo.',
    '.ogzcnnaarrwrraanzgo',
    '.ogzcnnaarwwwraanzgo',
    '.ogzcnnaaccwccaanzgo',
    '.ogzcnnaacccccaanzgo',
    '.ogzcnnaacccaaanzgo.',
    '..ogzcnaaaaaanczgo..',
    '..ogzzcccccccczzgo..',
    '...obgzzzzzzzzgbo...',
    '....oobbbbbbbboo....',
    '......oooooooo......',
    '....................',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // 20x20 Royal Matriarch Crown
  crown: G([
    '........oooo........',
    '.......ohwwho.......',
    '..ooo...oggo...ooo..',
    '.ohwho..oggo..ohwho.',
    '.ogggo.ogrrgo.ogggo.',
    '.ogggo.ogrggo.ogggo.',
    '.oggggoogwwgooggggo.',
    '.ogcgggorrrrogggcgo.',
    '.ogccggggggggggccgo.',
    '.ogggggggrrgggggggo.',
    '.oggggggggggggggggo.',
    '.ohhhhhhhhhhhhhhhho.',
    '.oggggggggggggggggo.',
    '.obbbbbbbbbbbbbbbbo.',
    '..oooooooooooooooo..',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ], RICH_HUD_PAL),

  // Arcane Crystal Magnet
  magnet: S(`
    <rect x="3" y="3" width="3" height="8" fill="#d94258"/>
    <rect x="10" y="3" width="3" height="8" fill="#38a6e6"/>
    <rect x="3" y="11" width="10" height="3" fill="#8b96ab"/>
    <rect x="4" y="10" width="8" height="2" fill="#cbd6e6"/>
    <rect x="3" y="2" width="3" height="2" fill="#ffd8de"/>
    <rect x="10" y="2" width="3" height="2" fill="#d8f6ff"/>
  `),

  // Carved Subterranean Outpost Tower
  outpost: S(`
    <rect x="3" y="2" width="2" height="3" fill="#f2c45a"/>
    <rect x="7" y="2" width="2" height="3" fill="#f2c45a"/>
    <rect x="11" y="2" width="2" height="3" fill="#f2c45a"/>
    <rect x="3" y="5" width="10" height="9" fill="#3d3852"/>
    <rect x="4" y="5" width="8" height="2" fill="#c79440"/>
    <rect x="6" y="9" width="4" height="5" fill="#151221"/>
    <rect x="7" y="10" width="2" height="3" fill="#5ce8a2"/>
  `),

  // Volatile Explosive Spore Bulb
  spore: S(`
    <rect x="5" y="2" width="6" height="10" fill="#a8321c"/>
    <rect x="3" y="4" width="10" height="6" fill="#e65826"/>
    <rect x="5" y="4" width="6" height="6" fill="#ff9438"/>
    <rect x="6" y="5" width="3" height="3" fill="#fff2a6"/>
    <rect x="2" y="2" width="2" height="2" fill="#ffae42"/>
    <rect x="12" y="2" width="2" height="2" fill="#ffae42"/>
    <rect x="7" y="12" width="2" height="2" fill="#ffd970"/>
  `),

  // Abyssal Sonar Radar Dish
  radar: S(`
    <rect x="7" y="7" width="2" height="2" fill="#ff709e"/>
    <rect x="5" y="4" width="6" height="1" fill="#ff8eb3"/>
    <rect x="11" y="5" width="1" height="6" fill="#ff8eb3"/>
    <rect x="3" y="2" width="10" height="1" fill="#ff5488"/>
    <rect x="13" y="3" width="1" height="10" fill="#ff5488"/>
    <rect x="4" y="11" width="6" height="2" fill="#8f6338"/>
    <rect x="6" y="9" width="2" height="2" fill="#c79440"/>
  `),

  // Ancient Memory Emerald Scroll
  scroll: S(`
    <rect x="3" y="2" width="10" height="12" fill="#163022"/>
    <rect x="4" y="3" width="8" height="10" fill="#c8f2d8"/>
    <rect x="2" y="2" width="12" height="2" fill="#39c97d"/>
    <rect x="2" y="12" width="12" height="2" fill="#258f58"/>
    <rect x="6" y="6" width="4" height="1" fill="#1d633e"/>
    <rect x="6" y="8" width="4" height="1" fill="#1d633e"/>
  `),

  // Bountiful Golden Honey Jar
  honey: S(`
    <rect x="5" y="2" width="6" height="2" fill="#a87024"/>
    <rect x="4" y="4" width="8" height="9" fill="#e69e28"/>
    <rect x="3" y="6" width="10" height="6" fill="#ffbf38"/>
    <rect x="5" y="6" width="3" height="4" fill="#fff2a6"/>
    <rect x="4" y="13" width="8" height="1" fill="#996118"/>
  `),

  // Diamond Mandibles Pincers
  jaws: S(`
    <rect x="2" y="3" width="3" height="6" fill="#5ce8ff"/>
    <rect x="11" y="3" width="3" height="6" fill="#5ce8ff"/>
    <rect x="3" y="2" width="2" height="2" fill="#ffffff"/>
    <rect x="11" y="2" width="2" height="2" fill="#ffffff"/>
    <rect x="3" y="9" width="4" height="3" fill="#2ca6cc"/>
    <rect x="9" y="9" width="4" height="3" fill="#2ca6cc"/>
    <rect x="5" y="11" width="6" height="3" fill="#186080"/>
  `),

  // Ancient Silk Cocoon Pod
  cocoon: S(`
    <rect x="5" y="2" width="6" height="12" fill="#245440"/>
    <rect x="4" y="4" width="8" height="8" fill="#4ce098"/>
    <rect x="5" y="5" width="6" height="2" fill="#b8ffda"/>
    <rect x="5" y="9" width="6" height="1" fill="#2a8a5e"/>
    <rect x="6" y="5" width="2" height="2" fill="#ffffff"/>
  `),

  // Armored Subterranean Parasite Tick
  parasite: S(`
    <rect x="5" y="4" width="6" height="8" fill="#5c1634"/>
    <rect x="6" y="5" width="4" height="6" fill="#d93870"/>
    <rect x="7" y="6" width="2" height="2" fill="#ff94b8"/>
    <rect x="2" y="4" width="3" height="1" fill="#ff5488"/>
    <rect x="11" y="4" width="3" height="1" fill="#ff5488"/>
    <rect x="2" y="7" width="3" height="1" fill="#ff5488"/>
    <rect x="11" y="7" width="3" height="1" fill="#ff5488"/>
    <rect x="2" y="10" width="3" height="1" fill="#ff5488"/>
    <rect x="11" y="10" width="3" height="1" fill="#ff5488"/>
    <rect x="6" y="2" width="1" height="2" fill="#ffe270"/>
    <rect x="9" y="2" width="1" height="2" fill="#ffe270"/>
  `),

  // Violet Energy Geode Cluster
  geode: S(`
    <rect x="3" y="4" width="10" height="9" fill="#2a1647"/>
    <rect x="4" y="5" width="8" height="7" fill="#522c8a"/>
    <rect x="5" y="3" width="2" height="6" fill="#c77dff"/>
    <rect x="8" y="2" width="2" height="7" fill="#e6b0ff"/>
    <rect x="10" y="5" width="2" height="5" fill="#9c52e0"/>
    <rect x="8" y="3" width="1" height="3" fill="#ffffff"/>
  `),

  // Golden Ore Vein Nugget
  golden_vein: S(`
    <rect x="3" y="4" width="10" height="8" fill="#4a3010"/>
    <rect x="4" y="5" width="8" height="6" fill="#e6a628"/>
    <rect x="5" y="4" width="5" height="5" fill="#ffe066"/>
    <rect x="6" y="5" width="2" height="2" fill="#ffffff"/>
    <rect x="2" y="2" width="2" height="2" fill="#ffe89c"/>
    <rect x="12" y="11" width="2" height="2" fill="#ffe89c"/>
  `),

  // Turquoise Echo Sonar Crystal
  echo_crystal: S(`
    <rect x="6" y="3" width="4" height="10" fill="#24b8a8"/>
    <rect x="7" y="4" width="2" height="8" fill="#7dffef"/>
    <rect x="7" y="4" width="1" height="4" fill="#ffffff"/>
    <rect x="2" y="5" width="2" height="6" fill="#5ce8ff"/>
    <rect x="12" y="5" width="2" height="6" fill="#5ce8ff"/>
    <rect x="4" y="3" width="1" height="2" fill="#b8fff6"/>
    <rect x="11" y="3" width="1" height="2" fill="#b8fff6"/>
  `),

  // Edge Cleanup Broom/Pick Spark
  cleanup: S(`
    <rect x="7" y="2" width="2" height="6" fill="#d9a44c"/>
    <rect x="4" y="8" width="8" height="2" fill="#f5ca6b"/>
    <rect x="3" y="10" width="10" height="4" fill="#46d68a"/>
    <rect x="5" y="11" width="2" height="3" fill="#9effca"/>
    <rect x="9" y="11" width="2" height="3" fill="#9effca"/>
  `),

  // Last-Click Target Pointer
  cursor_tap: S(`
    <rect x="4" y="2" width="2" height="11" fill="#ffffff"/>
    <rect x="6" y="4" width="2" height="7" fill="#ffe270"/>
    <rect x="8" y="6" width="2" height="4" fill="#f5c95c"/>
    <rect x="10" y="8" width="2" height="2" fill="#d99c32"/>
    <rect x="8" y="11" width="2" height="3" fill="#ffffff"/>
  `)
};

export function renderPixelIcon(id: PixelIconId): string {
  return PIXEL_ICONS[id] || '';
}

/** Hydrates every `<span data-px-icon="...">` element in the DOM with crisp 16x16 pixel-art Sanctuary iconography. */
export function hydratePixelIcons(root: ParentNode = document): void {
  const nodes = root.querySelectorAll<HTMLElement>('[data-px-icon]');
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    const id = el.dataset.pxIcon as PixelIconId | undefined;
    if (id && PIXEL_ICONS[id]) {
      el.innerHTML = PIXEL_ICONS[id];
    }
  }
}
