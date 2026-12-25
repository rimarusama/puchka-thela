// Run with: node test.js. Robot players live whole years day by day, so the money adds up and the year stays hard but winnable.
const fs = require('fs'), assert = require('assert');
eval(fs.readFileSync(__dirname + '/sim.js', 'utf8').replace(/^const /gm, 'var '));
// A stand-in player. slow: seconds between one job and the next.
function robot(G, slow, dt = 0.05) {
  let wait = 0; const dull = G.r() * 0.2;
  while (!G.over) {
    if (wait > 0) wait -= dt;
    else if (G.bowl < 3) { mash(G, dt); }
    else {
      const ready = G.front.map((c, i) => [c, i]).filter(([c]) => c && c.st !== 'pay' && !c.late && c.eat < 0.1).sort((a, b) => b[0].idle - a[0].idle), same = ready.find(([c]) => c.st === 'fau' || c.sweet === !!G.pot) || ready[0];
      if (same) { const [c, i] = same; if (c.st !== 'fau' && c.sweet !== !!G.pot) swap(G, c.sweet ? 1 : 0); else give(G, i); wait = slow * (0.7 + G.r() * 0.6 + dull); }
    }
    step(G, dt); if (G.watch) G.watch(G); G.ev.length = 0;
  }
  return G;
}
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN'), total = S => S.cash - S.owe - S.bank;
const fryFor = S => { S.fry = clamp(Math.round((wantedOf(S) * 1.08 - S.shells) / 20) * 20, 0, 1800); };
const buy = (S, k, spare = 1500) => { const u = UPS[k]; if (S.up[k] || u.from > S.d || S.cash < u.cost + spare) return; flip(S, k); };
const stock = (S, days, keep) => { // top up the sacks, cheapest saving first, with whatever cash is spare
  let left = S.cash - keep;
  for (const k of ['aloo', 'atta', 'oil', 'sugar']) if (uses(S, k)) { const b = BAZAAR[k], use = b.use * wantedOf(S); if ((S.store[k]?.q || 0) < use * days && left > packPrice(k, S.d)) { S.buy[k] = 1; left -= packPrice(k, S.d); } }
};
const best = (S, spots) => { let top = -1e9, pick = [S.spot, S.n]; for (const s of spots) if (openOn(s, S.d)) for (let n = 4; n <= 10; n++) { S.spot = s; S.n = n; fryFor(S); const v = selling(S) * mine(S) - feeOf(S); if (v > top) { top = v; pick = [s, n]; } } [S.spot, S.n] = pick; fryFor(S); return top; };
const PLAYERS = {
  sleepy: S => fryFor(S), // never touches a thing
  sensible: S => { for (const k of ['qr', 'mishti', 'tarp', 'paper']) buy(S, k); best(S, ['para', 'college', 'victoria', 'puja']); stock(S, 1, 3000); }, // goes where the bars on the planning page say
  sharp: S => { // borrows, hires and hoards as well
    for (const k of ['qr', 'mishti', 'tarp', 'paper']) buy(S, k); if (S.d < at(7, 1)) buy(S, 'second', 2500);
    if (S.up.paper && !S.took) { S.took = 1; S.bank = LOAN.size; S.cash += LOAN.size; } while (S.owe && S.cash > MAHAJAN.step + 6000) { S.owe -= MAHAJAN.step; S.cash -= MAHAJAN.step; }
    S.up.montu = 0; const a = best(S, Object.keys(SPOTS)); if (UPS.montu.from <= S.d) { const was = [S.spot, S.n]; S.up.montu = 1; if (best(S, Object.keys(SPOTS)) - UPS.montu.each < a) { S.up.montu = 0; [S.spot, S.n] = was; fryFor(S); } }
    stock(S, 1.5, 2500); if (S.d === at(3, 30)) while (S.cash - sacksCost(S) > packPrice('gas', S.d) + 7000) S.buy.gas = (S.buy.gas || 0) + 1;
  },
};
function year(style, slow, seed, watch) {
  const S = newYear(); let played = 0, skipped = 0;
  while (!S.over) {
    PLAYERS[style](S); const T = structuredClone({ ...S, log: [] }); skipped += closeDay(T, usual(T)).plates; const before = S.cash, G = robot(openShift(S, seed * 1000 + S.d), slow), L = closeDay(S, G);
    assert(Math.abs(L.net - (L.cash + L.stock + L.repaid)) < 0.01, 'profit must equal the change in cash, stock and debt');
    assert(Math.abs(S.cash - before - L.cash - L.lent) < 0.01 && S.shells >= 0 && L.plates * L.n <= L.fried + 1800); assert(L.d || Math.abs(L.jan - L.cost) < 1, '1 January must cost what 1 January costs'); assert(Object.values(L).every(v => typeof v !== 'number' || Number.isFinite(v)));
    played += L.plates;
    if (watch && (S.d % watch === 0 || S.over)) console.log(CAL[L.d][1] + ' ' + MONTH[CAL[L.d][0]].slice(0, 3), WEEK[CAL[L.d][2]].slice(0, 3), wetOn(L.d) ? 'wet' : '   ', L.spot.padEnd(8), 'n', L.n, 'rate', L.going, 'plates', L.plates, 'of', L.crowd.toFixed(0), 'short', L.short, 'stale', L.stale, 'cost/pl', (L.cost / L.plates).toFixed(2), 'net', inr(L.net), 'cash', inr(S.cash), 'owe', S.owe, 'naam', L.now.toFixed(2), 'lag', S.lag.toFixed(2), Object.keys(S.up).filter(k => S.up[k]).join());
  }
  assert(Math.abs(skipped / played - 1) < 0.05, `skipping must sell what playing does: ${style} ${slow}, ${(skipped / played).toFixed(3)}`);
  return S;
}
{ // what you add you can remove: it is paid for once, and no sugar is ordered or used while the pot is away
  const S = newYear(); S.d = UPS.mishti.from; const plain = perHour(S), day = () => { S.fry = 400; return closeDay(S, usual(S)); };
  flip(S, 'mishti'); S.buy.sugar = 1; assert(S.cash === CASH0 - UPS.mishti.cost && perHour(S) > plain);
  flip(S, 'mishti'); assert(perHour(S) === plain && !sacksCost(S)); flip(S, 'mishti'); assert.equal(S.cash, CASH0 - UPS.mishti.cost, 'bringing it back must be free');
  S.buy.sugar = 1; day(); const kg = S.store.sugar.q; flip(S, 'mishti'); const L = day();
  assert(kg > 0 && S.store.sugar.q === kg && !L.goods.sugar); assert(Math.abs(L.net - (L.cash + L.stock + L.repaid)) < 0.01, 'the ledger must still add up');
}
if (process.argv[2] === 'look') { const S = year(process.argv[3] || 'sensible', +process.argv[4] || 0.42, 3, +process.argv[5] || 9); console.log(S.over, inr(total(S))); }
else for (const style of Object.keys(PLAYERS)) for (const [who, slow] of [['quick', 0.22], ['average', 0.42], ['casual', 0.55], ['slow', 0.75]]) {
  const N = 5, ys = Array.from({ length: N }, (_, i) => year(style, slow, i + 1)), end = ys.map(total).sort((a, b) => a - b), bust = ys.filter(S => S.over === 'bust');
  console.log(style.padEnd(9), who.padEnd(8), 'middle', inr(end[N >> 1]).padStart(10), ' worst', inr(end[0]).padStart(10), ' best', inr(end.at(-1)).padStart(10), ' reached the shop', Math.round(end.filter(x => x >= GOAL).length / N * 100) + '%', bust.length ? ` sold the thela ${bust.length} of ${N}, about ${MONTH[CAL[bust[0].d][0]]}` : '');
}
