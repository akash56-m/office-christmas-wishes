import * as art from './art.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const form = $('#form'), wish = $('#wish');

/* ---------- Put the drawings in place ---------- */
$('#badge').innerHTML = art.badge();
$('#scene').innerHTML = art.scene();
$('#santa').innerHTML = art.sleigh();
$('#reindeer').innerHTML = art.reindeer();
$('#letter').insertAdjacentHTML('beforebegin', `<div class="hooves" aria-hidden="true">${art.hooves()}</div>`);
$('#stamp').innerHTML = art.stamp();
$('#globe-art').innerHTML = art.globe();
$('#train').innerHTML = art.train();
$('#robin').innerHTML = art.robin();
$('#empty-art').innerHTML = art.ornament('star');
$('#idea').innerHTML = `${art.icons.idea}Give me an idea`;
$('#find').insertAdjacentHTML('afterbegin', art.icons.search);
$('#search').insertAdjacentHTML('beforebegin', art.icons.search);
document.querySelectorAll('[data-charm]').forEach(c => { c.innerHTML = art.ornament(c.dataset.charm); });
$('#stars').innerHTML = Array.from({ length: 34 }, (_, i) => {
  const s = rand(2.4, 5);
  return `<i style="left:${rand(1, 99).toFixed(1)}%;top:${rand(9, 52).toFixed(1)}%;width:${s}px;height:${s}px;animation-delay:${(-i * .37).toFixed(1)}s"></i>`;
}).join('');
$('#picks').innerHTML = Object.entries(art.ORNAMENT_NAMES)
  .map(([v, t], i) => `<label><input type="radio" name="ornament" id="ornament-${v}" value="${v}"${i ? '' : ' checked'}><span class="tile">${art.ornament(v)}</span><span class="pick-name">${t}</span></label>`).join('');

// Title letters drop in one after another. Screen readers get the plain sentence.
{
  const h = $('#title'), text = h.textContent;
  let n = 0;
  h.setAttribute('aria-label', text);
  h.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i style="animation-delay:${n++ * 22}ms">${c}</i>`).join('')}</span>`).join(' ');
  h.addEventListener('pointerover', e => { if (e.target.tagName === 'I') { e.target.style.animationDelay = '0s'; e.target.classList.add('hop'); } });
  h.addEventListener('animationend', e => e.target.classList.remove('hop'));
}

function drawGarland() {
  const w = root.clientWidth, n = Math.max(3, Math.round(w / 180)), span = w / n, colors = ['#ff5a4d', '#ffc53d', '#6fe0b5', '#8fdcff', '#ffffff'];
  let wire = 'M0 2', bulbs = '';
  for (let i = 0; i < n; i++) {
    wire += `q${span / 2} 46 ${span} 0`;
    for (let k = 0; k < 4; k++) {
      const t = (k + .5) / 4, x = i * span + span * t, y = 2 + 92 * t * (1 - t), j = i * 4 + k;
      bulbs += `<g class="bulb" style="animation-delay:${-(j % 7) * .4}s,${-(j % 5) * .4}s"><rect x="${x - 3.5}" y="${y - 2}" width="7" height="7" rx="2" fill="#0a303d"/><path d="M${x - 5} ${y + 5}h10q4 9-5 16-9-7-5-16z" fill="${colors[j % 5]}"/></g>`;
    }
  }
  $('#garland').innerHTML = `<svg viewBox="0 0 ${w} 60" style="height:60px"><path d="${wire}" fill="none" stroke="#0a303d" stroke-width="3"/>${bulbs}</svg>`;
}
drawGarland();

/* ---------- Motion: on, paused, or calm because the device asks for less ---------- */
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motion = lessMotion.matches ? 'calm' : 'on';
const moving = () => motion === 'on';
function setMotion(next) {
  motion = next;
  root.classList.toggle('calm', next === 'calm');
  root.classList.toggle('paused', next === 'paused');
  $('#motion').innerHTML = moving() ? `${art.icons.pause}<span>Pause animations</span>` : `${art.icons.play}<span>Play animations</span>`;
  wake();
}
$('#motion').addEventListener('click', () => setMotion(moving() ? 'paused' : 'on'));
lessMotion.addEventListener?.('change', e => setMotion(e.matches ? 'calm' : 'on'));

// Anything off screen stops moving, and each block pops in the first time it appears.
const onScreen = new Set();
const watcher = new IntersectionObserver(list => {
  for (const e of list) { e.target.classList.toggle('off', !e.isIntersecting); onScreen[e.isIntersecting ? 'add' : 'delete'](e.target); }
}, { rootMargin: '80px' });
document.querySelectorAll('.hero, .write, .wall, .night').forEach(s => watcher.observe(s));
const greet = el => { el.classList.add('enter'); el.addEventListener('animationend', x => { if (['rise-in', 'settle', 'shine', 'peek', 'land'].includes(x.animationName)) el.classList.remove('enter'); }); };
const greeter = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { greeter.unobserve(e.target); greet(e.target); } });
document.querySelectorAll('[data-enter]').forEach(b => greeter.observe(b));

