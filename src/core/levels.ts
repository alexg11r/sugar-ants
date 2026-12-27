import { LevelDefinition } from './types';

/* =========================================================
   HIGH-CRAFT 1PX PIXEL ART PRIMITIVES (CRISP BRESENHAM & BEZIER)
   ========================================================= */

function px(mask: Uint8Array, w: number, h: number, x: number, y: number) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix >= 3 && ix < w - 3 && iy >= 3 && iy < h - 3) {
    mask[iy * w + ix] = 1;
  }
}

function eraseCircle(mask: Uint8Array, w: number, h: number, cx: number, cy: number, r: number) {
  const rCeil = Math.ceil(r);
  const rSq = r * r;
  for (let dy = -rCeil; dy <= rCeil; dy++) {
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      if (dx * dx + dy * dy > rSq) continue;
      const ix = Math.round(cx + dx);
      const iy = Math.round(cy + dy);
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        mask[iy * w + ix] = 0;
      }
    }
  }
}

/** Crisp 1px (or optional bold) integer Bresenham line */
function drawCrispLine(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bold = false
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  for (let guard = 0; guard < 2000; guard++) {
    px(mask, w, h, ix0, iy0);
    if (bold) {
      px(mask, w, h, ix0 + 1, iy0);
      px(mask, w, h, ix0, iy0 + 1);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/** Delicate dotted vertical/diagonal string (signature mystery detail!) */
function drawDottedLine(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  spacing = 3.5
) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.floor(dist / spacing));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(mask, w, h, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
  }
}

/** Razor-sharp cubic Bezier curve */
function drawBezier(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  cx0: number,
  cy0: number,
  cx1: number,
  cy1: number,
  x1: number,
  y1: number,
  bold = false
) {
  const approxLen =
    Math.hypot(cx0 - x0, cy0 - y0) +
    Math.hypot(cx1 - cx0, cy1 - cy0) +
    Math.hypot(x1 - cx1, y1 - cy1);
  const steps = Math.max(18, Math.ceil(approxLen * 1.4));
  let prevX = x0;
  let prevY = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const bx =
      mt * mt * mt * x0 +
      3 * mt * mt * t * cx0 +
      3 * mt * t * t * cx1 +
      t * t * t * x1;
    const by =
      mt * mt * mt * y0 +
      3 * mt * mt * t * cy0 +
      3 * mt * t * t * cy1 +
      t * t * t * y1;
    drawCrispLine(mask, w, h, prevX, prevY, bx, by, bold);
    prevX = bx;
    prevY = by;
  }
}

/** Symmetric mirrored cubic Bezier around center cx */
function drawMirrorBezier(
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  x0: number,
  y0: number,
  c0x: number,
  c0y: number,
  c1x: number,
  c1y: number,
  x1: number,
  y1: number,
  bold = false
) {
  drawBezier(mask, w, h, cx + x0, y0, cx + c0x, c0y, cx + c1x, c1y, cx + x1, y1, bold);
  drawBezier(mask, w, h, cx - x0, y0, cx - c0x, c0y, cx - c1x, c1y, cx - x1, y1, bold);
}

/** Crisp 1px elliptic arc with optional dotted style */
function drawArc(
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  aStart: number,
  aEnd: number,
  bold = false,
  dottedStep = 0
) {
  const arcLen = Math.abs(aEnd - aStart) * Math.max(rx, ry);
  if (dottedStep > 0) {
    const count = Math.max(2, Math.floor(arcLen / dottedStep));
    for (let i = 0; i <= count; i++) {
      const a = aStart + ((aEnd - aStart) * i) / count;
      px(mask, w, h, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
    return;
  }
  const steps = Math.max(24, Math.ceil(arcLen * 1.4));
  let prevX = cx + Math.cos(aStart) * rx;
  let prevY = cy + Math.sin(aStart) * ry;
  for (let i = 1; i <= steps; i++) {
    const a = aStart + ((aEnd - aStart) * i) / steps;
    const nx = cx + Math.cos(a) * rx;
    const ny = cy + Math.sin(a) * ry;
    drawCrispLine(mask, w, h, prevX, prevY, nx, ny, bold);
    prevX = nx;
    prevY = ny;
  }
}

/** Crisp pixel polyline */
function drawPolyline(
  mask: Uint8Array,
  w: number,
  h: number,
  pts: [number, number][],
  closed = false,
  bold = false
) {
  for (let i = 0; i < pts.length - 1; i++) {
    drawCrispLine(mask, w, h, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], bold);
  }
  if (closed && pts.length > 2) {
    drawCrispLine(
      mask,
      w,
      h,
      pts[pts.length - 1][0],
      pts[pts.length - 1][1],
      pts[0][0],
      pts[0][1],
      bold
    );
  }
}

/** Filled crisp pixel disk for sculpted relief, bone joints & watertight corners */
function drawThickDisk(mask: Uint8Array, w: number, h: number, cx: number, cy: number, r: number) {
  const rCeil = Math.ceil(r);
  const rSq = r * r;
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  for (let dy = -rCeil; dy <= rCeil; dy++) {
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      if (dx * dx + dy * dy <= rSq) {
        px(mask, w, h, icx + dx, icy + dy);
      }
    }
  }
}

/** Tapered sculptural pixel stroke (variable radius r0 -> r1 for organic relief, ribs, roots & armor!) */
function drawThickLine(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r0: number,
  r1 = r0
) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist * 1.35));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const r = r0 + (r1 - r0) * t;
    if (r <= 0.75) {
      px(mask, w, h, x, y);
    } else {
      drawThickDisk(mask, w, h, x, y, r);
    }
  }
}

/** Tapered sculptural cubic Bezier curve for thick relief artwork (ribs, horns, flames, alien crests!) */
function drawThickBezier(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  cx0: number,
  cy0: number,
  cx1: number,
  cy1: number,
  x1: number,
  y1: number,
  r0: number,
  r1 = r0
) {
  const approxLen =
    Math.hypot(cx0 - x0, cy0 - y0) +
    Math.hypot(cx1 - cx0, cy1 - cy0) +
    Math.hypot(x1 - cx1, y1 - cy1);
  const steps = Math.max(20, Math.ceil(approxLen * 1.4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const bx = mt * mt * mt * x0 + 3 * mt * mt * t * cx0 + 3 * mt * t * t * cx1 + t * t * t * x1;
    const by = mt * mt * mt * y0 + 3 * mt * mt * t * cy0 + 3 * mt * t * t * cy1 + t * t * t * y1;
    const r = r0 + (r1 - r0) * t;
    if (r <= 0.75) px(mask, w, h, bx, by);
    else drawThickDisk(mask, w, h, bx, by, r);
  }
}

/** Mirrored tapered sculptural Bezier around cx */
function drawMirrorThickBezier(
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  x0: number,
  y0: number,
  c0x: number,
  c0y: number,
  c1x: number,
  c1y: number,
  x1: number,
  y1: number,
  r0: number,
  r1 = r0
) {
  drawThickBezier(mask, w, h, cx + x0, y0, cx + c0x, c0y, cx + c1x, c1y, cx + x1, y1, r0, r1);
  drawThickBezier(mask, w, h, cx - x0, y0, cx - c0x, c0y, cx - c1x, c1y, cx - x1, y1, r0, r1);
}

/** 100% 4-connected watertight sculpted outer polygon boundary with optional rocky bevel variation! */
function drawWatertightFrame(
  mask: Uint8Array,
  w: number,
  h: number,
  pts: [number, number][],
  baseRadius = 2.0,
  sculptRidge = false
) {
  if (pts.length < 3) return;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const rA = sculptRidge ? baseRadius + (i % 3) * 0.55 : baseRadius;
    const rB = sculptRidge ? baseRadius + ((i + 1) % 3) * 0.55 : baseRadius;
    drawThickLine(mask, w, h, x0, y0, x1, y1, Math.max(1.35, rA), Math.max(1.35, rB));
    // Extra 4-connected bold seal pass guarantees zero diagonal pixel gaps at any angle!
    drawCrispLine(mask, w, h, x0, y0, x1, y1, true);
  }
}

/** Tiny crisp 4-point sparkle star */
function drawStar(mask: Uint8Array, w: number, h: number, cx: number, cy: number, r = 3) {
  drawCrispLine(mask, w, h, cx - r, cy, cx + r, cy);
  drawCrispLine(mask, w, h, cx, cy - r, cx, cy + r);
  if (r >= 4) {
    px(mask, w, h, cx - 1, cy - 1);
    px(mask, w, h, cx + 1, cy - 1);
    px(mask, w, h, cx - 1, cy + 1);
    px(mask, w, h, cx + 1, cy + 1);
  }
}

/** Legacy notched outer medallion helper (retained for reference; all 10 maps now use custom non-oval silhouettes!) */
export function drawNotchedMedallion(
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  notchBottom = true,
  notchTop = false
) {
  const degToRad = (d: number) => (d * Math.PI) / 180;
  const drawRimArc = (degStart: number, degEnd: number) => {
    const aStart = degToRad(degStart);
    const aEnd = degToRad(degEnd);
    const arcLen = Math.abs(aEnd - aStart) * Math.max(rx, ry);
    const steps = Math.max(64, Math.ceil(arcLen * 1.4));
    let prevX = cx + Math.cos(aStart) * rx;
    let prevY = cy + Math.sin(aStart) * ry;
    for (let i = 1; i <= steps; i++) {
      const a = aStart + ((aEnd - aStart) * i) / steps;
      const nx = cx + Math.cos(a) * rx;
      const ny = cy + Math.sin(a) * ry;
      drawCrispLine(mask, w, h, prevX, prevY, nx, ny, true);
      prevX = nx;
      prevY = ny;
    }
  };

  if (notchBottom && notchTop) {
    drawRimArc(0, 74);
    drawRimArc(106, 256);
    drawRimArc(284, 360);
  } else if (notchBottom) {
    drawRimArc(0, 74);
    drawRimArc(106, 360);
  } else if (notchTop) {
    drawRimArc(0, 256);
    drawRimArc(284, 360);
  } else {
    drawRimArc(0, 360);
  }

  if (notchBottom) {
    const aL = degToRad(106);
    const aR = degToRad(74);
    const lx = cx + Math.cos(aL) * rx;
    const ly = cy + Math.sin(aL) * ry;
    const rxP = cx + Math.cos(aR) * rx;
    const ryP = cy + Math.sin(aR) * ry;
    drawCrispLine(mask, w, h, lx, ly, cx, cy + ry * 0.8, true);
    drawCrispLine(mask, w, h, cx, cy + ry * 0.8, rxP, ryP, true);
  }
  if (notchTop) {
    const aL = degToRad(256);
    const aR = degToRad(284);
    const lx = cx + Math.cos(aL) * rx;
    const ly = cy + Math.sin(aL) * ry;
    const rxP = cx + Math.cos(aR) * rx;
    const ryP = cy + Math.sin(aR) * ry;
    drawCrispLine(mask, w, h, lx, ly, cx, cy - ry * 0.82, true);
    drawCrispLine(mask, w, h, cx, cy - ry * 0.82, rxP, ryP, true);
  }
}

/* =========================================================
   LEVEL 1: «Призма Света» — Лунный Мотылёк и Фонарь Ключа
   Unfolds outward from center:
   1) Hanging mystery key & crystal diamond right by nest
   2) Ornate glass lantern chamber with open upper/lower arches
   3) Giant sweeping Celestial Luna-Moth wings with eyespots, veins & tails
   4) Notched sacred botanical medallion + corner constellations
   ========================================================= */
function generatePrismArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 440, h / 280);

  // LAYER 4: Non-oval Sculpted Emerald Cut-Prism & Cathedral Lantern Silhouette!
  const hw = w * 0.452;
  const hh = h * 0.448;
  const prismPts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.24, cy - hh * 0.88],
    [cx + hw * 0.56, cy - hh * 0.96],
    [cx + hw * 0.82, cy - hh * 0.72],
    [cx + hw * 0.96, cy - hh * 0.34],
    [cx + hw * 1.0, cy],
    [cx + hw * 0.94, cy + hh * 0.38],
    [cx + hw * 0.78, cy + hh * 0.76],
    [cx + hw * 0.44, cy + hh * 0.92],
    [cx + hw * 0.16, cy + hh * 0.90],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.16, cy + hh * 0.90],
    [cx - hw * 0.44, cy + hh * 0.92],
    [cx - hw * 0.78, cy + hh * 0.76],
    [cx - hw * 0.94, cy + hh * 0.38],
    [cx - hw * 1.0, cy],
    [cx - hw * 0.96, cy - hh * 0.34],
    [cx - hw * 0.82, cy - hh * 0.72],
    [cx - hw * 0.56, cy - hh * 0.96],
    [cx - hw * 0.24, cy - hh * 0.88]
  ];
  drawWatertightFrame(mask, w, h, prismPts, 2.0 * s, true);
  // Sculpted emerald crystal corner finials tucked cleanly inside the prism facets
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.82, cy - hh * 0.72, cx + side * hw * 0.72, cy - hh * 0.56, 1.8 * s, 0.9 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.78, cy + hh * 0.76, cx + side * hw * 0.68, cy + hh * 0.60, 1.8 * s, 0.9 * s);
  }
  drawThickLine(mask, w, h, cx, cy - hh * 0.98, cx, cy - hh * 0.84, 1.8 * s, 0.9 * s);
  drawThickLine(mask, w, h, cx, cy + hh * 0.98, cx, cy + hh * 0.84, 1.8 * s, 0.9 * s);

  // LAYER 1 (Immediate Center Discovery — right above & below nest!):
  // Dotted silk thread hanging down to a sculpted antique key (cleanly above nest!)
  drawDottedLine(mask, w, h, cx, cy - 64 * s, cx, cy - 34 * s, 3.8 * s);
  drawArc(mask, w, h, cx, cy - 26 * s, 5.5 * s, 5.5 * s, 0, Math.PI * 2, true);
  drawThickLine(mask, w, h, cx, cy - 20 * s, cx, cy - 13 * s, 1.2 * s, 1.0 * s);
  drawCrispLine(mask, w, h, cx, cy - 16.5 * s, cx + 5 * s, cy - 16.5 * s);
  drawCrispLine(mask, w, h, cx, cy - 13.5 * s, cx + 3.8 * s, cy - 13.5 * s);

  // Sculpted glowing faceted prism-heart right below the nest!
  drawThickLine(mask, w, h, cx, cy + 16 * s, cx + 15 * s, cy + 32 * s, 1.6 * s, 1.3 * s);
  drawThickLine(mask, w, h, cx + 15 * s, cy + 32 * s, cx, cy + 52 * s, 1.3 * s, 1.6 * s);
  drawThickLine(mask, w, h, cx, cy + 52 * s, cx - 15 * s, cy + 32 * s, 1.6 * s, 1.3 * s);
  drawThickLine(mask, w, h, cx - 15 * s, cy + 32 * s, cx, cy + 16 * s, 1.3 * s, 1.6 * s);
  drawThickDisk(mask, w, h, cx, cy + 32 * s, 2.2 * s);
  drawCrispLine(mask, w, h, cx - 12 * s, cy + 32 * s, cx + 12 * s, cy + 32 * s);
  drawCrispLine(mask, w, h, cx, cy + 20 * s, cx, cy + 48 * s);

  // LAYER 2 (Inner Lantern Chamber — with WIDE OPEN gateways at top, sides & bottom!):
  drawMirrorThickBezier(
    mask, w, h, cx,
    20 * s, cy - 56 * s,
    48 * s, cy - 34 * s,
    50 * s, cy + 34 * s,
    18 * s, cy + 62 * s,
    2.1 * s, 1.5 * s
  );
  // Ornate sculpted upper crown cap of the moth/lantern (wide open passages!)
  drawMirrorThickBezier(
    mask, w, h, cx,
    0, cy - 90 * s,
    13 * s, cy - 82 * s,
    17 * s, cy - 71 * s,
    11 * s, cy - 64 * s,
    1.7 * s, 1.1 * s
  );
  // Sculpted feathered Luna-Moth antennae curving gracefully at top!
  drawMirrorThickBezier(
    mask, w, h, cx,
    10 * s, cy - 74 * s,
    25 * s, cy - 96 * s,
    48 * s, cy - 98 * s,
    58 * s, cy - 84 * s,
    1.3 * s, 0.8 * s
  );
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const ax = 15 * s + t * 40 * s;
    const ay = cy - (78 + Math.sin(t * Math.PI) * 16) * s;
    drawThickLine(mask, w, h, cx + ax, ay, cx + ax + 4 * s, ay - 6 * s, 0.9 * s, 0.6 * s);
    drawThickLine(mask, w, h, cx - ax, ay, cx - ax - 4 * s, ay - 6 * s, 0.9 * s, 0.6 * s);
  }

  // LAYER 3 (Epic Outer Reveal — Sculpted Sweeping Luna-Moth Wings!):
  // Upper sweeping forewings (wide >=10px open passage between body & wing root!)
  drawMirrorThickBezier(
    mask, w, h, cx,
    46 * s, cy - 42 * s,
    88 * s, cy - 94 * s,
    144 * s, cy - 76 * s,
    158 * s, cy - 24 * s,
    2.5 * s, 1.5 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    158 * s, cy - 24 * s,
    146 * s, cy + 8 * s,
    98 * s, cy + 12 * s,
    60 * s, cy + 4 * s,
    1.6 * s, 2.0 * s
  );
  // Sculpted interior wing veins radiating outward (generous spacing >=8px!)
  drawMirrorBezier(mask, w, h, cx, 62 * s, cy - 24 * s, 96 * s, cy - 56 * s, 124 * s, cy - 48 * s, 144 * s, cy - 22 * s, false);
  drawMirrorBezier(mask, w, h, cx, 62 * s, cy - 8 * s, 98 * s, cy - 20 * s, 122 * s, cy - 14 * s, 142 * s, cy - 6 * s, false);
  // Sculpted wing eyespots (double crescent ocelli!)
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 104 * s;
    const ey = cy - 28 * s;
    drawArc(mask, w, h, ex, ey, 14 * s, 10 * s, 0, Math.PI * 2, true);
    drawThickDisk(mask, w, h, ex + dir * 2 * s, ey, 3.2 * s);
  }

  // Lower swallowtail hindwings with sculpted flowing ribbon tails!
  drawMirrorThickBezier(
    mask, w, h, cx,
    56 * s, cy + 18 * s,
    112 * s, cy + 22 * s,
    130 * s, cy + 54 * s,
    92 * s, cy + 82 * s,
    2.2 * s, 1.4 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    92 * s, cy + 82 * s,
    74 * s, cy + 94 * s,
    62 * s, cy + 88 * s,
    68 * s, cy + 70 * s,
    1.4 * s, 1.3 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    68 * s, cy + 70 * s,
    54 * s, cy + 66 * s,
    42 * s, cy + 58 * s,
    36 * s, cy + 44 * s,
    1.3 * s, 1.6 * s
  );
  // Dotted starlight trails drifting below the swallowtails
  drawDottedLine(mask, w, h, cx - 72 * s, cy + 94 * s, cx - 56 * s, cy + 106 * s, 4.0 * s);
  drawDottedLine(mask, w, h, cx + 72 * s, cy + 94 * s, cx + 56 * s, cy + 106 * s, 4.0 * s);

  // Subtle celestial stars in outer flanks
  drawStar(mask, w, h, cx - 142 * s, cy - 68 * s, 4);
  drawStar(mask, w, h, cx + 142 * s, cy - 68 * s, 4);
  drawStar(mask, w, h, cx - 138 * s, cy + 52 * s, 3);
  drawStar(mask, w, h, cx + 138 * s, cy + 52 * s, 3);
  drawStar(mask, w, h, cx - 86 * s, cy - 84 * s, 3);
  drawStar(mask, w, h, cx + 86 * s, cy - 84 * s, 3);

  // Guarantee central nest chamber is 100% open & clean
  eraseCircle(mask, w, h, cx, cy, 12 * s);
  return mask;
}

