// ===== Killers app: UI, animation, local + online play =====
(() => {
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = REDUCED ? 0.35 : 1;
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

// ---------- flavor text ----------
const ROASTS = ['Take your time, sweetie.', 'Is this your first day?', 'You look nervous.', 'My grandma deals faster and she’s been dead since 2009.',
  'Those hands have never done an honest day’s work.', 'Is that a shuffle or a cry for help?', 'Your ex warned us about this.', 'We’re aging over here.',
  'Shaking like a Chihuahua in a snowstorm.', 'Deal like you mean it, coward.', 'Who taught you to shuffle, a raccoon?', 'Slow hands. Slower brain.'];
const PASS_LINES = ['Pass. Reflecting on where my life went wrong.', 'Pass, but I’m watching you.', 'Pass. Don’t get comfortable.', 'I’ll allow it. Pass.', 'Pass. For now.', 'Pass. I’m being merciful.'];
const TAUNTS = ['Beulah is never to be disrespected.', 'Read ’em and weep.', 'Is this your first day?', 'You look nervous.', 'Sit down.', 'Pesoido energy.',
  'I’m chill. (I’m not chill.)', 'Respect the pecking order.', 'That was a cry for help.', 'Who raised you?', 'Take your time, sweetie.', 'Stay on theme.'];
const TITLES = ['Chlamydia Ghost', 'Soggy Sandwich', 'Regional Manager of Losing', 'Wet Napkin', 'Discount Raccoon', 'Human Participation Trophy', 'Expired Coupon',
  'Lukewarm Tap Water', 'Gas Station Sushi', 'The Family Disappointment', 'Unpaid Intern of the Table', 'Damp Sock', 'Clearance Bin Clown'];
const SCANDALS = ['Trending for licking feet in a Target', 'Caught returning a used rotisserie chicken', 'Banned from Olive Garden for breadstick fraud',
  'Cried at a Build-A-Bear and asked for the manager', 'Exposed for 47 Pinterest boards about their ex', 'Arrested for impersonating a mall Santa in July',
  'Still pays for Myspace premium', 'Kicked out of a kids’ spelling bee for heckling', 'Sold Grandma’s casserole dish on eBay',
  'Runs a burner account that only argues with weather apps', 'Got caught re-gifting a fruitcake back to the same aunt', 'Lost a staring contest to a mannequin'];
const BOT_NAMES = ['Aunt Gloria', 'Deacon Ray', 'Cousin Tiff', 'Lil Kev', 'Grandma Bev', 'Uncle Pete', 'Miss Pearl', 'Big Ron'];
const BOT_BRAG = ['Sit DOWN.', 'Bow to me.', 'Respect the pecking order.', 'Did that hurt? Good.', 'Somebody call your mama.', 'Write that in your diary.'];
const BOT_LOW = ['I can taste victory.', 'Y’all better hurry.', 'Two cards. Sweating yet?'];
const BOT_POISON = ['POISON, baby.', 'Drink up.', 'Molotov delivered.', 'Clean that table up for me.'];

// ---------- sound ----------
let actx = null, soundOn = ls.get('k_sound', '1') === '1';
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } return actx; }
function tone(freq, dur, type = 'sine', vol = .15, when = 0, slide) {
  const a = audio(); if (!a || !soundOn) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol = .2, when = 0, hp = 800) {
  const a = audio(); if (!a || !soundOn) return;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + when);
}
const SFX = {
  deal: () => noise(.05, .12, 0, 2500),
  slap: () => { noise(.09, .35, 0, 600); tone(140, .08, 'triangle', .2); },
  pass: () => tone(330, .12, 'sine', .08, 0, 260),
  clear: () => noise(.35, .12, 0, 1500),
  boom: () => { tone(90, .9, 'sawtooth', .3, 0, 30); noise(.8, .4, 0, 100); tone(880, .3, 'square', .05, .05, 110); },
  diva: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .5, 'triangle', .1, i * .09)); },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .35, 'square', .06, i * .1)); },
  sad: () => { [392, 370, 349, 262].forEach((f, i) => tone(f, .45, 'sawtooth', .06, i * .28)); },
  misdeal: () => { tone(220, .25, 'square', .1); tone(180, .4, 'square', .1, .25); },
};
document.addEventListener('pointerdown', () => { const a = audio(); if (a && a.state === 'suspended') a.resume(); }, { capture: true });

// ---------- cards ----------
function cardEl(c, back) {
  const d = el('div', 'card');
  if (back || c == null || c < 0) { d.classList.add('back'); return d; }
  const r = K.rank(c), s = K.SUITS[K.suit(c)], R = K.RANKS[r];
  if (K.red(c)) d.classList.add('red');
  d.dataset.c = c;
  const idx = () => { const i = el('div', 'idx'); i.append(R); const si = el('i', null, s); i.append(si); return i; };
  if (K.NAMED[c]) {
    d.classList.add('named');
    const img = new Image(); img.src = ART[['S', 'C', 'D', 'H'][K.suit(c)]]; img.alt = K.NAMED[c].name; img.draggable = false;
    d.append(img, idx(), el('div', 'nmstrip', K.NAMED[c].name.toUpperCase()));
    return d;
  }
  d.append(idx());
  const br = idx(); br.classList.add('br'); d.append(br);
  if (r >= 8 && r <= 10) { const f = el('div', 'face'); f.append(R); f.append(el('small', null, s)); d.append(f); }
  else { if (r === 11) d.classList.add('ace'); d.append(el('div', 'pip', s)); }
  return d;
}

// ---------- identity ----------
let myId = ls.get('k_id', null);
if (!myId) { myId = 'p' + Math.random().toString(36).slice(2, 10); ls.set('k_id', myId); }
let myName = ls.get('k_name', '');
const safeId = s => String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_').slice(0, 120);

// ---------- app state ----------
let mode = null;            // 'local' | 'online'
let room = null;            // current room object (authoritative copy we last received)
let shown = null;           // room we last rendered on the table
let animQ = Promise.resolve(), animating = 0;
let selected = new Set(), handOrder = [], sortMode = 'rank';
let db = null, userCap = null, canWrite = null, roomDoc = null, unsubRoom = null, unsubTalk = null, talkSeen = {};
let botTimer = null;

const isHost = () => room && room.hostId === myId;
const mySeat = () => room ? room.seats.findIndex(s => s.id === myId) : -1;
const seatName = i => (room && room.seats[i] ? room.seats[i].name : '?');
const youOr = (i, you = 'You') => (i === mySeat() ? you : seatName(i));

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
function show(id) { ['#home', '#lobby', '#table'].forEach(s => ($(s).hidden = s !== id)); }