/* ---------- Snow, sparkles and confetti on one canvas; the globe's snow on another ---------- */
const sky = $('#snow'), g = sky.getContext('2d');
const jar = $('#globe-snow'), j = jar.getContext('2d');
let W = 0, H = 0, flakes = [], bits = [], wind = 0, windGoal = 0, swirl = 0, running = false, last = 0;
let lite = (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2, frames = 0, slowFrames = 0;
root.classList.toggle('lite', lite);
const jarFlakes = Array.from({ length: 80 }, () => ({ x: rand(-.7, .7), y: rand(-.7, .7), r: rand(1.2, 3), v: rand(.05, .14), p: rand(0, 6.28) }));

function sizeCanvases() {
  const dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 1.5);
  W = sky.clientWidth; H = sky.clientHeight;
  sky.width = W * dpr; sky.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const goal = Math.round(Math.min(lite ? 45 : 150, W * H / (lite ? 16000 : 8500)));
  flakes = flakes.slice(0, goal).filter(f => f.x < W && f.y < H);
  while (flakes.length < goal) { const z = rand(.35, 1); flakes.push({ x: rand(0, W), y: rand(0, H), r: 1 + z * 3, v: 22 + z * 52, z, p: rand(0, 6.28) }); }
}
function sizeJar() {
  const dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 2), s = jar.clientWidth;
  jar.width = jar.height = Math.max(1, s * dpr); j.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function goLite() { lite = true; root.classList.add('lite'); sizeCanvases(); sizeJar(); }

function burst(x, y, n, kind = 'snow') {
  if (!moving()) return;
  const party = kind === 'party', colors = party ? ['#ffc53d', '#ffffff', '#6fe0b5', '#ff8f7a', '#8fdcff'] : ['#ffffff'];
  if (party) { sky.classList.add('front'); setTimeout(() => sky.classList.remove('front'), 2200); }
  for (let i = 0; i < n && bits.length < 260; i++) {
    const a = rand(0, 6.28), s = rand(50, party ? 430 : 190);
    bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (party ? 190 : 50), r: rand(2, party ? 6 : 4), life: 1, fade: rand(.5, 1.1), c: colors[i % colors.length], spin: rand(-6, 6), a, square: party && i % 2 });
  }
  wake();
}
function frame(now) {
  if (!moving() || document.hidden) { running = false; return; }
  const gap = last ? now - last : 16, dt = Math.min(.05, gap / 1000);
  last = now;
  // If this device cannot keep up, drop the small background details once.
  if (!lite && frames < 150 && ++frames > 30) { if (gap > 30) slowFrames++; if (frames === 150 && slowFrames > 60) goLite(); }
  wind += (windGoal - wind) * dt * 1.5;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#fff';
  for (const f of flakes) {
    f.p += dt; f.y += f.v * dt; f.x += (Math.sin(f.p) * 14 + wind * 90 * f.z) * dt;
    if (f.y > H + 6) { f.y = -6; f.x = rand(0, W); }
    if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
    g.globalAlpha = .4 + f.z * .5;
    g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fill();
  }
  bits = bits.filter(b => b.life > 0);
  for (const b of bits) {
    b.life -= dt * b.fade; b.vy += 420 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
    g.globalAlpha = Math.max(0, Math.min(1, b.life * 2)); g.fillStyle = b.c;
    if (b.square) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); g.restore(); }
    else { g.beginPath(); g.arc(b.x, b.y, b.r * .8, 0, 6.29); g.fill(); }
  }
  g.globalAlpha = 1;
  if (jarSeen) {
    const s = jarSize, h = s / 2;
    swirl *= 1 - dt * .55;
    j.clearRect(0, 0, s, s); j.fillStyle = '#fff'; j.globalAlpha = .9;
    for (const f of jarFlakes) {
      f.p += dt * 1.4;
      f.x += (Math.sin(f.p) * .03 - f.y * swirl * 2.2) * dt; f.y += (f.v * (1 - Math.min(1, swirl)) + f.x * swirl * 2.2) * dt;
      if (Math.hypot(f.x, f.y) > .97) {
        if (swirl > .15) { f.x *= .94; f.y *= .94; } else { f.x = rand(-.75, .75); f.y = -Math.sqrt(.9 - f.x * f.x); }
      }
      j.beginPath(); j.arc(h + f.x * h, h + f.y * h, f.r * Math.max(.7, s / 420), 0, 6.29); j.fill();
    }
  }
  requestAnimationFrame(frame);
}
function wake() { if (!running && moving() && !document.hidden) { running = true; last = 0; requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake);

let jarSeen = false, jarSize = 1;
new IntersectionObserver(([e]) => { jarSeen = e.isIntersecting; }).observe(jar);
new ResizeObserver(() => { jarSize = jar.clientWidth; sizeJar(); }).observe(jar);
let resizeTimer, lastWidth = innerWidth;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    // Phones change the height each time the address bar slides away; the snow need not restart for that.
    if (sky.clientWidth !== W || Math.abs(sky.clientHeight - H) > 160) sizeCanvases();
    if (innerWidth !== lastWidth) { lastWidth = innerWidth; drawGarland(); }
  }, 150);
});
sizeCanvases();
setMotion(motion);

