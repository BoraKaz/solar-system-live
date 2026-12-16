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
    close: I(<><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>),
    follow: I(<><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="8" strokeDasharray="3 3" /></>),
    focus: I(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" /></>),
    back: I(<><path d="M15 5l-7 7 7 7" /></>),
    minus: I(<path d="M5 12h14" />),
    plus: I(<><path d="M5 12h14" /><path d="M12 5v14" /></>),
    chev: I(<path d="m9 6 6 6-6 6" />, 18),
  };

  const speedText = (i: number) => (i === 0 ? "Real time" : SPEEDS[i].label.replace("/s", " / sec"));
  const statusText = (playing ? (reverse ? "Rewinding" : "Running") : "Paused") + " · " + speedText(speedIdx) + (reverse && speedIdx > 0 ? " backward" : "");

  type Cat = { id: string; label: string; keys: string[] };
  const planetName = (k: string) => (BODIES.find((b) => b.key === k) as Body).name;
  const browseCats: Cat[] = [
    { id: "planets", label: "Sun & planets", keys: ["sun", ...BODIES.filter((b) => b.key !== "pluto").map((b) => b.key), "moon"] },
    { id: "dwarfs", label: "Dwarf planets", keys: [...BODIES.filter((b) => b.key === "pluto").map((b) => b.key), ...SMALL.filter((b) => b.group === "dwarfs").map((b) => b.key)] },
    ...(["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as string[])
      .map((pk) => ({ id: "moons-" + pk, label: "Moons of " + planetName(pk), keys: SAT_MOONS.filter((m) => m.parent === pk).map((m) => m.key) }))
      .filter((c) => c.keys.length > 0),
    { id: "asteroids", label: "Asteroids", keys: SMALL.filter((b) => b.group === "asteroids").map((b) => b.key) },
    { id: "comets", label: "Comets", keys: SMALL.filter((b) => b.group === "comets").map((b) => b.key) },
    { id: "showers", label: "Meteor showers", keys: SMALL.filter((b) => b.group === "showers").map((b) => b.key) },
    { id: "craft", label: "Spacecraft", keys: CRAFT.map((c) => c.key) },
    { id: "sats", label: "Earth satellites", keys: EARTH_SATS.map((e) => e.key) },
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
    <div ref={wrapRef} className="ssl-root" style={{ position: "relative", width: "100%", height: "var(--ssl-h, 100dvh)", minHeight: 320, overflow: "hidden", background: "#02030a", fontFamily: FONT, userSelect: "none", WebkitUserSelect: "none", color: "#eef1fa" }}>
      <style>{".ssl-root button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.ssl-root input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;height:44px;margin:0}.ssl-root input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:rgba(255,255,255,0.22)}.ssl-root input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;border-radius:13px;background:#ffd35a;margin-top:-11px;border:2px solid #1a1406;box-shadow:0 1px 4px rgba(0,0,0,.5)}.ssl-root input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:rgba(255,255,255,0.22)}.ssl-root input[type=range]::-moz-range-thumb{width:24px;height:24px;border-radius:12px;background:#ffd35a;border:2px solid #1a1406}.ssl-root input[type=search]{-webkit-appearance:none}.ssl-scroll::-webkit-scrollbar{width:6px}.ssl-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px}"}</style>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, touchAction: "none", cursor: "grab", display: "block" }} />
      <canvas ref={overlayRef} style={{ position: "absolute", inset: 0, pointerEvents: "none", display: "block" }} />
      {glFail && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#eef1fa", fontSize: 14, padding: 24, textAlign: "center" }}>This view needs WebGL, which is turned off or unavailable in this browser. Try another browser or enable hardware acceleration.</div>
      )}

      {/* Top bar: date/time + actions */}
      <div style={{ position: "absolute", top: "calc(8px + " + safeTop + ")", left: "calc(8px + " + safeLeft + ")", right: "calc(8px + " + safeRight + ")", display: "flex", gap: 8, alignItems: "flex-start", justifyContent: "space-between", pointerEvents: "none" }}>
        <div data-ui="" style={{ ...glass, padding: land ? "6px 12px" : "8px 14px", pointerEvents: "auto", minWidth: 0, borderRadius: 16 }} onPointerDown={stop}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <span data-clock-time="" style={{ fontSize: land ? 17 : 20, fontWeight: 650 as unknown as number, fontVariantNumeric: "tabular-nums", letterSpacing: 0.2 }} />
            <span data-clock-date="" style={{ fontSize: 13, color: "rgba(226,233,255,0.85)" }} />
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 2, fontSize: 11.5, color: "rgba(214,223,250,0.68)", flexWrap: "wrap" }}>
            <span data-clock-utc="" style={{ fontVariantNumeric: "tabular-nums" }} />
            <span style={{ width: 3, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.4)" }} />
            <span style={{ color: playing ? (reverse ? "#9fd0ff" : "#a8f0b8") : "#ffd98a" }}>{statusText}</span>
            <span data-clock-warn="" style={{ display: "none", color: "#ffb38a" }}>outside 1800–2050, less reliable</span>
          </div>
          <div ref={clockRef} style={{ display: "none" }} />
        </div>
        <div data-ui="" style={{ ...glass, padding: 4, display: "flex", gap: 4, pointerEvents: "auto", borderRadius: 18 }} onPointerDown={stop}>
          <button style={iconBtn(jumpOpen)} aria-label="Search and browse" title="Search" onClick={() => (jumpOpen ? setJumpOpen(false) : openSearch())}>{icons.search}</button>
          <button style={iconBtn(layersOpen)} aria-label="Display options" title="Display" onClick={() => { setLayersOpen((o) => !o); setJumpOpen(false); setAboutOpen(false); }}>{icons.layers}</button>
          <button style={iconBtn(false)} aria-label="Reset view" title="Reset view" onClick={resetView}>{icons.reset}</button>
          <button style={iconBtn(aboutOpen)} aria-label="About" title="About" onClick={() => { setAboutOpen((o) => !o); setJumpOpen(false); setLayersOpen(false); }}>{icons.info}</button>
        </div>
      </div>

      {/* Bottom dock: time controls */}
      <div data-ui="" onPointerDown={stop} style={{ ...glass, position: "absolute", left: "calc(8px + " + safeLeft + ")", right: land && selected ? "calc(min(380px, 46%) + 16px + " + safeRight + ")" : "calc(8px + " + safeRight + ")", bottom: "calc(8px + " + safeBottom + ")", padding: land ? "4px 8px" : "6px 10px", display: "flex", flexDirection: land ? "row" : "column", alignItems: "center", gap: land ? 8 : 2, pointerEvents: "auto", borderRadius: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, width: land ? "auto" : "100%" }}>
          <button style={iconBtn(!playing)} aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((p) => !p)}>{playing ? icons.pause : icons.play}</button>
          <button style={iconBtn(reverse)} aria-label="Reverse time" title="Reverse time" onClick={() => setReverse((r) => !r)}>{icons.reverse}</button>
          {!land && <div style={{ flex: 1, textAlign: "center", fontSize: 13, color: "rgba(226,233,255,0.9)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{speedText(speedIdx)}{reverse ? " ◀" : ""}</div>}
          <button style={{ ...chip(false), minWidth: 60 }} onClick={goNow}>Now</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, width: land ? "auto" : "100%", flex: land ? 1 : undefined, minWidth: 0 }}>
          <button style={iconBtn(false, 40)} aria-label="Slower" onClick={() => setSpeedIdx((i) => Math.max(0, i - 1))}>{icons.minus}</button>
          <input type="range" min={0} max={SPEEDS.length - 1} step={1} value={speedIdx} aria-label="Time speed" onChange={(e: ChangeEvent<HTMLInputElement>) => setSpeedIdx(Number(e.target.value))} style={{ flex: 1, minWidth: 60, width: land ? 150 : undefined }} />
          <button style={iconBtn(false, 40)} aria-label="Faster" onClick={() => setSpeedIdx((i) => Math.min(SPEEDS.length - 1, i + 1))}>{icons.plus}</button>
          {land && <div style={{ fontSize: 12.5, minWidth: 70, textAlign: "center", color: "rgba(226,233,255,0.9)", whiteSpace: "nowrap" }}>{speedText(speedIdx)}{reverse ? " ◀" : ""}</div>}
        </div>
        {!land && (
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%", padding: "0 4px", fontSize: 10.5, color: "rgba(210,220,250,0.55)" }}>
            {SPEEDS.map((sp, i) => <span key={sp.label} onClick={() => setSpeedIdx(i)} style={{ color: i === speedIdx ? ACCENT : undefined, padding: "2px 2px", cursor: "pointer" }}>{sp.label}</span>)}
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
                <button style={iconBtn(false, 44)} aria-label="Close details" onPointerDown={(e) => e.stopPropagation()} onClick={() => selectBody(null)}>{icons.close}</button>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button style={{ ...chip(following), flex: 1 }} onPointerDown={(e) => e.stopPropagation()} onClick={toggleFollow} aria-pressed={following}>{icons.follow}{following ? "Following" : "Follow"}</button>
                <button style={{ ...chip(false), flex: 1 }} onPointerDown={(e) => e.stopPropagation()} onClick={refocus}>{icons.focus}Focus</button>
              </div>
            </div>
            {!collapsed && (
              <div className="ssl-scroll" style={{ overflowY: "auto", padding: "4px 16px 8px", flex: 1, WebkitOverflowScrolling: "touch" }}>
                <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 14, rowGap: 6 }}>
                  <Row k={selected === "sun" ? "Earth–Sun" : "From Sun"} id={selected === "sun" ? "earth" : "sun"}>{""}</Row>
                  {selected !== "sun" && <Row k="From Earth" id="earth">{""}</Row>}
                  {selInfo.period && <Row k="Orbital period">{selInfo.period}</Row>}
                  {selInfo.radiusKm && <Row k="Radius">{Math.round(selInfo.radiusKm).toLocaleString("en-US") + " km"}</Row>}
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
            {browseCat && !q && <button style={iconBtn(false)} aria-label="Back to categories" onClick={() => setBrowseCat(null)}>{icons.back}</button>}
            <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center" }}>
              <span style={{ position: "absolute", left: 12, color: "rgba(222,230,255,0.6)", display: "flex" }}>{icons.search}</span>
              <input type="search" autoFocus value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && suggestions.length) { jumpTo(suggestions[0].key); } if (e.key === "Escape") setJumpOpen(false); }}
                placeholder="Search planets, moons, comets, spacecraft…" aria-label="Search"
                style={{ width: "100%", boxSizing: "border-box", height: 46, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 14, color: "#eef1fa", padding: "0 12px 0 42px", fontSize: 16, fontFamily: FONT, outline: "none" }} />
            </div>
            <button style={iconBtn(false)} aria-label="Close search" onClick={() => { setJumpOpen(false); setQuery(""); }}>{icons.close}</button>
          </div>
          <div className="ssl-scroll" style={{ overflowY: "auto", flex: 1, padding: "0 8px 10px", WebkitOverflowScrolling: "touch" }}>
            {q ? (
              suggestions.length ? suggestions.map((it) => (
                <button key={it.key} onClick={() => { jumpTo(it.key); setQuery(""); }} style={{ ...chip(selected === it.key), width: "100%", justifyContent: "space-between", minHeight: 50, borderRadius: 12, marginBottom: 4, background: selected === it.key ? "rgba(255,211,90,0.18)" : "rgba(255,255,255,0.04)" }}>
                  <span style={{ fontSize: 15 }}>{it.name}</span><span style={{ fontSize: 12, color: "rgba(214,223,250,0.6)", fontWeight: 400 }}>{it.group}</span>
                </button>
              )) : <div style={{ padding: 16, color: "rgba(214,223,250,0.7)" }}>No matches for “{query}”.</div>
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
                <div style={{ padding: "2px 8px 8px", fontSize: 13, color: "rgba(214,223,250,0.7)" }}>Browse by category</div>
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
            <div style={{ fontSize: 17, fontWeight: 650 as unknown as number }}>Display</div>
            <button style={iconBtn(false)} aria-label="Close display options" onClick={() => setLayersOpen(false)}>{icons.close}</button>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "6px 0" }}>Objects</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {LAYER_LIST.map((l) => (
              <button key={l.id} style={chip(layers[l.id])} aria-pressed={layers[l.id]} onClick={() => setLayers((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}>{(layers[l.id] ? "✓ " : "") + l.label}</button>
            ))}
            <button style={chip(showPluto)} aria-pressed={showPluto} onClick={() => setShowPluto((p) => !p)}>{(showPluto ? "✓ " : "") + "Pluto"}</button>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "12px 0 6px" }}>Labels</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {LABEL_CATS.map((l) => (
              <button key={l.id} style={chip(labelCats[l.id])} aria-pressed={labelCats[l.id]} onClick={() => setLabelCats((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}>{(labelCats[l.id] ? "✓ " : "") + l.label}</button>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(214,223,250,0.65)", margin: "12px 0 6px" }}>Orbits & scale</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <button style={chip(showOrbits)} aria-pressed={showOrbits} onClick={() => setShowOrbits((o) => !o)}>{(showOrbits ? "✓ " : "") + "Orbit lines"}</button>
            <button style={chip(mode === "log")} onClick={() => applyMode("log")}>Compressed distances</button>
            <button style={chip(mode === "true")} onClick={() => applyMode("true")}>True scale</button>
          </div>
          <div style={{ marginTop: 12 }}>
            <button style={chip(false)} onClick={() => { setLayersOpen(false); try { localStorage.removeItem("ssl_hint_seen_v11"); } catch { /* ignore */ } setHintOpen(true); }}>Show tips again</button>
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
            <button style={iconBtn(false)} aria-label="Close about" onClick={() => setAboutOpen(false)}>{icons.close}</button>
          </div>
          <p style={{ margin: "8px 0" }}>A real-time 3D view of the solar system: planets, moons, asteroids, comets and spacecraft.</p>
          <p style={{ margin: "8px 0" }}><b>Textures:</b> planet and moon surface maps by <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer" style={{ color: "#9fc0ff" }}>Solar System Scope</a> (solarsystemscope.com), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{ color: "#9fc0ff" }}>CC BY 4.0</a>. Maps were downscaled for this app.</p>
          <p style={{ margin: "8px 0", color: "rgba(222,230,255,0.8)" }}>Planet positions use JPL approximate Keplerian elements. Earth satellites such as the ISS follow representative orbits, not live tracking.</p>
        </div>
      )}

      {/* First-launch hint */}
      {hintOpen && (
        <div onPointerDown={stop} style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)", pointerEvents: "auto", padding: 16 }}>
          <div data-ui="" style={{ ...glass, background: "rgba(9,13,30,0.95)", maxWidth: 420, width: "100%", padding: land ? "12px 16px" : "18px 18px", maxHeight: "92%", overflowY: "auto" }}>
            <div style={{ fontSize: 19, fontWeight: 650 as unknown as number, marginBottom: 6 }}>Welcome to Solar System Live</div>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: land ? "4px 12px" : "8px 12px", fontSize: 14.5, lineHeight: 1.35 }}>
              <span>☝️</span><span><b>Drag</b> to orbit, <b>pinch</b> to zoom.</span>
              <span>👆</span><span><b>Tap</b> any object to fly to it and see details. <b>Double-tap</b> empty space to zoom in.</span>
              <span>🔎</span><span>Use <b>Search</b> to find or browse objects, and <b>Display</b> to toggle objects, labels and orbits.</span>
              <span>⏱️</span><span>Control time at the bottom: play, pause, speed and <b>Now</b>.</span>
            </div>
            <button style={{ ...chip(true), width: "100%", marginTop: 14, minHeight: 48 }} onClick={dismissHint}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}
