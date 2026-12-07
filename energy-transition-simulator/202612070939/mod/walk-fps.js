// walk-fps: first-person walk on the real terrain, inside the map's own camera.
// Eye 1.7 m above the terrain (map.queryTerrainElevation) at the walker's real lon/lat; mouse look with pointer
// lock; WASD (Shift to run) or the on-screen joystick on phones, drag to look on touch; smooth acceleration;
// the wireframe tables (satellite rows, mapped rows, built blocks) are solid: you stop at a table.
// Plain script: attaches to window.SIM { map, blocks, addBlock, removeWhere, repaint, info }. Toggle: "FPS" button or V.
// Limits (MapLibre 4): pitch tops out at 85 degrees, so the view can look to 5 degrees below the horizon, not above it.
// Build 202612070054 (dated child of 202612062324, which is unchanged): TF4's control fixes (letGo on enter, leave
// and blur; the eye eased by the clock; run hysteresis at the joystick rim; an eye floor of 1.2 m on a step up; the real
// eye height said when the map cannot come down to 1.7 m), plus GE1's: one animation loop only (leave
// then enter in one go ran two, at double speed); ground not known (terrain tile not loaded) is said, never shown as
// 0 m; Walk, Drone and Map (buttons, menu items, keys 1 to 3) leave first person first; the live numbers sit under the
// crosshair instead of rewriting #info every frame; two-finger pitch and double-tap zoom are off while walking, and
// every map handler is put back as it was found; a lost pointer capture lets the joystick go.
// Build 202612070220 (dated child of 202612070054, which is unchanged; WALK-2 with TF4 and TF7): a let-go or a cancelled
// touch is still in about 0.8 s by the clock even at one frame a second (TF4: the speed eases by the real time; it eased
// by a time capped at 0.1 s a frame, so on a slow GPU the walker crept on for up to 8 s); the eye stays at 1.7 m at every
// pitch: on a tall phone the look stops at the steepest pitch MapLibre's zoom limit allows at 1.7 m, instead of the
// camera rising to 2.1 m (TF4); leaving brings back the view walked in from, over where you walked to (TF7), instead of
// a fixed zoom 18.5 and pitch 70; designs, tables.js tables, substation fences (from outside) and pylon legs are solid
// too (GE-WALK-STUDY bug 11), and the word under the cross says which one stopped you; under the cross, the nearest
// pylon and substation with voltage, straight-line distance and direction (no names).
// Build 202612070939 (dated child of 202612070220, which is unchanged): words only. The bar's 10 m/s view is labelled
// "Glide" (its id stays walk), so the help below names it so; first person itself is unchanged.
(function () {
  'use strict';
  const EYE = 1.7, EYE_MIN = 1.2, WALK = 1.4, RUN = 6, R = 0.35;   // m, m/s (1.4 m/s: a preferred adult walking pace), m body radius
  const PMIN = 55, PMAX = 85;                                // camera pitch range, degrees from straight down
  const A = 6378137, E2 = 0.00669437999014;                  // WGS84
  const mPerDeg = lat => { const s = Math.sin(lat * Math.PI / 180), w = 1 - E2 * s * s;
    return { y: A * (1 - E2) / Math.pow(w, 1.5) * Math.PI / 180, x: A / Math.sqrt(w) * Math.cos(lat * Math.PI / 180) * Math.PI / 180 }; };

  function start(SIM) {
    const map = SIM.map, canvas = map.getCanvas();
    let on = false, lon = 0, lat = 0, yaw = 0, pitch = 82, eyeZ = null, vx = 0, vy = 0, locked = false, saved = null;
    const keys = new Set(), joy = { x: 0, y: 0, id: null }, look = { id: null, x: 0, y: 0 };

    // ---- Solid things: per block, the segments a walker cannot pass, in a 4 m spatial hash, built once per block.
    // table: table tops (satellite rows, mapped rows, built blocks, and since 202612070220 designs and tables.js tables):
    //        horizontal wire segments from 0.5 to 6 m.
    // fence: a substation's fence (202612070220): its rails and top wire, 1.0 to 2.45 m (the plinths stand inside the
    //        fence, and a busbar overhead is not a wall). It stops a walker coming in, not one going out: Drone View's
    //        "Walk here" at a substation starts inside the compound, and there is no gate in the model.
    // pylon leg: the four legs of a lattice tower (202612070220), each a footing about 1 m square at the base corners,
    //        the base by voltage class as pylons-real.js draws it (an estimate); between the legs you can walk, as under
    //        a real tower. 202612070054 let the walker through all three.
    const solids = new WeakMap(), CELL = 4, FOOT = 0.5;
    const BASE = { 400: 6.0, 275: 5.5, 132: 3.2 };          // m, base half-widths, as pylons-real.js's KV table
    const kindOf = b => b.sat || b.plant || b.built || b.designPlant || b.tables ? 'table'
      : b.substation !== undefined && b.f ? 'fence' : b.pylonsReal && b.t && b.t.u ? 'pylon leg' : null;
    function solidSegs(b, kind) {
      if (kind === 'table') return b.lines.filter(l => Math.abs(l[2] - l[5]) <= 0.3 && l[2] >= 0.5 && l[2] <= 6);
      if (kind === 'fence') return b.lines.filter(l => Math.abs(l[2] - l[5]) <= 0.3 && l[2] >= 1.0 && l[2] <= 2.45);
      const an = b.anchor || b, m = mPerDeg(an.lat), ox = (b.lon - an.lon) * m.x, oy = (b.lat - an.lat) * m.y;
      const K = window.__pylonsReal && window.__pylonsReal.KV && window.__pylonsReal.KV[b.kv];
      const B = (K && K.base) || BASE[b.kv] || 6, u = b.t.u, v = [-u[1], u[0]], out = [];
      const P = (a, l) => [ox + u[0] * a + v[0] * l, oy + u[1] * a + v[1] * l];
      for (const sa of [-1, 1]) for (const sl of [-1, 1]) {
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([da, dl]) => P(sa * B + da * FOOT, sl * B + dl * FOOT));
        for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; out.push([p[0], p[1], 0, q[0], q[1], 0]); }
      }
      return out;
    }
    function solidOf(b, kind) {
      let s = solids.get(b); if (s && s.n === b.lines.length) return s;
      const h = new Map(), segs = [];
      for (const l of solidSegs(b, kind)) {
        const k = segs.length; segs.push(l);
        const x0 = Math.floor((Math.min(l[0], l[3]) - R) / CELL), x1 = Math.floor((Math.max(l[0], l[3]) + R) / CELL);
        const y0 = Math.floor((Math.min(l[1], l[4]) - R) / CELL), y1 = Math.floor((Math.max(l[1], l[4]) + R) / CELL);
        if ((x1 - x0 + 1) * (y1 - y0 + 1) > 400) continue;
        for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const key = i + ',' + j; (h.get(key) || h.set(key, []).get(key)).push(k); }
      }
      s = { h, segs, n: b.lines.length }; solids.set(b, s); return s;
    }
    const segDist = (px, py, l) => { const dx = l[3] - l[0], dy = l[4] - l[1], q = dx * dx + dy * dy;
      const t = q ? Math.max(0, Math.min(1, ((px - l[0]) * dx + (py - l[1]) * dy) / q)) : 0;
      return Math.hypot(px - l[0] - t * dx, py - l[1] - t * dy); };
    // Inside a substation compound's box (substations.js's frame: centre, long axis, half width and depth), grown by
    // `grow` metres, in the block's own metres. A walker found inside a compound is on the way out: its fence does not
    // stop them until they are clear of it (the box grown by the body radius and half a metre); from then on, and for
    // anyone outside, it does.
    function insideCompound(b, x, y, grow) {
      const an = b.anchor || b, m = mPerDeg(an.lat), f = b.f, cx = (b.lon - an.lon) * m.x + f.cx, cy = (b.lat - an.lat) * m.y + f.cy;
      const dx = x - cx, dy = y - cy; return Math.abs(dx * f.ux + dy * f.uy) <= f.hw + grow && Math.abs(-dx * f.uy + dy * f.ux) <= f.hd + grow;
    }
    const outbound = new WeakSet();
    function leaving(b, an, m) {
      const x = (lon - an.lon) * m.x, y = (lat - an.lat) * m.y;
      if (outbound.has(b)) { if (insideCompound(b, x, y, R + 0.5)) return true; outbound.delete(b); return false; }
      if (insideCompound(b, x, y, 0)) { outbound.add(b); return true; }
      return false;
    }
    // what stops a step to (la, lo): 'table', 'fence' or 'pylon leg', or false
    function blocked(la, lo) {
      for (const b of SIM.blocks) {
        const kind = kindOf(b); if (!kind) continue;
        const an = b.anchor || b, m = mPerDeg(an.lat), x = (lo - an.lon) * m.x, y = (la - an.lat) * m.y;
        if (Math.abs(x) > 5000 || Math.abs(y) > 5000) continue;
        const s = solidOf(b, kind), c = s.h.get(Math.floor(x / CELL) + ',' + Math.floor(y / CELL)); if (!c) continue;
        if (kind === 'fence' && leaving(b, an, m)) continue;
        for (const k of c) if (segDist(x, y, s.segs[k]) < R) return kind;
      }
      return false;
    }

    // ---- Camera: MapLibre orbits a centre on the ground; put the centre ahead of the eye so the camera sits on it.
    // Absolute metres. MapLibre 4 returns queryTerrainElevation relative to the centre's elevation (transform.elevation),
    // so add that back; measured 27 Sept at the farm: camera altitude minus this ground = 1.70 m.
    // Unknown is never 0 m (TF20's patch and test, taken in here): ground() is null where the terrain does not say. Two
    // cases: no terrain at all (queryTerrainElevation answers null), and, in MapLibre 4.7.1, a terrain tile that has not
    // arrived, for which the height reads exactly 0 (Terrain.getDEMElevation). For the second, demKnown asks the pinned
    // MapLibre's own lookup (the first step of getElevationForLngLatZoom) whether the tile under the point has its DEM
    // (true or false; a failure there is false). Where those internals are absent (a stand-in map in a test, or another
    // MapLibre), it cannot tell (undefined), and TF20's rule decides: exactly 0 while the terrain source is still
    // loading is not known; any other answer is.
    function demKnown(lo, la) {
      const t = map.terrain; if (!t || !t.getTerrainData || !t._getOverscaledTileIDFromLngLatZoom || !window.maplibregl) return undefined;
      try { const id = t._getOverscaledTileIDFromLngLatZoom(new maplibregl.LngLat(lo, la), map.transform.tileZoom).tileID;
        const d = t.getTerrainData(id); return !!(d && d.tile && d.tile.dem); } catch (e) { return false; }
    }
    const sourceLoading = () => { const tr = map.getTerrain && map.getTerrain(); return !!(tr && map.isSourceLoaded && !map.isSourceLoaded(tr.source)); };
    const ground = (lo, la) => {
      const g = map.queryTerrainElevation ? map.queryTerrainElevation([lo, la]) : null; if (g == null || !isFinite(g)) return null;
      const h = g + (map.transform.elevation || 0), k = demKnown(lo, la);
      if (k === false) return null;
      if (k === undefined && h === 0 && sourceLoading()) return null;
      return h; };
    let lastG = null, groundKnown = false;   // lastG: the last height the terrain gave, for the camera only
    function place(dt) {
      const gk = ground(lon, lat); if (gk != null) lastG = gk; groundKnown = gk != null;
      const g = gk != null ? gk : lastG != null ? lastG : (map.transform.elevation || 0), want = g + EYE;   // camera only; the words say unknown
      // smooth the step over rough terrain: a quarter of the way each 1/60 s, by the clock, so the eye stays at the same
      // height on a slope at 60, 20 or uneven frames (it was a quarter per frame: 1.43 m running uphill at 20 a second)
      eyeZ = eyeZ == null ? want : eyeZ + (want - eyeZ) * (1 - Math.pow(0.75, (dt || 1 / 60) * 60));
      // never lower than 1.2 m above the ground under the eye (TF4): a step up (a kerb, a bank, a wall in a LiDAR ground)
      // lifts the eye to 1.2 m at once, then it eases to 1.7 m, instead of dipping into the bank (0.2 m at 60 frames)
      if (eyeZ < g + EYE_MIN) eyeZ = g + EYE_MIN;
      const p = pitch * Math.PI / 180, b = yaw * Math.PI / 180, m = mPerDeg(lat);
      let d = EYE / Math.cos(p), cLo = lon, cLa = lat;
      for (let i = 0; i < 2; i++) {                                               // centre ground height differs from the eye's
        const ahead = d * Math.sin(p);
        cLa = lat + Math.cos(b) * ahead / m.y; cLo = lon + Math.sin(b) * ahead / m.x;
        const gc = ground(cLo, cLa); d = Math.max(0.3, (eyeZ - (gc != null ? gc : g)) / Math.cos(p));
      }
      const tr = map.transform, H = canvas.clientHeight || 600, c2c = tr.cameraToCenterDistance || 1.5 * H;
      // MapLibre stops at zoom 24, where the camera sits d24 from the centre. Looking steeply down on a tall phone the eye
      // would need it nearer, and the camera rose instead (TF4: 2.08 m at 55 degrees on 390x844, 2.29 m on 430x932). So
      // the look comes up to the steepest pitch at which the camera is still at the eye: about 62 degrees on 390x844, 65 on
      // 430x932, and no limit in landscape, where d24 is under 1.7 m.
      const d24 = c2c * 40075016.686 * Math.cos(cLa * Math.PI / 180) / (512 * Math.pow(2, 24));
      for (let i = 0; i < 2 && d < d24; i++) {
        const gc = ground(cLo, cLa), h = eyeZ - (gc != null ? gc : g), pf = Math.acos(Math.max(0, Math.min(1, h / d24))) * 180 / Math.PI;
        if (pitch < pf) pitch = Math.min(PMAX, pf + 0.05);
        const q = pitch * Math.PI / 180; d = Math.max(d24, h / Math.cos(q));
        cLa = lat + Math.cos(b) * d * Math.sin(q) / m.y; cLo = lon + Math.sin(b) * d * Math.sin(q) / m.x;
      }
      const mpp = d / c2c, zoom = Math.log2(40075016.686 * Math.cos(cLa * Math.PI / 180) / (512 * mpp));
      map.jumpTo({ center: [cLo, cLa], zoom: Math.min(24, zoom), bearing: yaw, pitch });
    }

    let last = performance.now(), loop = 0;             // loop: the one animation loop's number; any other loop stops
    function tick(t, id) {
      if (!on || id !== loop) return;
      // raw: the real time since the last frame (at most 1 s); dt: the step, at most 0.1 s, so a slow frame never jumps
      const raw = Math.min(1, Math.max(0, (t - last) / 1000)), dt = Math.min(0.1, raw); last = t;
      const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - joy.y;
      const r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + joy.x;
      yaw += ((keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)) * 90 * dt;
      // run from the rim of the joystick (0.95) until the thumb comes back inside 0.85, so a thumb resting at the rim
      // does not flick between 1.4 and 6 m/s
      const jd = Math.hypot(joy.x, joy.y); joyRun = jd > 0.95 || (joyRun && jd > 0.85);
      const run = keys.has('shift') || joyRun, sp = run ? RUN : WALK, b = yaw * Math.PI / 180;
      const n = Math.hypot(f, r) > 1 ? Math.hypot(f, r) : 1;
      const tx = (f * Math.sin(b) + r * Math.cos(b)) / n * sp, ty = (f * Math.cos(b) - r * Math.sin(b)) / n * sp;
      // eased by the real time, so a let-go (or a cancelled touch) is still in about 0.8 s on the clock even when the phone
      // draws one frame a second; eased by the capped dt it crept on for 8 s at 1 frame a second (GE1's B2: 0.16 m)
      const k = 1 - Math.exp(-raw * 8); vx += (tx - vx) * k; vy += (ty - vy) * k;  // east, north m/s, eased
      if (Math.abs(vx) + Math.abs(vy) > 0.01) {
        const m = mPerDeg(lat), dLo = vx * dt / m.x, dLa = vy * dt / m.y, hit = blocked(lat + dLa, lon + dLo);
        if (!hit) { lat += dLa; lon += dLo; }
        else {                                     // the word under the cross says what is in the way, head-on or sliding
          stopped = t; stoppedBy = hit;
          if (!blocked(lat, lon + dLo)) { lon += dLo; vy = 0; }                   // slide along the table, fence or leg
          else if (!blocked(lat + dLa, lon)) { lat += dLa; vx = 0; }
          else { vx = vy = 0; }
        }
      }
      place(dt); hud(t);
      requestAnimationFrame(t2 => tick(t2, id));
    }
    let stopped = -1e9, stoppedBy = 'table', joyRun = false;
    // nothing held carries over a leave, an enter or a lost window: a thumb lifted while the walk was off is not still pushing
    function letGo() { keys.clear(); joy.id = null; joy.x = joy.y = 0; joyRun = false; look.id = null; if (knob) knob.style.left = knob.style.top = '40px'; }
    const hudEl = document.createElement('div');
    hudEl.style.cssText = 'position:absolute;left:50%;top:50%;z-index:4;transform:translate(-50%,-50%);pointer-events:none;font:12px monospace;color:#dfe;text-align:center;display:none;text-shadow:0 0 3px #000';
    document.body.appendChild(hudEl);
    // The live numbers go under the crosshair, written only when they change and at most four times a second; #info gets
    // one message on entering and one when the ground becomes known or unknown, so other modules' messages stay readable.
    let hudText = '', hudAt = -1e9, infoKnown = null;
    function hud(t) {
      if (infoKnown !== groundKnown) { infoKnown = groundKnown; say(); }
      if (t - hudAt < 250) return; hudAt = t;
      const sp = Math.hypot(vx, vy), hd = Math.round((yaw % 360 + 360) % 360);
      const gtxt = groundKnown ? `ground ${lastG.toFixed(1)} m (open terrain tiles, an estimate)` : 'ground height unknown (terrain not loaded here)';
      // the real eye height, when the map cannot put the camera at 1.7 m: MapLibre's zoom stops at 24, so on a tall phone
      // looking steeply down the camera sits farther back (TF4: 2.08 m at pitch 55 on 390x844). Said, not hidden.
      let etxt = '';
      try { const cp = groundKnown && map.transform.getCameraPosition ? map.transform.getCameraPosition() : null;
        const e = cp ? cp.altitude - lastG : null; if (e != null && isFinite(e) && Math.abs(e - EYE) > 0.1) etxt = ` · eye ${e.toFixed(1)} m (nearest the map allows)`; } catch (x) { etxt = ''; }
      const html = '<div style="font-size:18px;line-height:18px">+</div>' + (t - stopped < 800 ? `<div>${stoppedBy}</div>` : '') +
        `<div style="font-size:11px;opacity:.85;margin-top:4px">${sp.toFixed(1)} m/s · heading ${hd}° · ${gtxt}${etxt}</div>` +
        nearestHtml(t);
      if (html !== hudText) { hudText = html; hudEl.innerHTML = html; }
    }
    // The nearest pylon and substation, how far in a straight line and which way (WALK-2, after TF7's finding: nothing in
    // the walk named or pointed to them). Pylons: every tower pylons-real.js places on the GridAtlas lines within 3 km (not
    // only the ones drawn, which in first person are those in view). Substations: substations.js's compounds when
    // Substations is on (those within 2.5 km). Voltage only, never a name (both modules read no names). A tower's position
    // is assumed at a mapped line vertex or estimated (infill), as the pylon layer says; a substation sits at its GridAtlas
    // point. Nothing near: nothing said (never a 0 m). Worked out at most once a second.
    const WAYS = ['ahead', 'ahead-right', 'right', 'behind-right', 'behind', 'behind-left', 'left', 'ahead-left'];
    let nearAt = -1e9, nearText = '';
    const kvWords = kv => Array.isArray(kv) ? (kv.length ? kv.slice(0, 2).join('/') + ' kV' : 'voltage not mapped') : kv != null ? kv + ' kV' : 'voltage not mapped';
    function where(best) {
      if (!best) return null;
      const rel = ((Math.atan2(best.dx, best.dy) * 180 / Math.PI - yaw) % 360 + 360) % 360;
      // within 3 m: here (standing under the tower, or at the substation's point), not a distance
      best.where = best.d < 3 ? 'here' : (best.d < 1000 ? Math.round(best.d) + ' m' : (best.d / 1000).toFixed(1) + ' km') + ' ' + WAYS[Math.round(rel / 45) % 8];
      return best;
    }
    function nearestOf(list, far) {
      const m = mPerDeg(lat); let best = null;
      for (const b of list) { const dx = (b.lon - lon) * m.x, dy = (b.lat - lat) * m.y, d = Math.hypot(dx, dy); if (d <= far && (!best || d < best.d)) best = { b, d, dx, dy }; }
      return where(best);
    }
    function nearestTower(far) {
      // only once the substation footprints have arrived: towersOf caches each line's towers, and before the footprints
      // it would keep towers that the pylon layer drops inside a fence
      const P = window.__pylonsReal; if (!P || !P.lines || !P.towersOf || !P.fps || !P.fps()) return null;
      const m = mPerDeg(lat), rx = far / m.x, ry = far / m.y, near = [];
      for (const kv of Object.keys(P.lines)) (P.lines[kv] || []).forEach((ln, li) => {
        const bb = ln.bbox; if (lon < bb[0] - rx || lon > bb[2] + rx || lat < bb[1] - ry || lat > bb[3] + ry) return;
        for (const t of P.towersOf(kv, li)) near.push(t);
      });
      return nearestOf(near, far);
    }
    function nearestHtml(t) {
      if (t - nearAt < 1000) return nearText; nearAt = t;
      const parts = [], p = nearestTower(3000);
      if (p) parts.push(`nearest pylon ${kvWords(p.b.kv)}, ${p.where} (${p.b.est ? 'estimated position' : 'assumed at a mapped vertex'})`);
      const s = nearestOf(SIM.blocks.filter(b => b.substation !== undefined && b.f), 3000);
      if (s) parts.push(`nearest substation ${kvWords(s.b.kv)}, ${s.where}`);
      nearText = parts.length ? `<div style="font-size:11px;opacity:.85;margin-top:2px">${parts.join(' · ')} · straight-line distances</div>` : '';
      return nearText;
    }
    function say() {
      SIM.info && SIM.info(`First-person walk. Eye ${EYE} m above terrain; ` +
        (groundKnown ? `ground ${lastG.toFixed(1)} m (open terrain tiles, an estimate) where you stand now. `
                     : 'ground height unknown (terrain not loaded here); the eye keeps its last height until the terrain arrives. ') +
        'Joystick or W A S D to walk, its rim or Shift to run, drag or the mouse to look (Esc frees the mouse); V, or Glide, Drone or Map, to leave. Tables, substation fences and pylon legs are solid. Live numbers under the cross.');
    }

    function enter() {
      if (on) return; on = true;
      const c = map.getCenter(); lon = c.lng; lat = c.lat; yaw = map.getBearing(); pitch = 82; eyeZ = null; vx = vy = 0;
      // the page's own maximum zoom: if a leave's restore is still pending (left and entered again within the easing),
      // that pending value is the real one, not the raised 24 still set
      const base = restoreMax != null ? restoreMax : map.getMaxZoom(); restoreMax = null;
      // the view walked in from, for the way back (TF7); likewise a leave still easing back keeps the view it was going to
      const view = backView || (map.getZoom && map.getPitch ? { zoom: map.getZoom(), pitch: map.getPitch() } : null); backView = null;
      saved = { maxZoom: base, view, handlers: HANDLERS.filter(h => map[h] && map[h].isEnabled).map(h => [h, map[h].isEnabled()]) };
      map.setMaxZoom(24); for (const [h] of saved.handlers) map[h].disable();
      hudEl.style.display = 'block'; btn.classList.add('on'); letGo(); hudText = ''; infoKnown = null; lastG = null;
      const id = ++loop; last = performance.now(); requestAnimationFrame(t => tick(t, id));
    }
    // Every map handler first person turns off, put back exactly as it was found (touchPitch and doubleClickZoom included).
    const HANDLERS = ['dragPan', 'dragRotate', 'scrollZoom', 'keyboard', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'boxZoom'];
    let restoreMax = null, backView = null;             // a maximum zoom, and the view, a leave is still easing back to
    // forMode: leaving because Walk, Drone or Map was chosen; that view's own easing then moves the camera, not this one.
    // The way back (TF7): leaving brings back the view walked in from (its zoom and pitch), over the place walked to and
    // facing the way the walker faced. 202612070054 always landed at zoom 18.5 and pitch 70, whatever the view had been
    // (Drone's 16.5 and 60, Map's 14 and 0). For Walk, Drone or Map the camera first comes to the walker, then that
    // view's own easing takes it from there.
    function leave(forMode) {
      if (!on) return; on = false; loop++; letGo(); vx = vy = 0; if (document.pointerLockElement) document.exitPointerLock();
      hudEl.style.display = 'none'; btn.classList.remove('on');
      const s = saved; if (s) for (const [h, was] of s.handlers) if (was) map[h].enable();
      const v = s && s.view;
      if (forMode) map.jumpTo({ center: [lon, lat], bearing: yaw });
      // the maximum zoom goes back once the leaving camera has settled; not if first person was entered again meanwhile
      // (202612062324 reset it on a 750 ms timer even then, which clamped the new walk's camera to zoom 20)
      if (s) { restoreMax = s.maxZoom; backView = forMode ? null : v;
        const restore = () => { if (on || restoreMax == null) return; map.setMaxZoom(restoreMax); restoreMax = null; backView = null; };
        if (map.once) map.once('moveend', restore); setTimeout(restore, 2000); }
      if (!forMode) map.easeTo({ center: [lon, lat], bearing: yaw, zoom: v ? v.zoom : 18.5, pitch: v ? v.pitch : 70, duration: 700 });
    }

    // Keys: while walking, take them before the page's own movement sees them (document, capture phase).
    const own = new Set(['w', 'a', 's', 'd', 'q', 'e', 'r', 'f', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']);
    document.addEventListener('keydown', e => {
      if (e.target && e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'v') { on ? leave() : enter(); e.stopPropagation(); return; }
      if (!on) return;
      if (k === 'escape') return;
      if (k === '1' || k === '2' || k === '3') { leave(true); return; }   // the page's own key handler then picks the view
      if (own.has(k)) { keys.add(k); e.stopPropagation(); e.preventDefault(); }
    }, true);
    document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (on && own.has(k)) e.stopPropagation(); }, true);
    addEventListener('blur', () => { if (on) letGo(); else keys.clear(); });

    // Mouse look (pointer lock) on desktop.
    canvas.addEventListener('click', () => { if (on && !document.pointerLockElement && canvas.requestPointerLock) canvas.requestPointerLock(); });
    document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
    document.addEventListener('mousemove', e => { if (!on || !locked) return;
      yaw += e.movementX * 0.15; pitch = Math.max(PMIN, Math.min(PMAX, pitch - e.movementY * 0.12)); });

    // Phones: the page's joystick drives the walk; a drag anywhere else on the map looks around.
    const joyEl = document.getElementById('joy'), knob = document.getElementById('knob');
    const joyAt = e => { const r = joyEl.getBoundingClientRect(), h = r.width / 2; let x = (e.clientX - r.left - h) / (h - 10), y = (e.clientY - r.top - h) / (h - 10);
      const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } joy.x = x; joy.y = y;
      if (knob) { knob.style.left = (40 + x * 40) + 'px'; knob.style.top = (40 + y * 40) + 'px'; } };
    if (joyEl) {
      joyEl.addEventListener('pointerdown', e => { if (!on) return; e.stopImmediatePropagation(); joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyAt(e); }, true);
      joyEl.addEventListener('pointermove', e => { if (!on) return; e.stopImmediatePropagation(); if (e.pointerId === joy.id) joyAt(e); }, true);
      const up = e => { if (!on) return; e.stopImmediatePropagation(); if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; if (knob) knob.style.left = knob.style.top = '40px'; };
      joyEl.addEventListener('pointerup', up, true); joyEl.addEventListener('pointercancel', up, true); joyEl.addEventListener('lostpointercapture', up, true);
    }
    canvas.addEventListener('pointerdown', e => { if (!on || e.pointerType === 'mouse') return; look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; });
    canvas.addEventListener('pointermove', e => { if (!on || e.pointerId !== look.id) return;
      yaw -= (e.clientX - look.x) * 0.25; pitch = Math.max(PMIN, Math.min(PMAX, pitch + (e.clientY - look.y) * 0.2)); look.x = e.clientX; look.y = e.clientY; });
    const lookUp = e => { if (e.pointerId === look.id) look.id = null; };
    canvas.addEventListener('pointerup', lookUp); canvas.addEventListener('pointercancel', lookUp);

    // The button, beside the page's own Walk / Drone / Map.
    const btn = document.createElement('button'); btn.id = 'walk-fps'; btn.textContent = 'FPS';
    btn.title = 'First-person walk, eye at 1.7 m (V)'; btn.onclick = () => (on ? leave() : enter());
    const bar = document.getElementById('bar'), ref = document.getElementById('map2d');
    if (bar) bar.insertBefore(btn, ref ? ref.nextSibling : null); else { btn.style.cssText = 'position:absolute;left:8px;top:8px;z-index:5'; document.body.appendChild(btn); }
    // Walk, Drone and Map (the bar's buttons, and the View menu items that click them) leave first person first, so the
    // chosen view takes over instead of lighting up while the walk goes on drawing the camera every frame.
    for (const id of ['walk', 'drone', 'map2d']) { const el = document.getElementById(id); if (el) el.addEventListener('click', () => { if (on) leave(true); }, true); }

    window.walkFps = { enter, leave, state: () => ({ on, lon, lat, yaw, pitch, eyeZ, ground: ground(lon, lat), groundKnown, loop }),
      set: o => { if (o.lon != null) lon = o.lon; if (o.lat != null) lat = o.lat; if (o.yaw != null) yaw = o.yaw; if (o.pitch != null) pitch = o.pitch; },
      press: k => keys.add(k), release: k => keys.delete(k), blocked: (la, lo) => blocked(la, lo) };
  }

  (function wait() { if (window.SIM && window.SIM.map) start(window.SIM); else setTimeout(wait, 100); })();
})();