/* ---------- Eyes follow the pointer, or the words being typed ---------- */
const eyes = [...document.querySelectorAll('[data-eyes]')];
const layers = [...document.querySelectorAll('[data-depth]')];
let look = null, lookQueued = false, trail = 0;
function lookAt(x, y) {
  look = [x, y];
  if (lookQueued || motion === 'paused') return;
  lookQueued = true;
  requestAnimationFrame(() => {
    lookQueued = false;
    const boxes = eyes.map(e => e.getBoundingClientRect());
    eyes.forEach((e, i) => {
      const b = boxes[i], dx = look[0] - b.x - b.width / 2, dy = look[1] - b.y - b.height / 2, d = Math.hypot(dx, dy) || 1, m = e.dataset.eyes * Math.min(1, d / 90);
      e.setAttribute('transform', `translate(${(dx / d * m).toFixed(1)} ${(dy / d * m).toFixed(1)})`);
    });
  });
}
const typingIn = el => el?.matches?.('#name, #department, #wish');
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  if (!typingIn(document.activeElement)) lookAt(e.clientX, e.clientY);
  windGoal = (e.clientX / innerWidth - .5) * 1.4;
  if (!moving() || lite) return;
  if (onScreen.has($('.hero'))) for (const l of layers) l.style.transform = `translateX(${((.5 - e.clientX / innerWidth) * l.dataset.depth).toFixed(1)}px)`;
  if (e.timeStamp - trail > 70 && bits.length < 120) { trail = e.timeStamp; bits.push({ x: e.clientX, y: e.clientY + 8, vx: rand(-14, 14), vy: rand(-10, 20), r: rand(1.5, 3.2), life: .8, fade: 1.1, c: '#fff', spin: 0, a: 0 }); }
}, { passive: true });
addEventListener('pointerdown', e => { if (!e.target.closest('input, textarea, label')) burst(e.clientX, e.clientY, 9); }, { passive: true });

/* ---------- Countdown ---------- */
let today = new Date().toDateString();
function tick() {
  const now = new Date(), y = now.getFullYear(), late = now.getMonth() === 11 && now.getDate() >= 25;
  $('#count').hidden = late; $('#merry').hidden = !late;
  if (now.toDateString() !== today) { today = now.toDateString(); cards.clear(); draw(); } // "Sent today" is now yesterday
  if (late) { $('#merry span').textContent = now.getDate() === 25 ? 'Today is the day.' : 'And a happy new year.'; return; }
  const s = Math.max(0, Math.floor((new Date(y, 11, 25) - now) / 1000));
  for (const [id, v] of [['d', Math.floor(s / 86400)], ['h', Math.floor(s / 3600) % 24], ['m', Math.floor(s / 60) % 60], ['s', s % 60]]) {
    const el = $('#cd-' + id), t = String(v);
    if (el.textContent !== t) { el.textContent = t; el.nextElementSibling.textContent = id === 'd' ? (v === 1 ? 'day' : 'days') : id === 'h' ? (v === 1 ? 'hour' : 'hours') : el.nextElementSibling.textContent; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }
}
tick();
setInterval(tick, 1000);

/* ---------- Characters you can tap ---------- */
const play = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
const snowman = $('#snowman');
const hello = () => { play(snowman, 'jump'); const b = snowman.getBoundingClientRect(); burst(b.x + b.width / 2, b.y + 30, 24); chime([76, 79, 84]); };
snowman.addEventListener('click', hello);
snowman.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hello(); } });

$('#santa').addEventListener('click', () => {
  const hero = $('.hero'), h = hero.getBoundingClientRect(), s = $('#santa').getBoundingClientRect();
  if (hero.querySelectorAll('.dropped').length > 7) return;
  const box = document.createElement('div');
  box.className = 'dropped';
  box.innerHTML = art.looseGift();
  const x = Math.max(8, Math.min(h.width - 62, s.x + s.width * .16)), top = s.bottom - h.top - 40, floor = h.height - 118 - rand(0, 34);
  box.style.left = x + 'px'; box.style.top = floor + 'px';
  hero.append(box);
  chime([72, 76]);
  if (moving()) {
    const fall = floor - top, sway = rand(16, 40);
    box.animate([
      { transform: `translate(0, ${-fall}px) scale(.4)` }, { transform: `translate(${sway}px, ${-fall * .7}px) rotate(9deg)`, offset: .3 },
      { transform: `translate(${-sway}px, ${-fall * .35}px) rotate(-9deg)`, offset: .65 }, { transform: 'none' },
    ], { duration: 2600, easing: 'ease-in-out' });
    setTimeout(() => { const b = box.getBoundingClientRect(); if (b.width) burst(b.x + 27, b.bottom, 16); }, 2600);
  }
  setTimeout(() => box.remove(), 9000);
});

