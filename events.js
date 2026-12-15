/* SafeBrowser website events: seasonal themes for safebrowser.website AND wiki.safebrowser.website.
   Switched on/off in the admin page (Events tab), which commits events.json to this repo.
   Preview without switching: add ?event=christmas to any address (stays on for this tab), ?event=none ends it. */
(() => {
  if (window.__sbEvents) return; window.__sbEvents = 1;
  const root = document.documentElement;
  const HOME = location.hostname.endsWith('safebrowser.website') && location.hostname !== 'safebrowser.website' && location.hostname !== 'www.safebrowser.website'
    ? 'https://safebrowser.website/' : '';
  const q = new URLSearchParams(location.search).get('event');
  try { if (q === 'none' || q === 'off') sessionStorage.removeItem('sbEventPreview'); else if (q) sessionStorage.setItem('sbEventPreview', q); } catch (e) {}
  let preview = null; try { preview = sessionStorage.getItem('sbEventPreview'); } catch (e) { preview = q; }

  const CSS = `
.xbar{position:relative;z-index:31;display:flex;align-items:center;justify-content:center;gap:12px;padding:10px 52px 12px;background:linear-gradient(90deg,#0E4A2C,#14633A 50%,#0E4A2C);color:#fff;font:500 15px/1.4 Lexend,system-ui,-apple-system,sans-serif;text-align:center;box-shadow:inset 0 -3px 0 #C8102E}
.xbar svg{flex:none;width:22px;height:22px}
.xbar b{font-weight:700}
.xbar .xpv{font-size:12px;font-weight:600;padding:2px 9px;border-radius:99px;background:rgba(255,255,255,.16);color:#fff;text-decoration:none;white-space:nowrap}
.xbar button{position:absolute;right:10px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:20px;line-height:1;cursor:pointer}
.xbar button:hover{background:rgba(255,255,255,.22)}
@media (max-width:600px){.xbar{font-size:13.5px;padding:9px 48px 11px 14px;justify-content:flex-start;text-align:left;flex-wrap:wrap}}
.ev-christmas .brand{position:relative}
.xhat{position:absolute;pointer-events:none;transform:rotate(20deg);transform-origin:50% 100%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.25));z-index:1}
.xsnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300}
.ev-christmas .kicker::before{content:"";display:inline-block;width:.55em;height:.55em;margin-right:.45em;border-radius:50%;background:#C8102E;vertical-align:.08em}`;
  const TREE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2 3.6h-1.2L16 10h-1.6l3.6 5H13v3h-2v-3H6l3.6-5H8l3.2-4.4H10z" fill="#7BE0A0"/><circle cx="12" cy="2.6" r="1.3" fill="#FFD54A"/><circle cx="10" cy="9" r=".9" fill="#FF6B6B"/><circle cx="14.2" cy="12.6" r=".9" fill="#FFD54A"/><rect x="11" y="18" width="2" height="3.5" rx=".5" fill="#C9A27A"/></svg>';
  const HAT = '<svg class="xhat" viewBox="0 0 30 26" aria-hidden="true"><path d="M3 20C6 9 13 3 21 4c3 .4 5 3 4.6 6.5-.2 1.8-1.4 2.2-2.4.8C21 8.5 18 8.6 16.5 11L12 19z" fill="#D6202F"/><rect x="1" y="18" width="18" height="6" rx="3" fill="#fff"/><circle cx="24.8" cy="12.4" r="3.2" fill="#fff"/></svg>';
  let on = false, raf = 0, bar = null, canvas = null, style = null, onVis = null, onSize = null;

  // the hat sits on the top-right corner of the logo square, whatever size the logo has
  const placeHats = () => document.querySelectorAll('.brand').forEach(b => {
    const m = b.querySelector('.mark'); if (!m) return;
    let h = b.querySelector('.xhat'); if (!h) { b.insertAdjacentHTML('afterbegin', HAT); h = b.querySelector('.xhat'); }
    const br = b.getBoundingClientRect(), mr = m.getBoundingClientRect(), s = mr.width / 32;
    Object.assign(h.style, { left: (mr.left - br.left + 13 * s) + 'px', top: (mr.top - br.top - 15 * s) + 'px', width: 28 * s + 'px', height: 24 * s + 'px' });
  });

  function start() {
    on = true; root.classList.add('ev-christmas');
    style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    placeHats();
    let closed = false; try { closed = sessionStorage.getItem('sbXbar') === 'closed'; } catch (e) {}
    if (!closed || preview) {
      bar = document.createElement('div'); bar.className = 'xbar'; bar.setAttribute('role', 'note');
      bar.innerHTML = TREE + '<span><b>Merry Christmas from SafeBrowser!</b> Happy holidays and a safe new year.</span>' +
        (preview ? '<a class="xpv" href="?event=none">Preview · end</a>' : '') + '<button type="button" aria-label="Close the Christmas banner">×</button>';
      bar.querySelector('button').onclick = () => { try { sessionStorage.setItem('sbXbar', 'closed'); } catch (e) {} bar.remove(); bar = null; placeHats(); };
      document.body.prepend(bar);
    }
    onSize = () => { placeHats(); if (canvas) sizeSnow(); };
    addEventListener('resize', onSize);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas = document.createElement('canvas'); canvas.className = 'xsnow'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0; const flakes = [];
    const dark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    var sizeSnow = () => {
      const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(90, W * H / 16000));
      while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, s: .35 + Math.random() * .9, p: Math.random() * 6.3 });
      flakes.length = n;
    };
    sizeSnow();
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(50, now - last) / 16.7; last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = dark() ? 'rgba(255,255,255,.85)' : 'rgba(150,185,210,.8)';
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.s * dt; f.p += .015 * dt; f.x += Math.sin(f.p) * .4 * dt;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        if (f.x > W + 4) f.x = -4; else if (f.x < -4) f.x = W + 4;
        ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      ctx.fill();
      raf = requestAnimationFrame(tick);
    };
    onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    on = false; root.classList.remove('ev-christmas');
    document.querySelectorAll('.xhat').forEach(h => h.remove());
    if (bar) { bar.remove(); bar = null; }
    cancelAnimationFrame(raf);
    if (canvas) { canvas.remove(); canvas = null; }
    if (style) { style.remove(); style = null; }
    if (onSize) removeEventListener('resize', onSize);
    if (onVis) document.removeEventListener('visibilitychange', onVis);
  }
  const apply = ev => {
    const want = preview ? preview === 'christmas' : !!(ev && ev.christmas && ev.christmas.on);
    if (want && !on) start(); else if (!want && on) stop();
  };
  const go = () => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem('sbEvents') || 'null'); } catch (e) {}
    apply(cached);
    fetch(HOME + 'events.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(ev => { if (!ev) return; try { localStorage.setItem('sbEvents', JSON.stringify(ev)); } catch (e) {} apply(ev); })
      .catch(() => {});
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (on) placeHats(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
