// The controls, the khata, the sounds and the clock.
{
const $ = id => document.getElementById(id), KEY = 'puchka-thela', stage = $('stage'), over = $('over'), cv = $('cv');
const num = n => Math.round(n).toLocaleString('en-IN'), inr = n => (Math.round(n) < 0 ? '−₹' : '₹') + num(Math.abs(n)), paise = n => '₹' + n.toFixed(2);
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
let S = store(KEY), G = null, last = 0, holding = 0;
if (S?.v === 1 && !S.over) { // a year begun in the month-by-month version carries on from the 1st of its month
  const { m, cash, lag, took, naam, rival, up, store, owe, bank, did } = S;
  S = { ...newYear(), d: at(m, 1), m, cash, n: rival.para, lag, took, naam, rival, up, store, owe, bank, did, log: S.log.map(l => ({ d: at(l.m + 1, 0), spot: l.spot, plates: l.plates, earned: Math.round(l.earned), net: Math.round(l.net), cost: Math.round(l.cost), jan: Math.round(l.jan) })) };
} else if (S?.v !== 2) S = newYear();
const save = () => store(KEY, S);

const short = d => { const [m, n, w] = CAL[d]; return `${WEEK[w].slice(0, 3)} ${n} ${MONTH[m].slice(0, 3)}`; }, plates = n => n === 1 ? '1 plate' : `${num(n)} plates`;
const weather = d => `${wetOn(d) ? `Rain, ${MM[d]} mm,` : MM[d] > 1 ? `A shower, ${MM[d]} mm,` : 'Dry,'} ${HEAT[d]}°C.`, tagOf = d => BOOK[d]?.tag || (d && CAL[d][1] === 1 ? 'Rent' : bills(d).length ? 'Bills' : '');
const PUJA = [at(9, 15), at(9, 21)], within = (d, a, b) => d >= a && d <= b;
// what the street wears on day d: rain, monkey caps under 26 degrees, load-shedding on the hottest evenings, lights and clothes for the festivals
const street = d => ({ d, m: CAL[d][0], wet: wetOn(d), cold: HEAT[d] < 26, hot: HEAT[d] > 37, dol: within(d, at(2, 3), at(2, 4)), fest: within(d, at(9, 10), at(9, 25)) ? 9 : within(d, at(10, 6), at(10, 11)) ? 10 : d >= at(11, 18) ? 11 : 0, dress: within(d, ...PUJA) || d === at(3, 15) ? 'puja' : d === at(0, 23) ? 'yellow' : '' });

// ---- sound: everything is synthesised, and it starts with the first tap
const Snd = {
  on: store(KEY + '-sound') !== false, beat: 0,
  start() {
    if (this.c) return this.c.resume();
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lim = c.createDynamicsCompressor(); lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.on ? 0.7 : 0; this.out.connect(lim);
    this.rain = this.loop('bandpass', 1500, 0.4); this.street = this.loop('lowpass', 320, 0.5); this.crowd = this.loop('bandpass', 620, 0.7);
  },
  loop(type, f, q) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.out); s.start(0, Math.random()); return g.gain; },
  tone(f, d, v, { at = 0, to, w = 'sine' } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d); },
  hiss(d, v, f, at = 0) { const c = this.c; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + d); },
  bed() { // the steady sounds: street, crowd, rain, and dhak drums for the Puja
    const c = this.c; if (!c) return; const t = c.currentTime, d = G ? G.d : Math.min(S.d, DAYS - 1), live = G && !G.over, set = (g, v) => g.setTargetAtTime(v, t, 0.2);
    set(this.street, 0.09); set(this.crowd, live ? 0.012 + 0.006 * (G.front.filter(Boolean).length + G.back.length) : 0.01); set(this.rain, wetOn(d) ? 0.12 : 0);
    if (!within(d, ...PUJA) || !this.on) { this.beat = 0; return; } if (this.beat < t) this.beat = t + 0.05;
    while (this.beat < t + 0.25) { const i = this.n = ((this.n ?? -1) + 1) % 16, hit = [1, 0, 0.5, 0.5, 1, 0, 0.6, 0, 1, 0.4, 0.5, 0.5, 1, 0.6, 0.6, 0.6][i], at = this.beat - t; if (hit) { this.tone(118, 0.16, 0.13 * hit, { at, to: 62 }); this.hiss(0.05, 0.07 * hit, 1900, at); } if (i % 2 === 0) this.tone(2350, 0.07, 0.014, { at, w: 'square' }); this.beat += 0.125; }
  },
  fx: {
    give: (s, e) => { for (const [at, f] of [[0.7, 3200], [0.74, 4600], [0.79, 2500]]) s.hiss(0.05, 0.34, f, at); s.tone(330, 0.09, 0.1, { at: 0.3, to: 190 }); s.hiss(0.09, 0.12, 1100, 0.3); const n = Math.min(14, G.chain); s.tone(392 * 2 ** (([0, 2, 4, 7, 9][n % 5] + 12 * Math.floor(n / 5)) / 12), 0.16, e.quick ? 0.075 : 0.03, { w: 'triangle' }); },
    early: s => { s.tone(196, 0.16, 0.16, { w: 'triangle', to: 130 }); s.hiss(0.2, 0.25, 900, 0.55); }, wrong: s => { s.tone(220, 0.14, 0.15, { w: 'triangle' }); s.tone(165, 0.2, 0.15, { at: 0.12, w: 'triangle' }); }, empty: s => s.tone(150, 0.14, 0.18, { w: 'triangle' }), none: s => s.tone(150, 0.14, 0.18, { w: 'triangle' }),
    mashed: s => { s.hiss(0.16, 0.2, 520); s.tone(520, 0.1, 0.08, { to: 780 }); }, pot: s => s.tone(420, 0.12, 0.13, { to: 240 }), ask: s => { s.tone(660, 0.09, 0.08); s.tone(880, 0.12, 0.08, { at: 0.09 }); },
    sold: s => { if (S.up.qr) { s.tone(784, 0.12, 0.11); s.tone(1047, 0.3, 0.11, { at: 0.11 }); } else { s.tone(1319, 0.1, 0.12); s.tone(1976, 0.3, 0.12, { at: 0.07 }); } }, left: s => { s.tone(294, 0.18, 0.15, { w: 'triangle' }); s.tone(220, 0.3, 0.15, { at: 0.15, w: 'triangle' }); },
    tram: s => [0, 0.24, 0.7].forEach(at => { s.tone(1244, 0.5, 0.06, { at }); s.tone(1866, 0.3, 0.03, { at }); }), over: s => [784, 659, 523, 784].forEach((f, i) => s.tone(f, 0.4, 0.13, { at: i * 0.13 })),
  },
  play(k, e) { if (this.c) this.fx[k]?.(this, e); },
};

