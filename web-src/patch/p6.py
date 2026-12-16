p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:90])
    src = src.replace(old, new)

rep("""      // Clock readout
""", r'''      // ---------- Sky View overlay: horizon, alt/az grid, compass points, readout ----------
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
        // ground shading: tint everything below the horizon slightly
        const below = s.sky.alt < 0;
        if (below) { octx.fillStyle = "rgba(40,30,20,0.10)"; octx.fillRect(0, 0, W, H); }
        // alt/az grid
        for (const alt of [-60, -30, 30, 60]) curve((t) => altAzDir(alt * D2R, t * Math.PI * 2), 180, "rgba(140,170,230,0.16)", 1, [3, 5]);
        for (let az = 0; az < 360; az += 30) curve((t) => altAzDir((-90 + 180 * t) * D2R, az * D2R), 90, "rgba(140,170,230,0.13)", 1, [3, 5]);
        // horizon
        curve((t) => altAzDir(0, t * Math.PI * 2), 360, "rgba(150,230,170,0.75)", 1.8);
        // compass labels along the horizon
        const compass: [string, number][] = [["N", 0], ["NE", 45], ["E", 90], ["SE", 135], ["S", 180], ["SW", 225], ["W", 270], ["NW", 315]];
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
        };
        const rd = wrap ? wrap.querySelector("[data-sky-readout]") : null;
        if (rd) {
          const az = s.sky.heading;
          const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
          const txt = "Alt " + (s.sky.alt >= 0 ? "+" : "") + s.sky.alt.toFixed(1) + "°  ·  Az " + az.toFixed(1) + "° " + dirs[Math.round(az / 45) % 8];
          if (rd.textContent !== txt) rd.textContent = txt;
        }
      }

      // Clock readout
''')

# input handling in sky mode
rep("""    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);""",
"""    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      if (s.sky.on) {
        const p = local(e);
        pointers.set(e.pointerId, { x: p.x, y: p.y, button: e.button });
        if (pointers.size === 1) { downPos = p; moved = 0; multi = false; }
        return;
      }""")
rep("""    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;""",
"""    const onMove = (e: PointerEvent) => {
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
      }""")
rep("""    const onUp = (e: PointerEvent) => {
      const p = local(e);""",
"""    const onUp = (e: PointerEvent) => {
      const p = local(e);
      if (s.sky.on) {
        if (pointers.size === 1 && !multi && downPos && moved < 7 && e.type === "pointerup") {
          const hit = pick(p);
          if (hit) selectBody(hit.key); else if (selectedRef.current) selectBody(null);
        }
        pointers.delete(e.pointerId);
        if (pointers.size === 0) downPos = null;
        return;
      }""")
open(p, "w").write(src)
print("ok")
