p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:90])
    src = src.replace(old, new)

rep("""  uiSel: string | null;
}""", """  uiSel: string | null;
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
}""")

rep("""    uiSel: null,
  });""", """    uiSel: null,
    savedMode: null,
    sky: { on: false, lat: 31.77, lon: 35.21, mode: "drag", q: null, qTarget: null, dragAz: 180, dragAlt: 25, heading: 180, alt: 25, sensorSeen: 0, absolute: false },
  });""")

rep("""    const earthDisp = (km: number) => PLANET_R.earth * Math.pow(Math.max(km, 1) / 6371, 0.42);""",
"""    const earthDisp = (km: number) => s.sky.on ? km / AU_KM : PLANET_R.earth * Math.pow(Math.max(km, 1) / 6371, 0.42);""")

rep("""    const basis = (): Basis => {
      const c = s.cam;""",
"""    // ---- Sky View helpers ----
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
      const q: Q4 = [
        sX * cY * cZ - cX * sY * sZ,
        cX * sY * cZ + sX * cY * sZ,
        cX * cY * sZ + sX * sY * cZ,
        cX * cY * cZ - sX * sY * sZ,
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

    const basis = (): Basis => {
      if (s.sky.on && skyFrame) {
        const k = skyFrame;
        return { eye: k.eye, fwd: k.fwd, right: k.right, up: k.up, f: k.f };
      }
      const c = s.cam;""")

rep("""    interface Basis { eye: V3; fwd: V3; right: V3; up: V3; f: number }""",
"""    interface Basis { eye: V3; fwd: V3; right: V3; up: V3; f: number }
    let skyFrame: { eye: V3; fwd: V3; right: V3; up: V3; f: number; north: V3; upv: V3; east: V3 } | null = null;""")

rep("""      const P = positions(s.simMs);
      const jd = P.jd;""",
"""      const P = positions(s.simMs);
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
      }""")

rep("""      const near = Math.max(1e-5, Math.min(0.5, s.cam.dist * 0.02));""",
"""      const near = s.sky.on ? 2e-7 : Math.max(1e-5, Math.min(0.5, s.cam.dist * 0.02));""")
open(p, "w").write(src)
print("ok")