/* =========================================================
   LEVEL 2: «Спиральная Галактика» — Sculpted Celestial Astrolabe & Cosmic Whale
   Non-oval 8-point celestial star-astrolabe frame with sculptural beveled relief:
   1) Crescent Moon & 4-point Compass Star right beside the starting Nest
   2) Sculpted double-ringed Astrolabe gates & Ringed Saturn
   3) Thick sculptural Cosmic Whale curving gracefully through multi-arm spiral stardust
   4) Watertight non-oval 8-point Star-Astrolabe celestial silhouette
   ========================================================= */
function generateGalaxyArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 440, h / 280);

  // LAYER 4: Bold non-oval watertight Celestial Star-Astrolabe Silhouette!
  const outerRx = w * 0.455;
  const outerRy = h * 0.448;
  const steps = 420;
  let prevX = 0;
  let prevY = 0;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    // Dramatic 8-point celestial astrolabe contour (cardinal star-peaks + scalloped orbital bays)
    const starMod =
      1.0 +
      0.048 * Math.cos(a * 4) +
      0.026 * Math.cos(a * 8) -
      0.024 * Math.abs(Math.sin(a * 2));
    const pxOut = cx + Math.cos(a) * outerRx * starMod;
    const pyOut = cy + Math.sin(a) * outerRy * starMod;
    if (i > 0) {
      drawThickLine(mask, w, h, prevX, prevY, pxOut, pyOut, 1.55 * s, 1.55 * s);
    }
    prevX = pxOut;
    prevY = pyOut;
  }
  // Ornate sculpted cardinal astrolabe finials tucked cleanly inside the 4 main star peaks
  drawThickLine(mask, w, h, cx, cy - outerRy * 0.96, cx, cy - outerRy * 0.80, 1.6 * s, 0.8 * s);
  drawThickLine(mask, w, h, cx, cy + outerRy * 0.96, cx, cy + outerRy * 0.80, 1.6 * s, 0.8 * s);
  drawThickLine(mask, w, h, cx - outerRx * 0.97, cy, cx - outerRx * 0.84, cy, 1.6 * s, 0.8 * s);
  drawThickLine(mask, w, h, cx + outerRx * 0.97, cy, cx + outerRx * 0.84, cy, 1.6 * s, 0.8 * s);

  // LAYER 1 (Immediate Center Discovery):
  // Sculpted Crescent Moon suspended above the Nest on a dotted starlight filament
  drawDottedLine(mask, w, h, cx, cy - 60 * s, cx, cy - 30 * s, 3.2 * s);
  drawThickBezier(
    mask, w, h,
    cx + 4 * s, cy - 29 * s,
    cx - 12 * s, cy - 28 * s,
    cx - 12 * s, cy - 11 * s,
    cx + 5 * s, cy - 12 * s,
    1.8 * s, 1.0 * s
  );
  drawBezier(mask, w, h, cx + 4 * s, cy - 29 * s, cx - 4 * s, cy - 24 * s, cx - 4 * s, cy - 16 * s, cx + 5 * s, cy - 12 * s, false);

  // Sculpted 4-point Navigator Compass Star right below the Nest
  drawThickLine(mask, w, h, cx, cy + 16 * s, cx, cy + 34 * s, 0.8 * s, 0.8 * s);
  drawThickLine(mask, w, h, cx - 9 * s, cy + 25 * s, cx + 9 * s, cy + 25 * s, 0.8 * s, 0.8 * s);
  drawThickDisk(mask, w, h, cx, cy + 25 * s, 2.3 * s);
  drawCrispLine(mask, w, h, cx - 5 * s, cy + 20 * s, cx + 5 * s, cy + 30 * s);
  drawCrispLine(mask, w, h, cx + 5 * s, cy + 20 * s, cx - 5 * s, cy + 30 * s);

  // LAYER 2 (Inner Sculpted Astrolabe Arcs — wide open passages on all 4 quadrants!):
  drawThickBezier(mask, w, h, cx + 44 * s, cy - 26 * s, cx + 58 * s, cy - 8 * s, cx + 58 * s, cy + 8 * s, cx + 44 * s, cy + 26 * s, 1.6 * s, 1.6 * s);
  drawThickBezier(mask, w, h, cx - 44 * s, cy - 26 * s, cx - 58 * s, cy - 8 * s, cx - 58 * s, cy + 8 * s, cx - 44 * s, cy + 26 * s, 1.6 * s, 1.6 * s);
  drawArc(mask, w, h, cx, cy, 64 * s, 53 * s, 0.72, Math.PI - 0.72, false, 4.0 * s);
  drawArc(mask, w, h, cx, cy, 64 * s, 53 * s, Math.PI + 0.72, Math.PI * 2 - 0.72, false, 4.0 * s);

  // Sculpted Ringed Saturn Planet (upper-right sky) with double angled planetary rings!
  const sx = cx + 82 * s;
  const sy = cy - 42 * s;
  drawThickBezier(mask, w, h, sx - 11 * s, sy, sx - 11 * s, sy - 14 * s, sx + 11 * s, sy - 14 * s, sx + 11 * s, sy, 1.5 * s, 1.5 * s);
  drawThickBezier(mask, w, h, sx - 11 * s, sy, sx - 11 * s, sy + 14 * s, sx + 11 * s, sy + 14 * s, sx + 11 * s, sy, 1.2 * s, 1.2 * s);
  drawThickBezier(mask, w, h, sx - 25 * s, sy + 6 * s, sx - 12 * s, sy + 14 * s, sx + 14 * s, sy + 4 * s, sx + 25 * s, sy - 6 * s, 1.3 * s, 1.3 * s);
  drawBezier(mask, w, h, sx - 21 * s, sy + 3 * s, sx - 8 * s, sy - 7 * s, sx + 10 * s, sy - 9 * s, sx + 22 * s, sy - 4 * s, false);

  // Twin Mini Spiral Nebula Arm (lower-left sky)
  drawThickBezier(mask, w, h, cx - 72 * s, cy - 48 * s, cx - 102 * s, cy - 72 * s, cx - 138 * s, cy - 58 * s, cx - 146 * s, cy - 28 * s, 1.9 * s, 0.8 * s);
  drawDottedLine(mask, w, h, cx - 146 * s, cy - 24 * s, cx - 140 * s, cy - 6 * s, 3.8 * s);

  // LAYER 3 (Epic Outer Sculpted Reveal — Giant Cosmic Whale arcing through the Galaxy!):
  // Thick sculpted upper dorsal ridge sweeping across the upper heavens
  drawThickBezier(
    mask, w, h,
    cx + 140 * s, cy - 12 * s,
    cx + 132 * s, cy - 86 * s,
    cx + 16 * s, cy - 112 * s,
    cx - 90 * s, cy - 62 * s,
    2.4 * s, 1.6 * s
  );
  // Secondary dorsal starlight crest along whale's back
  drawBezier(
    mask, w, h,
    cx + 124 * s, cy - 18 * s,
    cx + 114 * s, cy - 74 * s,
    cx + 14 * s, cy - 96 * s,
    cx - 76 * s, cy - 56 * s,
    false
  );
  // Sculpted tail peduncle sweeping cleanly into left-bottom flukes (open passage at upper-left!)
  drawThickBezier(
    mask, w, h,
    cx - 108 * s, cy - 40 * s,
    cx - 138 * s, cy - 14 * s,
    cx - 138 * s, cy + 20 * s,
    cx - 114 * s, cy + 50 * s,
    1.8 * s, 2.2 * s
  );
  // Sculpted winged whale tail flukes (thick outer leading edges + delicate fin veins!)
  drawThickBezier(
    mask, w, h,
    cx - 114 * s, cy + 50 * s,
    cx - 148 * s, cy + 48 * s,
    cx - 166 * s, cy + 70 * s,
    cx - 140 * s, cy + 86 * s,
    2.0 * s, 1.1 * s
  );
  drawThickBezier(
    mask, w, h,
    cx - 140 * s, cy + 86 * s,
    cx - 120 * s, cy + 74 * s,
    cx - 106 * s, cy + 68 * s,
    cx - 96 * s, cy + 66 * s,
    1.2 * s, 1.6 * s
  );
  drawThickBezier(
    mask, w, h,
    cx - 96 * s, cy + 66 * s,
    cx - 90 * s, cy + 86 * s,
    cx - 70 * s, cy + 94 * s,
    cx - 56 * s, cy + 80 * s,
    1.6 * s, 1.1 * s
  );
  drawThickBezier(
    mask, w, h,
    cx - 56 * s, cy + 80 * s,
    cx - 74 * s, cy + 64 * s,
    cx - 84 * s, cy + 50 * s,
    cx - 88 * s, cy + 36 * s,
    1.2 * s, 1.8 * s
  );

  // Sculpted Whale lower jaw, brow & fluted belly pleats
  drawThickBezier(
    mask, w, h,
    cx + 142 * s, cy + 12 * s,
    cx + 122 * s, cy + 52 * s,
    cx + 78 * s, cy + 78 * s,
    cx + 38 * s, cy + 76 * s,
    2.2 * s, 1.5 * s
  );
  for (let i = 1; i <= 5; i++) {
    const t = i * 4.2 * s;
    drawBezier(
      mask, w, h,
      cx + (134 - t * 0.7) * s, cy + (14 + t * 0.52) * s,
      cx + (112 - t * 0.78) * s, cy + (38 + t * 0.62) * s,
      cx + (78 - t * 0.58) * s, cy + (58 + t * 0.42) * s,
      cx + (46 - t * 0.28) * s, cy + (62 + t * 0.24) * s,
      false
    );
  }
  // Sweeping sculpted pectoral fin below belly
  drawThickBezier(
    mask, w, h,
    cx + 24 * s, cy + 54 * s,
    cx + 18 * s, cy + 84 * s,
    cx - 4 * s, cy + 100 * s,
    cx - 24 * s, cy + 92 * s,
    1.9 * s, 1.1 * s
  );
  drawThickBezier(
    mask, w, h,
    cx - 24 * s, cy + 92 * s,
    cx - 8 * s, cy + 74 * s,
    cx + 2 * s, cy + 62 * s,
    cx + 4 * s, cy + 48 * s,
    1.1 * s, 1.6 * s
  );
  // Sculpted glowing whale eye + curved dotted stardust fountain spout!
  drawThickDisk(mask, w, h, cx + 116 * s, cy + 2 * s, 3.0 * s);
  drawArc(mask, w, h, cx + 116 * s, cy + 2 * s, 6 * s, 4.5 * s, 0, Math.PI * 2, false);
  drawDottedLine(mask, w, h, cx + 98 * s, cy - 68 * s, cx + 124 * s, cy - 94 * s, 3.6 * s);
  drawDottedLine(mask, w, h, cx + 98 * s, cy - 68 * s, cx + 76 * s, cy - 98 * s, 3.6 * s);

  // Outer celestial star clusters & tiny orbiting moon
  drawStar(mask, w, h, cx - 134 * s, cy - 70 * s, Math.round(5 * s));
  drawStar(mask, w, h, cx + 152 * s, cy - 54 * s, Math.round(5 * s));
  drawStar(mask, w, h, cx - 34 * s, cy - 82 * s, Math.round(4 * s));
  drawStar(mask, w, h, cx + 126 * s, cy + 68 * s, Math.round(5 * s));
  drawStar(mask, w, h, cx - 156 * s, cy + 12 * s, Math.round(4 * s));
  drawStar(mask, w, h, cx + 160 * s, cy + 26 * s, Math.round(4 * s));
  drawArc(mask, w, h, cx - 102 * s, cy + 92 * s, 6 * s, 6 * s, 0.4, Math.PI * 1.7, true);

  eraseCircle(mask, w, h, cx, cy, 11 * s);
  return mask;
}

/* =========================================================
   LEVEL 3: «Корона Колонии» — Солнечный Скарабей и Королевская Печать
   100% ORIGINAL insect-kingdom progressive masterpiece!
   Unfolds outward from center:
   1) Hanging royal crown & stylized colony ant emblem right by nest
   2) Open split-elytra sacred Scarab carapace framing the central chamber
   3) Sweeping stag-beetle mandibles cradling a radiant Solar Crown Orb + unfurled geometric wings + 6 articulated legs!
   4) Notched heraldic outer medallion
   ========================================================= */
function generateAntCrownArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 440, h / 280);

  // LAYER 4: Non-oval Royal Honeycomb Crown & Heraldic Shield outer silhouette!
  const hw = w * 0.455;
  const hh = h * 0.452;
  const crownPts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.14, cy - hh * 0.84],
    [cx + hw * 0.34, cy - hh * 0.96],
    [cx + hw * 0.48, cy - hh * 0.78],
    [cx + hw * 0.76, cy - hh * 0.82],
    [cx + hw * 0.94, cy - hh * 0.44],
    [cx + hw * 1.0, cy + hh * 0.04],
    [cx + hw * 0.90, cy + hh * 0.48],
    [cx + hw * 0.62, cy + hh * 0.80],
    [cx + hw * 0.24, cy + hh * 0.92],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.24, cy + hh * 0.92],
    [cx - hw * 0.62, cy + hh * 0.80],
    [cx - hw * 0.90, cy + hh * 0.48],
    [cx - hw * 1.0, cy + hh * 0.04],
    [cx - hw * 0.94, cy - hh * 0.44],
    [cx - hw * 0.76, cy - hh * 0.82],
    [cx - hw * 0.48, cy - hh * 0.78],
    [cx - hw * 0.34, cy - hh * 0.96],
    [cx - hw * 0.14, cy - hh * 0.84]
  ];
  drawWatertightFrame(mask, w, h, crownPts, 2.2 * s, true);
  // Sculpted royal honeycomb relief ribs tucked into upper corners
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.76, cy - hh * 0.82, cx + side * hw * 0.65, cy - hh * 0.62, 1.8 * s, 1.0 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.90, cy + hh * 0.48, cx + side * hw * 0.78, cy + hh * 0.40, 1.8 * s, 0.9 * s);
  }
  // Sculpted thick scarab carapace reinforcement
  drawMirrorThickBezier(mask, w, h, cx, 18 * s, cy - 58 * s, 62 * s, cy - 42 * s, 66 * s, cy + 40 * s, 24 * s, cy + 72 * s, 2.4 * s, 1.8 * s);
  drawMirrorThickBezier(mask, w, h, cx, 62 * s, cy - 44 * s, 108 * s, cy - 88 * s, 154 * s, cy - 64 * s, 162 * s, cy - 22 * s, 2.5 * s, 1.5 * s);

  // LAYER 1 (Immediate Center Discovery right next to nest!):
  // Dotted royal silk thread + ornate tiny crown above nest
  drawDottedLine(mask, w, h, cx, cy - 68 * s, cx, cy - 28 * s, 3.2 * s);
  drawPolyline(
    mask, w, h,
    [
      [cx - 11 * s, cy - 16 * s],
      [cx - 8 * s, cy - 27 * s],
      [cx, cy - 21 * s],
      [cx + 8 * s, cy - 27 * s],
      [cx + 11 * s, cy - 16 * s]
    ],
    true,
    true
  );

  // Crisp stylized pixel Ant Emblem right below nest!
  drawArc(mask, w, h, cx + 21 * s, cy + 28 * s, 6.5 * s, 5.5 * s, 0, Math.PI * 2, true);
  drawArc(mask, w, h, cx + 4 * s, cy + 28 * s, 7.5 * s, 4.8 * s, 0, Math.PI * 2, true);
  drawArc(mask, w, h, cx - 19 * s, cy + 28 * s, 13 * s, 8.5 * s, 0, Math.PI * 2, true);
  drawCrispLine(mask, w, h, cx - 24 * s, cy + 21 * s, cx - 24 * s, cy + 35 * s);
  drawCrispLine(mask, w, h, cx - 16 * s, cy + 20 * s, cx - 16 * s, cy + 36 * s);
  drawPolyline(mask, w, h, [[cx + 27 * s, cy + 25 * s], [cx + 34 * s, cy + 18 * s], [cx + 40 * s, cy + 20 * s]]);
  drawPolyline(mask, w, h, [[cx + 27 * s, cy + 31 * s], [cx + 34 * s, cy + 38 * s], [cx + 40 * s, cy + 36 * s]]);
  for (const [lx, kx, fx] of [[9, 15, 22], [4, 2, -2], [-4, -14, -24]]) {
    drawPolyline(mask, w, h, [[cx + lx * s, cy + 23 * s], [cx + kx * s, cy + 14 * s], [cx + fx * s, cy + 11 * s]]);
    drawPolyline(mask, w, h, [[cx + lx * s, cy + 33 * s], [cx + kx * s, cy + 42 * s], [cx + fx * s, cy + 45 * s]]);
  }

  // LAYER 2 (Inner Sacred Scarab Carapace — open top, bottom & sides!):
  drawMirrorBezier(
    mask, w, h, cx,
    18 * s, cy - 58 * s,
    62 * s, cy - 42 * s,
    66 * s, cy + 40 * s,
    24 * s, cy + 72 * s,
    true
  );
  // Subtle ribbed inner carapace filigree lines
  drawMirrorBezier(mask, w, h, cx, 44 * s, cy - 34 * s, 56 * s, cy - 10 * s, 56 * s, cy + 24 * s, 32 * s, cy + 56 * s);

  // LAYER 3A (Sweeping Horned Stag-Scarab Mandibles cradling a Radiant Solar Orb at top!):
  // Floating Solar Orb & rays above center
  drawArc(mask, w, h, cx, cy - 86 * s, 14 * s, 14 * s, 0, Math.PI * 2, true);
  drawArc(mask, w, h, cx, cy - 86 * s, 6 * s, 6 * s, 0, Math.PI * 2, false);
  // Giant curving antlered mandibles embracing the sun orb!
  drawMirrorBezier(
    mask, w, h, cx,
    24 * s, cy - 62 * s,
    46 * s, cy - 86 * s,
    40 * s, cy - 106 * s,
    22 * s, cy - 102 * s,
    true
  );
  drawMirrorBezier(
    mask, w, h, cx,
    36 * s, cy - 76 * s,
    54 * s, cy - 88 * s,
    56 * s, cy - 104 * s,
    44 * s, cy - 108 * s,
    false
  );

  // LAYER 3B (Epic Unfurled Ceremonial Scarab Wings & Articulated Royal Legs!):
  // Upper geometric armored wing cases (elytra raised outward!)
  drawMirrorBezier(
    mask, w, h, cx,
    62 * s, cy - 44 * s,
    108 * s, cy - 88 * s,
    154 * s, cy - 64 * s,
    162 * s, cy - 22 * s,
    true
  );
  drawMirrorBezier(
    mask, w, h, cx,
    162 * s, cy - 22 * s,
    144 * s, cy + 4 * s,
    102 * s, cy + 8 * s,
    72 * s, cy - 4 * s,
    true
  );
  // Translucent ribbed lower flight wings unfurling downward!
  drawMirrorBezier(
    mask, w, h, cx,
    72 * s, cy + 12 * s,
    132 * s, cy + 12 * s,
    152 * s, cy + 46 * s,
    114 * s, cy + 72 * s,
    true
  );
  drawMirrorBezier(
    mask, w, h, cx,
    114 * s, cy + 72 * s,
    88 * s, cy + 74 * s,
    68 * s, cy + 62 * s,
    56 * s, cy + 48 * s,
    true
  );
  // Crisp geometric wing vein struts (Egyptian-royal symmetry!)
  drawMirrorBezier(mask, w, h, cx, 78 * s, cy - 28 * s, 114 * s, cy - 52 * s, 136 * s, cy - 40 * s, 150 * s, cy - 22 * s);
  drawMirrorBezier(mask, w, h, cx, 78 * s, cy - 14 * s, 114 * s, cy - 22 * s, 132 * s, cy - 14 * s, 148 * s, cy - 10 * s);
  drawMirrorBezier(mask, w, h, cx, 76 * s, cy + 26 * s, 108 * s, cy + 32 * s, 126 * s, cy + 44 * s, 122 * s, cy + 58 * s);

  // Articulated Scarab forelegs & hindlegs reaching gracefully out
  drawPolyline(mask, w, h, [[cx - 52 * s, cy - 54 * s], [cx - 76 * s, cy - 86 * s], [cx - 102 * s, cy - 84 * s]], false, true);
  drawPolyline(mask, w, h, [[cx + 52 * s, cy - 54 * s], [cx + 76 * s, cy - 86 * s], [cx + 102 * s, cy - 84 * s]], false, true);
  drawPolyline(mask, w, h, [[cx - 48 * s, cy + 56 * s], [cx - 72 * s, cy + 88 * s], [cx - 96 * s, cy + 92 * s]], false, true);
  drawPolyline(mask, w, h, [[cx + 48 * s, cy + 56 * s], [cx + 72 * s, cy + 88 * s], [cx + 96 * s, cy + 92 * s]], false, true);

  // Hanging dotted incense chains & stars
  drawDottedLine(mask, w, h, cx - 24 * s, cy + 78 * s, cx - 24 * s, cy + 104 * s, 3.6 * s);
  drawDottedLine(mask, w, h, cx + 24 * s, cy + 78 * s, cx + 24 * s, cy + 104 * s, 3.6 * s);
  drawStar(mask, w, h, cx - 120 * s, cy - 80 * s, 4);
  drawStar(mask, w, h, cx + 120 * s, cy - 80 * s, 4);
  drawStar(mask, w, h, cx - 144 * s, cy + 62 * s, 3);
  drawStar(mask, w, h, cx + 144 * s, cy + 62 * s, 3);

  eraseCircle(mask, w, h, cx, cy, 11 * s);
  return mask;
}