// ---- things that float over the scene
const el = (cls, html, tag = 'div', hidden = false) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; e.hidden = hidden; over.append(e); return e; };
const move = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }, text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const bubs = Array.from({ length: FRONT }, (_, i) => { const b = el('bub', '<svg aria-hidden="true"><use href="#leaf"/></svg><b></b><small></small><i></i>', 'button', true); b.onpointerdown = () => hand(i); b.onclick = e => { if (!e.detail) hand(i); }; return b; }); // a finger acts on touch, a keyboard on click
const boxTag = el('tag', '', 'div', true), bowlTag = el('tag', '', 'div', true), hint = el('hint', '<span></span>', 'div', true); let talk = [];
const potBtn = [['Tok', '#c1142f', '#fff'], ['Mishti', '#ffc629', '#1f1b2e']].map(([name, bg, ink], i) => { const b = el('pot', name, 'button', true); b.style.setProperty('--p', bg); b.style.setProperty('--q', ink); b.onclick = () => choose(i); return b; });
const put = (e, on, at, t) => { e.hidden = !on; if (on) { if (t != null) text(e, t); const w = e.offsetWidth / 2 + 6; e.style.left = clamp(at[0], w, stage.clientWidth - w) + 'px'; e.style.top = at[1] + 'px'; } };
function pop(x, y, t, bad) { const e = el('pop' + (bad ? ' bad' : ''), ''); e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px'; e.onanimationend = () => e.remove(); if (Scene.calm) setTimeout(() => e.remove(), 900); }
function banner(t) { const e = $('say'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); if (Scene.calm) setTimeout(() => { if (e.textContent === t) e.textContent = ''; }, 1700); }

const LINES = { long: ['Uff, eto line!', 'Pore ashbo'], left: ['Ar kotokkhon, dada?', 'Chollam!'], early: ['Mukh bhorti!'], wrong: [e => e.c.sweet ? 'Mishti jol din!' : 'Tok jol din!'], ask: ['Ekta fau, dada?'], sold: ['Darun!', 'Fatafati!', 'Ki jhal!'] };
function heard() { // turn what happened in the rules into sights and sounds
  for (const e of G.ev.splice(0)) {
    const p = Scene.event(e); Snd.play(e.k, e); const at = p && Scene.headPx(p);
    if (LINES[e.k] && p && talk.length < 3 && (e.k !== 'sold' || e.c.joy > 0.9 && Math.random() < 0.4)) { const l = LINES[e.k][Math.floor(Math.random() * LINES[e.k].length)], t = el('talk', ''); t.textContent = typeof l === 'function' ? l(e) : l; talk.push({ p, for: 1.3, e: t }); }
    if (e.k === 'sold') pop(at[0], at[1] - 40, `${FOLD} × ₹${PLATE}`); if (e.k === 'early' || e.k === 'wrong') { pop(at[0], at[1] + 6, e.k === 'early' ? 'too early' : 'wrong pot', 1); const b = bubs[e.i]; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    if (e.k === 'empty') { const [x, y] = Scene.bowlPx(); pop(x, y - 40, 'no aloo left', 1); } if (e.k === 'none') { const [x, y] = Scene.boxPx(); pop(x, y - 30, 'no shells left', 1); }
    if (e.k === 'over') finish();
  }
}
const here = c => { const p = c && Scene.crowd.get(c.id); return p?.here ? p : null; };
const hand = i => { if (G && !G.over && here(G.front[i])) { give(G, i); heard(); } }, choose = i => { if (G && !G.over) { swap(G, i); heard(); } };

function overlay(dt) {
  if (!G) return; const m = Math.floor(clockOf(G) * 12) * 5; // in steps of five minutes
  text($('galla').firstElementChild, inr(G.sold * FOLD * PLATE)); text($('galla').lastElementChild, plates(G.sold * FOLD));
  text($('clock').firstElementChild, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} pm`); $('clock').children[1].style.setProperty('--p', Math.min(1, G.t / SHIFT)); text($('clock').lastElementChild, short(G.d));
  if (G.over) return;
  bubs.forEach((b, i) => {
    const c = G.front[i], p = here(c); if (b.hidden === !!p) b.hidden = !p; if (!p) return;
    const st = c.st === 'pay' ? 'paid' : c.st === 'fau' ? 'fau' : c.eat <= 0 && c.n ? 'ready' : 'chew', key = c.id + st + c.n; // rewrite the bubble only when something changed
    if (b.key !== key) { b.key = key; b.className = 'bub ' + st; text(b.children[1], st === 'paid' ? '₹20' : st === 'fau' ? '1 free?' : c.n || '✓'); text(b.children[2], S.up.mishti && (st === 'ready' || st === 'chew') ? c.sweet ? 'mishti' : 'tok' : ''); b.setAttribute('aria-label', st === 'fau' ? 'Give one free puchka' : `Serve: ${c.n} to go${S.up.mishti ? c.sweet ? ', mishti' : ', tok' : ''}`); }
    move(b, ...Scene.headPx(p)); b.style.setProperty('--p', clamp(c.p, 0, 1).toFixed(3)); b.classList.toggle('low', c.p < 0.35);
  });
  const low = G.bowl < 7 && !S.up.montu; bowlTag.classList.toggle('low', low); boxTag.classList.toggle('low', G.stock < 20);
  put(boxTag, true, Scene.boxPx(), `${num(G.stock * FOLD)} shells`); put(bowlTag, true, Scene.bowlTagPx(), G.mash > 0 ? `Mashing ${Math.round(G.mash / 0.85 * 100)}%` : low ? 'Hold to mash' : `Aloo for ${G.bowl * FOLD}`);
  potBtn.forEach((b, i) => { put(b, !!S.up.mishti, Scene.potTagPx(i)); b.setAttribute('aria-pressed', G.pot === i); });
  // one hint at a time, until the player has done each thing once
  const did = S.did, find = f => G.front.findIndex(c => c && here(c) && f(c)), open = find(c => c.eat <= 0 && c.n > 0), ask = find(c => c.st === 'fau'), sweet = find(c => c.sweet && c.eat <= 0 && c.n > 0), over1 = i => { const [x, y] = Scene.headPx(here(G.front[i])); return [x, y - 70]; };
  const [say, at] = !did.give && open >= 0 ? ['Mouth open? Tap!', over1(open)] : did.give && !did.mash && G.bowl < 9 ? ['Hold the bowl to mash', Scene.bowlPx().map((v, i) => i ? v - 44 : Math.max(98, v))] : !did.fau && ask >= 0 ? ['A free one builds your name', over1(ask)] : S.up.mishti && !did.pot && sweet >= 0 && !G.pot ? ['This one wants mishti', Scene.potPx(1).map((v, i) => i ? v - 40 : Math.min(stage.clientWidth - 100, v))] : [];
  hint.hidden = !say; if (say) { text(hint.firstChild, say); hint.style.left = clamp(at[0], 110, stage.clientWidth - 110) + 'px'; hint.style.top = at[1] + 'px'; }
  talk = talk.filter(q => { q.for -= dt; const gone = q.for <= 0 || ![...Scene.crowd.values()].includes(q.p); if (gone) q.e.remove(); else { const [x, y, ok] = Scene.headPx(q.p); q.e.hidden = !ok; move(q.e, clamp(x - q.e.offsetWidth / 2, 6, stage.clientWidth - q.e.offsetWidth - 6), y - 96); } return !gone; });
  $('run').style.opacity = G.chain > 4 ? 1 : 0; if (G.chain > 4 && $('run').n !== G.chain) { $('run').n = G.chain; $('run').innerHTML = `×${G.chain}<small>in a row</small>`; }
}

// ---- touch: tap a customer, hold the mash bowl, tap a pot
const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r, where = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
cv.addEventListener('pointerdown', e => {
  if (!G || G.over) return; const p = where(e), R = Math.max(56, stage.clientHeight * 0.085); try { cv.setPointerCapture(e.pointerId); } catch {}
  if (near(p, Scene.bowlPx(), R) || near(p, Scene.bowlTagPx(), 40)) { holding = e.pointerId; return; }
  if (S.up.mishti) for (const i of [0, 1]) if (near(p, Scene.potPx(i), R * 0.8)) return choose(i);
  const i = G.front.findIndex(c => { const q = here(c); return q && near(p, Scene.facePx(q), 48); }); if (i >= 0) hand(i);
});
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, e => { if (holding === e.pointerId) { holding = 0; if (G) G.mash = 0; } });
addEventListener('keydown', e => {
  if (!G || G.over || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k >= '1' && k <= '4') { if (!e.repeat) hand(k - 1); } else if (k === 'm') holding = 'm'; else if (k === 't') choose(1 - G.pot);
});
addEventListener('keyup', e => { if (e.key.toLowerCase() === 'm') { holding = 0; if (G) G.mash = 0; } });
$('snd').onclick = () => { Snd.on = !Snd.on; store(KEY + '-sound', Snd.on); $('snd').setAttribute('aria-pressed', Snd.on); if (Snd.out) Snd.out.gain.value = Snd.on ? 0.7 : 0; };
$('snd').setAttribute('aria-pressed', Snd.on);
document.addEventListener('visibilitychange', () => { if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); });

// ---- the khata
const sheet = $('sheet'), TINT = { atta: '#c39a5c', oil: '#c98a12', gas: '#3b74c4', aloo: '#8a5f2c', masala: '#6f7f2f', sugar: '#b8447a', leaf: '#4f7339' }, SAY = { masala: 'chana and masala', leaf: 'leaf bowl', atta: 'flour', oil: 'oil', gas: 'gas', aloo: 'potatoes', sugar: 'sugar' };
function fit() { const away = sheet.classList.contains('away'), wide = innerWidth >= 760; Scene.size(away || !wide ? 0 : 464, away || wide ? 0 : sheet.offsetHeight); }
function show(id) { for (const k of ['intro', 'plan', 'res', 'board']) $(k).hidden = k !== id; sheet.classList.toggle('away', !id); $('pages').scrollTop = 0; fit(); }
new ResizeObserver(fit).observe(sheet); addEventListener('resize', fit);
document.querySelectorAll('.real').forEach(d => d.insertAdjacentHTML('beforeend', `<ul>
<li><b>Gas:</b> Kolkata's price for a 19 kg commercial cylinder, <a href="http://www.petroldieselprice.com/lpg-gas-cylinder-price-in-Kolkata">January to October</a> and <a href="https://www.goodreturns.in/lpg-price-in-kolkata.html">after that</a>. It changes on the 1st here.</li>
<li><b>Potatoes:</b> what Posta Bazar charged for Jyoti, from 86 daily reports since 30 January (<a href="https://croprates.net/district/west-bengal/kolkata/potato/">CropRates</a>, <a href="https://agriplus.in/price/potato/west-bengal/kolkata/bara-bazar-posta-bazar-apmc">Agriplus</a>, <a href="https://www.commodityonline.com/mandiprices/potato/west-bengal/bara-bazar-posta-bazar">CommodityOnline</a>, <a href="https://commodityfact.org/mandi-prices/aalu/west-bengal/kolkata">CommodityFact</a>, <a href="https://www.napanta.com/market-price/west-bengal/kolkata/bara-bazar-posta-bazar">NaPanta</a> and <a href="https://www.kisandeals.com/mandiprices/POTATO/WEST-BENGAL/BARA-BAZAR-(POSTA-BAZAR)">KisanDeals</a>). The days between are filled in, and January before the 30th is a guess.</li>
<li><b>Flour, sugar, dal and palm oil:</b> India's average retail prices from the Department of Consumer Affairs, as <a href="https://data.indiadispatch.com/economy/essential-commodity-prices">reported</a> <a href="https://agriinsite.com/edible-oil-prices-may-stay-firm-until-november-adding-to-inflation-risks/">here</a> and <a href="https://kabo.co.in/blogs/news/how-much-oil-per-person-per-month-india">here</a>. They are monthly, so a dot marks the middle of a published month and the days between are filled in.</li>
<li><b>Going rate:</b> <a href="https://bangla.aajtak.in/lifestyle/photo/in-this-country-phuchka-aka-golgappa-price-high-know-this-here-phuchka-lovers-to-know-sum-1332676-2026-01-17">4 for ₹10 in Kolkata</a>, January 2026.</li>
<li><b>Rain and heat:</b> each day's total for Kolkata in 2026, from <a href="https://open-meteo.com/en/docs/historical-weather-api">Open-Meteo</a>'s weather record. A day counts as wet from 10 mm. From 24 December on it is a guess. The sun sets when it does in Kolkata that month.</li>
<li><b>Holidays:</b> <a href="https://wbxpress.com/holiday-list-west-bengal-government-employees-2026/">West Bengal's official list</a> for 2026.</li>
<li><b>Wages:</b> Bishu's ₹406 a day is <a href="https://www.sgcms.com/regulatory-updates/minimum-rate-of-wages-west-bengal-july-2026/">West Bengal's minimum for unskilled shop work</a> since July. The self-employed men's ₹17,914 a month is from the government's PLFS survey for 2025.</li>
<li><b>Bank loan:</b> <a href="https://www.mohua.gov.in/static/uploads/2026/01/a3a17370145e0870a79df74bfbab766f.pdf">PM SVANidhi's first loan</a>, at <a href="https://www.indianbank.in/departments/ind-pmsvanidhi">one bank's 10.5%</a> with 7% paid back. The <a href="https://www.millenniumpost.in/bengal/kmc-likely-to-issue-digi-certs-to-hawkers-in-aug-620187">₹800 certificate fee</a> and the <a href="https://www.etvbharat.com/en/state/kmc-to-conduct-fresh-hawkers-survey-across-city-panel-to-demarcate-hawking-zones-enn26062803980">hawker survey</a> were reported by the press.</li>
<li><b>Made up:</b> the crowds, what people say, the recipe amounts, the para shop's markup, what each spot costs, the mahajan's 5%, the bills at home, and everyone's names.</li></ul>`.replaceAll('<a ', '<a target="_blank" rel="noopener" ')));

const TABS = ['plate', 'bazaar', 'money'];
function pickTab(t, focus) { for (const k of TABS) { $('t-' + k).setAttribute('aria-selected', k === t); $('t-' + k).tabIndex = k === t ? 0 : -1; $('p-' + k).hidden = k !== t; } delete $('t-' + t).dataset.new; if (t === 'money') S.did.money = S.d; if (t === 'bazaar') S.did.bazaar = 1; if (focus) $('t-' + t).focus(); }
document.querySelector('[role=tablist]').onclick = e => { const b = e.target.closest('button'); if (b) pickTab(b.id.slice(2)); };
document.querySelector('[role=tablist]').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) pickTab(TABS[(TABS.findIndex(t => !$('p-' + t).hidden) + d + 3) % 3], 1); };

const autoFry = () => clamp(Math.round((wantedOf(S) * 1.08 - S.shells) / 20) * 20, 0, 1800), spare = () => S.cash - sacksCost(S);
const bars = rows => { const top = Math.max(1, ...rows.map(r => r[1])); return rows.map(([a, v, t, k]) => `<span>${a}</span><span><i style="--w:${Math.max(0, v / top)}${k ? `;--k:${k}` : ''}"></i><b>${t}</b></span>`).join(''); };
function spark(b) { // the price from 1 January to today, with a dot on every published day
  const X = d => 3 + (S.d ? d / S.d : 0.5) * 78, v = b.day.slice(0, S.d + 1), lo = Math.min(...v), hi = Math.max(...v), Y = d => hi > lo ? 30 - (v[d] - lo) / (hi - lo) * 26 : 17, dots = b.dots.filter(d => d <= S.d), r = dots.length > 12 ? 1.6 : 3;
  return `<svg viewBox="0 0 84 34" aria-hidden="true"><polyline points="${v.map((_, d) => d % 3 && d !== S.d && !dots.includes(d) ? '' : `${X(d).toFixed(1)},${Y(d).toFixed(1)}`).join(' ')}" fill="none" stroke="#14418b" stroke-width="2"/>${dots.map(d => `<circle cx="${X(d).toFixed(1)}" cy="${Y(d).toFixed(1)}" r="${r}" fill="#14418b"/>`).join('')}</svg>`;
}
function week() { // Monday to Sunday: what each day left you, and what is coming
  const mon = clamp(S.d - (CAL[S.d][2] + 6) % 7, 0, DAYS - 7), net = Object.fromEntries(S.log.slice(-7).map(l => [l.d, l.net]));
  $('week').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const d = mon + i, n = net[d];
    return `<li class="${d === S.d ? 'now' : d < S.d ? 'done' : ''}"${d === S.d ? ' aria-current="date"' : ''}><span>${WEEK[CAL[d][2]].slice(0, 3)}</span><b>${CAL[d][1]}</b>${d < S.d ? n == null ? '' : `<small class="${n < 0 ? 'bad' : 'good'}">${n < 0 ? '−' : '+'}${num(Math.abs(n))}</small>` : `<small>${tagOf(d)}</small>${wetOn(d) ? '<small class="rain">Rain</small>' : ''}`}</li>`;
  }).join('');
}

