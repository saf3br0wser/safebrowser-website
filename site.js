{
const doc = document.documentElement;
doc.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const hasIO = 'IntersectionObserver' in window;

/* homepage intro: on the first visit in a tab the logo draws itself and fades away; on every visit the slogan types in.
   While it runs the page cannot scroll and the slogan sits in the middle of the screen; afterwards it glides to its place. */
(() => {
  if (!doc.classList.contains('intro')) return;
  const logo = doc.classList.contains('intro-logo');
  try { sessionStorage.setItem('sbIntro', '1'); } catch (e) {}
  scrollTo(0, 0);
  const ov = document.querySelector('.intro-ov'), h1 = document.querySelector('.hero h1.type');
  if (!h1) { doc.classList.remove('intro', 'intro-logo'); return; }
  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  const lines = [[]];
  const split = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      for (const ch of n.textContent) {
        const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.setAttribute('aria-hidden', 'true');
        f.appendChild(c); lines[lines.length - 1].push(c);
      }
      n.replaceWith(f);
    } else if (n.nodeName === 'BR') lines.push([]);
    else if (n.nodeType === 1) split(n);
  });
  split(h1);
  const caret = document.createElement('span'); caret.className = 'tcaret'; caret.setAttribute('aria-hidden', 'true');

  // no scrolling or rubber-banding while the intro plays
  const block = e => { if (e.cancelable) e.preventDefault(); };
  const keys = e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) e.preventDefault(); };
  addEventListener('wheel', block, { passive: false });
  addEventListener('touchmove', block, { passive: false });
  // keep the slogan in the middle of the screen (also after rotating the iPad)
  let dy = 0;
  const centre = () => {
    if (!doc.classList.contains('intro')) return;
    const r = h1.getBoundingClientRect(), vh = (window.visualViewport && visualViewport.height) || innerHeight;
    dy = Math.round(vh / 2 - (r.top - dy + r.height / 2));
    h1.style.setProperty('--introY', dy + 'px');
  };
  centre();
  addEventListener('resize', centre);
  if (window.visualViewport) visualViewport.addEventListener('resize', centre);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(centre);

  let done = false;
  const hideLogo = () => {
    if (!ov || ov.classList.contains('gone')) { doc.classList.remove('intro-logo'); return; }
    ov.classList.add('gone');                 // stays visible while it fades (see .intro-ov.gone in style.css)
    doc.classList.remove('intro-logo');
    setTimeout(() => ov.remove(), 900);
  };
  const reveal = () => {
    removeEventListener('wheel', block); removeEventListener('touchmove', block); removeEventListener('keydown', keys);
    removeEventListener('resize', centre);
    h1.classList.add('in');                   // glide from the middle up to its place, the rest fades in around it
    doc.classList.remove('intro');
    h1.style.removeProperty('--introY');
  };
  const finish = e => {                       // Esc / Enter / Tab skip everything
    if (done || (e && !['Escape', 'Enter', 'Tab'].includes(e.key))) return;
    done = true;
    lines.flat().forEach(c => c.classList.add('on'));
    caret.remove(); hideLogo(); reveal();
  };
  addEventListener('keydown', keys);
  addEventListener('keydown', finish);
  (async () => {
    if (logo && ov) {
      // let the drawing, the shine and the glow finish (about 2.2 s); a tap on the logo skips only the logo
      await Promise.race([wait(2300), new Promise(r => ov.addEventListener('pointerdown', r, { once: true }))]);
      if (done) return;
      hideLogo();
      await wait(480);                        // typing starts while the logo is still fading out
    } else {
      if (ov) ov.remove();
      await wait(300);
    }
    for (const [k, line] of lines.entries()) {
      if (k) await wait(260);
      for (const c of line) {
        if (done) return;
        c.classList.add('on'); c.after(caret);
        await wait(c.textContent === ' ' ? 24 : 28 + Math.random() * 22);
      }
    }
    if (done) return;
    await wait(550);                          // a short moment to read the slogan in the middle
    if (done) return;
    done = true;
    removeEventListener('keydown', finish);
    reveal();
    await wait(1600);
    caret.classList.add('fade');
    setTimeout(() => caret.remove(), 600);
  })();
})();

