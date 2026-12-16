p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:80])
    src = src.replace(old, new)

# camera: reset animation + tracking
rep("""      if (s.follow) {
        const goal = sceneOf(s.follow, P.helio, P.moonGeo);""",
"""      if (s.anim && !s.follow) {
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
        const goal = sceneOf(s.follow, P.helio, P.moonGeo);""")
rep("""          if (u >= 1) s.fly = null;
        } else s.cam.target = goal;
      } else s.fly = null;""",
"""          if (u >= 1) s.fly = null;
        } else if (s.tracking) s.cam.target = goal;
      } else s.fly = null;""")

# orbits toggle
rep("""      // ---------- Orbit lines ----------
""", """      // ---------- Orbit lines ----------
      if (s.showOrbits) {
""")
# close before point layers
i = src.index("      // ---------- Point layers ----------")
src = src[:i] + "      }\n\n" + src[i:]

# clock: structured parts
rep("""        const txt = fmtClock.format(d) + "  ·  " + fmtUtc.format(d) + " UTC" + (yr < 1800 || yr > 2050 ? "  ·  outside 1800–2050, positions less reliable" : "");
        if (txt !== lastClock.text) { clockRef.current.textContent = txt; lastClock.text = txt; }""",
"""        const txt = fmtClock.format(d) + "  ·  " + fmtUtc.format(d) + " UTC" + (yr < 1800 || yr > 2050 ? "  ·  outside 1800–2050, positions less reliable" : "");
        if (txt !== lastClock.text) {
          clockRef.current.textContent = txt;
          lastClock.text = txt;
          const root = wrap;
          if (root) {
            const a = root.querySelector("[data-clock-date]");
            const bEl = root.querySelector("[data-clock-time]");
            const c = root.querySelector("[data-clock-utc]");
            const wEl = root.querySelector("[data-clock-warn]") as HTMLElement | null;
            if (a) a.textContent = fmtDate2.format(d);
            if (bEl) bEl.textContent = fmtTime2.format(d);
            if (c) c.textContent = fmtUtc.format(d) + " UTC";
            if (wEl) wEl.style.display = yr < 1800 || yr > 2050 ? "inline" : "none";
          }
        }""")
rep("""    const fmtUtc = new Intl.DateTimeFormat("en-GB",""",
"""    const fmtDate2 = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    const fmtTime2 = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short" });
    const fmtUtc = new Intl.DateTimeFormat("en-GB",""")

# zoom limits
rep("""      s.cam.dist = Math.max(0.004, Math.min(5000, s.cam.dist * factor));
      if (s.fly) { s.fly.toD = Math.max(0.004, s.fly.toD * factor); s.fly.fromD = Math.max(0.004, s.fly.fromD * factor); }""",
"""      const lo = 0.006, hi = s.mode === "true" ? 900 : 160;
      const cl = (v: number) => Math.max(lo, Math.min(hi, v));
      s.cam.dist = cl(s.cam.dist * factor);
      if (s.fly) { s.fly.toD = cl(s.fly.toD * factor); s.fly.fromD = cl(s.fly.fromD * factor); }
      if (s.anim) { s.anim.tD = cl(s.anim.tD * factor); s.anim.fD = cl(s.anim.fD * factor); }""")

# user interaction cancels reset animation
rep("""    const orbitBy = (dx: number, dy: number) => {
""", """    const orbitBy = (dx: number, dy: number) => {
      s.anim = null;
""")
rep("""    const panBy = (dx: number, dy: number) => {
""", """    const panBy = (dx: number, dy: number) => {
      s.anim = null;
""")

# tap / double tap
rep("""    const onUp = (e: PointerEvent) => {
      const p = local(e);
      if (pointers.size === 1 && !multi && downPos && moved < 7 && e.type === "pointerup") {
        const hit = pick(p);
        selectBody(hit ? hit.key : null);
      }""",
"""    let lastTapT = 0;
    let lastTapP: { x: number; y: number } | null = null;
    let tapTimer = 0;
    const onUp = (e: PointerEvent) => {
      const p = local(e);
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
      }""")
open(p, "w").write(src)
print("ok")
