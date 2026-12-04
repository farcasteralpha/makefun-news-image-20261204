// news-image-20261204 — "The World in One Day"
// Draws a 1024x1024 newspaper-atlas image summing up Friday 4 December 2026:
// a masthead, a world map with six numbered story pins, six story panels and a
// markets ticker. Pure Node 22 stdlib: the PNG is encoded by hand (zlib + CRC32),
// all text is drawn with an original 5x7 bitmap font, all shapes are drawn pixel
// by pixel. No network, no randomness, no time — the output is byte-identical
// on every run.
//
// Stories (all reported on 4 December 2026, cross-checked in at least two
// independent news round-ups / outlets):
//  1. Kyiv holds a day of mourning for 13 people killed in strikes on 2-3 Dec.
//  2. Edmundo Gonzalez returns to Venezuela after two years in exile.
//  3. India's RBI surprises with a 50bp hike, repo rate 5.50% -> 6.00%.
//  4. Nvidia chief Jensen Huang faces the US Senate over chips smuggled to China.
//  5. About 500 international troops are set to deploy to Gaza within 60 days.
//  6. Serbia's ruling party boycotts the 27 Dec presidential election.
// Ticker: oil down ~$2, bitcoin near $52,600, Nikkei tops 62,000, Sydney 39C
// heatwave, Kim Jong Un home by train, Sara Duterte testifies, Gaia maps the
// Milky Way, Hanukkah begins at sundown, Berlin sends IRIS-T missiles to Kyiv.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER = [248, 243, 230];
const INK = [22, 40, 62];
const RED = [179, 39, 30];
const TEAL = [31, 111, 107];
const GOLD = [200, 155, 60];
const OCEAN = [215, 229, 234];
const LAND = [138, 168, 160];
const LAND_DARK = [110, 142, 134];
const WHITE = [255, 255, 255];
const CARD = [255, 255, 255];
const MUTED = [90, 100, 110];
const NAVY = [18, 34, 56];

// ---- pixel buffer ----
const px = new Uint8Array(W * H * 3);
function fill(c: number[]) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function setPx(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
}
function border(x: number, y: number, w: number, h: number, c: number[], t = 2) {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}
function hline(x0: number, x1: number, y: number, c: number[], t = 1) {
  for (let yy = y; yy < y + t; yy++)
    for (let xx = x0; xx <= x1; xx++) setPx(xx, yy, c);
}
function vline(x: number, y0: number, y1: number, c: number[], t = 1) {
  for (let xx = x; xx < x + t; xx++)
    for (let yy = y0; yy <= y1; yy++) setPx(xx, yy, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: number[]) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(x, y, c);
}
function ring(cx: number, cy: number, r: number, c: number[], t = 2) {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++)
      setPx(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
  }
}
function poly(points: number[][], c: number[]) {
  // scanline fill
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) setPx(x, y, c);
  }
}

// ---- 5x7 bitmap font (original patterns) ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "•": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: number[]) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1")
          rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function drawCentered(y: number, s: string, scale: number, c: number[]) {
  drawText(Math.round((W - textWidth(s, scale)) / 2), y, s, scale, c);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + (cur ? " " : "") + w).length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? cur + " " + w : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- map projection ----
const MAP = { x: 48, y: 178, w: 928, h: 246 };
function proj(lon: number, lat: number): [number, number] {
  return [
    MAP.x + ((lon + 180) / 360) * MAP.w,
    MAP.y + ((75 - lat) / 135) * MAP.h,
  ];
}
const CONTINENTS: number[][][] = [
  // North America (arctic bulge trimmed so the east coast reads clearly)
  [[-168, 66], [-140, 70], [-120, 71], [-100, 73], [-85, 68], [-75, 62], [-60, 47], [-70, 42], [-75, 35], [-80, 26], [-90, 21], [-97, 16], [-105, 20], [-115, 28], [-125, 40], [-125, 49], [-140, 60], [-155, 58], [-165, 60]],
  // South America
  [[-80, 10], [-75, 5], [-60, 0], [-50, -5], [-40, -10], [-35, -15], [-45, -25], [-55, -35], [-65, -45], [-70, -55], [-70, -35], [-75, -20], [-80, -5]],
  // Europe
  [[-10, 36], [-5, 44], [0, 48], [5, 55], [10, 58], [18, 56], [25, 60], [30, 62], [30, 70], [20, 70], [12, 65], [5, 60], [-2, 50], [-10, 43]],
  // Africa
  [[-17, 15], [-10, 30], [0, 35], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [48, 0], [40, -10], [35, -20], [30, -30], [20, -35], [15, -25], [12, -15], [9, 4], [-8, 4], [-15, 10]],
  // Asia
  [[30, 70], [60, 70], [90, 75], [120, 73], [150, 70], [170, 66], [178, 65], [160, 60], [140, 55], [130, 45], [127, 40], [120, 32], [110, 20], [105, 10], [100, 8], [95, 15], [90, 22], [80, 15], [75, 8], [70, 20], [60, 25], [55, 28], [50, 30], [45, 30], [40, 36], [35, 36], [30, 36]],
  // Australia
  [[113, -22], [114, -30], [120, -34], [130, -32], [140, -38], [150, -37], [153, -27], [146, -19], [142, -11], [135, -12], [130, -13], [122, -14], [114, -20]],
];