/* help page: live search over the questions and answers */
(() => {
  const input = document.getElementById('helpSearch');
  if (!input) return;
  const items = [...document.querySelectorAll('.hq')];
  const secs = [...document.querySelectorAll('.hsec:not(.hcontact)')];
  const none = document.getElementById('helpNone');
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const text = new Map(items.map(d => [d, norm(d.textContent)]));
  if (location.hash && document.querySelector(location.hash + '.hq')) document.querySelector(location.hash).open = true;
  input.addEventListener('input', () => {
    const words = norm(input.value).split(/\s+/).filter(Boolean).map(w => new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    let hits = 0;
    items.forEach(d => {
      const ok = words.every(w => w.test(text.get(d)));
      d.hidden = !ok; if (ok) hits++;
      d.open = words.length > 0 && ok && hits <= 3;
    });
    secs.forEach(s => { s.hidden = !s.querySelector('.hq:not([hidden])'); });
    none.hidden = hits > 0;
  });
})();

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

/* hero: iPad home screen with five feature previews, chosen by the buttons above it */
const hero = document.getElementById('heroPad');
if (hero) {
  const pad = hero.querySelector('.pad');
  const $ = q => pad.querySelector(q);
  const finger = $('.finger');
  const dim = $('.dim'), sheet = $('.msheet'), sqv = $('.sqv'), hint = $('.hint'), app = $('.appview'), av2 = $('.av2'), fbn = $('.fbn');
  const title = $('.mt'), vtag = $('.mv'), addr = sqv.querySelector('.addr'), xt = $('.xt'), notes = app.querySelector('.ntext');
  const panes = [...pad.querySelectorAll('.pane')];
  const tabs = [...document.querySelectorAll('.dtabs button')];
  const cap = document.querySelector('.dcap');
  const CAPS = {
    urls: 'SquareOpener: your saved sites open in a small square, not saved to your browser history. Tap outside to close it.',
    express: 'Express URLs: type an address or a search and go. Nothing is saved.',
    trend: 'Preview of 6.0 (not in 5.3.2 yet). Trending URLs: the most opened sites, checked on your iPad first; the ones that don\'t work are removed.',
    fast: 'FastOpener: run SafeBrowser while you are in an app and tap FastOpener. The app is saved, and a banner takes you back any time.',
    prof: 'Preview of 6.0 (not in 5.3.2 yet). Profiles: everyone on the iPad gets their own SafeBrowser, with an optional password.'
  };
  const ORDER = ['urls', 'express', 'trend', 'fast', 'prof'];
  let gen = 0, auto = true;
  const STOP = {};

  const park = () => { finger.style.transition = 'none'; finger.style.left = '62%'; finger.style.top = '112%'; void finger.offsetWidth; finger.style.transition = ''; };
  const leave = () => { finger.style.top = '112%'; };
  const pane = name => panes.forEach(p => {
    if (p.dataset.p === name) p.className = 'pane';
    else if (p.className === 'pane') p.className = 'pane left';
  });
  const say = t => { hint.textContent = t; hint.classList.add('on'); };
  function reset(name) {
    [dim, hint].forEach(e => e.classList.remove('on'));
    sheet.classList.remove('open'); sqv.classList.remove('open', 'play'); app.classList.remove('open'); av2.classList.remove('open'); fbn.classList.remove('on', 'hit');
    panes.forEach(p => { p.className = p.dataset.p === 'menu' ? 'pane' : 'pane off'; });
    pad.querySelectorAll('.hit,.on.pc,.f').forEach(e => e.classList.remove('hit', 'on', 'f'));
    pad.querySelectorAll('.tb i').forEach(i => { i.style.width = '0'; });
    pad.querySelectorAll('.trow').forEach(r => { r.classList.remove('chk', 'ok', 'x', 'gone'); const em = r.querySelector('em'); em.textContent = r.dataset.r; em.classList.remove('pop'); });
    title.textContent = 'SafeBrowser'; const v6 = name === 'trend' || name === 'prof'; pad.classList.toggle('v6', v6); vtag.textContent = v6 ? '6.0 preview' : '5.3.2'; xt.textContent = ''; notes.textContent = '';
    park();
  }

  async function run(name) {
    const my = ++gen;
    const w = ms => wait(ms).then(() => { if (my !== gen) throw STOP; });
    const at = el => { const a = pad.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2]; };
    async function tapXY(x, y) {
      finger.style.left = x + 'px'; finger.style.top = y + 'px';
      await w(720);
      if (finger.animate) finger.animate([{ transform: 'scale(1)' }, { transform: 'scale(.72)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      const ring = document.createElement('span');
      ring.className = 'ring'; ring.style.left = x + 'px'; ring.style.top = y + 'px';
      pad.appendChild(ring);
      if (ring.animate) ring.animate([{ transform: 'scale(.5)', opacity: .95 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => ring.remove();
      else setTimeout(() => ring.remove(), 650);
      await w(240);
    }
    const tap = el => tapXY(...at(el));
    async function openSB(firstPane = 'menu') {
      const icon = $('[data-t=sb]');
      await tap(icon.querySelector('i'));
      icon.classList.add('down'); await w(160); icon.classList.remove('down');
      panes.forEach(p => { p.className = p.dataset.p === firstPane ? 'pane' : 'pane off'; });
      dim.classList.add('on'); sheet.classList.add('open');
      await w(1000);
    }
    async function openRow(sel, paneName) { const r = $(sel); await tap(r); r.classList.add('hit'); await w(250); pane(paneName); await w(800); }
    async function square(url, msg, pre, after) {
      addr.textContent = url;
      sheet.classList.remove('open'); sqv.classList.add('open', 'play'); leave();
      await w(1200);
      if (pre) { say(pre); await w(2600); }
      say(msg); await w(1800);
      await tapXY(pad.clientWidth * .12, pad.clientHeight * .62);
      sqv.classList.remove('open'); dim.classList.remove('on'); hint.classList.remove('on');
      await w(500); leave();
      if (after) { say(after); await w(2200); hint.classList.remove('on'); }
      await w(1200);
    }

    const S = {
      async urls() {
        await openSB();
        await openRow('[data-t=urls]', 'sites');
        const site = $('[data-t=site]'); await tap(site); site.classList.add('hit'); await w(250);
        await square('wikipedia.org', 'Tap outside the square to close it', 'Not saved to your browser history.', 'Gone, and nothing in your history');
      },
      async express() {
        await openSB();
        await openRow('.mrow:nth-child(2)', 'express');
        for (const ch of 'weather tomorrow') { xt.textContent += ch; await w(75); }
        await w(300);
        const go = $('.xgo'); await tap(go); go.classList.add('hit'); await w(200);
        await square('google.com/search?q=weather+tomorrow', 'Nothing is saved. Tap outside to close');
      },
      async trend() {
        await openSB();
        await openRow('.mrow:nth-child(3)', 'trend');
        leave();
        const rows = [...pad.querySelectorAll('.trow')];
        for (const i of pad.querySelectorAll('.tb i')) { i.style.width = i.dataset.w + '%'; await w(110); }
        await w(500);
        say('Checking every site on this iPad…');
        for (const r of rows) {
          const em = r.querySelector('em');
          r.classList.add('chk'); em.textContent = ''; await w(420);
          if (r.dataset.x) {
            r.classList.add('x'); em.textContent = '✕'; await w(1100);
            r.classList.add('gone'); await w(500);
          } else { r.classList.add('ok'); em.textContent = '✓'; await w(90); }
        }
        await w(300);
        let n = 0;
        for (const r of rows) if (!r.dataset.x) { const em = r.querySelector('em'); em.textContent = ++n; em.classList.add('pop'); }
        say('2 sites removed: only working sites are shown');
        await w(1900);
        const row = $('[data-t=tsite]'); await tap(row); row.classList.add('hit'); await w(250);
        await square('khanacademy.org', 'Tap outside the square to close it');
      },
      async fast() {
        const origin = (view, icon) => {
          const a = pad.getBoundingClientRect(), r = icon.getBoundingClientRect();
          view.style.setProperty('--ox', ((r.left + r.width / 2 - a.left) / a.width * 100) + '%');
          view.style.setProperty('--oy', ((r.top + r.height / 2 - a.top) / a.height * 100) + '%');
        };
        const icons = [...pad.querySelectorAll('.grid .appi')];
        const music = icons.find(x => x.textContent.trim() === 'Music') || icons[7];
        origin(app, icons[0].querySelector('i')); origin(av2, music.querySelector('i'));
        app.classList.add('open'); say('You are writing in Notes');
        for (const ch of 'Shopping list\n- apples\n- bread\n- ') { notes.textContent += ch; await w(60); }
        await w(400);
        say('Still in Notes, you run SafeBrowser');
        await w(1500);
        dim.classList.add('on'); sheet.classList.add('open'); hint.classList.remove('on');
        await w(1100);
        const row = $('.mrow:nth-child(4)'); await tap(row); row.classList.add('hit'); await w(300);
        sheet.classList.remove('open'); dim.classList.remove('on'); leave();
        await w(350);
        fbn.classList.add('on'); say('Notes is saved. Use your iPad freely');
        await w(2000);
        finger.style.left = '50%'; finger.style.top = '97%'; await w(700);
        finger.style.top = '72%'; await w(300);
        app.classList.remove('open'); leave();
        await w(900);
        await tap(music.querySelector('i'));
        av2.classList.add('open'); leave(); say('Listening to music, the banner stays');
        await w(2400);
        await tap(fbn); fbn.classList.add('hit'); await w(200);
        fbn.classList.remove('on', 'hit'); av2.classList.remove('open'); app.classList.add('open'); leave();
        await w(500); say('One tap on the banner: back in Notes');
        for (const ch of 'milk') { notes.textContent += ch; await w(90); }
        await w(2000);
        hint.classList.remove('on'); app.classList.remove('open');
        await w(1000);
      },
      async prof() {
        title.textContent = 'Choose a profile'; vtag.textContent = '6.0 preview';
        await openSB('prof');
        const sam = $('[data-t=sam]'); await tap(sam); sam.classList.add('on'); leave();
        for (const d of pad.querySelectorAll('.pdots i')) { await w(260); d.classList.add('f'); }
        await w(500);
        title.textContent = 'SafeBrowser'; vtag.textContent = 'Sam · 6.0 preview'; pane('menu');
        say('Sam\'s own sites, stats and settings');
        await w(2400);
        hint.classList.remove('on'); sheet.classList.remove('open'); dim.classList.remove('on');
        await w(1200);
      }
    };

    tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.s === name));
    if (cap) cap.textContent = CAPS[name];
    reset(name);
    try {
      await onScreen(hero);
      await w(700);
      await S[name]();
    } catch (e) { if (e !== STOP) console.error(e); return; }
    if (my === gen) run(auto ? ORDER[(ORDER.indexOf(name) + 1) % ORDER.length] : name);
  }

  if (!still) tabs.forEach(b => b.addEventListener('click', () => { auto = false; run(b.dataset.s); }));
  if (visIO) visIO.observe(hero);
  park();
  if (still) { dim.classList.add('on'); sqv.classList.add('open'); tabs.forEach(b => b.addEventListener('click', () => { if (cap) cap.textContent = CAPS[b.dataset.s]; tabs.forEach(t => t.setAttribute('aria-pressed', t === b)); })); }
  else wait(300).then(() => run('urls'));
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

  if (kind === 'trend') {
    const rows = [...el.querySelectorAll('.trend > div')], stat = el.querySelector('.tstat');
    const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
    loop(el, async () => {
      rows.forEach(r => { r.className = ''; const em = r.querySelector('em'); em.textContent = r.dataset.r; em.className = ''; r.querySelector('.fill').style.width = '0%'; });
      stat.textContent = 'Most opened sites this week'; stat.className = 'tstat';
      await wait(400);
      for (const r of rows) { r.querySelector('.fill').style.width = r.querySelector('.fill').dataset.w + '%'; await wait(140); }
      await wait(900);
      stat.textContent = 'Checking every site on this iPad…'; stat.classList.add('busy');
      for (const r of rows) {
        const em = r.querySelector('em');
        r.classList.add('chk'); em.textContent = ''; await wait(450);
        if (r.dataset.x) { r.classList.add('x'); em.textContent = '✕'; await wait(1200); r.classList.add('gone'); await wait(550); }
        else { r.classList.add('ok'); em.textContent = '✓'; await wait(100); }
      }
      await wait(300);
      let n = 0;
      for (const r of rows) if (!r.dataset.x) { const em = r.querySelector('em'); em.textContent = ORD[n++]; em.className = 'pop'; }
      stat.textContent = '2 sites removed. You only see sites that work here.'; stat.className = 'tstat done';
      await wait(3800);
    });
  }

  if (kind === 'fast') {
    const [notes, sb] = el.querySelectorAll('.app'), cap = el.querySelector('.fo-caption'), ban = el.querySelector('.fbm');
    loop(el, async () => {
      ban.classList.remove('on'); notes.classList.add('on'); sb.classList.remove('on'); cap.textContent = 'You are writing in Notes.'; await wait(1800);
      sb.classList.add('on'); cap.textContent = 'Still in Notes, you run SafeBrowser and tap FastOpener.'; await wait(2400);
      sb.classList.remove('on'); notes.classList.remove('on'); ban.classList.add('on'); cap.textContent = 'SafeBrowser saves Notes and shows a small banner. Use your iPad freely.'; await wait(2600);
      ban.classList.add('hit'); await wait(250); ban.classList.remove('on', 'hit'); notes.classList.add('on'); cap.textContent = 'Tap the banner any time and you are back in Notes.'; await wait(2400);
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

  if (kind === 'perm') {
    const data = JSON.parse(el.querySelector('#pdata').textContent);
    const al = el.querySelector('.palert'), dom = el.querySelector('.pdom'), all = el.querySelector('.pall'), ex = el.querySelector('.pexp');
    const fin = el.querySelector('.pfinger'), scr = el.querySelector('.pscr'), done = [...el.querySelectorAll('.pdone span')];
    loop(el, async () => {
      done.forEach(d => d.classList.remove('ok'));
      for (let k = 0; k < data.length; k++) {
        const d = data[k];
        ex.classList.remove('on'); al.className = 'palert'; dom.textContent = d.d;
        await wait(350); al.classList.add('on');
        await wait(1700);
        const a = scr.getBoundingClientRect(), r = all.getBoundingClientRect();
        fin.style.left = (r.left - a.left + r.width / 2) + 'px'; fin.style.top = (r.top - a.top + r.height / 2) + 'px';
        await wait(700);
        all.classList.add('hit');
        if (fin.animate) fin.animate([{ transform: 'scale(1)' }, { transform: 'scale(.7)' }, { transform: 'scale(1)' }], { duration: 280 });
        await wait(250);
        all.classList.remove('hit'); al.classList.add('out'); fin.style.top = '115%';
        el.querySelector('.pwho').textContent = d.who + ': ' + d.what;
        el.querySelector('.pwhy').textContent = d.why;
        el.querySelector('.psent').textContent = 'Sent: ' + d.sent;
        await wait(250); ex.classList.add('on'); done[k].classList.add('ok');
        await wait(3600);
      }
      ex.classList.remove('on');
      await wait(1200);
    });
  }

  if (kind === 'hist') {
    const cmp = el.querySelector('.hcmp'), steps = [...el.querySelectorAll('.hsteps li')], cap = el.querySelector('.fo-caption');
    const step = (n, si, text) => { cmp.dataset.s = n; steps.forEach((li, k) => li.classList.toggle('on', k === si)); cap.textContent = text; };
    loop(el, async () => {
      step(0, 0, 'Both open wikipedia.org…'); await wait(700);
      step(1, 0, 'Left in a normal tab, right in SafeBrowser\'s square.'); await wait(2600);
      step(2, 1, 'Both are closed again.'); await wait(1500);
      step(3, 2, 'Now let\'s look at the history…'); await wait(1200);
      step(4, 2, 'The normal browser saved the visit. SafeBrowser left no history entry.'); await wait(4200);
    });
  }

  if (kind === 'instant') {
    const box = el.querySelector('.isaf'), f = el.querySelector('.finger'), cap = el.querySelector('.fo-caption');
    const mt = el.querySelector('.mt'), menu = el.querySelector('[data-p=menu]'), sites = el.querySelector('[data-p=sites]');
    const at = q => { const b = box.getBoundingClientRect(), r = el.querySelector(q).getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };
    const leave = () => { f.style.top = '115%'; };
    const tap = async q => {   /* same finger + white ring as the home page demo */
      const [x, y] = at(q);
      f.style.left = x + 'px'; f.style.top = y + 'px';
      await wait(720);
      if (f.animate) f.animate([{ transform: 'scale(1)' }, { transform: 'scale(.72)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      const ring = document.createElement('span');
      ring.className = 'ring'; ring.style.left = x + 'px'; ring.style.top = y + 'px';
      box.appendChild(ring);
      if (ring.animate) ring.animate([{ transform: 'scale(.5)', opacity: .95 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => ring.remove();
      else setTimeout(() => ring.remove(), 650);
      await wait(240);
    };
    const pane = p => { menu.classList.toggle('left', p === 'sites'); sites.classList.toggle('off', p !== 'sites'); mt.textContent = p === 'sites' ? 'Your URLs' : 'SafeBrowser'; };
    const set = (n, text) => { el.dataset.s = n; cap.textContent = text; };
    loop(el, async () => {
      f.style.transition = 'none'; f.style.left = '62%'; leave(); void f.offsetWidth; f.style.transition = '';
      pane('menu'); set(0, 'You are reading a page in Safari.'); await wait(1500);
      cap.textContent = 'Tap the Share button…'; await tap('.ishare');
      set(1, '…then tap SafeBrowser.'); await wait(700);
      await tap('.ia.sb i'); leave();
      set(2, 'URL saved successfully. Only the domain is kept: britannica.com.'); await wait(2600);
      set(3, 'SafeBrowser opens with its home menu.'); await wait(1300);
      await tap('.mrow[data-t=urls]'); leave();
      pane('sites'); set(4, 'SquareOpener shows the new site, britannica.com, at number 5.'); await wait(4200);
    });
  }

  if (kind === 'cloud') {
    const cmp = el.querySelector('.ccmp'), steps = [...el.querySelectorAll('.hsteps li')], cap = el.querySelector('.fo-caption');
    const step = (n, si, text) => { cmp.dataset.s = n; steps.forEach((li, k) => li.classList.toggle('on', k === si)); cap.textContent = text; };
    loop(el, async () => {
      step(0, 0, 'Both save wikipedia.org…'); await wait(700);
      step(1, 0, 'You save wikipedia.org on your iPad.'); await wait(1800);
      step(2, 1, 'The typical app sends it to its company\'s server. SafeBrowser writes a file to your own iCloud Drive.'); await wait(2200);
      step(3, 1, 'That server holds your account, password and history. Your iCloud Drive only holds your SafeBrowser file, locked to your Apple ID.'); await wait(3600);
      step(4, 2, 'Both reach your other iPad: one through the company, one through Apple\'s iCloud, like any file.'); await wait(2600);
      step(5, 2, 'Same result for you, but only the typical app hands your data to its maker.'); await wait(4200);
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

/* versions explorer */
const vx = document.querySelector('.vx'), vjson = document.getElementById('vdata');
if (vx && vjson) {
  const data = JSON.parse(vjson.textContent);
  const nodes = [...vx.querySelectorAll('.vn')], chips = [...vx.querySelectorAll('.vc')];
  const q = c => vx.querySelector(c);
  const main = q('.vmain'), fill = q('.vfill'), arc = q('.arc'), countEl = q('.vcount'), bar = q('.vbar i');
  const total = chips.length;
  let at = -1, shown = 0, auto = true;
  const STATE = { cur: 'Newest version · available now', plan: 'Planned · in development', future: 'Future' };
  function show(i) {
    const d = data[i], prev = at; at = i;
    nodes.forEach((n, k) => { n.classList.toggle('sel', k === i); n.classList.toggle('past', k < i); n.setAttribute('aria-pressed', k === i); });
    fill.style.width = (i / (data.length - 1) * 100) + '%';
    main.classList.add('swap');
    setTimeout(() => {
      const st = q('.vstate'); st.textContent = STATE[d.c] || 'Released'; st.className = 'vstate ' + d.c;
      const num = q('.vnum'); num.textContent = d.v; num.className = 'vnum ' + d.c;
      q('.vname').textContent = d.name; q('.vdesc').textContent = d.desc;
      q('.vnew').innerHTML = d.new.map((x, k) => `<span style="animation-delay:${k * 90}ms">${x}</span>`).join('');
      main.classList.remove('swap');
    }, still ? 0 : 180);
    q('.vsites').textContent = d.sites;
    q('.vtime').textContent = d.time ? String(d.time).replace('.', '.') + ' s' : '–';
    bar.style.width = d.time ? (d.time / 8.1 * 100) + '%' : '0';
    bar.classList.toggle('slow', d.time > 5);
    arc.style.strokeDasharray = (d.count / total * 100) + ' 100';
    const from = shown, to = d.count, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 600); countEl.textContent = Math.round(from + (to - from) * p); if (p < 1) requestAnimationFrame(step); };
    if (still) countEl.textContent = to; else requestAnimationFrame(step);
    shown = to;
    chips.forEach(c => {
      const on = c.dataset.v.includes(String(i)), was = prev >= 0 && c.dataset.v.includes(String(prev));
      c.classList.toggle('on', on); c.classList.toggle('soon', on && i >= 5);
      c.classList.remove('fresh'); if (on && !was && !still) { void c.offsetWidth; c.classList.add('fresh'); }
    });
  }
  nodes.forEach(n => n.addEventListener('click', () => { auto = false; show(+n.dataset.i); }));
  if (still) show(4);
  else {
    show(0);
    loop(vx, async () => { await wait(4300); if (auto) show((at + 1) % data.length); });
  }
}

if (still) {
  document.querySelectorAll('[data-demo=trend] .fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
  document.querySelectorAll('[data-demo=trend] [data-x]').forEach(r => r.classList.add('x'));
  document.querySelectorAll('[data-demo=urls] .urls li').forEach(r => r.classList.add(r.dataset.bad ? 'bad' : 'ok'));
  document.querySelectorAll('.hcmp').forEach(c => { c.dataset.s = 4; });
  document.querySelectorAll('.ccmp').forEach(c => { c.dataset.s = 5; });
  document.querySelectorAll('[data-demo=instant]').forEach(d => { d.dataset.s = 4; d.querySelector('[data-p=menu]').classList.add('left'); d.querySelector('[data-p=sites]').classList.remove('off'); d.querySelector('.mt').textContent = 'Your URLs'; d.querySelector('.fo-caption').textContent = 'Shared from Safari: URL saved successfully, and SquareOpener shows britannica.com at number 5.'; });
  document.querySelectorAll('[data-demo=cloud] .fo-caption').forEach(c => { c.textContent = 'Same result for you, but only the typical app hands your data to its maker.'; });
  document.querySelectorAll('.palert').forEach(a => a.classList.add('on'));
  document.querySelectorAll('.pdone span').forEach(d => d.classList.add('ok'));
}
}

/* download page: device + OS check (download.html) */
(() => {
  const box = document.getElementById('dlbox');
  if (!box) return;
  const ua = navigator.userAgent;
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPadOS Safari asks for the desktop site by default
  const isIPad = /iPad/.test(ua) || touchMac;
  const isIPhone = !isIPad && /iPhone|iPod/.test(ua);
  const isAndroid = /Android/i.test(ua) || /Android/i.test(plat);
  // Returns { v: [major, minor], sure }. iOS 26 freezes the OS token at 18_6, so only Safari's Version/ is exact there.
  const ver = () => {
    let m = ua.match(/Version\/(\d+)(?:\.(\d+))?/); // Safari: equals the iOS / iPadOS version
    if (m && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return { v: [+m[1], +(m[2] || 0)], sure: true };
    m = !touchMac && ua.match(/OS (\d+)[_.](\d+)/);
    if (!m) return null;
    const v = [+m[1], +m[2]];
    return { v, sure: !(v[0] === 18 && v[1] >= 6) };
  };
  const deskName = () => /Windows/.test(ua) || /Windows/.test(plat) ? 'a Windows PC' : /Macintosh/.test(ua) ? 'a Mac'
    : /CrOS/.test(ua) ? 'a Chromebook' : /Linux/.test(ua) ? 'a Linux computer' : 'a computer';
  let state = 'other', os = '';
  let unsure = false, major = 0;
  if (isIPad || isIPhone) {
    const r = ver(), name = isIPad ? 'iPadOS' : 'iOS', dev = isIPad ? 'ipad' : 'iphone';
    if (!r || !r.sure) { unsure = true; os = name; state = dev; }
    else {
      const [a, b] = r.v; major = a;
      os = `${name} ${a}${b ? '.' + b : ''}`;
      state = a >= 26 ? dev : a >= 15 ? 'wait' : 'old';
    }
  } else if (isAndroid) state = 'android';
  else if (/Windows|Macintosh|CrOS|Linux|X11/.test(ua)) { state = 'desktop'; os = deskName(); }
  const btns = [...document.querySelectorAll('.dlswitch button')];
  const show = (s, label) => {
    box.dataset.state = s;
    const el = box.querySelector(`.dls[data-s="${s}"] .dlos`);
    if (el && label) el.textContent = label;
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === s));
  };
  show(state, os);
  box.classList.toggle('unsure', unsure);
  const cc = document.getElementById('dlcompat');
  if (cc && major >= 15) {
    const col = major >= 26 ? 5 : Math.min(major, 18) - 14;
    cc.querySelectorAll(`.cells [data-c="${col}"]`).forEach(c => { c.classList.add('you'); c.title = 'Your device: ' + os; });
    cc.classList.add(major >= 26 ? 'you-now' : 'you-next');
  }
  const LABEL = { ipad: 'iPadOS 26 or later', iphone: 'iOS 26 or later', desktop: 'a computer', wait: 'An earlier iOS', old: 'An older iOS' };
  btns.forEach(b => b.addEventListener('click', () => { box.classList.toggle('unsure', b.dataset.v === state && unsure); show(b.dataset.v, b.dataset.v === state ? os : LABEL[b.dataset.v]); }));
  const copy = document.getElementById('copyLink');
  if (copy) copy.addEventListener('click', async () => {
    const link = box.querySelector('.dls[data-s="desktop"] a.txtlink').href;
    try { await navigator.clipboard.writeText(link); copy.textContent = 'Link copied'; }
    catch (e) { window.prompt('Copy this link:', link); }
  });
})();

/* contact page: email helper (builds a mailto link, sends nothing itself) */
(() => {
  const form = document.getElementById('kform');
  if (!form) return;
  const ua = navigator.userAgent;
  const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const isIPad = /iPad/.test(ua) || touchMac, isIPhone = !isIPad && /iPhone|iPod/.test(ua);
  let dev = 'Unknown device';
  if (isIPad || isIPhone) {
    const name = isIPad ? 'iPad' : 'iPhone', os = isIPad ? 'iPadOS' : 'iOS';
    let m = !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && ua.match(/Version\/(\d+)(?:\.(\d+))?/);
    let v = m ? m[1] + (m[2] && m[2] !== '0' ? '.' + m[2] : '') : '';
    if (!v && !touchMac) { m = ua.match(/OS (\d+)[_.](\d+)/); if (m && !(+m[1] === 18 && +m[2] >= 6)) v = m[1] + (m[2] !== '0' ? '.' + m[2] : ''); }
    dev = v ? `${name}, ${os} ${v}` : `${name} (${os} version unknown)`;
  } else if (/Android/i.test(ua)) dev = 'Android device';
  else if (/Windows/.test(ua)) dev = 'Windows PC';
  else if (/Macintosh/.test(ua)) dev = 'Mac';
  else if (/CrOS/.test(ua)) dev = 'Chromebook';
  else if (/Linux|X11/.test(ua)) dev = 'Linux computer';
  document.getElementById('kdev').textContent = dev;
  const msg = document.getElementById('kmsg');
  msg.addEventListener('input', () => msg.classList.remove('bad'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = msg.value.trim();
    if (!text) { msg.classList.add('bad'); msg.focus(); return; }
    const topic = (form.querySelector('input[name=topic]:checked') || {}).value || 'Question';
    const ver = document.getElementById('kver').value;
    const body = `${text}\n\n---\nDevice: ${dev}\nSafeBrowser version: ${ver}\n`;
    location.href = 'mailto:info@safebrowser.website?subject=' + encodeURIComponent(`SafeBrowser: ${topic}`) + '&body=' + encodeURIComponent(body);
  });
})();

/* website events: seasonal themes switched in the admin page (Events tab) and stored in events.json.
   Preview without switching: ?event=christmas (or ?event=none to hide it). */
(() => {
  const root = document.documentElement;
  const force = new URLSearchParams(location.search).get('event');
  const TREE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2 3.6h-1.2L16 10h-1.6l3.6 5H13v3h-2v-3H6l3.6-5H8l3.2-4.4H10z" fill="#7BE0A0"/><circle cx="12" cy="2.6" r="1.3" fill="#FFD54A"/><circle cx="10" cy="9" r=".9" fill="#FF6B6B"/><circle cx="14.2" cy="12.6" r=".9" fill="#FFD54A"/><rect x="11" y="18" width="2" height="3.5" rx=".5" fill="#C9A27A"/></svg>';
  const HAT = '<svg class="xhat" viewBox="0 0 30 26" aria-hidden="true"><path d="M3 20C6 9 13 3 21 4c3 .4 5 3 4.6 6.5-.2 1.8-1.4 2.2-2.4.8C21 8.5 18 8.6 16.5 11L12 19z" fill="#D6202F"/><rect x="1" y="18" width="18" height="6" rx="3" fill="#fff"/><circle cx="24.8" cy="12.4" r="3.2" fill="#fff"/></svg>';
  let on = false, raf = 0, bar = null, canvas = null, onVis = null, onSize = null;
  function start() {
    on = true; root.classList.add('ev-christmas');
    document.querySelectorAll('.brand').forEach(b => { if (!b.querySelector('.xhat')) b.insertAdjacentHTML('afterbegin', HAT); });
    if (sessionStorage.getItem('sbXbar') !== 'closed') {
      bar = document.createElement('div'); bar.className = 'xbar'; bar.setAttribute('role', 'note');
      bar.innerHTML = TREE + '<span><b>Merry Christmas from SafeBrowser!</b> Happy holidays and a safe new year.</span><button type="button" aria-label="Close the Christmas banner">×</button>';
      bar.querySelector('button').onclick = () => { sessionStorage.setItem('sbXbar', 'closed'); bar.remove(); bar = null; };
      document.body.prepend(bar);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas = document.createElement('canvas'); canvas.className = 'xsnow'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, flakes = [];
    const dark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    onSize = () => {
      const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(90, W * H / 16000));
      while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, s: .35 + Math.random() * .9, p: Math.random() * 6.3 });
      flakes.length = n;
    };
    onSize(); addEventListener('resize', onSize);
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
    if (onSize) removeEventListener('resize', onSize);
    if (onVis) document.removeEventListener('visibilitychange', onVis);
  }
  const apply = ev => {
    const want = force ? force === 'christmas' : !!(ev && ev.christmas && ev.christmas.on);
    if (want && !on) start(); else if (!want && on) stop();
  };
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem('sbEvents') || 'null'); } catch (e) {}
  apply(cached);
  fetch('events.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(ev => { if (!ev) return; try { localStorage.setItem('sbEvents', JSON.stringify(ev)); } catch (e) {} apply(ev); })
    .catch(() => {});
})();