/* =========================================================
   LEVEL 4: «Лунный Храм» — Полуночная Сова и Песочные Часы
   Unfolds outward from center:
   1) Falling dotted stream of glowing sand right through center into a crescent eye
   2) Delicate glass Hourglass curves with wide open arches
   3) Majestic Midnight Owl with layered sweeping feathered wings, sharp eyes & ear tufts
   4) Mystical arched lunar medallion with hanging starlight charms
   ========================================================= */
function generateMoonTempleArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 440, h / 280);

  // LAYER 4: Non-oval Pointed Gothic Moon-Temple Arch with stepped stone foundation!
  const hw = w * 0.452;
  const hh = h * 0.455;
  const templePts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.24, cy - hh * 0.88],
    [cx + hw * 0.50, cy - hh * 0.70],
    [cx + hw * 0.72, cy - hh * 0.44],
    [cx + hw * 0.86, cy - hh * 0.44],
    [cx + hw * 0.86, cy - hh * 0.26],
    [cx + hw * 0.96, cy - hh * 0.14],
    [cx + hw * 0.96, cy + hh * 0.54],
    [cx + hw * 1.0, cy + hh * 0.64],
    [cx + hw * 1.0, cy + hh * 0.86],
    [cx + hw * 0.88, cy + hh * 0.96],
    [cx - hw * 0.88, cy + hh * 0.96],
    [cx - hw * 1.0, cy + hh * 0.86],
    [cx - hw * 1.0, cy + hh * 0.64],
    [cx - hw * 0.96, cy + hh * 0.54],
    [cx - hw * 0.96, cy - hh * 0.14],
    [cx - hw * 0.86, cy - hh * 0.26],
    [cx - hw * 0.86, cy - hh * 0.44],
    [cx - hw * 0.72, cy - hh * 0.44],
    [cx - hw * 0.50, cy - hh * 0.70],
    [cx - hw * 0.24, cy - hh * 0.88]
  ];
  drawWatertightFrame(mask, w, h, templePts, 2.3 * s, true);
  // Sculpted stone temple pilasters along left & right walls + relief buttresses
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.88, cy - hh * 0.08, cx + side * hw * 0.88, cy + hh * 0.52, 2.2 * s, 2.6 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.80, cy + hh * 0.78, cx + side * hw * 0.94, cy + hh * 0.78, 2.2 * s, 2.2 * s);
  }
  // Sculptural owl wing leading ridge & hourglass thickening
  drawMirrorThickBezier(mask, w, h, cx, 42 * s, cy - 56 * s, 92 * s, cy - 84 * s, 144 * s, cy - 62 * s, 164 * s, cy - 16 * s, 2.6 * s, 1.4 * s);

  // LAYER 1 (Immediate Center Discovery):
  // Dotted sand stream pouring from top bulb down to a crescent pool right below nest!
  drawDottedLine(mask, w, h, cx, cy - 52 * s, cx, cy - 16 * s, 3.2 * s);
  drawDottedLine(mask, w, h, cx, cy + 15 * s, cx, cy + 44 * s, 3.2 * s);
  // Crisp miniature crescent below center
  drawArc(mask, w, h, cx, cy + 46 * s, 12 * s, 8 * s, 0.25, Math.PI - 0.25, true);
  drawArc(mask, w, h, cx, cy + 42 * s, 10 * s, 6 * s, 0.4, Math.PI - 0.4, false);

  // LAYER 2 (Inner Hourglass / Owl Chest — open gateways on sides & bottom!):
  drawMirrorBezier(
    mask, w, h, cx,
    28 * s, cy - 58 * s,
    30 * s, cy - 26 * s,
    14 * s, cy - 12 * s,
    14 * s, cy - 2 * s,
    true
  );
  drawMirrorBezier(
    mask, w, h, cx,
    14 * s, cy + 6 * s,
    14 * s, cy + 18 * s,
    34 * s, cy + 32 * s,
    32 * s, cy + 60 * s,
    true
  );
  // Top & bottom hourglass rims (split cleanly with open central gateways + owl talons!)
  drawCrispLine(mask, w, h, cx - 32 * s, cy - 58 * s, cx - 10 * s, cy - 58 * s, true);
  drawCrispLine(mask, w, h, cx + 10 * s, cy - 58 * s, cx + 32 * s, cy - 58 * s, true);
  drawCrispLine(mask, w, h, cx - 34 * s, cy + 60 * s, cx - 12 * s, cy + 60 * s, true);
  drawCrispLine(mask, w, h, cx + 12 * s, cy + 60 * s, cx + 34 * s, cy + 60 * s, true);
  // Delicate curled owl talons gripping the hourglass base
  for (const dir of [-1, 1]) {
    drawPolyline(mask, w, h, [[cx + dir * 24 * s, cy + 56 * s], [cx + dir * 20 * s, cy + 64 * s], [cx + dir * 16 * s, cy + 60 * s]]);
    drawPolyline(mask, w, h, [[cx + dir * 32 * s, cy + 56 * s], [cx + dir * 28 * s, cy + 65 * s], [cx + dir * 24 * s, cy + 61 * s]]);
  }

  // LAYER 3 (Epic Outer Reveal — Majestic Spread-Winged Midnight Owl!):
  // Owl head crest & sharp feathery ear tufts above the hourglass!
  drawMirrorBezier(
    mask, w, h, cx,
    0, cy - 86 * s,
    18 * s, cy - 86 * s,
    30 * s, cy - 94 * s,
    40 * s, cy - 102 * s, // ear tuft tip!
    true
  );
  drawMirrorBezier(
    mask, w, h, cx,
    40 * s, cy - 102 * s,
    42 * s, cy - 84 * s,
    42 * s, cy - 72 * s,
    36 * s, cy - 64 * s,
    true
  );
  // Expressive circular owl eyes + sharp hooked beak!
  for (const dir of [-1, 1]) {
    drawArc(mask, w, h, cx + dir * 18 * s, cy - 74 * s, 8 * s, 8 * s, 0, Math.PI * 2, true);
    drawArc(mask, w, h, cx + dir * 18 * s, cy - 74 * s, 3 * s, 3 * s, 0, Math.PI * 2, false);
  }
  drawPolyline(
    mask, w, h,
    [
      [cx - 4 * s, cy - 68 * s],
      [cx, cy - 60 * s],
      [cx + 4 * s, cy - 68 * s]
    ],
    false,
    true
  );

  // Sweeping layered outstretched owl wings (3 tiers of crisp scalloped feathers!)
  drawMirrorBezier(
    mask, w, h, cx,
    42 * s, cy - 56 * s,
    92 * s, cy - 84 * s,
    144 * s, cy - 62 * s,
    164 * s, cy - 16 * s,
    true
  );
  // Primary flight feather tips cascading gracefully inward
  const featherTips: [number, number, number, number][] = [
    [164, -16, 140, 8],
    [146, 2, 120, 26],
    [126, 20, 98, 42],
    [104, 38, 76, 54],
    [82, 50, 54, 62]
  ];
  for (const [x0, y0, x1, y1] of featherTips) {
    drawMirrorBezier(
      mask, w, h, cx,
      x0 * s, cy + y0 * s,
      (x0 + 2) * s, cy + (y0 + 18) * s,
      (x1 + 8) * s, cy + (y1 + 6) * s,
      x1 * s, cy + y1 * s,
      true
    );
  }
  // Inner covert feather arcs
  drawMirrorBezier(mask, w, h, cx, 50 * s, cy - 38 * s, 96 * s, cy - 52 * s, 126 * s, cy - 32 * s, 140 * s, cy - 10 * s);
  drawMirrorBezier(mask, w, h, cx, 48 * s, cy - 18 * s, 86 * s, cy - 26 * s, 110 * s, cy - 8 * s, 120 * s, cy + 12 * s);

  // Tail feathers fanning gracefully beneath the hourglass
  for (const tx of [-22, -11, 0, 11, 22]) {
    drawCrispLine(mask, w, h, cx + tx * 0.7 * s, cy + 68 * s, cx + tx * 1.3 * s, cy + 94 * s, tx === 0);
  }
  drawArc(mask, w, h, cx, cy + 72 * s, 32 * s, 26 * s, 0.35, Math.PI - 0.35, true);

  // Hanging dotted starlight charms from both wingtips!
  drawDottedLine(mask, w, h, cx - 144 * s, cy + 16 * s, cx - 144 * s, cy + 56 * s, 4 * s);
  drawDottedLine(mask, w, h, cx + 144 * s, cy + 16 * s, cx + 144 * s, cy + 56 * s, 4 * s);
  drawStar(mask, w, h, cx - 144 * s, cy + 62 * s, 4);
  drawStar(mask, w, h, cx + 144 * s, cy + 62 * s, 4);
  drawStar(mask, w, h, cx - 98 * s, cy - 84 * s, 3);
  drawStar(mask, w, h, cx + 98 * s, cy - 84 * s, 3);

  eraseCircle(mask, w, h, cx, cy, 11 * s);
  return mask;
}

/* =========================================================
   LEVEL 5: «Древо Жизни» — Храм Мирового Древа и Ладони Защиты
   Unfolds outward from center:
   1) Glowing sprouting seed & tiny floating leaf right beside nest
   2) Hollow ancient trunk heart with wide arched root & bough openings
   3) Two graceful sculpted cupped Hands cradling the tree + sprawling fractal boughs, hanging lanterns & twin birds!
   4) Sacred circular medallion with twin sun & moon crests
   ========================================================= */
function generateTreeArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 440, h / 280);

  // LAYER 4: Non-oval Organic Leafy Canopy Crown + Sprawling Subterranean Root Cavern silhouette!
  const hw = w * 0.456;
  const hh = h * 0.455;
  const treePts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.22, cy - hh * 0.90],
    [cx + hw * 0.44, cy - hh * 0.96],
    [cx + hw * 0.66, cy - hh * 0.78],
    [cx + hw * 0.86, cy - hh * 0.66],
    [cx + hw * 0.96, cy - hh * 0.36],
    [cx + hw * 0.84, cy - hh * 0.06],
    [cx + hw * 0.94, cy + hh * 0.26],
    [cx + hw * 0.98, cy + hh * 0.60],
    [cx + hw * 0.80, cy + hh * 0.88],
    [cx + hw * 0.52, cy + hh * 0.98],
    [cx + hw * 0.24, cy + hh * 0.88],
    [cx, cy + hh * 0.98],
    [cx - hw * 0.24, cy + hh * 0.88],
    [cx - hw * 0.52, cy + hh * 0.98],
    [cx - hw * 0.80, cy + hh * 0.88],
    [cx - hw * 0.98, cy + hh * 0.60],
    [cx - hw * 0.94, cy + hh * 0.26],
    [cx - hw * 0.84, cy - hh * 0.06],
    [cx - hw * 0.96, cy - hh * 0.36],
    [cx - hw * 0.86, cy - hh * 0.66],
    [cx - hw * 0.66, cy - hh * 0.78],
    [cx - hw * 0.44, cy - hh * 0.96],
    [cx - hw * 0.22, cy - hh * 0.90]
  ];
  drawWatertightFrame(mask, w, h, treePts, 2.3 * s, true);
  // Sculpted thick gnarled bark & cradled palm relief!
  drawMirrorThickBezier(mask, w, h, cx, 18 * s, cy - 28 * s, 24 * s, cy + 4 * s, 26 * s, cy + 38 * s, 44 * s, cy + 64 * s, 2.8 * s, 2.2 * s);
  drawMirrorThickBezier(mask, w, h, cx, 144 * s, cy + 20 * s, 136 * s, cy + 70 * s, 84 * s, cy + 96 * s, 24 * s, cy + 96 * s, 2.6 * s, 2.0 * s);

  // LAYER 1 (Immediate Center Discovery):
  // Delicate glowing seed & twin curled sprout leaves right beside the nest!
  drawDottedLine(mask, w, h, cx, cy - 38 * s, cx, cy - 16 * s, 3.2 * s);
  drawBezier(mask, w, h, cx, cy + 14 * s, cx - 14 * s, cy + 10 * s, cx - 18 * s, cy + 24 * s, cx - 4 * s, cy + 28 * s, true);
  drawBezier(mask, w, h, cx, cy + 14 * s, cx + 14 * s, cy + 10 * s, cx + 18 * s, cy + 24 * s, cx + 4 * s, cy + 28 * s, true);
  drawCrispLine(mask, w, h, cx, cy + 14 * s, cx, cy + 36 * s, true);

  // LAYER 2 (Ancient Gnarled Trunk — wide open center hollow & canopy arch!):
  drawMirrorBezier(
    mask, w, h, cx,
    18 * s, cy - 28 * s,
    24 * s, cy + 4 * s,
    26 * s, cy + 38 * s,
    44 * s, cy + 64 * s,
    true
  );
  // Subtle curved bark grain lines
  drawMirrorBezier(mask, w, h, cx, 13 * s, cy - 16 * s, 17 * s, cy + 8 * s, 19 * s, cy + 34 * s, 30 * s, cy + 54 * s);

  // LAYER 3A (Sweeping Fractal Canopy of Boughs curving overhead!):
  const branch = (x: number, y: number, len: number, angle: number, depth: number) => {
    if (depth <= 0) return;
    const nx = x + Math.cos(angle) * len;
    const ny = y + Math.sin(angle) * len;
    drawCrispLine(mask, w, h, x, y, nx, ny, depth >= 3);
    branch(nx, ny, len * 0.72, angle - 0.44, depth - 1);
    branch(nx, ny, len * 0.72, angle + 0.44, depth - 1);
  };
  // Left & right main bough crowns springing from the trunk top (leaving center wide open!)
  branch(cx - 18 * s, cy - 28 * s, 36 * s, -Math.PI * 0.72, 4);
  branch(cx + 18 * s, cy - 28 * s, 36 * s, -Math.PI * 0.28, 4);
  branch(cx, cy - 42 * s, 26 * s, -Math.PI * 0.5, 3);

  // Hanging dotted lantern-fruits beneath the sweeping boughs!
  for (const [lx, ly0, ly1] of [[-86, -42, -8], [-124, -22, 12], [86, -42, -8], [124, -22, 12]]) {
    drawDottedLine(mask, w, h, cx + lx * s, cy + ly0 * s, cx + lx * s, cy + ly1 * s, 3.6 * s);
    drawArc(mask, w, h, cx + lx * s, cy + (ly1 + 5) * s, 4.5 * s, 5.5 * s, 0, Math.PI * 2, true);
  }

  // LAYER 3B (Epic Outer Reveal — Two Graceful Cupped Hands cradling the World-Tree from below!):
  // Outer sweeping palm & wrist curve
  drawMirrorBezier(
    mask, w, h, cx,
    144 * s, cy + 20 * s,
    136 * s, cy + 70 * s,
    84 * s, cy + 96 * s,
    24 * s, cy + 96 * s,
    true
  );
  // Sculpted graceful finger tips curling around the canopy flanks (3 cascading fingers!)
  drawMirrorBezier(mask, w, h, cx, 144 * s, cy + 20 * s, 152 * s, cy + 4 * s, 142 * s, cy - 4 * s, 134 * s, cy + 8 * s, true);
  drawMirrorBezier(mask, w, h, cx, 134 * s, cy + 8 * s, 132 * s, cy - 2 * s, 122 * s, cy + 2 * s, 120 * s, cy + 18 * s, true);
  drawMirrorBezier(mask, w, h, cx, 120 * s, cy + 18 * s, 114 * s, cy + 32 * s, 108 * s, cy + 44 * s, 98 * s, cy + 54 * s, true);
  // Inner thumb & palm cradle curve
  drawMirrorBezier(
    mask, w, h, cx,
    98 * s, cy + 54 * s,
    82 * s, cy + 70 * s,
    58 * s, cy + 78 * s,
    26 * s, cy + 78 * s,
    true
  );
  // Tiny floating forest fireflies around canopy
  drawStar(mask, w, h, cx - 64 * s, cy - 78 * s, 3);
  drawStar(mask, w, h, cx + 64 * s, cy - 78 * s, 3);
  drawStar(mask, w, h, cx - 106 * s, cy - 58 * s, 3);
  drawStar(mask, w, h, cx + 106 * s, cy - 58 * s, 3);

  // Flowing roots descending softly into the cupped palms
  drawMirrorBezier(mask, w, h, cx, 44 * s, cy + 64 * s, 68 * s, cy + 64 * s, 88 * s, cy + 54 * s, 98 * s, cy + 44 * s);
  drawMirrorBezier(mask, w, h, cx, 26 * s, cy + 60 * s, 42 * s, cy + 72 * s, 58 * s, cy + 76 * s, 74 * s, cy + 72 * s);

  // Twin tiny celestial emblems: Sun on left, Crescent Moon on right
  drawArc(mask, w, h, cx - 144 * s, cy - 52 * s, 8 * s, 8 * s, 0, Math.PI * 2, true);
  drawStar(mask, w, h, cx - 144 * s, cy - 52 * s, 13);
  drawArc(mask, w, h, cx + 144 * s, cy - 52 * s, 9 * s, 9 * s, 0.4, Math.PI * 1.6, true);
  drawArc(mask, w, h, cx + 148 * s, cy - 54 * s, 7.5 * s, 7.5 * s, 0.65, Math.PI * 1.4, false);

  eraseCircle(mask, w, h, cx, cy, 11 * s);
  return mask;
}

