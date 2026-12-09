{
const doc = document.documentElement;
doc.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const hasIO = 'IntersectionObserver' in window;

/* mobile menu */
const nav = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-btn');
if (nav && menuBtn) menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

/* reveal on scroll */
const revealIO = hasIO ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px' }) : null;
document.querySelectorAll('.rv').forEach(el => revealIO ? revealIO.observe(el) : el.classList.add('in'));

/* demos only run while on screen */
const seen = new WeakMap();
const visIO = hasIO ? new IntersectionObserver(es => es.forEach(e => seen.set(e.target, e.isIntersecting)), { threshold: .2 }) : null;
const onScreen = async el => { while (visIO && !seen.get(el)) await wait(300); };
function loop(el, fn) {
  if (visIO) visIO.observe(el);
  if (still) return;
  (async () => { await wait(300); for (;;) { await onScreen(el); await fn(); } })();
}

/* counters */
document.querySelectorAll('[data-count]').forEach(el => {
  const end = +el.dataset.count, suf = el.dataset.suffix || '';
  if (still || !hasIO) { el.textContent = end + suf; return; }
  el.textContent = '0' + suf;
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - (1 - p) ** 3)) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  io.observe(el);
});

/* floating sparks behind the hero */
document.querySelectorAll('.sparks').forEach(box => {
  if (still || !box.animate) return;
  let s = 7;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('i');
    d.style.left = (rnd() * 100) + '%';
    d.style.top = (20 + rnd() * 80) + '%';
    d.style.width = d.style.height = (3 + rnd() * 5) + 'px';
    box.appendChild(d);
    d.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: .55, offset: .4 }, { transform: 'translateY(-160px)', opacity: 0 }],
      { duration: 5000 + rnd() * 5000, delay: rnd() * 4000, iterations: Infinity, easing: 'ease-in-out' });
  }
});

/* size unit for the iPad mock-ups: --u = 1% of the screen width (works on every Safari version) */
document.querySelectorAll('.pad').forEach(pad => {
  const set = () => { const w = pad.clientWidth; pad.style.setProperty('--u', (w / 100) + 'px'); pad.classList.toggle('narrow', w < 520); };
  set();
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(pad); else addEventListener('resize', set);
});

