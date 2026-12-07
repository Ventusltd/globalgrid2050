// mod/walk-here.js - the "Walk here" join with Drone View (new in build 202612070054). Plain script; attaches to window.SIM.
//   overlay.html?lon=<deg>&lat=<deg>&bearing=<deg>&walk=1&back=<address>
// walk=1  First person (mod/walk-fps.js) starts at lon/lat facing bearing (overlay.html reads lon, lat and bearing),
//         once the map has loaded and its tiles have arrived, or after 8 s at the latest; if the terrain has still not
//         arrived, walk-fps says the ground height is unknown rather than 0 m.
// back    A "Back to Drone View" link at the top left, shown only for an https address on the estate's own hosts, so this
//         page never sends anyone to an address of someone else's choosing. It opens that address as given, in the same
//         tab: Drone View puts its own place in it, so you return where you left. The phone's own Back works as well.
// Nothing else changes, and without these parameters this module does nothing. Test hook: SIM.walkHere.
(function () {
  'use strict';
  const HOSTS = ['code.globalgrid2050.com', 'globalgrid2050.com', 'www.globalgrid2050.com', 'gridatlas.globalgrid2050.com', 'ventusltd.github.io'];
  const WAIT_MS = 8000;
  const q = new URLSearchParams(location.search);

  // The back address, or null: https only, an estate host only, no user name or password in it.
  function backURL(v) {
    if (!v) return null;
    let u; try { u = new URL(v); } catch (e) { return null; }
    if (u.protocol !== 'https:' || !HOSTS.includes(u.hostname) || u.username || u.password) return null;
    return u.href;
  }
  const back = backURL(q.get('back'));
  const st = { walk: q.get('walk') === '1', backAsked: q.get('back'), backURL: back, refused: !!q.get('back') && !back, started: false, waitedMs: null };

  function link() {
    if (!back || document.getElementById('walk-here-back')) return;
    const a = document.createElement('a'); a.id = 'walk-here-back'; a.href = back;
    a.textContent = new URL(back).hostname === 'code.globalgrid2050.com' ? '‹ Back to Drone View' : '‹ Back';
    a.title = 'Back to where you came from: ' + new URL(back).hostname;
    a.style.cssText = 'position:absolute;left:8px;top:40px;z-index:6;font:14px sans-serif;color:#dfe;background:rgba(11,18,32,.92);' +
      'border:1px solid #456;border-radius:6px;padding:12px 14px;min-height:44px;box-sizing:border-box;text-decoration:none';
    document.body.appendChild(a);
  }

  function walk(SIM) {
    if (!st.walk) return;
    const map = SIM.map, t0 = performance.now();
    const go = () => { if (st.started || !window.walkFps) return; st.started = true; st.waitedMs = Math.round(performance.now() - t0); window.walkFps.enter(); };
    (function poll() {
      if (st.started) return;
      if (performance.now() - t0 > WAIT_MS) { if (window.walkFps) go(); else setTimeout(poll, 200); return; }
      if (window.walkFps && map.loaded()) { if (map.areTilesLoaded()) go(); else { map.once('idle', go); setTimeout(go, Math.max(0, WAIT_MS - (performance.now() - t0))); } return; }
      setTimeout(poll, 200);
    })();
  }

  (function wait(n) {
    if (window.SIM && window.SIM.map) { window.SIM.walkHere = st; link(); walk(window.SIM); }
    else if (n < 300) setTimeout(() => wait(n + 1), 100);
  })(0);
})();
