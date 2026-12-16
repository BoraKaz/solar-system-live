p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:80])
    src = src.replace(old, new)

rep("""  const resetView = () => {
    const s = sim.current;
    s.follow = null;
    s.fly = null;
    s.cam.target = [0, 0, 0];
    s.cam.yaw = -0.6;
    s.cam.pitch = 0.95;
    const c = canvasRef.current;
    s.cam.dist = defaultDist(s.mode, c ? c.clientWidth : 800, c ? c.clientHeight : 600);
    setSelected(null);
  };""",
"""  const resetView = () => {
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
  };""")

rep("""    if (key === null) { s.follow = null; s.fly = null; return; }
    s.follow = key;""",
"""    if (key === null) { s.follow = null; s.fly = null; s.uiSel = null; setFollowing(false); return; }
    s.follow = key;
    s.tracking = true;
    s.uiSel = key;
    setFollowing(true);""")

rep("""  const [glFail, setGlFail] = useState(false);
""",
"""  const [glFail, setGlFail] = useState(false);
  const [following, setFollowing] = useState(false);
  const [labelCats, setLabelCats] = useState<Record<LabelCat, boolean>>(defaultLabels());
  const [showOrbits, setShowOrbits] = useState(true);
  const [sheetSnap, setSheetSnap] = useState<"peek" | "half" | "full">("half");
  const [sheetDrag, setSheetDrag] = useState(0);
  const [browseCat, setBrowseCat] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [land, setLand] = useState(false);
  const sheetDragRef = useRef<{ y0: number; x0: number; t0: number; moved: boolean } | null>(null);
""")
rep("""  useEffect(() => { sim.current.layers = layers; }, [layers]);
""",
"""  useEffect(() => { sim.current.layers = layers; }, [layers]);
  useEffect(() => { sim.current.labels = labelCats; }, [labelCats]);
  useEffect(() => { sim.current.showOrbits = showOrbits; }, [showOrbits]);
  useEffect(() => { if (selected) setSheetSnap("half"); }, [selected]);
  useEffect(() => {
    const onResize = () => setLand(window.innerWidth > window.innerHeight && window.innerHeight < 560);
    onResize();
    window.addEventListener("resize", onResize);
    try { if (!localStorage.getItem("ssl_hint_seen_v11")) setHintOpen(true); } catch { setHintOpen(true); }
    const id = window.setInterval(() => {
      const s = sim.current;
      const f = !!(s.follow && s.tracking && s.follow === s.uiSel);
      setFollowing((prev) => (prev === f ? prev : f));
    }, 250);
    return () => { window.removeEventListener("resize", onResize); window.clearInterval(id); };
  }, []);
  const dismissHint = () => {
    setHintOpen(false);
    try { localStorage.setItem("ssl_hint_seen_v11", "1"); } catch { /* ignore */ }
  };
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
""")
open(p, "w").write(src)
print("ok")