function plan(fresh) {
  const d = S.d, focus = document.activeElement?.dataset && Object.entries(document.activeElement.dataset)[0], day = BOOK[d];
  if (fresh) { S.own = 0; S.buy = {}; }
  if (!S.own) S.fry = autoFry();
  $('day').textContent = short(d); $('have').textContent = `${inr(spare())} in hand`; week();
  $('news').innerHTML = (day ? `<b>${day.head}</b>${day.text} ` : '') + weather(d) + bills(d).map(([a, n]) => `<span class="bill">${a}: ${inr(n)} tonight.</span>`).join('');
  // the plate
  $('spots').innerHTML = Object.entries(SPOTS).filter(([, s]) => !s.to || within(d, s.from, s.to)).map(([k, s]) => { const wait = !openOn(k, d); return `<button data-spot="${k}" aria-pressed="${S.spot === k}"${wait ? ' disabled' : ''}><b>${s.name}</b>${wait ? `From ${CAL[s.from][1]} ${MONTH[CAL[s.from][0]]}` : `${Math.round(perHour(S, k, S.rival[k]))} an hour<br>${inr(feeOf(S, k))} a night`}</button>`; }).join('');
  const come = perHour(S), can = canServe(S), going = S.rival[S.spot], sell = selling(S), keepEach = mine(S), need = fixed(S) / Math.max(0.5, keepEach);
  for (const [k, v] of [['n', S.n], ['fry', S.fry]]) { const r = $(k); r.value = v; r.style.setProperty('--p', (v - r.min) / (r.max - r.min) * 100 + '%'); }
  $('nV').textContent = `${S.n} puchkas`; $('nH').textContent = S.spot === 'para' ? `Shibu-da gives ${going}` : `Others give ${going}`;
  $('duo').innerHTML = bars([['Come an hour', come, Math.round(come)], ['You can serve', can, 'about ' + Math.round(can), '#1a7440']]);
  const [tip, bad] = come > can * 1.15 ? [`More people than your hands can serve. ${S.n > 4 ? 'A smaller plate goes faster and earns more.' : S.up.montu ? 'Take the money.' : d < UPS.montu.from ? 'Take what you can.' : 'Montu would help.'}`, S.n > 4] : S.n < going ? [come > can * 0.85 ? 'You give less than the others, and people still come.' : 'You give less than the going rate, so some people walk on.'] : S.n > going ? ['You give more than the others. They will match you by next week.'] : come < can * 0.75 ? ['You have time to spare. A bigger plate would pull more people.'] : ['A good fit for your hands.'];
  $('tip').textContent = `${tip} Your name here is ${naamAt(S).toFixed(1)} of 5.`; $('tip').classList.toggle('warn', !!bad);
  const cut = [...parts(S).map(([k, v]) => [k, v * (S.n + FREE(d))]), ['leaf', LEAF]]; $('split').innerHTML = cut.map(([k, v]) => `<i style="--n:${v.toFixed(2)};background:${TINT[k]}"></i>`).join('') + `<i style="--n:${Math.max(0, keepEach).toFixed(2)};background:var(--red)">${paise(keepEach)} yours</i>`; $('costs').innerHTML = cut.map(([k, v]) => `<span><i style="background:${TINT[k]}"></i>${SAY[k]} ${paise(v)}</span>`).join(' ');
  $('fryV').textContent = `${num(S.fry)} shells`; $('fryH').innerHTML = `Should sell ${num(wantedOf(S))}${S.shells ? `<br>${num(S.shells)} left from last night` : ''}`;
  $('even').innerHTML = bars([['Plates tonight', sell, 'about ' + Math.round(sell), '#1a7440'], ['To break even', need, Math.ceil(need), '#b3122d']]);
  // the bazaar
  $('stock').innerHTML = Object.entries(BAZAAR).filter(([k]) => uses(S, k)).map(([k, b]) => {
    const up = (b.day[d] / b.day[Math.max(0, d - 30)] - 1) * 100, have = S.store[k]?.q || 0, lasts = have / Math.max(1e-9, b.use * wantedOf(S)), n = S.buy[k] || 0, price = k === 'gas' ? `${inr(b.day[d])} a cylinder` : `${paise(kgPrice(k, d, 'sack'))} a kg`;
    return `<li><div><h4>${b.name}</h4><p>${price}</p><p>${k === 'gas' ? 'Same price in the para' : `Para shop ${paise(kgPrice(k, d, 'shop'))}`}</p><p>${have < b.kg * 0.005 ? 'None in store' : lasts < 1.5 ? 'Enough for tonight' : `Lasts ${Math.floor(lasts)} days`}</p></div><div>${spark(b)}${Math.abs(up) >= 1 ? `<span class="${up > 0 ? 'up' : 'down'}">${up > 0 ? 'up' : 'down'} ${Math.abs(up).toFixed(0)}%</span>` : ''}</div><div><button class="step" data-pack="${k}" data-by="-1" aria-label="One ${b.pack} of ${b.name.toLowerCase()} fewer"${n ? '' : ' disabled'}>−</button><span>${n}</span><button class="step" data-pack="${k}" data-by="1" aria-label="One more ${b.pack} of ${b.name.toLowerCase()}, ${inr(packPrice(k, d))}"${spare() >= packPrice(k, d) ? '' : ' disabled'}>+</button></div></li>`;
  }).join('');
  const cost = sacksCost(S), gain = sum(Object.entries(S.buy).map(([k, n]) => n * (kgPrice(k, d, 'shop') - kgPrice(k, d, 'sack')) * BAZAAR[k].kg)); $('sacks').textContent = cost ? `Sacks today: ${inr(cost)}. By the time they run out they save about ${inr(gain)}.` : `A sack weighs 50 kg and costs ${inr(packPrice('aloo', d))} for potatoes or ${inr(packPrice('atta', d))} for flour. An oil tin is 15 kg.`;
  // the money
  $('ups').innerHTML = Object.entries(UPS).map(([k, u]) => { const on = !!S.up[k], paid = u.cost && k in S.up, wait = u.from > d, poor = !paid && spare() < u.cost; return `<button data-up="${k}" aria-pressed="${on}"${wait || poor ? ' disabled' : ''}><b>${u.name}</b>${u.text}<em>${wait ? `From ${CAL[u.from][1]} ${MONTH[CAL[u.from][0]]}` : paid && !on ? 'Yours, put away' : k === 'second' ? `${on ? '' : inr(u.cost) + '. '}Brings about ${inr(bishu(S))} today` : paid ? 'Yours' : u.cost ? inr(u.cost) : `${inr(u.each)} a day`}</em></button>`; }).join('');
  $('loans').innerHTML = `<li><div><b>The mahajan</b><p>${S.owe ? `You owe ${inr(S.owe)}. ` : ''}5% interest a month, taken every night.</p></div><div><button class="small" data-loan="1"${S.owe >= MAHAJAN.max ? ' disabled' : ''}>Borrow ₹5,000</button><button class="small" data-loan="-1"${S.owe && spare() >= MAHAJAN.step ? '' : ' disabled'}>Pay back</button></div></li>` + (d < UPS.paper.from ? '' : `<li><div><b>Bank loan, PM SVANidhi</b><p>${S.bank ? `${inr(S.bank)} left. ${inr(LOAN.emi)} goes on the 5th.` : S.took ? 'Paid off.' : S.up.paper ? '₹15,000 at 10.5% a year, and 7% comes back. ₹1,322 on the 5th of each month.' : 'Needs the KMC certificate.'}</p></div><div>${S.took ? S.bank ? `<button class="small" data-loan="close"${spare() >= S.bank ? '' : ' disabled'}>Pay it off</button>` : '' : `<button class="small" data-loan="bank"${S.up.paper ? '' : ' disabled'}>Take it</button>`}</div></li>`);
  const worth = S.cash - S.owe - S.bank; $('goal').textContent = `${inr(worth)} of ${inr(GOAL)} for the shop`; $('goal').style.setProperty('--p', clamp(worth / GOAL * 100, 0, 100) + '%');
  let due = d + 1; while (due < DAYS && !bills(due).length) due++; $('due').textContent = due < DAYS ? `Next bill: ${bills(due).map(([a, n]) => `${a}, ${inr(n)}`).join(' and ')}, on ${short(due)}.` : 'No more bills this year.';
  Scene.set({ ...street(d), spot: S.spot, up: S.up, n: S.n, rival: going });
  if (fresh) {
    G = null; save(); Scene.set({ view: 0, T: 0.35, G: null, won: false }); Scene.idle(); pickTab('plate');
    if (S.did.sold && !S.did.bazaar) $('t-bazaar').dataset.new = 1; if (Object.values(UPS).some(u => u.from <= d && u.from > (S.did.money ?? 0))) $('t-money').dataset.new = 1; // until you have looked
    show('plan'); $('day').focus({ preventScroll: true });
  } else if (focus) document.querySelector(`[data-${focus[0]}="${focus[1]}"]${document.activeElement?.dataset?.by ? `[data-by="${document.activeElement.dataset.by}"]` : ''}`)?.focus({ preventScroll: true });
}
$('plan').addEventListener('input', e => { S[e.target.id] = +e.target.value; if (e.target.id === 'fry') S.own = 1; plan(); });
$('plan').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, by = +d.by, key = Object.entries(d);
  if (d.step) { const r = $(d.step); S[d.step] = clamp(S[d.step] + by, +r.min, +r.max); if (d.step === 'fry') S.own = 1; }
  else if (d.pack) S.buy[d.pack] = Math.max(0, (S.buy[d.pack] || 0) + by);
  else if (d.spot) { if (d.spot !== S.spot) goTo(S, d.spot); }
  else if (d.up) { flip(S, d.up); Snd.start(); Snd.play('mashed'); }
  else if (d.loan) { if (d.loan === 'bank') { S.took = 1; S.bank = LOAN.size; S.cash += LOAN.size; } else if (d.loan === 'close') { S.cash -= S.bank; S.bank = 0; } else { S.owe += d.loan * MAHAJAN.step; S.cash += d.loan * MAHAJAN.step; } }
  else return;
  plan(); if (!d.pack) save(); document.querySelector(key.map(([k, v]) => `[data-${k}="${v}"]`).join(''))?.focus({ preventScroll: true }); // the list was redrawn, so put the focus back
});
$('start').onclick = () => { Snd.start(); plan(1); };
$('open').onclick = () => {
  save(); Snd.start(); G = openShift(S, Math.random() * 1e9 | 0); talk.forEach(q => q.e.remove()); talk = []; bubs.forEach(b => { b.key = ''; });
  Scene.set({ G, view: 1, up: S.up }); show(''); $('hud').hidden = false;
};