// ---- pictograms (drawn inside a 56x56 box at ox,oy) ----
function iconCandle(ox: number, oy: number) {
  rect(ox + 24, oy + 30, 8, 20, INK); // candle
  rect(ox + 20, oy + 26, 16, 4, INK); // rim
  poly([[ox + 28, oy + 6], [ox + 34, oy + 18], [ox + 28, oy + 24], [ox + 22, oy + 18]], GOLD); // flame
  rect(ox + 8, oy + 50, 40, 3, MUTED); // base
}
function iconPlane(ox: number, oy: number) {
  poly([[ox + 6, oy + 34], [ox + 28, oy + 14], [ox + 34, oy + 20], [ox + 50, oy + 22], [ox + 34, oy + 28], [ox + 30, oy + 40], [ox + 24, oy + 34], [ox + 10, oy + 40]], TEAL);
  line(ox + 4, oy + 48, ox + 52, oy + 48, RED);
  line(ox + 10, oy + 52, ox + 46, oy + 52, RED);
}
function iconChart(ox: number, oy: number) {
  rect(ox + 8, oy + 40, 6, 12, TEAL);
  rect(ox + 18, oy + 32, 6, 20, TEAL);
  rect(ox + 28, oy + 24, 6, 28, RED);
  rect(ox + 38, oy + 14, 6, 38, RED);
  line(ox + 6, oy + 12, ox + 50, oy + 6, INK);
  poly([[ox + 50, oy + 6], [ox + 42, oy + 4], [ox + 44, oy + 12]], INK);
}
function iconChip(ox: number, oy: number) {
  rect(ox + 14, oy + 14, 28, 28, INK);
  rect(ox + 21, oy + 21, 14, 14, GOLD);
  for (let i = 0; i < 4; i++) {
    rect(ox + 16 + i * 8, oy + 6, 3, 8, INK);
    rect(ox + 16 + i * 8, oy + 42, 3, 8, INK);
    rect(ox + 6, oy + 16 + i * 8, 8, 3, INK);
    rect(ox + 42, oy + 16 + i * 8, 8, 3, INK);
  }
}
function iconHelmet(ox: number, oy: number) {
  poly([[ox + 8, oy + 34], [ox + 12, oy + 16], [ox + 28, oy + 8], [ox + 44, oy + 16], [ox + 48, oy + 34], [ox + 28, oy + 34]], TEAL);
  rect(ox + 6, oy + 34, 44, 4, TEAL);
  poly([[ox + 28, oy + 40], [ox + 32, oy + 48], [ox + 28, oy + 52], [ox + 24, oy + 48]], GOLD);
}
function iconBallot(ox: number, oy: number) {
  rect(ox + 12, oy + 18, 32, 30, INK);
  rect(ox + 22, oy + 12, 12, 6, INK);
  rect(ox + 14, oy + 40, 28, 4, RED);
  line(ox + 20, oy + 28, ox + 26, oy + 36, WHITE);
  line(ox + 26, oy + 36, ox + 36, oy + 22, WHITE);
  line(ox + 20, oy + 28, ox + 26, oy + 36, WHITE);
}

// ---- story data ----
type Story = {
  n: string;
  lon: number;
  lat: number;
  badgeDx: number;
  badgeDy: number;
  region: string;
  head: string[];
  sub: string;
  icon: (x: number, y: number) => void;
};
const STORIES: Story[] = [
  { n: "1", lon: 30.5, lat: 50.4, badgeDx: 20, badgeDy: -20, region: "UKRAINE", head: ["KYIV MOURNS", "13 KILLED"], sub: "Day of mourning after strikes; flags at half-mast.", icon: iconCandle },
  { n: "2", lon: -66.9, lat: 10.5, badgeDx: -22, badgeDy: -14, region: "VENEZUELA", head: ["GONZALEZ", "RETURNS HOME"], sub: "Exiled leader back after 2 years; crowds demand a vote.", icon: iconPlane },
  { n: "3", lon: 77.2, lat: 28.6, badgeDx: 20, badgeDy: -18, region: "INDIA", head: ["INDIA HIKES", "RATES TO 6%"], sub: "Surprise half-point rise; inflation tops 6%.", icon: iconChart },
  { n: "4", lon: -77.0, lat: 38.9, badgeDx: -22, badgeDy: -16, region: "UNITED STATES", head: ["NVIDIA CHIEF", "GRILLED"], sub: "Huang faces Senate over chips smuggled to China.", icon: iconChip },
  { n: "5", lon: 34.5, lat: 31.5, badgeDx: 20, badgeDy: 16, region: "GAZA", head: ["GAZA FORCE", "IN 60 DAYS"], sub: "About 500 international troops set to deploy.", icon: iconHelmet },
  { n: "6", lon: 20.5, lat: 44.8, badgeDx: -24, badgeDy: 14, region: "SERBIA", head: ["SERBIA VOTE", "UPENDED"], sub: "Ruling party boycotts presidential election.", icon: iconBallot },
];