/* =========================================================
   LEVEL 6 (HARD): «Хрустальная Гидра» — Трёхглавый Ледяной Дракон
   Unfolds outward from center:
   1) Floating faceted frost-crystal heart & suspended icicle droplets around nest
   2) Ornate sculpted crystalline chalice & three graceful open serpentine necks
   3) Three horned Dragon-Hydra heads exhaling dotted frost-star breath + fractal crystal antlers!
   4) Grand sapphire notched medallion with twin snowflake crests
   ========================================================= */
function generateHydraArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 480, h / 300);

  // LAYER 4: Non-oval Jagged Glacial Crystal Crown & 16-Point Ice-Spire Citadel Silhouette!
  const hw = w * 0.456;
  const hh = h * 0.452;
  const glacierPts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.14, cy - hh * 0.84],
    [cx + hw * 0.34, cy - hh * 0.98],
    [cx + hw * 0.50, cy - hh * 0.78],
    [cx + hw * 0.76, cy - hh * 0.90],
    [cx + hw * 0.88, cy - hh * 0.54],
    [cx + hw * 1.0, cy - hh * 0.20],
    [cx + hw * 0.90, cy + hh * 0.14],
    [cx + hw * 0.96, cy + hh * 0.48],
    [cx + hw * 0.72, cy + hh * 0.82],
    [cx + hw * 0.38, cy + hh * 0.94],
    [cx + hw * 0.16, cy + hh * 0.84],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.16, cy + hh * 0.84],
    [cx - hw * 0.38, cy + hh * 0.94],
    [cx - hw * 0.72, cy + hh * 0.82],
    [cx - hw * 0.96, cy + hh * 0.48],
    [cx - hw * 0.90, cy + hh * 0.14],
    [cx - hw * 1.0, cy - hh * 0.20],
    [cx - hw * 0.88, cy - hh * 0.54],
    [cx - hw * 0.76, cy - hh * 0.90],
    [cx - hw * 0.50, cy - hh * 0.78],
    [cx - hw * 0.34, cy - hh * 0.98],
    [cx - hw * 0.14, cy - hh * 0.84]
  ];
  drawWatertightFrame(mask, w, h, glacierPts, 2.4 * s, true);
  // Sculpted hanging glacial icicle teeth inside the outer crown
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.76, cy - hh * 0.88, cx + side * hw * 0.68, cy - hh * 0.70, 2.0 * s, 0.8 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.72, cy + hh * 0.80, cx + side * hw * 0.64, cy + hh * 0.64, 2.0 * s, 0.8 * s);
  }

  // LAYER 1 (Immediate Center Discovery — Sculpted Faceted Frost Heart & Droplets!):
  drawDottedLine(mask, w, h, cx, cy - 36 * s, cx, cy - 16 * s, 3.8 * s);
  drawThickLine(mask, w, h, cx, cy + 16 * s, cx + 13 * s, cy + 28 * s, 1.8 * s, 1.4 * s);
  drawThickLine(mask, w, h, cx + 13 * s, cy + 28 * s, cx, cy + 42 * s, 1.4 * s, 1.8 * s);
  drawThickLine(mask, w, h, cx, cy + 42 * s, cx - 13 * s, cy + 28 * s, 1.8 * s, 1.4 * s);
  drawThickLine(mask, w, h, cx - 13 * s, cy + 28 * s, cx, cy + 16 * s, 1.4 * s, 1.8 * s);
  drawThickDisk(mask, w, h, cx, cy + 28 * s, 2.6 * s);

  // LAYER 2 (Wide Open Glacial Body Crest & Coiled Tail Plume below!):
  drawMirrorThickBezier(
    mask, w, h, cx,
    26 * s, cy + 16 * s,
    44 * s, cy + 40 * s,
    42 * s, cy + 68 * s,
    20 * s, cy + 88 * s,
    2.4 * s, 1.6 * s
  );
  // Decorative layered ice-scale ribs on lower torso
  for (let k = 0; k < 3; k++) {
    const ry = cy + (50 + k * 12) * s;
    const rx = (26 - k * 4) * s;
    drawArc(mask, w, h, cx, ry, rx, 7 * s, 0.25, Math.PI - 0.25, false);
  }
  // Sweeping bifurcated sculpted crystalline tail fins below
  drawMirrorThickBezier(mask, w, h, cx, 20 * s, cy + 88 * s, 44 * s, cy + 96 * s, 70 * s, cy + 92 * s, 86 * s, cy + 78 * s, 2.0 * s, 1.2 * s);
  drawMirrorBezier(mask, w, h, cx, 86 * s, cy + 78 * s, 70 * s, cy + 74 * s, 56 * s, cy + 76 * s, 44 * s, cy + 68 * s);

  // LAYER 3A (Three Sculpted Open Serpentine Dragon-Hydra Necks & Horned Heads!):
  // Center Crown Neck
  drawMirrorThickBezier(mask, w, h, cx, 16 * s, cy - 22 * s, 13 * s, cy - 42 * s, 14 * s, cy - 58 * s, 10 * s, cy - 72 * s, 2.0 * s, 1.5 * s);
  // Central Dragon Head (bold sculpted diamond snout, swept horns & glowing crest!)
  drawMirrorThickBezier(mask, w, h, cx, 10 * s, cy - 72 * s, 20 * s, cy - 82 * s, 16 * s, cy - 98 * s, 0, cy - 106 * s, 2.2 * s, 1.6 * s);
  // Central sweeping sculpted ice horns
  drawMirrorThickBezier(mask, w, h, cx, 15 * s, cy - 88 * s, 28 * s, cy - 100 * s, 34 * s, cy - 108 * s, 42 * s, cy - 106 * s, 1.8 * s, 0.9 * s);
  drawMirrorThickBezier(mask, w, h, cx, 10 * s, cy - 94 * s, 16 * s, cy - 105 * s, 18 * s, cy - 112 * s, 22 * s, cy - 114 * s, 1.4 * s, 0.8 * s);
  drawThickDisk(mask, w, h, cx - 6 * s, cy - 86 * s, 2.2 * s);
  drawThickDisk(mask, w, h, cx + 6 * s, cy - 86 * s, 2.2 * s);

  // Left & Right Sinuous Sculpted Hydra Necks sweeping majestically outward!
  drawMirrorThickBezier(
    mask, w, h, cx,
    32 * s, cy + 12 * s,
    68 * s, cy + 4 * s,
    94 * s, cy - 20 * s,
    100 * s, cy - 50 * s,
    2.5 * s, 1.8 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    28 * s, cy - 12 * s,
    54 * s, cy - 16 * s,
    74 * s, cy - 34 * s,
    82 * s, cy - 56 * s,
    2.2 * s, 1.6 * s
  );
  // Side Hydra Heads (open snarling jaws, glowing eyes & crystal horns!)
  drawMirrorThickBezier(mask, w, h, cx, 100 * s, cy - 50 * s, 116 * s, cy - 60 * s, 128 * s, cy - 58 * s, 136 * s, cy - 46 * s, 2.2 * s, 1.3 * s);
  drawMirrorThickBezier(mask, w, h, cx, 82 * s, cy - 56 * s, 96 * s, cy - 72 * s, 116 * s, cy - 76 * s, 132 * s, cy - 66 * s, 2.2 * s, 1.3 * s);
  drawThickDisk(mask, w, h, cx - 110 * s, cy - 62 * s, 2.4 * s);
  drawThickDisk(mask, w, h, cx + 110 * s, cy - 62 * s, 2.4 * s);
  // Lower jaw & frost fangs
  drawMirrorBezier(mask, w, h, cx, 104 * s, cy - 46 * s, 116 * s, cy - 42 * s, 124 * s, cy - 38 * s, 128 * s, cy - 32 * s);
  // Swept horns on flanking heads
  drawMirrorThickBezier(mask, w, h, cx, 92 * s, cy - 68 * s, 88 * s, cy - 86 * s, 82 * s, cy - 96 * s, 72 * s, cy - 102 * s, 1.9 * s, 0.9 * s);
  drawMirrorThickBezier(mask, w, h, cx, 104 * s, cy - 72 * s, 110 * s, cy - 90 * s, 118 * s, cy - 98 * s, 128 * s, cy - 98 * s, 1.6 * s, 0.8 * s);
  // Dotted crystalline ice-breath arcing outward from flanking jaws
  drawDottedLine(mask, w, h, cx - 136 * s, cy - 52 * s, cx - 172 * s, cy - 32 * s, 4.4 * s);
  drawDottedLine(mask, w, h, cx + 136 * s, cy - 52 * s, cx + 172 * s, cy - 32 * s, 4.4 * s);
  drawDottedLine(mask, w, h, cx - 134 * s, cy - 42 * s, cx - 166 * s, cy - 14 * s, 4.6 * s);
  drawDottedLine(mask, w, h, cx + 134 * s, cy - 42 * s, cx + 166 * s, cy - 14 * s, 4.6 * s);

  // LAYER 3B (Epic Outer Sculpted Glacial Crystal Wing-Spikes & Twin Snowflake Sigils!):
  drawMirrorThickBezier(mask, w, h, cx, 58 * s, cy + 26 * s, 106 * s, cy + 14 * s, 148 * s, cy + 16 * s, 174 * s, cy + 4 * s, 2.6 * s, 1.3 * s);
  drawMirrorThickBezier(mask, w, h, cx, 54 * s, cy + 44 * s, 98 * s, cy + 38 * s, 136 * s, cy + 44 * s, 158 * s, cy + 34 * s, 2.2 * s, 1.2 * s);
  drawMirrorThickBezier(mask, w, h, cx, 48 * s, cy + 62 * s, 86 * s, cy + 60 * s, 114 * s, cy + 68 * s, 132 * s, cy + 62 * s, 1.8 * s, 1.0 * s);

  // Twin geometric 6-ray Snowflakes flanking the flanks
  for (const side of [-1, 1]) {
    const sx = cx + side * 156 * s;
    const sy = cy - 62 * s;
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      drawThickLine(mask, w, h, sx - Math.cos(ang) * 11 * s, sy - Math.sin(ang) * 11 * s, sx + Math.cos(ang) * 11 * s, sy + Math.sin(ang) * 11 * s, 1.0 * s, 1.0 * s);
    }
    drawThickDisk(mask, w, h, sx, sy, 2.4 * s);
    drawStar(mask, w, h, cx + side * 164 * s, cy + 64 * s, 4);
    drawStar(mask, w, h, cx + side * 56 * s, cy - 92 * s, 3);
  }

  eraseCircle(mask, w, h, cx, cy, 13 * s);
  return mask;
}

/* =========================================================
   LEVEL 7 (HARD): «Пепельный Феникс» — Восставшая Птица Пламени
   Unfolds outward from center:
   1) Glowing suspended cinder-egg & rising ember sparks right beside the nest
   2) Regal sculpted phoenix breast-crest & soaring sweeping tail-plumes below
   3) Magnificent wide layered feathered wings + crowned firebird head + radiant solar halo!
   4) Grand volcanic caldera medallion with twin flame sigils
   ========================================================= */
function generatePhoenixArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 500, h / 320);

  // LAYER 4: Non-oval Jagged Flame-Winged Phoenix Crest / Obsidian Blaze Diamond!
  const hw = w * 0.46;
  const hh = h * 0.455;
  const flamePts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.14, cy - hh * 0.80],
    [cx + hw * 0.34, cy - hh * 0.96],
    [cx + hw * 0.50, cy - hh * 0.72],
    [cx + hw * 0.78, cy - hh * 0.84],
    [cx + hw * 0.88, cy - hh * 0.46],
    [cx + hw * 1.0, cy - hh * 0.18],
    [cx + hw * 0.90, cy + hh * 0.16],
    [cx + hw * 0.94, cy + hh * 0.46],
    [cx + hw * 0.68, cy + hh * 0.76],
    [cx + hw * 0.36, cy + hh * 0.86],
    [cx + hw * 0.16, cy + hh * 0.94],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.16, cy + hh * 0.94],
    [cx - hw * 0.36, cy + hh * 0.86],
    [cx - hw * 0.68, cy + hh * 0.76],
    [cx - hw * 0.94, cy + hh * 0.46],
    [cx - hw * 0.90, cy + hh * 0.16],
    [cx - hw * 1.0, cy - hh * 0.18],
    [cx - hw * 0.88, cy - hh * 0.46],
    [cx - hw * 0.78, cy - hh * 0.84],
    [cx - hw * 0.50, cy - hh * 0.72],
    [cx - hw * 0.34, cy - hh * 0.96],
    [cx - hw * 0.14, cy - hh * 0.80]
  ];
  drawWatertightFrame(mask, w, h, flamePts, 2.4 * s, true);
  // Sculpted thick blazing wing ridges & volcanic crest relief!
  drawMirrorThickBezier(mask, w, h, cx, 24 * s, cy - 16 * s, 76 * s, cy - 74 * s, 136 * s, cy - 90 * s, 180 * s, cy - 70 * s, 3.0 * s, 1.5 * s);
  drawMirrorThickBezier(mask, w, h, cx, 28 * s, cy - 4 * s, 74 * s, cy - 48 * s, 128 * s, cy - 62 * s, 168 * s, cy - 44 * s, 2.4 * s, 1.3 * s);

  // LAYER 1 (Immediate Center Discovery — Floating Ember Cinder & Rising Sparks!):
  drawDottedLine(mask, w, h, cx, cy - 38 * s, cx, cy - 16 * s, 3.2 * s);
  drawArc(mask, w, h, cx, cy + 24 * s, 9 * s, 12 * s, 0, Math.PI * 2, true);
  drawDottedLine(mask, w, h, cx, cy + 38 * s, cx, cy + 54 * s, 3.5 * s);
  drawStar(mask, w, h, cx - 18 * s, cy + 18 * s, 3);
  drawStar(mask, w, h, cx + 18 * s, cy + 18 * s, 3);

  // LAYER 2 (Sculpted Phoenix Neck, Regal Crested Head & Solar Halo above!):
  // Wide open chest shoulder arcs
  drawMirrorBezier(mask, w, h, cx, 16 * s, cy - 20 * s, 26 * s, cy - 2 * s, 24 * s, cy + 28 * s, 14 * s, cy + 48 * s, true);
  // Rising graceful neck up to proud crowned Phoenix Head
  drawMirrorBezier(mask, w, h, cx, 14 * s, cy - 24 * s, 12 * s, cy - 46 * s, 10 * s, cy - 64 * s, 6 * s, cy - 78 * s, true);
  // Phoenix head profile looking slightly right + fierce hooked beak + flowing crest plumes!
  drawBezier(mask, w, h, cx - 6 * s, cy - 78 * s, cx - 14 * s, cy - 90 * s, cx - 2 * s, cy - 102 * s, cx + 12 * s, cy - 94 * s, true);
  drawBezier(mask, w, h, cx + 12 * s, cy - 94 * s, cx + 22 * s, cy - 90 * s, cx + 24 * s, cy - 82 * s, cx + 14 * s, cy - 78 * s, true);
  drawCrispLine(mask, w, h, cx + 10 * s, cy - 84 * s, cx + 20 * s, cy - 84 * s);
  drawStar(mask, w, h, cx + 3 * s, cy - 89 * s, 2);
  // Three sweeping fiery crown plumes streaming back from the head!
  drawBezier(mask, w, h, cx - 6 * s, cy - 96 * s, cx - 24 * s, cy - 110 * s, cx - 44 * s, cy - 112 * s, cx - 60 * s, cy - 102 * s, true);
  drawBezier(mask, w, h, cx - 4 * s, cy - 98 * s, cx - 16 * s, cy - 116 * s, cx - 32 * s, cy - 122 * s, cx - 48 * s, cy - 116 * s);
  drawBezier(mask, w, h, cx + 4 * s, cy - 98 * s, cx + 14 * s, cy - 114 * s, cx + 28 * s, cy - 118 * s, cx + 42 * s, cy - 112 * s);

  // Dotted radiant solar halo behind the phoenix head
  drawArc(mask, w, h, cx, cy - 82 * s, 32 * s, 32 * s, -Math.PI * 0.92, -Math.PI * 0.08, false, 4.2 * s);

  // LAYER 3A (Magnificent Sweeping Layered Feathered Wings!):
  // Main bold upper leading wing edge soaring skyward on both sides (clean breathing gap inside medallion!)
  drawMirrorBezier(
    mask, w, h, cx,
    24 * s, cy - 16 * s,
    76 * s, cy - 74 * s,
    136 * s, cy - 90 * s,
    180 * s, cy - 70 * s,
    true
  );
  // Upper secondary wing ridge
  drawMirrorBezier(
    mask, w, h, cx,
    28 * s, cy - 4 * s,
    74 * s, cy - 48 * s,
    128 * s, cy - 62 * s,
    168 * s, cy - 44 * s,
    true
  );
  // 5 bold tiered cascading primary flight feathers fanning out gracefully (open passages between feathers!)
  const featherTips: [number, number, number, number][] = [
    [180, -70, 166, -52],
    [174, -50, 154, -30],
    [164, -28, 140, -10],
    [150, -6, 124, 12],
    [134, 16, 106, 30]
  ];
  for (const [fx0, fy0, fx1, fy1] of featherTips) {
    drawMirrorBezier(
      mask, w, h, cx,
      fx0 * s, cy + fy0 * s,
      (fx0 - 11) * s, cy + (fy0 + 15) * s,
      (fx1 + 8) * s, cy + (fy1 + 4) * s,
      fx1 * s, cy + fy1 * s,
      true
    );
  }
  // Inner secondary plumage ribs curving down toward the waist
  drawMirrorBezier(mask, w, h, cx, 32 * s, cy + 8 * s, 70 * s, cy - 16 * s, 112 * s, cy - 18 * s, 146 * s, cy - 6 * s);
  drawMirrorBezier(mask, w, h, cx, 30 * s, cy + 20 * s, 64 * s, cy + 6 * s, 98 * s, cy + 12 * s, 126 * s, cy + 22 * s);
  drawMirrorBezier(mask, w, h, cx, 26 * s, cy + 32 * s, 56 * s, cy + 28 * s, 82 * s, cy + 36 * s, 102 * s, cy + 44 * s);

  // LAYER 3B (Flowing Blazing Phoenix Tail Plumes & Twin Flame Emblems!):
  // Central sweeping flame ribbon tail (clears bottom notch neatly!)
  drawBezier(mask, w, h, cx, cy + 56 * s, cx - 16 * s, cy + 74 * s, cx + 16 * s, cy + 92 * s, cx, cy + 112 * s, true);
  // Twin symmetrical outer ribbon tail feathers with ornate eye-tips
  drawMirrorBezier(mask, w, h, cx, 14 * s, cy + 48 * s, 46 * s, cy + 68 * s, 74 * s, cy + 92 * s, 66 * s, cy + 116 * s, true);
  drawMirrorBezier(mask, w, h, cx, 10 * s, cy + 54 * s, 30 * s, cy + 78 * s, 42 * s, cy + 100 * s, 32 * s, cy + 120 * s);
  // Glowing feather-eye rings at tail tips
  drawArc(mask, w, h, cx - 66 * s, cy + 116 * s, 6 * s, 6 * s, 0, Math.PI * 2, true);
  drawArc(mask, w, h, cx + 66 * s, cy + 116 * s, 6 * s, 6 * s, 0, Math.PI * 2, true);

  // Twin rising flame sigils & floating cinders in lower flanks
  for (const side of [-1, 1]) {
    const fx = cx + side * 144 * s;
    const fy = cy + 66 * s;
    drawBezier(mask, w, h, fx, fy + 16 * s, fx - 12 * s, fy + 4 * s, fx - 8 * s, fy - 10 * s, fx, fy - 20 * s, true);
    drawBezier(mask, w, h, fx, fy + 16 * s, fx + 12 * s, fy + 4 * s, fx + 8 * s, fy - 10 * s, fx, fy - 20 * s, true);
    drawDottedLine(mask, w, h, fx, fy - 26 * s, fx, fy - 42 * s, 4 * s);
    drawStar(mask, w, h, cx + side * 116 * s, cy - 100 * s, 4);
    drawStar(mask, w, h, cx + side * 168 * s, cy + 36 * s, 3);
  }

  eraseCircle(mask, w, h, cx, cy, 12 * s);
  return mask;
}

