
import { tr, readLangPref, resolveLang, isRtl, objName, localeOf, LANGS, LANG_NATIVE, LAYER_KEY, LABEL_KEY, HINTS, type Lang, type LangPref } from "./i18n";
import { SKY_STARS, SKY_LINES, SKY_CONSTELLATIONS, SKY_STAR_NAMES } from "./skydata";
import { useGrokTheme, useEffect, useRef, useState, useMemo, type CSSProperties, type PointerEvent as ReactPointerEvent, type ChangeEvent, type KeyboardEvent, type ReactNode } from "grok/canvas";

type V3 = [number, number, number];
type ScaleMode = "log" | "true";

const D2R = Math.PI / 180;
const AU_KM = 149597870.7;
const DAY_MS = 86400000;

// JPL "Approximate Positions of the Planets", Table 1 (valid 1800-2050), J2000 ecliptic.
// [a, adot, e, edot, I, Idot, L, Ldot, peri, peridot, node, nodedot]
interface Body {
  key: string;
  name: string;
  el: number[];
  periodDays: number;
  radiusKm: number;
  px: number;
  color: string;
  dark: string;
  fact: string;
}

const BODIES: Body[] = [
  { key: "mercury", name: "Mercury", el: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081], periodDays: 87.969, radiusKm: 2439.7, px: 3.2, color: "#b5ada3", dark: "#5d574f", fact: "The smallest planet and the closest to the Sun. Its surface swings from about 430 °C in daylight to -180 °C at night." },
  { key: "venus", name: "Venus", el: [0.72333566, 0.00000390, 0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418], periodDays: 224.701, radiusKm: 6051.8, px: 5.2, color: "#e8c98a", dark: "#8a6a34", fact: "The hottest planet: a thick carbon-dioxide atmosphere traps heat at about 465 °C. It spins backwards, so the Sun rises in the west." },
  { key: "earth", name: "Earth", el: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.0, 0.0], periodDays: 365.256, radiusKm: 6371.0, px: 5.6, color: "#4f8fe0", dark: "#173a70", fact: "The only known world with liquid water on its surface and with life. It is shown at the Earth–Moon barycenter, within about 4,700 km of Earth's center." },
  { key: "mars", name: "Mars", el: [1.52371034, 0.00001847, 0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343], periodDays: 686.98, radiusKm: 3389.5, px: 4.2, color: "#d4643c", dark: "#6e2a15", fact: "The red planet, colored by iron-oxide dust. It hosts Olympus Mons, the tallest volcano known in the solar system." },
  { key: "jupiter", name: "Jupiter", el: [5.20288700, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106], periodDays: 4332.589, radiusKm: 69911, px: 11, color: "#d9b38c", dark: "#7a5436", fact: "The largest planet, more massive than all the others combined. Its Great Red Spot is a storm wider than Earth." },
  { key: "saturn", name: "Saturn", el: [9.53667594, -0.00125060, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794], periodDays: 10759.22, radiusKm: 58232, px: 9.5, color: "#e6d3a0", dark: "#8a7440", fact: "Its bright rings are made mostly of water ice, spanning about 280,000 km but often only tens of meters thick." },
  { key: "uranus", name: "Uranus", el: [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589], periodDays: 30688.5, radiusKm: 25362, px: 7.2, color: "#9fe0e3", dark: "#3d7f86", fact: "An ice giant tipped on its side, with an axial tilt of about 98°, so it rolls around the Sun." },
  { key: "neptune", name: "Neptune", el: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664], periodDays: 60182, radiusKm: 24622, px: 7, color: "#4a6fe0", dark: "#1d2f78", fact: "The farthest planet from the Sun, with the fastest winds in the solar system, over 2,000 km/h." },
  { key: "pluto", name: "Pluto", el: [39.48211675, -0.00031596, 0.24882730, 0.00005170, 17.14001206, 0.00004818, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482], periodDays: 90560, radiusKm: 1188.3, px: 2.8, color: "#c9ad93", dark: "#6b5646", fact: "A dwarf planet in the Kuiper belt. Its orbit is so elongated and tilted that it sometimes comes closer to the Sun than Neptune." },
];

const MOON = { key: "moon", name: "Moon", periodDays: 27.321661, radiusKm: 1737.4, px: 2.2, color: "#cfcfcf", dark: "#6a6a6a", fact: "Earth's only natural satellite. It is tidally locked, so the same side always faces Earth." };
const SUN_FACT = "The star at the center of the solar system. It holds 99.8% of the system's mass.";

const SPEEDS: { label: string; mult: number }[] = [
  { label: "1×", mult: 1 },
  { label: "1 h/s", mult: 3600 },
  { label: "1 d/s", mult: 86400 },
  { label: "1 wk/s", mult: 604800 },
  { label: "1 mo/s", mult: 2629746 },
  { label: "1 yr/s", mult: 31557600 },
];

function julianDate(ms: number): number {
  return ms / DAY_MS + 2440587.5;
}