/* ---------- Wishes: ornaments on the tree, cards on the string ---------- */
const MINE = 'my-wishes', USED = 'removed-once', PAGE = innerWidth < 640 ? 6 : 12;
const wishes = new Map(), cards = new Map(), tree = [], hung = document.getElementById('hung');
const string = $('#cards'), search = $('#search');
// This browser keeps the key of each wish sent from it. Only that key can remove the wish.
const stored = () => { try { const s = JSON.parse(localStorage.getItem(MINE)); return s && typeof s === 'object' ? s : {}; } catch { return {}; } };
let sending = false, waiting = [], hintTimer, toastTimer, limit = PAGE, mine = stored();

const say = (text, forMs, quiet) => {
  clearTimeout(hintTimer);
  $('#live').setAttribute('aria-live', quiet ? 'off' : 'polite');
  $('#live').textContent = text;
  if (forMs) hintTimer = setTimeout(() => say('Tap the globe to shake it.', 0, true), forMs);
};
function shakeGlobe(power = 1.6) { swirl = Math.min(2.4, swirl + power); if (moving()) play($('#globe'), 'shaken'); }
$('#globe').addEventListener('click', () => { shakeGlobe(); chime([79, 83, 86, 91]); });

function hang({ seq, ornament }, fresh) {
  let slot = art.SLOTS.findIndex((_, i) => !tree.some(t => t.slot === i));
  if (slot < 0) { const old = tree.shift(); old.el.remove(); slot = old.slot; }
  hung.insertAdjacentHTML('beforeend', art.hungOrnament(art.SLOTS[slot], ornament));
  const el = hung.lastElementChild;
  if (fresh && moving()) el.querySelector('.fall').classList.add('new');
  tree.push({ seq, slot, el });
}

