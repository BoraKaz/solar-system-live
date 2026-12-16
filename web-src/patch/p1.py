import re
p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()

def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:80])
    src = src.replace(old, new)

rep('type ChangeEvent, type KeyboardEvent } from "grok/canvas";',
    'type ChangeEvent, type KeyboardEvent, type ReactNode } from "grok/canvas";')

rep("""  fly: { start: number; dur: number; fromT: V3; fromD: number; toD: number; fromYaw: number; fromPitch: number; toYaw: number | null; toPitch: number } | null;
}""",
"""  fly: { start: number; dur: number; fromT: V3; fromD: number; toD: number; fromYaw: number; fromPitch: number; toYaw: number | null; toPitch: number } | null;
  labels: Record<LabelCat, boolean>;
  showOrbits: boolean;
  labelAlpha: Record<string, number>;
  labelLast: number;
  tracking: boolean;
  anim: { start: number; dur: number; fT: V3; tT: V3; fD: number; tD: number; fY: number; tY: number; fP: number; tP: number } | null;
  uiSel: string | null;
}""")

rep("""function defaultLayers()""", """type LabelCat = "planets" | "moons" | "dwarfs" | "small" | "craft";
const LABEL_CATS: { id: LabelCat; label: string }[] = [
  { id: "planets", label: "Planets & Sun" },
  { id: "moons", label: "Moons" },
  { id: "dwarfs", label: "Dwarf planets" },
  { id: "small", label: "Asteroids & comets" },
  { id: "craft", label: "Spacecraft" },
];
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

function defaultLayers()""")

rep("""    fly: null,
  });""", """    fly: null,
    labels: defaultLabels(),
    showOrbits: true,
    labelAlpha: {},
    labelLast: 0,
    tracking: true,
    anim: null,
    uiSel: null,
  });""")

old_start = src.index("      labs.sort((a, c) => a.pri - c.pri);\n      octx.textBaseline = \"middle\";")
old_end = src.index("      // Clock readout")
new_labels = r'''      labs.sort((a, c) => a.pri - c.pri);
      octx.textBaseline = "middle";
      // UI rectangles that labels must not overlap (top bar, buttons, panels, sheet).
      const obstacles: { x: number; y: number; w: number; h: number }[] = [];
      if (wrap) {
        const wr = wrap.getBoundingClientRect();
        wrap.querySelectorAll("[data-ui]").forEach((el) => {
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

'''
src = src[:old_start] + new_labels + src[old_end:]
open(p, "w").write(src)
print("ok")