function solveKepler(Mdeg: number, e: number): number {
  const es = (180 / Math.PI) * e;
  let E = Mdeg + es * Math.sin(Mdeg * D2R);
  for (let n = 0; n < 30; n++) {
    const dM = Mdeg - (E - es * Math.sin(E * D2R));
    const dE = dM / (1 - e * Math.cos(E * D2R));
    E += dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

interface Elem { a: number; e: number; I: number; w: number; O: number; M: number }

function elementsAt(el: number[], T: number): Elem {
  const a = el[0] + el[1] * T;
  const e = el[2] + el[3] * T;
  const I = (el[4] + el[5] * T) * D2R;
  const L = el[6] + el[7] * T;
  const peri = el[8] + el[9] * T;
  const node = el[10] + el[11] * T;
  let M = (L - peri) % 360;
  if (M > 180) M -= 360;
  if (M < -180) M += 360;
  return { a, e, I, w: (peri - node) * D2R, O: node * D2R, M };
}

function orbitPoint(k: Elem, Edeg: number): V3 {
  const E = Edeg * D2R;
  const xp = k.a * (Math.cos(E) - k.e);
  const yp = k.a * Math.sqrt(1 - k.e * k.e) * Math.sin(E);
  const cw = Math.cos(k.w), sw = Math.sin(k.w), cO = Math.cos(k.O), sO = Math.sin(k.O), cI = Math.cos(k.I), sI = Math.sin(k.I);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ];
}

function helioPos(el: number[], T: number): V3 {
  const k = elementsAt(el, T);
  return orbitPoint(k, solveKepler(k.M, k.e));
}

// Low-precision geocentric Moon position, ecliptic of date (treated as J2000 here).
function moonGeo(jd: number): V3 {
  // Truncated ELP/Meeus lunar series (ecliptic of date), good to a few arcminutes; then rotated to J2000.
  const T = (jd - 2451545.0) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  // D, M, M', F, coeff lon (1e-6 deg), coeff dist (km)
  const LR: number[][] = [
    [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
    [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
    [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
    [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
    [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
    [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  ];
  const B: number[][] = [
    [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271],
    [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  ];
  let sl = 0, sr = 0, sb = 0;
  for (const t of LR) {
    const a = (t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * D2R;
    const ee = t[1] !== 0 ? Math.pow(E, Math.abs(t[1])) : 1;
    sl += t[4] * ee * Math.sin(a);
    sr += t[5] * ee * Math.cos(a);
  }
  for (const t of B) {
    const a = (t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * D2R;
    const ee = t[1] !== 0 ? Math.pow(E, Math.abs(t[1])) : 1;
    sb += t[4] * ee * Math.sin(a);
  }
  const lon = (Lp + sl / 1e6) * D2R;
  const lat = (sb / 1e6) * D2R;
  const r = (385000.56 + sr / 1000) / AU_KM;
  // precess ecliptic of date to J2000 (small rotation about the ecliptic pole)
  const lonJ = lon - (1.396971 * T + 0.0003086 * T * T) * D2R;
  const v: V3 = [r * Math.cos(lat) * Math.cos(lonJ), r * Math.cos(lat) * Math.sin(lonJ), r * Math.sin(lat)];
  return v;
}

const len = (p: V3) => Math.hypot(p[0], p[1], p[2]);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function norm(a: V3): V3 { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

const LOG_K = 0.3;
function toScene(p: V3, mode: ScaleMode): V3 {
  if (mode === "true") return p;
  const r = len(p);
  if (r < 1e-12) return [0, 0, 0];
  return mul(p, Math.log(1 + r / LOG_K) / r);
}

const numLoc = (x: number, lang: Lang, digits?: number) => x.toLocaleString(localeOf(lang), digits === undefined ? undefined : { minimumFractionDigits: digits, maximumFractionDigits: digits });
function fmtKm(km: number, lang: Lang = "en"): string {
  return numLoc(Math.round(km), lang) + " " + tr(lang, "km");
}
function fmtAU(au: number, lang: Lang = "en"): string {
  const dg = au < 0.1 ? 5 : 3;
  return numLoc(Number(au.toFixed(dg)), lang, dg) + " " + tr(lang, "au");
}
function fmtPeriod(days: number, lang: Lang = "en"): string {
  if (days < 400) return numLoc(Number(days.toFixed(1)), lang, 1) + " " + tr(lang, "days");
  const y = days / 365.25;
  const dg = y < 20 ? 2 : 1;
  return numLoc(Number(y.toFixed(dg)), lang, dg) + " " + tr(lang, "years") + " (" + numLoc(Math.round(days), lang) + " " + tr(lang, "days") + ")";
}

interface Cam { yaw: number; pitch: number; dist: number; target: V3 }
interface Hit { key: string; x: number; y: number; r: number }

interface SimState {
  simMs: number;
  lastFrame: number;
  playing: boolean;
  speed: number;
  reverse: boolean;
  mode: ScaleMode;
  showPluto: boolean;
  showMoon: boolean;
  follow: string | null;
  cam: Cam;
  hits: Hit[];
  labelBoxes: { x: number; y: number; w: number; h: number }[];
  layers: Record<LayerId, boolean>;
  sceneReg: Record<string, V3>;
  helioReg: Record<string, V3>;
  beltA: Float32Array | null;
  beltK: Float32Array | null;
  earthClose: boolean;
  esatPts: Record<string, V3[]>;
  fly: { start: number; dur: number; fromT: V3; fromD: number; toD: number; fromYaw: number; fromPitch: number; toYaw: number | null; toPitch: number } | null;
  labels: Record<LabelCat, boolean>;
  showOrbits: boolean;
  labelAlpha: Record<string, number>;
  labelLast: number;
  tracking: boolean;
  anim: { start: number; dur: number; fT: V3; tT: V3; fD: number; tD: number; fY: number; tY: number; fP: number; tP: number } | null;
  uiSel: string | null;
  savedMode: ScaleMode | null;
  sky: {
    on: boolean; lat: number; lon: number;
    mode: "sensor" | "drag";
    q: number[] | null;
    qTarget: number[] | null;
    dragAz: number; dragAlt: number;
    heading: number; alt: number;
    sensorSeen: number;
    absolute: boolean;
  };
  /** Sky View: draw constellation lines, constellation names and bright-star names. */
  constellations: boolean;
  /** Active UI language (resolved from the language setting). */
  lang: Lang;
}

type LabelCat = "planets" | "moons" | "dwarfs" | "small" | "craft";
const LABEL_CATS: { id: LabelCat; label: string }[] = [
  { id: "planets", label: "Planets & Sun" },
  { id: "moons", label: "Moons" },
  { id: "dwarfs", label: "Dwarf planets" },
  { id: "small", label: "Asteroids & comets" },
  { id: "craft", label: "Spacecraft" },
];
const SMALL_TYPE_KEY: Record<string, string> = { "Asteroid": "tAsteroid", "Near-Earth asteroid": "tNea", "Dwarf planet": "tDwarf", "Comet": "tComet", "Meteoroid stream": "tStream" };
const ESAT_TYPE_KEY: Record<string, string> = {
  "Space station (representative orbit)": "tStation",
  "Space telescope (representative orbit)": "tTelescope",
  "Satellite constellation (representative)": "tSatConst",
  "Navigation satellites (representative)": "tNav",
  "Geostationary orbit (representative)": "tGeo",
};

function defaultLabels(): Record<LabelCat, boolean> {
  return { planets: true, moons: true, dwarfs: true, small: true, craft: true };
}
function labelCatOf(key: string): LabelCat {
  if (key === "sun" || (BODIES.some((b) => b.key === key) && key !== "pluto")) return "planets";
  if (key === "pluto") return "dwarfs";
  if (key === "moon" || key in MOON_INDEX) return "moons";
  if (key in SMALL_INDEX) return SMALL[SMALL_INDEX[key]].group === "dwarfs" ? "dwarfs" : "small";
  return "craft";
}

function defaultLayers(): Record<LayerId, boolean> {
  return { moons: true, asteroids: true, comets: true, dwarfs: true, craft: true, sats: true, belts: true, showers: true };
}


// ======================= Additional objects =======================
// Everything below uses the J2000 ecliptic frame, like the planets.

type LayerId = "moons" | "asteroids" | "comets" | "dwarfs" | "craft" | "sats" | "belts" | "showers";
const LAYER_LIST: { id: LayerId; label: string }[] = [
  { id: "moons", label: "Moons" },
  { id: "asteroids", label: "Asteroids" },
  { id: "comets", label: "Comets" },
  { id: "dwarfs", label: "Dwarf planets" },
  { id: "craft", label: "Spacecraft" },
  { id: "sats", label: "Earth satellites" },
  { id: "belts", label: "Belts" },
  { id: "showers", label: "Meteor showers" },
];

// Kepler ellipse from elements. Angles in degrees. Ecliptic J2000 orientation.
function keplerPos(a: number, e: number, iDeg: number, omDeg: number, wDeg: number, Mdeg: number): V3 {
  let M = Mdeg % 360;
  if (M > 180) M -= 360;
  if (M < -180) M += 360;
  const E = solveKepler(M, e) * D2R;
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);
  const w = wDeg * D2R, O = omDeg * D2R, I = iDeg * D2R;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ];
}

// ---- Natural satellites ----
// Osculating orbits in the ecliptic frame fitted to JPL Horizons planet-centered states at 2026-12-16 00:00 TDB
// (JD 2461390.5), propagated with a fixed two-body orbit. Positions are approximate away from that date.
// a in km; angles in degrees; n in degrees/day.
interface SatMoon { key: string; name: string; parent: string; a: number; e: number; i: number; om: number; w: number; M0: number; n: number; period: number; color: string; fact: string }
const MOON_EPOCH = 2461390.5;
const SAT_MOONS: SatMoon[] = [
  { key: "phobos", name: "Phobos", parent: "mars", a: 9378.4, e: 0.01538, i: 25.712, om: 83.781, w: 308.459, M0: 347.038, n: 1128.007841, period: 0.31915, color: "#a89a8c", fact: "The larger Martian moon orbits so close to Mars that it circles the planet three times a Martian day, rising in the west. It is slowly spiraling inward." },
  { key: "deimos", name: "Deimos", parent: "mars", a: 23458.7, e: 0.00032, i: 24.1, om: 81.658, w: 50.46, M0: 89.802, n: 285.13243, period: 1.26257, color: "#b8ab9c", fact: "The smaller, outer moon of Mars. From Mars it looks like a bright star." },
  { key: "io", name: "Io", parent: "jupiter", a: 421958.1, e: 0.00412, i: 2.233, om: 338.347, w: 354.413, M0: 95.954, n: 203.302399, period: 1.77076, color: "#e8d36a", fact: "The most volcanically active body in the solar system, kneaded by Jupiter's tides." },
  { key: "europa", name: "Europa", parent: "jupiter", a: 671206.5, e: 0.00914, i: 2.059, om: 326.269, w: 178.109, M0: 233.222, n: 101.335669, period: 3.55255, color: "#d9cbb5", fact: "An ice-covered moon with a global saltwater ocean underneath, a prime target in the search for life." },
  { key: "ganymede", name: "Ganymede", parent: "jupiter", a: 1070259.8, e: 0.00251, i: 2.344, om: 339.035, w: 357.102, M0: 285.869, n: 50.328354, period: 7.15303, color: "#a9a29a", fact: "The largest moon in the solar system, bigger than Mercury, and the only moon with its own magnetic field." },
  { key: "callisto", name: "Callisto", parent: "jupiter", a: 1882842.0, e: 0.00731, i: 1.952, om: 336.765, w: 34.07, M0: 46.332, n: 21.568789, period: 16.69078, color: "#8d847a", fact: "The outermost Galilean moon, with one of the most heavily cratered surfaces known." },
  { key: "mimas", name: "Mimas", parent: "saturn", a: 185959.1, e: 0.01736, i: 29.589, om: 170.229, w: 235.978, M0: 208.281, n: 380.243958, period: 0.94676, color: "#c8c6c0", fact: "Its huge Herschel crater makes it look like the Death Star. Its gravity helps carve the Cassini Division in Saturn's rings." },
  { key: "enceladus", name: "Enceladus", parent: "saturn", a: 238358.7, e: 0.00561, i: 28.045, om: 169.539, w: 229.018, M0: 39.795, n: 262.02444, period: 1.37392, color: "#e6eef2", fact: "A bright icy moon that sprays water plumes from its south pole, feeding Saturn's E ring." },
  { key: "tethys", name: "Tethys", parent: "saturn", a: 294902.9, e: 0.00065, i: 28.406, om: 171.708, w: 275.235, M0: 349.594, n: 190.40127, period: 1.89074, color: "#d6d4ce", fact: "An icy moon with the huge Odysseus crater and a canyon, Ithaca Chasma, that runs three quarters of the way around it." },
  { key: "dione", name: "Dione", parent: "saturn", a: 377554.4, e: 0.00256, i: 28.026, om: 169.555, w: 275.684, M0: 328.431, n: 131.437439, period: 2.73895, color: "#cfcdc7", fact: "An icy moon with bright ice cliffs on its trailing side, once thought to be wispy streaks." },
  { key: "rhea", name: "Rhea", parent: "saturn", a: 527113.1, e: 0.00109, i: 28.281, om: 169.951, w: 162.266, M0: 357.91, n: 79.676938, period: 4.51825, color: "#c9c7c1", fact: "Saturn's second-largest moon, a cold, cratered ball of ice and rock." },
  { key: "titan", name: "Titan", parent: "saturn", a: 1221939.9, e: 0.02877, i: 27.705, om: 169.081, w: 178.431, M0: 311.181, n: 22.574264, period: 15.94736, color: "#d9a552", fact: "The only moon with a thick atmosphere, and the only place besides Earth with lakes and seas on its surface, made of liquid methane and ethane." },
  { key: "iapetus", name: "Iapetus", parent: "saturn", a: 3563224.2, e: 0.02871, i: 16.973, om: 138.852, w: 231.259, M0: 245.682, n: 4.533396, period: 79.41066, color: "#a89c8e", fact: "A two-toned moon, dark on one side and bright on the other, with a ridge along much of its equator." },
  { key: "miranda", name: "Miranda", parent: "uranus", a: 129859.9, e: 0.00145, i: 97.72, om: 163.18, w: 67.937, M0: 52.342, n: 254.644117, period: 1.41374, color: "#bdbfbe", fact: "A small moon with a jumbled surface and Verona Rupes, a cliff that may be 20 km high." },
  { key: "ariel", name: "Ariel", parent: "uranus", a: 190927.9, e: 0.00051, i: 97.719, om: 167.666, w: 229.454, M0: 96.976, n: 142.837587, period: 2.52035, color: "#c6c8c6", fact: "The brightest of Uranus's large moons, with valleys cut by past geologic activity." },
  { key: "umbriel", name: "Umbriel", parent: "uranus", a: 265951.4, e: 0.00395, i: 97.715, om: 167.726, w: 53.814, M0: 99.9, n: 86.884648, period: 4.14342, color: "#8f918f", fact: "The darkest of Uranus's large moons, with a bright ring called Wunda near its equator." },
  { key: "titania", name: "Titania", parent: "uranus", a: 436280.9, e: 0.00151, i: 97.762, om: 167.644, w: 221.084, M0: 20.77, n: 41.352064, period: 8.70573, color: "#b3b0aa", fact: "The largest moon of Uranus, crossed by huge canyons." },
  { key: "oberon", name: "Oberon", parent: "uranus", a: 583393.2, e: 0.00117, i: 97.906, om: 167.708, w: 225.94, M0: 225.133, n: 26.74265, period: 13.46164, color: "#a39a92", fact: "The outermost large moon of Uranus, dark and cratered, with a mountain about 6 km high." },
  { key: "triton", name: "Triton", parent: "neptune", a: 354767.7, e: 0.00013, i: 129.121, om: 222.914, w: 119.988, M0: 68.641, n: 61.254495, period: 5.87712, color: "#c9c2c8", fact: "Neptune's largest moon orbits backwards, which suggests it is a captured Kuiper belt object. It has nitrogen geysers." },
  { key: "charon", name: "Charon", parent: "pluto", a: 19594.3, e: 0.00013, i: 112.888, om: 227.393, w: 199.787, M0: 278.759, n: 56.370936, period: 6.38627, color: "#b9b0a8", fact: "Pluto's largest moon, about half Pluto's diameter. The two orbit a point outside Pluto and always show each other the same face." },
];
const MOON_INDEX: Record<string, number> = {};
SAT_MOONS.forEach((m, i) => { MOON_INDEX[m.key] = i; });

// ---- Small bodies: osculating heliocentric ecliptic elements from JPL Horizons at JD 2461390.5 ----
type SmallGroup = "asteroids" | "comets" | "dwarfs" | "showers";
interface SmallBody { key: string; name: string; group: SmallGroup; type: string; a: number; e: number; i: number; om: number; w: number; M0: number; n: number; period: number; color: string; fact: string }
const SMALL_EPOCH = 2461390.5;
const SMALL: SmallBody[] = [
  { key: "vesta", name: "Vesta", group: "asteroids", type: "Asteroid", a: 2.361061, e: 0.090263, i: 7.143896, om: 103.699148, w: 151.390911, M0: 132.882184, n: 0.271671, period: 1325.13, color: "#cfc3ae", fact: "The brightest asteroid and the second most massive, visited by NASA's Dawn spacecraft." },
  { key: "pallas", name: "Pallas", group: "asteroids", type: "Asteroid", a: 2.769151, e: 0.230724, i: 34.934872, om: 172.888071, w: 311.006348, M0: 294.845315, n: 0.213887, period: 1683.13, color: "#b9b3aa", fact: "One of the largest asteroids, with an orbit tilted about 35° to the planets' plane." },
  { key: "hygiea", name: "Hygiea", group: "asteroids", type: "Asteroid", a: 3.149784, e: 0.105743, i: 3.823842, om: 283.072201, w: 312.700974, M0: 285.176525, n: 0.176312, period: 2041.83, color: "#a8a29a", fact: "The fourth-largest object in the asteroid belt, nearly round enough to be considered a dwarf planet." },
  { key: "apophis", name: "Apophis", group: "asteroids", type: "Near-Earth asteroid", a: 0.92232, e: 0.191172, i: 3.34111, om: 203.892015, w: 126.682934, M0: 26.738096, n: 1.112708, period: 323.53, color: "#d8a070", fact: "A near-Earth asteroid about 340 m across. On April 13, 2029 it will pass about 32,000 km from Earth, closer than geostationary satellites." },
  { key: "ceres", name: "Ceres", group: "dwarfs", type: "Dwarf planet", a: 2.766565, e: 0.079881, i: 10.586339, om: 80.247653, w: 73.081194, M0: 315.348264, n: 0.214187, period: 1680.78, color: "#bdb7ad", fact: "The largest object in the asteroid belt and the only dwarf planet in the inner solar system." },
  { key: "eris", name: "Eris", group: "dwarfs", type: "Dwarf planet", a: 67.881328, e: 0.439225, i: 43.974686, om: 35.985778, w: 150.864424, M0: 212.045237, n: 0.001762, period: 204279, color: "#e0e0e6", fact: "A dwarf planet slightly smaller than Pluto but more massive. Its discovery in 2005 led to Pluto's reclassification." },
  { key: "haumea", name: "Haumea", group: "dwarfs", type: "Dwarf planet", a: 43.108052, e: 0.193376, i: 28.208487, om: 121.785143, w: 240.48033, M0: 224.078625, n: 0.003482, period: 103380, color: "#d8d6d0", fact: "A dwarf planet spinning so fast, once every 4 hours, that it is stretched into an egg shape. It has a ring and two moons." },
  { key: "makemake", name: "Makemake", group: "dwarfs", type: "Dwarf planet", a: 45.617628, e: 0.15768, i: 29.022956, om: 79.322729, w: 297.05168, M0: 170.590351, n: 0.003199, period: 112538, color: "#c9a58a", fact: "A reddish dwarf planet in the Kuiper belt, discovered in 2005." },
  { key: "halley", name: "1P/Halley", group: "comets", type: "Comet", a: 17.859776, e: 0.968043, i: 162.199073, om: 59.204314, w: 112.105566, M0: 194.852331, n: 0.013058, period: 27568, color: "#bfe6ea", fact: "The best-known periodic comet, orbiting backwards. It last passed the Sun in 1986 and returns in 2061. It feeds the Eta Aquariid and Orionid meteor showers." },
  { key: "67p", name: "67P/Churyumov–Gerasimenko", group: "comets", type: "Comet", a: 3.458974, e: 0.64944, i: 3.86588, om: 36.283233, w: 22.241332, M0: 286.371061, n: 0.153209, period: 2349.74, color: "#bfe6ea", fact: "The duck-shaped comet orbited by ESA's Rosetta, which landed Philae on it in 2014." },
  { key: "encke", name: "2P/Encke", group: "comets", type: "Comet", a: 2.217759, e: 0.847331, i: 11.347822, om: 334.019487, w: 187.288838, M0: 343.220522, n: 0.298423, period: 1206.34, color: "#bfe6ea", fact: "The comet with the shortest known period, about 3.3 years. It is linked to the Taurid meteor showers." },
  { key: "perseids", name: "Perseid stream", group: "showers", type: "Meteoroid stream", a: 26.170246, e: 0.963405, i: 112.82998, om: 139.909366, w: 153.23325, M0: 91.416225, n: 0.007362, period: 48900, color: "#9fd0ff", fact: "Debris from comet 109P/Swift–Tuttle, drawn here along the comet's orbit. Earth crosses it every August, peaking around August 12." },
  { key: "geminids", name: "Geminid stream", group: "showers", type: "Meteoroid stream", a: 1.271396, e: 0.889667, i: 22.310687, om: 265.093068, w: 322.302691, M0: 72.109068, n: 0.687516, period: 523.62, color: "#ffd79a", fact: "Debris from asteroid 3200 Phaethon, drawn here along its orbit. Earth crosses it every December, peaking around December 14." },
];
const SMALL_INDEX: Record<string, number> = {};
SMALL.forEach((b, i) => { SMALL_INDEX[b.key] = i; });

function smallHelio(b: SmallBody, jd: number): V3 {
  return keplerPos(b.a, b.e, b.i, b.om, b.w, b.M0 + b.n * (jd - SMALL_EPOCH));
}

// ---- Deep-space spacecraft ----
// Heliocentric ecliptic positions sampled from JPL Horizons (AU), linearly interpolated. Approximate between samples.
interface CraftTrack { jd0: number; step: number; xyz: number[] }
const CRAFT_TRACKS: Record<string, CraftTrack> = {
  voyager1: { jd0: 2460310.5, step: 30.0, xyz: [-3.961067,-128.932520,93.291137,-3.996963,-129.168324,93.461665,-31.032862,-129.404127,93.632188,-31.068767,-129.639929,93.802706,-31.104676,-129.875730,93.973218,-31.140591,-13.111531,94.143724,-31.176509,-13.347332,94.314226,-31.212431,-13.583135,94.484721,-31.248356,-13.818938,94.655211,-31.284283,-131.054742,94.825696,-31.320212,-131.290546,94.996176,-31.356145,-131.526351,95.166650,-31.392081,-131.762158,95.337118,-31.428019,-131.997969,95.507582,-31.463957,-132.233783,95.678040,-31.499893,-132.469600,95.848492,-31.535827,-132.705419,96.018939,-31.571759,-132.941239,96.189381,-31.607690,-133.177058,96.359818,-31.643620,-133.412879,96.530249,-31.679550,-133.648700,96.700675,-31.715478,-133.884525,96.871096,-31.751404,-134.120352,97.041511,-31.787327,-134.356182,97.211921,-31.823245,-134.592013,97.382326,-31.859159,-134.827846,97.552725,-31.895069,-135.063679,97.723120,-31.930975,-135.299514,97.893509,-31.966876,-135.535351,98.063893,-32.002772,-135.771189,98.234271,-32.038660,-136.007029,98.404645,-32.074541,-136.242868,98.575013,-32.110416,-136.478705,98.745376,-32.146285,-136.714542,98.915734,-32.182150,-136.950377,99.086087,-32.218009,-137.186213,99.256434,-32.253862,-137.422050,99.426777,-32.289706,-137.657888,99.597114,-32.325542,-137.893726,99.767446,-32.361368,-138.129563,99.937773,-32.397185,-138.365397,10.108095,-32.432994,-138.601227,10.278412,-32.468794,-138.837055,10.448724,-32.504587,-139.072880,10.619031,-32.540372,-139.308703,10.789333,-32.576147,-139.544524,10.959629,-32.611913,-139.780340,101.129921,-32.647670,-14.016152,101.300207,-32.683418,-14.251960,101.470489,-32.719158,-14.487763,101.640766,-32.754890,-14.723563,101.811037,-32.790613,-14.959360,101.981304,-32.826324,-141.195153,102.151566,-32.862025,-141.430941,102.321823,-32.897714,-141.666721,102.492075,-32.933394,-141.902494,102.662322,-32.969065,-142.138259,102.832564,-33.004729,-142.374016,103.002801,-33.040384,-142.609767,103.173034,-33.076031,-142.845512,103.343261,-33.111668,-143.081251,103.513484] },
  voyager2: { jd0: 2460310.5, step: 30.0, xyz: [37.451398,-10.047508,-83.136567,37.524388,-10.209392,-83.332924,37.597368,-10.371272,-83.529273,37.670337,-10.533148,-83.725613,37.743295,-10.695020,-83.921943,37.816242,-10.856890,-84.118265,37.889179,-101.018758,-84.314578,37.962106,-101.180625,-84.510882,38.035025,-101.342489,-84.707177,38.107935,-101.504352,-84.903464,38.180837,-101.666212,-85.099741,38.253729,-101.828070,-85.296010,38.326613,-101.989928,-85.492271,38.399489,-102.151788,-85.688523,38.472358,-102.313648,-85.884766,38.545224,-102.475508,-86.081000,38.618086,-102.637369,-86.277227,38.690944,-102.799227,-86.473444,38.763797,-102.961082,-86.669654,38.836646,-103.122937,-86.865855,38.909489,-103.284790,-87.062047,38.982327,-103.446643,-87.258231,39.055162,-103.608497,-87.454407,39.127996,-103.770351,-87.650575,39.200827,-103.932204,-87.846735,39.273658,-104.094056,-88.042886,39.346486,-104.255906,-88.239030,39.419313,-104.417756,-88.435165,39.492140,-104.579606,-88.631292,39.564966,-104.741455,-88.827411,39.637794,-104.903302,-89.023522,39.710624,-105.065147,-89.219625,39.783454,-105.226988,-89.415721,39.856285,-105.388825,-89.611808,39.929115,-105.550660,-89.807887,4.001945,-105.712492,-9.003959,4.074775,-105.874324,-9.200023,4.147609,-106.036155,-9.396079,4.220446,-106.197983,-9.592127,4.293287,-106.359808,-9.788168,4.366132,-106.521627,-9.984201,4.438980,-106.683442,-91.180227,4.511830,-106.845251,-91.376244,4.584684,-107.007056,-91.572255,4.657540,-107.168857,-91.768257,4.730400,-107.330652,-91.964252,4.803265,-107.492442,-92.160240,4.876133,-107.654225,-92.356220,4.949004,-107.816002,-92.552193,41.021878,-107.977772,-92.748159,41.094756,-108.139538,-92.944117,41.167638,-108.301298,-93.140067,41.240525,-108.463051,-93.336010,41.313419,-108.624798,-93.531947,41.386318,-108.786536,-93.727875,41.459222,-108.948263,-93.923797,41.532130,-109.109981,-94.119711,41.605040,-109.271689,-94.315618,41.677953,-109.433389,-94.511518,41.750870,-109.595082,-94.707411,41.823791,-109.756766,-94.903296] },
  newhorizons: { jd0: 2460310.5, step: 30.0, xyz: [17.758243,-55.002805,2.004215,17.850961,-55.221111,2.012809,17.943649,-55.439349,2.021401,18.036305,-55.657520,2.029990,18.128931,-55.875623,2.038577,18.221526,-56.093661,2.047161,18.314091,-56.311635,2.055742,18.406627,-56.529545,2.064321,18.499135,-56.747393,2.072898,18.591616,-56.965177,2.081472,18.684069,-57.182899,2.090044,18.776494,-57.400560,2.098613,18.868891,-57.618162,2.107180,18.961261,-57.835706,2.115745,19.053608,-58.053192,2.124307,19.145931,-58.270622,2.132867,19.238233,-58.487994,2.141424,19.330513,-58.705308,2.149979,19.422771,-58.922563,2.158532,19.515006,-59.139760,2.167082,19.607217,-59.356902,2.175630,19.699407,-59.573989,2.184176,19.791576,-59.791022,2.192719,19.883725,-6.008001,2.201260,19.975856,-6.224926,2.209799,2.067969,-6.441796,2.218335,2.160062,-6.658613,2.226870,2.252137,-6.875377,2.235401,2.344196,-61.092089,2.243931,2.436237,-61.308749,2.252459,2.528264,-61.525357,2.260984,2.620276,-61.741911,2.269506,2.712272,-61.958412,2.278027,2.804253,-62.174859,2.286545,2.896217,-62.391254,2.295061,2.988165,-62.607598,2.303575,21.080098,-62.823893,2.312087,21.172017,-63.040139,2.320597,21.263925,-63.256334,2.329104,21.355822,-63.472478,2.337609,21.447707,-63.688571,2.346112,21.539580,-63.904611,2.354613,21.631441,-64.120600,2.363111,21.723288,-64.336539,2.371608,21.815124,-64.552427,2.380102,21.906950,-64.768266,2.388595,21.998764,-64.984053,2.397085,22.090568,-65.199789,2.405573,22.182360,-65.415475,2.414058,22.274141,-65.631110,2.422542,22.365910,-65.846697,2.431024,22.457670,-66.062235,2.439504,22.549421,-66.277723,2.447981,22.641164,-66.493162,2.456457,22.732900,-66.708550,2.464930,22.824625,-66.923885,2.473402,22.916341,-67.139169,2.481871,23.008045,-67.354402,2.490339,23.099739,-67.569586,2.498804,23.191423,-67.784721,2.507268,23.283098,-67.999808,2.515729] },
  pioneer10: { jd0: 2460310.5, step: 30.0, xyz: [23.358953,132.839524,7.042362,23.380323,133.044203,7.052832,23.401683,133.248860,7.063301,23.423034,133.453496,7.073770,23.444376,133.658110,7.084238,23.465708,133.862703,7.094706,23.487031,134.067272,7.105173,23.508347,134.271818,7.115640,23.529655,134.476342,7.126106,23.550957,134.680844,7.136571,23.572251,134.885323,7.147036,23.593538,135.089780,7.157500,23.614817,135.294212,7.167964,23.636090,135.498620,7.178427,23.657359,135.703003,7.188889,23.678625,135.907361,7.199351,23.699889,136.111695,7.209812,23.721150,136.316008,7.220272,23.742409,136.520299,7.230732,23.763664,136.724569,7.241191,23.784915,136.928816,7.251650,23.806162,137.133039,7.262107,23.827409,137.337238,7.272565,23.848654,137.541414,7.283021,23.869900,137.745567,7.293477,23.891145,137.949698,7.303931,23.912390,138.153808,7.314386,23.933636,138.357895,7.324839,23.954882,138.561960,7.335292,23.976129,138.766002,7.345744,23.997380,138.970023,7.356196,24.018633,139.174024,7.366646,24.039889,139.378006,7.377096,24.061146,139.581969,7.387545,24.082404,139.785912,7.397994,24.103664,139.989835,7.408441,24.124925,14.193737,7.418888,24.146191,14.397617,7.429334,24.167461,14.601478,7.439780,24.188738,14.805320,7.450224,24.210019,141.009144,7.460668,24.231305,141.212952,7.471111,24.252595,141.416743,7.481553,24.273888,141.620517,7.491995,24.295186,141.824274,7.502435,24.316490,142.028013,7.512875,24.337799,142.231737,7.523314,24.359113,142.435446,7.533752,24.380432,142.639140,7.544190,24.401755,142.842818,7.554626,24.423082,143.046481,7.565062,24.444415,143.250127,7.575497,24.465755,143.453758,7.585931,24.487103,143.657376,7.596365,24.508458,143.860981,7.606797,24.529818,144.064575,7.617229,24.551184,144.268159,7.627660,24.572553,144.471730,7.638090,24.593927,144.675289,7.648520,24.615305,144.878835,7.658949,24.636690,145.082369,7.669376] },
  pioneer11: { jd0: 2460310.5, step: 30.0, xyz: [26.743776,-104.908557,26.816704,26.813925,-105.083828,26.858989,26.884063,-105.259085,26.901269,26.954189,-105.434330,26.943544,27.024303,-105.609561,26.985814,27.094405,-105.784781,27.028079,27.164496,-105.959989,27.070340,27.234576,-106.135187,27.112595,27.304647,-106.310373,27.154846,27.374708,-106.485549,27.197092,27.444759,-106.660712,27.239333,27.514801,-106.835865,27.281569,27.584832,-107.011009,27.323800,27.654854,-107.186145,27.366026,27.724869,-107.361272,27.408248,27.794879,-107.536392,27.450465,27.864885,-107.711501,27.492677,27.934885,-107.886599,27.534884,28.004880,-108.061687,27.577086,28.074869,-108.236764,27.619284,28.144851,-108.411830,27.661477,28.214828,-108.586889,27.703665,28.284801,-108.761938,27.745849,28.354770,-108.936979,27.788027,28.424737,-109.112011,27.830201,28.494701,-109.287032,27.872370,28.564662,-109.462044,27.914535,28.634621,-109.637046,27.956695,28.704578,-109.812039,27.998850,28.774535,-109.987022,28.041000,28.844491,-11.161996,28.083146,28.914449,-11.336958,28.125287,28.984406,-11.511908,28.167423,29.054362,-11.686845,28.209554,29.124316,-11.861772,28.251681,29.194269,-111.036687,28.293804,29.264222,-111.211594,28.335921,29.334177,-111.386490,28.378035,29.404134,-111.561376,28.420143,29.474094,-111.736250,28.462247,29.544057,-111.911110,28.504346,29.614022,-112.085957,28.546440,29.683988,-112.260791,28.588530,29.753956,-112.435611,28.630616,29.823925,-112.610419,28.672697,29.893898,-112.785213,28.714773,29.963874,-112.959993,28.756845,3.033852,-113.134759,28.798912,3.103833,-113.309510,28.840975,3.173815,-113.484246,28.883033,3.243800,-113.658969,28.925087,3.313788,-113.833678,28.967136,3.383780,-114.008373,29.009181,3.453777,-114.183053,29.051221,3.523780,-114.357715,29.093257,3.593785,-114.532360,29.135288,3.663793,-114.706986,29.177315,3.733803,-114.881595,29.219338,3.803815,-115.056188,29.261356,3.873828,-115.230765,29.303370,3.943846,-115.405326,29.345379] },
  parker: { jd0: 2460310.5, step: 2.0, xyz: [-.007848,-.172538,-.001910,.050340,-.242448,-.006226,.104957,-.292486,-.010064,.155479,-.330705,-.013504,.202238,-.360796,-.016616,.245617,-.384807,-.019449,.285943,-.404011,-.022040,.323481,-.419262,-.024416,.358447,-.431170,-.026597,.391011,-.440184,-.028601,.421313,-.446648,-.030439,.449467,-.450832,-.032121,.475565,-.452952,-.033657,.499683,-.453184,-.035052,.521881,-.451674,-.036313,.542207,-.448544,-.037444,.560698,-.443895,-.038447,.577381,-.437814,-.039327,.592276,-.430377,-.040085,.605391,-.421646,-.040723,.616730,-.411678,-.041241,.626286,-.400519,-.041640,.634045,-.388212,-.041919,.639985,-.374791,-.042078,.644077,-.360287,-.042116,.646281,-.344728,-.042030,.646547,-.328135,-.041818,.644814,-.310528,-.041477,.641008,-.291923,-.041003,.635040,-.272334,-.040390,.626804,-.251772,-.039633,.616171,-.230249,-.038724,.602986,-.207773,-.037655,.587060,-.184354,-.036415,.568163,-.160004,-.034991,.546006,-.134739,-.033366,.520227,-.108583,-.031519,.490354,-.081577,-.029425,.455761,-.053794,-.027047,.415586,-.025366,-.024339,.368576,.003457,-.021230,.312793,.032148,-.017617,.244921,.059467,-.013325,.158342,.081745,-.008022,.036588,.081104,-.001002,-.059519,-.053117,.002709,-.009611,-.169967,-.001773,.048640,-.240701,-.006104,.103380,-.291183,-.009956,.154021,-.329691,-.013406,.200887,-.359991,-.016527,.244362,-.384163,-.019368,.284775,-.403496,-.021965,.322395,-.418856,-.024348,.357434,-.430857,-.026535,.390068,-.439952,-.028543,.420436,-.446487,-.030386,.448653,-.450736,-.032073,.474812,-.452915,-.033613,.498988,-.453202,-.035012,.521243,-.451742,-.036277,.541624,-.448659,-.037412,.560170,-.444053,-.038419,.576907,-.438014,-.039303,.591855,-.430616,-.040064,.605024,-.421924,-.040705,.616416,-.411992,-.041227,.626025,-.400868,-.041629,.633838,-.388594,-.041912,.639833,-.375206,-.042075,.643981,-.360734,-.042116,.646242,-.345206,-.042034,.646567,-.328643,-.041826,.644894,-.311066,-.041489,.641151,-.292491,-.041019,.635250,-.272931,-.040410,.627083,-.252399,-.039657,.616523,-.230904,-.038753,.603417,-.208456,-.037689,.587576,-.185065,-.036455,.568771,-.160743,-.035036,.546717,-.135504,-.033417,.521052,-.109374,-.031578,.491309,-.082393,-.029491,.456868,-.054632,-.027123,.416874,-.026220,-.024425,.370092,.002596,-.021329,.314609,.031304,-.017733,.247168,.058696,-.013465,.161307,.081239,-.008200,.041013,.082100,-.001243,-.060124,-.048239,.002810,-.011362,-.167374,-.001636,.046945,-.238947,-.005982,.101808,-.289877,-.009847,.152568,-.328675,-.013309,.199541,-.359184,-.016438,.243112,-.383517,-.019287,.283612,-.402981,-.021891,.321311,-.418449,-.024280,.356425,-.430543,-.026472,.389129,-.439719,-.028486,.419563,-.446327,-.030333,.447842,-.450641,-.032025,.474061,-.452879,-.033569,.498296,-.453220,-.034973,.520607,-.451811,-.036241,.541044,-.448774,-.037380,.559644,-.444213,-.038391,.576435,-.438216,-.039278,.591436,-.430858,-.040043,.604658,-.422204,-.040688,.616103,-.412308,-.041213,.625766,-.401220,-.041619,.633633,-.388980,-.041906,.639683,-.375626,-.042072,.643887,-.361187,-.042117,.646205,-.345690,-.042038,.646589,-.329159,-.041834,.644978,-.311612,-.041501,.641299,-.293067,-.041034,.635464,-.273536,-.040430,.627367,-.253033,-.039681,.616882,-.231568,-.038782,.603855,-.209149,-.037723,.588101,-.185786,-.036493,.569390,-.161492,-.035080,.547439,-.136281,-.033468,.521889,-.110177,-.031635,.492279,-.083221,-.029557,.457992,-.055482,-.027198,.418182,-.027087,-.024510,.371630,.001723,-.021428,.316450,.030445,-.017850,.249443,.057909,-.013605,.164299,.080710,-.008378,.045468,.083003,-.001487,-.060600,-.043147,.002907,-.013149,-.164689,-.001498,.045210,-.237139,-.005859,.100198,-.288534,-.009737,.151079,-.327631,-.013210,.198161,-.358356,-.016349,.241831,-.382854,-.019206,.282420,-.402452,-.021817,.320201,-.418032,-.024211,.355391,-.430221,-.026410,.388166,-.439480,-.028429,.418667,-.446162,-.030281,.447011,-.450542,-.031977,.473292,-.452841,-.033525,.497585,-.453237,-.034933,.519954,-.451880,-.036206,.540447,-.448892,-.037348,.559102,-.444377,-.038363,.575947,-.438427,-.039254,.588408,-.429994,-.039857,.597447,-.419464,-.040235,.604678,-.407661,-.040491,.610071,-.394619,-.040623,.613589,-.380364,-.040631,.615186,-.364917,-.040512,.614801,-.348295,-.040262,.612362,-.330510,-.039877,.607781,-.311569,-.039353,.600952,-.291476,-.038684,.591745,-.270231,-.037861,.580004,-.247829,-.036877,.565537,-.224264,-.035719,.548107,-.199526,-.034374,.527419,-.173605,-.032824,.503094,-.146489,-.031049,.474638,-.118176,-.029018,.441384,-.088677,-.026694,.402400,-.058040,-.024024,.356300,-.026402,-.020930,.300869,.005871,-.017288,.232105,.037725,-.012882,.141190,.065259,-.007256,.001726,.058179,.000697,-.039214,-.102288,.000862,.017202,-.197958,-.003705,.072835,-.260568,-.007774,.124251,-.306971,-.011378,.171634,-.343170,-.014609,.215423,-.372100,-.017533,.256005,-.395456,-.020196,.293691,-.414320,-.022630,.328726,-.429434,-.024859,.361306,-.441334,-.026903,.391587,-.450420,-.028776,.419693,-.457002,-.030488,.445726,-.461324,-.032050,.469766,-.463583,-.033469,.491878,-.463937,-.034750,.512113,-.462521,-.035899,.530510,-.459444,-.036919,.547097,-.454798,-.037812,.561892,-.448663,-.038583,.574906,-.441106,-.039230,.586138,-.432181,-.039756,.595581,-.421937,-.040161,.603219,-.410413,-.040444,.609026,-.397645,-.040604,.612968,-.383658,-.040640,.614999,-.368476,-.040550,.615063,-.352116,-.040329,.613090,-.334590,-.039975,.608997,-.315907,-.039483,.602681,-.296071,-.038847,.594018,-.275084,-.038059,.582858,-.252941,-.037112,.569020,-.229637,-.035993,.552276,-.205163,-.034692,.532346,-.179507,-.033190,.508872,-.152659,-.031467,.481390,-.124614,-.029496,.449279,-.095377,-.027242,.411677,-.064987,-.024655,.367322,-.033554,-.021664,.314238,-.001369,-.018159,.248964,.030747,-.013951,.164290,.059986,-.008662,.039643,.069462,-.001337,-.049191,-.071392,.001862,.004310,-.180512,-.002722,.060756,-.248297,-.006909,.113126,-.297623,-.010608,.161373,-.335783,-.013916,.205929,-.366161,-.016904,.247198,-.390653,-.019622,.285508,-.410447,-.022104,.321118,-.426347,-.024378,.354232,-.438926,-.026462,.385015,-.448612,-.028371,.413597,-.455731,-.030119,.440086,-.460540,-.031714,.464565,-.463244,-.033164,.487103,-.464012,-.034475,.507753,-.462981,-.035653,.526558,-.460266,-.036702,.543548,-.455964,-.037624,.558742,-.450156,-.038421,.572154,-.442911,-.039096,.583784,-.434287,-.039649,.593629,-.424334,-.040081,.601672,-.413094,-.040392,.607890,-.400601,-.040579,.612252,-.386885,-.040643,.614714,-.371968,-.040581,.615223,-.355870,-.040390,.613712,-.338603,-.040066,.610101,-.320178,-.039605,.604291,-.300600,-.039002,.596164,-.279870,-.038248,.585577,-.257987,-.037337,.572355,-.234943,-.036259,.556282,-.210731,-.034999,.537092,-.185340,-.033543,.514445,-.158759,-.031872,.487906,-.130982,-.029959,.456893,-.102010,-.027772,.420608,-.071872,-.025265,.377901,-.040655,-.022372,.326995,-.008596,-.018994,.264874,.023663,-.014966,.185546,.054049,-.009970,.073258,.072251,-.003239,-.054307,-.034084,.002668,-.008607,-.161264,-.001712,.048475,-.235162,-.006020,.101434,-.287405,-.009823,.150599,-.327755,-.013214,.195970,-.359721,-.016271,.237968,-.385444,-.019047,.276937,-.406237,-.021580,.313151,-.422976,-.023899,.346827,-.436277,-.026023,.378137,-.446596,-.027970,.407218,-.454281,-.029752,.434183,-.459601,-.031379,.459120,-.462773,-.032860,.482101,-.463973,-.034201,.503184,-.463345,-.035407,.522413,-.461008,-.036483,.539820,-.457064,-.037431,.555428,-.451596,-.038255,.569251,-.444676,-.038955,.581294,-.436365,-.039534,.591551,-.426715,-.039992,.600012,-.415768,-.040327,.606655,-.403561,-.040541,.611449,-.390125,-.040631,.614355,-.375484,-.040596,.615320,-.359657,-.040433,.614282,-.342660,-.040138,.611164,-.324503,-.039706,.605872,-.305192,-.039134,.598292,-.284730,-.038414,.588288,-.263114,-.037538,.575692,-.240341,-.036497,.560299,-.216401,-.035279,.541857,-.191286,-.033869,.520044,-.164984,-.032248,.494451,-.137486,-.030392,.464534,-.108792,-.028271,.429557,-.078922,-.025842,.388465,-.047946,-.023046,.339665,-.016051,-.019793,.280520,.016257,-.015937,.206013,.047436,-.011213,.103987,.070854,-.005010,-.045826,.011473,.002799,-.021877,-.138852,-.000662,.035507,-.220450,-.005098,.089832,-.276840,-.009009,.139911,-.319516,-.012486,.186096,-.353137,-.015612,.228819,-.380127,-.018447,.268442,-.401939,-.021032,.305255,-.419526,-.023397,.339484,-.433555,-.025563,.371312,-.444511,-.027549,.400883,-.452761,-.029367,.428314,-.458591,-.031028,.453699,-.462229,-.032541,.477114,-.463858,-.033913,.498619,-.463629,-.035149,.518261,-.461667,-.036253,.536074,-.458076,-.037230,.552084,-.452943,-.038081,.566307,-.446344,-.038809,.578749,-.438341,-.039415,.589408,-.428987,-.039900,.598273,-.418328,-.040263,.605326,-.406401,-.040504,.610538,-.393239,-.040622,.613871,-.378867,-.040615,.615276,-.363305,-.040481,.614694,-.346569,-.040215,.612050,-.328672,-.039815,.607254,-.309620,-.039275,.600198,-.289416,-.038589,.590751,-.268060,-.037749,.578752,-.245547,-.036746,.564007,-.221870,-.035568,.546274,-.197019,-.034202,.525249,-.170985,-.032630,.500545,-.143756,-.030830,.471654,-.115329,-.028772,.437889,-.085720,-.026416,.398282,-.054982,-.023709,.351392,-.023266,-.020568,.294883,.009026,-.016865,.224484,.040714,-.012370,.130521,.067257,-.006589,-.015166,.048509,.001546,-.034203,-.114141,.000390,.022773,-.205032,-.004151,.078027,-.265628,-.008174,.129040,-.310849,-.011739,.176059,-.346239,-.014938,.219524,-.374565,-.017835,.259815,-.397441,-.020473,.297236,-.415910,-.022885,.332027,-.430689,-.025094,.364380,-.442298,-.027119,.394446,-.451128,-.028973,.422348,-.457479,-.030669,.448184,-.461592,-.032215,.472035,-.463657,-.033617,.493963,-.463834,-.034883,.514019,-.462251,-.036017,.532239,-.459016,-.037022,.548652,-.454222,-.037901,.563274,-.447946,-.038657,.576115,-.440253,-.039290,.587173,-.431199,-.039802,.596442,-.420829,-.040192,.603902,-.409185,-.040461,.609529,-.396298,-.040606,.613285,-.382197,-.040627,.615125,-.366909,-.040522,.615003,-.350453,-.040287,.612841,-.332832,-.039918,.608550,-.314055,-.039411,.602026,-.294125,-.038759,.593143,-.273043,-.037955,.581749,-.250806,-.036991,.567656,-.227406,-.035855,.550635,-.202836,-.034534,.530399,-.177084,-.033012,.506583,-.150139,-.031266,.478709,-.121997,-.029271,.446140,-.092666,-.026988,.407986,-.062187,-.024368,.362938,-.030682,-.021336,.308926,.001532,-.017778,.242287,.033548,-.013495,.155213,.062172,-.008082,.024781,.066280,-.000510,-.045397,-.084639,.001444,.009711,-.187796,-.003160,.065872,-.253347,-.007303,.117870,-.301421,-.010965,.165773,-.338742,-.014242,.210021,-.368501,-.017203,.251012,-.392506,-.019897,.289068,-.411901,-.022359,.324442,-.427463,-.024612,.357336,-.439750,-.026678,.387910,-.449178,-.028570,.416294,-.456066,-.030300,.442590,-.460665,-.031879,.466883,-.463178,-.033314,.489240,-.463768,-.034610,.509712,-.462571,-.035773,.528341,-.459701,-.036807,.545157,-.455253,-.037714,.560178,-.449305,-.038497,.573416,-.441927,-.039157,.584871,-.433175,-.039696,.594539,-.423099,-.040114,.602403,-.411739,-.040409,.608439,-.399130,-.040583,.612614,-.385300,-.040632,.614884,-.370273,-.040554,.615195,-.354065,-.040348,.613477,-.336691,-.040008,.609650,-.318159,-.039531,.603613,-.298475,-.038911,.595246,-.277639,-.038140,.584402,-.255649,-.037211,.570903,-.232498,-.036112,.554529,-.208179,-.034832,.535007,-.182680,-.033354,.511991,-.155991,-.031659,.485030,-.128104,-.029719,.453528,-.099026,-.027502,.416649,-.068780,-.024958,.373212,-.037477,-.022022,.321345,-.005369,-.018589,.257844,.026827,-.014484,.176210,.056744,-.009367,.058697,.071639,-.002390,-.052865,-.051884,.002327,-.002630,-.170215,-.002206,.054228,-.241184,-.006464,.107143,-.292219,-.010220,.155884,-.331495,-.013572,.200876,-.362683,-.016596,.242532,-.387802,-.019344,.281190,-.408105,-.021852,.317118,-.424431,-.024149,.350526,-.437377,-.026253,.381583,-.447385,-.028181,.410424,-.454791,-.029945,.437157,-.459860,-.031555,.461871,-.462802,-.033020,.484636,-.463790,-.034345,.505506,-.462964,-.035536,.524525,-.460442,-.036597,.541725,-.456323,-.037531,.557127,-.450689,-.038340,.570745,-.443610,-.039027,.582580,-.435147,-.039592,.592630,-.425349,-.040035,.600880,-.414260,-.040357,.607308,-.401915,-.040556,.611882,-.388343,-.040632,.614562,-.373569,-.040582,.615295,-.357611,-.040403,.614016,-.340485,-.040092,.610646,-.322199,-.039644,.605088,-.302760,-.039055,.597228,-.282170,-.038317,.586925,-.260426,-.037422,.574008,-.237524,-.036361,.558268,-.213455,-.035121,.539442,-.188208,-.033686,.517203,-.161774,-.032039,.491127,-.134143,-.030154,.460651,-.105317,-.027999,.425009,-.075320,-.025530,.383098,-.044229,-.022684,.333234,-.012257,-.019369,.272595,.020027,-.015428,.195694,.050833,-.010571,.088662,.071908,-.004112,-.052780,-.012606,.002866,-.014915,-.150797,-.001229,.042412,-.228180,-.005604,.096244,-.282510,-.009458,.145843,-.323896,-.012889,.191596,-.356599,-.015978,.233932,-.382886,-.018781,.273204,-.404133,-.021338,.309694,-.421249,-.023677,.343623,-.434873,-.025821,.375168,-.445475,-.027785,.404471,-.453410,-.029583,.431645,-.458957,-.031226,.456782,-.462336,-.032721,.479957,-.463727,-.034075,.501226,-.463276,-.035294,.520636,-.461106,-.036383,.538221,-.457319,-.037343,.554004,-.452001,-.038179,.568000,-.445224,-.038891,.580215,-.437051,-.039482,.590645,-.427533,-.039951,.599279,-.416715,-.040299,.606097,-.404635,-.040524,.611069,-.391321,-.040626,.614156,-.376801,-.040603,.615307,-.361094,-.040452,.614462,-.344215,-.040169,.611544,-.326176,-.039751,.606460,-.306982,-.039192,.599101,-.286636,-.038487,.589330,-.265138,-.037626,.576985,-.242483,-.036601,.561864,-.218663,-.035400,.543719,-.193668,-.034008,.522237,-.167487,-.032408,.497018,-.140111,-.030576,.467533,-.111538,-.028481,.433067,-.081786,-.026083,.392604,-.050917,-.023325,.344615,-.019103,-.020119,.286597,.013198,-.016329,.213863,.044611,-.011703,.115384,.069502,-.005685,-.035490,.028984,.002446,-.026945,-.129065,-.000235,.030424,-.214213,-.004720,.085159,-.272246,-.008677,.135634,-.315922,-.012190,.182167,-.350239,-.015347,.225198,-.377753,-.018207,.265096,-.399984,-.020813,.302157,-.417917,-.023197,.336615,-.432240,-.025381,.368654,-.443451,-.027382,.398424,-.451928,-.029214,.426042,-.457963,-.030889,.451606,-.461787,-.032415,.475192,-.463587,-.033799,.496863,-.463517,-.035046,.516665,-.461703,-.036162,.534636,-.458252,-.037150,.550801,-.453253,-.038012,.565176,-.446781,-.038750,.577770,-.438901,-.039367,.588580,-.429665,-.039862,.597598,-.419121,-.040235,.604804,-.407306,-.040487,.610172,-.394253,-.040615,.613663,-.379988,-.040619,.615232,-.364532,-.040495,.614817,-.347901,-.040241,.612347,-.330108,-.039852,.607733,-.311160,-.039323,.600868,-.291060,-.038650,.591623,-.269807,-.037823,.579841,-.247399,-.036833,.565330,-.223828,-.035671,.547852,-.199084,-.034321,.527111,-.173157,-.032767,.502726,-.146036,-.030986,.474202,-.117718,-.028951,.440869,-.088214,-.026622,.401788,-.057575,-.023946,.355568,-.025938,-.020845,.299973,.006326,-.017195,.230964,.038146,-.012778,.139598,.065532,-.007135,-.000895,.056877,.000839,-.038321,-.104257,.000764,.018264,-.199094,-.003810,.073866,-.261341,-.007876,.125235,-.307522,-.011475,.172570,-.343565,-.014701,.216313,-.372376,-.017621,.256851,-.395635,-.020278,.294495,-.414417,-.022707,.329490,-.429461,-.024932,.362031,-.441299,-.026971,.392273,-.450331,-.028838,.420340,-.456864,-.030546,.446334,-.461141,-.032102,.470336,-.463357,-.033516,.492409,-.463673,-.034792,.512606,-.462221,-.035935,.530963,-.459110,-.036950,.547511,-.454433,-.037839,.562266,-.448269,-.038603,.575238,-.440683,-.039245,.586428,-.431731,-.039766,.595828,-.421461,-.040165,.603421,-.409913,-.040443,.609182,-.397121,-.040598,.613075,-.383112,-.040628,.615056,-.367907,-.040531,.615068,-.351526,-.040305,.613040,-.333979,-.039945,.608889,-.315276,-.039447,.602512,-.295422,-.038805,.593784,-.274416,-.038011,.582555,-.252256,-.037057,.568642,-.228934,-.035932,.551817,-.204442,-.034624,.531798,-.178769,-.033115,.508224,-.151904,-.031384,.480628,-.123842,-.029406,.448384,-.094589,-.027143,.410621,-.064185,-.024546,.366067,-.032741,-.021543,.312716,-.000558,-.018024,.247053,.031521,-.013797,.161698,.060586,-.008476,.035402,.068647,-.001089,-.048044,-.075458,.001723,.006066,-.182704,-.002880,.062460,-.249778,-.007059,.114737,-.298698,-.010748,.162892,-.336582,-.014047,.207361,-.366754,-.017027,.248550,-.391081,-.019737,.286785,-.410739,-.022212,.322323,-.426522,-.024478,.355369,-.439001,-.026555,.386085,-.448596,-.028458,.414602,-.455634,-.030198,.441026,-.460370,-.031786,.465442,-.463007,-.033229,.487917,-.463712,-.034534,.508505,-.462623,-.035705,.527247,-.459853,-.036746,.544173,-.455500,-.037661,.559304,-.449643,-.038452,.572650,-.442352,-.039120,.584215,-.433683,-.039666,.593992,-.423688,-.040090,.601965,-.412407,-.040394,.608113,-.399874,-.040574,.612401,-.386119,-.040631,.614787,-.371165,-.040561,.615217,-.355030,-.040362,.613623,-.337727,-.040031,.609924,-.319267,-.039562,.604022,-.299654,-.038950,.595798,-.278889,-.038189,.585106,-.256970,-.037269,.571770,-.233892,-.036181,.555574,-.209645,-.034912,.536248,-.184219,-.033446,.513450,-.157604,-.031764,.486738,-.129791,-.029840,.455525,-.100785,-.027640,.419002,-.070615,-.025118,.375997,-.039373,-.022207,.324702,-.007302,-.018808,.262024,.024925,-.014750,.181770,.055122,-.009708,.067399,.072068,-.002884,-.053894,-.041685,.002527,-.006001,-.165039,-.001941,.051027,-.237662,-.006232,.104202,-.289564,-.010015,.153181,-.329400,-.013389,.198384,-.360992,-.016431,.240227,-.386423,-.019194,.279054,-.406977,-.021715,.315136,-.423515,-.024023,.348686,-.436642,-.026138,.379875,-.446808,-.028075,.408841,-.454355,-.029849,.435694,-.459551,-.031468,.460522,-.462610,-.032941,.483396,-.463705,-.034273,.504373,-.462979,-.035472,.523497,-.460551,-.036540,.540799,-.456519,-.037481,.556302,-.450969,-.038297,.570019,-.443971,-.038990,.581954,-.435585,-.039562,.592104,-.425861,-.040012,.600454,-.414844,-.040340,.606984,-.402569,-.040546,.611662,-.389066,-.040629,.614447,-.374359,-.040586,.615288,-.358468,-.040414,.614121,-.341407,-.040110,.610868,-.323186,-.039670,.605432,-.303812,-.039089,.597701,-.283287,-.038359,.587535,-.261608,-.037473,.574765,-.238771,-.036421,.559183,-.214767,-.035191,.540532,-.189587,-.033767,.518488,-.163219,-.032132,.492631,-.135655,-.030260,.462410,-.106896,-.028121,.427070,-.076963,-.025670,.385532,-.045931,-.022847,.336155,-.013998,-.019560,.276199,.018294,-.015659,.200400,.049274,-.010862,.095700,.071482,-.004523,-.050454,-.001840,.002881,-.017952,-.145560,-.000983,.039448,-.224747,-.005387,.093515,-.279961,-.009267,.143337,-.321899,-.012718,.189287,-.354993,-.015824,.231797,-.381578,-.018641,.271226,-.403063,-.021210,.307858,-.420377,-.023560,.341919,-.434171,-.025714,.373587,-.444920,-.027687,.403005,-.452987,-.029494,.430289,-.458651,-.031144,.455531,-.462137,-.032647,.478806,-.463627,-.034008,.500173,-.463268,-.035234,.519678,-.461183,-.036329,.537356,-.457477,-.037296,.553232,-.452235,-.038138,.567319,-.445532,-.038857,.579624,-.437428,-.039453,.590145,-.427978,-.039928,.598871,-.417226,-.040282,.605781,-.405208,-.040514,.610846,-.391957,-.040622,.614028,-.377498,-.040605,.615278,-.361851,-.040460,.614533,-.345032,-.040184,.611719,-.327051,-.039773,.606746,-.307915,-.039221,.599501,-.287628,-.038523,.589853,-.266189,-.037670,.577638,-.243592,-.036653,.562659,-.219831,-.035461,.544669,-.194896,-.034079,.523359,-.168775,-.032489,.498332,-.141460,-.030669,.469070,-.112948,-.028588,.434867,-.083255,-.026206,.394726,-.052440,-.023467,.347151,-.020667,-.020286,.289702,.011627,-.016529,.217855,.043146,-.011953,.121109,.068699,-.006025,-.028564,.037040,.002159,-.029586,-.123727,-.000010,.027710,-.210877,-.004518,.082653,-.269811,-.008500,.133333,-.314029,-.012033,.180049,-.348722,-.015205,.223241,-.376519,-.018078,.263284,-.398973,-.020696,.300477,-.417091,-.023090,.335055,-.431571,-.025283,.367207,-.442918,-.027292,.397081,-.451515,-.029132,.424800,-.457657,-.030814,.450459,-.461579,-.032347,.474136,-.463469,-.033737,.495895,-.463482,-.034991,.515783,-.461746,-.036112,.533838,-.458367,-.037106,.550086,-.453437,-.037973,.564543,-.447031,-.038717,.577218,-.439213,-.039339,.588109,-.430037,-.039840,.597208,-.419551,-.040219,.604496,-.407793,-.040475,.609947,-.394795,-.040609,.613523,-.380584,-.040618,.615177,-.365182,-.040500,.614852,-.348604,-.040252,.612474,-.330863,-.039869,.607956,-.311966,-.039347,.601192,-.291917,-.038679,.592054,-.270717,-.037859,.580385,-.248360,-.036877,.565997,-.224841,-.035722,.548653,-.200150,-.034381,.528060,-.174275,-.032836,.503841,-.147208,-.031066,.475506,-.118943,-.029042,.442396,-.089492,-.026726,.403586,-.058901,-.024067,.357709,-.027304,-.020986,.302579,.004944,-.017363,.234270,.036825,-.012986,.144188,.064600,-.007411,.006597,.060247,.000455,-.040426,-.098855,.000959,.015851,-.195918,-.003628,.071626,-.259070,-.007716,.123179,-.305774,-.011333,.170679,-.342170,-.014574,.214568,-.371242,-.017505,.255236,-.394706,-.020173,.292998,-.413656,-.022612,.328101,-.428841,-.024844,.360741,-.440802,-.026890,.391076,-.449941,-.028765,.419232,-.456570,-.030478,.445311,-.460933,-.032041,.469393,-.463229,-.033460,.491544,-.463619,-.034742,.511816,-.462235,-.035891,.530247,-.459188,-.036910,.546867,-.454571,-.037804,.561693,-.448464,-.038573,.574736,-.440933,-.039220,.585997,-.432034,-.039746,.595467,-.421815,-.040150,.603131,-.410316,-.040432,.608964,-.397571,-.040591,.612930,-.383609,-.040626,.614986,-.368450,-.040535,.615074,-.352114,-.040313,.613126,-.334611,-.039959,.609058,-.315953,-.039466,.602767,-.296141,-.038829,.594130,-.275178,-.038041,.582997,-.253061,-.037093,.569187,-.229782,-.035975,.552474,-.205334,-.034673,.532578,-.179704,-.033172,.509142,-.152884,-.031450,.481702,-.124866,-.029481,.449641,-.095658,-.027229,.412098,-.065295,-.024645,.367820,-.033887,-.021659,.314838,-.001723,-.018161,.249714,.030386,-.013965,.165299,.059676,-.008696,.041255,.069665,-.001411,-.049420,-.070016,.001877,.003977,-.179746,-.002720,.060498,-.247720,-.006918,.112933,-.297133,-.010624,.161232,-.335342,-.013936,.205830,-.365751,-.016926,.247132,-.390262,-.019645,.285470,-.410070,-.022128,.321102,-.425979,-.024402,.354234,-.438564,-.026485,.385032,-.448255,-.028393,.413627,-.455376,-.030139,.440124,-.460187,-.031732,.464610,-.462893,-.033180,.487153,-.463662,-.034490,.507807,-.462632,-.035665,.526613,-.459918,-.036711,.543602,-.455616,-.037630,.558794,-.449808,-.038425,.572202,-.442564,-.039097,.583828,-.433940,-.039647,.593666,-.423988,-.040076,.601701,-.412749,-.040383,.607911,-.400257,-.040568,.612262,-.386541,-.040628,.614713,-.371626,-.040563,.615209,-.355529,-.040368,.613683,-.338264,-.040041,.610055,-.319841,-.039577,.604227,-.300266,-.038970,.596081,-.279538,-.038213,.585471,-.257657,-.037299,.572224,-.234616,-.036216,.556125,-.210407,-.034953,.536904,-.185019,-.033494,.514223,-.158442,-.031819,.487644,-.130668,-.029903,.456586,-.101701,-.027712,.420246,-.071568,-.025201,.377471,-.040358,-.022305,.326476,-.008308,-.018923,.264228,.023931,-.014890,.184689,.054264,-.009887,.071924,.072182,-.003143,-.054183,-.035983,.002623,-.007831,-.162196,-.001797,.049277,-.235743,-.006106,.102591,-.288125,-.009903,.151700,-.328267,-.013289,.197017,-.360078,-.016340,.238962,-.385678,-.019111,.277881,-.406368,-.021640,.314046,-.423018,-.023954,.347674,-.436242,-.026075,.378936,-.446493,-.028018,.407970,-.454114,-.029796,.434887,-.459377,-.031420,.459777,-.462497,-.032897,.482711,-.463647,-.034234,.503746,-.462973,-.035436,.522925,-.460593,-.036508,.540282,-.456607,-.037453,.555840,-.451099,-.038273,.569610,-.444141,-.038970,.581599,-.435794,-.039544,.591802,-.426108,-.039998,.600205,-.415127,-.040330,.606789,-.402886,-.040540,.611521,-.389417,-.040625,.614362,-.374744,-.040586,.615260,-.358885,-.040418] },
  jwst: { jd0: 2460310.5, step: 5.0, xyz: [-.166968,.980183,-.002895,-.252530,.961579,-.002861,-.336173,.935573,-.002762,-.417265,.902357,-.002600,-.495192,.862181,-.002378,-.569364,.815347,-.002100,-.639219,.762205,-.001772,-.704226,.703157,-.001400,-.763892,.638648,-.000992,-.817762,.569162,-.000558,-.865425,.495224,-.000109,-.906513,.417392,.000344,-.940708,.336255,.000784,-.967738,.252432,.001195,-.987386,.166570,.001557,-.999491,.079341,.001849,-1.003962,-.008560,.002056,-1.000775,-.096426,.002164,-.989987,-.183550,.002166,-.971729,-.269243,.002068,-.946203,-.352842,.001880,-.913666,-.433722,.001615,-.874426,-.511300,.001292,-.828830,-.585031,.000925,-.777263,-.654409,.000530,-.720141,-.718970,.000121,-.657911,-.778287,-.000291,-.591046,-.831977,-.000695,-.520042,-.879695,-.001081,-.445418,-.921139,-.001442,-.367709,-.956051,-.001769,-.287465,-.984216,-.002056,-.205249,-1.005464,-.002299,-.121630,-1.019668,-.002491,-.037185,-1.026750,-.002631,.047509,-1.026671,-.002714,.131871,-1.019441,-.002740,.215328,-1.005112,-.002709,.297309,-.983781,-.002619,.377253,-.955589,-.002474,.454608,-.920718,-.002276,.528840,-.879395,-.002028,.599428,-.831886,-.001734,.665872,-.778499,-.001401,.727694,-.719580,-.001033,.784442,-.655513,-.000640,.835688,-.586719,-.000229,.881038,-.513655,.000189,.920127,-.436812,.000601,.952625,-.356714,.000994,.978240,-.273921,.001350,.996725,-.189028,.001652,1.007877,-.102662,.001881,1.011557,-.015485,.002024,1.007692,.071823,.002069,.996284,.158566,.002015,.977408,.244058,.001868,.951208,.327629,.001640,.917889,.408636,.001345,.877708,.486460,.001000,.830972,.560517,.000620,.778032,.630251,.000220,.719285,.695138,-.000188,.655167,.754692,-.000591,.586153,.808463,-.000979,.512757,.856044,-.001345,.435524,.897073,-.001678,.355028,.931235,-.001972,.271871,.958267,-.002221,.186673,.977957,-.002419,.100073,.990151,-.002563,.012721,.994748,-.002649,-.074728,.991706,-.002676,-.161614,.981042,-.002642,-.247282,.962828,-.002548,-.331084,.937198,-.002397,-.412385,.904339,-.002191,-.490568,.864495,-.001933,-.565038,.817962,-.001630,-.635229,.765090,-.001286,-.700606,.706275,-.000910,-.760668,.641958,-.000510,-.814953,.572622,-.000096,-.863043,.498790,.000320,-.904561,.421022,.000725,-.939177,.339909,.001101,-.966612,.256076,.001433,-.986642,.170182,.001700,-.999104,.082912,.001886,-1.003910,-.005027,.001979,-1.001050,-.092919,.001974,-.990593,-.180057,.001876,-.972681,-.265759,.001693,-.947518,-.349375,.001442,-.915361,-.430294,.001136,-.876510,-.507937,.000793,-.831307,-.581767,.000425,-.780127,-.651282,.000046,-.723381,-.716016,-.000334,-.661508,-.775542,-.000704,-.594976,-.829473,-.001057,-.524277,-.877462,-.001385,-.449924,-.919204,-.001681,-.372449,-.954437,-.001939,-.292398,-.982942,-.002155,-.210331,-1.004546,-.002324,-.126816,-1.019118,-.002443,-.042427,-1.026573,-.002511,.042257,-1.026869,-.002525,.126660,-1.020011,-.002485,.210204,-1.006047,-.002393,.292318,-.985071,-.002250,.372440,-.957217,-.002058,.450016,-.922666,-.001822,.524507,-.881639,-.001544,.595390,-.834399,-.001231,.662161,-.781252,-.000889,.724336,-.722539,-.000524,.781458,-.658644,-.000144,.833094,-.589985,.000240,.878842,-.517018,.000617,.918330,-.440235,.000974,.951220,-.360164,.001296,.977212,-.277372,.001567,.996053,-.192463,.001769,1.007542,-.106078,.001889,1.011545,-.018888,.001919,1.008000,.068419,.001855,.996922,.155153,.001705,.978394,.240638,.001479,.952562,.324214,.001193,.919628,.405249,.000862,.879842,.483135,.000501,.833504,.557290,.000124,.780958,.627159,-.000258,.722592,.692221,-.000634,.658836,.751987,-.000994,.590160,.806006,-.001331,.517071,.853868,-.001636,.440110,.895207,-.001903,.359847,.929706,-.002127,.276878,.957096,-.002303,.191823,.977161,-.002427,.105315,.989742,-.002497,.018004,.994733,-.002511,-.069456,.992088,-.002468,-.156405,.981816,-.002370,-.242188,.963986,-.002218,-.326154,.938726,-.002016,-.407666,.906219,-.001767,-.486104,.866703,-.001476,-.560869,.820470,-.001150,-.631391,.767867,-.000794,-.697126,.709284,-.000419,-.757571,.645161,-.000032,-.812256,.575980,.000355,-.860753,.502261,.000729,-.902678,.424566,.001076,-.937692,.343492,.001378,-.965507,.259672,.001618,-.985896,.173777,.001781,-.998701,.086505,.001855,-1.003841,-.001428,.001836,-1.001318,-.089305,.001727,-.991211,-.176428,.001539,-.973666,-.262124,.001286,-.948885,-.345755,.000984,-.917121,-.426716,.000649,-.878667,-.504436,.000293,-.833856,-.578379,-.000071,-.783060,-.648043,-.000432,-.726680,-.712961,-.000781,-.665153,-.772705,-.001111,-.598939,-.826885,-.001415,-.528528,-.875151,-.001685,-.454428,-.917196,-.001919,-.377169,-.952754,-.002110,-.297293,-.981603,-.002255,-.215358,-1.003564,-.002352,-.131930,-1.018504,-.002400,-.047582,-1.026332,-.002396,.037108,-1.027004,-.002341,.121563,-1.020519,-.002237,.205204,-1.006923,-.002084,.287460,-.986302,-.001887,.367765,-.958789,-.001649,.445564,-.924561,-.001373,.520315,-.883834,-.001066,.591491,-.836870,-.000734,.658583,-.783968,-.000383,.721104,-.725470,-.000021,.778591,-.661755,.000341,.830606,-.593241,.000695,.876739,-.520384,.001026,.916609,-.443678,.001321,.949871,-.363656,.001565,.976221,-.280893,.001741,.995403,-.196006,.001838,1.007221,-.109645,.001847,1.011553,-.022486,.001766,1.008346,.064784,.001602,.997623,.151484,.001366,.979469,.236948,.001073,.954028,.320528,.000740,.921496,.401598,.000380,.882115,.479556,.000008,.836179,.553821,-.000366,.784024,.623840,-.000730,.726033,.689090,-.001077,.662628,.749082,-.001397,.594275,.803362,-.001685,.521477,.851516,-.001934,.444768,.893176,-.002139,.364715,.928019,-.002295,.281912,.955773,-.002400,.196975,.976219,-.002452,.110536,.989190,-.002449,.023242,.994578,-.002391,-.064252,.992329,-.002279,-.151285,.982449,-.002116,-.237200,.965002,-.001905,-.321345,.940109,-.001650,-.403082,.907951,-.001356,-.481783,.868758,-.001030,-.556848,.822821,-.000678,-.627700,.770481,-.000310,-.693793,.712126,.000067,-.754613,.648193,.000440,-.809686,.579163,.000798,-.858574,.505558,.001126,-.900884,.427941,.001408,-.936270,.346918,.001628,-.964441,.263135,.001771,-.985168,.177272,.001825,-.998302,.090036,.001787,-1.003774,.002147,.001660,-1.001596,-.085684,.001454,-.991851,-.172770,.001186,-.974684,-.258449,.000871,-.950295,-.342090,.000525,-.918928,-.423094,.000163,-.880870,-.500893,-.000203,-.836448,-.574952,-.000563,-.786026,-.644766,-.000908,-.730003,-.709871,-.001230,-.668808,-.769834,-.001523,-.602899,-.824263,-.001781,-.532760,-.872807,-.001999,-.458898,-.915154,-.002173,-.381837,-.951035,-.002299,-.302119,-.980224,-.002377,-.220300,-1.002540,-.002403,-.136943,-1.017844,-.002379,-.052622,-1.026043,-.002304,.032087,-1.027088,-.002180,.116604,-1.020973,-.002009,.200352,-1.007741,-.001795,.282756,-.987473,-.001541,.363250,-.960300,-.001253,.441274,-.926392,-.000936,.516285,-.885965,-.000596,.587750,-.839274,-.000242,.655159,-.786618,.000120,.718019,-.728334,.000479,.775860,-.664801,.000825,.828237,-.596436,.001146,.874734,-.523695,.001427,.914963,-.447078,.001654,.948574,-.367125,.001812,.975259,-.284422,.001888,.994766,-.199594,.001876,1.006910,-.113300,.001774,1.011574,-.026213,.001587,1.008719,.060987,.001329,.998368,.147631,.001015,.980606,.233062,.000662,.955570,.316642,.000285,.923450,.397750,-.000101,.884481,.475785,-.000485,.838949,.550168,-.000857,.787184,.620347,-.001207,.729561,.685795,-.001528,.666500,.746022,-.001813,.598461,.800571,-.002056,.525940,.849026,-.002252,.449469,.891014,-.002397,.369611,.926211,-.002489,.286957,.954338,-.002526,.202120,.975172,-.002506,.115732,.988542,-.002430,.028438,.994333,-.002299,-.059104,.992488,-.002117,-.146237,.983007,-.001886,-.232298,.965948,-.001612,-.316635,.941428,-.001300,-.398604,.909621,-.000958,-.477576,.870756,-.000592,-.552946,.825118,-.000211,-.624132,.773044,.000174,-.690581,.714920,.000554,-.751773,.651181,.000914,-.807224,.582308,.001240,-.856489,.508825,.001517,-.899166,.431303,.001728,-.934904,.350357,.001858,-.963411,.266644,.001896,-.984469,.180855,.001838,-.997935,.093703,.001688,-1.003754,.005900,.001457,-1.001943,-.081855,.001162,-.992585,-.168881,.000820,-.975822,-.254528,.000449,-.951846,-.338173,.000063,-.920893,-.419219,-.000324,-.883244,-.497099,-.000702,-.839220,-.571278,-.001061,-.789179,-.641251,-.001393,-.733514,-.706550,-.001691,-.672650,-.766742,-.001951,-.607042,-.821432,-.002166,-.537168,-.870264,-.002334,-.463532,-.912924,-.002451,-.386657,-.949140,-.002515,-.307081,-.978681,-.002525,-.225359,-1.001363,-.002482,-.142054,-1.017042,-.002386,-.057738,-1.025621,-.002238,.027011,-1.027046,-.002043,.111614,-1.021309,-.001803,.195490,-1.008445,-.001524,.278064,-.988534,-.001210,.358766,-.961700,-.000868,.437035,-.928112,-.000506,.512321,-.887979,-.000130,.584090,-.841556,.000250,.651825,-.789138,.000625,.715027,-.731059,.000981,.773221,-.667698,.001308,.825954,-.599473,.001591,.872801,-.526846,.001815,.913370,-.450322,.001965,.947305,-.370454,.002029,.974303,-.287838,.001999,.994121,-.203104,.001874,1.006584,-.116912,.001661,1.011587,-.029931,.001374,1.009094,.057173,.001030,.999129,.143742,.000645,.981771,.229128,.000238,.957149,.312698,-.000178,.925446,.393837,-.000589,.886892,.471945,-.000985,.841762,.546443,-.001355,.790384,.616777,-.001693,.733125,.682421,-.001990,.670400,.742881,-.002241,.602663,.797699,-.002441,.530407,.846454,-.002586,.454159,.888772,-.002673,.374481,.924321,-.002700,.291958,.952821,-.002667,.207204,.974042,-.002575,.120847,.987810,-.002425,.033535,.994003,-.002220,-.054076,.992560,-.001964,-.141324,.983475,-.001664] },
  juno: { jd0: 2460310.5, step: 15.0, xyz: [3.496169,3.551095,-.104487,3.422094,3.615030,-.122500,3.332317,3.704146,-.103747,3.249102,3.781390,-.117361,3.159384,3.858588,-.106756,3.069406,3.938253,-.112092,2.978946,4.006330,-.107904,2.882595,4.087545,-.104957,2.791629,4.146745,-.107751,2.688802,4.229274,-.094667,2.597924,4.279365,-.106091,2.487445,4.363611,-.076533,2.398344,4.403656,-.103299,2.290970,4.468828,-.081170,2.193302,4.519424,-.099010,2.086821,4.573707,-.084558,1.983263,4.626315,-.093410,1.877413,4.671066,-.085969,1.768532,4.724353,-.085804,1.663372,4.760205,-.085426,1.549602,4.813113,-.076161,1.445473,4.840334,-.083710,1.326271,4.893097,-.061913,1.224111,4.911354,-.080509,1.104667,4.951836,-.052126,.999876,4.972898,-.076117,.883409,5.001293,-.057360,.773173,5.024915,-.070269,.658793,5.043707,-.059164,.544475,5.067265,-.062886,.432075,5.077408,-.059070,.314138,5.099938,-.053495,.203926,5.101907,-.057439,.082424,5.122973,-.041135,-.025110,5.116988,-.054453,-.151173,5.136078,-.020223,-.254513,5.122516,-.050144,-.374122,5.124104,-.026256,-.483835,5.118447,-.044528,-.599721,5.110415,-.029472,-.712618,5.104780,-.037431,-.825215,5.088531,-.030100,-.940479,5.081532,-.028663,-1.049790,5.057793,-.028983,-1.167056,5.048753,-.017691,-1.272833,5.018003,-.026493,-1.392283,5.006515,-.002746,-1.493888,4.969133,-.022717,-1.610608,4.945366,.008337,-1.712503,4.911240,-.017668,-1.823550,4.877511,.002376,-1.928259,4.844373,-.011337,-2.034721,4.802989,.000260,-2.140803,4.768659,-.003493,-2.242965,4.720615,.000452,-2.349714,4.684177,.005817,-2.447528,4.630114,.001874,-2.554912,4.591145,.017917,-2.648054,4.531550,.004679,-2.756350,4.489225,.035541,-2.844112,4.425025,.008720,-2.945097,4.368586,.035730,-3.035340,4.310666,.013898,-3.130226,4.246888,.030732,-3.221445,4.188703,.020486,-3.310963,4.119059,.028952,-3.402103,4.059252,.028496,-3.486420,3.984554,.028938,-3.577116,3.922542,.038567,-3.656181,3.843414,.030449,-3.746292,3.778568,.051669,-3.819846,3.695746,.033183,-3.906991,3.621332,.069809,-3.977137,3.541754,.037145,-4.055791,3.459146,.059489,-4.127762,3.381650,.042319,-4.200067,3.294040,.055244,-4.271501,3.215660,.048825,-4.337924,3.124059,.053459,-4.408137,3.044009,.056926,-4.468831,2.949128,.053332,-4.537524,2.866845,.067247,-4.592450,2.769381,.054537,-4.659610,2.683964,.081810,-4.708547,2.585042,.056989,-4.767847,2.488292,.086492,-4.816884,2.396346,.060609,-4.868670,2.295205,.078500,-4.917307,2.203557,.065456,-4.962642,2.099499,.074373,-5.009639,2.006918,.071677,-5.048890,1.900746,.072312,-5.093782,1.806648,.079652,-5.127098,1.699044,.071770,-5.169633,1.602803,.090257,-5.197034,1.494627,.072487,-5.237073,1.394029,.107736,-5.258561,1.287733,.074435,-5.287792,1.177961,.098264,-5.311547,1.078650,.077510,-5.333770,.966979,.090956,-5.355901,.867629,.081876,-5.371818,.755020,.086626,-5.391559,.654919,.087694,-5.401491,.542061,.084108,-5.418453,.440667,.095479,-5.422574,.328308,.083029,-5.436547,.224722,.106461,-5.434982,.114023,.083110,-5.441245,.001058,.115413,-5.438647,-.100516,.084401,-5.436922,-.214773,.103045,-5.433546,-.315058,.086844] },
  lucy: { jd0: 2460310.5, step: 30.0, xyz: [-1.813605,-1.279747,-.000880,-1.599465,-1.462046,-.001294,-1.354455,-1.597707,-.001114,-1.071911,-1.685604,-.000805,-.753710,-1.716931,-.000463,-.405400,-1.678542,-.000104,-.036842,-1.552834,.000257,.332745,-1.316229,.000598,.663424,-.939814,.000872,.872175,-.404145,.000989,.822767,.236212,.000815,.450833,.779135,.000323,-.129646,1.033200,-.022026,-.747287,1.015329,-.068966,-1.271999,.859264,-.107205,-1.704570,.637343,-.137636,-2.062201,.386044,-.162000,-2.360550,.123040,-.181701,-2.611456,-.142747,-.197745,-2.823632,-.406596,-.210855,-3.003553,-.665911,-.221554,-3.156124,-.919238,-.230235,-3.285138,-1.165757,-.237198,-3.393588,-1.405020,-.242675,-3.483878,-1.636796,-.246853,-3.557967,-1.860985,-.249883,-3.617479,-2.077570,-.251889,-3.663774,-2.286559,-.252967,-3.698000,-2.488018,-.253206,-3.721140,-2.682035,-.252687,-3.734045,-2.868688,-.251472,-3.737451,-3.048057,-.249618,-3.732009,-3.220220,-.247174,-3.718290,-3.385250,-.244181,-3.696802,-3.543216,-.240678,-3.667999,-3.694179,-.236699,-3.632286,-3.838195,-.232275,-3.590027,-3.975306,-.227432,-3.541555,-4.105550,-.222195,-3.487170,-4.228952,-.216589,-3.427076,-4.343612,-.210097,-3.361468,-4.448152,-.202354,-3.290698,-4.545868,-.194300,-3.214972,-4.636747,-.185953,-3.134480,-4.720761,-.177332,-3.049400,-4.797875,-.168451,-2.960553,-4.868421,-.159890,-2.868267,-4.932442,-.151809,-2.771867,-4.989396,-.143510,-2.671496,-5.039208,-.135006,-2.567288,-5.081790,-.126308,-2.459373,-5.117041,-.117428,-2.347873,-5.144847,-.108378,-2.232912,-5.165077,-.099167,-2.114608,-5.177583,-.089809,-1.992790,-5.182084,-.081275,-1.866770,-5.178072,-.076242,-1.737767,-5.165785,-.071086,-1.605906,-5.144996,-.065813,-1.471312,-5.115451,-.060428,-1.333954,-5.076760,-.055220] },
  psyche: { jd0: 2460310.5, step: 15.0, xyz: [-.188363,1.274287,.022624,-.434713,1.310004,.024755,-.670242,1.312518,.026261,-.891954,1.287673,.027221,-1.098322,1.240444,.027729,-1.288751,1.174921,.027896,-1.463187,1.094451,.027823,-1.621844,1.001790,.027566,-1.765365,.898859,.027364,-1.893984,.787873,.027087,-2.008154,.670378,.026750,-2.108466,.547448,.026462,-2.195381,.420242,.026211,-2.269331,.289792,.025971,-2.330721,.157151,.025699,-2.379966,.023096,.025385,-2.417458,-.111351,.024978,-2.443573,-.245833,.024501,-2.458697,-.379313,.023920,-2.463131,-.511591,.023240,-2.457158,-.642352,.022452,-2.441070,-.771095,.021543,-2.415136,-.897380,.020495,-2.379707,-1.020487,.019332,-2.334995,-1.140112,.018028,-2.281192,-1.255981,.016550,-2.218533,-1.367670,.014884,-2.147309,-1.474650,.013046,-2.067726,-1.576547,.011006,-1.980094,-1.672827,.008800,-1.884765,-1.762910,.006484,-1.782014,-1.846355,.004053,-1.672215,-1.922568,.001585,-1.555687,-1.991042,-.000888,-1.432740,-2.051297,-.003358,-1.303704,-2.102837,-.005814,-1.168913,-2.145206,-.008266,-1.028557,-2.178383,-.010860,-.883016,-2.201879,-.013630,-.732836,-2.214918,-.016527,-.578487,-2.217021,-.019619,-.420606,-2.207507,-.022913,-.259963,-2.185574,-.026344,-.097673,-2.150046,-.029635,.065256,-2.100165,-.032728,.227703,-2.035219,-.035587,.388369,-1.954508,-.038169,.545750,-1.857367,-.040429,.698104,-1.743204,-.042319,.843419,-1.611541,-.043783,.979384,-1.462088,-.044763,1.103369,-1.294822,-.045196,1.212424,-1.110109,-.045019,1.303312,-.908837,-.044185,1.372589,-.692572,-.042630,1.416763,-.463714,-.040296,1.432535,-.225633,-.037156,1.417139,.017291,-.033208,1.370260,.261024,-.032626,1.294387,.501356,-.041803,1.186481,.729267,-.049939,1.049494,.939328,-.056851,.887624,1.127175,-.062417,.705819,1.289802,-.066585,.509254,1.425599,-.069367,.302904,1.534206,-.070824,.091240,1.616242,-.071053,-.121927,1.673009,-.070167,-.333943,1.705840,-.068168,-.542352,1.716648,-.065162,-.745042,1.707560,-.061300,-.940322,1.680723,-.056748,-1.127349,1.637774,-.051530,-1.305357,1.580426,-.045729,-1.474130,1.509953,-.039304,-1.633004,1.428084,-.032454,-1.781848,1.336046,-.025198,-1.920506,1.235069,-.017604,-2.048897,1.126293,-.009736,-2.166993,1.010794,-.001662,-2.274833,.889528,.006563,-2.372500,.763363,.014888,-2.460104,.633097,.023264,-2.537778,.499461,.031647,-2.605682,.363200,.039990,-2.663984,.225004,.048247,-2.712848,.085307,.056397,-2.752455,-.055351,.064408,-2.782999,-.196463,.072249,-2.804680,-.337552,.079892,-2.817704,-.478175,.087313,-2.822283,-.617914,.094487,-2.818634,-.756376,.101396,-2.806976,-.893196,.108021,-2.787533,-1.028029,.114348,-2.760526,-1.160549,.120361,-2.726210,-1.290438,.126051,-2.684899,-1.417369,.131412,-2.636701,-1.541118,.136428,-2.581838,-1.661427,.141091,-2.520534,-1.778047,.145392,-2.453009,-1.890742,.149326,-2.379487,-1.999285,.152887,-2.300186,-2.103456,.156069,-2.215330,-2.203043,.158868,-2.125139,-2.297843,.161279,-2.029837,-2.387655,.163299,-1.929649,-2.472286,.164924,-1.824810,-2.551547,.166152,-1.715669,-2.625271,.166990,-1.602329,-2.693257,.167425,-1.485024,-2.755329,.167456,-1.363996,-2.811313,.167079,-1.239492,-2.861037,.166294,-1.111765,-2.904334,.165100,-.981075,-2.941039,.163496,-.847710,-2.971001,.161483,-.712079,-2.994120,.159075,-.574319,-3.010179,.156258,-.434726,-3.019028,.153033,-.293608,-3.020527,.149403,-.151330,-3.014566,.145374] },
  clipper: { jd0: 2460598.5, step: 15.0, xyz: [.925324,.371175,.000180,.765723,.639435,.011061,.555455,.865317,.021197,.311228,1.038980,.030068,.050460,1.158983,.037390,-.212849,1.229836,.043131,-.469202,1.258663,.047402,-.712908,1.252908,.050374,-.940912,1.219269,.052251,-1.151874,1.163363,.053182,-1.336121,1.097111,.057674,-1.501086,1.018307,.062380,-1.649341,.928120,.066383,-1.781426,.828800,.069734,-1.897900,.722194,.072474,-1.999309,.609837,.074639,-2.086165,.493028,.076260,-2.158944,.372881,.077366,-2.218075,.250369,.077983,-2.263949,.126355,.078133,-2.296913,.001614,.077830,-2.317276,-.123139,.077100,-2.325308,-.247241,.075960,-2.321249,-.370060,.074425,-2.305305,-.490986,.072509,-2.277653,-.609420,.070224,-2.238443,-.724761,.067583,-2.187803,-.836402,.064597,-2.125838,-.943712,.061277,-2.052633,-1.046030,.057633,-1.968260,-1.142653,.053675,-1.872778,-1.232823,.049414,-1.766242,-1.315709,.044862,-1.648706,-1.390392,.040031,-1.520234,-1.455840,.034934,-1.380916,-1.510887,.029588,-1.230887,-1.554189,.024013,-1.070351,-1.584195,.018233,-.899634,-1.599083,.012280,-.719243,-1.596701,.006197,-.529971,-1.574484,.000038,-.333058,-1.529350,-.006119,-.130452,-1.457603,-.012166,.074781,-1.354832,-.017949,.277794,-1.215923,-.023245,.470928,-1.035348,-.027733,.642287,-.808213,-.030953,.774338,-.532910,-.032294,.844417,-.216217,-.031064,.830960,.120903,-.026772,.726272,.444522,-.019544,.544533,.721771,-.010233,.313041,.935576,.000119,.014105,1.074004,.017005,-.286306,1.155092,.033012,-.575997,1.190508,.047740,-.849454,1.191514,.061109,-1.105055,1.167070,.073186,-1.343050,1.123819,.084093,-1.564473,1.066576,.093961,-1.770611,.998836,.102909,-1.962765,.923160,.111044,-2.142157,.841448,.118455,-2.309889,.755134,.125221,-2.466942,.665315,.131408,-2.614182,.572839,.137071,-2.752374,.478374,.142260,-2.882190,.382450,.147015,-3.004227,.285491,.151373,-3.119013,.187843,.155365,-3.227016,.089789,.159018,-3.328656,-.008441,.162358,-3.424310,-.106651,.165405,-3.514315,-.204680,.168179,-3.598977,-.302393,.170697,-3.678572,-.399674,.172973,-3.753351,-.496425,.175023,-3.823543,-.592562,.176858,-3.889357,-.688013,.178491,-3.950984,-.782715,.179930,-4.008602,-.876614,.181187,-4.062371,-.969662,.182268,-4.112442,-1.061819,.183184,-4.158952,-1.153045,.183940,-4.202032,-1.243310,.184544,-4.241799,-1.332584,.185001,-4.278365,-1.420840,.185319,-4.311834,-1.508055,.185501,-4.342304,-1.594207,.185554,-4.369864,-1.679277,.185482,-4.394600,-1.763247,.185289,-4.416592,-1.846100,.184980,-4.435915,-1.927822,.184558,-4.452640,-2.008397,.184027,-4.466834,-2.087813,.183391,-4.478558,-2.166056,.182652,-4.487873,-2.243115,.181814,-4.494835,-2.318977,.180880,-4.499496,-2.393631,.179853,-4.501906,-2.467066,.178734,-4.502114,-2.539270,.177527,-4.500163,-2.610233,.176233,-4.496098,-2.679943,.174856] },
};
interface Craft { key: string; name: string; color: string; fact: string; earthClose?: boolean; near?: string }
const CRAFT: Craft[] = [
  { key: "voyager1", name: "Voyager 1", color: "#f2f2f2", fact: "Launched in 1977, it is the most distant human-made object. It entered interstellar space in 2012." },
  { key: "voyager2", name: "Voyager 2", color: "#e4e4e4", fact: "The only spacecraft to have flown past all four giant planets: Jupiter, Saturn, Uranus and Neptune. It entered interstellar space in 2018." },
  { key: "newhorizons", name: "New Horizons", color: "#f0d8a0", fact: "Flew past Pluto in July 2015 and the Kuiper belt object Arrokoth in January 2019." },
  { key: "pioneer10", name: "Pioneer 10", color: "#d0c8b8", fact: "The first spacecraft to cross the asteroid belt and fly past Jupiter, in 1973. Contact was lost in 2003; it is coasting toward Aldebaran." },
  { key: "pioneer11", name: "Pioneer 11", color: "#c8c0b0", fact: "Flew past Jupiter in 1974 and was the first to visit Saturn, in 1979. Contact was lost in 1995." },
  { key: "parker", name: "Parker Solar Probe", color: "#ffb060", fact: "The closest spacecraft to the Sun, diving through the solar corona, and the fastest human-made object." },
  { key: "jwst", name: "JWST", color: "#ffd27a", earthClose: true, fact: "The James Webb Space Telescope orbits the Sun near the Sun–Earth L2 point, about 1.5 million km from Earth, keeping its sunshield facing the Sun." },
  { key: "juno", name: "Juno", color: "#d8b384", near: "jupiter", fact: "Has been orbiting Jupiter since July 2016, studying its atmosphere, gravity and magnetic field." },
  { key: "lucy", name: "Lucy", color: "#c8e0a0", fact: "A NASA mission touring Jupiter's Trojan asteroids, which share Jupiter's orbit ahead of and behind the planet." },
  { key: "psyche", name: "Psyche", color: "#c0c8d8", fact: "On its way to the metal-rich asteroid 16 Psyche, with arrival planned for 2029." },
  { key: "clipper", name: "Europa Clipper", color: "#d0d8f0", fact: "Launched in October 2024 to study Jupiter's icy moon Europa, arriving in 2030." },
];
const CRAFT_INDEX: Record<string, number> = {};
CRAFT.forEach((c, i) => { CRAFT_INDEX[c.key] = i; });

function craftHelio(key: string, jd: number): V3 | null {
  const t = CRAFT_TRACKS[key];
  if (!t) return null;
  const n = t.xyz.length / 3;
  let f = (jd - t.jd0) / t.step;
  if (f < 0) f = 0;
  if (f > n - 1) f = n - 1;
  const k = Math.min(n - 2, Math.floor(f));
  const u = f - k;
  return [
    t.xyz[k * 3] + (t.xyz[(k + 1) * 3] - t.xyz[k * 3]) * u,
    t.xyz[k * 3 + 1] + (t.xyz[(k + 1) * 3 + 1] - t.xyz[k * 3 + 1]) * u,
    t.xyz[k * 3 + 2] + (t.xyz[(k + 1) * 3 + 2] - t.xyz[k * 3 + 2]) * u,
  ];
}

// ---- Earth satellites: representative orbits (not live tracking data) ----
const EARTH_EQ_POLE: V3 = [0, -0.3977772, 0.9174821]; // Earth's north pole in J2000 ecliptic coordinates
interface EarthSat { key: string; name: string; aKm: number; inc: number; periodDays: number; count: number; shell: boolean; color: string; type: string; fact: string }
const EARTH_SATS: EarthSat[] = [
  { key: "iss", name: "ISS", aKm: 6793, inc: 51.6, periodDays: 0.0646, count: 1, shell: false, color: "#ffffff", type: "Space station (representative orbit)", fact: "The International Space Station orbits about 420 km up, circling Earth roughly every 93 minutes. Shown on a representative orbit, not live tracking." },
  { key: "hubble", name: "Hubble", aKm: 6908, inc: 28.5, periodDays: 0.0663, count: 1, shell: false, color: "#cfe3ff", type: "Space telescope (representative orbit)", fact: "The Hubble Space Telescope has orbited about 540 km up since 1990. Shown on a representative orbit, not live tracking." },
  { key: "starlink", name: "Starlink shell", aKm: 6921, inc: 53, periodDays: 0.0665, count: 420, shell: true, color: "#8fd3ff", type: "Satellite constellation (representative)", fact: "Thousands of Starlink internet satellites orbit mostly near 550 km, in shells at inclinations such as 53°. Shown as a representative shell." },
  { key: "gps", name: "GPS shell", aKm: 26560, inc: 55, periodDays: 0.4986, count: 31, shell: true, color: "#9dffb0", type: "Navigation satellites (representative)", fact: "GPS satellites orbit about 20,200 km up, circling Earth twice a day in six orbital planes inclined 55°. Shown as a representative shell." },
  { key: "geo", name: "Geostationary ring", aKm: 42164, inc: 0.05, periodDays: 0.99727, count: 180, shell: true, color: "#ffe08a", type: "Geostationary orbit (representative)", fact: "At about 35,786 km above the equator, satellites orbit once per sidereal day and stay fixed over one spot on Earth. Home to TV, weather and communications satellites." },
];
const ESAT_INDEX: Record<string, number> = {};
EARTH_SATS.forEach((s, i) => { ESAT_INDEX[s.key] = i; });

// Position of a satellite in its representative orbit, km, ecliptic frame, relative to Earth.
function esatRel(s: EarthSat, idx: number, jd: number): V3 {
  const pole = EARTH_EQ_POLE;
  let u = norm(cross([0, 0, 1], pole));
  if (len(cross([0, 0, 1], pole)) < 1e-9) u = [1, 0, 0];
  const v = cross(pole, u);
  const nodeAng = (idx % 6) * 60 * D2R + (s.key === "starlink" ? 20 * D2R : 0);
  const nodeDir = add(mul(u, Math.cos(nodeAng)), mul(v, Math.sin(nodeAng)));
  const inPlane = cross(pole, nodeDir); // direction of increasing inclination tilt
  const I = s.inc * D2R;
  const h = add(mul(pole, Math.cos(I)), mul(inPlane, Math.sin(I))); // orbit normal
  const P = nodeDir;
  const Q = cross(h, P);
  const planes = s.key === "gps" ? 6 : s.key === "starlink" ? 12 : 1;
  const phase = ((idx / s.count) * (s.key === "geo" || s.count < 3 ? 1 : planes) + idx * 0.618034) % 1;
  const th = 2 * Math.PI * (phase + (jd - 2451545.0) / s.periodDays * (s.key === "geo" ? 1 : 1));
  return add(mul(P, s.aKm * Math.cos(th)), mul(Q, s.aKm * Math.sin(th)));
}



// ======================= 3D rendering constants =======================
// Display radii in scene units (exaggerated; real ratios are far too small to see).
const PLANET_R: Record<string, number> = { sun: 0.2, mercury: 0.012, venus: 0.026, earth: 0.03, mars: 0.018, jupiter: 0.09, saturn: 0.077, uranus: 0.05, neptune: 0.048, pluto: 0.01, moon: 0.0085 };
// Display radius of each moon system around its planet (scene units).
const SYS_R: Record<string, number> = { mars: 0.09, jupiter: 0.34, saturn: 0.4, uranus: 0.2, neptune: 0.16, pluto: 0.06 };
// Mean radii in km for moons and small bodies.
const BODY_RKM: Record<string, number> = { phobos: 11.1, deimos: 6.2, io: 1821.6, europa: 1560.8, ganymede: 2634.1, callisto: 2410.3, mimas: 198.2, enceladus: 252.1, tethys: 531.1, dione: 561.4, rhea: 763.8, titan: 2574.7, iapetus: 734.5, miranda: 235.8, ariel: 578.9, umbriel: 584.7, titania: 788.4, oberon: 761.4, triton: 1353.4, charon: 606, ceres: 469.7, vesta: 262.7, pallas: 256, hygiea: 216.5, eris: 1163, haumea: 780, makemake: 715, apophis: 0.17, halley: 5.5, "67p": 2, encke: 2.4 };
const smallR = (key: string) => Math.max(0.0012, 0.0045 * Math.pow((BODY_RKM[key] || 50) / 1000, 0.6));
// IAU 2015 rotation elements: pole RA, pole Dec (deg, J2000 equator), W0 (deg), W rate (deg/day).
const ROT: Record<string, number[]> = {
  sun: [286.13, 63.87, 84.176, 14.1844],
  mercury: [281.0103, 61.4155, 329.5988, 6.1385108],
  venus: [272.76, 67.16, 160.2, -1.4813688],
  earth: [0, 90, 190.147, 360.9856235],
  mars: [317.269, 54.432, 176.049863, 350.891982443297],
  jupiter: [268.056595, 64.495303, 284.95, 870.536],
  saturn: [40.589, 83.537, 38.9, 810.7939024],
  uranus: [257.311, -15.175, 203.81, -501.1600928],
  neptune: [299.36, 43.46, 249.978, 541.1397757],
  pluto: [132.993, -6.163, 302.695, 56.3625225],
  moon: [269.9949, 66.5392, 38.3213, 13.17635815],
};
const OBLQ = 23.4392911 * Math.PI / 180;
const eqToEcl = (v: V3): V3 => [v[0], v[1] * Math.cos(OBLQ) + v[2] * Math.sin(OBLQ), -v[1] * Math.sin(OBLQ) + v[2] * Math.cos(OBLQ)];
// Galactic north pole and galactic center in J2000 ecliptic coordinates.
const GAL_NP: V3 = [-0.8676, -0.0003, 0.4971];
const GAL_C: V3 = [-0.05486, -0.99382, -0.09654];

// Planet texture maps: Solar System Scope (solarsystemscope.com), CC BY 4.0, downscaled.
const TEX: Record<string, string> = {
  "earth_daymap": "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1TMAMruMDrPO1mPnedmnnxtLGrJsyKmBAO85utc0hmYZwufrLNmoWtc5CjHntOHxHWHU2kIfc9NgZhhxPJKvRfJNRRWusNthcgD0Ezp7fAvSzl5uU5x5yOJ621bdvo4bd2T6zU/ibi/LyjsM5kEREYqKpBtt2xERLECIiAIiIAiIgCIiAei4ay2cPrQYHKMZHzklZKnGMTm8EtyXpYHBPMCD0MuWWPUzLgsF74njZo7cjR6OOdwRYV+oO+d95tzBmG3XaUbOIaRRguzMP4RkTFPEtPY6qeZDnYsNsyPFOrot5IXVnodJp28LxT8LHlUeZlW5imeXoT0M3r4gV5U5sqvvMMY6yvqbc1gqPh3AExovZTtXxK3WwAhtsYxODcnhWsm+x7zvaq3kQF9gRv8APynAsYu5JOZ36Nvc16OPPXBrERPROUREQBERAEREAREQBERAEREAREQBERAEREAREQBPR6Nkr4UlKqeZrCWPoBgD7kn6zznSd3T1FK61+Elc7bZJnDq2+EdGDsnrcElSdiNpBrNRXVW37VS4BC4wTKuv1D0WAIw5uXf3c/WcuZ4dNvW6TL5MtcI3sse0g2MWI85rET0UklSOURESSBERAEREAREQBERAE2Wx1UqrsFPYGaxIaT7JEREkgREQBERAEREAREQBERAEREAREQDaux6mDVsVI8jMM7OxZmYsepJmIkbVd0TYiIkkFrSa16bgWPMrH3875H/adT/EKAnMrqzHtzbmcGYOcbTly6eM+TWOWUeC5q9fZqFKMAozkAYIAx5ypMsVJ90EDHeYmuGChGkVnJyfIiIVSzBVBJJwAO81KAdRtn085tYnKTggjbceslfTGlA9zBSRkID73/aRPYzhQx2UYExUnKVx6/70WquzWIibFRERAEREAREQBERAEREAREQBERAEREAu8G0o1vFNNS3KVawcysxAIz023+07vEa6qLzj3QF3OMb955nT3Np7ktQkMpBGDjvmdK3UU6pH5tQoTl2WzPOPLtg/eceoxyk0/RvikonLtKGwmvm5f5jvNYIwcZB9RM8x5eXAx8t51LpUYsxERLECImcDkzzDOccuDn5wDEREAREQBERAEREAREQBERAEREAREQBERAMsuFU8ynmGcA5I+flMREAREQBERAEREAREQBERAEREAREQBMo7VuGQ4I6GYiQ0mqZJvba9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",
  "earth_nightmap": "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",
  "earth_clouds": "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",
  "jupiter": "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",
  "saturn": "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",
  "mars": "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",
  "venus_atmosphere": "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",
  "mercury": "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",
  "uranus": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCABAAIADASIAAhEBAxEB/8QAGgABAQEBAQEBAAAAAAAAAAAAAAMEBQECB//EABkQAQADAQEAAAAAAAAAAAAAAAABEhNREf/EABgBAQEAAwAAAAAAAAAAAAAAAAABAgQF/8QAFREBAQAAAAAAAAAAAAAAAAAAABH/2gAMAwEAAhEDEQA/AP094tSHlIbbkJC1IKQCItSCkAiLUgpAIi1IeUBIWpBSARFqQUgEXqtIKQD40NGexYGjQ0Z7FgaNDRnsWBo0NGexYGjQ0Z7FgaNDRnsWBo0NGexYGjQ0Z7FgZto6bR1zN5N5RlHT2jptHXM3k3kI6e0dNo65m8m8hHT2jptHXM3k3kI6e0dNo65m8m8hHT2jptHXM3k3kI6e0dNo65m8m8hHT2jptHXM3k3kIzXgvCXrwVa8F4R9BVrwXhH09EWvBeEXvoK3gvCXrwFrwXhH0FWvBeET0Ra8F4Re+g//2Q==",
  "neptune": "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",
  "moon": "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",
  "sun": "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",
};

function defaultDist(mode: ScaleMode, w: number, h: number): number {
  const outer = mode === "true" ? 31 : Math.log(1 + 31 / LOG_K);
  const aspect = Math.min(1, w / Math.max(1, h));
  return (outer * 2.3) / Math.max(0.35, aspect) * (h < w ? 1 : 1);
}

export default function SolarSystemLive() {
  const theme = useGrokTheme();
  const fontFamily = theme.font.family;
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clockRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  const [playing, setPlaying] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [reverse, setReverse] = useState(false);
  const [mode, setMode] = useState<ScaleMode>("log");
  const [showPluto, setShowPluto] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [layers, setLayers] = useState<Record<LayerId, boolean>>(defaultLayers());
  const [layersOpen, setLayersOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [glFail, setGlFail] = useState(false);
  const [following, setFollowing] = useState(false);
  const [labelCats, setLabelCats] = useState<Record<LabelCat, boolean>>(defaultLabels());
  const [showOrbits, setShowOrbits] = useState(true);
  const [sheetSnap, setSheetSnap] = useState<"peek" | "half" | "full">("half");
  const [sheetDrag, setSheetDrag] = useState(0);
  const [browseCat, setBrowseCat] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [land, setLand] = useState(false);
  const [skyOn, setSkyOn] = useState(false);
  const [skyLocOpen, setSkyLocOpen] = useState(false);
  const [skyLocStatus, setSkyLocStatus] = useState<"default" | "locating" | "gps" | "manual" | "denied">("default");
  const [latText, setLatText] = useState("31.77");
  const [lonText, setLonText] = useState("35.21");
  const [skySensor, setSkySensor] = useState<"waiting" | "sensor" | "none">("waiting");
  const [langPref, setLangPref] = useState<LangPref>(() => readLangPref());
  const [devLangTick, setDevLangTick] = useState(0);
  const lang: Lang = useMemo(() => resolveLang(langPref), [langPref, devLangTick]);
  const t = (key: string, vars?: Record<string, string | number>) => tr(lang, key, vars);
  const nm = (key: string, fallback: string) => objName(lang, key, fallback);
  const rtl = isRtl(lang);
  useEffect(() => {
    const onLang = () => setDevLangTick((x: number) => x + 1);
    window.addEventListener("languagechange", onLang);
    return () => window.removeEventListener("languagechange", onLang);
  }, []);
  useEffect(() => {
    try { document.documentElement.lang = lang; document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr"; } catch { /* ignore */ }
  }, [lang]);
  const chooseLang = (p: LangPref) => { setLangPref(p); try { localStorage.setItem("ssl_lang", p); } catch { /* ignore */ } };
  const [constellationsOn, setConstellationsOn] = useState(() => {
    try { return localStorage.getItem("ssl_constellations") !== "0"; } catch { return true; }
  });
  const skyOnRef = useRef(false);
  skyOnRef.current = skyOn;
  const sheetDragRef = useRef<{ y0: number; x0: number; t0: number; moved: boolean } | null>(null);

  const sim = useRef<SimState>({
    simMs: Date.now(),
    lastFrame: 0,
    playing: true,
    speed: 1,
    reverse: false,
    mode: "log",
    showPluto: true,
    showMoon: true,
    follow: null,
    cam: { yaw: -0.6, pitch: 0.95, dist: 11, target: [0, 0, 0] },
    hits: [],
    labelBoxes: [],
    layers: defaultLayers(),
    sceneReg: {},
    helioReg: {},
    beltA: null,
    beltK: null,
    earthClose: false,
    esatPts: {},
    fly: null,
    labels: defaultLabels(),
    showOrbits: true,
    labelAlpha: {},
    labelLast: 0,
    tracking: true,
    anim: null,
    uiSel: null,
    savedMode: null,
    lang: resolveLang(readLangPref()),
    constellations: (() => { try { return localStorage.getItem("ssl_constellations") !== "0"; } catch { return true; } })(),
    sky: { on: false, lat: 31.77, lon: 35.21, mode: "drag", q: null, qTarget: null, dragAz: 180, dragAlt: 25, heading: 180, alt: 25, sensorSeen: 0, absolute: false },
  });
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;

  useEffect(() => { sim.current.playing = playing; }, [playing]);
  useEffect(() => { sim.current.speed = SPEEDS[speedIdx].mult; }, [speedIdx]);
  useEffect(() => { sim.current.reverse = reverse; }, [reverse]);
  useEffect(() => { sim.current.showPluto = showPluto; }, [showPluto]);
  useEffect(() => { sim.current.layers = layers; }, [layers]);
  useEffect(() => { sim.current.labels = labelCats; }, [labelCats]);
  useEffect(() => { sim.current.showOrbits = showOrbits; }, [showOrbits]);
  useEffect(() => { sim.current.constellations = constellationsOn; }, [constellationsOn]);
  useEffect(() => { sim.current.lang = lang; }, [lang]);
  useEffect(() => { if (selected) setSheetSnap("half"); }, [selected]);
  useEffect(() => {
    const onResize = () => setLand(window.innerWidth > window.innerHeight && window.innerHeight < 560);
    onResize();
    window.addEventListener("resize", onResize);
    try { if (!localStorage.getItem("ssl_hint_seen_v11")) setHintOpen(true); } catch { setHintOpen(true); }
    const id = window.setInterval(() => {
      const s = sim.current;
      const f = !!(s.follow && s.tracking && s.follow === s.uiSel);
      setFollowing((prev: any) => (prev === f ? prev : f));
    }, 250);
    return () => { window.removeEventListener("resize", onResize); window.clearInterval(id); };
  }, []);
  const dismissHint = () => {
    setHintOpen(false);
    try { localStorage.setItem("ssl_hint_seen_v11", "1"); } catch { /* ignore */ }
  };
  const requestLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { setSkyLocStatus("denied"); setSkyLocOpen(true); return; }
    setSkyLocStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = pos.coords.latitude, lo = pos.coords.longitude;
        sim.current.sky.lat = la; sim.current.sky.lon = lo;
        setLatText(la.toFixed(3)); setLonText(lo.toFixed(3));
        setSkyLocStatus("gps");
        try { localStorage.setItem("ssl_sky_loc", JSON.stringify({ lat: la, lon: lo, src: "gps" })); } catch { /* ignore */ }
      },
      () => { setSkyLocStatus((st: "default" | "locating" | "gps" | "manual" | "denied") => (st === "gps" || st === "manual" ? st : "denied")); setSkyLocOpen(true); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };
  const applyManualLocation = () => {
    const la = parseFloat(latText.replace(",", ".")), lo = parseFloat(lonText.replace(",", "."));
    if (!isFinite(la) || !isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) return;
    sim.current.sky.lat = la; sim.current.sky.lon = lo;
    setSkyLocStatus("manual");
    setSkyLocOpen(false);
    try { localStorage.setItem("ssl_sky_loc", JSON.stringify({ lat: la, lon: lo, src: "manual" })); } catch { /* ignore */ }
  };
  const enterSky = async () => {
    const s = sim.current;
    closeOverlays();
    selectBody(null);
    try {
      const saved = localStorage.getItem("ssl_sky_loc");
      if (saved) { const o = JSON.parse(saved); if (isFinite(o.lat) && isFinite(o.lon)) { s.sky.lat = o.lat; s.sky.lon = o.lon; setLatText(Number(o.lat).toFixed(3)); setLonText(Number(o.lon).toFixed(3)); setSkyLocStatus(o.src === "gps" ? "gps" : "manual"); } }
    } catch { /* ignore */ }
    s.sky.on = true;
    s.sky.mode = "drag";
    s.sky.q = null;
    s.follow = null; s.fly = null; s.anim = null;
    setSkyOn(true);
    setSkySensor("waiting");
    // Sensors (iOS needs a permission request from a user gesture)
    try {
      const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === "function") {
        const res = await DOE.requestPermission();
        if (res !== "granted") setSkySensor("none");
      }
    } catch { /* ignore */ }
    requestLocation();
  };
  const exitSky = () => {
    sim.current.sky.on = false;
    setSkyOn(false);
    setSkyLocOpen(false);
  };

  useEffect(() => {
    if (!skyOn) return;
    const s = sim.current;
    let gotAbsolute = false;
    const screenAngle = () => {
      const so = (window.screen as unknown as { orientation?: { angle?: number } }).orientation;
      if (so && typeof so.angle === "number") return so.angle;
      const wo = (window as unknown as { orientation?: number }).orientation;
      return typeof wo === "number" ? wo : 0;
    };
    const handle = (e: DeviceOrientationEvent, absolute: boolean) => {
      if (!s.sky.on) return;
      if (e.alpha === null || e.beta === null || e.gamma === null) return;
      if (!absolute && gotAbsolute) return;
      if (absolute) gotAbsolute = true;
      let alpha = e.alpha;
      const wk = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      if (!absolute && typeof wk === "number") { alpha = 360 - wk; absolute = true; gotAbsolute = true; }
      if (!absolute) return; // relative orientation has no compass reference; keep drag-to-look
      const fn = (window as unknown as { __skySetOrientation?: (a: number, b: number, g: number, s: number) => void }).__skySetOrientation;
      if (fn) fn(alpha, e.beta, e.gamma, screenAngle());
      setSkySensor((prev: string) => (prev === "sensor" ? prev : "sensor"));
    };
    const onAbs = (e: Event) => handle(e as DeviceOrientationEvent, true);
    const onRel = (e: Event) => handle(e as DeviceOrientationEvent, !!(e as DeviceOrientationEvent).absolute);
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener, true);
    window.addEventListener("deviceorientation", onRel as EventListener, true);
    const timer = window.setTimeout(() => { if (!s.sky.sensorSeen) setSkySensor((prev: string) => (prev === "sensor" ? prev : "none")); }, 2500);
    const watch = window.setInterval(() => {
      // If the user dragged, the mode becomes "drag"; reflect sensor availability separately.
      if (s.sky.sensorSeen && s.sky.mode === "drag" && performance.now() - s.sky.sensorSeen > 4000) { /* sensor stopped */ }
    }, 1000);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onAbs as EventListener, true);
      window.removeEventListener("deviceorientation", onRel as EventListener, true);
      window.clearTimeout(timer);
      window.clearInterval(watch);
    };
  }, [skyOn]);

  const toggleFollow = () => {
    const s = sim.current;
    if (!selected) return;
    if (following) {
      s.tracking = false;
      setFollowing(false);
    } else {
      s.tracking = true;
      s.follow = selected;
      setFollowing(true);
    }
  };
  const refocus = () => { if (selected) selectBody(selected); };

  const applyMode = (m: ScaleMode) => {
    const s = sim.current;
    s.mode = m;
    const c = canvasRef.current;
    const w = c ? c.clientWidth : 800, h = c ? c.clientHeight : 600;
    if (!s.follow) s.cam.dist = defaultDist(m, w, h);
    setMode(m);
  };

  const goNow = () => {
    sim.current.simMs = Date.now();
  };

  const resetView = () => {
    const s = sim.current;
    s.follow = null;
    s.fly = null;
    const c = canvasRef.current;
    let ty = -0.6;
    while (ty - s.cam.yaw > Math.PI) ty += 2 * Math.PI;
    while (ty - s.cam.yaw < -Math.PI) ty -= 2 * Math.PI;
    s.anim = {
      start: performance.now(), dur: 900,
      fT: [s.cam.target[0], s.cam.target[1], s.cam.target[2]], tT: [0, 0, 0],
      fD: s.cam.dist, tD: defaultDist(s.mode, c ? c.clientWidth : 800, c ? c.clientHeight : 600),
      fY: s.cam.yaw, tY: ty, fP: s.cam.pitch, tP: 0.95,
    };
    setSelected(null);
    setFollowing(false);
  };

  const viewDistFor = (key: string, w: number, h: number): number => {
    const s = sim.current;
    const portrait = h > w ? 1.35 : 1;
    if (key in ESAT_INDEX) return 0.16 * portrait;
    if (key === "earth") return (s.layers.sats || s.layers.craft ? 0.5 : 0.2) * portrait;
    if (key === "moon") return 0.09 * portrait;
    if (key === "jwst") return 0.9 * portrait;
    if (key in MOON_INDEX) return Math.max(0.07, smallR(key) * 22) * portrait;
    if (key === "sun") return 1.4 * portrait;
    const pr = PLANET_R[key];
    if (pr) {
      const sys = SYS_R[key];
      return (s.layers.moons && sys ? sys * 2.4 : pr * 8) * portrait;
    }
    if (key in SMALL_INDEX) return 0.14 * portrait;
    if (key in CRAFT_INDEX) return 0.3 * portrait;
    return 0.5;
  };

  const selectBody = (key: string | null) => {
    const s = sim.current;
    setSelected(key);
    if (key === null) { s.follow = null; s.fly = null; s.uiSel = null; setFollowing(false); return; }
    s.follow = key;
    s.tracking = true;
    s.uiSel = key;
    setFollowing(true);
    const c = canvasRef.current;
    const w = c ? c.clientWidth : 800, h = c ? c.clientHeight : 600;
    s.fly = { start: performance.now(), dur: 1300, fromT: [s.cam.target[0], s.cam.target[1], s.cam.target[2]], fromD: s.cam.dist, toD: viewDistFor(key, w, h), fromYaw: s.cam.yaw, fromPitch: s.cam.pitch, toYaw: key === "sun" ? s.cam.yaw : null, toPitch: key === "sun" ? s.cam.pitch : 0.32 };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !overlay) return;
    const octxN = overlay.getContext("2d");
    if (!octxN) return;
    const octx = octxN;
    const glAttrs = { antialias: true, alpha: false, depth: true, powerPreference: "high-performance" as const };
    const glN = (canvas.getContext("webgl", glAttrs) || canvas.getContext("experimental-webgl", glAttrs)) as WebGLRenderingContext | null;
    if (!glN) { setGlFail(true); return; }
    const gl = glN;
    const s = sim.current;
    const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    let W = 0, H = 0, dpr = 1, glScale = 1;
    let raf = 0;
    let lastInfo = 0;
    let disposed = false;
    const maxDpr = coarse ? 1.75 : 2;

    s.cam.dist = defaultDist(s.mode, wrap.clientWidth, wrap.clientHeight);

    const sizeCanvases = () => {
      const base = Math.min(maxDpr, window.devicePixelRatio || 1);
      dpr = base * glScale;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      const odpr = Math.min(2, window.devicePixelRatio || 1);
      overlay.width = Math.max(1, Math.round(W * odpr));
      overlay.height = Math.max(1, Math.round(H * odpr));
      octx.setTransform(odpr, 0, 0, odpr, 0, 0);
    };
    const resize = () => {
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      overlay.style.width = W + "px";
      overlay.style.height = H + "px";
      sizeCanvases();
      setNarrow(W < 640);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // ---------- WebGL setup ----------
    const PREC = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type) as WebGLShader;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error("shader: " + gl.getShaderInfoLog(sh));
      return sh;
    };
    interface Prog { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
    const program = (vs: string, fs: string, attrs: string[]): Prog => {
      const p = gl.createProgram() as WebGLProgram;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, PREC + fs));
      attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error("link: " + gl.getProgramInfoLog(p));
      const cache: Record<string, WebGLUniformLocation | null> = {};
      return { p, u: (n: string) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
    };
    let enabledAttrs = 0;
    const useAttrs = (n: number) => {
      for (let i = 0; i < 4; i++) {
        if (i < n && !(enabledAttrs & (1 << i))) gl.enableVertexAttribArray(i);
        if (i >= n && enabledAttrs & (1 << i)) gl.disableVertexAttribArray(i);
      }
      enabledAttrs = (1 << n) - 1;
    };

    const NOISE = [
      "float h3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }",
      "float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);",
      " return mix(mix(mix(h3(i),h3(i+vec3(1.0,0.0,0.0)),f.x),mix(h3(i+vec3(0.0,1.0,0.0)),h3(i+vec3(1.0,1.0,0.0)),f.x),f.y),",
      "  mix(mix(h3(i+vec3(0.0,0.0,1.0)),h3(i+vec3(1.0,0.0,1.0)),f.x),mix(h3(i+vec3(0.0,1.0,1.0)),h3(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z); }",
      "float fbm(vec3 p){ float a=0.5; float t=0.0; for(int k=0;k<4;k++){ t+=a*vnoise(p); p*=2.03; a*=0.5; } return t; }",
    ].join("\n");
    const RING_FN = [
      "float ringAlpha(float r){",
      " if(r<1.24||r>2.27) return 0.0;",
      " float a;",
      " if(r<1.53) a=0.13+0.05*sin(r*38.0);",
      " else if(r<1.95) a=0.74+0.1*sin(r*52.0)+0.06*sin(r*21.0);",
      " else if(r<2.03) a=0.05;",
      " else a=0.5+0.08*sin(r*44.0);",
      " if(abs(r-2.215)<0.008) a=0.1;",
      " return clamp(a,0.0,1.0); }",
    ].join("\n");

    const sphereProg = program([
      "attribute vec3 aPos; attribute vec2 aUV;",
      "uniform mat4 uVP; uniform vec3 uCenter; uniform float uRadius; uniform mat3 uRot;",
      "varying vec3 vN; varying vec3 vWP; varying vec2 vUV; varying vec3 vObj;",
      "void main(){ vec3 n=uRot*aPos; vN=n; vec3 wp=uCenter+uRadius*n; vWP=wp; vUV=aUV; vObj=aPos; gl_Position=uVP*vec4(wp,1.0); }",
    ].join("\n"), [
      "uniform int uKind; uniform sampler2D uTex; uniform sampler2D uTex2; uniform sampler2D uTex3;",
      "uniform float uHasTex; uniform vec3 uSun; uniform vec3 uColA; uniform vec3 uColB;",
      "uniform vec3 uCenter; uniform float uRadius; uniform vec3 uRingN; uniform float uRing;",
      "uniform float uRim; uniform vec3 uRimCol; uniform float uCloudOff;",
      "varying vec3 vN; varying vec3 vWP; varying vec2 vUV; varying vec3 vObj;",
      NOISE, RING_FN,
      "void main(){",
      " vec3 N=normalize(vN); vec3 L=normalize(uSun-vWP); vec3 V=normalize(-vWP);",
      " float ndl=dot(N,L);",
      " if(uKind==2){",
      "  vec3 t = uHasTex>0.5 ? texture2D(uTex,vUV).rgb : vec3(1.0,0.75,0.35);",
      "  float mu=max(dot(N,V),0.0);",
      "  vec3 c=t*1.5*(0.45+0.55*pow(mu,0.45))+vec3(0.35,0.16,0.02)*pow(1.0-mu,2.0);",
      "  gl_FragColor=vec4(min(c,vec3(1.0)),1.0); return; }",
      " vec3 base;",
      " if(uKind==3){ float n=fbm(vObj*3.0+uColA*5.0); float bands=0.5+0.5*sin(vObj.z*6.0+n*2.0); base=mix(uColB,uColA,0.8*n+0.2*bands); }",
      " else if(uKind==4){ float g = uHasTex>0.5 ? texture2D(uTex,vUV).r : fbm(vObj*4.0); base=uColA*(0.25+g*1.35); }",
      " else { base = uHasTex>0.5 ? texture2D(uTex,vUV).rgb : uColA; }",
      " float lit=max(ndl,0.0); lit=pow(lit,0.8);",
      " float shadow=1.0;",
      " if(uRing>0.5){ float dn=dot(L,uRingN); if(abs(dn)>0.0001){ float t=dot(uCenter-vWP,uRingN)/dn; if(t>0.0){ vec3 hp=vWP+L*t; float r=length(hp-uCenter)/uRadius; shadow=1.0-0.85*ringAlpha(r); } } }",
      " vec3 col;",
      " if(uKind==1){",
      "  float cl = uHasTex>0.5 ? texture2D(uTex3, vec2(vUV.x+uCloudOff, vUV.y)).r : 0.0;",
      "  vec3 night = uHasTex>0.5 ? texture2D(uTex2,vUV).rgb : vec3(0.0);",
      "  float ocean=smoothstep(0.02,0.12,base.b-base.r);",
      "  vec3 R=reflect(-L,N); float spec=pow(max(dot(R,V),0.0),28.0)*0.55*ocean*(1.0-cl);",
      "  col=base*lit; col=mix(col, vec3(lit), cl*0.85); col+=vec3(1.0,0.95,0.85)*spec*step(0.0,ndl);",
      "  float dark=1.0-smoothstep(-0.12,0.08,ndl);",
      "  col+=night*vec3(1.0,0.78,0.5)*1.4*dark*(1.0-cl*0.7);",
      "  col+=base*0.012;",
      " } else {",
      "  col=base*lit*shadow+base*0.018;",
      " }",
      " float fr=pow(1.0-max(dot(N,V),0.0),3.0);",
      " col+=uRimCol*fr*uRim*smoothstep(-0.25,0.45,ndl);",
      " gl_FragColor=vec4(col,1.0);",
      "}",
    ].join("\n"), ["aPos", "aUV"]);

    const ringProg = program([
      "attribute vec2 aPos;",
      "uniform mat4 uVP; uniform vec3 uCenter; uniform float uRadius; uniform mat3 uRot;",
      "varying float vR; varying vec3 vWP;",
      "void main(){ vR=length(aPos); vec3 wp=uCenter+uRadius*(uRot*vec3(aPos,0.0)); vWP=wp; gl_Position=uVP*vec4(wp,1.0); }",
    ].join("\n"), [
      "uniform vec3 uSun; uniform vec3 uCenter; uniform float uRadius; uniform vec3 uRingN;",
      "varying float vR; varying vec3 vWP;",
      RING_FN,
      "void main(){ float a=ringAlpha(vR); if(a<0.01) discard;",
      " vec3 L=normalize(uSun-vWP);",
      " vec3 col=mix(vec3(0.62,0.55,0.45),vec3(0.93,0.86,0.72),smoothstep(1.4,1.9,vR))*(0.9+0.1*sin(vR*31.0));",
      " float lit=0.3+0.7*sqrt(abs(dot(L,uRingN)));",
      " vec3 oc=vWP-uCenter; float b=dot(oc,L); float c=dot(oc,oc)-uRadius*uRadius; float sh=1.0;",
      " if(b<0.0 && b*b-c>0.0) sh=0.1;",
      " gl_FragColor=vec4(col*lit*sh, a); }",
    ].join("\n"), ["aPos"]);

    const lineProg = program([
      "attribute vec3 aPos; uniform mat4 uVP; uniform vec3 uOrigin;",
      "void main(){ gl_Position=uVP*vec4(aPos+uOrigin,1.0); }",
    ].join("\n"), "uniform vec4 uColor; void main(){ gl_FragColor=uColor; }", ["aPos"]);

    const pointProg = program([
      "attribute vec3 aPos; attribute vec4 aCol; attribute float aSize;",
      "uniform mat4 uVP; uniform float uDpr; varying vec4 vCol;",
      "void main(){ vCol=aCol; gl_Position=uVP*vec4(aPos,1.0); gl_PointSize=aSize*uDpr; }",
    ].join("\n"), [
      "uniform int uShape; varying vec4 vCol;",
      "void main(){ vec2 p=gl_PointCoord*2.0-1.0; float a=1.0;",
      " if(uShape==0){ a=smoothstep(1.0,0.35,length(p)); }",
      " else if(uShape==1){ bool body=abs(p.x)<0.3&&abs(p.y)<0.34; bool panel=abs(p.y)<0.16&&abs(p.x)<0.98&&abs(p.x)>0.4; bool dish=length(p-vec2(0.0,-0.55))<0.25; if(!(body||panel||dish)) discard; if(panel) a=0.85; }",
      " else if(uShape==2){ if(max(abs(p.x),abs(p.y))>0.75) discard; }",
      " else { a=exp(-dot(p,p)*3.5); }",
      " gl_FragColor=vec4(vCol.rgb, vCol.a*a); }",
    ].join("\n"), ["aPos", "aCol", "aSize"]);

    const tailProg = program([
      "attribute vec3 aPos; attribute float aA; uniform mat4 uVP; varying float vA;",
      "void main(){ vA=aA; gl_Position=uVP*vec4(aPos,1.0); }",
    ].join("\n"), "uniform vec3 uColor; varying float vA; void main(){ gl_FragColor=vec4(uColor*vA, vA); }", ["aPos", "aA"]);

    const glowProg = program([
      "attribute vec2 aPos; uniform mat4 uVP; uniform vec3 uCenter; uniform vec3 uRight; uniform vec3 uUp; uniform float uSize; varying vec2 vC;",
      "void main(){ vC=aPos; vec3 wp=uCenter+(uRight*aPos.x+uUp*aPos.y)*uSize; gl_Position=uVP*vec4(wp,1.0); }",
    ].join("\n"), [
      "uniform vec3 uColor; uniform float uK; varying vec2 vC;",
      "void main(){ float d=length(vC); float a=exp(-d*d*9.0)*0.85+exp(-d*4.0)*0.35; a*=1.0-smoothstep(0.85,1.0,d);",
      " float ray=pow(abs(cos(atan(vC.y,vC.x)*3.0)),40.0)*exp(-d*5.0)*0.25*uK;",
      " gl_FragColor=vec4(uColor*(a+ray), 1.0); }",
    ].join("\n"), ["aPos"]);

    const skyProg = program([
      "attribute vec2 aPos; varying vec2 vP; void main(){ vP=aPos; gl_Position=vec4(aPos,0.9999,1.0); }",
    ].join("\n"), [
      "uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform float uTH; uniform float uAsp;",
      "uniform vec3 uNGP; uniform vec3 uGC; uniform vec3 uGY; uniform sampler2D uMW; uniform float uMWI; varying vec2 vP;",
      "void main(){ vec3 d=normalize(uF+vP.x*uTH*uAsp*uR+vP.y*uTH*uU);",
      " float lat=asin(clamp(dot(d,uNGP),-1.0,1.0)); float lon=atan(dot(d,uGY),dot(d,uGC));",
      " vec3 mw=texture2D(uMW, vec2(lon/6.2831853+0.5, 0.5-lat/3.1415927)).rgb;",
      " gl_FragColor=vec4(vec3(0.004,0.006,0.016)+mw*uMWI,1.0); }",
    ].join("\n"), ["aPos"]);

    // ---------- Geometry ----------
    const makeSphere = (nLon: number, nLat: number) => {
      const v: number[] = [];
      for (let j = 0; j <= nLat; j++) {
        const lat = -Math.PI / 2 + (Math.PI * j) / nLat;
        for (let i = 0; i <= nLon; i++) {
          const lon = -Math.PI + (2 * Math.PI * i) / nLon;
          v.push(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat), i / nLon, j / nLat);
        }
      }
      const idx: number[] = [];
      for (let j = 0; j < nLat; j++) {
        for (let i = 0; i < nLon; i++) {
          const a = j * (nLon + 1) + i, b = a + nLon + 1;
          idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      return { vb, ib, count: idx.length };
    };
    const sphHi = coarse ? makeSphere(48, 24) : makeSphere(72, 36);
    const sphLo = makeSphere(18, 10);

    const ringBuf = gl.createBuffer();
    {
      const v: number[] = [];
      const N = coarse ? 96 : 160;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * Math.PI * 2;
        v.push(Math.cos(t) * 1.24, Math.sin(t) * 1.24, Math.cos(t) * 2.27, Math.sin(t) * 2.27);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    }
    const RING_VERTS = (coarse ? 97 : 161) * 2;
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const dynBuf = gl.createBuffer();
    const tailBuf = gl.createBuffer();

    // ---------- Textures ----------
    const texs: Record<string, WebGLTexture | null> = {};
    const blank = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    const uploadTex = (src: TexImageSource, mip: boolean, flip: boolean) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mip ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    };
    for (const k of Object.keys(TEX)) {
      const img = new Image();
      img.onload = () => { if (!disposed) texs[k] = uploadTex(img, true, true); };
      img.src = "data:image/jpeg;base64," + TEX[k];
    }

    // Milky Way: procedural equirectangular map in galactic coordinates, made once.
    const mwTex = (() => {
      const w = coarse ? 256 : 512, h = w / 2;
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const c2 = cv.getContext("2d");
      if (!c2) return blank;
      const img = c2.createImageData(w, h);
      const hs = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
      const vn = (x: number, y: number, z: number) => {
        const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
        let fx = x - ix, fy = y - iy, fz = z - iz;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
        const l = (a: number, b: number, t: number) => a + (b - a) * t;
        return l(l(l(hs(ix, iy, iz), hs(ix + 1, iy, iz), fx), l(hs(ix, iy + 1, iz), hs(ix + 1, iy + 1, iz), fx), fy),
          l(l(hs(ix, iy, iz + 1), hs(ix + 1, iy, iz + 1), fx), l(hs(ix, iy + 1, iz + 1), hs(ix + 1, iy + 1, iz + 1), fx), fy), fz);
      };
      const fb = (x: number, y: number, z: number) => { let a = 0.5, t = 0; for (let k = 0; k < 5; k++) { t += a * vn(x, y, z); x *= 2.1; y *= 2.1; z *= 2.1; a *= 0.5; } return t; };
      for (let j = 0; j < h; j++) {
        const lat = Math.PI / 2 - ((j + 0.5) / h) * Math.PI;
        for (let i = 0; i < w; i++) {
          const lon = ((i + 0.5) / w) * 2 * Math.PI - Math.PI;
          const dx = Math.cos(lat) * Math.cos(lon), dy = Math.cos(lat) * Math.sin(lon), dz = Math.sin(lat);
          const n = fb(dx * 3 + 11, dy * 3, dz * 3);
          const n2 = fb(dx * 8, dy * 8 + 7, dz * 8);
          const core = Math.exp(-lon * lon / 1.1);
          const width = 0.1 + 0.07 * n + 0.05 * core;
          const band = Math.exp(-Math.pow(lat / width, 2));
          const bulge = Math.exp(-(lat * lat * 9 + lon * lon * 2.2) / 0.12) * 0.9;
          const lane = 1 - 0.8 * Math.exp(-Math.pow((lat + 0.03 * (n2 - 0.5)) / 0.035, 2)) * Math.min(1, Math.max(0, (n2 - 0.35) * 2.5));
          const I = Math.max(0, (band * (0.3 + 0.7 * core) * (0.35 + 1.1 * n) + bulge) * lane + 0.05 * n2 * n2);
          const o = (j * w + i) * 4;
          img.data[o] = Math.min(255, 255 * I * (0.8 + 0.35 * core));
          img.data[o + 1] = Math.min(255, 255 * I * (0.8 + 0.15 * core));
          img.data[o + 2] = Math.min(255, 255 * I * (0.98 - 0.2 * core));
          img.data[o + 3] = 255;
        }
      }
      c2.putImageData(img, 0, 0);
      return uploadTex(cv, false, false);
    })();
    const gNP = norm(GAL_NP);
    const gC = norm(sub(GAL_C, mul(gNP, dot(GAL_C, gNP))));
    const gY = cross(gNP, gC);

    // Background stars: fixed directions, a third of them crowded toward the galactic plane.
    let seed = 12345;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const starBuf = gl.createBuffer();
    const N_STARS = coarse ? 1800 : 3200;
    {
      const arr = new Float32Array(N_STARS * 8);
      for (let i = 0; i < N_STARS; i++) {
        let d: V3;
        if (rnd() < 0.35) {
          const lon = rnd() * Math.PI * 2, lat = (rnd() + rnd() + rnd() - 1.5) * 0.25;
          d = add(add(mul(gC, Math.cos(lat) * Math.cos(lon)), mul(gY, Math.cos(lat) * Math.sin(lon))), mul(gNP, Math.sin(lat)));
        } else {
          const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, q = Math.sqrt(1 - u * u);
          d = [q * Math.cos(th), q * Math.sin(th), u];
        }
        const m = Math.pow(rnd(), 3);
        const tint = rnd();
        const col: V3 = tint < 0.2 ? [0.75, 0.85, 1] : tint < 0.35 ? [1, 0.88, 0.7] : tint < 0.42 ? [1, 0.72, 0.6] : [1, 1, 1];
        arr.set([d[0] * 100, d[1] * 100, d[2] * 100, col[0], col[1], col[2], 0.35 + 0.65 * m, 1.6 + 3.4 * m], i * 8);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    }

    // ---------- Real star catalog and constellations (Sky View) ----------
    // J2000 equatorial RA/Dec -> unit vector in the J2000 ecliptic scene frame.
    const skyDir = (raDeg: number, decDeg: number): V3 => {
      const ra = raDeg * D2R, dec = decDeg * D2R;
      return eqToEcl([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]);
    };
    const SKY_STAR_DIST = 1500; // AU from the Sun; parallax from Earth is < 0.04 deg, inside the far plane (2000)
    const catCount = SKY_STARS.length / 4;
    const catDirs: V3[] = [];
    const catBuf = gl.createBuffer();
    {
      const arr = new Float32Array(catCount * 8);
      for (let i = 0; i < catCount; i++) {
        const d = skyDir(SKY_STARS[i * 4], SKY_STARS[i * 4 + 1]);
        catDirs.push(d);
        const m = SKY_STARS[i * 4 + 2], bv = SKY_STARS[i * 4 + 3];
        // Simple B-V colour tint: blue-white for hot stars, orange for cool ones.
        const t = Math.max(-0.3, Math.min(1.8, bv));
        const col: V3 = t < 0.0 ? [0.72, 0.82, 1] : t < 0.4 ? [0.84, 0.9, 1] : t < 0.8 ? [1, 0.98, 0.93] : t < 1.3 ? [1, 0.9, 0.75] : [1, 0.8, 0.62];
        const size = Math.max(1.5, Math.min(10, 2.0 + (6.0 - m) * 0.95));
        const alpha = Math.max(0.4, Math.min(1, 1.02 - (m - 0.5) * 0.09));
        arr.set([d[0] * SKY_STAR_DIST, d[1] * SKY_STAR_DIST, d[2] * SKY_STAR_DIST, col[0], col[1], col[2], alpha, size], i * 8);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, catBuf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    }
    const catSegs: { id: string; segs: number[] }[] = SKY_LINES.split(";").map((part) => {
      const c = part.indexOf(":");
      return { id: part.slice(0, c), segs: part.slice(c + 1).split(",").map(Number) };
    });
    const catRank: Record<string, number> = {};
    for (const c of SKY_CONSTELLATIONS) catRank[c.id] = c.rank;
    const catLabels = SKY_CONSTELLATIONS.map((c) => ({ ...c, dir: skyDir(c.ra, c.dec) }));
    const catStarNames = SKY_STAR_NAMES.map(([i, names, mag]) => ({ i, names, mag, dir: catDirs[i] }));

    // ---------- Camera ----------
    interface Basis { eye: V3; fwd: V3; right: V3; up: V3; f: number }
    let skyFrame: { eye: V3; fwd: V3; right: V3; up: V3; f: number; north: V3; upv: V3; east: V3 } | null = null;
    // ---- Sky View helpers ----
    const skyObserver = (jd: number, helioEarth: V3): { eye: V3; up: V3; north: V3; east: V3 } => {
      const sf = spinFrame("earth", jd);
      const pm: V3 = [sf[0], sf[1], sf[2]], ea: V3 = [sf[3], sf[4], sf[5]], pole: V3 = [sf[6], sf[7], sf[8]];
      const lat = s.sky.lat * D2R, lon = s.sky.lon * D2R;
      const e2 = 6.69437999014e-3;
      const N = 6378.137 / Math.sqrt(1 - e2 * Math.sin(lat) * Math.sin(lat));
      const rxy = N * Math.cos(lat), rz = N * (1 - e2) * Math.sin(lat);
      const gc = Math.atan2(rz, rxy);
      const cl = Math.cos(gc), sl = Math.sin(gc), co = Math.cos(lon), so = Math.sin(lon);
      const horiz = add(mul(pm, co), mul(ea, so));
      const pos = add(mul(horiz, rxy / AU_KM), mul(pole, rz / AU_KM));
      const up = norm(add(mul(horiz, Math.cos(lat)), mul(pole, Math.sin(lat))));
      const north = norm(add(mul(horiz, -Math.sin(lat)), mul(pole, Math.cos(lat))));
      const east = norm(cross(north, up));
      return { eye: add(helioEarth, pos), up, north, east };
    };
    type Q4 = [number, number, number, number];
    const qmul = (a: Q4, b: Q4): Q4 => [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
    ];
    const qrot = (q: Q4, v: V3): V3 => {
      const u: V3 = [q[0], q[1], q[2]];
      const t = mul(cross(u, v), 2);
      return add(add(v, mul(t, q[3])), cross(u, t));
    };
    const qslerp = (a: Q4, b: Q4, t: number): Q4 => {
      let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
      let bb: Q4 = b;
      if (d < 0) { bb = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }
      let r: Q4;
      if (d > 0.9995) r = [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t];
      else {
        const th = Math.acos(d), s0 = Math.sin(th * (1 - t)) / Math.sin(th), s1 = Math.sin(th * t) / Math.sin(th);
        r = [a[0] * s0 + bb[0] * s1, a[1] * s0 + bb[1] * s1, a[2] * s0 + bb[2] * s1, a[3] * s0 + bb[3] * s1];
      }
      const l = Math.hypot(r[0], r[1], r[2], r[3]) || 1;
      return [r[0] / l, r[1] / l, r[2] / l, r[3] / l];
    };
    // W3C deviceorientation angles (deg) -> device-to-world rotation; world here is three.js Y-up: X=East, Y=Up, Z=-North.
    const deviceQuatENU = (alpha: number, beta: number, gamma: number, screenDeg: number): Q4 => {
      const x = beta * D2R, y = gamma * D2R, z = alpha * D2R;
      const cX = Math.cos(x / 2), sX = Math.sin(x / 2), cY = Math.cos(y / 2), sY = Math.sin(y / 2), cZ = Math.cos(z / 2), sZ = Math.sin(z / 2);
      // Euler (beta, alpha, -gamma) in 'YXZ' order, as in the three.js DeviceOrientationControls reference.
      const s1 = sX, c1 = cX, s2 = sZ, c2 = cZ, s3 = -sY, c3 = cY;
      const q: Q4 = [
        s1 * c2 * c3 + c1 * s2 * s3,
        c1 * s2 * c3 - s1 * c2 * s3,
        c1 * c2 * s3 - s1 * s2 * c3,
        c1 * c2 * c3 + s1 * s2 * s3,
      ];
      const h = -Math.SQRT1_2;
      const q1 = qmul(q, [h, 0, 0, -h]);
      const so = screenDeg * D2R;
      return qmul(q1, [0, 0, Math.sin(-so / 2), Math.cos(-so / 2)]);
    };
    (window as unknown as { __skySetOrientation?: unknown }).__skySetOrientation = (alpha: number, beta: number, gamma: number, screenDeg = 0) => {
      s.sky.qTarget = deviceQuatENU(alpha, beta, gamma, screenDeg);
      s.sky.sensorSeen = performance.now();
      s.sky.mode = "sensor";
      s.sky.absolute = true;
    };

    (window as unknown as { __skyLook?: unknown }).__skyLook = (az: number, alt: number) => { s.sky.mode = "drag"; s.sky.dragAz = az; s.sky.dragAlt = alt; };
    (window as unknown as { __setSimMs?: unknown }).__setSimMs = (ms: number) => { s.simMs = ms; };

    const basis = (): Basis => {
      if (s.sky.on && skyFrame) {
        const k = skyFrame;
        return { eye: k.eye, fwd: k.fwd, right: k.right, up: k.up, f: k.f };
      }
      const c = s.cam;
      const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      const dir: V3 = [cp * Math.sin(c.yaw), cp * Math.cos(c.yaw), sp];
      const eye = add(c.target, mul(dir, c.dist));
      const fwd = mul(dir, -1);
      const right = norm(cross(fwd, [0, 0, 1]));
      const up = cross(right, fwd);
      const f = H / 2 / Math.tan((45 * D2R) / 2);
      return { eye, fwd, right, up, f };
    };
    const project = (p: V3, b: Basis): { x: number; y: number; z: number } | null => {
      const rel = sub(p, b.eye);
      const z = dot(rel, b.fwd);
      if (z <= 1e-6) return null;
      return { x: W / 2 + (dot(rel, b.right) / z) * b.f, y: H / 2 - (dot(rel, b.up) / z) * b.f, z };
    };
    const vpMatrix = (b: Basis, near: number, far: number) => {
      const t = 1 / Math.tan((45 * D2R) / 2), a = W / Math.max(1, H);
      const P = [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
      const r = b.right, u = b.up, f = b.fwd;
      const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1];
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += P[k * 4 + rr] * V[c * 4 + k];
        out[c * 4 + rr] = sum;
      }
      return out;
    };

    const positions = (ms: number) => {
      const jd = julianDate(ms);
      const T = (jd - 2451545.0) / 36525;
      const helio: Record<string, V3> = {};
      for (const bd of BODIES) helio[bd.key] = helioPos(bd.el, T);
      const mg = moonGeo(jd);
      helio.moon = add(helio.earth, mg);
      return { helio, moonGeo: mg, T, jd };
    };

    // Earth close-up mapping: km from Earth's center -> scene offset. Monotonic, so the order is preserved.
    const earthDisp = (km: number) => s.sky.on ? km / AU_KM : PLANET_R.earth * Math.pow(Math.max(km, 1) / 6371, 0.42);
    const moonOffset = (mg: V3): V3 => { const d = len(mg) * AU_KM; return mul(norm(mg), earthDisp(d)); };

    const sceneOf = (key: string, helio: Record<string, V3>, mg: V3): V3 => {
      if (key === "sun") return [0, 0, 0];
      if (key === "moon") return add(toScene(helio.earth, s.mode), moonOffset(mg));
      if (helio[key]) return toScene(helio[key], s.mode);
      const reg = s.sceneReg[key];
      return reg ? reg : [0, 0, 0];
    };

    const lastClock = { text: "" };
    // Date formats follow the app language ("auto" included); rebuilt when the language changes.
    const fmtCache: { lang: string; date2: Intl.DateTimeFormat; time2: Intl.DateTimeFormat; utc: Intl.DateTimeFormat } = { lang: "", date2: null as unknown as Intl.DateTimeFormat, time2: null as unknown as Intl.DateTimeFormat, utc: null as unknown as Intl.DateTimeFormat };
    const ensureFmts = () => {
      if (fmtCache.lang === s.lang) return;
      const loc = localeOf(s.lang);
      fmtCache.lang = s.lang;
      fmtCache.date2 = new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      fmtCache.time2 = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      fmtCache.utc = new Intl.DateTimeFormat(loc, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    };

    const OUTER_MOON: Record<string, number> = { mars: 23458.7, jupiter: 1882842, saturn: 3563224, uranus: 583393, neptune: 354768, pluto: 19594 };
    const moonRelKm = (m: SatMoon, jd: number): V3 => keplerPos(m.a, m.e, m.i, m.om, m.w, m.M0 + m.n * (jd - MOON_EPOCH));
    // Moon offset from its planet in scene units: true direction, compressed distance, always outside the planet (and Saturn's rings).
    const moonOff = (m: SatMoon, rel: V3): V3 => {
      const d = len(rel);
      const outer = OUTER_MOON[m.parent] || m.a;
      const R = PLANET_R[m.parent];
      const start = m.parent === "saturn" ? R * 2.45 : R * 1.5;
      const disp = start + (SYS_R[m.parent] - start) * Math.pow(Math.min(1.2, d / outer), 0.7);
      return mul(rel, disp / (d || 1));
    };

    const computeExtras = (helio: Record<string, V3>, jd: number, eye: V3) => {
      const reg = s.sceneReg;
      const hreg = s.helioReg;
      const L = s.layers;
      for (const m of SAT_MOONS) {
        const rel = moonRelKm(m, jd);
        hreg[m.key] = add(helio[m.parent], mul(rel, 1 / AU_KM));
        reg[m.key] = add(toScene(helio[m.parent], s.mode), moonOff(m, rel));
      }
      for (const b of SMALL) {
        const p = smallHelio(b, jd);
        hreg[b.key] = p;
        reg[b.key] = toScene(p, s.mode);
      }
      for (const c of CRAFT) {
        const p = craftHelio(c.key, jd);
        if (!p) continue;
        hreg[c.key] = p;
        reg[c.key] = toScene(p, s.mode);
      }
      const eScene = toScene(helio.earth, s.mode);
      const dCam = len(sub(eye, eScene));
      const foc = s.follow;
      s.earthClose = L.sats && (dCam < 0.9 || (foc !== null && (foc in ESAT_INDEX || foc === "earth" || foc === "moon" || foc === "jwst")));
      s.esatPts = {};
      for (const es of EARTH_SATS) {
        const pts: V3[] = [];
        const n = es.shell ? es.count : 1;
        for (let k = 0; k < n; k++) {
          const rel = esatRel(es, k, jd);
          pts.push(rel);
          if (k === 0) {
            hreg[es.key] = add(helio.earth, mul(rel, 1 / AU_KM));
            reg[es.key] = add(eScene, mul(rel, earthDisp(len(rel)) / len(rel)));
          }
        }
        s.esatPts[es.key] = pts;
      }
      if (s.earthClose && hreg.jwst) {
        const rel = sub(hreg.jwst, helio.earth);
        const d = len(rel);
        reg.jwst = add(eScene, mul(rel, earthDisp(d * AU_KM) / (d || 1)));
      }
      if (!s.beltA) {
        let sd = 777;
        const rn = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
        const gauss = () => { const u = Math.max(1e-9, rn()), v = rn(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
        const mk = (count: number, aFn: () => number, eMax: number, iSig: number) => {
          const arr = new Float32Array(count * 7);
          for (let k = 0; k < count; k++) {
            const a = aFn();
            const e = eMax * Math.sqrt(rn());
            const inc = Math.min(40, Math.abs(gauss()) * iSig);
            arr.set([a, e, inc, rn() * 360, rn() * 360, rn() * 360, 0.9856076686 / Math.pow(a, 1.5)], k * 7);
          }
          return arr;
        };
        const beltA = () => {
          // Main belt 2.06-3.28 AU with Kirkwood gaps at the 3:1, 5:2, 7:3 and 2:1 resonances.
          for (let tries = 0; tries < 50; tries++) {
            const a = 2.06 + rn() * 1.22;
            const gap = [2.5, 2.82, 2.95, 3.27].some((g) => Math.abs(a - g) < 0.025);
            if (!gap || rn() < 0.15) return a;
          }
          return 2.7;
        };
        const beltK = () => {
          // Classical Kuiper belt ~42-47.5 AU, plutinos near 39.4, scattered disk out to ~56.
          const u = rn();
          if (u < 0.12) return 39.4 + gauss() * 0.3;
          if (u < 0.75) return 42.0 + rn() * 5.5;
          return 40 + rn() * 16;
        };
        s.beltA = mk(coarse ? 1600 : 2400, beltA, 0.18, 7);
        s.beltK = mk(coarse ? 1300 : 1900, beltK, 0.15, 12);
      }
    };

    // ---------- Line geometry caches ----------
    interface LineGeo { buf: WebGLBuffer | null; count: number }
    const lineCache: Record<string, LineGeo> = {};
    const makeLine = (pts: V3[]): LineGeo => {
      const arr = new Float32Array(pts.length * 3);
      pts.forEach((p, i) => arr.set(p, i * 3));
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return { buf, count: pts.length };
    };
    const cachedLine = (key: string, build: () => V3[]): LineGeo => {
      const hit = lineCache[key];
      if (hit) return hit;
      const g = makeLine(build());
      lineCache[key] = g;
      return g;
    };
    const dropLine = (key: string) => { const g = lineCache[key]; if (g) { gl.deleteBuffer(g.buf); delete lineCache[key]; } };
    let orbitsT = -1e9, orbitsMode: ScaleMode | "" = "";
    let moonOrbitJd = -1e9;

    // Meteoroid streams as particle clouds along the parent orbit, generated once per scale mode.
    const showerPts: Record<string, Float32Array> = {};
    const showerFor = (b: SmallBody): Float32Array => {
      const k = s.mode + ":" + b.key;
      if (showerPts[k]) return showerPts[k];
      let sd = b.key === "perseids" ? 99 : 199;
      const rn = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
      const n = coarse ? 600 : 1000;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const M = rn() * 360;
        const p = keplerPos(b.a, b.e, b.i, b.om, b.w, M);
        const r = len(p);
        const j: V3 = [(rn() - 0.5) * 0.06 * r, (rn() - 0.5) * 0.06 * r, (rn() - 0.5) * 0.03 * r];
        arr.set(toScene(add(p, j), s.mode), i * 3);
      }
      showerPts[k] = arr;
      return arr;
    };

    // Body frames: columns are prime meridian, 90° east, north pole (ecliptic J2000).
    const frameCache: Record<string, { pole: V3; node: V3 }> = {};
    for (const k of Object.keys(ROT)) {
      const [ra, dec] = ROT[k];
      const pe: V3 = [Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R)];
      const ne: V3 = [-Math.sin(ra * D2R), Math.cos(ra * D2R), 0];
      frameCache[k] = { pole: norm(eqToEcl(pe)), node: norm(eqToEcl(ne)) };
    }
    const spinFrame = (key: string, jd: number): Float32Array => {
      const fr = frameCache[key];
      const r = ROT[key];
      const Wd = (r[2] + r[3] * (jd - 2451545.0)) % 360;
      const W = Wd * D2R;
      const q = cross(fr.pole, fr.node);
      const pm = add(mul(fr.node, Math.cos(W)), mul(q, Math.sin(W)));
      const ea = cross(fr.pole, pm);
      return new Float32Array([pm[0], pm[1], pm[2], ea[0], ea[1], ea[2], fr.pole[0], fr.pole[1], fr.pole[2]]);
    };
    const lockedFrame = (toParent: V3, pole: V3): Float32Array => {
      const x = norm(toParent);
      const z = norm(sub(pole, mul(x, dot(pole, x))));
      const y = cross(z, x);
      return new Float32Array([x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]);
    };
    const hexRGB = (h: string): V3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

    interface Sph { key: string; c: V3; R: number; minPx: number; kind: number; tex?: string; tex2?: string; tex3?: string; colA: V3; colB?: V3; rot: Float32Array; rim?: number; rimCol?: V3; ring?: boolean; occl: boolean; label: boolean; name: string; rr: number }
    interface PickHit { key: string; x: number; y: number; r: number }

    // Frame-rate watchdog for adaptive pixel ratio.
    let ema = 16, lastAdapt = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!s.lastFrame) s.lastFrame = now;
      const rawDt = now - s.lastFrame;
      const dt = Math.min(0.25, rawDt / 1000);
      s.lastFrame = now;
      ema = ema * 0.94 + Math.min(100, rawDt) * 0.06;
      if (now - lastAdapt > 1500) {
        lastAdapt = now;
        if (ema > 26 && glScale > 0.55) { glScale = Math.max(0.55, glScale * 0.85); sizeCanvases(); }
        else if (ema < 17 && glScale < 1) { glScale = Math.min(1, glScale * 1.1); sizeCanvases(); }
      }
      if (s.playing) s.simMs += dt * 1000 * s.speed * (s.reverse ? -1 : 1);

      const P = positions(s.simMs);
      const jd = P.jd;
      if (s.sky.on) {
        if (s.savedMode === null) s.savedMode = s.mode;
        s.mode = "true";
        const ob = skyObserver(jd, P.helio.earth);
        let fwd: V3, upv: V3, right: V3;
        const sky = s.sky;
        if (sky.mode === "sensor" && sky.qTarget) {
          sky.q = sky.q ? qslerp(sky.q as Q4, sky.qTarget as Q4, 0.18) : sky.qTarget;
          const q = sky.q as Q4;
          const fD = qrot(q, [0, 0, -1]);
          const uD = qrot(q, [0, 1, 0]);
          const toEcl = (v: V3): V3 => add(add(mul(ob.east, v[0]), mul(ob.north, -v[2])), mul(ob.up, v[1]));
          fwd = norm(toEcl(fD));
          upv = toEcl(uD);
        } else {
          const az = sky.dragAz * D2R, al = sky.dragAlt * D2R;
          fwd = norm(add(add(mul(ob.north, Math.cos(al) * Math.cos(az)), mul(ob.east, Math.cos(al) * Math.sin(az))), mul(ob.up, Math.sin(al))));
          upv = ob.up;
        }
        right = cross(fwd, upv);
        if (len(right) < 1e-6) right = cross(fwd, ob.north);
        right = norm(right);
        const up2 = norm(cross(right, fwd));
        const fov = 62 * D2R;
        sky.alt = Math.asin(Math.max(-1, Math.min(1, dot(fwd, ob.up)))) / D2R;
        sky.heading = (Math.atan2(dot(fwd, ob.east), dot(fwd, ob.north)) / D2R + 360) % 360;
        skyFrame = { eye: ob.eye, fwd, right, up: up2, f: H / 2 / Math.tan(fov / 2), north: ob.north, upv: ob.up, east: ob.east };
      } else {
        skyFrame = null;
        if (s.savedMode !== null) { s.mode = s.savedMode; s.savedMode = null; }
      }
      // Camera: follow target, with a smooth fly-to after a selection.
      if (s.anim && !s.follow) {
        const A = s.anim;
        const u = Math.min(1, (now - A.start) / A.dur);
        const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        s.cam.target = add(A.fT, mul(sub(A.tT, A.fT), e));
        s.cam.dist = Math.exp(Math.log(A.fD) + (Math.log(A.tD) - Math.log(A.fD)) * e);
        s.cam.yaw = A.fY + (A.tY - A.fY) * e;
        s.cam.pitch = A.fP + (A.tP - A.fP) * e;
        if (u >= 1) s.anim = null;
      }
      if (s.follow) {
        s.anim = null;
        const goal = sceneOf(s.follow, P.helio, P.moonGeo);
        if (s.fly) {
          if (s.fly.toYaw === null) {
            // Swing round to the sunlit side, a little off the Sun line so the terminator shows.
            const hx = -goal[0], hy = -goal[1];
            let ty = Math.hypot(hx, hy) > 1e-9 ? Math.atan2(hx, hy) + (s.follow in SMALL_INDEX ? 1.45 : 0.8) : s.fly.fromYaw;
            while (ty - s.fly.fromYaw > Math.PI) ty -= 2 * Math.PI;
            while (ty - s.fly.fromYaw < -Math.PI) ty += 2 * Math.PI;
            s.fly.toYaw = ty;
          }
          const u = Math.min(1, (now - s.fly.start) / s.fly.dur);
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          s.cam.target = add(s.fly.fromT, mul(sub(goal, s.fly.fromT), e));
          s.cam.dist = Math.exp(Math.log(s.fly.fromD) + (Math.log(s.fly.toD) - Math.log(s.fly.fromD)) * e);
          s.cam.yaw = s.fly.fromYaw + (s.fly.toYaw - s.fly.fromYaw) * e;
          s.cam.pitch = s.fly.fromPitch + (s.fly.toPitch - s.fly.fromPitch) * e;
          if (u >= 1) s.fly = null;
        } else if (s.tracking) s.cam.target = goal;
      } else s.fly = null;
      const b = basis();
      computeExtras(P.helio, jd, b.eye);
      const eye = b.eye;
      const rel = (p: V3): V3 => sub(p, eye);
      const near = s.sky.on ? 2e-7 : Math.max(1e-5, Math.min(0.5, s.cam.dist * 0.02));
      const VP = vpMatrix(b, near, 2000);
      const selKey = selectedRef.current;
      const K = s.mode === "true" ? 31 / Math.log(1 + 31 / LOG_K) : 1;
      const pxToWorld = (p: V3) => len(sub(p, eye)) / b.f;
      const L = s.layers;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // Sky: Milky Way
      gl.useProgram(skyProg.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      useAttrs(1);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(skyProg.u("uR"), b.right);
      gl.uniform3fv(skyProg.u("uU"), b.up);
      gl.uniform3fv(skyProg.u("uF"), b.fwd);
      gl.uniform1f(skyProg.u("uTH"), Math.tan((45 * D2R) / 2));
      gl.uniform1f(skyProg.u("uAsp"), W / Math.max(1, H));
      gl.uniform3fv(skyProg.u("uNGP"), gNP);
      gl.uniform3fv(skyProg.u("uGC"), gC);
      gl.uniform3fv(skyProg.u("uGY"), gY);
      gl.uniform1f(skyProg.u("uMWI"), 0.42);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mwTex);
      gl.uniform1i(skyProg.u("uMW"), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Points helper
      const drawPoints = (data: Float32Array, n: number, shape: number) => {
        if (!n) return;
        gl.useProgram(pointProg.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 8), gl.DYNAMIC_DRAW);
        useAttrs(3);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
        gl.uniformMatrix4fv(pointProg.u("uVP"), false, VP);
        gl.uniform1f(pointProg.u("uDpr"), dpr);
        gl.uniform1i(pointProg.u("uShape"), shape);
        gl.drawArrays(gl.POINTS, 0, n);
      };

      // Stars
      gl.useProgram(pointProg.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.sky.on ? catBuf : starBuf);
      useAttrs(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
      gl.uniformMatrix4fv(pointProg.u("uVP"), false, VP);
      gl.uniform1f(pointProg.u("uDpr"), Math.min(dpr, 1.5));
      gl.uniform1i(pointProg.u("uShape"), 3);
      gl.drawArrays(gl.POINTS, 0, s.sky.on ? catCount : N_STARS);

      // Sun glow (additive, behind everything solid)
      const sunRel = rel([0, 0, 0]);
      const sunDist = len(sunRel);
      const sunR = s.sky.on ? Math.max(695700 / AU_KM, 11 * sunDist / b.f) : Math.max(PLANET_R.sun, 9 * sunDist / b.f);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(glowProg.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      useAttrs(1);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(glowProg.u("uVP"), false, VP);
      gl.uniform3fv(glowProg.u("uCenter"), sunRel);
      gl.uniform3fv(glowProg.u("uRight"), b.right);
      gl.uniform3fv(glowProg.u("uUp"), b.up);
      gl.uniform1f(glowProg.u("uSize"), s.sky.on ? sunR * 5 : Math.max(sunR * 7, 70 * sunDist / b.f));
      gl.uniform3fv(glowProg.u("uColor"), [1.0, 0.62, 0.22]);
      gl.uniform1f(glowProg.u("uK"), 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // ---------- Spheres ----------
      const sph: Sph[] = [];
      sph.push({ key: "sun", c: [0, 0, 0], R: PLANET_R.sun, minPx: 9, kind: 2, tex: "sun", colA: [1, 0.8, 0.4], rot: spinFrame("sun", jd), occl: true, label: true, name: "Sun", rr: 0 });
      const PSTYLE: Record<string, { kind: number; tex?: string; rim?: number; rimCol?: V3; colA?: V3 }> = {
        mercury: { kind: 4, tex: "mercury", colA: [0.66, 0.62, 0.58] },
        venus: { kind: 0, tex: "venus_atmosphere", rim: 0.5, rimCol: [1, 0.9, 0.6] },
        earth: { kind: 1, tex: "earth_daymap", rim: 0.9, rimCol: [0.35, 0.6, 1] },
        mars: { kind: 0, tex: "mars", rim: 0.25, rimCol: [1, 0.6, 0.4] },
        jupiter: { kind: 0, tex: "jupiter", rim: 0.2, rimCol: [1, 0.9, 0.75] },
        saturn: { kind: 0, tex: "saturn", rim: 0.2, rimCol: [1, 0.9, 0.7] },
        uranus: { kind: 0, tex: "uranus", rim: 0.5, rimCol: [0.6, 0.95, 1] },
        neptune: { kind: 0, tex: "neptune", rim: 0.5, rimCol: [0.4, 0.6, 1] },
        pluto: { kind: 4, tex: "moon", colA: [0.82, 0.7, 0.58] },
      };
      for (const bd of BODIES) {
        if (bd.key === "pluto" && !s.showPluto) continue;
        const st = PSTYLE[bd.key];
        sph.push({ key: bd.key, c: toScene(P.helio[bd.key], s.mode), R: PLANET_R[bd.key], minPx: bd.px * 0.85, kind: st.kind, tex: st.tex, tex2: bd.key === "earth" ? "earth_nightmap" : undefined, tex3: bd.key === "earth" ? "earth_clouds" : undefined, colA: st.colA || hexRGB(bd.color), rot: spinFrame(bd.key, jd), rim: st.rim, rimCol: st.rimCol, ring: bd.key === "saturn", occl: true, label: true, name: bd.name, rr: 0 });
      }
      if (s.showMoon) {
        const mc = sceneOf("moon", P.helio, P.moonGeo);
        sph.push({ key: "moon", c: mc, R: PLANET_R.moon, minPx: 2.4, kind: 4, tex: "moon", colA: [0.78, 0.77, 0.75], rot: lockedFrame(mul(P.moonGeo, -1), frameCache.moon.pole), occl: true, label: true, name: "Moon", rr: 0 });
      }
      // Which moon systems are big enough on screen to show
      const moonSysOn: Record<string, boolean> = {};
      const sysSep: Record<string, number> = {};
      if (L.moons) {
        for (const parent of Object.keys(SYS_R)) {
          if (parent === "pluto" && !s.showPluto) continue;
          const pc = toScene(P.helio[parent], s.mode);
          const sepPx = SYS_R[parent] / Math.max(1e-9, pxToWorld(pc));
          sysSep[parent] = sepPx;
          const focusedHere = selKey === parent || SAT_MOONS.some((m) => m.parent === parent && m.key === selKey);
          moonSysOn[parent] = sepPx > 26 || focusedHere;
        }
        for (const m of SAT_MOONS) {
          if (!moonSysOn[m.parent]) continue;
          const c = s.sceneReg[m.key];
          const pc = toScene(P.helio[m.parent], s.mode);
          const fr = frameCache[m.parent];
          const isTitan = m.key === "titan";
          sph.push({ key: m.key, c, R: smallR(m.key), minPx: 2.2, kind: isTitan ? 3 : 4, tex: ["io", "europa", "enceladus", "tethys", "dione", "rhea", "miranda", "ariel", "titania", "oberon", "triton"].includes(m.key) ? "mercury" : "moon", colA: isTitan ? [0.93, 0.68, 0.33] : hexRGB(m.color), colB: isTitan ? [0.78, 0.52, 0.24] : undefined, rot: lockedFrame(sub(pc, c), fr ? fr.pole : [0, 0, 1]), rim: isTitan ? 0.6 : 0, rimCol: [1, 0.7, 0.35], occl: false, label: sysSep[m.parent] > 60 || selKey === m.key, name: m.name, rr: 0 });
        }
      }
      for (const sb of SMALL) {
        if (sb.group === "showers" || !L[sb.group]) continue;
        sph.push({ key: sb.key, c: s.sceneReg[sb.key], R: smallR(sb.key), minPx: sb.group === "dwarfs" ? 3 : 2.3, kind: 4, tex: sb.group === "comets" ? "moon" : "mercury", colA: sb.group === "comets" ? [0.55, 0.55, 0.55] : hexRGB(sb.color), rot: lockedFrame([Math.cos(jd * 7), Math.sin(jd * 7), 0], [0, 0, 1]), occl: false, label: sb.group !== "asteroids" || selKey === sb.key, name: sb.name, rr: 0 });
      }
      if (s.sky.on) {
        // Sky View: true physical sizes, Earth hidden (look through it), modest minimum sizes so planets read as points of light.
        const RK: Record<string, number> = { sun: 695700, moon: 1737.4 };
        for (let i = sph.length - 1; i >= 0; i--) {
          const it = sph[i];
          if (it.key === "earth") { sph.splice(i, 1); continue; }
          const bd = BODIES.find((x) => x.key === it.key);
          const km = RK[it.key] ?? (bd ? bd.radiusKm : (BODY_RKM[it.key] || 30));
          it.R = km / AU_KM;
          it.minPx = it.key === "sun" || it.key === "moon" ? 11 : it.occl || it.key === "pluto" || labelCatOf(it.key) === "dwarfs" ? 3.2 : 1.6;
        }
      }

      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.disable(gl.BLEND);
      gl.useProgram(sphereProg.p);
      gl.uniformMatrix4fv(sphereProg.u("uVP"), false, VP);
      gl.uniform3fv(sphereProg.u("uSun"), sunRel);
      gl.uniform1i(sphereProg.u("uTex"), 0);
      gl.uniform1i(sphereProg.u("uTex2"), 1);
      gl.uniform1i(sphereProg.u("uTex3"), 2);
      gl.uniform1f(sphereProg.u("uCloudOff"), ((jd - 2451545) * 0.004) % 1);
      let curMesh: { vb: WebGLBuffer | null; ib: WebGLBuffer | null; count: number } | null = null;
      for (const it of sph) {
        const cr = rel(it.c);
        const dist = len(cr);
        if (dot(cr, b.fwd) < -it.R * 3) continue;
        const R = Math.max(it.R, it.minPx * dist / b.f);
        it.rr = R;
        const px = R * b.f / Math.max(1e-9, dist);
        const mesh = px > 14 ? sphHi : sphLo;
        if (mesh !== curMesh) {
          gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);
          useAttrs(2);
          gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
          gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
          curMesh = mesh;
        }
        gl.uniform3fv(sphereProg.u("uCenter"), cr);
        gl.uniform1f(sphereProg.u("uRadius"), R);
        gl.uniformMatrix3fv(sphereProg.u("uRot"), false, it.rot);
        gl.uniform1i(sphereProg.u("uKind"), it.kind);
        const t0 = it.tex ? texs[it.tex] : null;
        gl.uniform1f(sphereProg.u("uHasTex"), t0 && (!it.tex2 || (it.tex2 && texs[it.tex2] && it.tex3 && texs[it.tex3])) ? 1 : 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t0 || blank);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (it.tex2 && texs[it.tex2]) || blank);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, (it.tex3 && texs[it.tex3]) || blank);
        gl.uniform3fv(sphereProg.u("uColA"), it.colA);
        gl.uniform3fv(sphereProg.u("uColB"), it.colB || it.colA);
        gl.uniform1f(sphereProg.u("uRim"), it.rim || 0);
        gl.uniform3fv(sphereProg.u("uRimCol"), it.rimCol || [0, 0, 0]);
        gl.uniform1f(sphereProg.u("uRing"), it.ring ? 1 : 0);
        if (it.ring) gl.uniform3fv(sphereProg.u("uRingN"), [it.rot[6], it.rot[7], it.rot[8]]);
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.depthMask(false);

      // Saturn's rings
      const sat = sph.find((x) => x.key === "saturn");
      if (sat && sat.rr > 0) {
        gl.useProgram(ringProg.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
        useAttrs(1);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(ringProg.u("uVP"), false, VP);
        gl.uniform3fv(ringProg.u("uCenter"), rel(sat.c));
        gl.uniform1f(ringProg.u("uRadius"), sat.rr);
        gl.uniformMatrix3fv(ringProg.u("uRot"), false, sat.rot);
        gl.uniform3fv(ringProg.u("uSun"), sunRel);
        gl.uniform3fv(ringProg.u("uRingN"), [sat.rot[6], sat.rot[7], sat.rot[8]]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, RING_VERTS);
      }

      const eScene = toScene(P.helio.earth, s.mode);
      // ---------- Orbit lines ----------
      if (s.showOrbits && !s.sky.on) {
      if (orbitsMode !== s.mode || Math.abs(P.T - orbitsT) > 0.05) {
        for (const bd of BODIES) dropLine("orb:" + bd.key);
        orbitsMode = s.mode; orbitsT = P.T;
      }
      gl.useProgram(lineProg.p);
      gl.uniformMatrix4fv(lineProg.u("uVP"), false, VP);
      useAttrs(1);
      const drawLine = (g: LineGeo, origin: V3, rgba: number[]) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.uniform3fv(lineProg.u("uOrigin"), rel(origin));
        gl.uniform4fv(lineProg.u("uColor"), rgba);
        gl.drawArrays(gl.LINE_STRIP, 0, g.count);
      };
      for (const bd of BODIES) {
        if (bd.key === "pluto" && !s.showPluto) continue;
        const g = cachedLine("orb:" + bd.key, () => {
          const k = elementsAt(bd.el, P.T);
          const pts: V3[] = [];
          for (let i = 0; i <= 360; i++) pts.push(toScene(orbitPoint(k, i), s.mode));
          return pts;
        });
        drawLine(g, [0, 0, 0], selKey === bd.key ? [1, 0.85, 0.45, 0.6] : bd.key === "pluto" ? [0.79, 0.68, 0.58, 0.3] : [0.6, 0.7, 0.92, 0.32]);
      }
      // Small-body orbits: comets always, others when selected
      for (const sb of SMALL) {
        if (sb.group === "showers" || !L[sb.group]) continue;
        if (sb.group !== "comets" && selKey !== sb.key) continue;
        const g = cachedLine("sb:" + s.mode + ":" + sb.key, () => {
          const pts: V3[] = [];
          const n = sb.e > 0.9 ? 720 : 360;
          for (let i = 0; i <= n; i++) pts.push(toScene(orbitPoint({ a: sb.a, e: sb.e, I: sb.i * D2R, w: sb.w * D2R, O: sb.om * D2R, M: 0 }, (i / n) * 360), s.mode));
          return pts;
        });
        drawLine(g, [0, 0, 0], sb.group === "comets" ? [0.65, 0.86, 0.9, 0.3] : [0.86, 0.86, 0.9, 0.4]);
      }
      // Moon orbits (relative to the planet)
      for (const m of SAT_MOONS) {
        if (!moonSysOn[m.parent]) continue;
        const g = cachedLine("moon:" + m.key, () => {
          const pts: V3[] = [];
          for (let i = 0; i <= 120; i++) pts.push(moonOff(m, keplerPos(m.a, m.e, m.i, m.om, m.w, (i / 120) * 360)));
          return pts;
        });
        drawLine(g, toScene(P.helio[m.parent], s.mode), selKey === m.key ? [1, 0.85, 0.45, 0.6] : [0.78, 0.8, 0.88, 0.22]);
      }
      // Earth's Moon orbit, sampled over one month around now
      if (s.showMoon && pxToWorld(eScene) * 30 < earthDisp(384400)) {
        if (Math.abs(jd - moonOrbitJd) > 2) { dropLine("lunar"); moonOrbitJd = jd; }
        const g = cachedLine("lunar", () => {
          const pts: V3[] = [];
          for (let i = 0; i <= 120; i++) pts.push(moonOffset(moonGeo(jd + (i / 120) * 27.3217)));
          return pts;
        });
        drawLine(g, eScene, selKey === "moon" ? [1, 0.85, 0.45, 0.6] : [0.78, 0.8, 0.88, 0.25]);
      }
      if (s.earthClose) {
        for (const es of EARTH_SATS) {
          if (es.shell) continue;
          const g = cachedLine("esat:" + es.key, () => {
            const pts: V3[] = [];
            for (let i = 0; i <= 96; i++) {
              const rr = esatRel(es, 0, 2451545 + (i / 96) * es.periodDays);
              pts.push(mul(rr, earthDisp(len(rr)) / len(rr)));
            }
            return pts;
          });
          drawLine(g, eScene, selKey === es.key ? [1, 0.85, 0.45, 0.7] : [1, 1, 1, 0.22]);
        }
      }

      }

      // ---------- Point layers ----------
      const MAXP = 12000;
      const pbuf = new Float32Array(MAXP * 8);
      let np = 0;
      const pushP = (p: V3, c: V3, a: number, size: number) => {
        if (np >= MAXP) return;
        const r = rel(p);
        pbuf.set([r[0], r[1], r[2], c[0], c[1], c[2], a, size], np * 8);
        np++;
      };
      if (L.belts) {
        const belt = (arr: Float32Array | null, c: V3, a: number) => {
          if (!arr) return;
          const n = arr.length / 7;
          for (let k = 0; k < n; k++) {
            const o = k * 7;
            const p = keplerPos(arr[o], arr[o + 1], arr[o + 2], arr[o + 3], arr[o + 4], arr[o + 5] + arr[o + 6] * (jd - SMALL_EPOCH));
            pushP(toScene(p, s.mode), c, a, 1.6 + (k % 5) * 0.25);
          }
        };
        belt(s.beltA, [0.8, 0.74, 0.64], 0.6);
        belt(s.beltK, [0.6, 0.7, 0.88], 0.5);
      }
      if (L.showers) {
        for (const sb of SMALL) {
          if (sb.group !== "showers") continue;
          const arr = showerFor(sb);
          const c: V3 = sb.key === "perseids" ? [0.62, 0.82, 1] : [1, 0.84, 0.6];
          for (let i = 0; i < arr.length / 3; i++) pushP([arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]], c, 0.32, 2);
          pushP(s.sceneReg[sb.key], hexRGB(sb.color), 0.9, 5);
        }
      }
      // Comet comas
      if (L.comets) {
        for (const sb of SMALL) {
          if (sb.group !== "comets") continue;
          const r = len(s.helioReg[sb.key]);
          pushP(s.sceneReg[sb.key], [0.8, 0.95, 1], Math.min(0.9, 0.9 / Math.max(0.5, r * 0.6)), 9);
        }
      }
      const visEsat: { key: string; name: string; c: V3; color: string }[] = [];
      if (s.earthClose) {
        for (const es of EARTH_SATS) {
          const pts = s.esatPts[es.key] || [];
          for (let k = 0; k < pts.length; k++) {
            const r0 = pts[k];
            const sp = add(eScene, mul(r0, earthDisp(len(r0)) / len(r0)));
            if (k === 0) visEsat.push({ key: es.key, name: es.name, c: sp, color: es.color });
            else pushP(sp, hexRGB(es.color), 0.85, es.key === "geo" ? 2.6 : 3);
          }
        }
      }
      gl.enable(gl.DEPTH_TEST);
      drawPoints(pbuf, np, 0);
      // Satellite icons (squares) and spacecraft icons
      let nq = 0;
      const qbuf = new Float32Array(64 * 8);
      for (const v of visEsat) {
        const r = rel(v.c); const c = hexRGB(v.color);
        qbuf.set([r[0], r[1], r[2], c[0], c[1], c[2], 1, 7], nq * 8); nq++;
      }
      drawPoints(qbuf, nq, 2);
      const visCraft: { key: string; name: string; c: V3 }[] = [];
      if (L.craft) {
        let nc = 0;
        const cbuf = new Float32Array(32 * 8);
        for (const c of CRAFT) {
          const sc = s.sceneReg[c.key];
          if (!sc || !s.helioReg[c.key]) continue;
          if (c.earthClose && !s.earthClose) {
            const qe = project(eScene, b), qc = project(sc, b);
            if (qe && qc && Math.hypot(qe.x - qc.x, qe.y - qc.y) < 16) continue;
          }
          visCraft.push({ key: c.key, name: c.name, c: sc });
          const r = rel(sc); const col = hexRGB(c.color);
          cbuf.set([r[0], r[1], r[2], col[0], col[1], col[2], 1, 15], nc * 8); nc++;
        }
        drawPoints(cbuf, nc, 1);
      }

      // Comet tails: ion tail straight away from the Sun, dust tail curving behind the orbit
      if (L.comets) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(tailProg.p);
        gl.uniformMatrix4fv(tailProg.u("uVP"), false, VP);
        gl.bindBuffer(gl.ARRAY_BUFFER, tailBuf);
        for (const sb of SMALL) {
          if (sb.group !== "comets") continue;
          const sc = s.sceneReg[sb.key];
          const hp = s.helioReg[sb.key];
          const rAU = len(hp);
          const tl = s.sky.on ? Math.min(0.06, 0.06 / Math.max(0.25, rAU)) : Math.min(0.25, 0.06 * K / Math.max(0.25, rAU));
          if (tl / Math.max(1e-9, pxToWorld(sc)) < 3) continue;
          const anti = norm(sc);
          const prev = toScene(smallHelio(sb, jd - 2), s.mode);
          const vdir = norm(sub(sc, prev));
          const bright = Math.min(1, 1.2 / Math.max(0.4, rAU));
          for (const [axis, col, wid] of [[anti, [0.55, 0.78, 1], 0.025], [norm(sub(anti, mul(vdir, 0.45))), [1, 0.92, 0.75], 0.06]] as [V3, number[], number][]) {
            const view = norm(rel(sc));
            const side = norm(cross(axis, view));
            const verts: number[] = [];
            const NS = 12;
            for (let i = 0; i <= NS; i++) {
              const t = i / NS;
              const ctr = add(sc, mul(axis, tl * t));
              const hw = tl * wid * (0.15 + t);
              const a = Math.pow(1 - t, 1.8) * 0.5 * bright;
              const p1 = rel(add(ctr, mul(side, hw))), p2 = rel(sub(ctr, mul(side, hw)));
              verts.push(p1[0], p1[1], p1[2], a, p2[0], p2[1], p2[2], a);
            }
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
            useAttrs(2);
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
            gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
            gl.uniform3fv(tailProg.u("uColor"), col);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, (NS + 1) * 2);
          }
        }
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.disable(gl.DEPTH_TEST);

      // ---------- Overlay: labels, selection rings, pick targets ----------
      octx.clearRect(0, 0, W, H);
      const hits: PickHit[] = [];
      const occluders = sph.filter((x) => x.occl && x.rr > 0).map((x) => ({ key: x.key, c: rel(x.c), R: x.rr }));
      const hidden = (p: V3, self: string) => {
        const pr = rel(p);
        const d = len(pr);
        if (d < 1e-12) return false;
        const dir = mul(pr, 1 / d);
        for (const o of occluders) {
          if (o.key === self) continue;
          const t = dot(o.c, dir);
          if (t <= 0 || t > d) continue;
          const perp2 = dot(o.c, o.c) - t * t;
          if (perp2 < o.R * o.R * 0.98) return true;
        }
        return false;
      };
      interface Lab { key: string; name: string; x: number; y: number; r: number; pri: number; strong: boolean }
      const labs: Lab[] = [];
      const ringAt = (x: number, y: number, r: number) => {
        octx.strokeStyle = "rgba(255,255,255,0.9)";
        octx.lineWidth = 1.5;
        octx.beginPath();
        octx.arc(x, y, r + 5, 0, Math.PI * 2);
        octx.stroke();
      };
      for (const it of sph) {
        if (it.rr <= 0) continue;
        const q = project(it.c, b);
        if (!q) continue;
        if (q.x < -60 || q.y < -60 || q.x > W + 60 || q.y > H + 60) continue;
        if (hidden(it.c, it.key)) continue;
        const pr = it.rr * b.f / q.z;
        hits.push({ key: it.key, x: q.x, y: q.y, r: Math.max(pr + 7, it.occl ? 16 : 12) });
        if (selKey === it.key && pr < 36) ringAt(q.x, q.y, pr);
        if (it.label || selKey === it.key) labs.push({ key: it.key, name: objName(s.lang, it.key, it.name), x: q.x, y: q.y, r: pr, pri: selKey === it.key ? 0 : it.occl ? 1 : 3, strong: it.occl });
      }
      for (const v of visEsat) {
        const q = project(v.c, b);
        if (!q || hidden(v.c, "")) continue;
        hits.push({ key: v.key, x: q.x, y: q.y, r: 12 });
        if (selKey === v.key) ringAt(q.x, q.y, 4);
        labs.push({ key: v.key, name: objName(s.lang, v.key, v.name), x: q.x, y: q.y, r: 4, pri: selKey === v.key ? 0 : 2, strong: false });
      }
      for (const v of visCraft) {
        const q = project(v.c, b);
        if (!q || hidden(v.c, "")) continue;
        hits.push({ key: v.key, x: q.x, y: q.y, r: 14 });
        if (selKey === v.key) ringAt(q.x, q.y, 7);
        labs.push({ key: v.key, name: objName(s.lang, v.key, v.name), x: q.x, y: q.y, r: 7, pri: selKey === v.key ? 0 : 2, strong: false });
      }
      if (L.showers) {
        for (const sb of SMALL) {
          if (sb.group !== "showers") continue;
          const q = project(s.sceneReg[sb.key], b);
          if (!q) continue;
          hits.push({ key: sb.key, x: q.x, y: q.y, r: 12 });
          if (selKey === sb.key) { ringAt(q.x, q.y, 3); labs.push({ key: sb.key, name: objName(s.lang, sb.key, sb.name), x: q.x, y: q.y, r: 3, pri: 0, strong: false }); }
        }
      }
      s.hits = hits;
      labs.sort((a, c) => a.pri - c.pri);
      octx.textBaseline = "middle";
      // UI rectangles that labels must not overlap (top bar, buttons, panels, sheet).
      const obstacles: { x: number; y: number; w: number; h: number }[] = [];
      if (wrap) {
        const wr = wrap.getBoundingClientRect();
        wrap.querySelectorAll("[data-ui]").forEach((el: Element) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          if (r.width < 2 || r.height < 2) return;
          obstacles.push({ x: r.left - wr.left - 3, y: r.top - wr.top - 3, w: r.width + 6, h: r.height + 6 });
        });
      }
      const ldt = Math.min(0.1, Math.max(0, (now - (s.labelLast || now)) / 1000));
      s.labelLast = now;
      const placed: { x: number; y: number; w: number; h: number }[] = [];
      const hitsBox = (box: { x: number; y: number; w: number; h: number }, p: { x: number; y: number; w: number; h: number }) =>
        box.x < p.x + p.w && box.x + box.w > p.x && box.y < p.y + p.h && box.y + box.h > p.y;
      const scored = labs.map((lb) => {
        const cat = labelCatOf(lb.key);
        const base = lb.pri === 0 ? 1000 : cat === "planets" ? 500 : cat === "dwarfs" ? 300 : cat === "moons" ? 200 : cat === "craft" ? 150 : 100;
        const sizeBoost = Math.min(60, lb.r * 1.5);
        return { lb, cat, score: base + sizeBoost };
      }).sort((a, c) => c.score - a.score);
      for (const { lb, cat } of scored) {
        const isSel = lb.pri === 0;
        const enabled = s.labels[cat] || isSel;
        let want = enabled ? 1 : 0;
        if (want && !isSel && (cat === "small" || cat === "moons")) {
          const need = cat === "small" ? 2.2 : 1.6;
          if (lb.r < need) want = Math.max(0, Math.min(1, (lb.r - need * 0.35) / (need * 0.65)));
        }
        octx.font = (lb.strong || isSel ? "600 12.5px " : "500 11.5px ") + fontFamily;
        const tw = octx.measureText(lb.name).width;
        const rr = Math.min(lb.r, 60);
        const gap = rr * 0.72 + 6;
        const cands = [
          { x: lb.x + gap, y: lb.y - gap },
          { x: lb.x + gap, y: lb.y + gap + 2 },
          { x: lb.x - gap - tw, y: lb.y - gap },
          { x: lb.x - gap - tw, y: lb.y + gap + 2 },
          { x: lb.x - tw / 2, y: lb.y - rr - 12 },
          { x: lb.x - tw / 2, y: lb.y + rr + 13 },
        ];
        let spot: { x: number; y: number; w: number; h: number; lx: number; ly: number } | null = null;
        if (want > 0) {
          for (const c of cands) {
            const box = { x: c.x - 3, y: c.y - 8, w: tw + 6, h: 16 };
            if (box.x < 2 || box.y < 2 || box.x + box.w > W - 2 || box.y + box.h > H - 2) continue;
            if (placed.some((p) => hitsBox(box, p))) continue;
            if (obstacles.some((p) => hitsBox(box, p))) continue;
            spot = { ...box, lx: c.x, ly: c.y };
            break;
          }
          if (!spot && isSel) {
            for (const c of cands) {
              const box = { x: c.x - 3, y: c.y - 8, w: tw + 6, h: 16 };
              if (box.x < 2 || box.y < 2 || box.x + box.w > W - 2 || box.y + box.h > H - 2) continue;
              if (obstacles.some((p) => hitsBox(box, p))) continue;
              spot = { ...box, lx: c.x, ly: c.y };
              break;
            }
          }
        }
        if (!spot) want = 0;
        const prev = s.labelAlpha[lb.key] ?? 0;
        const k = Math.min(1, ldt * (want > prev ? 7 : 5));
        let alpha = prev + (want - prev) * k;
        if (Math.abs(alpha - want) < 0.01) alpha = want;
        s.labelAlpha[lb.key] = alpha;
        if (!spot || alpha <= 0.02) continue;
        placed.push(spot);
        octx.globalAlpha = alpha;
        octx.fillStyle = "rgba(3,6,18,0.45)";
        const bx = spot.x, by = spot.y, bw = spot.w, bh = spot.h, rad = 5;
        octx.beginPath();
        octx.moveTo(bx + rad, by);
        octx.arcTo(bx + bw, by, bx + bw, by + bh, rad);
        octx.arcTo(bx + bw, by + bh, bx, by + bh, rad);
        octx.arcTo(bx, by + bh, bx, by, rad);
        octx.arcTo(bx, by, bx + bw, by, rad);
        octx.closePath();
        octx.fill();
        octx.fillStyle = isSel ? "#ffe08a" : lb.strong ? "rgba(240,244,255,0.96)" : "rgba(214,223,250,0.86)";
        octx.fillText(lb.name, spot.lx, spot.ly);
        octx.globalAlpha = 1;
      }
      (window as unknown as { __labelBoxes?: unknown }).__labelBoxes = placed.map((p) => ({ ...p }));
      (window as unknown as { __obstacles?: unknown }).__obstacles = obstacles;

      // ---------- Sky View overlay: horizon, alt/az grid, compass points, readout ----------
      if (s.sky.on && skyFrame) {
        const k = skyFrame;
        const altAzDir = (alt: number, az: number): V3 => add(add(mul(k.north, Math.cos(alt) * Math.cos(az)), mul(k.east, Math.cos(alt) * Math.sin(az))), mul(k.upv, Math.sin(alt)));
        const projDir = (d: V3): { x: number; y: number } | null => {
          const z = dot(d, k.fwd);
          if (z <= 0.02) return null;
          return { x: W / 2 + (dot(d, k.right) / z) * k.f, y: H / 2 - (dot(d, k.up) / z) * k.f };
        };
        const curve = (fn: (t: number) => V3, n: number, style: string, width: number, dash: number[] = []) => {
          octx.strokeStyle = style;
          octx.lineWidth = width;
          octx.setLineDash(dash);
          octx.beginPath();
          let pen = false;
          for (let i = 0; i <= n; i++) {
            const q = projDir(fn(i / n));
            if (!q || q.x < -400 || q.x > W + 400 || q.y < -400 || q.y > H + 400) { pen = false; continue; }
            if (!pen) { octx.moveTo(q.x, q.y); pen = true; } else octx.lineTo(q.x, q.y);
          }
          octx.stroke();
          octx.setLineDash([]);
        };
        // Constellation stick figures (behind the grid and horizon lines)
        if (s.constellations) {
          octx.lineCap = "round";
          for (const c of catSegs) {
            const rank = catRank[c.id] || 3;
            octx.strokeStyle = rank === 1 ? "rgba(150,185,255,0.42)" : rank === 2 ? "rgba(150,185,255,0.34)" : "rgba(150,185,255,0.27)";
            octx.lineWidth = rank === 1 ? 1.2 : 1;
            octx.beginPath();
            for (let i = 0; i < c.segs.length; i += 2) {
              let a = catDirs[c.segs[i]], b2 = catDirs[c.segs[i + 1]];
              let za = dot(a, k.fwd), zb = dot(b2, k.fwd);
              const ZN = 0.05;
              if (za < ZN && zb < ZN) continue;
              if (za < ZN) { const t = (ZN - za) / (zb - za); a = norm(add(a, mul(sub(b2, a), t))); za = ZN; }
              else if (zb < ZN) { const t = (ZN - zb) / (za - zb); b2 = norm(add(b2, mul(sub(a, b2), t))); zb = ZN; }
              const pa = projDir(a), pb = projDir(b2);
              if (!pa || !pb) continue;
              if (Math.max(pa.x, pb.x) < -20 || Math.min(pa.x, pb.x) > W + 20 || Math.max(pa.y, pb.y) < -20 || Math.min(pa.y, pb.y) > H + 20) continue;
              // leave a small gap around each star so the line does not cover it
              const dx = pb.x - pa.x, dy = pb.y - pa.y, dl = Math.hypot(dx, dy);
              const gap = Math.min(5, dl * 0.2);
              if (dl < 2 * gap + 0.5) continue;
              const ux = dx / dl, uy = dy / dl;
              octx.moveTo(pa.x + ux * gap, pa.y + uy * gap);
              octx.lineTo(pb.x - ux * gap, pb.y - uy * gap);
            }
            octx.stroke();
          }
        }
        // ground shading: tint everything below the horizon slightly
        const below = s.sky.alt < 0;
        if (below) { octx.fillStyle = "rgba(40,30,20,0.10)"; octx.fillRect(0, 0, W, H); }
        // alt/az grid
        for (const alt of [-60, -30, 30, 60]) curve((t) => altAzDir(alt * D2R, t * Math.PI * 2), 180, "rgba(140,170,230,0.16)", 1, [3, 5]);
        for (let az = 0; az < 360; az += 30) curve((t) => altAzDir((-90 + 180 * t) * D2R, az * D2R), 90, "rgba(140,170,230,0.13)", 1, [3, 5]);
        // horizon
        curve((t) => altAzDir(0, t * Math.PI * 2), 360, "rgba(150,230,170,0.75)", 1.8);
        // compass labels along the horizon
        const compassNames = tr(s.lang, "compass").split(",");
        const compass: [string, number][] = compassNames.map((nm, i) => [nm, i * 45] as [string, number]);
        octx.textAlign = "center";
        octx.textBaseline = "middle";
        for (const [nm, az] of compass) {
          const q = projDir(altAzDir(0, az * D2R));
          if (!q || q.x < 8 || q.x > W - 8 || q.y < 8 || q.y > H - 8) continue;
          const major = nm.length === 1;
          octx.font = (major ? "700 15px " : "500 11px ") + fontFamily;
          octx.fillStyle = "rgba(3,6,18,0.55)";
          const tw = octx.measureText(nm).width;
          octx.fillRect(q.x - tw / 2 - 4, q.y - 10, tw + 8, 20);
          octx.fillStyle = nm === "N" ? "#ff8a7a" : major ? "rgba(190,245,205,0.98)" : "rgba(170,220,190,0.8)";
          octx.fillText(nm, q.x, q.y);
        }
        // altitude labels on the meridian grid lines
        octx.font = "500 10px " + fontFamily;
        for (const alt of [-60, -30, 30, 60]) for (let az = 0; az < 360; az += 30) {
          const q = projDir(altAzDir(alt * D2R, az * D2R));
          if (!q || q.x < 8 || q.x > W - 8 || q.y < 8 || q.y > H - 8) continue;
          octx.fillStyle = "rgba(160,185,235,0.55)";
          octx.fillText((alt > 0 ? "+" : "") + alt + "°", q.x + 12, q.y - 6);
        }
        // Constellation names and names of bright stars
        if (s.constellations) {
          const boxes: { x: number; y: number; w: number; h: number }[] = placed.slice();
          const overlaps = (bx: { x: number; y: number; w: number; h: number }) =>
            boxes.some((p) => bx.x < p.x + p.w && bx.x + bx.w > p.x && bx.y < p.y + p.h && bx.y + bx.h > p.y) ||
            obstacles.some((p) => bx.x < p.x + p.w && bx.x + bx.w > p.x && bx.y < p.y + p.h && bx.y + bx.h > p.y);
          const shown: { kind: string; name: string; x: number; y: number }[] = [];
          octx.textAlign = "center";
          octx.textBaseline = "middle";
          // Bright-star names first (they sit next to their star), brightest first.
          octx.font = "500 10.5px " + fontFamily;
          for (const st of catStarNames) {
            const q = projDir(st.dir);
            if (!q) continue;
            const lg = s.lang;
            const nm = st.names[lg] || st.names.en;
            const tw = octx.measureText(nm).width;
            const cands = [
              { x: q.x + 7, y: q.y - 9, lx: q.x + 7, align: "left" as CanvasTextAlign },
              { x: q.x + 7, y: q.y + 10, lx: q.x + 7, align: "left" as CanvasTextAlign },
              { x: q.x - 7 - tw, y: q.y - 9, lx: q.x - 7, align: "right" as CanvasTextAlign },
              { x: q.x - 7 - tw, y: q.y + 10, lx: q.x - 7, align: "right" as CanvasTextAlign },
            ];
            for (const c of cands) {
              const bx = { x: c.x - 2, y: c.y - 7, w: tw + 4, h: 14 };
              if (bx.x < 2 || bx.y < 2 || bx.x + bx.w > W - 2 || bx.y + bx.h > H - 2) continue;
              if (overlaps(bx)) continue;
              boxes.push(bx);
              octx.textAlign = c.align;
              octx.lineWidth = 3;
              octx.strokeStyle = "rgba(2,4,14,0.7)";
              octx.strokeText(nm, c.lx, c.y);
              octx.fillStyle = "rgba(226,232,255,0.78)";
              octx.fillText(nm, c.lx, c.y);
              shown.push({ kind: "star", name: nm, x: q.x, y: q.y });
              break;
            }
          }
          // Constellation names at the label position supplied with the data.
          octx.textAlign = "center";
          const order = catLabels.map((c, i) => ({ c, i })).sort((a, b2) => a.c.rank - b2.c.rank || a.i - b2.i);
          for (const { c } of order) {
            const q = projDir(c.dir);
            if (!q || q.x < 4 || q.x > W - 4 || q.y < 4 || q.y > H - 4) continue;
            const nm = (c[s.lang] || c.en).toLocaleUpperCase(s.lang);
            octx.font = (c.rank === 1 ? "600 12.5px " : "500 11.5px ") + fontFamily;
            const spacing = 1.2;
            let tw = 0;
            for (const ch of nm) tw += octx.measureText(ch).width + spacing;
            tw -= spacing;
            let spot: { x: number; y: number; w: number; h: number } | null = null;
            for (const dy of [0, -16, 16, -32, 32]) {
              const bx = { x: q.x - tw / 2 - 4, y: q.y + dy - 8, w: tw + 8, h: 16 };
              if (bx.x < 2 || bx.y < 2 || bx.x + bx.w > W - 2 || bx.y + bx.h > H - 2) continue;
              if (overlaps(bx)) continue;
              spot = bx;
              break;
            }
            if (!spot) continue;
            boxes.push(spot);
            const cy = spot.y + 8;
            octx.lineWidth = 3;
            octx.strokeStyle = "rgba(2,4,14,0.65)";
            octx.fillStyle = c.rank === 1 ? "rgba(176,200,255,0.92)" : "rgba(166,190,250,0.8)";
            let x = q.x - tw / 2;
            octx.textAlign = "left";
            for (const ch of nm) {
              octx.strokeText(ch, x, cy);
              octx.fillText(ch, x, cy);
              x += octx.measureText(ch).width + spacing;
            }
            shown.push({ kind: "constellation", name: nm, x: q.x, y: cy });
          }
          octx.textAlign = "left";
          (window as unknown as { __skyLabels?: unknown }).__skyLabels = shown;
        } else {
          (window as unknown as { __skyLabels?: unknown }).__skyLabels = [];
        }
        octx.textAlign = "left";
        // expose for tests
        const altAzOf = (pos: V3) => {
          const v = sub(pos, k.eye);
          const l = len(v) || 1;
          return { alt: Math.asin(dot(v, k.upv) / l) / D2R, az: (Math.atan2(dot(v, k.east), dot(v, k.north)) / D2R + 360) % 360 };
        };
        const moonScene = add(P.helio.earth, P.moonGeo);
        (window as unknown as { __sky?: unknown }).__sky = {
          viewAlt: s.sky.alt, viewAz: s.sky.heading, mode: s.sky.mode, lat: s.sky.lat, lon: s.sky.lon, simMs: s.simMs,
          sun: altAzOf([0, 0, 0]), moon: altAzOf(moonScene),
          planets: Object.fromEntries(BODIES.map((bd) => [bd.key, altAzOf(P.helio[bd.key])])),
          constellations: s.constellations, lang: s.lang,
          starAltAz: (i: number) => { const d = catDirs[i]; return { alt: Math.asin(Math.max(-1, Math.min(1, dot(d, k.upv)))) / D2R, az: (Math.atan2(dot(d, k.east), dot(d, k.north)) / D2R + 360) % 360 }; },
        };
        const rd = wrap ? wrap.querySelector("[data-sky-readout]") : null;
        if (rd) {
          const az = s.sky.heading;
          const dirs = tr(s.lang, "compass").split(",");
          const txt = tr(s.lang, "altShort") + " " + (s.sky.alt >= 0 ? "+" : "") + s.sky.alt.toFixed(1) + "°  ·  " + tr(s.lang, "azShort") + " " + az.toFixed(1) + "° " + dirs[Math.round(az / 45) % 8];
          if (rd.textContent !== txt) rd.textContent = txt;
        }
      }

      // Clock readout
      if (clockRef.current) {
        const d = new Date(s.simMs);
        const yr = d.getUTCFullYear();
        ensureFmts();
        const txt = s.lang + "|" + d.getTime();
        if (txt !== lastClock.text) {
          lastClock.text = txt;
          const root = wrap;
          if (root) {
            const a = root.querySelector("[data-clock-date]");
            const bEl = root.querySelector("[data-clock-time]");
            const c = root.querySelector("[data-clock-utc]");
            const wEl = root.querySelector("[data-clock-warn]") as HTMLElement | null;
            if (a) a.textContent = fmtCache.date2.format(d);
            if (bEl) bEl.textContent = fmtCache.time2.format(d);
            if (c) c.textContent = fmtCache.utc.format(d) + " UTC";
            if (wEl) { wEl.style.display = yr < 1800 || yr > 2050 ? "inline" : "none"; const wt = tr(s.lang, "outsideRange"); if (wEl.textContent !== wt) wEl.textContent = wt; }
          }
        }
      }

      // Info panel values (throttled DOM writes)
      const sel = selectedRef.current;
      if (sel && infoRef.current && now - lastInfo > 200) {
        lastInfo = now;
        const set = (id: string, v: string) => {
          const el = infoRef.current ? infoRef.current.querySelector("[data-f=\"" + id + "\"]") : null;
          if (el && el.textContent !== v) el.textContent = v;
        };
        if (sel === "sun") {
          set("sun", "—");
          set("earth", fmtAU(len(P.helio.earth), s.lang) + "  (" + fmtKm(len(P.helio.earth) * AU_KM, s.lang) + ")");
        } else {
          const hp = P.helio[sel] || s.helioReg[sel];
          if (hp) {
            const rs = len(hp);
            set("sun", fmtAU(rs, s.lang) + "  (" + fmtKm(rs * AU_KM, s.lang) + ")");
            if (sel === "earth") set("earth", "—");
            else {
              const de = len(sub(hp, P.helio.earth));
              set("earth", fmtAU(de, s.lang) + "  (" + fmtKm(de * AU_KM, s.lang) + ")");
            }
          }
        }
      }
    };
    raf = requestAnimationFrame(draw);

    // ---------- Input ----------
    const pointers = new Map<number, { x: number; y: number; button: number }>();
    let downPos: { x: number; y: number } | null = null;
    let moved = 0;
    let pinchDist = 0;
    let pinchMid: { x: number; y: number } | null = null;
    let multi = false;

    const local = (e: PointerEvent | WheelEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const panBy = (dx: number, dy: number) => {
      s.anim = null;
      const b = basis();
      const wpp = s.cam.dist / b.f;
      s.follow = null;
      s.fly = null;
      s.cam.target = add(s.cam.target, add(mul(b.right, -dx * wpp), mul(b.up, dy * wpp)));
    };
    const orbitBy = (dx: number, dy: number) => {
      s.anim = null;
      if (s.fly) { s.fly.toYaw = s.cam.yaw; s.fly.fromYaw = s.cam.yaw; s.fly.toPitch = s.cam.pitch; s.fly.fromPitch = s.cam.pitch; }
      s.cam.yaw -= dx * 0.006;
      s.cam.pitch = Math.max(-1.5, Math.min(1.5, s.cam.pitch + dy * 0.006));
    };
    const zoomBy = (factor: number) => {
      const lo = 0.006, hi = s.mode === "true" ? 900 : 160;
      const cl = (v: number) => Math.max(lo, Math.min(hi, v));
      s.cam.dist = cl(s.cam.dist * factor);
      if (s.fly) { s.fly.toD = cl(s.fly.toD * factor); s.fly.fromD = cl(s.fly.fromD * factor); }
      if (s.anim) { s.anim.tD = cl(s.anim.tD * factor); s.anim.fD = cl(s.anim.fD * factor); }
    };
    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      if (s.sky.on) {
        const p = local(e);
        pointers.set(e.pointerId, { x: p.x, y: p.y, button: e.button });
        if (pointers.size === 1) { downPos = p; moved = 0; multi = false; }
        return;
      }
      const p = local(e);
      pointers.set(e.pointerId, { x: p.x, y: p.y, button: e.button });
      if (pointers.size === 1) { downPos = p; moved = 0; multi = false; }
      if (pointers.size === 2) {
        multi = true;
        const [a, c] = [...pointers.values()];
        pinchDist = Math.hypot(a.x - c.x, a.y - c.y);
        pinchMid = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      if (s.sky.on) {
        const p = local(e);
        const dx = p.x - prev.x, dy = p.y - prev.y;
        pointers.set(e.pointerId, { x: p.x, y: p.y, button: prev.button });
        moved += Math.hypot(dx, dy);
        if (pointers.size === 1 && skyFrame) {
          // Drag to look: content follows the finger.
          const degPerPx = (62 / Math.max(1, H));
          s.sky.mode = "drag";
          s.sky.dragAz = ((s.sky.heading - dx * degPerPx * (W > H ? 1 : 1)) % 360 + 360) % 360;
          s.sky.dragAlt = Math.max(-89, Math.min(89, s.sky.alt + dy * degPerPx));
        }
        return;
      }
      const p = local(e);
      const dx = p.x - prev.x, dy = p.y - prev.y;
      pointers.set(e.pointerId, { x: p.x, y: p.y, button: prev.button });
      if (pointers.size === 1) {
        moved += Math.hypot(dx, dy);
        if (prev.button === 2 || prev.button === 1 || e.shiftKey) panBy(dx, dy);
        else orbitBy(dx, dy);
      } else if (pointers.size === 2) {
        const [a, c] = [...pointers.values()];
        const nd = Math.hypot(a.x - c.x, a.y - c.y);
        const mid = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
        if (pinchDist > 0 && nd > 0) zoomBy(pinchDist / nd);
        if (pinchMid && Math.hypot(mid.x - pinchMid.x, mid.y - pinchMid.y) > 0.5 && !s.follow) panBy(mid.x - pinchMid.x, mid.y - pinchMid.y);
        pinchDist = nd;
        pinchMid = mid;
      }
    };
    const pick = (p: { x: number; y: number }) => {
      let best: Hit | null = null;
      let bestD = Infinity;
      for (const h of s.hits) {
        const d = Math.hypot(h.x - p.x, h.y - p.y);
        if (d <= h.r && d < bestD) { best = h; bestD = d; }
      }
      return best;
    };
    let lastTapT = 0;
    let lastTapP: { x: number; y: number } | null = null;
    let tapTimer = 0;
    const onUp = (e: PointerEvent) => {
      const p = local(e);
      if (s.sky.on) {
        if (pointers.size === 1 && !multi && downPos && moved < 7 && e.type === "pointerup") {
          const hit = pick(p);
          if (hit) selectBody(hit.key); else if (selectedRef.current) selectBody(null);
        }
        pointers.delete(e.pointerId);
        if (pointers.size === 0) downPos = null;
        return;
      }
      if (pointers.size === 1 && !multi && downPos && moved < 7 && e.type === "pointerup") {
        const hit = pick(p);
        const tNow = performance.now();
        const isDouble = lastTapP !== null && tNow - lastTapT < 320 && Math.hypot(p.x - lastTapP.x, p.y - lastTapP.y) < 36;
        if (isDouble) {
          window.clearTimeout(tapTimer);
          lastTapP = null;
          lastTapT = 0;
          if (hit) selectBody(hit.key);
          else zoomBy(0.5);
        } else {
          lastTapT = tNow;
          lastTapP = p;
          window.clearTimeout(tapTimer);
          // Delay single taps slightly so a double-tap doesn't first select/deselect.
          tapTimer = window.setTimeout(() => { selectBody(hit ? hit.key : null); }, 260);
        }
      }
      pointers.delete(e.pointerId);
      if (pointers.size < 2) { pinchDist = 0; pinchMid = null; }
      if (pointers.size === 0) downPos = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      zoomBy(Math.exp(e.deltaY * unit * 0.0012));
    };
    const onCtx = (e: Event) => e.preventDefault();
    const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); setGlFail(true); };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onCtx);
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onCtx);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontFamily]);

  // Keep selectBody reachable from JSX buttons
  const focusFromList = (key: string) => selectBody(key);

  const panel: CSSProperties = {
    background: "rgba(8,12,28,0.9)",
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: 12,
    color: "#eef1fa",
    backdropFilter: "blur(6px)",
  };
  const btn = (active: boolean): CSSProperties => ({
    appearance: "none",
    border: "1px solid " + (active ? "rgba(255,211,90,0.9)" : "rgba(255,255,255,0.18)"),
    background: active ? "rgba(255,211,90,0.22)" : "rgba(255,255,255,0.06)",
    color: "#eef1fa",
    borderRadius: 8,
    padding: narrow ? "6px 8px" : "6px 10px",
    fontSize: narrow ? 12 : 13,
    fontFamily,
    cursor: "pointer",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  });

  const selBody = selected === "moon" ? MOON : BODIES.find((b) => b.key === selected);
  interface SelInfo { name: string; type: string; fact: string; color: string; period?: string; note?: string; radiusKm?: number }
  const selInfo: SelInfo | null = (() => {
    if (!selected) return null;
    const aroundEarth = t("around", { p: nm("earth", "Earth") });
    if (selected === "sun") return { name: nm("sun", "Sun"), type: t("tStar"), fact: SUN_FACT, color: "#ffd35a" };
    if (selected === "moon") return { name: nm("moon", "Moon"), type: t("tMoonEarth"), fact: MOON.fact, color: MOON.color, period: fmtPeriod(MOON.periodDays, lang) + aroundEarth };
    if (selBody) return { name: nm(selBody.key, selBody.name), type: selBody.key === "pluto" ? t("tDwarf") : t("tPlanet"), fact: selBody.fact, color: selBody.color, period: fmtPeriod(selBody.periodDays, lang), radiusKm: selBody.radiusKm };
    const m = SAT_MOONS.find((x) => x.key === selected);
    if (m) {
      const pb = BODIES.find((b) => b.key === m.parent) as Body;
      const pn = nm(pb.key, pb.name);
      return { name: nm(m.key, m.name), type: t("tMoonOf", { p: pn }), fact: m.fact, color: m.color, period: fmtPeriod(m.period, lang) + t("around", { p: pn }), note: t("noteMoon", { km: numLoc(Math.round(m.a), lang), kmu: t("km") }) };
    }
    const sb = SMALL.find((x) => x.key === selected);
    if (sb) return { name: nm(sb.key, sb.name), type: t(SMALL_TYPE_KEY[sb.type] || sb.type), fact: sb.fact, color: sb.color, period: fmtPeriod(sb.period, lang), note: sb.group === "showers" ? t("noteShower") : t("noteSmall") };
    const c = CRAFT.find((x) => x.key === selected);
    if (c) return { name: nm(c.key, c.name), type: t("tCraft"), fact: c.fact, color: c.color, note: t("noteCraft") };
    const es = EARTH_SATS.find((x) => x.key === selected);
    if (es) return { name: nm(es.key, es.name), type: t(ESAT_TYPE_KEY[es.type] || es.type), fact: es.fact, color: es.color, period: fmtPeriod(es.periodDays, lang) + aroundEarth, note: t("noteSat", { km: numLoc(Math.round(es.aKm - 6371), lang), kmu: t("km") }) };
    return null;
  })();
  const selName = selInfo ? selInfo.name : "";

  const selFact = selInfo ? selInfo.fact : "";
  const selColor = selInfo ? selInfo.color : "#fff";

  const jumpItems: { key: string; name: string; group: string; en: string }[] = [
    { key: "sun", name: nm("sun", "Sun"), group: t("tStar"), en: "Sun" },
    ...BODIES.map((b) => ({ key: b.key, name: nm(b.key, b.name), group: b.key === "pluto" ? t("tDwarf") : t("tPlanet"), en: b.name })),
    { key: "moon", name: nm("moon", "Moon"), group: t("tMoon"), en: "Moon" },
    ...SAT_MOONS.map((m) => { const pb = BODIES.find((b) => b.key === m.parent) as Body; return { key: m.key, name: nm(m.key, m.name), group: t("moonOf", { p: nm(pb.key, pb.name) }), en: m.name }; }),
    ...SMALL.map((b) => ({ key: b.key, name: nm(b.key, b.name), group: t(SMALL_TYPE_KEY[b.type] || b.type), en: b.name })),
    ...CRAFT.map((c) => ({ key: c.key, name: nm(c.key, c.name), group: t("tCraft"), en: c.name })),
    ...EARTH_SATS.map((e) => ({ key: e.key, name: nm(e.key, e.name), group: t("tEarthSat"), en: e.name })),
  ];
  const q = query.trim().toLowerCase();
  const jumpMatches = q ? jumpItems.filter((it) => it.name.toLowerCase().includes(q) || it.en.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)) : jumpItems;
  const jumpTo = (key: string) => {
    const m = SAT_MOONS.find((x) => x.key === key);
    const sb = SMALL.find((x) => x.key === key);
    const next = { ...layers };
    if (m) next.moons = true;
    if (sb) next[sb.group] = true;
    if (key in CRAFT_INDEX) next.craft = true;
    if (key in ESAT_INDEX) next.sats = true;
    if (key === "pluto" || (m && m.parent === "pluto")) setShowPluto(true);
    setLayers(next);
    sim.current.layers = next;
    selectBody(key);
    setJumpOpen(false);
  };

  const stop = (e: ReactPointerEvent<HTMLDivElement>) => e.stopPropagation();

  // ---------------- UI (v1.1 phone-first redesign) ----------------
  const FONT = fontFamily || "system-ui, sans-serif";
  const ACCENT = "#ffd35a";
  const glass: CSSProperties = {
    background: "rgba(9,13,30,0.72)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 18,
    color: "#eef1fa",
    backdropFilter: "blur(14px) saturate(140%)",
    WebkitBackdropFilter: "blur(14px) saturate(140%)",
    boxShadow: "0 8px 28px rgba(0,0,0,0.35)",
  };
  const iconBtn = (active: boolean, size = 44): CSSProperties => ({
    appearance: "none", WebkitAppearance: "none",
    width: size, height: size, minWidth: size, minHeight: size,
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    borderRadius: 14,
    border: "1px solid " + (active ? "rgba(255,211,90,0.85)" : "rgba(255,255,255,0.10)"),
    background: active ? "rgba(255,211,90,0.22)" : "rgba(255,255,255,0.06)",
    color: active ? "#ffe6a0" : "#eef1fa",
    cursor: "pointer", padding: 0, fontFamily: FONT, flex: "0 0 auto",
  });
  const chip = (active: boolean): CSSProperties => ({
    appearance: "none", WebkitAppearance: "none",
    minHeight: 44, padding: "0 14px",
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
    borderRadius: 14,
    border: "1px solid " + (active ? "rgba(255,211,90,0.85)" : "rgba(255,255,255,0.12)"),
    background: active ? "rgba(255,211,90,0.2)" : "rgba(255,255,255,0.06)",
    color: active ? "#ffe6a0" : "#eef1fa",
    fontSize: 14, fontWeight: 500, fontFamily: FONT, cursor: "pointer", whiteSpace: "nowrap", flex: "0 0 auto",
  });
  const I = (d: ReactNode, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
  );
  const icons = {
    play: <svg width={22} height={22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>,
    pause: <svg width={22} height={22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" /><rect x="14" y="4.5" width="4" height="15" rx="1" /></svg>,
    reverse: I(<><path d="M11 6 5 12l6 6" /><path d="M19 6l-6 6 6 6" /></>),
    search: I(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>),
    layers: I(<><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>),
    reset: I(<><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" /><path d="M3.5 4v5h5" /></>),
    info: I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><path d="M12 7.6v.2" /></>),
    sky: I(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5a13 13 0 0 1 0 17a13 13 0 0 1 0-17z" /><path d="m12 6.5 1.2 3.3 3.3 1.2-3.3 1.2L12 15.5l-1.2-3.3L7.5 11l3.3-1.2z" strokeWidth={1.2} /></>),
    close: I(<><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>),
    follow: I(<><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="8" strokeDasharray="3 3" /></>),
    focus: I(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" /></>),
    back: I(<><path d="M15 5l-7 7 7 7" /></>),
    minus: I(<path d="M5 12h14" />),
    plus: I(<><path d="M5 12h14" /><path d="M12 5v14" /></>),
    chev: I(<path d="m9 6 6 6-6 6" />, 18),
  };

  const speedLabel = (i: number) => SPEEDS[i].label.replace("h", t("unitH")).replace("d", t("unitD")).replace("wk", t("unitWk")).replace("mo", t("unitMo")).replace("yr", t("unitYr"));
  const speedText = (i: number) => (i === 0 ? t("realTime") : speedLabel(i).replace("/s", t("perSec")));
  const statusText = (playing ? (reverse ? t("rewinding") : t("running")) : t("paused")) + " · " + speedText(speedIdx) + (reverse && speedIdx > 0 ? t("backward") : "");

  type Cat = { id: string; label: string; keys: string[] };
  const planetName = (k: string) => (BODIES.find((b) => b.key === k) as Body).name;
  const browseCats: Cat[] = [
    { id: "planets", label: t("sunPlanets"), keys: ["sun", ...BODIES.filter((b) => b.key !== "pluto").map((b) => b.key), "moon"] },
    { id: "dwarfs", label: t("dwarfPlanets"), keys: [...BODIES.filter((b) => b.key === "pluto").map((b) => b.key), ...SMALL.filter((b) => b.group === "dwarfs").map((b) => b.key)] },
    ...(["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as string[])
      .map((pk) => ({ id: "moons-" + pk, label: t("moonsOf", { p: nm(pk, planetName(pk)) }), keys: SAT_MOONS.filter((m) => m.parent === pk).map((m) => m.key) }))
      .filter((c) => c.keys.length > 0),
    { id: "asteroids", label: t("asteroids"), keys: SMALL.filter((b) => b.group === "asteroids").map((b) => b.key) },
    { id: "comets", label: t("comets"), keys: SMALL.filter((b) => b.group === "comets").map((b) => b.key) },
    { id: "showers", label: t("meteorShowers"), keys: SMALL.filter((b) => b.group === "showers").map((b) => b.key) },
    { id: "craft", label: t("spacecraft"), keys: CRAFT.map((c) => c.key) },
    { id: "sats", label: t("earthSatellites"), keys: EARTH_SATS.map((e) => e.key) },
  ].filter((c) => c.keys.length > 0);
  const itemOf = (key: string) => jumpItems.find((it) => it.key === key) || { key, name: key, group: "" };
  const suggestions = q ? [...jumpMatches].sort((a, b) => {
    const an = a.name.toLowerCase(), bn = b.name.toLowerCase();
    const as = an.startsWith(q) ? 0 : 1, bs = bn.startsWith(q) ? 0 : 1;
    return as - bs || an.localeCompare(bn);
  }).slice(0, 40) : [];

  const openSearch = () => { setJumpOpen(true); setLayersOpen(false); setAboutOpen(false); setBrowseCat(null); };
  const closeOverlays = () => { setJumpOpen(false); setLayersOpen(false); setAboutOpen(false); };

  // bottom sheet geometry
  const sheetPortraitH = (snap: "peek" | "half" | "full") => snap === "peek" ? "128px" : snap === "half" ? "46%" : "86%";
  const onSheetDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    sheetDragRef.current = { y0: e.clientY, x0: e.clientX, t0: performance.now(), moved: false };
  };
  const onSheetMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = sheetDragRef.current;
    if (!d) return;
    const dy = land ? (e.clientX - d.x0) : (e.clientY - d.y0);
    if (Math.abs(dy) > 4) d.moved = true;
    setSheetDrag(dy);
  };
  const onSheetUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = sheetDragRef.current;
    sheetDragRef.current = null;
    if (!d) return;
    const dy = land ? (e.clientX - d.x0) : (e.clientY - d.y0);
    const fast = performance.now() - d.t0 < 250;
    const order: ("peek" | "half" | "full")[] = ["peek", "half", "full"];
    const idx = order.indexOf(sheetSnap);
    setSheetDrag(0);
    if (!d.moved) { setSheetSnap(order[Math.min(2, idx + 1)] === sheetSnap ? "peek" : order[idx + 1]); return; }
    const th = fast ? 24 : 60;
    if (dy < -th) setSheetSnap(order[Math.min(2, idx + 1)]);
    else if (dy > th) {
      if (idx === 0) selectBody(null);
      else setSheetSnap(order[idx - 1]);
    }
  };

  const Row = ({ k, children, id }: { k: string; children: ReactNode; id?: string }) => (
    <>
      <span style={{ color: "rgba(222,230,255,0.62)", fontSize: 13 }}>{k}</span>
      <span data-f={id} style={{ fontVariantNumeric: "tabular-nums", fontSize: 14 }}>{children}</span>
    </>
  );

  const safeTop = "env(safe-area-inset-top, 0px)";
  const safeBottom = "env(safe-area-inset-bottom, 0px)";
  const safeLeft = "env(safe-area-inset-left, 0px)";
  const safeRight = "env(safe-area-inset-right, 0px)";

  return (
    <div ref={wrapRef} className="ssl-root" dir={rtl ? "rtl" : "ltr"} lang={lang} style={{ position: "relative", width: "100%", height: "var(--ssl-h, 100dvh)", minHeight: 320, overflow: "hidden", background: "#02030a", fontFamily: FONT, userSelect: "none", WebkitUserSelect: "none", color: "#eef1fa" }}>
      <style>{".ssl-root button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.ssl-root input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;height:44px;margin:0}.ssl-root input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:rgba(255,255,255,0.22)}.ssl-root input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;border-radius:13px;background:#ffd35a;margin-top:-11px;border:2px solid #1a1406;box-shadow:0 1px 4px rgba(0,0,0,.5)}.ssl-root input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:rgba(255,255,255,0.22)}.ssl-root input[type=range]::-moz-range-thumb{width:24px;height:24px;border-radius:12px;background:#ffd35a;border:2px solid #1a1406}.ssl-root input[type=search]{-webkit-appearance:none}.ssl-scroll::-webkit-scrollbar{width:6px}.ssl-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px}"}</style>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, touchAction: "none", cursor: "grab", display: "block" }} />
      <canvas ref={overlayRef} style={{ position: "absolute", inset: 0, pointerEvents: "none", display: "block" }} />
      {glFail && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#eef1fa", fontSize: 14, padding: 24, textAlign: "center" }}>{t("webglFail")}</div>
      )}

      {/* Top bar: date/time + actions */}
      <div style={{ position: "absolute", top: "calc(8px + " + safeTop + ")", left: "calc(8px + " + safeLeft + ")", right: "calc(8px + " + safeRight + ")", display: "flex", gap: 8, alignItems: "flex-start", justifyContent: "space-between", pointerEvents: "none" }}>
        <div data-ui="" style={{ ...glass, padding: land ? "6px 12px" : "8px 14px", pointerEvents: "auto", minWidth: 0, borderRadius: 16 }} onPointerDown={stop}>
          <div style={{ display: "flex", flexDirection: land ? "row" : "column", alignItems: land ? "baseline" : "flex-start", gap: land ? 8 : 0, whiteSpace: "nowrap" }}>
            <span data-clock-time="" style={{ fontSize: land ? 17 : 19, whiteSpace: "nowrap", fontWeight: 650 as unknown as number, fontVariantNumeric: "tabular-nums", letterSpacing: 0.2 }} />
            <span data-clock-date="" style={{ fontSize: 12.5, whiteSpace: "nowrap", color: "rgba(226,233,255,0.85)" }} />
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 2, fontSize: 11.5, color: "rgba(214,223,250,0.68)", flexWrap: "wrap", whiteSpace: "nowrap" }}>
            <span data-clock-utc="" style={{ fontVariantNumeric: "tabular-nums" }} />
            <span style={{ width: 3, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.4)" }} />
            <span style={{ color: playing ? (reverse ? "#9fd0ff" : "#a8f0b8") : "#ffd98a" }}>{statusText}</span>
            <span data-clock-warn="" style={{ display: "none", color: "#ffb38a" }}>{t("outsideRange")}</span>
          </div>
          <div ref={clockRef} style={{ display: "none" }} />
        </div>
        <div data-ui="" style={{ ...glass, padding: 4, display: "flex", gap: 4, pointerEvents: "auto", borderRadius: 18 }} onPointerDown={stop}>
          <button style={iconBtn(jumpOpen)} aria-label={t("searchAndBrowse")} title={t("search")} onClick={() => (jumpOpen ? setJumpOpen(false) : openSearch())}>{icons.search}</button>
          <button style={iconBtn(layersOpen)} aria-label={t("displayOptions")} title={t("display")} onClick={() => { setLayersOpen((o: boolean) => !o); setJumpOpen(false); setAboutOpen(false); }}>{icons.layers}</button>
          <button style={iconBtn(false)} aria-label={t("resetView")} title={t("resetView")} onClick={resetView}>{icons.reset}</button>
          <button style={iconBtn(skyOn)} aria-label={skyOn ? t("exitSkyView") : t("skyView")} title={t("skyView")} onClick={() => (skyOn ? exitSky() : enterSky())}>{icons.sky}</button>
          <button style={iconBtn(aboutOpen)} aria-label={t("about")} title={t("about")} onClick={() => { setAboutOpen((o: boolean) => !o); setJumpOpen(false); setLayersOpen(false); }}>{icons.info}</button>
        </div>
      </div>

      {/* Sky View HUD */}
      {skyOn && (
        <>
          <div data-ui="" onPointerDown={stop} dir="ltr" style={{ ...glass, position: "absolute", left: "calc(8px + " + safeLeft + ")", top: "calc(" + (land ? 62 : 92) + "px + " + safeTop + ")", padding: "6px 8px 6px 12px", display: "flex", alignItems: "center", gap: 8, pointerEvents: "auto", borderRadius: 16, maxWidth: "calc(100% - 16px)" }}>
            <div dir={rtl ? "rtl" : "ltr"} style={{ minWidth: 0 }}>
              <div data-sky-readout="" dir="ltr" style={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }} />
              <div style={{ fontSize: 11, color: "rgba(214,223,250,0.7)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {(skySensor === "sensor" ? t("followingPhone") : t("dragToLook")) + " · " + (skyLocStatus === "gps" ? t("yourLocation") : skyLocStatus === "locating" ? t("locating") : t("location")) + " " + sim.current.sky.lat.toFixed(2) + "°, " + sim.current.sky.lon.toFixed(2) + "°"}
              </div>
            </div>
            <button
              style={{ ...iconBtn(constellationsOn, 40), ...(constellationsOn ? { color: ACCENT } : {}) }}
              aria-label={t("constellations")}
              aria-pressed={constellationsOn}
              title={t("constellations")}
              onClick={() => setConstellationsOn((c: boolean) => { try { localStorage.setItem("ssl_constellations", c ? "0" : "1"); } catch { /* ignore */ } return !c; })}
            >{I(<><path d="M5 15.5 9.5 6.5 14 12 19 5" /><circle cx="5" cy="15.5" r="1.7" fill="currentColor" /><circle cx="9.5" cy="6.5" r="1.7" fill="currentColor" /><circle cx="14" cy="12" r="1.7" fill="currentColor" /><circle cx="19" cy="5" r="1.7" fill="currentColor" /><path d="M14 12 17.5 18" /><circle cx="17.5" cy="18" r="1.4" fill="currentColor" /></>, 20)}</button>
            <button style={iconBtn(skyLocOpen, 40)} aria-label={t("changeLocation")} title={t("location")} onClick={() => setSkyLocOpen((o: boolean) => !o)}>{I(<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></>, 20)}</button>
            <button style={{ ...chip(true), minHeight: 40 }} onClick={exitSky} aria-label={t("exitSkyView")}>{t("exit")}</button>
          </div>
          {skyLocOpen && (
            <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", zIndex: 35, background: "rgba(9,13,30,0.94)", left: "calc(8px + " + safeLeft + ")", top: "calc(" + (land ? 124 : 156) + "px + " + safeTop + ")", width: "min(340px, calc(100% - 16px))", padding: 14, pointerEvents: "auto", fontSize: 13.5 }}>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{t("observerLocation")}</div>
              <div style={{ color: "rgba(214,223,250,0.72)", marginBottom: 8, lineHeight: 1.4 }}>
                {skyLocStatus === "denied" ? t("locDenied") : skyLocStatus === "gps" ? t("locGps") : t("locEnter")}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ flex: 1, fontSize: 12, color: "rgba(214,223,250,0.7)" }}>{t("latitude")}
                  <input value={latText} onChange={(e: ChangeEvent<HTMLInputElement>) => setLatText(e.target.value)} inputMode="decimal" aria-label={t("latitude")} style={{ width: "100%", boxSizing: "border-box", height: 44, marginTop: 4, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 12, color: "#eef1fa", padding: "0 10px", fontSize: 16, fontFamily: FONT }} />
                </label>
                <label style={{ flex: 1, fontSize: 12, color: "rgba(214,223,250,0.7)" }}>{t("longitude")}
                  <input value={lonText} onChange={(e: ChangeEvent<HTMLInputElement>) => setLonText(e.target.value)} inputMode="decimal" aria-label={t("longitude")} style={{ width: "100%", boxSizing: "border-box", height: 44, marginTop: 4, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 12, color: "#eef1fa", padding: "0 10px", fontSize: 16, fontFamily: FONT }} />
                </label>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button style={{ ...chip(true), flex: 1 }} onClick={applyManualLocation}>{t("useCoords")}</button>
                <button style={chip(false)} onClick={() => { setLatText("31.77"); setLonText("35.21"); }}>{t("jerusalem")}</button>
                <button style={chip(false)} onClick={requestLocation}>{t("useMyLocation")}</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bottom dock: time controls */}
      <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", left: "calc(8px + " + safeLeft + ")", right: land && selected ? "calc(min(380px, 46%) + 16px + " + safeRight + ")" : "calc(8px + " + safeRight + ")", bottom: "calc(8px + " + safeBottom + ")", padding: land ? "4px 8px" : "6px 10px", display: "flex", flexDirection: land ? "row" : "column", alignItems: "center", gap: land ? 8 : 2, pointerEvents: "auto", borderRadius: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, width: land ? "auto" : "100%" }}>
          <button style={iconBtn(!playing)} aria-label={playing ? t("pause") : t("play")} onClick={() => setPlaying((p: boolean) => !p)}>{playing ? icons.pause : icons.play}</button>
          <button style={iconBtn(reverse)} aria-label={t("reverseTime")} title={t("reverseTime")} onClick={() => setReverse((r: boolean) => !r)}>{icons.reverse}</button>
          {!land && <div style={{ flex: 1, textAlign: "center", fontSize: 13, color: "rgba(226,233,255,0.9)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{speedText(speedIdx)}{reverse ? " ◀" : ""}</div>}
          <button style={{ ...chip(false), minWidth: 60 }} onClick={goNow}>{t("now")}</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, width: land ? "auto" : "100%", flex: land ? 1 : undefined, minWidth: 0 }}>
          <button style={iconBtn(false, 40)} aria-label={t("slower")} onClick={() => setSpeedIdx((i: number) => Math.max(0, i - 1))}>{icons.minus}</button>
          <input type="range" min={0} max={SPEEDS.length - 1} step={1} value={speedIdx} aria-label={t("timeSpeed")} onChange={(e: ChangeEvent<HTMLInputElement>) => setSpeedIdx(Number(e.target.value))} style={{ flex: 1, minWidth: 60, width: land ? 150 : undefined }} />
          <button style={iconBtn(false, 40)} aria-label={t("faster")} onClick={() => setSpeedIdx((i: number) => Math.min(SPEEDS.length - 1, i + 1))}>{icons.plus}</button>
          {land && <div style={{ fontSize: 12.5, minWidth: 70, textAlign: "center", color: "rgba(226,233,255,0.9)", whiteSpace: "nowrap" }}>{speedText(speedIdx)}{reverse ? " ◀" : ""}</div>}
        </div>
        {!land && (
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%", padding: "0 4px", fontSize: 10.5, color: "rgba(210,220,250,0.55)" }}>
            {SPEEDS.map((sp, i) => <span key={sp.label} onClick={() => setSpeedIdx(i)} style={{ color: i === speedIdx ? ACCENT : undefined, padding: "2px 2px", cursor: "pointer" }}>{speedLabel(i)}</span>)}
          </div>
        )}
      </div>

      {/* Object info bottom sheet */}
      {selected && selInfo && (() => {
        const portraitStyle: CSSProperties = { left: "calc(6px + " + safeLeft + ")", right: "calc(6px + " + safeRight + ")", bottom: 0, height: sheetPortraitH(sheetSnap), borderRadius: "22px 22px 0 0", transform: "translateY(" + Math.max(0, sheetDrag) + "px)", paddingBottom: "calc(10px + " + safeBottom + ")" };
        const landStyle: CSSProperties = { top: "calc(66px + " + safeTop + ")", right: "calc(8px + " + safeRight + ")", bottom: "calc(8px + " + safeBottom + ")", width: "min(380px, 46%)", borderRadius: 20, transform: "translateX(" + Math.max(0, sheetDrag) + "px)", paddingBottom: 10 };
        const collapsed = !land && sheetSnap === "peek";
        return (
          <div ref={infoRef} data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", ...(land ? landStyle : portraitStyle), display: "flex", flexDirection: "column", pointerEvents: "auto", overflow: "hidden", transition: sheetDrag ? "none" : "height .22s ease, transform .2s ease", zIndex: 20, background: "rgba(9,13,30,0.86)" }}>
            <div onPointerDown={onSheetDown} onPointerMove={onSheetMove} onPointerUp={onSheetUp} onPointerCancel={onSheetUp} style={{ touchAction: "none", cursor: "grab", padding: "8px 14px 6px", flex: "0 0 auto" }}>
              {!land && <div style={{ width: 40, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.32)", margin: "0 auto 8px" }} />}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 14, height: 14, borderRadius: 7, background: selColor, display: "inline-block", flex: "0 0 auto", boxShadow: "0 0 10px " + selColor }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 19, fontWeight: 650 as unknown as number, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selName}</div>
                  <div style={{ fontSize: 12.5, color: "rgba(222,230,255,0.65)" }}>{selInfo.type}</div>
                </div>
                <button style={iconBtn(false, 44)} aria-label={t("closeDetails")} onPointerDown={(e) => e.stopPropagation()} onClick={() => selectBody(null)}>{icons.close}</button>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button style={{ ...chip(following), flex: 1 }} onPointerDown={(e) => e.stopPropagation()} onClick={toggleFollow} aria-pressed={following}>{icons.follow}{following ? t("following") : t("follow")}</button>
                <button style={{ ...chip(false), flex: 1 }} onPointerDown={(e) => e.stopPropagation()} onClick={refocus}>{icons.focus}{t("focus")}</button>
              </div>
            </div>
            {!collapsed && (
              <div className="ssl-scroll" style={{ overflowY: "auto", padding: "4px 16px 8px", flex: 1, WebkitOverflowScrolling: "touch" }}>
                <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 14, rowGap: 6 }}>
                  <Row k={selected === "sun" ? t("earthSun") : t("fromSun")} id={selected === "sun" ? "earth" : "sun"}>{""}</Row>
                  {selected !== "sun" && <Row k={t("fromEarth")} id="earth">{""}</Row>}
                  {selInfo.period && <Row k={t("orbitalPeriod")}>{selInfo.period}</Row>}
                  {selInfo.radiusKm && <Row k={t("radius")}>{numLoc(Math.round(selInfo.radiusKm), lang) + " " + t("km")}</Row>}
                </div>
                {(land || sheetSnap !== "peek") && <div style={{ marginTop: 10, color: "rgba(232,237,255,0.9)", lineHeight: 1.45, fontSize: 14.5 }}>{selFact}</div>}
                {selInfo.note && (land || sheetSnap === "full") && <div style={{ marginTop: 8, fontSize: 12, color: "rgba(214,223,250,0.6)", lineHeight: 1.4 }}>{selInfo.note}</div>}
              </div>
            )}
          </div>
        );
      })()}

      {/* Search & browse */}
      {jumpOpen && (
        <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", zIndex: 30, background: "rgba(9,13,30,0.92)", pointerEvents: "auto", display: "flex", flexDirection: "column",
          top: "calc(8px + " + safeTop + ")", bottom: "calc(8px + " + safeBottom + ")",
          ...(land ? { right: "calc(8px + " + safeRight + ")", width: "min(420px, 60%)" } : { left: "calc(8px + " + safeLeft + ")", right: "calc(8px + " + safeRight + ")" }) }}>
          <div style={{ display: "flex", gap: 8, padding: 10, alignItems: "center" }}>
            {browseCat && !q && <button style={iconBtn(false)} aria-label={t("backToCategories")} onClick={() => setBrowseCat(null)}>{icons.back}</button>}
            <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center" }}>
              <span style={{ position: "absolute", left: 12, color: "rgba(222,230,255,0.6)", display: "flex" }}>{icons.search}</span>
              <input type="search" autoFocus value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && suggestions.length) { jumpTo(suggestions[0].key); } if (e.key === "Escape") setJumpOpen(false); }}
                placeholder={t("searchPlaceholder")} aria-label={t("search")}
                style={{ width: "100%", boxSizing: "border-box", height: 46, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 14, color: "#eef1fa", padding: "0 12px 0 42px", fontSize: 16, fontFamily: FONT, outline: "none" }} />
            </div>
            <button style={iconBtn(false)} aria-label={t("closeSearch")} onClick={() => { setJumpOpen(false); setQuery(""); }}>{icons.close}</button>
          </div>
          <div className="ssl-scroll" style={{ overflowY: "auto", flex: 1, padding: "0 8px 10px", WebkitOverflowScrolling: "touch" }}>
            {q ? (
              suggestions.length ? suggestions.map((it) => (
                <button key={it.key} onClick={() => { jumpTo(it.key); setQuery(""); }} style={{ ...chip(selected === it.key), width: "100%", justifyContent: "space-between", minHeight: 50, borderRadius: 12, marginBottom: 4, background: selected === it.key ? "rgba(255,211,90,0.18)" : "rgba(255,255,255,0.04)" }}>
                  <span style={{ fontSize: 15 }}>{it.name}</span><span style={{ fontSize: 12, color: "rgba(214,223,250,0.6)", fontWeight: 400 }}>{it.group}</span>
                </button>
              )) : <div style={{ padding: 16, color: "rgba(214,223,250,0.7)" }}>{t("noMatches", { q: query })}</div>
            ) : browseCat ? (
              <>
                <div style={{ padding: "4px 8px 8px", fontSize: 13, color: "rgba(214,223,250,0.7)" }}>{(browseCats.find((c) => c.id === browseCat) || { label: "" }).label}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 6 }}>
                  {(browseCats.find((c) => c.id === browseCat)?.keys || []).map((k) => {
                    const it = itemOf(k);
                    return <button key={k} onClick={() => jumpTo(k)} style={{ ...chip(selected === k), justifyContent: "flex-start", minHeight: 48, borderRadius: 12 }}>{it.name}</button>;
                  })}
                </div>
              </>
            ) : (
              <>
                <div style={{ padding: "2px 8px 8px", fontSize: 13, color: "rgba(214,223,250,0.7)" }}>{t("browseByCategory")}</div>
                {browseCats.map((c) => (
                  <button key={c.id} onClick={() => setBrowseCat(c.id)} style={{ ...chip(false), width: "100%", justifyContent: "space-between", minHeight: 52, borderRadius: 12, marginBottom: 6 }}>
                    <span style={{ fontSize: 15 }}>{c.label}</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, color: "rgba(214,223,250,0.6)", fontWeight: 400, fontSize: 13 }}>{c.keys.length}{icons.chev}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* Display options: objects, labels, view */}
      {layersOpen && (
        <div data-ui="" onPointerDown={stop} className="ssl-scroll" style={{ ...glass, position: "absolute", zIndex: 30, background: "rgba(9,13,30,0.92)", pointerEvents: "auto", overflowY: "auto", padding: 14,
          top: "calc(66px + " + safeTop + ")", maxHeight: "calc(100% - 150px - " + safeTop + " - " + safeBottom + ")",
          ...(land ? { right: "calc(8px + " + safeRight + ")", width: "min(440px, 64%)" } : { left: "calc(8px + " + safeLeft + ")", right: "calc(8px + " + safeRight + ")" }) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={{ fontSize: 17, fontWeight: 650 as unknown as number }}>{t("display")}</div>
            <button style={iconBtn(false)} aria-label={t("closeDisplay")} onClick={() => setLayersOpen(false)}>{icons.close}</button>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "6px 0" }}>{t("objects")}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {LAYER_LIST.map((l) => (
              <button key={l.id} style={chip(layers[l.id])} aria-pressed={layers[l.id]} onClick={() => setLayers((prev: any) => ({ ...prev, [l.id]: !prev[l.id] }))}>{(layers[l.id] ? "✓ " : "") + t(LAYER_KEY[l.id])}</button>
            ))}
            <button style={chip(showPluto)} aria-pressed={showPluto} onClick={() => setShowPluto((p: boolean) => !p)}>{(showPluto ? "✓ " : "") + nm("pluto", "Pluto")}</button>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "12px 0 6px" }}>{t("labels")}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {LABEL_CATS.map((l) => (
              <button key={l.id} style={chip(labelCats[l.id])} aria-pressed={labelCats[l.id]} onClick={() => setLabelCats((prev: any) => ({ ...prev, [l.id]: !prev[l.id] }))}>{(labelCats[l.id] ? "✓ " : "") + t(LABEL_KEY[l.id])}</button>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "12px 0 6px" }}>{t("orbitsScale")}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <button style={chip(showOrbits)} aria-pressed={showOrbits} onClick={() => setShowOrbits((o: boolean) => !o)}>{(showOrbits ? "✓ " : "") + t("orbitLines")}</button>
            <button style={chip(mode === "log")} onClick={() => applyMode("log")}>{t("compressed")}</button>
            <button style={chip(mode === "true")} onClick={() => applyMode("true")}>{t("trueScale")}</button>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "12px 0 6px" }}>{t("language")}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }} role="group" aria-label={t("language")}>
            <button style={chip(langPref === "auto")} aria-pressed={langPref === "auto"} onClick={() => chooseLang("auto")}>{(langPref === "auto" ? "✓ " : "") + t("autoLang")}</button>
            {LANGS.map((l) => (
              <button key={l} lang={l} dir={isRtl(l) ? "rtl" : "ltr"} style={chip(langPref === l)} aria-pressed={langPref === l} onClick={() => chooseLang(l)}>{(langPref === l ? "✓ " : "") + LANG_NATIVE[l]}</button>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <button style={chip(false)} onClick={() => { setLayersOpen(false); try { localStorage.removeItem("ssl_hint_seen_v11"); } catch { /* ignore */ } setHintOpen(true); }}>{t("showTips")}</button>
          </div>
        </div>
      )}

      {/* About */}
      {aboutOpen && (
        <div data-ui="" onPointerDown={stop} className="ssl-scroll" style={{ ...glass, position: "absolute", zIndex: 30, background: "rgba(9,13,30,0.94)", pointerEvents: "auto", overflowY: "auto", padding: 16, fontSize: 14, lineHeight: 1.5,
          top: "calc(66px + " + safeTop + ")", maxHeight: "calc(100% - 150px - " + safeTop + " - " + safeBottom + ")",
          ...(land ? { right: "calc(8px + " + safeRight + ")", width: "min(420px, 62%)" } : { left: "calc(8px + " + safeLeft + ")", right: "calc(8px + " + safeRight + ")" }) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 650 as unknown as number }}>Solar System Live</div>
            <button style={iconBtn(false)} aria-label={t("closeAbout")} onClick={() => setAboutOpen(false)}>{icons.close}</button>
          </div>
          <p style={{ margin: "8px 0" }}>{t("aboutIntro")}</p>
          <p style={{ margin: "8px 0" }}>{t("aboutSky")}</p>
          <p style={{ margin: "8px 0" }}><b>{t("textures")}</b> {t("aboutTextures")} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer" style={{ color: "#9fc0ff" }}>Solar System Scope</a> {t("aboutTextures2")} <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{ color: "#9fc0ff" }}>CC BY 4.0</a>. {t("aboutTextures3")}</p>
          <p style={{ margin: "8px 0", color: "rgba(222,230,255,0.8)" }}>{t("aboutData")}</p>
          <p style={{ margin: "8px 0", color: "rgba(222,230,255,0.8)" }}>{t("aboutStars")}</p>
        </div>
      )}

      {/* First-launch hint */}
      {hintOpen && (
        <div onPointerDown={stop} style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)", pointerEvents: "auto", padding: 16 }}>
          <div data-ui="" style={{ ...glass, background: "rgba(9,13,30,0.95)", maxWidth: 420, width: "100%", padding: land ? "12px 16px" : "18px 18px", maxHeight: "92%", overflowY: "auto" }}>
            <div style={{ fontSize: 19, fontWeight: 650 as unknown as number, marginBottom: 6 }}>{t("welcome")}</div>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: land ? "4px 12px" : "8px 12px", fontSize: 14.5, lineHeight: 1.35 }}>
              <span>☝️</span><span>{HINTS[lang][0]}</span>
              <span>👆</span><span>{HINTS[lang][1]}</span>
              <span>🔎</span><span>{HINTS[lang][2]}</span>
              <span>⏱️</span><span>{HINTS[lang][3]}</span>
            </div>
            <button style={{ ...chip(true), width: "100%", marginTop: 14, minHeight: 48 }} onClick={dismissHint}>{t("gotIt")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
