{
const doc = document.documentElement;
doc.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* mobile menu */
const nav = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-btn');
if (nav && menuBtn) menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

/* reveal on scroll */
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px' }) : null;
document.querySelectorAll('.rv').forEach(el => revealIO ? revealIO.observe(el) : el.classList.add('in'));

/* visibility tracking for demos: loops only run while on screen */
const seen = new WeakMap();
const visIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => seen.set(e.target, e.isIntersecting));
}, { threshold: .25 }) : null;
const onScreen = async el => { while (visIO && !seen.get(el)) await wait(300); };
function loop(el, fn) {
  if (visIO) visIO.observe(el);
  if (still) return;
  (async () => { await wait(200); for (;;) { await onScreen(el); await fn(); } })();
}

/* counters */
document.querySelectorAll('[data-count]').forEach(el => {
  const end = +el.dataset.count, suf = el.dataset.suffix || '';
  if (still || !revealIO) { el.textContent = end + suf; return; }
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

/* floating sparks behind hero */
document.querySelectorAll('.sparks').forEach(box => {
  if (still) return;
  let s = 7;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('i');
    d.style.left = (rnd() * 100) + '%';
    d.style.top = (20 + rnd() * 80) + '%';
    const size = 3 + rnd() * 5;
    d.style.width = d.style.height = size + 'px';
    box.appendChild(d);
    d.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: .55, offset: .4 }, { transform: 'translateY(-160px)', opacity: 0 }],
      { duration: 5000 + rnd() * 5000, delay: rnd() * 4000, iterations: Infinity, easing: 'ease-in-out' });
  }
});

/* iPad demos: views + a finger that taps */
function show(pad, name) {
  pad.querySelectorAll('.view').forEach(v => { v.hidden = v.dataset.v !== name; });
  pad.querySelectorAll('.hit').forEach(h => h.classList.remove('hit'));
}
async function tap(pad, el) {
  const f = pad.querySelector('.finger'), s = pad.querySelector('.scr').getBoundingClientRect(), r = el.getBoundingClientRect();
  f.classList.add('on');
  f.style.transform = `translate(${r.left - s.left + Math.min(70, r.width / 2)}px,${r.top - s.top + r.height / 2}px)`;
  await wait(700);
  f.classList.remove('press'); void f.offsetWidth; f.classList.add('press');
  el.classList.add('hit');
  await wait(450);
}
const hide = pad => pad.querySelector('.finger').classList.remove('on');

const hero = document.getElementById('heroPad');
if (hero) loop(hero, async () => {
  show(hero, 'home'); await wait(1300);
  await tap(hero, hero.querySelector('[data-t=urls]'));
  const rows = [...hero.querySelectorAll('[data-v=list] .urls li')];
  rows.forEach(r => r.classList.remove('ok'));
  show(hero, 'list'); hide(hero);
  for (const r of rows) { await wait(420); r.classList.add('ok'); }
  await wait(600);
  await tap(hero, rows[1]);
  const web = hero.querySelector('[data-v=web]');
  web.classList.remove('play'); void web.offsetWidth;
  show(hero, 'web'); web.classList.add('play'); hide(hero);
  await wait(2600);
  await tap(hero, hero.querySelector('[data-t=done]'));
  hide(hero);
});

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
    el.querySelectorAll('.fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
    await wait(3600);
    el.querySelectorAll('.fill').forEach(f => { f.style.width = '0'; });
    await wait(1300);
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

  if (kind === 'plug') loop(el, async () => {
    const ps = [...el.querySelectorAll('.plug')];
    ps.forEach(p => p.classList.remove('in'));
    await wait(500);
    for (const p of ps) { p.classList.add('in'); await wait(220); }
    await wait(3200);
  });
});

if (still) document.querySelectorAll('[data-demo=trend] .fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
if (still) document.querySelectorAll('[data-demo=urls] .urls li, #heroPad .urls li').forEach(r => r.classList.add(r.dataset.bad ? 'bad' : 'ok'));
if (still) document.querySelectorAll('.plug').forEach(p => p.classList.add('in'));
}