/* a finger that moves to a point, presses and leaves a ripple */
function makeTapper(box) {
  const finger = box.querySelector('.finger');
  const park = () => {
    finger.style.transition = 'none';
    finger.style.left = '62%'; finger.style.top = '112%';
    void finger.offsetWidth;
    finger.style.transition = '';
  };
  const at = el => {
    const a = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2];
  };
  async function tapXY(x, y) {
    finger.style.left = x + 'px'; finger.style.top = y + 'px';
    await wait(720);
    if (finger.animate) finger.animate([{ transform: 'scale(1)' }, { transform: 'scale(.72)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    const ring = document.createElement('span');
    ring.className = 'ring';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    box.appendChild(ring);
    if (ring.animate) ring.animate([{ transform: 'scale(.5)', opacity: .95 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => ring.remove();
    else setTimeout(() => ring.remove(), 650);
    await wait(240);
  }
  return { park, tapXY, tap: el => tapXY(...at(el)), leave: () => { finger.style.top = '112%'; } };
}

/* hero: iPad home screen → SafeBrowser menu → Your URLs → site in the square → tap outside closes it */
const hero = document.getElementById('heroPad');
if (hero) {
  const pad = hero.querySelector('.pad');
  const t = makeTapper(pad);
  const $ = q => pad.querySelector(q);
  const dim = $('.dim'), sheet = $('.msheet'), sqv = $('.sqv'), hint = $('.hint');
  const menu = $('[data-p=menu]'), sites = $('[data-p=sites]');
  const reset = () => {
    dim.classList.remove('on'); sheet.classList.remove('open'); sqv.classList.remove('open', 'play'); hint.classList.remove('on');
    menu.className = 'pane'; sites.className = 'pane off';
    pad.querySelectorAll('.hit').forEach(h => h.classList.remove('hit'));
  };
  t.park();
  loop(hero, async () => {
    reset();
    await wait(900);
    const icon = $('[data-t=sb]');
    await t.tap(icon.querySelector('i'));
    icon.classList.add('down'); await wait(160); icon.classList.remove('down');
    dim.classList.add('on'); sheet.classList.add('open');
    await wait(1100);
    const row = $('[data-t=urls]');
    await t.tap(row); row.classList.add('hit');
    await wait(250);
    menu.className = 'pane left'; sites.className = 'pane';
    await wait(1000);
    const site = $('[data-t=site]');
    await t.tap(site); site.classList.add('hit');
    await wait(250);
    sheet.classList.remove('open');
    sqv.classList.add('open', 'play');
    t.leave();
    await wait(1300);
    hint.classList.add('on');
    await wait(1700);
    const w = pad.clientWidth, h = pad.clientHeight;
    await t.tapXY(w * .12, h * .62);
    sqv.classList.remove('open'); dim.classList.remove('on'); hint.classList.remove('on');
    await wait(500);
    t.leave();
    await wait(1600);
  });
  if (still) { dim.classList.add('on'); sqv.classList.add('open'); }
}

/* feature demos */
document.querySelectorAll('[data-demo]').forEach(el => {
  const kind = el.dataset.demo;

  if (kind === 'urls') loop(el, async () => {
    const rows = [...el.querySelectorAll('.urls li')];
    rows.forEach(r => r.classList.remove('ok', 'bad'));
    await wait(700);
    for (const r of rows) { await wait(500); r.classList.add(r.dataset.bad ? 'bad' : 'ok'); }
    await wait(2600);
  });

  if (kind === 'type') {
    const out = el.querySelector('.typed'), res = [...el.querySelectorAll('.results div')];
    const phrases = JSON.parse(el.dataset.phrases);
    let i = 0;
    loop(el, async () => {
      const p = phrases[i++ % phrases.length];
      res.forEach(r => r.classList.remove('in'));
      out.textContent = '';
      for (const ch of p) { out.textContent += ch; await wait(70 + Math.random() * 60); }
      await wait(350);
      res.forEach((r, k) => { r.querySelector('span').firstChild.textContent = p + [' · Search', ' · Images', ' · News'][k]; });
      for (const r of res) { r.classList.add('in'); await wait(160); }
      await wait(2200);
    });
  }

  if (kind === 'trend') loop(el, async () => {
    const fills = [...el.querySelectorAll('.fill')];
    fills.forEach(f => { f.style.width = '0%'; });
    await wait(400);
    for (const f of fills) { f.style.width = f.dataset.w + '%'; await wait(180); }
    await wait(3800);
  });

  if (kind === 'fast') {
    const [notes, sb] = el.querySelectorAll('.app'), cap = el.querySelector('.fo-caption');
    loop(el, async () => {
      notes.classList.add('on'); sb.classList.remove('on'); cap.textContent = 'You are writing in Notes and open SafeBrowser.'; await wait(2000);
      notes.classList.remove('on'); sb.classList.add('on'); cap.textContent = 'SafeBrowser remembers Notes while you browse.'; await wait(2200);
      sb.classList.remove('on'); notes.classList.add('on'); cap.textContent = 'One tap on FastOpener and you are back in Notes.'; await wait(2400);
    });
  }

  if (kind === 'prof') {
    const ps = [...el.querySelectorAll('.prof')], dots = [...el.querySelectorAll('.dots i')], who = el.querySelector('.who');
    loop(el, async () => {
      for (const p of ps) {
        ps.forEach(q => q.classList.remove('on')); p.classList.add('on');
        who.textContent = p.dataset.lock ? 'Enter password for ' + p.querySelector('b').textContent : p.querySelector('b').textContent + ' has no password';
        dots.forEach(d => d.classList.remove('f'));
        if (p.dataset.lock) for (const d of dots) { await wait(260); d.classList.add('f'); }
        await wait(1500);
      }
    });
  }

  if (kind === 'square') {
    const box = el.querySelector('.sqd'), dot = el.querySelector('.sqd-tap'), cap = el.querySelector('.fo-caption');
    loop(el, async () => {
      box.classList.remove('closed'); cap.textContent = 'A site opens in the square.';
      await wait(1800);
      cap.textContent = 'Tap anywhere outside the square…';
      if (dot.animate) await dot.animate([{ opacity: 0, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)', offset: .5 }, { opacity: 0, transform: 'scale(2)' }], { duration: 700, easing: 'ease-out' }).finished;
      box.classList.add('closed'); cap.textContent = '…and it is gone.';
      await wait(1800);
    });
  }
});

if (still) {
  document.querySelectorAll('[data-demo=trend] .fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
  document.querySelectorAll('[data-demo=urls] .urls li').forEach(r => r.classList.add(r.dataset.bad ? 'bad' : 'ok'));
}
}
