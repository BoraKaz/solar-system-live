p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, (n, old[:90])
    src = src.replace(old, new)

rep("""  const sheetDragRef = useRef""", """  const [skyOn, setSkyOn] = useState(false);
  const [skyLocOpen, setSkyLocOpen] = useState(false);
  const [skyLocStatus, setSkyLocStatus] = useState<"default" | "locating" | "gps" | "manual" | "denied">("default");
  const [latText, setLatText] = useState("31.77");
  const [lonText, setLonText] = useState("35.21");
  const [skySensor, setSkySensor] = useState<"waiting" | "sensor" | "none">("waiting");
  const skyOnRef = useRef(false);
  skyOnRef.current = skyOn;
  const sheetDragRef = useRef""")

rep("""  const toggleFollow = () => {""", """  const requestLocation = () => {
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
      () => { setSkyLocStatus((st) => (st === "gps" || st === "manual" ? st : "denied")); setSkyLocOpen(true); },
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
      setSkySensor((prev) => (prev === "sensor" ? prev : "sensor"));
    };
    const onAbs = (e: Event) => handle(e as DeviceOrientationEvent, true);
    const onRel = (e: Event) => handle(e as DeviceOrientationEvent, !!(e as DeviceOrientationEvent).absolute);
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener, true);
    window.addEventListener("deviceorientation", onRel as EventListener, true);
    const timer = window.setTimeout(() => { if (!s.sky.sensorSeen) setSkySensor((prev) => (prev === "sensor" ? prev : "none")); }, 2500);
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

  const toggleFollow = () => {""")

# top bar button
rep("""          <button style={iconBtn(aboutOpen)} aria-label="About" title="About\"""", """          <button style={iconBtn(skyOn)} aria-label={skyOn ? "Exit Sky View" : "Sky View"} title="Sky View" onClick={() => (skyOn ? exitSky() : enterSky())}>{icons.sky}</button>
          <button style={iconBtn(aboutOpen)} aria-label="About" title="About\"""")

rep("""    info: I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><path d="M12 7.6v.2" /></>),""",
"""    info: I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><path d="M12 7.6v.2" /></>),
    sky: I(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5a13 13 0 0 1 0 17a13 13 0 0 1 0-17z" /><path d="m12 6.5 1.2 3.3 3.3 1.2-3.3 1.2L12 15.5l-1.2-3.3L7.5 11l3.3-1.2z" strokeWidth={1.2} /></>),""")
open(p, "w").write(src)
print("ok")