/* =========================================================
   LEVEL 8 (EXTREME): «Бездна Левиафана» — Древний Космический Змей
   Unfolds outward from center:
   1) Glowing Abyssal Compass-Eye & suspended astral pearl right beside nest
   2) Wide sweeping arched leviathan rib-cathedral framing the abyssal portal
   3) Colossal crowned Void-Serpent head above + twin coiling bioluminescent tentacles with hanging lantern-lures!
   4) Grand cosmic eclipse medallion with twin ringed moons & astral constellations
   ========================================================= */
function generateLeviathanArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 520, h / 340);

  // LAYER 4: Non-oval Abyssal Kraken-Trench & Eclipse Horn Silhouette!
  const hw = w * 0.46;
  const hh = h * 0.456;
  const abyssPts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.18, cy - hh * 0.86],
    [cx + hw * 0.44, cy - hh * 0.98],
    [cx + hw * 0.68, cy - hh * 0.80],
    [cx + hw * 0.90, cy - hh * 0.72],
    [cx + hw * 0.98, cy - hh * 0.34],
    [cx + hw * 0.90, cy + hh * 0.02],
    [cx + hw * 1.0, cy + hh * 0.34],
    [cx + hw * 0.84, cy + hh * 0.74],
    [cx + hw * 0.56, cy + hh * 0.94],
    [cx + hw * 0.24, cy + hh * 0.88],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.24, cy + hh * 0.88],
    [cx - hw * 0.56, cy + hh * 0.94],
    [cx - hw * 0.84, cy + hh * 0.74],
    [cx - hw * 1.0, cy + hh * 0.34],
    [cx - hw * 0.90, cy + hh * 0.02],
    [cx - hw * 0.98, cy - hh * 0.34],
    [cx - hw * 0.90, cy - hh * 0.72],
    [cx - hw * 0.68, cy - hh * 0.80],
    [cx - hw * 0.44, cy - hh * 0.98],
    [cx - hw * 0.18, cy - hh * 0.86]
  ];
  drawWatertightFrame(mask, w, h, abyssPts, 2.6 * s, true);
  // Sculpted abyssal trench spires protruding inward from outer peaks
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.90, cy - hh * 0.72, cx + side * hw * 0.78, cy - hh * 0.58, 2.2 * s, 0.9 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.84, cy + hh * 0.74, cx + side * hw * 0.72, cy + hh * 0.60, 2.2 * s, 0.9 * s);
  }

  // LAYER 1 (Immediate Center Discovery — Floating Astral Pearl & Abyssal Needle!):
  drawDottedLine(mask, w, h, cx, cy - 42 * s, cx, cy - 16 * s, 3.8 * s);
  drawDottedLine(mask, w, h, cx, cy + 16 * s, cx, cy + 38 * s, 3.8 * s);
  drawArc(mask, w, h, cx, cy + 48 * s, 8 * s, 8 * s, 0, Math.PI * 2, true);
  drawThickDisk(mask, w, h, cx, cy + 48 * s, 3.0 * s);
  drawStar(mask, w, h, cx - 22 * s, cy, 3);
  drawStar(mask, w, h, cx + 22 * s, cy, 3);

  // LAYER 2 (Wide Open Sculpted Abyssal Leviathan Rib-Cathedral framing the central sanctuary!):
  for (let i = 0; i < 5; i++) {
    const ry = cy + (-44 + i * 24) * s;
    const spread = (36 + Math.sin((i / 4) * Math.PI) * 32) * s;
    drawMirrorThickBezier(
      mask, w, h, cx,
      spread * 0.65, ry - 6 * s,
      spread * 1.15, ry - 2 * s,
      spread * 1.28, ry + 12 * s,
      spread * 0.92, ry + 20 * s,
      (i === 1 || i === 2 ? 2.4 : 1.7) * s,
      1.1 * s
    );
  }

  // LAYER 3A (Colossal Sculpted Crowned Void-Leviathan Head & Astral Mandibles rising above!):
  drawMirrorThickBezier(mask, w, h, cx, 18 * s, cy - 58 * s, 40 * s, cy - 68 * s, 44 * s, cy - 92 * s, 26 * s, cy - 114 * s, 2.6 * s, 1.8 * s);
  drawMirrorThickBezier(mask, w, h, cx, 26 * s, cy - 114 * s, 14 * s, cy - 126 * s, 6 * s, cy - 128 * s, 0, cy - 122 * s, 2.0 * s, 1.6 * s);
  // Sweeping sculpted cosmic crown antlers flaring outward!
  drawMirrorThickBezier(mask, w, h, cx, 32 * s, cy - 98 * s, 64 * s, cy - 114 * s, 96 * s, cy - 118 * s, 124 * s, cy - 102 * s, 2.4 * s, 1.1 * s);
  drawMirrorThickBezier(mask, w, h, cx, 42 * s, cy - 86 * s, 72 * s, cy - 94 * s, 98 * s, cy - 92 * s, 118 * s, cy - 78 * s, 1.8 * s, 0.9 * s);
  // Fierce abyssal glowing triple-eyes!
  drawMirrorThickBezier(mask, w, h, cx, 12 * s, cy - 88 * s, 18 * s, cy - 92 * s, 24 * s, cy - 90 * s, 28 * s, cy - 84 * s, 1.6 * s, 1.1 * s);
  drawThickDisk(mask, w, h, cx - 18 * s, cy - 88 * s, 2.6 * s);
  drawThickDisk(mask, w, h, cx + 18 * s, cy - 88 * s, 2.6 * s);
  drawThickDisk(mask, w, h, cx, cy - 104 * s, 3.0 * s);
  // Hanging curved abyssal fangs / mandibles
  drawMirrorThickBezier(mask, w, h, cx, 28 * s, cy - 66 * s, 36 * s, cy - 52 * s, 32 * s, cy - 40 * s, 22 * s, cy - 34 * s, 2.0 * s, 1.1 * s);

  // LAYER 3B (Twin Sweeping Sculpted Coiling Abyssal Tentacles + Hanging Bioluminescent Lantern-Lures!):
  drawMirrorThickBezier(
    mask, w, h, cx,
    78 * s, cy - 28 * s,
    126 * s, cy - 66 * s,
    176 * s, cy - 56 * s,
    194 * s, cy - 18 * s,
    3.0 * s, 1.8 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    194 * s, cy - 18 * s,
    202 * s, cy + 10 * s,
    180 * s, cy + 32 * s,
    156 * s, cy + 20 * s,
    1.8 * s, 1.2 * s
  );
  // Lower counter-spiraling tentacles curving along the bottom depths
  drawMirrorThickBezier(
    mask, w, h, cx,
    68 * s, cy + 44 * s,
    118 * s, cy + 54 * s,
    166 * s, cy + 78 * s,
    182 * s, cy + 52 * s,
    2.6 * s, 1.3 * s
  );
  drawMirrorThickBezier(
    mask, w, h, cx,
    40 * s, cy + 76 * s,
    78 * s, cy + 94 * s,
    118 * s, cy + 108 * s,
    144 * s, cy + 94 * s,
    2.2 * s, 1.2 * s
  );
  // Twin lower tail fluke arches embracing the bottom notch
  drawMirrorThickBezier(mask, w, h, cx, 10 * s, cy + 80 * s, 28 * s, cy + 104 * s, 50 * s, cy + 116 * s, 74 * s, cy + 122 * s, 2.2 * s, 1.2 * s);

  // Hanging bioluminescent lantern-lures dangling beneath the upper tentacles!
  for (const side of [-1, 1]) {
    const lx = cx + side * 144 * s;
    drawDottedLine(mask, w, h, lx, cy - 42 * s, lx, cy - 8 * s, 4.2 * s);
    drawArc(mask, w, h, lx, cy + 2 * s, 6.5 * s, 8.5 * s, 0, Math.PI * 2, true);
    drawThickDisk(mask, w, h, lx, cy + 2 * s, 2.4 * s);

    // Twin ringed cosmic moons flanking the abyssal crown
    const mx = cx + side * 158 * s;
    const my = cy - 76 * s;
    drawArc(mask, w, h, mx, my, 10 * s, 10 * s, 0, Math.PI * 2, true);
    drawArc(mask, w, h, mx, my, 18 * s, 5.5 * s, -0.3, Math.PI + 0.3, false);

    // Extra deep-space constellation stars
    drawStar(mask, w, h, cx + side * 116 * s, cy + 24 * s, 4);
    drawStar(mask, w, h, cx + side * 178 * s, cy + 82 * s, 3);
    drawStar(mask, w, h, cx + side * 78 * s, cy - 116 * s, 3);
  }

  eraseCircle(mask, w, h, cx, cy, 13 * s);
  return mask;
}

/* =========================================================
   LEVEL 9 (MEGA 5x — 2080x1360): «Эпоха Гигантов» — Скелет Динозавра и Наскальная Живопись
   Massive prehistoric canyon rift (5x area of Map 8!) featuring:
   - Non-oval jagged geological canyon silhouette with sedimentary ledges & stalactites
   - Monumental sculpted T-Rex Dinosaur Skeleton (thick arched spine, 12 sweeping sculpted ribs like the reference relief, massive toothed skull, clawed hind legs, sweeping segmented tail!)
   - Prehistoric Cave-Art Petroglyphs in side caverns (hunters, woolly mammoths, sun spirals, handprints, fossil ammonites!)
   ========================================================= */
function generateDinoEpochArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 1040, h / 680); // ~2.0 at 2080x1360!

  // OUTER FRAME: Rugged non-oval Geological Canyon & Sedimentary Rift (100% watertight!)
  const hw = w * 0.465;
  const hh = h * 0.462;
  const canyonPts: [number, number][] = [
    [cx - hw * 0.72, cy - hh * 0.94],
    [cx - hw * 0.46, cy - hh * 0.86],
    [cx - hw * 0.24, cy - hh * 0.98],
    [cx, cy - hh * 0.90],
    [cx + hw * 0.26, cy - hh * 0.99],
    [cx + hw * 0.54, cy - hh * 0.88],
    [cx + hw * 0.80, cy - hh * 0.94],
    [cx + hw * 0.94, cy - hh * 0.66],
    [cx + hw * 0.88, cy - hh * 0.34],
    [cx + hw * 1.0, cy - hh * 0.06],
    [cx + hw * 0.92, cy + hh * 0.28],
    [cx + hw * 0.98, cy + hh * 0.62],
    [cx + hw * 0.82, cy + hh * 0.92],
    [cx + hw * 0.50, cy + hh * 0.96],
    [cx + hw * 0.22, cy + hh * 0.88],
    [cx - hw * 0.04, cy + hh * 0.99],
    [cx - hw * 0.34, cy + hh * 0.90],
    [cx - hw * 0.64, cy + hh * 0.97],
    [cx - hw * 0.88, cy + hh * 0.84],
    [cx - hw * 0.98, cy + hh * 0.48],
    [cx - hw * 0.90, cy + hh * 0.14],
    [cx - hw * 1.0, cy - hh * 0.22],
    [cx - hw * 0.92, cy - hh * 0.60]
  ];
  drawWatertightFrame(mask, w, h, canyonPts, 3.2 * s, true);

  // Hanging cavern stalactites & stepped sedimentary ledges protruding inward from canyon rim
  for (let i = -3; i <= 3; i++) {
    const sx = cx + i * 112 * s;
    const topY = cy - hh * 0.88;
    const len = (26 + ((i + 5) % 3) * 16) * s;
    drawThickLine(mask, w, h, sx, topY, sx + (i % 2 ? 6 : -6) * s, topY + len, 4.5 * s, 1.2 * s);
  }
  for (let i = -3; i <= 3; i++) {
    const sx = cx + i * 118 * s + 32 * s;
    const botY = cy + hh * 0.88;
    const len = (24 + ((i + 4) % 3) * 14) * s;
    drawThickLine(mask, w, h, sx, botY, sx, botY - len, 5.0 * s, 1.5 * s);
  }

  // CENTERPIECE: MONUMENTAL SCULPTED T-REX DINOSAUR SKELETON!
  // 1) Massive sweeping Vertebral Spine (from tail tip on left -> arched ribcage above center -> fierce neck -> giant skull on upper-right!)
  const spinePts: [number, number][] = [
    [cx - 395 * s, cy + 128 * s], // tail tip
    [cx - 315 * s, cy + 104 * s],
    [cx - 228 * s, cy + 68 * s],
    [cx - 142 * s, cy + 28 * s],
    [cx - 72 * s, cy - 18 * s],   // hip / pelvis ridge
    [cx - 10 * s, cy - 48 * s],   // mid-back arch above nest
    [cx + 68 * s, cy - 68 * s],   // shoulder arch
    [cx + 140 * s, cy - 92 * s],  // neck curve
    [cx + 198 * s, cy - 126 * s]  // skull base
  ];
  for (let i = 0; i < spinePts.length - 1; i++) {
    const r0 = (2.2 + Math.sin((i / spinePts.length) * Math.PI) * 5.2) * s;
    const r1 = (2.2 + Math.sin(((i + 1) / spinePts.length) * Math.PI) * 5.2) * s;
    drawThickLine(mask, w, h, spinePts[i][0], spinePts[i][1], spinePts[i + 1][0], spinePts[i + 1][1], r0, r1);
  }
  // Sculpted dorsal vertebral spikes along the spine (gives iconic serrated dinosaur relief!)
  for (let i = 0; i < spinePts.length - 1; i++) {
    const [x0, y0] = spinePts[i];
    const [x1, y1] = spinePts[i + 1];
    const segs = 4;
    for (let k = 0; k < segs; k++) {
      const t = k / segs;
      const vx = x0 + (x1 - x0) * t;
      const vy = y0 + (y1 - y0) * t;
      const spikeH = (9 + Math.sin(((i + t) / spinePts.length) * Math.PI) * 14) * s;
      drawThickLine(mask, w, h, vx, vy, vx - 3 * s, vy - spikeH, 2.8 * s, 1.0 * s);
    }
  }

  // 2) 11 Sweeping Thick Tapered Dinosaur Ribs curving downward & framing the nest (signature sculptural relief!)
  for (let r = 0; r < 11; r++) {
    const t = r / 10;
    const rx = cx - 64 * s + t * 184 * s;
    const ry = cy - 22 * s - Math.sin(t * Math.PI * 0.85) * 44 * s - t * 24 * s;
    const ribLen = (58 + Math.sin(t * Math.PI) * 62) * s;
    const curveOut = (22 + Math.sin(t * Math.PI) * 28) * s;
    // Leave generous open arch right around center Nest so ants freely enter the ribcage!
    const startDrop = Math.abs(rx - cx) < 28 * s ? 18 * s : 0;
    drawThickBezier(
      mask, w, h,
      rx, ry,
      rx + curveOut * 0.55, ry + ribLen * 0.42,
      rx + curveOut * 0.15, ry + ribLen * 0.82,
      rx - 14 * s, ry + ribLen - startDrop * 0.4,
      3.8 * s, 1.5 * s
    );
  }

  // 3) Massive Sculpted T-Rex Skull (upper-right!) with Eye Socket, Nasal Fenestra & Serrated Jaws!
  const skX = cx + 206 * s;
  const skY = cy - 132 * s;
  // Upper cranium & snout ridge
  drawThickBezier(mask, w, h, skX - 10 * s, skY - 12 * s, skX + 42 * s, skY - 58 * s, skX + 120 * s, skY - 52 * s, skX + 158 * s, skY - 18 * s, 6.2 * s, 4.2 * s);
  // Upper jaw toothline
  drawThickBezier(mask, w, h, skX + 158 * s, skY - 18 * s, skX + 124 * s, skY + 4 * s, skX + 68 * s, skY + 10 * s, skX + 20 * s, skY + 12 * s, 4.5 * s, 3.8 * s);
  // Fierce lower jaw hinged wide open!
  drawThickBezier(mask, w, h, skX + 4 * s, skY + 26 * s, skX + 58 * s, skY + 48 * s, skX + 114 * s, skY + 52 * s, skX + 146 * s, skY + 34 * s, 5.2 * s, 3.2 * s);
  // Skull orbital ring & temporal strut (leaving eye hollow open for ants to reveal!)
  drawArc(mask, w, h, skX + 48 * s, skY - 18 * s, 16 * s, 14 * s, 0, Math.PI * 2, true);
  drawThickLine(mask, w, h, skX + 86 * s, skY - 36 * s, skX + 82 * s, skY + 2 * s, 3.0 * s, 2.4 * s);
  // Serrated T-Rex fangs (upper & lower jaws!)
  for (let ti = 0; ti < 7; ti++) {
    const tx = skX + (44 + ti * 16) * s;
    drawThickLine(mask, w, h, tx, skY + 6 * s - ti * 1.4 * s, tx + 3 * s, skY + 22 * s - ti * 1.2 * s, 2.2 * s, 0.8 * s);
    drawThickLine(mask, w, h, tx - 4 * s, skY + 44 * s - ti * 0.8 * s, tx - 1 * s, skY + 30 * s - ti * 0.8 * s, 2.0 * s, 0.8 * s);
  }

  // 4) Powerful Sculpted Pelvis & Hind Leg Skeleton striding beneath the ribcage!
  const hipX = cx - 76 * s;
  const hipY = cy - 12 * s;
  drawThickBezier(mask, w, h, hipX - 28 * s, hipY - 16 * s, hipX + 6 * s, hipY - 26 * s, hipX + 36 * s, hipY - 12 * s, hipX + 22 * s, hipY + 22 * s, 5.0 * s, 3.8 * s);
  // Femur -> Tibia -> 3-toed clawed foot!
  drawThickLine(mask, w, h, hipX - 6 * s, hipY + 16 * s, hipX - 44 * s, hipY + 106 * s, 5.8 * s, 4.4 * s);
  drawThickLine(mask, w, h, hipX - 44 * s, hipY + 106 * s, hipX + 18 * s, hipY + 178 * s, 4.4 * s, 3.2 * s);
  drawThickLine(mask, w, h, hipX + 18 * s, hipY + 178 * s, hipX - 18 * s, hipY + 216 * s, 3.4 * s, 2.6 * s);
  // Claws
  drawThickLine(mask, w, h, hipX - 18 * s, hipY + 216 * s, hipX + 26 * s, hipY + 224 * s, 3.2 * s, 1.0 * s);
  drawThickLine(mask, w, h, hipX - 18 * s, hipY + 216 * s, hipX + 14 * s, hipY + 238 * s, 3.0 * s, 1.0 * s);
  drawThickLine(mask, w, h, hipX - 18 * s, hipY + 216 * s, hipX - 46 * s, hipY + 226 * s, 2.8 * s, 1.0 * s);
  // Secondary back leg in stride behind!
  drawThickLine(mask, w, h, hipX + 18 * s, hipY + 18 * s, hipX + 58 * s, hipY + 96 * s, 4.5 * s, 3.4 * s);
  drawThickLine(mask, w, h, hipX + 58 * s, hipY + 96 * s, hipX + 94 * s, hipY + 172 * s, 3.4 * s, 2.5 * s);
  drawThickLine(mask, w, h, hipX + 94 * s, hipY + 172 * s, hipX + 126 * s, hipY + 196 * s, 2.8 * s, 1.0 * s);
  // Iconic tiny T-Rex forelimb near shoulder!
  drawThickLine(mask, w, h, cx + 110 * s, cy - 42 * s, cx + 136 * s, cy - 8 * s, 3.2 * s, 2.2 * s);
  drawThickLine(mask, w, h, cx + 136 * s, cy - 8 * s, cx + 162 * s, cy - 18 * s, 2.2 * s, 1.2 * s);
  drawThickLine(mask, w, h, cx + 162 * s, cy - 18 * s, cx + 174 * s, cy - 8 * s, 1.6 * s, 0.8 * s);

  // 5) PREHISTORIC CAVE-ART PETROGLYPHS across the outer cavern galleries!
  // Upper-Left Cave Art: Ancient Woolly Mammoth petroglyph!
  const mamX = cx - 280 * s;
  const mamY = cy - 148 * s;
  drawThickBezier(mask, w, h, mamX - 44 * s, mamY + 14 * s, mamX - 42 * s, mamY - 38 * s, mamX + 12 * s, mamY - 46 * s, mamX + 38 * s, mamY - 14 * s, 3.2 * s, 2.6 * s);
  drawThickBezier(mask, w, h, mamX + 38 * s, mamY - 14 * s, mamX + 62 * s, mamY - 6 * s, mamX + 68 * s, mamY + 26 * s, mamX + 52 * s, mamY + 42 * s, 2.8 * s, 1.6 * s);
  // Sweeping mammoth tusk!
  drawThickBezier(mask, w, h, mamX + 46 * s, mamY + 8 * s, mamX + 76 * s, mamY + 16 * s, mamX + 92 * s, mamY - 4 * s, mamX + 86 * s, mamY - 26 * s, 2.6 * s, 1.0 * s);
  drawThickLine(mask, w, h, mamX - 32 * s, mamY + 14 * s, mamX - 34 * s, mamY + 46 * s, 2.6 * s, 2.0 * s);
  drawThickLine(mask, w, h, mamX - 8 * s, mamY + 16 * s, mamX - 10 * s, mamY + 46 * s, 2.6 * s, 2.0 * s);
  drawThickLine(mask, w, h, mamX + 18 * s, mamY + 14 * s, mamX + 20 * s, mamY + 46 * s, 2.6 * s, 2.0 * s);

  // Cave-Art Hunters with Spears (stylized tribal stick-reliefs!)
  const drawCaveHunter = (hx: number, hy: number, dir: number) => {
    drawThickDisk(mask, w, h, hx, hy - 22 * s, 5 * s);
    drawThickLine(mask, w, h, hx, hy - 16 * s, hx - dir * 4 * s, hy + 8 * s, 2.6 * s, 2.2 * s);
    drawThickLine(mask, w, h, hx - dir * 4 * s, hy + 8 * s, hx - dir * 18 * s, hy + 28 * s, 2.0 * s, 1.5 * s);
    drawThickLine(mask, w, h, hx - dir * 4 * s, hy + 8 * s, hx + dir * 14 * s, hy + 26 * s, 2.0 * s, 1.5 * s);
    drawThickLine(mask, w, h, hx, hy - 10 * s, hx + dir * 18 * s, hy - 20 * s, 1.8 * s, 1.5 * s);
    drawThickLine(mask, w, h, hx, hy - 10 * s, hx - dir * 16 * s, hy - 2 * s, 1.8 * s, 1.5 * s);
    // Long stone-tipped spear!
    drawThickLine(mask, w, h, hx - dir * 24 * s, hy - 28 * s, hx + dir * 42 * s, hy - 14 * s, 1.6 * s, 1.2 * s);
  };
  drawCaveHunter(cx - 175 * s, cy - 122 * s, -1);
  drawCaveHunter(cx - 355 * s, cy - 90 * s, 1);
  drawCaveHunter(cx + 265 * s, cy + 128 * s, -1);
  drawCaveHunter(cx + 345 * s, cy + 110 * s, -1);

  // Ancient Solar Spirals & Fossil Ammonites in lower corners!
  const drawSpiralGlyph = (gx: number, gy: number, maxR: number, turns: number) => {
    const steps = 110;
    let px0 = gx;
    let py0 = gy;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const r = t * maxR;
      const nx = gx + Math.cos(a) * r;
      const ny = gy + Math.sin(a) * r;
      drawThickLine(mask, w, h, px0, py0, nx, ny, (1.2 + t * 1.6) * s, (1.2 + t * 1.6) * s);
      px0 = nx;
      py0 = ny;
    }
  };
  drawSpiralGlyph(cx - 332 * s, cy + 206 * s, 44 * s, 2.75);
  drawSpiralGlyph(cx + 348 * s, cy - 188 * s, 36 * s, 2.5);

  // Prehistoric Cave Handprint Stencils (lower-right & upper-center rock walls!)
  const drawCaveHand = (hx: number, hy: number) => {
    drawThickDisk(mask, w, h, hx, hy, 12 * s);
    const fAngles = [-2.25, -1.85, -1.5, -1.15, -0.65];
    const fLens = [24, 30, 32, 28, 20];
    for (let i = 0; i < 5; i++) {
      const a = fAngles[i];
      drawThickLine(mask, w, h, hx + Math.cos(a) * 8 * s, hy + Math.sin(a) * 8 * s, hx + Math.cos(a) * fLens[i] * s, hy + Math.sin(a) * fLens[i] * s, 3.0 * s, 1.8 * s);
    }
  };
  drawCaveHand(cx + 258 * s, cy + 204 * s);
  drawCaveHand(cx - 64 * s, cy - 210 * s);

  // Dotted prehistoric star-charts & cave-art sun rays
  drawArc(mask, w, h, cx + 48 * s, cy - 208 * s, 26 * s, 26 * s, 0, Math.PI * 2, true);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    drawDottedLine(mask, w, h, cx + 48 * s + Math.cos(a) * 34 * s, cy - 208 * s + Math.sin(a) * 34 * s, cx + 48 * s + Math.cos(a) * 56 * s, cy - 208 * s + Math.sin(a) * 56 * s, 5 * s);
  }

  eraseCircle(mask, w, h, cx, cy, 18 * s);
  return mask;
}

/* =========================================================
   LEVEL 10 (MEGA 5x — 2080x1360): «Ковчег Пришельцев» — Инопланетный Монолит
   Massive extraterrestrial biomechanical vessel (5x area of Map 8!) featuring:
   - Non-oval angular alien mothership / crystalline monolith hull with docking fins
   - Colossal sculpted Alien Visage & Levitating UFO Reactor Core at center
   - Geometric Crop-Circle Mandalas, Alien Glyphs, Bio-Stasis Pods & Star-Gate Rings!
   ========================================================= */
function generateAlienArkArt(w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);
  const s = Math.min(w / 1040, h / 680); // ~2.0 at 2080x1360!

  // OUTER FRAME: Non-oval Alien Mothership / Hexagonal Crystal Monolith Hull (100% watertight!)
  const hw = w * 0.468;
  const hh = h * 0.462;
  const alienPts: [number, number][] = [
    [cx, cy - hh * 1.0],
    [cx + hw * 0.22, cy - hh * 0.90],
    [cx + hw * 0.44, cy - hh * 0.96],
    [cx + hw * 0.64, cy - hh * 0.72],
    [cx + hw * 0.88, cy - hh * 0.78],
    [cx + hw * 0.98, cy - hh * 0.44],
    [cx + hw * 0.90, cy - hh * 0.16],
    [cx + hw * 1.0, cy + hh * 0.08],
    [cx + hw * 0.92, cy + hh * 0.42],
    [cx + hw * 0.84, cy + hh * 0.76],
    [cx + hw * 0.54, cy + hh * 0.94],
    [cx + hw * 0.28, cy + hh * 0.86],
    [cx, cy + hh * 1.0],
    [cx - hw * 0.28, cy + hh * 0.86],
    [cx - hw * 0.54, cy + hh * 0.94],
    [cx - hw * 0.84, cy + hh * 0.76],
    [cx - hw * 0.92, cy + hh * 0.42],
    [cx - hw * 1.0, cy + hh * 0.08],
    [cx - hw * 0.90, cy - hh * 0.16],
    [cx - hw * 0.98, cy - hh * 0.44],
    [cx - hw * 0.88, cy - hh * 0.78],
    [cx - hw * 0.64, cy - hh * 0.72],
    [cx - hw * 0.44, cy - hh * 0.96],
    [cx - hw * 0.22, cy - hh * 0.90]
  ];
  drawWatertightFrame(mask, w, h, alienPts, 3.2 * s, true);

  // Internal alien hull docking struts & angular energy conduits
  for (const side of [-1, 1]) {
    drawThickLine(mask, w, h, cx + side * hw * 0.88, cy - hh * 0.78, cx + side * hw * 0.72, cy - hh * 0.54, 3.4 * s, 1.8 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.84, cy + hh * 0.76, cx + side * hw * 0.68, cy + hh * 0.52, 3.4 * s, 1.8 * s);
    drawThickLine(mask, w, h, cx + side * hw * 0.90, cy - hh * 0.16, cx + side * hw * 0.76, cy - hh * 0.16, 3.2 * s, 1.6 * s);
  }

  // CENTERPIECE 1: COLOSSAL EXTRATERRESTRIAL VISAGE (Sculpted Alien Head & Almond Eyes!)
  // Sweeping elongated alien cranium & tapering chin (wide open passageways around the center Nest!)
  drawMirrorThickBezier(mask, w, h, cx, 16 * s, cy - 228 * s, 118 * s, cy - 226 * s, 152 * s, cy - 118 * s, 114 * s, cy - 16 * s, 5.2 * s, 4.2 * s);
  drawMirrorThickBezier(mask, w, h, cx, 114 * s, cy - 16 * s, 96 * s, cy + 48 * s, 54 * s, cy + 106 * s, 18 * s, cy + 124 * s, 4.2 * s, 3.2 * s);
  // Iconic slanted glowing Alien Almond Eyes (sculpted thick outer orbital ridge + inner iris!)
  for (const side of [-1, 1]) {
    drawThickBezier(mask, w, h, cx + side * 26 * s, cy - 72 * s, cx + side * 52 * s, cy - 118 * s, cx + side * 98 * s, cy - 122 * s, cx + side * 108 * s, cy - 92 * s, 4.4 * s, 3.2 * s);
    drawThickBezier(mask, w, h, cx + side * 108 * s, cy - 92 * s, cx + side * 96 * s, cy - 58 * s, cx + side * 54 * s, cy - 52 * s, cx + side * 26 * s, cy - 72 * s, 3.2 * s, 4.0 * s);
    drawArc(mask, w, h, cx + side * 68 * s, cy - 84 * s, 14 * s, 9 * s, 0, Math.PI * 2, true);
    drawStar(mask, w, h, cx + side * 68 * s, cy - 84 * s, 7 * s);
  }
  // Biomechanical crown filaments rising from the Alien forehead
  for (let i = -2; i <= 2; i++) {
    const bx = cx + i * 28 * s;
    drawThickLine(mask, w, h, bx, cy - 196 * s + Math.abs(i) * 14 * s, bx + i * 12 * s, cy - 256 * s + Math.abs(i) * 10 * s, 3.2 * s, 1.4 * s);
    drawArc(mask, w, h, bx + i * 12 * s, cy - 262 * s + Math.abs(i) * 10 * s, 6 * s, 6 * s, 0, Math.PI * 2, true);
  }

  // CENTERPIECE 2: LEVITATING UFO SAUCER CORE & TRACTOR BEAM BELOW THE VISAGE!
  const ufoY = cy + 178 * s;
  drawThickBezier(mask, w, h, cx - 146 * s, ufoY, cx - 72 * s, ufoY - 38 * s, cx + 72 * s, ufoY - 38 * s, cx + 146 * s, ufoY, 4.6 * s, 4.6 * s);
  drawThickBezier(mask, w, h, cx - 146 * s, ufoY, cx - 72 * s, ufoY + 34 * s, cx + 72 * s, ufoY + 34 * s, cx + 146 * s, ufoY, 4.2 * s, 4.2 * s);
  drawArc(mask, w, h, cx, ufoY - 18 * s, 58 * s, 28 * s, Math.PI + 0.15, -0.15, true);
  // Saucer rim lights
  for (let i = -3; i <= 3; i++) {
    drawThickDisk(mask, w, h, cx + i * 36 * s, ufoY, 4.8 * s);
  }
  // Dotted tractor beam descending to the bottom hull
  drawDottedLine(mask, w, h, cx - 44 * s, ufoY + 28 * s, cx - 92 * s, cy + 288 * s, 7 * s);
  drawDottedLine(mask, w, h, cx + 44 * s, ufoY + 28 * s, cx + 92 * s, cy + 288 * s, 7 * s);
  drawDottedLine(mask, w, h, cx, ufoY + 32 * s, cx, cy + 292 * s, 7 * s);

  // LEFT & RIGHT WINGS: GEOMETRIC CROP-CIRCLE MANDALAS, STAR-GATES & ALIEN BIO-PODS!
  for (const side of [-1, 1]) {
    // Giant Crop-Circle Star-Gate Portal on each flank!
    const gx = cx + side * 288 * s;
    const gy = cy - 42 * s;
    drawArc(mask, w, h, gx, gy, 92 * s, 92 * s, 0.25, Math.PI * 1.85, true);
    drawArc(mask, w, h, gx, gy, 62 * s, 62 * s, -Math.PI * 0.75, Math.PI * 0.85, true);
    drawArc(mask, w, h, gx, gy, 28 * s, 28 * s, 0, Math.PI * 2, true);
    // 6 orbiting crop-circle satellite nodes with radial alien spokes
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + side * 0.25;
      const nx = gx + Math.cos(a) * 92 * s;
      const ny = gy + Math.sin(a) * 92 * s;
      drawThickDisk(mask, w, h, nx, ny, 7.5 * s);
      drawThickLine(mask, w, h, gx + Math.cos(a) * 34 * s, gy + Math.sin(a) * 34 * s, gx + Math.cos(a) * 58 * s, gy + Math.sin(a) * 58 * s, 2.8 * s, 1.6 * s);
    }
    // Sweeping biomechanical rib-arcs connecting central Alien Head to the Star-Gates!
    drawThickBezier(mask, w, h, cx + side * 136 * s, cy - 82 * s, cx + side * 184 * s, cy - 116 * s, cx + side * 224 * s, cy - 110 * s, gx - side * 52 * s, gy - 68 * s, 3.8 * s, 2.2 * s);
    drawThickBezier(mask, w, h, cx + side * 116 * s, cy + 28 * s, cx + side * 178 * s, cy + 54 * s, cx + side * 226 * s, cy + 44 * s, gx - side * 46 * s, gy + 66 * s, 3.6 * s, 2.0 * s);

    // Alien Stasis Bio-Pods & Runic Monolith Glyphs in lower wings!
    const px0 = cx + side * 276 * s;
    const py0 = cy + 166 * s;
    drawThickBezier(mask, w, h, px0 - 38 * s, py0 - 46 * s, px0 - 54 * s, py0, px0 - 54 * s, py0 + 44 * s, px0 - 20 * s, py0 + 62 * s, 3.4 * s, 2.2 * s);
    drawThickBezier(mask, w, h, px0 + 38 * s, py0 - 46 * s, px0 + 54 * s, py0, px0 + 54 * s, py0 + 44 * s, px0 + 20 * s, py0 + 62 * s, 3.4 * s, 2.2 * s);
    drawArc(mask, w, h, px0, py0 + 6 * s, 18 * s, 26 * s, 0, Math.PI * 2, true);
    drawDottedLine(mask, w, h, px0, py0 - 54 * s, px0, py0 - 94 * s, 6 * s);

    // Floating extraterrestrial triangular glyphs in upper corners
    const tx = cx + side * 342 * s;
    const ty = cy - 196 * s;
    drawPolyline(mask, w, h, [[tx, ty - 34 * s], [tx + 36 * s, ty + 24 * s], [tx - 36 * s, ty + 24 * s]], true, true);
    drawThickDisk(mask, w, h, tx, ty + 4 * s, 6 * s);
    drawStar(mask, w, h, cx + side * 198 * s, cy - 210 * s, 8 * s);
    drawStar(mask, w, h, cx + side * 408 * s, cy + 42 * s, 6 * s);
  }

  eraseCircle(mask, w, h, cx, cy, 18 * s);
  return mask;
}

