p = "/workspace/solarsys-android/web-src/app.tsx"
src = open(p).read()
old = """      {/* Bottom dock: time controls */}"""
assert src.count(old) == 1
new = r'''      {/* Sky View HUD */}
      {skyOn && (
        <>
          <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", left: "calc(8px + " + safeLeft + ")", top: "calc(" + (land ? 62 : 92) + "px + " + safeTop + ")", padding: "6px 8px 6px 12px", display: "flex", alignItems: "center", gap: 8, pointerEvents: "auto", borderRadius: 16, maxWidth: "calc(100% - 16px)" }}>
            <div style={{ minWidth: 0 }}>
              <div data-sky-readout="" style={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }} />
              <div style={{ fontSize: 11, color: "rgba(214,223,250,0.7)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {(skySensor === "sensor" ? "Following phone direction" : "Drag to look") + " · " + (skyLocStatus === "gps" ? "Your location" : skyLocStatus === "locating" ? "Locating…" : "Location") + " " + sim.current.sky.lat.toFixed(2) + "°, " + sim.current.sky.lon.toFixed(2) + "°"}
              </div>
            </div>
            <button style={iconBtn(skyLocOpen, 40)} aria-label="Change location" title="Location" onClick={() => setSkyLocOpen((o: boolean) => !o)}>{I(<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></>, 20)}</button>
            <button style={{ ...chip(true), minHeight: 40 }} onClick={exitSky} aria-label="Exit Sky View">Exit</button>
          </div>
          {skyLocOpen && (
            <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", zIndex: 35, background: "rgba(9,13,30,0.94)", left: "calc(8px + " + safeLeft + ")", top: "calc(" + (land ? 124 : 156) + "px + " + safeTop + ")", width: "min(340px, calc(100% - 16px))", padding: 14, pointerEvents: "auto", fontSize: 13.5 }}>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Observer location</div>
              <div style={{ color: "rgba(214,223,250,0.72)", marginBottom: 8, lineHeight: 1.4 }}>
                {skyLocStatus === "denied" ? "Location isn't available or was denied. Enter your coordinates (defaults to Jerusalem)." : skyLocStatus === "gps" ? "Using your device location." : "Enter latitude and longitude in degrees (north and east positive)."}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ flex: 1, fontSize: 12, color: "rgba(214,223,250,0.7)" }}>Latitude
                  <input value={latText} onChange={(e: ChangeEvent<HTMLInputElement>) => setLatText(e.target.value)} inputMode="decimal" aria-label="Latitude" style={{ width: "100%", boxSizing: "border-box", height: 44, marginTop: 4, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 12, color: "#eef1fa", padding: "0 10px", fontSize: 16, fontFamily: FONT }} />
                </label>
                <label style={{ flex: 1, fontSize: 12, color: "rgba(214,223,250,0.7)" }}>Longitude
                  <input value={lonText} onChange={(e: ChangeEvent<HTMLInputElement>) => setLonText(e.target.value)} inputMode="decimal" aria-label="Longitude" style={{ width: "100%", boxSizing: "border-box", height: 44, marginTop: 4, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 12, color: "#eef1fa", padding: "0 10px", fontSize: 16, fontFamily: FONT }} />
                </label>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button style={{ ...chip(true), flex: 1 }} onClick={applyManualLocation}>Use these coordinates</button>
                <button style={chip(false)} onClick={() => { setLatText("31.77"); setLonText("35.21"); }}>Jerusalem</button>
                <button style={chip(false)} onClick={requestLocation}>Use my location</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bottom dock: time controls */}'''
src = src.replace(old, new)
open(p, "w").write(src)
print("ok")