function finish() { // the evening is over
  holding = 0; banner(G.stock ? 'Closing time' : 'Sold out!'); for (const e of [...bubs, ...potBtn, boxTag, bowlTag, hint]) e.hidden = true; $('run').style.opacity = 0; talk.forEach(q => q.e.remove()); talk = [];
  const L = closeDay(S, G); save(); note(L); setTimeout(() => { $('hud').hidden = true; Scene.set({ view: 0, T: 1 }); results(L); }, Scene.calm ? 900 : 1600);
}
function didaSays(L) { // she always picks the costliest mistake
  const each = Math.max(1, (L.sales - L.cost) / Math.max(1, L.plates)), walked = Math.max(0, L.crowd - L.plates - L.short), unit = L.cost / Math.max(1, L.plates * L.n), dear = L.n < L.going ? Math.min(L.crowd * pull(L.going, L.going, L.naam) / pull(L.going, L.n, L.naam), L.can * L.n / L.going) * (PLATE - L.going * unit) - L.plates * each : 0, // what the going plate would have made instead
    limp = L.stale * (L.goods.atta + L.goods.oil + L.goods.gas) / Math.max(1, L.fried);
  const say = [
    [walked * each, `About ${plates(walked)} walked away because the line was slow. ${L.n > 5 ? `Put ${L.n - 1} in the plate, or get quicker.` : L.help ? 'Even with Montu. That is a good problem to have.' : L.d < UPS.montu.from ? 'Two hands are only two hands.' : 'Montu is asking for work, you know.'}`],
    [L.short * each, `You ran out of shells. Another ${plates(L.short)} would have sold, so fry more.`],
    [limp, `${num(L.stale)} shells went limp. That is ${inr(limp)} of flour, oil and gas in the bin.`],
    [L.extra, `The para shop took ${inr(L.extra)} more than Posta Bazar would have. Buy sacks when you have the cash.`],
    [dear, `They give ${L.going} and you gave ${L.n}. People can count.`],
    [L.d > 30 ? L.cost - L.jan : 0, `The same ingredients cost ${inr(L.cost - L.jan)} less on 1 January. ${L.n > 6 ? 'Everyone else will cut the plate too, you will see.' : 'Your smaller plate is hiding it.'}`],
  ].sort((a, b) => b[0] - a[0])[0];
  return L.lent ? `The galla was empty, so I had to send you to the mahajan for ${inr(L.lent)}. He never forgets.` : say[0] > 70 ? say[1] : L.earned > 1500 ? 'Your grandfather never had a night like this one.' : 'Clean work. Now do it again.';
}
function results(L) { // the evening's hisaab, or the whole year's once it is over
  const end = S.over, worth = S.cash - S.owe - S.bank;
  $('resP').hidden = $('year').hidden = $('end').hidden = !end; $('hour').hidden = $('rows').hidden = !!end;
  if (end) { Scene.set({ ...street(S.d - 1), spot: 'para' }); $('resH').textContent = { shop: 'The shop is yours', short: 'Not this year', bust: 'The thela is sold' }[end]; yearEnd(worth); } // the year ends in front of the shop
  else {
    Scene.set({ ...street(L.d), spot: L.spot }); $('resH').textContent = `${WEEK[CAL[L.d][2]]}’s hisaab`;
    $('net').innerHTML = `${inr(L.net)} <small>${L.net < 0 ? 'short after feeding the house' : 'left after feeding the house'}</small>`; $('net').className = L.net < 0 ? 'net bad' : 'net';
    $('hour').textContent = `You served ${num(L.plates)} of ${num(L.crowd)} people${L.best > 9 ? `, with ${L.best} puchkas in a row on time` : ''}. Your name is ${L.now.toFixed(1)} out of 5.`;
    const goods = Object.entries(L.goods).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${SAY[k]} ${inr(v)}`).join(', ');
    $('rows').innerHTML = [[`${plates(L.plates)} at ₹20`, L.sales], [`Ingredients<small>${goods}</small>`, -L.cost], ['The footpath', -L.fee], L.help && ['Montu', -L.help], L.qr && ['QR soundbox', -L.qr], L.two && ["Bishu's thela", L.two], L.interest >= 1 && ['Interest', -L.interest], ['You earned', L.earned, 1], ['Food at home', -L.food], ...bills(L.d).map(([a, n]) => [a, -n]),
      ['Left over', L.net, 1], Math.abs(L.stock) > 1 && [L.stock > 0 ? 'Put into sacks for later' : 'Sacks used from the store', -L.stock], L.repaid > 1 && ['Bank loan paid back', -L.repaid], L.lent && ['Borrowed from the mahajan', L.lent], ['Cash in the galla', S.cash, 1]].filter(Boolean).map(([a, n, big]) => `<li${big ? ' class="sum"' : ''}><span>${a}</span><b>${inr(n)}</b></li>`).join('');
    $('dida').textContent = 'Dida: ' + didaSays(L);
  }
  Scene.idle(); $('stand').textContent = standing(); $('next').textContent = end ? 'Live the year again' : `Plan ${short(S.d)}`; show('res'); $('resH').focus({ preventScroll: true }); if (end) lines();
}
function yearEnd(worth) {
  const best = store(KEY + '-best'), months = MONTH.map((_, m) => sum(S.log.filter(l => CAL[l.d][0] === m).map(l => l.net))).slice(0, CAL[S.d - 1][0] + 1), top = Math.max(1, ...months.map(Math.abs)), avg = sum(S.log.map(l => l.earned)) / S.d * 30.4, more = sum(S.log.map(l => l.cost - l.jan));
  if (S.over !== 'bust' && !(best >= worth)) store(KEY + '-best', Math.round(worth)); Scene.set({ won: S.over === 'shop', T: 0.9 });
  $('resP').textContent = { shop: `You paid the ${inr(GOAL)} advance, and the board goes up tomorrow: ফুচকা ঘর.`, short: `The shop wanted ${inr(GOAL)}. This is what you have after paying what you owe.`, bust: `On ${short(S.d - 1)} the money ran out, and the mahajan took the thela.` }[S.over] + ` You sold ${plates(sum(S.log.map(l => l.plates)))}, and your best month was ${MONTH[months.indexOf(Math.max(...months))]}.` + (best > Math.max(0, worth) ? ` Your best year saved ${inr(best)}.` : '');
  $('net').innerHTML = `${inr(worth)} <small>${worth < 0 ? 'owed' : 'saved'}</small>`; $('net').className = S.over === 'shop' ? 'net' : 'net bad';
  $('year').innerHTML = months.map((n, m) => `<div class="${n < 0 ? 'bad' : ''}" title="${MONTH[m]}: ${inr(n)}"><i style="--h:${Math.round(Math.abs(n) / top * 78)}%"></i>${MONTH[m][0]}</div>`).join('');
  $('dida').textContent = 'Dida: ' + { shop: worth > GOAL * 1.6 ? 'One shop? With this money I would take the whole corner.' : 'Keep the thela too. A shop cannot chase a crowd.', short: worth > GOAL * 0.6 ? 'So close. The shop will still be empty in January, I asked.' : 'You ate, the house ate, and nobody took the thela. That is also a year.', bust: 'We start again. I still have my bangles.' }[S.over];
  $('wages').innerHTML = bars([['You', Math.max(0, avg), inr(avg), avg >= 17914 ? '#1a7440' : '#b3122d'], ['Self-employed men, India', 17914, '₹17,914'], ['Minimum, unskilled shop work', 10558, '₹10,558']]);
  $('infl').textContent = `At the prices of 1 January, your ingredients would have cost ${inr(Math.abs(more))} ${more > 0 ? 'less' : 'more'}`;
}
function lines() { // the year's prices on one scale
  const s = $('lines'), W = s.clientWidth, H = 190, R = 108, Y = v => H - 22 - (v - 45) / 142 * (H - 34), X = d => 4 + d / (DAYS - 1) * (W - R), end = DAYS - 1, set = [['gas', '#14418b'], ['sugar', '#b8447a'], ['aloo', '#8a5f2c'], ['oil', '#a86f00']].map(([k, c]) => ({ k, c, v: BAZAAR[k].day.map(v => v / BAZAAR[k].day[0] * 100) })).sort((a, b) => b.v[end] - a.v[end]);
  let y = -99; s.innerHTML = `<line x1="4" x2="${W - R}" y1="${Y(100)}" y2="${Y(100)}" stroke="#b7c9e2"/>` + [0, 3, 6, 9].map(m => `<text x="${X(at(m, 1))}" y="${H - 2}" fill="#1f1b2e">${MONTH[m].slice(0, 3)}</text>`).join('') + set.map(q => { y = Math.max(y + 18, Y(q.v[end]) + 5); return `<polyline points="${q.v.map((v, d) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${q.c}" stroke-width="2.500" stroke-linejoin="round"/><text x="${W - R + 9}" y="${y}" fill="${q.c}">${BAZAAR[q.k].name} ${Math.round(q.v[end])}</text>`; }).join('');
}
new ResizeObserver(() => { if (!$('end').hidden) lines(); }).observe($('lines'));
$('next').onclick = () => { if (S.over) { const did = S.did; S = newYear(); S.did = did; } plan(1); };

// ---- the leaderboard. It lives on Vercel (api/scores.js), and without it the game is the same
const API = 'https://puchka-thela.vercel.app/api/scores', HOME = 'https://rimarusama.github.io/puchka-thela/', ME = KEY + '-me';
const me = store(ME) || {}; // your bests on this phone: cash and its day, run, and how many evenings are not sent yet (due). Once you join: a secret id, your name, and the key the board shows for you
let ranks = null, by = 2, came = 'intro'; // the rows [key, name, savings, day, run], the column to rank by, and the page to go back to
const keep = () => store(ME, me), when = d => `${CAL[d][1]} ${MONTH[CAL[d][0]]}`, nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
const table = col => [...ranks.filter(r => r[0] !== me.key), ...me.name ? [[me.key, me.name, me.cash, me.day, me.run]] : []].sort((a, b) => b[col] - a[col]), place = col => table(col).findIndex(r => r[0] === me.key) + 1; // with your numbers as they are now
async function ask(q) { // reads the board, or gives it your news first
  const r = await fetch(API, q && { method: 'POST', body: JSON.stringify({ id: me.id, ...q }) }), a = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(), { say: a.error });
  ranks = a.rows; if (a.you) me.key = a.you;
}
const tell = async name => { const { cash, day, run, due } = me; await ask({ name, cash, day, run }); me.name = name; me.due -= due; keep(); };
function note(L) { // after every evening
  const worth = Math.max(0, Math.round(S.cash - S.owe - S.bank)); if (!(me.cash >= worth)) { me.cash = worth; me.day = L.d; }
  me.run = Math.max(me.run || 0, L.best); me.due = (me.due || 0) + 1; keep(); if (me.name && (me.due > 4 || S.over)) tell(me.name).catch(() => {}); // every fifth evening, or when you open the board
}
const standing = () => me.name && ranks ? `You are ${nth(place(2))} of ${table(2).length} for savings and ${nth(place(4))} for puchkas in a row.` : 'How does your thela do against everyone else’s?';
function drawBoard(say = '') {
  for (const b of $('by').children) b.setAttribute('aria-pressed', +b.dataset.col === by);
  const all = ranks ? table(by) : []; $('many').textContent = ranks ? `${num(all.length)} ${all.length === 1 ? 'thela' : 'thelas'}` : '';
  $('ranks').innerHTML = all.map(([k, name, cash, day, run], i) => i < 50 || k === me.key ? `<li${k === me.key ? ' class="you"' : ''}><b>${i + 1}</b><span>${name.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)}</span><em>${by === 2 ? `${inr(cash)}<small>by ${when(day)}</small>` : num(run)}</em></li>` : '').join('');
  $('put').textContent = me.name ? 'Change' : 'Join'; $('mine').hidden = !me.name; $('word').textContent = say || (!ranks ? '' : !all.length ? 'Nobody is here yet. Be the first.' : me.name ? standing() : '');
  if (me.name ? $('ranks').nextElementSibling !== $('join') : $('ranks').previousElementSibling !== $('join')) $('ranks')[me.name ? 'after' : 'before']($('join')); // the name box is on top until you have joined
  if (me.name && ranks) $('brag').href = 'https://x.com/intent/post?' + new URLSearchParams({ text: `I saved ${inr(me.cash)} by ${when(me.day)} in Puchka Thela, a game where you run a puchka cart in Kolkata. That is ${nth(place(2))} on the leaderboard. Beat me:`, url: HOME });
}
const trouble = e => drawBoard(e.say || (/claude/.test(location.hostname) ? `The leaderboard is on the public page: ${HOME.slice(8)}` : 'The leaderboard is not answering right now. Your score is safe here and goes up next time.'));
async function openBoard() {
  came = ['intro', 'plan', 'res'].find(k => !$(k).hidden); $('who').value = me.name || ''; drawBoard('Asking around…'); show('board'); $('boardH').focus({ preventScroll: true });
  try { await (me.name && me.due ? tell(me.name) : ask()); drawBoard(); } catch (e) { trouble(e); }
}
for (const b of document.querySelectorAll('[data-board]')) b.onclick = openBoard;
$('by').onclick = e => { const b = e.target.closest('button'); if (b) { by = +b.dataset.col; drawBoard(); } };
$('join').onsubmit = async e => {
  e.preventDefault(); if (me.cash === undefined) return drawBoard('Play one evening first, then put your name here.');
  me.id ||= crypto.randomUUID(); keep(); $('put').disabled = true;
  try { await tell($('who').value.trim()); drawBoard(`Your name is up. ${standing()}`); } catch (e) { trouble(e); } $('put').disabled = false;
};
$('leave').onclick = async () => { try { await ask({ off: 1 }); delete me.name; delete me.key; keep(); $('who').value = ''; drawBoard('Your name is off the board.'); $('who').focus(); } catch (e) { drawBoard(e.say || 'The leaderboard is not answering right now, so your name is still up. Try again later.'); } };
$('back').onclick = () => { if (came === 'res') $('stand').textContent = standing(); show(came); $(came === 'plan' ? 'day' : came === 'res' ? 'resH' : 'start').focus({ preventScroll: true }); };
if (me.name) ask().catch(() => {}); // for your place on the hisaab

// ---- go
let slow = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (G && !G.over) { if (holding) mash(G, dt); step(G, dt); heard(); }
  Scene.frame(dt); overlay(dt); Snd.bed(); if (Scene.rang()) Snd.play('tram');
  slow = raw > 0.2 ? slow : raw > 0.034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70 && Scene.cheaper()) slow = 0;
}
if (S.over) { Scene.set({ up: S.up }); results(); } else if (S.d || S.log.length) plan(1); else { Scene.set({ ...street(0), spot: 'para', up: {}, T: 0.5 }); Scene.idle(); show('intro'); }
requestAnimationFrame(loop);
}