export const LEVELS: LevelDefinition[] = [
  {
    id: 'prism',
    levelIndex: 0,
    name: 'Призма Света',
    nameEn: 'Prism of Light',
    subtitle: 'Тайный ключ в крыльях Лунного Мотылька',
    subtitleEn: 'A secret key cradled within the Lunar Moth wings',
    width: 440,
    height: 280,
    crystalCount: 48,
    palette: {
      bgHex: '#0b1d13',
      bgRgb: [11, 29, 19],
      emptyRgb: [4, 7, 9],
      softRgb: [16, 44, 28],
      clayRgb: [28, 66, 48],
      stoneRgb: [42, 56, 74],
      obsidianRgb: [58, 28, 72],
      artGlowRgb: [235, 252, 255],
      accentHex: '#3ce87a'
    },
    generateArt: generatePrismArt
  },
  {
    id: 'galaxy',
    levelIndex: 1,
    name: 'Спиральная Галактика',
    nameEn: 'Spiral Galaxy',
    subtitle: 'Космический Кит, плывущий сквозь звёздную астролябию',
    subtitleEn: 'A Cosmic Whale gliding through a celestial astrolabe',
    width: 484,
    height: 306,
    crystalCount: 62,
    palette: {
      bgHex: '#0b1224',
      bgRgb: [11, 18, 36],
      emptyRgb: [4, 5, 11],
      softRgb: [18, 30, 56],
      clayRgb: [28, 46, 82],
      stoneRgb: [46, 56, 92],
      obsidianRgb: [72, 30, 88],
      artGlowRgb: [220, 240, 255],
      accentHex: '#35d6ff'
    },
    generateArt: generateGalaxyArt
  },
  {
    id: 'ant-crown',
    levelIndex: 2,
    name: 'Корона Колонии',
    nameEn: 'Colony Crown',
    subtitle: 'Солнечный Скарабей с распахнутыми крыльями в царском гербе',
    subtitleEn: 'The Solar Scarab spreading golden wings within the royal crest',
    width: 540,
    height: 342,
    crystalCount: 74,
    palette: {
      bgHex: '#1c130b',
      bgRgb: [28, 19, 11],
      emptyRgb: [8, 5, 4],
      softRgb: [46, 30, 16],
      clayRgb: [68, 44, 24],
      stoneRgb: [78, 58, 44],
      obsidianRgb: [76, 28, 36],
      artGlowRgb: [255, 244, 218],
      accentHex: '#ff9d42'
    },
    generateArt: generateAntCrownArt
  },
  {
    id: 'moon-temple',
    levelIndex: 3,
    name: 'Лунный Храм',
    nameEn: 'Moon Temple',
    subtitle: 'Полуночная Сова под готической аркой времени',
    subtitleEn: 'The Midnight Owl beneath the gothic arch of eternity',
    width: 622,
    height: 396,
    crystalCount: 92,
    parasiteCount: 3,
    palette: {
      bgHex: '#160e21',
      bgRgb: [22, 14, 33],
      emptyRgb: [6, 4, 10],
      softRgb: [36, 24, 54],
      clayRgb: [54, 36, 78],
      stoneRgb: [62, 54, 92],
      obsidianRgb: [86, 32, 68],
      artGlowRgb: [242, 228, 255],
      accentHex: '#e04bff'
    },
    generateArt: generateMoonTempleArt
  },
  {
    id: 'tree-of-life',
    levelIndex: 4,
    name: 'Древо Жизни',
    nameEn: 'Tree of Life',
    subtitle: 'Мировое Древо с живой кроной и корнями в ладонях земли',
    subtitleEn: 'The World Tree with living canopy and sprawling roots in earthly palms',
    width: 622,
    height: 396,
    crystalCount: 96,
    parasiteCount: 4,
    palette: {
      bgHex: '#0c1e1c',
      bgRgb: [12, 30, 28],
      emptyRgb: [4, 9, 9],
      softRgb: [20, 48, 44],
      clayRgb: [34, 68, 54],
      stoneRgb: [60, 62, 42],
      obsidianRgb: [72, 48, 26],
      artGlowRgb: [232, 255, 244],
      accentHex: '#42f5c5'
    },
    generateArt: generateTreeArt
  },
  {
    id: 'crystal-hydra',
    levelIndex: 5,
    name: 'Хрустальная Гидра',
    nameEn: 'Crystal Hydra',
    subtitle: 'Трёхглавый ледяной дракон в толще плотного гранита',
    subtitleEn: 'Three-headed glacial dragon encased in dense sapphire rock',
    width: 860,
    height: 536,
    crystalCount: 145,
    difficulty: 1.35,
    difficultyLabel: 'hard',
    parasiteCount: 5,
    palette: {
      bgHex: '#081926',
      bgRgb: [8, 25, 38],
      emptyRgb: [3, 8, 14],
      softRgb: [14, 38, 58],
      clayRgb: [22, 54, 82],
      stoneRgb: [36, 68, 98],
      obsidianRgb: [42, 32, 92],
      artGlowRgb: [210, 248, 255],
      accentHex: '#52e5ff'
    },
    generateArt: generateHydraArt
  },
  {
    id: 'ember-phoenix',
    levelIndex: 6,
    name: 'Пепельный Феникс',
    nameEn: 'Ember Phoenix',
    subtitle: 'Огненная птица в острокрылом пламенном гербе из базальта',
    subtitleEn: 'Risen firebird sealed inside a sharp basalt blaze crest',
    width: 896,
    height: 572,
    crystalCount: 160,
    difficulty: 1.65,
    difficultyLabel: 'hard',
    rockHpMult: 1.5,
    parasiteCount: 6,
    palette: {
      bgHex: '#1f0d0a',
      bgRgb: [31, 13, 10],
      emptyRgb: [9, 4, 4],
      softRgb: [52, 22, 16],
      clayRgb: [74, 32, 22],
      stoneRgb: [86, 44, 38],
      obsidianRgb: [94, 24, 42],
      artGlowRgb: [255, 232, 206],
      accentHex: '#ff6b35'
    },
    generateArt: generatePhoenixArt
  },
  {
    id: 'void-leviathan',
    levelIndex: 7,
    name: 'Бездна Левиафана',
    nameEn: 'Void Leviathan',
    subtitle: 'Древний змей бездны — предельное испытание для колонии',
    subtitleEn: 'Ancient serpent of the astral abyss — the ultimate colony trial',
    width: 930,
    height: 608,
    crystalCount: 175,
    difficulty: 1.95,
    difficultyLabel: 'extreme',
    rockHpMult: 1.5,
    parasiteCount: 7,
    palette: {
      bgHex: '#0e0a20',
      bgRgb: [14, 10, 32],
      emptyRgb: [4, 3, 11],
      softRgb: [24, 18, 54],
      clayRgb: [38, 26, 78],
      stoneRgb: [54, 36, 94],
      obsidianRgb: [78, 22, 86],
      artGlowRgb: [236, 218, 255],
      accentHex: '#c77dff'
    },
    generateArt: generateLeviathanArt
  },
  {
    id: 'dino-epoch',
    levelIndex: 8,
    name: 'Эпоха Гигантов',
    nameEn: 'Age of Giants',
    subtitle: 'Гигантский каньон со скелетом тираннозавра и наскальной живописью (×5 масштаб!)',
    subtitleEn: 'Colossal canyon hiding a T-Rex skeleton and ancient cave art (5× Mega-Map!)',
    width: 2080,
    height: 1360,
    crystalCount: 360,
    difficulty: 2.05,
    difficultyLabel: 'extreme',
    rockHpMult: 1.5,
    outpostCount: 4,
    parasiteCount: 12,
    palette: {
      bgHex: '#1a120b',
      bgRgb: [26, 18, 11],
      emptyRgb: [7, 5, 4],
      softRgb: [52, 34, 20],
      clayRgb: [76, 48, 26],
      stoneRgb: [86, 68, 50],
      obsidianRgb: [72, 38, 30],
      artGlowRgb: [255, 242, 212],
      accentHex: '#ffbd59'
    },
    generateArt: generateDinoEpochArt
  },
  {
    id: 'alien-ark',
    levelIndex: 9,
    name: 'Ковчег Пришельцев',
    nameEn: 'Alien Ark',
    subtitle: 'Внеземной био-монолит с ликом Древних, НЛО и кругами на полях (×5 масштаб!)',
    subtitleEn: 'Extraterrestrial bio-monolith with Alien Visage, UFO core & crop circles (5× Mega-Map!)',
    width: 2080,
    height: 1360,
    crystalCount: 420,
    difficulty: 2.2,
    difficultyLabel: 'extreme',
    rockHpMult: 1.6,
    outpostCount: 4,
    parasiteCount: 14,
    palette: {
      bgHex: '#07151c',
      bgRgb: [7, 21, 28],
      emptyRgb: [3, 6, 10],
      softRgb: [14, 42, 54],
      clayRgb: [22, 62, 78],
      stoneRgb: [40, 54, 92],
      obsidianRgb: [68, 22, 92],
      artGlowRgb: [204, 255, 248],
      accentHex: '#42ffea'
    },
    generateArt: generateAlienArkArt
  }
];

/** Tiny sculptural corner Easter-egg stamps for Endless Procedural Rift (each ~18x16px, readable & charming!) */
function drawRiftMiniEasterEgg(
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  kind: 'cat' | 'ufo' | 'mushroom' | 'crown' | 'heart' | 'shrimp'
) {
  switch (kind) {
    case 'cat':
      // Pointed ears, round head, curved body & curled tail
      drawPolyline(mask, w, h, [[cx - 6, cy - 3], [cx - 7, cy - 9], [cx - 2, cy - 6], [cx + 2, cy - 6], [cx + 7, cy - 9], [cx + 6, cy - 3]], false, true);
      drawArc(mask, w, h, cx, cy - 1, 6, 4.5, 0, Math.PI, true);
      drawArc(mask, w, h, cx, cy + 7, 7, 6, -Math.PI * 0.2, Math.PI * 1.2, true);
      drawBezier(mask, w, h, cx + 6, cy + 9, cx + 13, cy + 8, cx + 14, cy + 1, cx + 10, cy - 1, true);
      px(mask, w, h, cx - 2, cy - 2);
      px(mask, w, h, cx + 2, cy - 2);
      break;
    case 'ufo':
      // Classic flying saucer dome + wide rim + tractor beam dots
      drawArc(mask, w, h, cx, cy - 2, 5.5, 4.5, Math.PI, Math.PI * 2, true);
      drawArc(mask, w, h, cx, cy, 11, 3.5, 0, Math.PI * 2, true);
      drawDottedLine(mask, w, h, cx - 4, cy + 5, cx - 7, cy + 11, 2.5);
      drawDottedLine(mask, w, h, cx + 4, cy + 5, cx + 7, cy + 11, 2.5);
      drawDottedLine(mask, w, h, cx, cy + 5, cx, cy + 12, 2.5);
      break;
    case 'mushroom':
      // Spotted subterranean toadstool
      drawArc(mask, w, h, cx, cy, 10, 7, Math.PI, Math.PI * 2, true);
      drawCrispLine(mask, w, h, cx - 10, cy, cx + 10, cy, true);
      drawPolyline(mask, w, h, [[cx - 4, cy + 1], [cx - 3, cy + 10], [cx + 3, cy + 10], [cx + 4, cy + 1]], false, true);
      drawThickDisk(mask, w, h, cx - 4, cy - 4, 1.2);
      drawThickDisk(mask, w, h, cx + 3, cy - 3, 1.3);
      break;
    case 'crown':
      // Tiny 3-peak royal crown with jewel tips
      drawPolyline(
        mask, w, h,
        [[cx - 9, cy + 6], [cx - 10, cy - 4], [cx - 4, cy + 1], [cx, cy - 7], [cx + 4, cy + 1], [cx + 10, cy - 4], [cx + 9, cy + 6]],
        true,
        true
      );
      drawThickDisk(mask, w, h, cx, cy - 8, 1.2);
      drawThickDisk(mask, w, h, cx - 10, cy - 5, 1.0);
      drawThickDisk(mask, w, h, cx + 10, cy - 5, 1.0);
      break;
    case 'heart':
      // Faceted mini crystal heart
      drawBezier(mask, w, h, cx, cy - 3, cx - 5, cy - 10, cx - 12, cy - 3, cx, cy + 9, true);
      drawBezier(mask, w, h, cx, cy - 3, cx + 5, cy - 10, cx + 12, cy - 3, cx, cy + 9, true);
      drawStar(mask, w, h, cx, cy - 1, 2);
      break;
    case 'shrimp':
      // Cute curved shrimp (nod to Креветочка Руся!)
      drawArc(mask, w, h, cx, cy + 1, 8, 7, -Math.PI * 0.85, Math.PI * 0.65, true);
      drawArc(mask, w, h, cx + 1, cy + 1, 4.5, 4, -Math.PI * 0.7, Math.PI * 0.5, false);
      drawPolyline(mask, w, h, [[cx - 6, cy - 4], [cx - 12, cy - 8], [cx - 10, cy - 2]], false, false);
      drawPolyline(mask, w, h, [[cx - 3, cy + 7], [cx - 8, cy + 10], [cx - 4, cy + 11]], false, true);
      break;
  }
}

