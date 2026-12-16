p='app.tsx'
s=open(p).read()
start = s.index("function moonGeo(jd: number): V3 {")
end = s.index("\n}\n", start) + 3
new = r'''function moonGeo(jd: number): V3 {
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
'''
s = s[:start] + new + s[end:]
open(p,'w').write(s)
print("ok")
