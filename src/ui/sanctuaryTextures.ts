/**
 * Procedural 9-Slice Pixel-Art UI Texture Generator.
 * Synthesizes crisp, chipped basalt, hammered brass & emerald-gold border-image
 * sprites at boot (24x24 pixel art -> data URLs) so menus, buttons, HUD panels,
 * and action levers look like authentic handcrafted game UI — never flat CSS boxes!
 */

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

interface PlaquePalette {
  outer: string;
  trimHi: string;
  trimMid: string;
  trimLo: string;
  cornerGem: string;
  cornerHi: string;
  fillTop: string;
  fillMid: string;
  fillBot: string;
  noiseA: string;
  noiseB: string;
}

/** Builds a crisp 24x24 9-slice pixel-art stone & brass plaque (8px corner slice) */
function renderPlaque9Slice(pal: PlaquePalette): string {
  const [c, g] = makePixelCanvas(24, 24);
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };

  // Chamfered 1px pixel corners (notched octagonal game frame — zero CSS border-radius!)
  px(2, 0, 20, 24, pal.outer);
  px(0, 2, 24, 20, pal.outer);
  px(1, 1, 22, 22, pal.outer);

  // Outer carved brass/stone rim
  px(2, 1, 20, 1, pal.trimHi);
  px(1, 2, 1, 20, pal.trimMid);
  px(22, 2, 1, 20, pal.trimLo);
  px(2, 22, 20, 1, pal.trimLo);

  // Inner beveled frame
  px(3, 2, 18, 1, pal.trimMid);
  px(2, 3, 1, 18, pal.trimHi);
  px(21, 3, 1, 18, pal.outer);
  px(3, 21, 18, 1, pal.outer);

  // Interior dithered stone fill (3 subtle vertical bands + authentic pixel texture)
  px(3, 3, 18, 6, pal.fillTop);
  px(3, 9, 18, 7, pal.fillMid);
  px(3, 16, 18, 5, pal.fillBot);

  // Crisp pixel dither speckles inside the stone center
  for (let y = 3; y < 21; y++) {
    for (let x = 3; x < 21; x++) {
      const h = (x * 37 ^ y * 59) & 15;
      if (h === 1 || h === 9) px(x, y, 1, 1, pal.noiseA);
      else if (h === 4 || h === 12) px(x, y, 1, 1, pal.noiseB);
    }
  }

  // Ornamental notched corner brackets & rivets (8x8 corner zones)
  const corners: [number, number][] = [
    [2, 2],
    [19, 2],
    [2, 19],
    [19, 19]
  ];
  for (const [cx, cy] of corners) {
    px(cx, cy, 3, 3, pal.trimLo);
    px(cx, cy, 2, 2, pal.cornerGem);
    px(cx, cy, 1, 1, pal.cornerHi);
  }

  // Subtle decorative notch ticks along top/bottom mid-rim
  px(11, 1, 2, 1, pal.cornerHi);
  px(11, 22, 2, 1, pal.trimMid);

  return c.toDataURL('image/png');
}

/** Builds a seamless 32x32 dithered dark-basalt background tile for panels & modals */
function renderStoneTile(): string {
  const [c, g] = makePixelCanvas(32, 32);
  g.fillStyle = '#141320';
  g.fillRect(0, 0, 32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = ((x * 29 + y * 53) ^ (x * 11 - y * 7)) & 31;
      if (n < 4) {
        g.fillStyle = '#1b192b';
        g.fillRect(x, y, 1, 1);
      } else if (n === 15 || n === 24) {
        g.fillStyle = '#0e0d18';
        g.fillRect(x, y, 1, 1);
      } else if (n === 30) {
        g.fillStyle = '#242038';
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  // Subtle carved ashlar seam lines
  g.fillStyle = 'rgba(0, 0, 0, 0.22)';
  g.fillRect(0, 15, 32, 1);
  g.fillRect(15, 0, 1, 15);
  g.fillRect(31, 16, 1, 16);
  g.fillStyle = 'rgba(255, 226, 158, 0.04)';
  g.fillRect(0, 16, 32, 1);
  return c.toDataURL('image/png');
}

let installed = false;

export function installSanctuaryTextures() {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const plaqueDark = renderPlaque9Slice({
    outer: '#090810',
    trimHi: '#9b7742',
    trimMid: '#6b5029',
    trimLo: '#362614',
    cornerGem: '#d4a04a',
    cornerHi: '#ffe694',
    fillTop: '#242136',
    fillMid: '#181626',
    fillBot: '#100f1b',
    noiseA: '#2d2942',
    noiseB: '#12101e'
  });

  const plaqueGold = renderPlaque9Slice({
    outer: '#140c04',
    trimHi: '#ffe58f',
    trimMid: '#d99e3a',
    trimLo: '#6e4312',
    cornerGem: '#fff0ad',
    cornerHi: '#ffffff',
    fillTop: '#382a1e',
    fillMid: '#241a18',
    fillBot: '#161116',
    noiseA: '#473422',
    noiseB: '#1a1210'
  });

  const plaquePlay = renderPlaque9Slice({
    outer: '#06140d',
    trimHi: '#9effc4',
    trimMid: '#3ad47e',
    trimLo: '#155c37',
    cornerGem: '#ffe888',
    cornerHi: '#ffffff',
    fillTop: '#1f613f',
    fillMid: '#13422b',
    fillBot: '#0b2a1b',
    noiseA: '#297a50',
    noiseB: '#0d311f'
  });

  const plaqueSlot = renderPlaque9Slice({
    outer: '#07070e',
    trimHi: '#745a36',
    trimMid: '#4c3a22',
    trimLo: '#241b10',
    cornerGem: '#b88b44',
    cornerHi: '#f0cb78',
    fillTop: '#1b192b',
    fillMid: '#131220',
    fillBot: '#0c0b16',
    noiseA: '#232036',
    noiseB: '#0c0b14'
  });

  const stoneTile = renderStoneTile();
  const root = document.documentElement.style;
  root.setProperty('--tex-plaque', `url("${plaqueDark}")`);
  root.setProperty('--tex-plaque-gold', `url("${plaqueGold}")`);
  root.setProperty('--tex-plaque-play', `url("${plaquePlay}")`);
  root.setProperty('--tex-plaque-slot', `url("${plaqueSlot}")`);
  root.setProperty('--tex-stone-tile', `url("${stoneTile}")`);
}
