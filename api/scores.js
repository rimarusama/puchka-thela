// The leaderboard's server, on Vercel. One small private file holds every player's best, and the game only reaches it through here.
const { createHash } = require('crypto');
const FILE = 'board.json', KEEP = 500;
// shortcut: Vercel's free storage takes 2,000 writes and 10,000 reads in 30 days and then locks for up to a month, so saving stops at 1,800 and visitors share one read every ten minutes; move to a database if the game gets that busy
const WRITES = 1800;
const HIDDEN = []; // to take a name down, put its key here (the first column of the list)
const [ANY, WORD] = Buffer.from('ZnVjayBtb3RoZXJmIGN1bnQgZmFnb3Qgd2hvcmUgc2x1dCBwdXN5IGJpdGNoIGFzaG9sZSBoaXRsZXIgcmFwaXN0IHBvcm4gY2h1dGl5YSBjaHV0aWEgY2h1dHlhIG1hZGFyY2hvZCBtYWRhcmNob3QgbWFkcmNob2QgYmVoZW5jaG9kIGJlaG5jaG9kIGJoZW5jaG9kIGJlbmNob2QgYmFoYW5jaG9kIGJhaW5jaG9kIGJhbmNob2QgYmhvc2RpIGJob3NhZGkgYmhvc2RhIGJob3NyaSBib2thY2hvZCBraGFua2kgZ3VkbWFyYSDgpJrgpYLgpKQg4KSa4KWB4KSkIOCkruCkvuCkpuCksOCkmuCli+CkpiDgpKzgpLngpKjgpJrgpYvgpKYg4KSt4KWH4KSo4KSa4KWL4KSmIOCkl+CkvuCkguCkoSDgpJfgpL7gpIHgpKEg4KSy4KSC4KShIOCksOCkguCkoeClgCDgpK3gpYvgpLjgpKEg4KaW4Ka+4Kao4KaV4Ka/IOCmmuCngeCmpiDgpprgp4vgpqYg4Kau4Ka+4KaX4Ka/IOCmruCmvuCml+CngHxzaGl0IGRpY2sgY29jayBjdW0gc2V4IHJhcGUgbmF6aSBnYW5kIGdhbmR1IGx1bmQgbGF1ZGEgbGF2ZGEgbGF3ZGEgcmFuZGkgY2h1dCBjaG9kIGNob2R1IGxvZHUgYnNkayBmYWcgbmlnYSBuaWdlciBoYXJhbWkgamhhbnQgamhhdHUgbWFnaQ==', 'base64').toString().split('|').map(s => s.split(' ')); // common abuse in English, Hindi and Bengali, unreadable here on purpose: anywhere in a name, or as a whole word

const keyOf = id => createHash('sha256').update(id).digest('hex').slice(0, 12); // the id never leaves the player's phone and this server, so nobody can write as somebody else
const most = day => 6000 + 1500 * (day + 1); // about twice what the quickest robot player in test.js saves
const refuse = say => { throw Object.assign(new Error(say), { say }); }; // `say` is shown to the player
const whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;
const bare = s => s.normalize('NFKD').toLowerCase().replace(/[013457@$]/g, c => 'oieast'['013457'.indexOf(c)] || (c === '@' ? 'a' : 's')).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
function rude(name) { const words = name.split(/[\s_.'-]+/).map(bare), all = words.join(''); return ANY.some(w => /[a-z]/.test(w) ? all.includes(w) : name.includes(w)) || WORD.some(w => all === w || words.includes(w)); }

// Puts one player's news into the board, and answers whether there is anything to save. A row is [name, savings, day of the year, best run].
function merge({ rows, writes }, q, now) {
  if (typeof q?.id !== 'string' || !/^[\w-]{20,64}$/.test(q.id)) refuse('That did not come from the game.');
  const k = keyOf(q.id), old = rows[k], today = new Date(now).toISOString().slice(0, 10); for (const d in writes) if (now - Date.parse(d) > 31 * 864e5) delete writes[d];
  if (q.off) { if (!old) return false; delete rows[k]; }
  else {
    const name = String(q.name ?? '').normalize('NFC').replace(/\s+/g, ' ').trim(), { cash, day, run } = q;
    if (!/^[\p{L}\p{M}\p{N}@_.' -]{2,16}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name)) refuse('Use 2 to 16 letters or numbers for your name.');
    if (rude(name)) refuse('Pick another name, please. Everyone can see this one.');
    if (!whole(day, 364) || !whole(run, 200) || !whole(cash, most(day))) refuse('That score does not add up.');
    const next = [name, ...old && old[1] >= cash ? old.slice(1, 3) : [cash, day], Math.max(run, old ? old[3] : 0)];
    if (old && next.every((v, i) => v === old[i])) return false;
    if (Object.values(writes).reduce((a, b) => a + b, 0) >= WRITES) refuse('The board is full for this month. Your score is safe on this phone.');
    rows[k] = next; const top = (i, n) => Object.keys(rows).sort((a, b) => rows[b][i] - rows[a][i]).slice(0, n);
    if (Object.keys(rows).length > KEEP) { const stay = new Set([...top(1, KEEP * 0.6), ...top(3, KEEP * 0.4)]); for (const key in rows) if (!stay.has(key)) delete rows[key]; }
  }
  writes[today] = (writes[today] || 0) + 1; return true;
}

const shown = ({ rows }) => Object.entries(rows).filter(([k]) => !HIDDEN.includes(k)).map(([k, r]) => [k, ...r]);
async function read(blob, fresh) { const f = await blob.get(FILE, { access: 'private', useCache: !fresh }); return f ? { etag: f.blob.etag, board: JSON.parse(await new Response(f.stream).text()) } : { board: { rows: {}, writes: {} } }; }
let memo, saves = {}; // the board as this server last saw it, and how often each connection has saved in these ten minutes (never stored)

module.exports = async (req, res) => {
  const blob = require('@vercel/blob'), now = Date.now(), slot = Math.floor(now / 6e5), from = req.headers['x-forwarded-for']; res.setHeader('Access-Control-Allow-Origin', '*'); // the game is on another address, and the list is public
  try {
    if (req.method !== 'POST') {
      if (!memo || now - memo.t > 6e5) memo = { t: now, board: (await read(blob)).board };
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60'); return res.json({ rows: shown(memo.board) });
    }
    // shortcut: each running copy of this server counts for itself, so a flood gets a few times more through; add the firewall rule in the README if that happens
    if (saves.slot !== slot) saves = { slot }; if ((saves[from] = (saves[from] || 0) + 1) > 30) refuse('Too many saves at once. Try again in ten minutes.');
    let q; try { q = JSON.parse(req.body); } catch { refuse('That did not come from the game.'); }
    merge(structuredClone(memo?.board || { rows: {}, writes: {} }), q, now); // turns nonsense away, and everybody once the month is full, before it costs a read
    for (let tries = 0; ; tries++) {
      const { board, etag } = await read(blob, 1); memo = { t: now, board };
      if (merge(board, q, now)) try { await blob.put(FILE, JSON.stringify(board), { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, ...etag && { ifMatch: etag, allowOverwrite: true } }); }
      catch (e) { memo = null; if (tries < 4 && (!etag || e instanceof blob.BlobPreconditionFailedError)) continue; throw e; } // somebody else saved in between, so read it again
      return res.json({ you: keyOf(q.id), rows: shown(board) });
    }
  } catch (e) { if (!e.say) console.error(e); res.status(e.say ? 400 : 503).json({ error: e.say || '' }); }
};
Object.assign(module.exports, { merge, keyOf, most, ANY, WORD });