// ================= HOME =================
let homeN = 4;
function buildHomeFan() {
  const f = $('#homeFan'); f.textContent = '';
  [48, 49, 50, 51].forEach((c, i) => {
    const d = cardEl(c); const rot = (i - 1.5) * 13, x = (i - 1.5) * 62;
    d.style.transform = `translateX(calc(-50% + ${x}px)) rotate(${rot}deg)`;
    d.addEventListener('pointerenter', () => (d.style.transform = `translateX(calc(-50% + ${x}px)) translateY(-18px) rotate(${rot}deg) scale(1.06)`));
    d.addEventListener('pointerleave', () => (d.style.transform = `translateX(calc(-50% + ${x}px)) rotate(${rot}deg)`));
    f.append(d);
    if (!REDUCED) d.animate([{ transform: 'translateX(-50%) translateY(40px) rotate(0deg)', opacity: 0 }, { transform: d.style.transform, opacity: 1 }],
      { duration: 700, delay: 120 * i, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
  });
}
function updateDealNote() {
  $('#countSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === homeN)));
  $('#twoPRow').hidden = homeN !== 2;
  $('#dealNote').textContent = homeN === 4 ? '13 cards each' : homeN === 3 ? '17 each, 1 burned' : `${$('#twoP').value} cards each`;
}
$('#countSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { homeN = +b.dataset.n; updateDealNote(); } });
$('#twoP').addEventListener('input', () => { $('#twoPVal').textContent = $('#twoP').value; updateDealNote(); });
$('#nameIn').value = myName;
function needName() {
  const v = $('#nameIn').value.trim().slice(0, 16);
  if (!v) { toast('The table needs something to call you.'); $('#nameIn').focus(); return false; }
  myName = v; ls.set('k_name', v); return true;
}
$('#botBtn').addEventListener('click', () => {
  if (!needName()) return;
  stopOnline();
  mode = 'local';
  const bots = BOT_NAMES.slice().sort(() => Math.random() - .5);
  const seats = [{ id: myId, name: myName }];
  for (let i = 1; i < homeN; i++) seats.push({ id: 'bot-' + i, name: bots[i], bot: true });
  const r = { code: null, localId: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hostId: myId, seats, twoP: +$('#twoP').value, phase: 'lobby', titles: {}, gameNo: 0 };
  room = r; shown = null;
  startNextGame(r, Math.floor(Math.random() * homeN));
});

// ================= ROOM COMMITS =================
function commit(r) {
  r.updated = Date.now();
  if (mode === 'local') { onRoom(JSON.parse(JSON.stringify(r))); return Promise.resolve(); }
  onRoom(JSON.parse(JSON.stringify(r)), true); // optimistic
  return roomDoc.set(r).catch(e => {
    if (e && e.code === 'invalid_argument') toast('This table won’t let you write. Ask the host to share the page with you as an Editor.', 5000);
    else toast('Couldn’t reach the table. Try again.');
  });
}
// Lobby edits read the latest copy first so a join that just landed isn't overwritten.
async function mutate(fn) {
  if (mode !== 'online') { const r = JSON.parse(JSON.stringify(room)); if (fn(r) !== false) commit(r); return; }
  try {
    const lease = await roomDoc.acquire({ holder: safeId(myId), ttlMs: 3000 });
    if (!lease.acquired) await sleep(700);
    const s = await roomDoc.get(); if (!s.exists) return;
    const r = s.data(); if (fn(r) !== false) await commit(r);
  } catch (e) { toast('Couldn’t update the table. Try again.'); }
}
function startNextGame(r, dealer) {
  r = JSON.parse(JSON.stringify(r));
  const n = r.seats.length;
  if (r.game && r.game.pesoido != null && r.game.title) r.titles[r.seats[r.game.pesoido].id] = r.game.title;
  r.gameNo = (r.gameNo || 0) + 1;
  const g = K.startGame(n, { twoP: r.twoP, seq: r.game ? r.game.seq : 0 });
  g.dealer = dealer; g.gameNo = r.gameNo; g.misdeal = Math.random() < 0.18;
  g.roastSeed = Math.floor(Math.random() * 1000);
  g.dealtTwos = g.hands.map(h => h.filter(c => K.NAMED[c]));
  r.game = g; r.phase = 'playing';
  commit(r);
}
function commitGame(next) {
  const r = JSON.parse(JSON.stringify(room));
  if (next.phase === 'over') {
    next.title = rand(TITLES);
    next.scandalOpts = SCANDALS.slice().sort(() => Math.random() - .5).slice(0, 3);
    r.phase = 'over';
  }
  r.game = next;
  return commit(r);
}

// ================= RECEIVING STATE =================
function onRoom(r, optimistic) {
  if (!r) return;
  // ignore stale echoes
  if (room && room.game && r.game && r.game.gameNo === room.game.gameNo && r.game.seq < room.game.seq && !optimistic) return;
  room = r;
  if (r.phase === 'lobby') { shown = null; renderLobby(); show('#lobby'); return; }
  show('#table');
  const snap = JSON.parse(JSON.stringify(r));
  animQ = animQ.then(() => step(snap)).catch(err => { console.error(err); });
}
async function step(r) {
  const prev = shown;
  const g = r.game, pg = prev && prev.game;
  if (pg && g.gameNo === pg.gameNo && g.seq === pg.seq) { // same move (e.g. scandal picked or echo)
    shown = r; renderTable(r); maybeOver(r); return;
  }
  animating++;
  try {
    const fresh = !pg || g.gameNo !== pg.gameNo;
    if (fresh && g.event.type === 'deal') { shown = r; layoutSeats(r); await animDeal(r); }
    else if (pg && g.seq === pg.seq + 1) {
      const ev = g.event;
      if (ev.type === 'play') await animPlay(prev, r, ev);
      else if (ev.type === 'pass') await animPass(r, ev);
      else if (ev.type === 'clear') await animClear(r, ev);
    }
  } finally { animating--; }
  shown = r;
  renderTable(r);
  maybeOver(r);
  maybeRecord(r);
  lessonAfter(r);
  scheduleBots();
}

// ================= TABLE LAYOUT =================
const POS = { 2: [null, 'top'], 3: [null, 'left', 'right'], 4: [null, 'left', 'top', 'right'] };
let layoutKey = '';
function baseSeat() { const m = mySeat(); return m >= 0 ? m : 0; }
function posOf(i) { const n = room.seats.length; return POS[n][(i - baseSeat() + n) % n]; }
function layoutSeats(r) {
  const key = r.seats.map(s => s.id).join('|') + '#' + baseSeat();
  if (key === layoutKey && $('#seats').children.length) return;
  layoutKey = key;
  const wrap = $('#seats'); wrap.textContent = '';
  r.seats.forEach((s, i) => {
    if (i === baseSeat()) return;
    const d = el('div', 'seat'); d.dataset.pos = posOf(i); d.dataset.seat = i;
    const av = el('div', 'avatar', (s.name[0] || '?').toUpperCase());
    av.append(el('div', 'bubble'));
    const meta = el('div', 'meta');
    d.append(av, el('div', 'nm', s.name), meta, el('div', 'minifan'));
    wrap.append(d);
  });
}
function seatEl(i) { return i === baseSeat() ? $('#meArea') : document.querySelector(`.seat[data-seat="${i}"]`); }
function anchor(i) {
  const e = i === baseSeat() ? $('#hand') : (seatEl(i) && seatEl(i).querySelector('.avatar'));
  if (!e) return { x: innerWidth / 2, y: innerHeight / 2 };
  const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}
function pileCenter() { const b = $('#pile').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
function cardSize() { const p = el('div', 'card'); p.style.visibility = 'hidden'; $('#fx').append(p); const b = p.getBoundingClientRect(); p.remove(); return { w: b.width, h: b.height }; }

function renderTable(r) {
  layoutSeats(r);
  const g = r.game, n = r.seats.length, me = mySeat();
  $('#codeBadge').hidden = mode !== 'online'; $('#codeBadge').textContent = r.code ? 'Table ' + r.code : '';
  // opponents
  r.seats.forEach((s, i) => {
    if (i === baseSeat()) return;
    const d = seatEl(i); if (!d) return;
    const cnt = g.hands[i].length;
    d.classList.toggle('turn', g.turn === i && r.phase === 'playing');
    d.classList.toggle('out', cnt === 0);
    const meta = d.querySelector('.meta'); meta.textContent = '';
    const place = g.finished.indexOf(i);
    if (cnt === 0 && place >= 0) meta.append(el('span', 'place', ['1st', '2nd', '3rd'][place] || 'Out'));
    else { const c = el('span', 'count' + (cnt <= 2 ? ' low' : ''), cnt + (cnt === 1 ? ' card' : ' cards')); meta.append(c); }
    if (s.bot) meta.append(el('span', 'tag', 'bot'));
    if (g.dealer === i) meta.append(el('span', 'tag', 'dealer'));
    const title = r.titles && r.titles[s.id];
    let tb = d.querySelector('.titlebadge');
    if (title) { if (!tb) { tb = el('div', 'titlebadge'); d.insertBefore(tb, d.querySelector('.minifan')); } tb.textContent = title; } else if (tb) tb.remove();
    const mf = d.querySelector('.minifan'); mf.textContent = '';
    const nShow = Math.min(cnt, 9);
    for (let k = 0; k < nShow; k++) {
      const c = cardEl(null, true); const rot = (k - (nShow - 1) / 2) * 7;
      c.style.transform = `translateX(-50%) rotate(${rot}deg)`; mf.append(c);
    }
  });
  // me
  const bi = baseSeat();
  $('#meAv').textContent = (r.seats[bi].name[0] || '?').toUpperCase();
  $('#meName').textContent = me >= 0 ? r.seats[bi].name + ' (you)' : r.seats[bi].name;
  const myCnt = g.hands[bi].length, place = g.finished.indexOf(bi);
  $('#meCount').textContent = myCnt ? myCnt + ' cards' : (place >= 0 ? ['1st place', '2nd place', '3rd place'][place] : '');
  $('#meCount').className = 'count' + (myCnt && myCnt <= 2 ? ' low' : '');
  const myTitle = r.titles && r.titles[r.seats[bi].id];
  $('#meTitle').hidden = !myTitle; $('#meTitle').textContent = myTitle || '';
  $('#meArea').classList.toggle('turn', g.turn === bi && r.phase === 'playing');
  renderHand(r);
  renderPile(g);
  renderStatus(r);
  updateButtons();
}

function renderPile(g) {
  const p = $('#pile'); p.textContent = '';
  const plays = g.round || [];
  plays.forEach((pl, k) => {
    const st = el('div', 'stack' + (k < plays.length - 1 ? ' old' : ''));
    const off = (k - (plays.length - 1)) * 14;
    st.style.transform = `translate(${off}px, ${off * .6}px) rotate(${(k - plays.length + 1) * 4}deg)`;
    pl.cards.forEach(c => st.append(cardEl(c)));
    p.append(st);
  });
}
function comboText(top) {
  if (!top) return '';
  const hi = top.cards[top.cards.length - 1];
  return `${K.describe(top)} · ${K.label(hi)} high`;
}
function renderStatus(r) {
  const g = r.game, big = $('#status .big'), small = $('#status .small');
  if (r.phase === 'over') { big.textContent = `${seatName(g.pesoido)} is the Pesoido`; small.textContent = 'Shame them accordingly.'; return; }
  const t = g.turn, me = mySeat();
  big.textContent = t === me ? 'Your turn' : (room.seats[t].bot ? `${seatName(t)} is thinking…` : `Waiting on ${seatName(t)}`);
  if (!g.top) small.textContent = t === me ? 'Table’s clear. Lead anything, even a pathetic 3.' : `${youOr(t)} leads anything.`;
  else small.textContent = `Beat: ${comboText(g.top)} (from ${youOr(g.topSeat, 'you')})`;
}

// ---------- hand ----------
function sortHand(cards) {
  const a = cards.slice();
  if (sortMode === 'suit') a.sort((x, y) => (K.suit(x) - K.suit(y)) || (x - y)); else a.sort((x, y) => x - y);
  return a;
}
function renderHand(r) {
  const g = r.game, bi = baseSeat(), me = mySeat();
  const h = $('#hand'); h.textContent = '';
  const cards = g.hands[bi];
  handOrder = sortHand(cards);
  selected.forEach(c => { if (!cards.includes(c)) selected.delete(c); });
  handOrder.forEach(c => {
    const d = me >= 0 ? cardEl(c) : cardEl(null, true);
    if (selected.has(c)) d.classList.add('sel');
    if (me >= 0) d.addEventListener('click', () => toggleCard(c, d));
    h.append(d);
  });
  layoutHand();
}
function layoutHand() {
  const h = $('#hand'), cs = [...h.children]; if (!cs.length) return;
  const W = h.clientWidth, cw = cs[0].getBoundingClientRect().width || 70, n = cs.length;
  const step = n > 1 ? Math.min(cw * .62, (W - cw - 8) / (n - 1)) : 0;
  const total = cw + step * (n - 1), start = (W - total) / 2;
  cs.forEach((d, i) => {
    const off = i - (n - 1) / 2;
    d.style.left = start + i * step + 'px';
    d.style.setProperty('--rot', (off * Math.min(2.2, 26 / n)).toFixed(2) + 'deg');
    d.style.setProperty('--arc', (Math.abs(off) ** 2 * Math.min(.9, 12 / n / n * 8)).toFixed(1) + 'px');
    d.style.zIndex = i + 1;
  });
}
addEventListener('resize', () => { layoutHand(); });
function toggleCard(c, d) {
  if (!room || room.phase !== 'playing') return;
  if (selected.has(c)) selected.delete(c); else selected.add(c);
  d.classList.toggle('sel', selected.has(c));
  document.querySelectorAll('#hand .hint').forEach(x => x.classList.remove('hint'));
  tone(selected.has(c) ? 660 : 520, .05, 'sine', .05);
  updateButtons();
}
function myTurn() { return room && room.phase === 'playing' && room.game.turn === mySeat() && mySeat() >= 0 && !animating && !(room.lesson != null && (!lesson || lesson.phase !== 'task')); }
function updateButtons() {
  const pb = $('#playBtn'), ps = $('#passBtn');
  const g = room && room.game; const mine = myTurn();
  $('#hand').classList.toggle('locked', !mine);
  const sel = [...selected];
  const combo = sel.length ? K.classify(sel) : null;
  pb.classList.toggle('poison', !!(combo && combo.poison));
  if (!mine) { pb.disabled = true; pb.textContent = room && room.phase === 'over' ? 'Game over' : 'Not your turn'; ps.disabled = true; $('#hintBtn').disabled = true; return; }
  $('#hintBtn').disabled = false;
  $('#hintBtn').textContent = (room.trainer || room.lesson != null) ? 'Ask Sensei' : 'Hint';
  ps.disabled = !g.top;
  if (!sel.length) { pb.disabled = true; pb.textContent = g.top ? 'Pick cards or pass' : 'Pick cards to lead'; return; }
  if (!combo) { pb.disabled = true; pb.textContent = 'Not a real combo'; return; }
  if (!K.beats(combo, g.top)) { pb.disabled = true; pb.textContent = `${K.describe(combo)}: too weak`; return; }
  pb.disabled = false; pb.textContent = combo.poison ? `Throw ${combo.type === 'poison4' ? 'Four of a Kind' : 'Three Pairs'} POISON` : `Play ${K.describe(combo)}`;
}
$('#playBtn').addEventListener('click', () => {
  if (!myTurn()) return;
  if (room.lesson != null) return lessonPlay([...selected]);
  if (room.trainer) coach(room.game, mySeat(), [...selected]);
  const res = K.play(room.game, mySeat(), [...selected]);
  if (!res.ok) { toast(res.error); return; }
  selected.clear();
  commitGame(res.state);
});
$('#passBtn').addEventListener('click', () => {
  if (!myTurn()) return;
  if (room.lesson != null) return lessonPass();
  if (room.trainer) coach(room.game, mySeat(), null);
  const res = K.pass(room.game, mySeat());
  if (!res.ok) { toast(res.error); return; }
  selected.clear();
  commitGame(res.state);
});
$('#sortBtn').addEventListener('click', () => {
  sortMode = sortMode === 'rank' ? 'suit' : 'rank';
  $('#sortBtn').textContent = 'Sort: ' + sortMode;
  if (shown) renderHand(shown);
});
$('#hintBtn').addEventListener('click', () => {
  if (!myTurn()) return;
  if (room.trainer || room.lesson != null) return senseiAsk();
  const g = room.game, me = mySeat();
  const legal = K.allCombos(g.hands[me]).filter(c => K.beats(c, g.top))
    .sort((a, b) => (a.poison - b.poison) || (g.top ? a.key - b.key : (a.cards[0] - b.cards[0]) || (b.cards.length - a.cards.length)));
  if (!legal.length) { toast('Nothing beats that. Pass and reflect on your choices.'); return; }
  selected = new Set(legal[0].cards);
  renderHand(room);
  document.querySelectorAll('#hand .card.sel').forEach(d => d.classList.add('hint'));
  updateButtons();
});

// ================= ANIMATION =================
function fly(card, from, to, o = {}) {
  const { w, h } = o.size || cardSize();
  card.style.width = w + 'px'; card.style.height = h + 'px';
  $('#fx').append(card);
  const dur = (o.dur || 420) * SPEED;
  const tf = (p, r, s) => `translate(${p.x - w / 2}px, ${p.y - h / 2}px) rotate(${r}deg) scale(${s})`;
  const kf = [{ transform: tf(from, o.r0 || 0, o.s0 || 1), opacity: o.o0 == null ? 1 : o.o0 }];
  if (o.arc) kf.push({ transform: tf({ x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - o.arc }, ((o.r0 || 0) + (o.r1 || 0)) / 2, (o.s1 || 1) * 1.15), opacity: 1, offset: .5 });
  kf.push({ transform: tf(to, o.r1 || 0, o.s1 || 1), opacity: o.o1 == null ? 1 : o.o1 });
  const a = card.animate(kf, { duration: dur, delay: (o.delay || 0) * SPEED, easing: o.ease || 'cubic-bezier(.2,.8,.25,1)', fill: 'both' });
  return a.finished.then(() => { if (!o.keep) card.remove(); return card; });
}
function bubble(seat, text, ms = 2600) {
  const host = seat === baseSeat() ? $('#meBubble') : seatEl(seat) && seatEl(seat).querySelector('.bubble');
  if (!host) return;
  host.textContent = text; host.classList.add('show');
  clearTimeout(host._t); host._t = setTimeout(() => host.classList.remove('show'), ms);
}
async function banner(title, sub, cls, hold = 900) {
  const b = $('#banner'); b.className = cls || '';
  b.querySelector('.t').textContent = title; b.querySelector('.s').textContent = sub || '';
  await b.animate([{ opacity: 0, transform: 'scale(2.4) rotate(-6deg)' }, { opacity: 1, transform: 'scale(.92) rotate(2deg)', offset: .6 }, { opacity: 1, transform: 'scale(1) rotate(0)' }],
    { duration: 380 * SPEED, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' }).finished;
  await sleep(hold * SPEED);
  await b.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 260, fill: 'forwards' }).finished;
}
function flash(color, peak = .55, dur = 500) {
  const s = $('#shade'); s.style.background = color;
  return s.animate([{ opacity: 0 }, { opacity: peak, offset: .15 }, { opacity: 0 }], { duration: dur * SPEED }).finished;
}
function shake() { const a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); setTimeout(() => a.classList.remove('shake'), 650); }

// particles
const cv = $('#particles'), cx = cv.getContext('2d'); let parts = [], partRAF = 0;
function fitCanvas() { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
fitCanvas(); addEventListener('resize', fitCanvas);
function burst(x, y, colors, count = 140, kind = 'bubble') {
  if (REDUCED) count = Math.floor(count / 4);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = (kind === 'confetti' ? 3 : 2) + Math.random() * (kind === 'confetti' ? 7 : 9);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'confetti' ? 6 : 2), life: 1, decay: .008 + Math.random() * .014,
      r: kind === 'confetti' ? 4 + Math.random() * 5 : 3 + Math.random() * 9, c: rand(colors), kind, rot: Math.random() * 6, vr: (Math.random() - .5) * .4 });
  }
  if (!partRAF) partRAF = requestAnimationFrame(tick);
}
function rain(colors, count = 160) {
  for (let i = 0; i < (REDUCED ? 30 : count); i++) parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3,
    life: 1, decay: .004, r: 4 + Math.random() * 5, c: rand(colors), kind: 'confetti', rot: Math.random() * 6, vr: (Math.random() - .5) * .3 });
  if (!partRAF) partRAF = requestAnimationFrame(tick);
}
function tick() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
  parts.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += p.kind === 'confetti' ? .12 : .05; p.vx *= .985; p.life -= p.decay; p.rot += p.vr;
    cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.c;
    if (p.kind === 'confetti') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); }
    else { cx.beginPath(); cx.arc(p.x, p.y, p.r * (1.4 - p.life * .4), 0, 7); cx.fill(); cx.globalAlpha *= .5; cx.strokeStyle = '#fff'; cx.stroke(); }
  });
  cx.globalAlpha = 1;
  partRAF = parts.length ? requestAnimationFrame(tick) : 0;
}