/** Generates a handcrafted Endless Procedural Rift map with 8 sculptural monuments, 4 ornamental frames, corner Easter eggs & Depth Floors! */
export function createProceduralRiftLevel(
  seed = Math.floor(1000 + Math.random() * 8999),
  floor = 1
): LevelDefinition {
  const safeFloor = Math.max(1, Math.floor(floor));
  let s = (seed + safeFloor * 7919) | 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const palettes = [
    {
      bgHex: '#120a1f', bgRgb: [18, 10, 31] as [number, number, number], emptyRgb: [6, 4, 11] as [number, number, number],
      softRgb: [42, 22, 64] as [number, number, number], clayRgb: [64, 34, 92] as [number, number, number],
      stoneRgb: [58, 52, 96] as [number, number, number], obsidianRgb: [88, 28, 108] as [number, number, number],
      artGlowRgb: [228, 186, 255] as [number, number, number], accentHex: '#c87eff'
    },
    {
      bgHex: '#081819', bgRgb: [8, 24, 25] as [number, number, number], emptyRgb: [3, 8, 10] as [number, number, number],
      softRgb: [18, 52, 54] as [number, number, number], clayRgb: [28, 72, 76] as [number, number, number],
      stoneRgb: [42, 66, 86] as [number, number, number], obsidianRgb: [28, 42, 82] as [number, number, number],
      artGlowRgb: [152, 255, 242] as [number, number, number], accentHex: '#52ffe8'
    },
    {
      bgHex: '#1c0f0a', bgRgb: [28, 15, 10] as [number, number, number], emptyRgb: [9, 5, 4] as [number, number, number],
      softRgb: [64, 32, 22] as [number, number, number], clayRgb: [92, 46, 28] as [number, number, number],
      stoneRgb: [78, 56, 48] as [number, number, number], obsidianRgb: [84, 24, 36] as [number, number, number],
      artGlowRgb: [255, 214, 152] as [number, number, number], accentHex: '#ff9e42'
    },
    {
      bgHex: '#091220', bgRgb: [9, 18, 32] as [number, number, number], emptyRgb: [4, 7, 14] as [number, number, number],
      softRgb: [22, 44, 74] as [number, number, number], clayRgb: [32, 62, 102] as [number, number, number],
      stoneRgb: [52, 74, 112] as [number, number, number], obsidianRgb: [24, 34, 76] as [number, number, number],
      artGlowRgb: [176, 228, 255] as [number, number, number], accentHex: '#63c8ff'
    },
    {
      bgHex: '#19140a', bgRgb: [25, 20, 10] as [number, number, number], emptyRgb: [8, 7, 4] as [number, number, number],
      softRgb: [56, 44, 20] as [number, number, number], clayRgb: [82, 64, 28] as [number, number, number],
      stoneRgb: [76, 68, 50] as [number, number, number], obsidianRgb: [68, 40, 26] as [number, number, number],
      artGlowRgb: [255, 238, 168] as [number, number, number], accentHex: '#ffd166'
    },
    {
      bgHex: '#1c0910', bgRgb: [28, 9, 16] as [number, number, number], emptyRgb: [9, 3, 6] as [number, number, number],
      softRgb: [62, 22, 34] as [number, number, number], clayRgb: [88, 30, 48] as [number, number, number],
      stoneRgb: [72, 42, 60] as [number, number, number], obsidianRgb: [78, 16, 46] as [number, number, number],
      artGlowRgb: [255, 186, 206] as [number, number, number], accentHex: '#ff5d8f'
    }
  ];

  const MONUMENTS: { ru: string; en: string }[] = [
    { ru: 'Древний Скарабей', en: 'Ancient Scarab' },
    { ru: 'Всевидящее Око', en: 'All-Seeing Eye' },
    { ru: 'Звёздный Череп', en: 'Starlight Skull' },
    { ru: 'Корона Матки', en: 'Queen’s Crown' },
    { ru: 'Кристальное Сердце', en: 'Crystal Heart' },
    { ru: 'Храмовая Сова', en: 'Temple Owl' },
    { ru: 'Монолит Чужих', en: 'Alien Monolith' },
    { ru: 'Рунное Древо', en: 'Rune Tree' }
  ];

  const palette = palettes[Math.abs(seed + safeFloor) % palettes.length];
  const monumentIdx = Math.abs(seed + safeFloor * 3) % MONUMENTS.length;
  const frameStyle = Math.abs(seed + safeFloor * 5) % 4;
  const mon = MONUMENTS[monumentIdx];

  const width = 660;
  const height = 420;
  const allEggKinds: ('cat' | 'ufo' | 'mushroom' | 'crown' | 'heart' | 'shrimp')[] = [
    'cat', 'ufo', 'mushroom', 'crown', 'heart', 'shrimp'
  ];
  const eggCount = 2 + (Math.abs(seed + safeFloor) % 2); // 2 or 3 corner mini-Easter-eggs!
  const cornerSlots: [number, number][] = [
    [Math.round(width * 0.16), Math.round(height * 0.21)],
    [Math.round(width * 0.84), Math.round(height * 0.21)],
    [Math.round(width * 0.16), Math.round(height * 0.79)],
    [Math.round(width * 0.84), Math.round(height * 0.79)]
  ];
  // Shuffle slots & kinds deterministically using seed
  const shuffledSlots = [...cornerSlots].sort(() => rnd() - 0.5);
  const shuffledKinds = [...allEggKinds].sort(() => rnd() - 0.5);
  const riftEasterEggs: { x: number; y: number; kind: 'cat' | 'ufo' | 'mushroom' | 'crown' | 'heart' | 'shrimp' }[] = [];
  for (let i = 0; i < eggCount; i++) {
    const [ex, ey] = shuffledSlots[i];
    riftEasterEggs.push({
      x: ex + Math.round((rnd() - 0.5) * 16),
      y: ey + Math.round((rnd() - 0.5) * 12),
      kind: shuffledKinds[i]
    });
  }

  return {
    id: `rift-${seed}-f${safeFloor}`,
    levelIndex: 6,
    riftFloor: safeFloor,
    riftEasterEggs,
    name: `Разлом · Этаж ${safeFloor}`,
    nameEn: `Abyssal Rift · Floor ${safeFloor}`,
    subtitle: `${mon.ru} · сид #${seed} · тайные мини-реликвии`,
    subtitleEn: `${mon.en} · seed #${seed} · hidden corner relics`,
    width,
    height,
    crystalCount: 84 + Math.min(36, (safeFloor - 1) * 6),
    difficulty: Number((1.4 + Math.min(0.85, (safeFloor - 1) * 0.1)).toFixed(2)),
    difficultyLabel: safeFloor >= 4 ? 'extreme' : 'hard',
    rockHpMult: Number((1.15 + Math.min(1.1, (safeFloor - 1) * 0.12)).toFixed(2)),
    outpostCount: safeFloor >= 2 ? 2 : 1,
    parasiteCount: Math.min(8, 2 + safeFloor),
    palette,
    generateArt: (w: number, h: number): Uint8Array => {
      const mask = new Uint8Array(w * h);
      const cx = Math.floor(w * 0.5);
      const cy = Math.floor(h * 0.5);
      const s = Math.min(w / 440, h / 280);
      const hw = w * 0.452;
      const hh = h * 0.452;

      // 1. Sculpted Watertight Outer Frame (4 distinct architectural silhouettes)
      if (frameStyle === 0) {
        // Gothic Pointed Temple Arch
        drawWatertightFrame(mask, w, h, [
          [cx, cy - hh], [cx + hw * 0.42, cy - hh * 0.84], [cx + hw * 0.84, cy - hh * 0.52],
          [cx + hw * 0.96, cy - hh * 0.08], [cx + hw, cy + hh * 0.58], [cx + hw * 0.90, cy + hh * 0.96],
          [cx - hw * 0.90, cy + hh * 0.96], [cx - hw, cy + hh * 0.58], [cx - hw * 0.96, cy - hh * 0.08],
          [cx - hw * 0.84, cy - hh * 0.52], [cx - hw * 0.42, cy - hh * 0.84]
        ], 2.4 * s, true);
      } else if (frameStyle === 1) {
        // Faceted Crystal Octagon with notched spurs
        drawWatertightFrame(mask, w, h, [
          [cx - hw * 0.58, cy - hh * 0.96], [cx, cy - hh], [cx + hw * 0.58, cy - hh * 0.96],
          [cx + hw * 0.98, cy - hh * 0.48], [cx + hw, cy], [cx + hw * 0.98, cy + hh * 0.48],
          [cx + hw * 0.58, cy + hh * 0.96], [cx, cy + hh], [cx - hw * 0.58, cy + hh * 0.96],
          [cx - hw * 0.98, cy + hh * 0.48], [cx - hw, cy], [cx - hw * 0.98, cy - hh * 0.48]
        ], 2.4 * s, true);
      } else if (frameStyle === 2) {
        // Royal Heraldic Crest Shield
        drawWatertightFrame(mask, w, h, [
          [cx, cy - hh], [cx + hw * 0.28, cy - hh * 0.86], [cx + hw * 0.64, cy - hh * 0.96],
          [cx + hw * 0.96, cy - hh * 0.60], [cx + hw, cy + hh * 0.08], [cx + hw * 0.82, cy + hh * 0.68],
          [cx + hw * 0.36, cy + hh * 0.92], [cx, cy + hh], [cx - hw * 0.36, cy + hh * 0.92],
          [cx - hw * 0.82, cy + hh * 0.68], [cx - hw, cy + hh * 0.08], [cx - hw * 0.96, cy - hh * 0.60],
          [cx - hw * 0.64, cy - hh * 0.96], [cx - hw * 0.28, cy - hh * 0.86]
        ], 2.3 * s, true);
      } else {
        // Stepped Ziggurat Relic Frame
        drawWatertightFrame(mask, w, h, [
          [cx - hw * 0.72, cy - hh * 0.96], [cx + hw * 0.72, cy - hh * 0.96],
          [cx + hw * 0.72, cy - hh * 0.78], [cx + hw * 0.94, cy - hh * 0.78],
          [cx + hw * 0.94, cy - hh * 0.36], [cx + hw, cy - hh * 0.36],
          [cx + hw, cy + hh * 0.36], [cx + hw * 0.94, cy + hh * 0.36],
          [cx + hw * 0.94, cy + hh * 0.78], [cx + hw * 0.72, cy + hh * 0.78],
          [cx + hw * 0.72, cy + hh * 0.96], [cx - hw * 0.72, cy + hh * 0.96],
          [cx - hw * 0.72, cy + hh * 0.78], [cx - hw * 0.94, cy + hh * 0.78],
          [cx - hw * 0.94, cy + hh * 0.36], [cx - hw, cy + hh * 0.36],
          [cx - hw, cy - hh * 0.36], [cx - hw * 0.94, cy - hh * 0.36],
          [cx - hw * 0.94, cy - hh * 0.78], [cx - hw * 0.72, cy - hh * 0.78]
        ], 2.3 * s, false);
      }

      // 2. Sculptural Center Monument (8 distinct recognizable pixel-art centerpieces!)
      switch (monumentIdx) {
        case 0: {
          // ANCIENT SCARAB: armored split carapace + mandibles holding solar orb + spread wings
          drawArc(mask, w, h, cx, cy - 82 * s, 14 * s, 14 * s, 0, Math.PI * 2, true);
          drawThickDisk(mask, w, h, cx, cy - 82 * s, 4 * s);
          drawMirrorThickBezier(mask, w, h, cx, 22 * s, cy - 56 * s, 52 * s, cy - 78 * s, 46 * s, cy - 104 * s, 20 * s, cy - 98 * s, 2.4 * s, 1.3 * s);
          drawMirrorThickBezier(mask, w, h, cx, 18 * s, cy - 52 * s, 60 * s, cy - 38 * s, 62 * s, cy + 44 * s, 22 * s, cy + 70 * s, 2.6 * s, 1.8 * s);
          drawMirrorThickBezier(mask, w, h, cx, 66 * s, cy - 38 * s, 118 * s, cy - 82 * s, 158 * s, cy - 54 * s, 162 * s, cy - 8 * s, 2.6 * s, 1.4 * s);
          drawMirrorBezier(mask, w, h, cx, 160 * s, cy - 6 * s, 134 * s, cy + 16 * s, 96 * s, cy + 16 * s, 72 * s, cy + 6 * s, true);
          drawMirrorBezier(mask, w, h, cx, 70 * s, cy + 20 * s, 126 * s, cy + 22 * s, 144 * s, cy + 56 * s, 102 * s, cy + 74 * s, true);
          drawMirrorBezier(mask, w, h, cx, 78 * s, cy - 22 * s, 114 * s, cy - 42 * s, 136 * s, cy - 30 * s, 148 * s, cy - 14 * s);
          break;
        }
        case 1: {
          // ALL-SEEING EYE: thick almond lids, glowing ringed iris, diamond pupil, radiating sunbeams
          drawMirrorThickBezier(mask, w, h, cx, 16 * s, cy - 56 * s, 78 * s, cy - 54 * s, 132 * s, cy - 26 * s, 158 * s, cy, 2.8 * s, 1.5 * s);
          drawMirrorThickBezier(mask, w, h, cx, 16 * s, cy + 56 * s, 78 * s, cy + 54 * s, 132 * s, cy + 26 * s, 158 * s, cy, 2.8 * s, 1.5 * s);
          drawMirrorBezier(mask, w, h, cx, 32 * s, cy - 38 * s, 74 * s, cy - 34 * s, 114 * s, cy - 16 * s, 138 * s, cy, false);
          drawMirrorBezier(mask, w, h, cx, 32 * s, cy + 38 * s, 74 * s, cy + 34 * s, 114 * s, cy + 16 * s, 138 * s, cy, false);
          drawArc(mask, w, h, cx, cy, 42 * s, 42 * s, 0.28, Math.PI - 0.28, true);
          drawArc(mask, w, h, cx, cy, 42 * s, 42 * s, Math.PI + 0.28, Math.PI * 2 - 0.28, true);
          for (let i = -3; i <= 3; i++) {
            const ang = -Math.PI * 0.5 + i * 0.28;
            drawThickLine(mask, w, h, cx + Math.cos(ang) * 68 * s, cy + Math.sin(ang) * 68 * s, cx + Math.cos(ang) * 102 * s, cy + Math.sin(ang) * 102 * s, 2.0 * s, 0.9 * s);
            drawThickLine(mask, w, h, cx + Math.cos(-ang) * 68 * s, cy + Math.sin(-ang) * 68 * s, cx + Math.cos(-ang) * 102 * s, cy + Math.sin(-ang) * 102 * s, 2.0 * s, 0.9 * s);
          }
          break;
        }
        case 2: {
          // STARLIGHT SKULL: sculptural dome, hollow eyes with stars, cheekbones & twin crossed bones
          drawMirrorThickBezier(mask, w, h, cx, 10 * s, cy - 92 * s, 68 * s, cy - 90 * s, 96 * s, cy - 42 * s, 82 * s, cy + 8 * s, 2.8 * s, 2.2 * s);
          drawMirrorThickBezier(mask, w, h, cx, 82 * s, cy + 8 * s, 88 * s, cy + 30 * s, 64 * s, cy + 44 * s, 52 * s, cy + 52 * s, 2.2 * s, 1.8 * s);
          drawMirrorThickBezier(mask, w, h, cx, 50 * s, cy + 52 * s, 48 * s, cy + 80 * s, 32 * s, cy + 92 * s, 12 * s, cy + 94 * s, 2.0 * s, 1.6 * s);
          // Eye sockets & inner twinkle stars
          for (const side of [-1, 1]) {
            drawArc(mask, w, h, cx + side * 36 * s, cy - 16 * s, 18 * s, 16 * s, 0, Math.PI * 2, true);
            drawStar(mask, w, h, cx + side * 36 * s, cy - 16 * s, 5);
            // Crossed bone tips flanking skull
            drawThickLine(mask, w, h, cx + side * 98 * s, cy - 44 * s, cx + side * 144 * s, cy - 72 * s, 2.2 * s, 2.6 * s);
            drawThickLine(mask, w, h, cx + side * 98 * s, cy + 44 * s, cx + side * 144 * s, cy + 72 * s, 2.2 * s, 2.6 * s);
            drawThickDisk(mask, w, h, cx + side * 148 * s, cy - 76 * s, 4 * s);
            drawThickDisk(mask, w, h, cx + side * 148 * s, cy + 76 * s, 4 * s);
          }
          // Tooth vertical struts on jaw
          for (let tx = -24; tx <= 24; tx += 12) {
            drawCrispLine(mask, w, h, cx + tx * s, cy + 68 * s, cx + tx * s, cy + 86 * s, true);
          }
          break;
        }
        case 3: {
          // QUEEN'S CROWN: majestic 5-spire diadem + orb jewels + winged royal filigree
          const baseY = cy + 52 * s;
          drawThickLine(mask, w, h, cx - 104 * s, baseY, cx + 104 * s, baseY, 2.6 * s, 2.6 * s);
          drawThickLine(mask, w, h, cx - 96 * s, baseY + 14 * s, cx + 96 * s, baseY + 14 * s, 2.0 * s, 2.0 * s);
          // 5 royal spires with wide navigable gaps
          drawPolyline(mask, w, h, [
            [cx - 104 * s, baseY - 6 * s], [cx - 128 * s, cy - 48 * s], [cx - 72 * s, cy - 4 * s],
            [cx - 56 * s, cy - 76 * s], [cx - 24 * s, cy - 26 * s]
          ], false, true);
          drawPolyline(mask, w, h, [
            [cx + 104 * s, baseY - 6 * s], [cx + 128 * s, cy - 48 * s], [cx + 72 * s, cy - 4 * s],
            [cx + 56 * s, cy - 76 * s], [cx + 24 * s, cy - 26 * s]
          ], false, true);
          drawThickLine(mask, w, h, cx - 18 * s, cy - 42 * s, cx, cy - 96 * s, 2.4 * s, 1.4 * s);
          drawThickLine(mask, w, h, cx + 18 * s, cy - 42 * s, cx, cy - 96 * s, 2.4 * s, 1.4 * s);
          // Jewel orbs on tips
          drawThickDisk(mask, w, h, cx, cy - 100 * s, 5.5 * s);
          for (const side of [-1, 1]) {
            drawThickDisk(mask, w, h, cx + side * 56 * s, cy - 82 * s, 4.5 * s);
            drawThickDisk(mask, w, h, cx + side * 130 * s, cy - 54 * s, 4.5 * s);
            drawArc(mask, w, h, cx + side * 44 * s, baseY + 7 * s, 6 * s, 4 * s, 0, Math.PI * 2, false);
          }
          break;
        }
        case 4: {
          // CRYSTAL HEART: giant faceted gemstone heart + inner shard veins + orbit stars
          drawMirrorThickBezier(mask, w, h, cx, 8 * s, cy - 46 * s, 46 * s, cy - 104 * s, 134 * s, cy - 74 * s, 120 * s, cy - 6 * s, 2.6 * s, 2.2 * s);
          drawMirrorThickBezier(mask, w, h, cx, 120 * s, cy - 6 * s, 108 * s, cy + 44 * s, 54 * s, cy + 72 * s, 8 * s, cy + 98 * s, 2.4 * s, 1.8 * s);
          // Inner faceted prism ribs
          drawMirrorBezier(mask, w, h, cx, 26 * s, cy - 40 * s, 58 * s, cy - 72 * s, 96 * s, cy - 50 * s, 92 * s, cy - 8 * s, true);
          drawMirrorBezier(mask, w, h, cx, 92 * s, cy - 8 * s, 78 * s, cy + 32 * s, 44 * s, cy + 54 * s, 18 * s, cy + 72 * s, true);
          for (const side of [-1, 1]) {
            drawStar(mask, w, h, cx + side * 144 * s, cy - 28 * s, 5);
            drawStar(mask, w, h, cx + side * 124 * s, cy + 48 * s, 4);
          }
          break;
        }
        case 5: {
          // TEMPLE OWL: grand feathered wings + horned brow + glowing eyes
          drawMirrorThickBezier(mask, w, h, cx, 14 * s, cy - 76 * s, 44 * s, cy - 96 * s, 58 * s, cy - 84 * s, 48 * s, cy - 56 * s, 2.2 * s, 1.6 * s);
          for (const side of [-1, 1]) {
            drawArc(mask, w, h, cx + side * 24 * s, cy - 50 * s, 12 * s, 12 * s, 0, Math.PI * 2, true);
            drawThickDisk(mask, w, h, cx + side * 24 * s, cy - 50 * s, 3.2 * s);
          }
          drawPolyline(mask, w, h, [[cx - 7 * s, cy - 38 * s], [cx, cy - 26 * s], [cx + 7 * s, cy - 38 * s]], false, true);
          // Sweeping layered owl wings
          drawMirrorThickBezier(mask, w, h, cx, 46 * s, cy - 42 * s, 108 * s, cy - 78 * s, 156 * s, cy - 44 * s, 166 * s, cy + 4 * s, 2.8 * s, 1.4 * s);
          drawMirrorBezier(mask, w, h, cx, 166 * s, cy + 4 * s, 138 * s, cy + 28 * s, 96 * s, cy + 34 * s, 58 * s, cy + 16 * s, true);
          drawMirrorBezier(mask, w, h, cx, 56 * s, cy + 28 * s, 112 * s, cy + 44 * s, 142 * s, cy + 62 * s, 124 * s, cy + 76 * s, true);
          drawMirrorBezier(mask, w, h, cx, 124 * s, cy + 76 * s, 84 * s, cy + 78 * s, 46 * s, cy + 68 * s, 24 * s, cy + 84 * s, true);
          drawMirrorBezier(mask, w, h, cx, 74 * s, cy - 22 * s, 116 * s, cy - 34 * s, 138 * s, cy - 18 * s, 148 * s, cy + 2 * s);
          break;
        }
        case 6: {
          // ALIEN MONOLITH: twin floating obelisks, central star-saucer & crop-circle glyph rings
          for (const side of [-1, 1]) {
            drawWatertightFrame(mask, w, h, [
              [cx + side * 78 * s, cy - 78 * s], [cx + side * 112 * s, cy - 58 * s],
              [cx + side * 118 * s, cy + 64 * s], [cx + side * 72 * s, cy + 64 * s]
            ], 1.8 * s, false);
            drawDottedLine(mask, w, h, cx + side * 95 * s, cy - 50 * s, cx + side * 95 * s, cy + 48 * s, 4 * s);
            drawArc(mask, w, h, cx + side * 146 * s, cy, 18 * s, 18 * s, 0, Math.PI * 2, true);
            drawStar(mask, w, h, cx + side * 146 * s, cy, 5);
          }
          // Hovering upper saucer & lower energy altar
          drawArc(mask, w, h, cx, cy - 68 * s, 44 * s, 14 * s, 0, Math.PI * 2, true);
          drawArc(mask, w, h, cx, cy - 76 * s, 22 * s, 14 * s, Math.PI, Math.PI * 2, true);
          drawArc(mask, w, h, cx, cy + 72 * s, 48 * s, 18 * s, 0.25, Math.PI - 0.25, true);
          drawArc(mask, w, h, cx, cy + 72 * s, 28 * s, 10 * s, 0, Math.PI * 2, false);
          break;
        }
        default: {
          // RUNE TREE: twin gnarled boughs embracing the nest, canopy dome & anchoring roots
          drawMirrorThickBezier(mask, w, h, cx, 26 * s, cy + 16 * s, 32 * s, cy - 18 * s, 46 * s, cy - 42 * s, 118 * s, cy - 64 * s, 3.0 * s, 1.4 * s);
          drawMirrorThickBezier(mask, w, h, cx, 42 * s, cy - 30 * s, 86 * s, cy - 66 * s, 128 * s, cy - 44 * s, 152 * s, cy - 12 * s, 2.2 * s, 1.2 * s);
          drawMirrorThickBezier(mask, w, h, cx, 26 * s, cy + 28 * s, 48 * s, cy + 56 * s, 96 * s, cy + 76 * s, 142 * s, cy + 72 * s, 2.8 * s, 1.2 * s);
          drawArc(mask, w, h, cx, cy - 58 * s, 72 * s, 34 * s, Math.PI * 1.08, Math.PI * 1.92, true);
          for (const side of [-1, 1]) {
            drawDottedLine(mask, w, h, cx + side * 96 * s, cy - 52 * s, cx + side * 96 * s, cy - 16 * s, 3.6 * s);
            drawStar(mask, w, h, cx + side * 96 * s, cy - 10 * s, 4);
            drawDottedLine(mask, w, h, cx + side * 134 * s, cy - 14 * s, cx + side * 134 * s, cy + 24 * s, 3.6 * s);
            drawStar(mask, w, h, cx + side * 134 * s, cy + 30 * s, 4);
          }
          break;
        }
      }

      // 3. Stamp 2–3 hidden corner mini-Easter-egg pixel sculptures!
      for (const egg of riftEasterEggs) {
        drawRiftMiniEasterEgg(mask, w, h, egg.x, egg.y, egg.kind);
      }

      // Guarantee crisp open Nest chamber at center
      eraseCircle(mask, w, h, cx, cy, 13 * s);
      return mask;
    }
  };
}