// ---- compose ----
function draw() {
  fill(PAPER);
  // outer frame
  border(14, 14, W - 28, H - 28, INK, 3);
  border(22, 22, W - 44, H - 44, GOLD, 1);

  // masthead (centred title, red rule, date)
  drawCentered(40, "THE WORLD IN ONE DAY", 5, INK);
  // red rule with centre diamond
  hline(48, 976, 118, RED, 4);
  disc(512, 120, 7, RED);
  drawCentered(134, "FRIDAY, 4 DECEMBER 2026", 3, RED);
  drawCentered(162, "SIX STORIES THAT DEFINED THE DAY", 2, MUTED);

  // map band
  rect(48, 196, 928, 232, OCEAN);
  border(48, 196, 928, 232, INK, 2);
  // graticule
  for (let lon = -150; lon <= 150; lon += 30) {
    const [x] = proj(lon, 75);
    vline(Math.round(x), 196, 428, [190, 205, 212], 1);
  }
  for (let lat = 60; lat >= -45; lat -= 30) {
    const [, y] = proj(0, lat);
    hline(48, 976, Math.round(y), [190, 205, 212], 1);
  }
  for (const cont of CONTINENTS) {
    const pts = cont.map(([lo, la]) => proj(lo, la));
    poly(pts, LAND);
  }
  // map label
  drawText(60, 206, "WHERE THE DAY HAPPENED", 2, INK);
  // pins
  for (const s of STORIES) {
    const [x, y] = proj(s.lon, s.lat);
    const bx = Math.round(x + s.badgeDx);
    const by = Math.round(y + s.badgeDy);
    line(Math.round(x), Math.round(y), bx, by, RED);
    disc(Math.round(x), Math.round(y), 4, RED);
    disc(bx, by, 13, RED);
    ring(bx, by, 13, WHITE, 2);
    drawText(bx - 3, by - 7, s.n, 2, WHITE);
  }

  // story panels: 3 cols x 2 rows
  const pw = 304;
  const ph = 206;
  const gap = 8;
  const x0 = 48;
  const y0 = 444;
  STORIES.forEach((s, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = x0 + col * (pw + gap);
    const y = y0 + row * (ph + gap);
    rect(x, y, pw, ph, CARD);
    border(x, y, pw, ph, INK, 2);
    // region tag
    rect(x + 12, y + 12, textWidth(s.region, 1) + 12, 16, RED);
    drawText(x + 18, y + 15, s.region, 1, WHITE);
    // number badge
    disc(x + pw - 26, y + 26, 14, INK);
    drawText(x + pw - 29, y + 19, s.n, 2, WHITE);
    // icon
    s.icon(x + 14, y + 44);
    // headline
    s.head.forEach((ln, k) => drawText(x + 82, y + 52 + k * 26, ln, 2, INK));
    hline(x + 82, x + pw - 14, y + 52 + s.head.length * 26 + 2, GOLD, 3);
    // sub, wrapped at 23 chars so no line runs past the card edge, scale 2
    const lines = wrap(s.sub, 23);
    lines.forEach((ln, k) => drawText(x + 14, y + 122 + k * 26, ln, 2, [52, 62, 74]));
  });

  // ticker
  const ty = 892;
  rect(48, ty, 928, 92, NAVY);
  drawText(64, ty + 12, "OIL DOWN ABOUT $2  •  BITCOIN NEAR $52,600  •  NIKKEI TOPS 62,000", 2, WHITE);
  drawText(64, ty + 40, "SYDNEY 39C HEATWAVE  •  KIM HOME BY TRAIN  •  SARA DUTERTE TESTIFIES", 2, [220, 225, 232]);
  drawText(64, ty + 68, "GAIA MAPS THE MILKY WAY  •  HANUKKAH BEGINS  •  BERLIN SENDS IRIS-T", 2, GOLD);
  drawCentered(996, "THE WORLD IN ONE DAY  •  FRIDAY 4 DECEMBER 2026", 1, MUTED);
}

// ---- PNG encode ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

draw();
const png = encodePng();
const ROOT = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
