p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:90])
    src = src.replace(old, new)

rep("""      const sunR = Math.max(PLANET_R.sun, 9 * sunDist / b.f);""",
"""      const sunR = s.sky.on ? Math.max(695700 / AU_KM, 11 * sunDist / b.f) : Math.max(PLANET_R.sun, 9 * sunDist / b.f);""")
rep("""      gl.uniform1f(glowProg.u("uSize"), Math.max(sunR * 7, 70 * sunDist / b.f));""",
"""      gl.uniform1f(glowProg.u("uSize"), s.sky.on ? sunR * 5 : Math.max(sunR * 7, 70 * sunDist / b.f));""")

rep("""      }

      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
""", """      }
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
""")
open(p, "w").write(src)
print("ok")