// Accents, capitals, invisible marks and the kind of quote do not matter when searching: "zoe" finds "Zo\u00eb".
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f\u093c\u200b-\u200d]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').toLowerCase();
const isOrnament = v => Object.keys(art.ORNAMENT_NAMES).includes(v);
const many = n => `${n.toLocaleString()} ${n === 1 ? 'wish' : 'wishes'}`;
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const when = iso => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? `today at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : `on ${d.toLocaleDateString([], { day: 'numeric', month: 'long' })}`;
};
// Everything a person typed goes in as plain text, never as HTML.
function card(w) {
  if (cards.has(w.seq)) return cards.get(w.seq);
  const li = make('li', 'card'), tag = make('div', 'tag'), who = make('div', 'who'), tile = make('span', 'tile'), person = make('div'), foot = make('div', 'foot'), own = Boolean(mine[w.seq]);
  li.style.setProperty('--c', ['var(--red)', 'var(--pine)', 'var(--gold)', 'var(--night)'][w.seq % 4]);
  tile.innerHTML = art.ornament(w.ornament);
  person.append(make('h3', '', w.name));
  if (w.department) person.append(make('p', 'dept', w.department));
  who.append(tile, person);
  foot.append(make('span', '', `Sent ${own ? 'by you ' : ''}${when(w.at)}`));
  if (own) {
    li.classList.add('mine');
    const b = make('button', 'remove', 'Remove');
    b.type = 'button';
    b.addEventListener('click', () => removeWish(w, b));
    foot.append(b);
  }
  tag.append(who, make('p', 'words', w.wish), foot);
  li.append(make('span', 'peg'), tag);
  cards.set(w.seq, li);
  greeter.observe(li);
  return li;
}

// Each person can remove one wish. There are no accounts, so this browser remembers it. Undo gives the chance back.
let usedUp = false;
const mayRemove = () => { try { return !usedUp && !localStorage.getItem(USED); } catch { return !usedUp; } };
const noteRemoval = on => { usedUp = on; try { if (on) localStorage.setItem(USED, '1'); else localStorage.removeItem(USED); } catch { /* storage is off */ } };

function draw() {
  const total = wishes.size, typed = search.value.trim(), terms = fold(typed).split(/\s+/).filter(Boolean);
  const has = text => terms.every(t => text.includes(t));
  const found = [...wishes.values()].filter(w => has(w.text)).sort((a, b) => b.seq - a.seq);
  // People whose name matches come before wishes that only mention the word.
  if (terms.length) found.sort((a, b) => has(b.who) - has(a.who));
  const shown = found.slice(0, limit).map(card);
  shown.forEach((el, i) => { if (string.children[i] !== el) string.insertBefore(el, string.children[i] || null); });
  while (string.children.length > shown.length) string.lastElementChild.remove();
  string.classList.toggle('once', !mayRemove());

  $('#plate').textContent = total ? `${many(total)} so far` : 'Be the first to wish';
  $('#found').setAttribute('aria-live', terms.length ? 'polite' : 'off');
  $('#found').classList.toggle('unseen', total > 0 && !found.length); // the message below says it, this is for screen readers
  $('#found').textContent = !total ? '' : !found.length ? 'No wish found' : terms.length ? `${many(found.length)} for \u201c${typed}\u201d` : `${many(total)}, newest first`;
  $('#more').hidden = found.length <= limit;
  $('#more').textContent = `Show ${Math.min(PAGE, found.length - limit)} more`;
  $('#empty').hidden = found.length > 0;
  $('#empty-text').textContent = total ? `No wish found for \u201c${typed}\u201d. Check the spelling, or try a department.` : 'No wishes yet. Yours could be the first.';
  $('#empty-write').hidden = total > 0;
}
function put(w, fresh) {
  if (!isOrnament(w.ornament)) w.ornament = 'bauble';
  const was = wishes.get(w.seq);
  if (was && ['name', 'department', 'wish', 'ornament'].every(k => was[k] === w[k])) return false;
  if (was) drop(w.seq); // its sender corrected it
  w.who = fold(w.name);
  w.text = fold(`${w.name} ${w.department} ${w.wish}`);
  wishes.set(w.seq, w);
  hang(w, fresh);
  return true;
}
function drop(seq) {
  wishes.delete(seq);
  cards.delete(seq);
  const i = tree.findIndex(t => t.seq === seq);
  if (i >= 0) tree.splice(i, 1)[0].el.remove();
}
function sync(all) {
  const keep = new Set(all.map(w => w.seq));
  for (const seq of [...wishes.keys()]) if (!keep.has(seq)) drop(seq);
  all.forEach(w => put(w, false));
  draw();
}
function arrive(w) {
  const own = Boolean(mine[w.seq]), plain = own && cards.get(w.seq)?.querySelector('.remove') === null;
  if (plain) cards.delete(w.seq); // drawn before this page knew whose it was: draw it again, with a Remove button
  if (!put(w, true) && !plain) return;
  draw();
  if (!own) say(`${w.name} just hung a wish on the tree.`, 8000, true);
}

search.addEventListener('input', () => { limit = PAGE; draw(); if (moving()) play($('#robin'), 'hop'); });
$('#finder').addEventListener('submit', e => { e.preventDefault(); if (matchMedia('(hover: none)').matches) search.blur(); });
$('#find').addEventListener('click', e => {
  // With a keyboard at hand, start typing straight away. On a phone it would only cover the list.
  if (!matchMedia('(hover: hover)').matches) return;
  e.preventDefault();
  $('#wall').scrollIntoView();
  search.focus({ preventScroll: true });
});
$('#more').addEventListener('click', () => {
  const first = limit;
  limit += PAGE;
  draw();
  if ($('#more').hidden) { string.children[first].tabIndex = -1; string.children[first].focus({ preventScroll: true }); }
});

function toast(text, undo) {
  const box = $('#toast'), b = $('#undo');
  clearTimeout(toastTimer);
  $('#toast-text').textContent = text;
  b.hidden = !undo;
  b.onclick = async () => { b.hidden = true; try { await undo(); } catch (e) { toast(e.message, undo); } };
  box.hidden = false;
  // Follow the Remove button that was just pressed, but never pull someone away from what they are typing.
  if (undo && document.activeElement === document.body) b.focus({ preventScroll: true });
  toastTimer = setTimeout(() => { if (box.contains(document.activeElement)) $('#wall').focus({ preventScroll: true }); box.hidden = true; }, undo ? 12000 : 5000);
}
async function removeWish(w, button) {
  // Another tab of this browser may have removed one in the meantime.
  if (!mayRemove()) { draw(); toast('You can remove a wish only once, and you already have.'); return; }
  usedUp = true; // so that no second one can go while this one is under way
  button.disabled = true;
  button.textContent = 'Removing';
  draw();
  try {
    await post('/api/wishes/remove', { key: mine[w.seq] });
    noteRemoval(true);
    drop(w.seq);
    draw();
    toast('Your wish was removed. You can do this only once.', async () => {
      const back = await post('/api/wishes/remove', { key: mine[w.seq], undo: true });
      noteRemoval(false);
      put(back, true);
      draw();
      if (document.activeElement === document.body) cards.get(w.seq)?.querySelector('.remove')?.focus({ preventScroll: true });
      toast('Your wish is back.');
    });
  } catch (e) { usedUp = false; button.disabled = false; button.textContent = 'Remove'; draw(); toast(e.message); }
}

// Live updates. If this network blocks them, ask every 30 seconds instead.
const later = f => { if (sending) waiting.push(f); else f(); };
let line, heard = false, retry = 4000, lostTimer;
function listen() {
  line?.close();
  line = new EventSource('/api/events');
  line.addEventListener('sync', e => { heard = true; retry = 4000; clearTimeout(lostTimer); lostTimer = null; later(() => sync(JSON.parse(e.data).wishes)); });
  line.addEventListener('wish', e => later(() => arrive(JSON.parse(e.data))));
  line.addEventListener('gone', e => later(() => { drop(JSON.parse(e.data).seq); draw(); }));
  line.onerror = () => {
    lostTimer ??= setTimeout(() => { if (line.readyState !== 1 && !heard) $('#plate').textContent = $('#found').textContent = 'Waking up'; }, 3000);
    if (line.readyState === 2) { setTimeout(listen, retry); retry = Math.min(60000, retry * 1.6); }
  };
}
async function ask() {
  try { const r = await fetch('/api/wishes'); if (r.ok) { const s = await r.json(); heard = true; later(() => sync(s.wishes)); } } catch { /* tried again later */ }
}
listen();
setTimeout(() => { if (!heard) ask(); }, 4000);
setInterval(() => { if (line.readyState !== 1 && !document.hidden) ask(); }, 30000);
addEventListener('pageshow', e => { if (e.persisted) listen(); });
addEventListener('storage', e => { if (e.key === USED) draw(); }); // a wish was removed in another tab

/* ---------- The form ---------- */
const DRAFT = 'wish-draft', LIMIT = 500;
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let key = newKey(), rev = 0, tried = '', lastSent = 0;
const values = () => Object.fromEntries(new FormData(form));
const visible = s => /[\p{L}\p{N}\p{P}\p{S}]/u.test(s);
const problems = {
  name: v => visible(v.name) ? '' : 'Enter your name so people know whose wish this is.',
  wish: v => visible(v.wish) && [...v.wish.trim()].length >= 2 ? '' : 'Write your wish. A few words is enough.',
};
function showError(name, text) {
  const note = document.getElementById(`${name}-error`), input = document.getElementById(name);
  if (note.textContent !== text) note.textContent = text;
  if (input) { if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
}
function measure() {
  const n = wish.value.length;
  $('#left').textContent = `${LIMIT - n} left`;
  $('#left').classList.toggle('low', LIMIT - n <= 20);
  $('#reindeer').style.setProperty('--glow', Math.min(1, n / 110).toFixed(2));
  for (const f of ['name', 'department']) form.elements[f].classList.toggle('done', visible(form.elements[f].value));
}
function watchWords(el) {
  const b = el.getBoundingClientRect(), n = el.value.length, perLine = b.width / 8.6;
  lookAt(b.x + 14 + (n % perLine) * 8.6, b.y + 24 + Math.floor(n / perLine) * 26);
}
// After a try without an answer the wish may already be saved, so its key stays with the draft.
const saveDraft = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify({ ...values(), ...(tried ? { key, rev, tried } : {}) })); } catch { /* storage is off: the page works without it */ } };
form.addEventListener('input', e => {
  const { name } = e.target;
  measure();
  if (problems[name] && document.getElementById(`${name}-error`).textContent) showError(name, problems[name](values()));
  if (typingIn(e.target)) watchWords(e.target);
  if (name === 'ornament') { const b = e.target.getBoundingClientRect(); lookAt(b.x + b.width / 2, b.y); chime([84, 88]); }
  saveDraft();
});
// "Next" on a phone keyboard is the Enter key, which would send the letter. Go to the next field instead.
form.addEventListener('keydown', e => {
  const next = { name: 'department', department: 'wish' }[e.target.name];
  if (next && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); form.elements[next].focus(); }
});
form.addEventListener('focusin', e => { if (typingIn(e.target)) watchWords(e.target); });
form.addEventListener('focusout', e => { const n = e.target.name; if (problems[n] && e.target.value) showError(n, problems[n](values())); });

try {
  const d = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
  for (const f of ['name', 'department', 'wish']) if (typeof d?.[f] === 'string' && !form.elements[f].value) form.elements[f].value = d[f];
  if (/^[0-9a-f]{32}$/.test(d?.key)) { key = d.key; rev = Number(d.rev) || 0; tried = String(d.tried || ''); }
  if (isOrnament(d?.ornament)) document.getElementById(`ornament-${d.ornament}`).checked = true;
} catch { /* no draft, or a damaged one */ }
measure();

// Ideas are typed into the empty box as a hint; they never replace what someone wrote.
const IDEAS = ['Noise-cancelling headphones for my commute', 'A desk plant that is very hard to kill', 'A warm blue scarf, the softer the better', 'Running shoes in blue, size 8', 'A cookbook for quick weeknight dinners', 'A cosy blanket for chilly evenings', 'A mystery novel I will not be able to put down', 'A big mug that keeps my tea hot'];
let ideaAt = Math.floor(Math.random() * IDEAS.length), typing = 0;
const nextIdea = () => `For example: ${IDEAS[ideaAt++ % IDEAS.length]}`;
async function showIdea() {
  const run = ++typing, text = nextIdea();
  if (!moving()) { wish.placeholder = text; return; }
  for (let i = 1; i <= text.length && run === typing; i++) { wish.placeholder = text.slice(0, i); await wait(26); }
}
wish.placeholder = nextIdea();
$('#idea').addEventListener('click', () => {
  if (wish.value.trim()) { $('#wish-error').textContent = 'Clear your wish first to see an idea.'; wish.focus(); return; }
  wish.value = ''; showIdea(); wish.focus();
});

const panel = name => { form.hidden = name !== 'form'; $('#thanks').hidden = name !== 'thanks'; };
// The free server sleeps when nobody is using it and needs up to a minute to wake.
// Sending again is safe: every attempt carries the same key, so a wish is saved once.
async function post(url, body, slowNote) {
  let stopAt = Date.now() + 100000;
  const slow = setTimeout(() => { if (slowNote) slowNote.textContent = 'The server is waking up. This can take a minute, so please keep this page open.'; }, 5000);
  try {
    for (;;) {
      const stopper = new AbortController(), timer = setTimeout(() => stopper.abort(), Math.max(1000, stopAt - Date.now()));
      let r = null, reply = null;
      try {
        r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: stopper.signal });
        reply = await r.json();
      } catch { reply = null; } finally { clearTimeout(timer); }
      if (r?.ok && reply) return reply;
      if (reply?.error && ![502, 503, 504].includes(r.status)) throw Object.assign(new Error(reply.error), { field: reply.field });
      // A locked phone stops this page's clock. Once it is awake, give it another minute.
      if (Date.now() > stopAt + 2000) stopAt = Date.now() + 60000;
      if (navigator.onLine === false || Date.now() > stopAt - 3000) throw new Error('Check your internet connection, then try again.');
      await wait(2500);
    }
  } finally { clearTimeout(slow); if (slowNote) slowNote.textContent = ''; }
}

// What is being sent cannot change under way: a late correction would be lost without a word.
const lock = on => { for (const f of ['name', 'department', 'wish']) form.elements[f].readOnly = on; };
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (sending) return;
  const v = values();
  $('#form-error').textContent = '';
  for (const f of ['name', 'department', 'wish', 'ornament']) showError(f, problems[f]?.(v) || '');
  const bad = Object.keys(problems).find(f => problems[f](v));
  if (bad) { document.getElementById(bad).focus(); if (moving()) play($('#reindeer'), 'shake'); return; }

  const letter = { name: v.name, department: v.department, wish: v.wish, ornament: v.ornament }, words = JSON.stringify(letter);
  // Changed since an earlier try? The higher number tells the server to keep these words.
  if (tried && tried !== words) rev++;
  tried = words;
  saveDraft();
  const send = $('#send');
  sending = true;
  lock(true);
  send.setAttribute('aria-disabled', 'true');
  send.firstElementChild.textContent = 'Sending';
  let reply;
  try { reply = await post('/api/wishes', { ...letter, key, rev }, $('#slow')); } catch (err) {
    if (err.field) { showError(err.field, err.message); document.getElementById(err.field)?.focus(); } else $('#form-error').textContent = `Your wish was not sent. ${err.message}`;
    if (moving()) play($('#reindeer'), 'shake');
    finishSending();
    return;
  }

  mine[reply.seq] = key;
  key = newKey(); rev = 0; tried = '';
  lastSent = reply.seq;
  mine = { ...stored(), ...mine }; // another tab may have sent a wish too
  try { localStorage.setItem(MINE, JSON.stringify(mine)); sessionStorage.removeItem(DRAFT); } catch { /* storage is off */ }
  const name = reply.name, what = art.ORNAMENT_NAMES[v.ornament].toLowerCase();
  $('#thanks-art').innerHTML = art.ornament(v.ornament);
  $('#thanks-title').textContent = `Thank you, ${name}`;
  $('#thanks-text').textContent = `Your wish is on the list and your ${what} is on the tree.`;
  let swapped = false;
  const swap = () => { if (swapped) return; swapped = true; panel('thanks'); wish.value = ''; measure(); lock(false); };
  try { await deliver(swap); } catch { swap(); }
  finishSending(); // first what arrived meanwhile, then this wish, so nothing older can cover it
  arrive(reply);
  shakeGlobe(1.1);
  say(`Your ${what} is on the tree, ${name}.`, 12000);
  $('#thanks-title').focus({ preventScroll: true });
  if (moving()) play($('#reindeer'), 'happy');
  chime([72, 76, 79, 84, 88]);
});
function finishSending() {
  sending = false;
  lock(false);
  $('#send').removeAttribute('aria-disabled');
  $('#send').firstElementChild.textContent = 'Send my wish';
  waiting.splice(0).forEach(f => f());
}
$('#again').addEventListener('click', () => {
  panel('form');
  $('.paper').style.minHeight = '';
  $('#letter').scrollIntoView({ block: 'start' });
  wish.focus({ preventScroll: true });
  showIdea();
});
$('#see').addEventListener('click', () => {
  search.value = '';
  limit = Math.max(PAGE, [...wishes.keys()].filter(seq => seq >= lastSent).length);
  draw();
  const c = cards.get(lastSent);
  $('#wall').focus({ preventScroll: true });
  (c || $('#wall')).scrollIntoView({ block: c ? 'center' : 'start' });
  if (c && moving()) greet(c);
});

// The letter folds into an envelope, flies to the globe, and bursts into the ornament.
async function deliver(swap) {
  const letter = $('#letter'), paper = $('.paper'), sideBySide = matchMedia('(min-width: 901px)').matches;
  // Keep the page from jumping when the long form becomes a short note.
  const hold = () => { if (sideBySide) paper.style.minHeight = `${paper.offsetHeight}px`; };
  const globe = $('#globe'), view = innerHeight;
  if (!moving()) { hold(); swap(); letter.scrollIntoView({ block: 'center' }); return; }
  const r = letter.getBoundingClientRect(), x = r.x + r.width / 2, y = Math.max(180, Math.min(view - 150, r.y + r.height / 2));
  const env = document.createElement('div');
  env.className = 'flying';
  env.setAttribute('aria-hidden', 'true');
  env.innerHTML = art.envelope();
  env.style.left = `${x - 100}px`; env.style.top = `${y - 65}px`;
  letter.style.transformOrigin = `50% ${y - r.y}px`;
  const fold = letter.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.26, .16) rotate(-3deg)', opacity: 1, offset: .85 }, { transform: 'scale(.2, .1)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.6, 0, .8, .4)', fill: 'forwards' });
  try {
    await wait(430);
    document.body.append(env);
    env.animate([{ transform: 'scale(.3) translateY(40px)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    await wait(400);
    env.classList.add('shut');
    await wait(640);
    hold();
    swap();
    const before = globe.getBoundingClientRect();
    if (before.top < 56 || before.bottom > view + 40) { globe.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(800); }
    fold.cancel();
    letter.animate([{ transform: 'translateY(26px) scale(.96)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    const b = globe.getBoundingClientRect(), dx = b.x + b.width / 2 - x, dy = b.y + b.height * .3 - y;
    env.animate([
      { transform: 'none', easing: 'ease-out' }, { transform: `translate(${dx * .45}px, ${Math.min(dy, 0) - 90}px) rotate(-14deg) scale(.8)`, offset: .5, easing: 'ease-in' },
      { transform: `translate(${dx}px, ${dy}px) rotate(12deg) scale(.16)` },
    ], { duration: 1150, fill: 'forwards' });
    await wait(1130);
    burst(b.x + b.width / 2, b.y + b.height * .3, 90, 'party');
  } finally {
    fold.cancel();
    env.remove();
    letter.style.transformOrigin = '';
  }
}

/* ---------- Music box: "Jingle Bells" (1857), played by the browser. Off until asked for. ---------- */
let audio = null, musicOn = false, timer, nextAt = 0, noteAt = 0;
const TUNE = '76 1 76 1 76 2 76 1 76 1 76 2 76 1 79 1 72 1.5 74 .5 76 4 77 1 77 1 77 1.5 77 .5 77 1 76 1 76 1 76 .5 76 .5 76 1 74 1 74 1 76 1 74 2 79 2 76 1 76 1 76 2 76 1 76 1 76 2 76 1 79 1 72 1.5 74 .5 76 4 77 1 77 1 77 1.5 77 .5 77 1 76 1 76 1 76 .5 76 .5 79 1 79 1 77 1 74 1 72 4'
  .split(' ').map(Number).reduce((a, n, i) => { if (i % 2) a[a.length - 1].push(n); else a.push([n]); return a; }, []);
function ping(midi, at, volume = .11) {
  const f = 440 * 2 ** ((midi - 69) / 12);
  for (const [ratio, level, length] of [[1, 1, 1.1], [3.01, .22, .45]]) {
    const o = audio.createOscillator(), v = audio.createGain();
    o.frequency.value = f * ratio;
    v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(volume * level, at + .008); v.gain.exponentialRampToValueAtTime(.0001, at + length);
    o.connect(v).connect(audio.destination); o.start(at); o.stop(at + length + .05);
  }
}
function chime(notes) { if (musicOn && audio) notes.forEach((n, i) => ping(n + 12, audio.currentTime + i * .07, .06)); }
function schedule() {
  if (audio.state !== 'running') return;
  if (nextAt < audio.currentTime) nextAt = audio.currentTime + .1;
  while (nextAt < audio.currentTime + .6) {
    const [n, beats] = TUNE[noteAt];
    ping(n + 12, nextAt);
    if (beats >= 1) ping(n - 4 - (noteAt % 3 ? 0 : 8), nextAt, .035);
    nextAt += beats * .31;
    if (++noteAt === TUNE.length) { noteAt = 0; nextAt += 1.2; }
  }
}
function setMusic(on) {
  const Player = window.AudioContext || window.webkitAudioContext;
  musicOn = on && Boolean(Player);
  $('#music').setAttribute('aria-pressed', musicOn);
  $('#music').innerHTML = `${musicOn ? art.icons.soundOn : art.icons.soundOff}<span>Music</span>`;
  clearInterval(timer);
  if (!musicOn) { audio?.close(); audio = null; return; }
  audio = new Player();
  audio.resume();
  nextAt = 0; noteAt = 0;
  timer = setInterval(schedule, 150);
}
$('#music').addEventListener('click', () => setMusic(!musicOn));
document.addEventListener('visibilitychange', () => { if (audio) { if (document.hidden) audio.suspend(); else audio.resume(); } });
setMusic(false);

// Everything works now, so people may send. Until here the button is off: a form sent without
// this script would only reload the page and lose the wish.
$('#send').disabled = false;
$('#no-start').remove();
