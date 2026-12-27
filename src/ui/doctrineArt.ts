import { DoctrineId } from '../core/types';

/**
 * Handcrafted dark-fantasy pixel-art Tarot illustrations (112x56, exact 2:1 aspect ratio)
 * for Colony Doctrines — rendered 1:1 square-pixel crisp with zero horizontal stretching.
 */
export function createDoctrineArtCanvas(id: DoctrineId): HTMLCanvasElement {
  const W = 112;
  const H = 56;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.className = 'doctrine-art-canvas';
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
  };

  if (id === 'swarm') {
    // BROOD MATRIARCH — Obsidian cavern arch, radiant emerald royal hive throne, crowned Matriarch silhouette & hatching brood
    px(0, 0, W, H, '#08140f');
    px(0, 38, W, 18, '#0c1f17');
    // Subtle terraced stone cavern side walls
    px(0, 0, 14, H, '#0f1c18');
    px(W - 14, 0, 14, H, '#0f1c18');
    px(14, 0, 4, 24, '#13261f');
    px(W - 18, 0, 4, 24, '#13261f');

    // Bioluminescent emerald shrine halo behind the Matriarch
    px(34, 6, 44, 42, '#0d291d');
    px(40, 10, 32, 34, '#123b28');
    px(45, 14, 22, 24, '#195438');

    // Carved emerald-gold hive arch columns
    for (const sx of [24, 82]) {
      px(sx, 14, 6, 30, '#1e302b');
      px(sx + 1, 14, 2, 30, '#2c473f');
      px(sx - 1, 12, 8, 3, '#c79a44');
      px(sx, 12, 6, 1, '#ffe89c');
      px(sx - 1, 43, 8, 3, '#8f6a28');
    }

    // Royal Crown above the Matriarch
    px(49, 7, 14, 2, '#f2c45a');
    px(48, 5, 2, 3, '#ffd978');
    px(55, 4, 2, 4, '#fff4b8');
    px(62, 5, 2, 3, '#ffd978');
    px(50, 9, 12, 2, '#a67624');
    px(55, 8, 2, 2, '#5effa8');

    // Matriarch Queen Pixel Silhouette (sculpted gaster + thorax + head + legs)
    // Head
    px(52, 13, 8, 6, '#39d87e');
    px(53, 14, 6, 4, '#7affb8');
    px(53, 15, 1, 1, '#091a12');
    px(58, 15, 1, 1, '#091a12');
    // Golden mandibles
    px(51, 12, 2, 2, '#ffd970');
    px(59, 12, 2, 2, '#ffd970');
    // Thorax
    px(53, 20, 6, 6, '#28b868');
    px(54, 21, 4, 4, '#62f2a0');
    // Large royal banded gaster
    px(49, 27, 14, 14, '#1e9654');
    px(51, 26, 10, 16, '#2bc46e');
    px(52, 28, 8, 2, '#9effca');
    px(51, 32, 10, 2, '#ffd970');
    px(52, 36, 8, 2, '#9effca');
    // Articulated pixel legs
    for (const ly of [21, 25, 30]) {
      px(45, ly, 4, 1, '#58e898');
      px(43, ly + 1, 2, 2, '#2ea864');
      px(63, ly, 4, 1, '#58e898');
      px(67, ly + 1, 2, 2, '#2ea864');
    }

    // Glowing brood cocoons / hatchlings flanking on both sides
    const cocoons: [number, number][] = [[14, 34], [20, 41], [92, 34], [86, 41]];
    for (const [cx, cy] of cocoons) {
      px(cx, cy, 6, 5, '#1b4a34');
      px(cx + 1, cy + 1, 4, 3, '#58f2a2');
      px(cx + 2, cy + 1, 2, 1, '#e0ffef');
    }

    // Floating emerald spore flecks
    const sparks: [number, number, string][] = [
      [12, 10, '#ffe89c'], [34, 12, '#7affb8'], [78, 11, '#7affb8'],
      [98, 14, '#ffe89c'], [10, 24, '#4ce090'], [101, 26, '#4ce090']
    ];
    for (const [sx, sy, col] of sparks) px(sx, sy, 2, 2, col);
  } else if (id === 'drill') {
    // SIEGE HAMMER — Basalt foundry split by an incandescent seismic fissure & heavy bronze war-hammer smashing stone!
    px(0, 0, W, H, '#170c0b');
    px(0, 38, W, 18, '#261310');

    // Cracked basalt boulder blocks on left & right being cleaved apart
    px(6, 20, 34, 28, '#2e2226');
    px(8, 22, 30, 24, '#3d2f34');
    px(10, 22, 26, 3, '#5c494e');
    px(72, 20, 34, 28, '#2e2226');
    px(74, 22, 30, 24, '#3d2f34');
    px(76, 22, 26, 3, '#5c494e');

    // Incandescent vertical seismic fracture tearing through center
    px(51, 18, 10, 34, '#591c10');
    px(53, 18, 6, 34, '#e04e1e');
    px(54, 20, 4, 30, '#ff9d3b');
    px(55, 22, 2, 26, '#fff3b8');

    // Sideways seismic shockwave beams shooting left & right (matches Warrior Seismic Hammer!)
    px(14, 31, 36, 4, '#8a2d14');
    px(18, 32, 32, 2, '#ffae42');
    px(26, 32, 24, 1, '#fff6cc');
    px(62, 31, 36, 4, '#8a2d14');
    px(62, 32, 32, 2, '#ffae42');
    px(62, 32, 24, 1, '#fff6cc');

    // Forged War-Hammer crest centered above the split
    // Shaft
    px(54, 6, 4, 26, '#6e4522');
    px(55, 6, 2, 26, '#a87038');
    px(53, 5, 6, 2, '#ffd978');
    // Massive double-headed golden-iron hammerhead
    px(38, 10, 36, 13, '#422214');
    px(39, 11, 34, 11, '#c97828');
    px(40, 11, 32, 3, '#ffd978');
    px(40, 19, 32, 2, '#8a4618');
    // Beveled striking faces
    px(37, 12, 3, 9, '#ffe694');
    px(72, 12, 3, 9, '#ffe694');
    // Central glowing ember core
    px(53, 13, 6, 6, '#38150c');
    px(54, 14, 4, 4, '#ff7726');
    px(55, 15, 2, 2, '#fff7cc');

    // Flying molten rock shards
    const shards: [number, number, string][] = [
      [20, 12, '#ff9842'], [28, 16, '#ffe27a'], [84, 13, '#ff9842'],
      [88, 17, '#ffe27a'], [12, 42, '#ff6b2b'], [96, 41, '#ff6b2b']
    ];
    for (const [sx, sy, col] of shards) px(sx, sy, 3, 2, col);
  } else if (id === 'alchemy') {
    // CAUSTIC SYNTHESIS — Obsidian alchemist table, ornate brass-rimmed vial bubbling with glowing emerald acid & twin floating crystals
    px(0, 0, W, H, '#120a1f');
    px(0, 39, W, 17, '#1d1030');
    px(0, 39, W, 2, '#3a2259');

    // Soft violet alchemy halo
    px(36, 6, 40, 36, '#1e1036');
    px(42, 10, 28, 28, '#2b164d');

    // Bubbling acid vapor particles rising above the vial
    px(54, 4, 3, 3, '#8cff54');
    px(55, 5, 1, 1, '#ffffff');
    px(59, 8, 2, 2, '#62f0ff');
    px(50, 7, 2, 2, '#e27dff');

    // Brass collar & flask neck
    px(50, 11, 12, 3, '#d99e3a');
    px(51, 11, 10, 1, '#fff0ad');
    px(52, 14, 8, 7, '#4c2c7d');
    px(53, 14, 2, 7, '#845ec2');

    // Rounded faceted flask body
    px(43, 21, 26, 20, '#2a1647');
    px(41, 24, 30, 14, '#3d2166');
    px(42, 24, 28, 2, '#6c42a8');
    // Glowing caustic emerald-gold brew inside
    px(44, 28, 24, 11, '#269e62');
    px(43, 30, 26, 8, '#5ce86e');
    px(45, 30, 22, 3, '#b8ff6e');
    px(46, 30, 6, 2, '#ffffff');
    px(59, 34, 4, 2, '#ffe678');
    px(50, 35, 3, 2, '#5ce8ff');
    // Ornate brass base stand
    px(45, 41, 22, 3, '#c79338');
    px(47, 41, 18, 1, '#ffe694');

    // Left faceted cyan crystal shard
    px(18, 17, 6, 16, '#1c6d8a');
    px(19, 15, 4, 20, '#4ad6f5');
    px(20, 17, 2, 12, '#d8fbff');
    px(20, 14, 2, 2, '#ffffff');

    // Right faceted amethyst crystal shard
    px(88, 17, 6, 16, '#6e237a');
    px(89, 15, 4, 20, '#d866f2');
    px(90, 17, 2, 12, '#fcd8ff');
    px(90, 14, 2, 2, '#ffffff');

    // Ambient alchemical dust
    px(30, 12, 2, 2, '#8cff54');
    px(80, 11, 2, 2, '#62f0ff');
    px(28, 34, 2, 2, '#ffe678');
    px(82, 33, 2, 2, '#e27dff');
  } else {
    // Classic Balanced Sanctuary Crest
    px(0, 0, W, H, '#101320');
    px(0, 38, W, 18, '#171c2e');
    px(46, 10, 20, 34, '#242b42');
    px(48, 12, 16, 30, '#364163');
    px(52, 16, 8, 22, '#e6b44c');
    px(54, 18, 4, 18, '#fff2b2');
  }

  // Carved double bevel frame in Sanctuary brass
  g.strokeStyle = 'rgba(245, 202, 107, 0.42)';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, W - 1, H - 1);
  return c;
}