// spotlight for the named 2s
function spotlight(c) {
  const info = K.NAMED[c]; const sp = $('#spot');
  sp.style.setProperty('--spot', info.color);
  sp.querySelector('img').src = ART[['S', 'C', 'D', 'H'][K.suit(c)]];
  sp.querySelector('.nm').textContent = info.name.toUpperCase();
  sp.querySelector('.tagl').textContent = info.tag;
  sp.querySelector('.rise').hidden = c !== 51;
  sp.classList.add('on');
  SFX.diva();
  return new Promise(res => {
    let done = false;
    const end = async () => {
      if (done) return; done = true; sp.removeEventListener('click', end);
      await sp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished;
      sp.classList.remove('on'); res();
    };
    sp.addEventListener('click', end);
    sp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'forwards' });
    sp.querySelector('.art').animate([{ transform: 'scale(.2) rotateY(180deg) rotate(-20deg)' }, { transform: 'scale(1.08) rotateY(0) rotate(3deg)', offset: .7 }, { transform: 'scale(1) rotate(0)' }],
      { duration: 650 * SPEED, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'both' });
    sp.querySelector('.nm').animate([{ transform: 'translateY(30px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 * SPEED, delay: 350 * SPEED, fill: 'both', easing: 'cubic-bezier(.3,1.5,.5,1)' });
    burst(innerWidth / 2, innerHeight / 2, [info.color, '#f0c24e', '#ffffff'], 90, 'confetti');
    setTimeout(end, (c === 51 ? 2600 : 2100) * SPEED);
  });
}

async function animPlay(prev, r, ev) {
  const me = baseSeat(), n = ev.cards.length, { w, h } = cardSize();
  const pc = pileCenter(); const spread = w * .55;
  const targets = ev.cards.map((c, i) => ({ x: pc.x + (i - (n - 1) / 2) * spread, y: pc.y }));
  const flights = ev.cards.map((c, i) => {
    let from;
    const handCard = ev.seat === me && mySeat() >= 0 ? document.querySelector(`#hand .card[data-c="${c}"]`) : null;
    if (handCard) { const b = handCard.getBoundingClientRect(); from = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; handCard.style.opacity = '0'; }
    else from = anchor(ev.seat);
    const d = cardEl(c);
    return fly(d, from, targets[i], { size: { w, h }, dur: 430, delay: i * 55, r0: handCard ? 0 : 180, r1: (Math.random() - .5) * 10, s0: handCard ? 1 : .45, arc: 40, keep: true });
  });
  SFX.slap();
  const flown = await Promise.all(flights);
  // dim the old stack under the new play
  $('#pile').querySelectorAll('.stack').forEach(s => s.classList.add('old'));
  if (ev.named && ev.named.length) for (const c of ev.named.slice(0, 2)) await spotlight(c);
  if (ev.poison) {
    SFX.boom(); shake(); flash('#9cff3a', .5, 600);
    burst(pc.x, pc.y, ['#9cff3a', '#c04bff', '#e9ffb8', '#5cbf12'], 170);
    flown.forEach(f => f.classList.add('faceup-glow'));
    if (mode === 'local' || isHost()) botTaunt(ev.seat, BOT_POISON);
    await banner('POISON!', ev.combo === 'poison4' ? 'Four of a Kind. The ultimate nuke.' : 'Three consecutive pairs. Molotov cocktail.', 'toxic', 900);
    await sweep(flown.concat([...$('#pile').querySelectorAll('.card')]));
    bubble(ev.seat, 'Table’s mine.');
  } else {
    await sleep(120);
    flown.forEach(f => f.remove());
    if (mode === 'local' || isHost()) {
      if (ev.named && ev.named.length) botTaunt(ev.seat, BOT_BRAG);
      else if (r.game.hands[ev.seat].length && r.game.hands[ev.seat].length <= 2) botTaunt(ev.seat, BOT_LOW, .7);
    }
  }
  if (ev.wentOut) {
    const place = r.game.finished.indexOf(ev.seat);
    if (place === 0) { SFX.win(); rain(['#f0c24e', '#fff3b0', '#c8102e', '#fbf6ec']); }
    if (!ev.gameOver) await banner(ev.seat === mySeat() ? 'YOU’RE OUT!' : `${seatName(ev.seat).toUpperCase()} IS OUT`, place === 0 ? 'First to dump the hand. Unbearably smug now.' : `${['1st', '2nd', '3rd'][place]} place. Safe from shame.`, '', 700);
  }
}
async function sweep(cards) {
  SFX.clear();
  const dir = Math.random() < .5 ? -1 : 1;
  await Promise.all(cards.map((c, i) => c.animate([{ translate: '0 0', opacity: 1 }, { translate: `${dir * (innerWidth * .7)}px ${-60 + Math.random() * 120}px`, opacity: 0, rotate: `${dir * 90}deg` }],
    { duration: 520 * SPEED, delay: i * 25, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished));
  cards.forEach(c => { if (c.closest('#fx')) c.remove(); });
  $('#pile').textContent = '';
}
async function animPass(r, ev) {
  SFX.pass();
  bubble(ev.seat, PASS_LINES[r.game.seq % PASS_LINES.length], 1800);
  await sleep(380);
}
async function animClear(r, ev) {
  SFX.pass();
  bubble(ev.seat, PASS_LINES[r.game.seq % PASS_LINES.length], 1600);
  await sleep(350);
  await sweep([...$('#pile').querySelectorAll('.card')]);
  const st = $('#status .small'); st.textContent = `Round’s dead. ${youOr(ev.leader)} ${ev.leader === mySeat() ? 'lead' : 'leads'} anything.`;
  await sleep(250);
}

async function animDeal(r) {
  const g = r.game, n = r.seats.length;
  // blank table while dealing
  $('#pile').textContent = ''; $('#hand').textContent = '';
  document.querySelectorAll('.seat .minifan').forEach(m => (m.textContent = ''));
  document.querySelectorAll('.seat .meta').forEach(m => (m.textContent = ''));
  $('#meCount').textContent = '';
  const bi = baseSeat(); $('#meAv').textContent = (r.seats[bi].name[0] || '?').toUpperCase();
  $('#meName').textContent = r.seats[bi].name + (mySeat() >= 0 ? ' (you)' : '');
  $('#status .big').textContent = `${youOr(g.dealer)} ${g.dealer === mySeat() ? 'are' : 'is'} dealing`;
  $('#status .small').textContent = r.gameNo > 1 ? 'The Pesoido deals. Roast accordingly.' : 'Dealing is an audit. One slip and it’s a re-deal.';
  updateButtons();
  const size = cardSize(), pc = pileCenter();
  const others = [...Array(n).keys()].filter(i => i !== g.dealer);
  let roastIx = g.roastSeed || 0;
  const roast = () => { const s = others[roastIx % others.length]; bubble(s, ROASTS[roastIx % ROASTS.length], 2200); roastIx++; };
  const deck = cardEl(null, true); deck.style.width = size.w + 'px'; deck.style.height = size.h + 'px';
  $('#fx').append(deck);
  deck.style.transform = `translate(${pc.x - size.w / 2}px, ${pc.y - size.h / 2}px)`;
  // shuffle wiggle
  const shuffleAnim = () => deck.animate([{ rotate: '0deg' }, { rotate: '-14deg', translate: '-10px 0' }, { rotate: '12deg', translate: '10px 0' }, { rotate: '0deg' }], { duration: 500 * SPEED, iterations: 2 }).finished;
  roast();
  await shuffleAnim();
  const order = k => (g.dealer + 1 + k) % n;
  if (g.misdeal) {
    const flown = [];
    for (let k = 0; k < 6; k++) {
      const c = cardEl(null, true); SFX.deal();
      flown.push(fly(c, pc, anchor(order(k)), { size, dur: 320, r1: 20, keep: true, ease: 'cubic-bezier(.3,.7,.4,1)' }));
      await sleep(110 * SPEED);
    }
    const cards = await Promise.all(flown);
    // the 6th card flips face-up: integrity violated
    const bad = cards[5]; const face = cardEl(g.dealOrder ? g.dealOrder[7] : 30);
    face.style.width = bad.style.width; face.style.height = bad.style.height;
    const bb = bad.getBoundingClientRect(); bad.remove();
    face.classList.add('faceup-glow'); face.style.position = 'absolute'; face.style.transform = `translate(${bb.left}px, ${bb.top}px)`;
    $('#fx').append(face);
    face.animate([{ rotate: '0deg', scale: 1 }, { rotate: '200deg', scale: 1.5 }, { rotate: '170deg', scale: 1.3 }], { duration: 500, fill: 'forwards' });
    SFX.misdeal(); flash('#ff3b5c', .35, 450); shake();
    roast(); setTimeout(roast, 500); setTimeout(roast, 1100);
    await banner('MISDEAL!', 'Deal Integrity Clause violated. Re-shuffle and accept your punishment.', 'alarm', 1500);
    await Promise.all(cards.slice(0, 5).concat(face).map(c => { const b = c.getBoundingClientRect(); c.remove(); return fly(c, { x: b.left + b.width / 2, y: b.top + b.height / 2 }, pc, { size, dur: 300 }); }));
    roast();
    await shuffleAnim();
  }
  const total = g.hands.reduce((a, hh) => a + hh.length, 0);
  const stag = Math.max(14, Math.min(55, 1900 / total));
  const flights = [];
  if (g.burned != null) { const c = cardEl(null, true); flights.push(fly(c, pc, { x: pc.x + size.w * 2.4, y: pc.y }, { size, dur: 400, r1: 75, o1: .0 })); }
  for (let k = 0; k < total; k++) {
    const s = order(k);
    const c = cardEl(null, true);
    if (k % 3 === 0) SFX.deal();
    flights.push(fly(c, pc, anchor(s), { size, dur: 360, delay: k * stag, r1: (Math.random() - .5) * 30, s1: s === baseSeat() ? 1 : .55, ease: 'cubic-bezier(.3,.7,.4,1)' }));
    if (k === Math.floor(total * .5)) setTimeout(roast, k * stag * SPEED);
  }
  await Promise.all(flights);
  deck.remove();
  shown = r; renderTable(r);
  // flip my cards in
  [...$('#hand').children].forEach((d, i) => d.animate([{ opacity: 0, scale: '0.6', translate: '0 30px' }, { opacity: 1, scale: '1', translate: '0 0' }],
    { duration: 300 * SPEED, delay: i * 30 * SPEED, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' }));
  const st = g.starter;
  const has3 = g.hands[st].includes(K.THREE_SPADES);
  await banner(st === mySeat() ? 'YOU LEAD' : `${seatName(st).toUpperCase()} LEADS`, has3 ? 'Holder of the 3♠, the saddest card alive.' : 'The 3♠ got burned. Lowest card leads.', '', 900);
}

// ================= BOTS =================
function botTaunt(seat, lines, chance = 1) {
  if (!room || !room.seats[seat] || !room.seats[seat].bot || Math.random() > chance) return;
  say(room.seats[seat].id, rand(lines), seat);
}
function scheduleBots() {
  clearTimeout(botTimer);
  if (!room || !(mode === 'local' || isHost()) || room.lesson != null) return;
  if (room.phase === 'over') {
    const g = room.game;
    if (room.seats[g.winner] && room.seats[g.winner].bot && !g.scandal) botTimer = setTimeout(() => pickScandal(rand(g.scandalOpts)), 1800);
    return;
  }
  if (room.phase !== 'playing') return;
  const g = room.game, s = room.seats[g.turn];
  if (!s || !s.bot) return;
  const seq = g.seq, gn = g.gameNo;
  botTimer = setTimeout(() => {
    if (!room || room.game.seq !== seq || room.game.gameNo !== gn || animating) return scheduleBots();
    const m = K.botMove(room.game, room.game.turn);
    const res = m.pass ? K.pass(room.game, room.game.turn) : K.play(room.game, room.game.turn, m.play);
    if (res.ok) commitGame(res.state);
  }, (650 + Math.random() * 800) * (REDUCED ? .6 : 1));
}

// ================= GAME OVER =================
function maybeOver(r) {
  const sheet = $('#over');
  if (r.phase !== 'over') { sheet.hidden = true; return; }
  const g = r.game, box = $('#overBox'); box.textContent = '';
  const wasHidden = sheet.hidden;
  const pes = g.pesoido, me = mySeat();
  box.append(el('div', 'lbl', pes === me ? 'Congratulations, you are officially the' : `${seatName(pes)} is officially the`));
  box.append(el('div', 'pes gold3d', 'PESOIDO'));
  box.append(el('div', 'ttl', `“${g.title}”`));
  const places = el('div', 'places');
  g.finished.concat(pes).forEach((s, i) => {
    const row = el('div'); row.append(el('span', null, `${i === g.finished.length ? 'Pesoido' : ['1st', '2nd', '3rd'][i]}`), el('span', null, youOr(s)));
    places.append(row);
  });
  box.append(places);
  if (g.scandal) box.append(el('div', 'scandal', `BREAKING: ${seatName(pes)} ${g.scandal.charAt(0).toLowerCase() + g.scandal.slice(1)}.`));
  else if (g.winner === me) {
    box.append(el('div', 'note', 'You won. Assign the Pesoido a fake celebrity scandal:'));
    const opts = el('div', 'opts');
    g.scandalOpts.forEach(s => { const b = el('button', null, s); b.addEventListener('click', () => pickScandal(s)); opts.append(b); });
    box.append(opts);
  } else box.append(el('div', 'note', `${seatName(g.winner)} is choosing a scandal for the Pesoido…`));
  const row = el('div', 'row');
  if (isHost() || mode === 'local') {
    const b = el('button', 'btn grow', `Deal again (${pes === me ? 'you deal' : seatName(pes) + ' deals'})`);
    b.addEventListener('click', () => { sheet.hidden = true; startNextGame(room, room.game.pesoido); });
    row.append(b);
  } else row.append(el('div', 'note', 'Waiting for the host to deal the next game.'));
  const back = el('button', 'btn ghost grow', 'Leave table'); back.addEventListener('click', leaveTable); row.append(back);
  const sb = el('button', 'btn ghost small', 'See stats'); sb.addEventListener('click', openStats); box.append(sb);
  box.append(row);
  sheet.hidden = false;
  if (wasHidden) {
    if (pes === me) SFX.sad(); else SFX.win();
    box.animate([{ transform: 'translateY(40px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    if (g.winner === me) rain(['#f0c24e', '#fff3b0', '#c8102e', '#fbf6ec'], 220);
  }
}
function pickScandal(s) {
  if (!room || room.phase !== 'over' || room.game.scandal) return;
  const r = JSON.parse(JSON.stringify(room)); r.game.scandal = s; commit(r);
}

// ================= STATS =================
// One doc per human player at stats/<id>. Only the host (or the local player) writes, once per finished game,
// guarded by a results/<gameKey> marker so a game is never counted twice.
const TWO_NAMES = { 51: 'Beulah', 50: 'Bougné', 49: 'Susan', 48: 'Lucy' };
const blankStats = (name) => ({ name, games: 0, wins: 0, pesoidos: 0, poisons: 0, held: { Beulah: 0, 'Bougné': 0, Susan: 0, Lucy: 0 }, places: [0, 0, 0, 0], h2h: {}, updated: 0 });
const statStore = {
  async get(key) {
    if (db) { const s = await db.doc('stats/' + key).get(); return s.exists ? s.data() : null; }
    try { return JSON.parse(localStorage.getItem('k_stats_' + key) || 'null'); } catch { return null; }
  },
  async set(key, v) {
    if (db) return db.doc('stats/' + key).set(v);
    ls.set('k_stats_' + key, JSON.stringify(v)); const idx = JSON.parse(ls.get('k_stats_idx', '[]')); if (!idx.includes(key)) { idx.push(key); ls.set('k_stats_idx', JSON.stringify(idx)); }
  },
  async all() {
    if (db) { const q = await db.collection('stats').limit(200).get(); return q.docs.map(d => Object.assign({ key: d.id }, d.data())); }
    const idx = JSON.parse(ls.get('k_stats_idx', '[]')); return idx.map(k => { try { return Object.assign({ key: k }, JSON.parse(localStorage.getItem('k_stats_' + k))); } catch { return null; } }).filter(Boolean);
  },
};
const recorded = new Set();
async function maybeRecord(r) {
  if (!r || r.phase !== 'over' || !(mode === 'local' || isHost()) || r.practice) return;
  const g = r.game;
  const gameKey = safeId((r.code ? r.code + '-' + (r.created || 0) : r.localId || 'local') + '-' + g.gameNo);
  if (recorded.has(gameKey)) return; recorded.add(gameKey);
  try {
    if (db) { const m = await db.doc('results/' + gameKey).get(); if (m.exists) return; }
    const order = g.finished.concat(g.pesoido);            // finishing order, Pesoido last
    const placeOf = seat => order.indexOf(seat);
    const oppKey = s => (s.bot ? 'bot-' + safeId(s.name) : safeId(s.id));
    for (let i = 0; i < r.seats.length; i++) {
      const s = r.seats[i]; if (s.bot) continue;
      const key = safeId(s.id);
      const st = Object.assign(blankStats(s.name), (await statStore.get(key)) || {});
      st.held = Object.assign(blankStats().held, st.held || {}); st.places = st.places || [0, 0, 0, 0]; st.h2h = st.h2h || {};
      st.name = s.name; st.games++; st.updated = Date.now();
      const p = placeOf(i);
      if (p === 0) st.wins++;
      if (i === g.pesoido) st.pesoidos++;
      st.places[p] = (st.places[p] || 0) + 1;
      st.poisons += (g.poisonCount && g.poisonCount[i]) || 0;
      ((g.dealtTwos && g.dealtTwos[i]) || []).forEach(c => { st.held[TWO_NAMES[c]]++; });
      r.seats.forEach((o, j) => {
        if (j === i) return;
        const k = oppKey(o); const h = st.h2h[k] || { name: o.name, bot: !!o.bot, w: 0, l: 0 };
        h.name = o.name; if (placeOf(i) < placeOf(j)) h.w++; else h.l++;
        st.h2h[k] = h;
      });
      await statStore.set(key, st);
    }
    if (db) await db.doc('results/' + gameKey).set({ at: Date.now(), seats: r.seats.map(s => s.name), order: order.map(i => r.seats[i].name) });
  } catch (e) { console.warn('stats not saved', e); }
}
async function openStats() {
  const sheet = $('#statsSheet'), body = $('#statsBody');
  sheet.hidden = false; body.textContent = ''; body.append(el('p', 'note', 'Loading the records…'));
  let rows = [];
  try { rows = await statStore.all(); } catch { body.textContent = ''; body.append(el('p', 'note', 'Couldn’t load stats right now.')); return; }
  rows = rows.filter(x => x && x.games).sort((a, b) => (b.wins - a.wins) || (a.pesoidos - b.pesoidos) || (b.games - a.games));
  body.textContent = '';
  if (!rows.length) { body.append(el('p', 'note', 'No finished games yet. Play one and the shame starts piling up here.')); return; }
  const me = safeId(myId);
  const wrap = el('div', 'stwrap'); const t = el('table', 'sttable');
  const head = el('tr'); ['Player', 'GP', 'Wins', 'Pesoido', 'Poisons', 'Beulah', 'Bougné', 'Susan', 'Lucy'].forEach(h => head.append(el('th', null, h)));
  t.append(head);
  rows.forEach(x => {
    const tr = el('tr'); if (x.key === me) tr.className = 'meRow';
    const nm = el('td'); const b = el('button', 'stname', x.name + (x.key === me ? ' (you)' : '')); b.addEventListener('click', () => showH2H(x)); nm.append(b); tr.append(nm);
    const held = x.held || {};
    [x.games, x.wins, x.pesoidos, x.poisons, held.Beulah || 0, held['Bougné'] || 0, held.Susan || 0, held.Lucy || 0].forEach(v => tr.append(el('td', null, String(v))));
    t.append(tr);
  });
  wrap.append(t); body.append(wrap);
  body.append(el('p', 'note', 'Beulah, Bougné, Susan and Lucy count the games you were dealt each one. Tap a name for their head-to-head record.'));
  const h = el('div'); h.id = 'h2hBox'; body.append(h);
  const mine = rows.find(x => x.key === me); if (mine) showH2H(mine);
}
function showH2H(x) {
  const box = $('#h2hBox'); if (!box) return; box.textContent = '';
  box.append(el('h3', 'h2hTitle', `${x.name}: head to head`));
  const list = Object.values(x.h2h || {}).sort((a, b) => (b.w + b.l) - (a.w + a.l));
  if (!list.length) { box.append(el('p', 'note', 'No opponents yet.')); return; }
  const places = x.places || []; box.append(el('p', 'note', `Finishes: ${places[0] || 0} first, ${places[1] || 0} second, ${places[2] || 0} third. Win rate ${x.games ? Math.round(100 * x.wins / x.games) : 0}%.`));
  list.forEach(o => {
    const row = el('div', 'h2hrow');
    row.append(el('span', 'nm', o.name + (o.bot ? ' (bot)' : '')), el('span', 'rec', `${o.w}–${o.l}`));
    const bar = el('div', 'h2hbar'); const fill = el('i'); fill.style.width = (o.w + o.l ? (100 * o.w / (o.w + o.l)) : 50) + '%'; bar.append(fill); row.append(bar);
    box.append(row);
  });
  box.append(el('p', 'note', 'Record = how often they finished ahead of that opponent at the same table.'));
}
$('#statsBtn').addEventListener('click', openStats);
$('#statsBtn2').addEventListener('click', openStats);
$('#statsClose').addEventListener('click', () => ($('#statsSheet').hidden = true));

// ================= TALK =================
function say(speakerId, text, seatHint) {
  text = String(text).slice(0, 90);
  const seat = seatHint != null ? seatHint : room.seats.findIndex(s => s.id === speakerId);
  if (seat >= 0) bubble(seat, text, 3200);
  if (mode !== 'online' || !roomDoc) return;
  const id = safeId(speakerId);
  const ref = roomDoc.collection('talk').doc(id);
  say.chain = (say.chain || Promise.resolve()).then(async () => {
    const cur = say.cache[id] || [];
    const t = Date.now(); talkSeen[id] = t;
    const msgs = cur.concat({ t, text }).slice(-5); say.cache[id] = msgs;
    await ref.set({ speaker: speakerId, msgs });
  }).catch(() => {});
}
say.cache = {};
function onTalk(snap) {
  snap.docs.forEach(d => {
    const v = d.data() || {}; const id = d.id; const msgs = Array.isArray(v.msgs) ? v.msgs : [];
    say.cache[id] = msgs;
    const last = talkSeen[id] || 0;
    msgs.filter(m => m.t > last && Date.now() - m.t < 15000).forEach(m => {
      const seat = room ? room.seats.findIndex(s => safeId(s.id) === id) : -1;
      if (seat >= 0) bubble(seat, String(m.text).slice(0, 90), 3200);
    });
    if (msgs.length) talkSeen[id] = Math.max(last, msgs[msgs.length - 1].t);
  });
}
const tl = $('#tauntList');
TAUNTS.forEach(t => { const b = el('button', null, t); b.addEventListener('click', () => { say(myId, t); $('#talkSheet').hidden = true; }); tl.append(b); });
$('#talkBtn').addEventListener('click', () => { if (mySeat() < 0) return toast('Spectators watch quietly.'); $('#talkSheet').hidden = false; });
$('#talkClose').addEventListener('click', () => ($('#talkSheet').hidden = true));
$('#talkSend').addEventListener('click', () => { const v = $('#talkIn').value.trim(); if (!v) return; say(myId, v); $('#talkIn').value = ''; $('#talkSheet').hidden = true; });
$('#talkIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#talkSend').click(); });

// ================= MENU / LEAVE =================
$('#soundBtn').textContent = soundOn ? 'Sound on' : 'Sound off';
$('#soundBtn').addEventListener('click', () => { soundOn = !soundOn; ls.set('k_sound', soundOn ? '1' : '0'); $('#soundBtn').textContent = soundOn ? 'Sound on' : 'Sound off'; });
$('#menuBtn').addEventListener('click', () => {
  $('#leaveNote').textContent = mode === 'online' ? 'You can rejoin with the same code. Everyone will talk about you.' : 'This game will be lost. The bots will talk about you.';
  $('#leaveSheet').hidden = false;
});
$('#leaveNo').addEventListener('click', () => ($('#leaveSheet').hidden = true));
$('#leaveYes').addEventListener('click', () => { $('#leaveSheet').hidden = true; leaveTable(); });
function leaveTable() {
  clearTimeout(botTimer); senseiHide(); lesson = null;
  $('#over').hidden = true;
  stopOnline();
  room = null; shown = null; mode = null; layoutKey = '';
  show('#home');
}

// ================= ONLINE =================
function stopOnline() {
  if (unsubRoom) unsubRoom(); if (unsubTalk) unsubTalk();
  unsubRoom = unsubTalk = null; roomDoc = null; talkSeen = {}; say.cache = {};
}
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const newCode = () => Array.from({ length: 4 }, () => rand(CODE_CHARS.split(''))).join('');
function subscribe(code) {
  stopOnline();
  mode = 'online';
  roomDoc = db.doc('rooms/' + code);
  let loaded = false;
  const timer = setTimeout(() => { if (!loaded) toast('Still trying to reach the table…', 4000); }, 10000);
  unsubRoom = roomDoc.onSnapshot(s => {
    loaded = true; clearTimeout(timer);
    if (!s.exists) { toast('That table is gone.'); leaveTable(); return; }
    onRoom(s.data());
  }, e => { clearTimeout(timer); toast('Lost the connection to this table. Rejoin with the code.', 5000); });
  unsubTalk = roomDoc.collection('talk').onSnapshot(onTalk, () => {});
}
$('#createBtn').addEventListener('click', async () => {
  if (!needName()) return;
  if (!db) return toast('Online tables need this page opened inside Claude. Play vs bots for now.', 4000);
  const btn = $('#createBtn'); btn.disabled = true;
  try {
    let code = newCode();
    for (let i = 0; i < 5; i++) { const s = await db.doc('rooms/' + code).get(); if (!s.exists) break; code = newCode(); }
    const r = { code, hostId: myId, seats: [{ id: myId, name: myName }], twoP: 13, phase: 'lobby', titles: {}, gameNo: 0, created: Date.now(), updated: Date.now() };
    await db.doc('rooms/' + code).set(r);
    room = r; subscribe(code); renderLobby(); show('#lobby');
  } catch (e) {
    toast(e && e.code === 'invalid_argument' ? 'You can’t create tables on this page. Ask the owner to share it with you as an Editor.' : 'Couldn’t create a table. Try again.', 5000);
  } finally { btn.disabled = false; }
});
$('#joinBtn').addEventListener('click', async () => {
  if (!needName()) return;
  if (!db) return toast('Online tables need this page opened inside Claude.', 4000);
  const code = $('#codeIn').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) return toast('Codes are 4 letters.');
  const btn = $('#joinBtn'); btn.disabled = true;
  try {
    const ref = db.doc('rooms/' + code);
    let s = await ref.get();
    if (!s.exists) { toast(`No table called ${code}. Check the code.`); return; }
    let r = s.data();
    if (r.seats.some(x => x.id === myId)) { room = r; subscribe(code); return; }
    if (r.phase !== 'lobby' || r.seats.length >= 4) {
      toast(r.seats.length >= 4 ? 'Table’s full. You’re watching.' : 'Game in progress. You’re watching until the next one.', 3500);
      room = r; subscribe(code); return;
    }
    const lease = await ref.acquire({ holder: safeId(myId), ttlMs: 3000 });
    if (!lease.acquired) { await sleep(800); }
    s = await ref.get(); r = s.data();
    if (r.seats.length >= 4) { toast('Someone grabbed the last seat.'); room = r; subscribe(code); return; }
    if (!r.seats.some(x => x.id === myId)) r.seats.push({ id: myId, name: myName });
    r.updated = Date.now();
    await ref.set(r);
    room = r; subscribe(code);
  } catch (e) {
    toast(e && e.code === 'invalid_argument' ? 'You can’t join from this account yet. Ask the owner to share the page with you as an Editor.' : 'Couldn’t join. Try again.', 5000);
  } finally { btn.disabled = false; }
});
$('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#joinBtn').click(); });

function renderLobby() {
  const r = room; if (!r) return;
  $('#lobbyCode').textContent = r.code || '';
  const list = $('#seatList'); list.textContent = '';
  r.seats.forEach((s, i) => {
    const row = el('div', 'seatrow');
    const av = el('div', 'avatar', (s.name[0] || '?').toUpperCase()); av.style.cssText = 'width:34px;height:34px;font-size:14px';
    row.append(av, el('span', 'nm', s.name));
    if (s.id === r.hostId) row.append(el('span', 'tag gold', 'host'));
    if (s.id === myId) row.append(el('span', 'tag', 'you'));
    if (s.bot) row.append(el('span', 'tag', 'bot'));
    if (isHost() && s.id !== myId) {
      const x = el('button', 'btn ghost small', 'Remove'); x.addEventListener('click', () => mutate(nr => { nr.seats = nr.seats.filter(z => z.id !== s.id); })); row.append(x);
    }
    list.append(row);
  });
  for (let i = r.seats.length; i < 4; i++) { const row = el('div', 'seatrow'); row.style.opacity = '.45'; row.append(el('span', 'nm', 'Empty seat')); list.append(row); }
  const host = isHost();
  $('#hostRow').hidden = !host; $('#startBtn').hidden = !host;
  $('#addBot').disabled = r.seats.length >= 4;
  $('#startBtn').disabled = r.seats.length < 2;
  $('#startBtn').textContent = r.seats.length < 2 ? 'Need at least 2 players' : `Deal ’em (${r.seats.length} players)`;
  $('#lobbyTwoP').hidden = r.seats.length !== 2;
  $('#twoP2').value = r.twoP; $('#twoP2Val').textContent = r.twoP;
  $('#lobbyNote').textContent = host ? 'Send this code to your victims. They open this same page and tap Join table. Fill empty seats with bots if you’re short.' : 'You’re in. Waiting for the host to deal.';
}
$('#addBot').addEventListener('click', () => mutate(r => {
  if (r.seats.length >= 4) return false;
  const used = r.seats.map(s => s.name); const nm = BOT_NAMES.find(b => !used.includes(b)) || 'Bot';
  r.seats.push({ id: 'bot-' + Math.random().toString(36).slice(2, 7), name: nm, bot: true });
}));
$('#twoP2').addEventListener('change', () => { const v = +$('#twoP2').value; mutate(r => { r.twoP = v; }); });
$('#twoP2').addEventListener('input', () => ($('#twoP2Val').textContent = $('#twoP2').value));
$('#startBtn').addEventListener('click', () => mutate(r => {
  if (r.seats.length < 2 || r.phase !== 'lobby') return false;
  startNextGame(r, Math.floor(Math.random() * r.seats.length)); return false;
}));
$('#copyCode').addEventListener('click', () => {
  const code = room && room.code; if (!code) return;
  const text = window.KILLERS_WEB ? `Join my Killers table: ${location.origin}${location.pathname}?table=${code}` : code;
  navigator.clipboard.writeText(text).then(() => toast(window.KILLERS_WEB ? 'Invite link copied. Paste it in the group chat.' : 'Code copied.'), () => toast('Code: ' + code));
});
$('#leaveLobby').addEventListener('click', () => {
  if (mode === 'online' && room && !isHost()) { const id = myId; mutate(r => { r.seats = r.seats.filter(s => s.id !== id); }).then(leaveTable); return; }
  leaveTable();
});

/*SENSEI*/
// ================= BOOT =================
if (location.hash === '#fxtest') window.__fx = { spotlight, banner, burst, flash, shake, pileCenter };
buildHomeFan(); updateDealNote(); show('#home');
try { const tq = new URLSearchParams(location.search).get('table'); if (tq) { $('#codeIn').value = tq.toUpperCase().slice(0, 4); toast('You’ve been invited. Enter your name and tap Join table.', 4500); } } catch {}
(async () => {
  const note = $('#onlineNote');
  try {
    if (window.claude && window.claude.use) {
      [db, userCap] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (userCap) { try { const id = await userCap.id(); if (id) myId = id; } catch {} try { canWrite = await userCap.can('data.write'); } catch {} }
    }
  } catch {}
  if (!db) { note.innerHTML = ''; note.append(window.KILLERS_WEB ? 'Online play isn’t switched on for this copy yet. Bots are always ready.' : 'Online tables work when this page is opened in Claude while signed in. Bots are always ready.'); ['#createBtn', '#joinBtn'].forEach(s => ($(s).disabled = true)); return; }
  if (canWrite === false) { note.textContent = 'You can watch tables, but to sit down the owner has to share this page with you as an Editor.'; $('#createBtn').disabled = true; return; }
  note.textContent = 'Start a table and send friends the 4-letter code. They open this same page to join.';
})();
})();
