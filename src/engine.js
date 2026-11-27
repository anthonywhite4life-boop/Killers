// ===== Killers rules engine (pure, no DOM) =====
// Card = integer 0..51. rank = c>>2 (0='3' ... 11='A', 12='2'), suit = c&3 (0♠ 1♣ 2♦ 3♥).
// Higher integer = stronger card, so rank order and suit tiebreak fall out of plain comparison.
const K = (() => {
  const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
  const SUITS = ['♠','♣','♦','♥'];
  const SUIT_NAMES = ['Spades','Clubs','Diamonds','Hearts'];
  const rank = c => c >> 2, suit = c => c & 3;
  const red = c => suit(c) >= 2;
  const label = c => RANKS[rank(c)] + SUITS[suit(c)];
  const TWO = 12;
  const THREE_SPADES = 0;
  const NAMED = {
    51: { name: 'Beulah', tag: 'The HBIC. God in a white fur. Never, ever disrespect Beulah.', color: '#e0213b' },
    50: { name: 'Bougné', tag: 'Champagne in one hand, Chanel bag in the other. Judging your whole life.', color: '#1e8a5a' },
    49: { name: 'Susan', tag: 'Aggressively polite. Has an open house and a listing for your coffin.', color: '#b08a3a' },
    48: { name: 'Lucy', tag: 'Says “I’m chill.” Is not chill. Eating your inheritance one chip at a time.', color: '#7c8c2e' },
  };

  const TYPE_NAMES = {
    single: 'Single', pair: 'Pair', triple: 'Triple', run: 'Run',
    doubles: 'Consecutive Doubles', poison3: 'POISON: Three Consecutive Doubles', poison4: 'POISON: Four of a Kind',
  };

  function newDeck() { return Array.from({ length: 52 }, (_, i) => i); }
  function shuffle(a, rnd = Math.random) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function handSizeFor(n, twoP) { return n === 4 ? 13 : n === 3 ? 17 : Math.max(13, Math.min(26, twoP || 13)); }

  function deal(n, twoP, rnd) {
    const deck = shuffle(newDeck(), rnd);
    const size = handSizeFor(n, twoP);
    const hands = Array.from({ length: n }, () => []);
    let burned = null, idx = 0;
    if (n === 3) burned = deck[idx++];
    for (let r = 0; r < size; r++) for (let p = 0; p < n; p++) hands[p].push(deck[idx++]);
    hands.forEach(h => h.sort((a, b) => a - b));
    return { hands, burned, order: deck };
  }

  // Classify a set of cards into a combo, or null if it isn't a legal combination.
  function classify(cards) {
    const cs = cards.slice().sort((a, b) => a - b);
    const n = cs.length;
    if (!n) return null;
    const ranks = cs.map(rank);
    const counts = {};
    ranks.forEach(r => (counts[r] = (counts[r] || 0) + 1));
    const distinct = Object.keys(counts).map(Number).sort((a, b) => a - b);
    const high = cs[n - 1];
    const consecutive = distinct.every((r, i) => i === 0 || r === distinct[i - 1] + 1);
    if (n === 1) return { type: 'single', len: 1, key: high, cards: cs };
    if (n === 2 && distinct.length === 1) return { type: 'pair', len: 2, key: high, cards: cs };
    if (n === 3 && distinct.length === 1) return { type: 'triple', len: 3, key: ranks[0], cards: cs };
    if (n === 4 && distinct.length === 1) return { type: 'poison4', len: 4, key: ranks[0], cards: cs, poison: true };
    if (n >= 3 && distinct.length === n && consecutive && !distinct.includes(TWO))
      return { type: 'run', len: n, key: high, cards: cs, suited: cs.every(x => suit(x) === suit(cs[0])) };
    if (n >= 6 && n % 2 === 0 && distinct.length === n / 2 && consecutive && !distinct.includes(TWO) &&
        distinct.every(r => counts[r] === 2)) {
      if (n === 6) return { type: 'poison3', len: 6, key: high, cards: cs, poison: true };
      return { type: 'doubles', len: n, key: high, cards: cs };
    }
    return null;
  }

  // Can combo `c` be played on top of `top` (null = leading)?
  function beats(c, top) {
    if (!c) return false;
    if (!top) return true;
    if (c.poison) {
      if (!top.poison) return true;                       // poison beats any normal play
      if (c.type === 'poison4' && top.type === 'poison3') return true; // power beats coordination
      if (c.type === 'poison3' && top.type === 'poison4') return false;
      return c.key > top.key;
    }
    if (top.poison) return false;
    if (top.type === 'run' && top.suited && !c.suited) return false; // a suited run can only be beaten by a suited run
    return c.type === top.type && c.len === top.len && c.key > top.key;
  }

  function describe(c) {
    if (!c) return '';
    const base = TYPE_NAMES[c.type];
    if (c.type === 'run') return `${c.suited ? 'Suited ' : ''}Run of ${c.len}`;
    if (c.type === 'doubles') return `${base} of ${c.len / 2}`;
    return base;
  }

  // ---- combo generation (used by bots and hints) ----
  function byRank(hand) {
    const m = {};
    hand.forEach(c => (m[rank(c)] = m[rank(c)] || []).push(c));
    Object.values(m).forEach(a => a.sort((x, y) => x - y));
    return m;
  }
  function choose(arr, k) {
    const out = [];
    const rec = (start, acc) => {
      if (acc.length === k) return out.push(acc.slice());
      for (let i = start; i < arr.length; i++) { acc.push(arr[i]); rec(i + 1, acc); acc.pop(); }
    };
    rec(0, []);
    return out;
  }
  function allCombos(hand) {
    const g = byRank(hand), out = [];
    const ranks = Object.keys(g).map(Number).sort((a, b) => a - b);
    hand.forEach(c => out.push([c]));
    ranks.forEach(r => {
      const cs = g[r];
      if (cs.length >= 2) choose(cs, 2).forEach(x => out.push(x));
      if (cs.length >= 3) choose(cs, 3).forEach(x => out.push(x));
      if (cs.length === 4) out.push(cs.slice());
    });
    // runs: low suit for all but the top card, every suit for the top card
    for (let i = 0; i < ranks.length; i++) {
      for (let j = i + 2; j < ranks.length; j++) {
        const seg = ranks.slice(i, j + 1);
        if (seg[seg.length - 1] === TWO) break;
        if (!seg.every((r, k) => k === 0 || r === seg[k - 1] + 1)) break;
        const body = seg.slice(0, -1).map(r => g[r][0]);
        g[seg[seg.length - 1]].forEach(top => out.push(body.concat(top)));
        for (let su = 0; su < 4; su++) { // suited runs
          const cs = seg.map(r => g[r].find(x => suit(x) === su));
          if (cs.every(x => x != null)) out.push(cs);
        }
      }
    }
    // consecutive doubles (3+ pairs)
    const pr = ranks.filter(r => g[r].length >= 2 && r !== TWO);
    for (let i = 0; i < pr.length; i++) {
      for (let j = i + 2; j < pr.length; j++) {
        const seg = pr.slice(i, j + 1);
        if (!seg.every((r, k) => k === 0 || r === seg[k - 1] + 1)) break;
        const body = seg.slice(0, -1).flatMap(r => g[r].slice(0, 2));
        const topR = seg[seg.length - 1];
        choose(g[topR], 2).forEach(tp => out.push(body.concat(tp)));
      }
    }
    return out.map(classify).filter(Boolean);
  }

  // ---- game state machine ----
  // state: { n, hands[], turn, top (combo|null), topSeat, lastPlayer, passes, finished[], phase, seq, event }
  function startGame(n, opts = {}) {
    const d = deal(n, opts.twoP, opts.rnd);
    let starter = d.hands.findIndex(h => h.includes(THREE_SPADES));
    if (starter < 0) { // 3♠ burned (3 players): lowest card leads
      let best = 99;
      d.hands.forEach((h, i) => { if (h[0] < best) { best = h[0]; starter = i; } });
    }
    return {
      n, hands: d.hands, burned: d.burned, dealOrder: d.order, turn: starter, starter,
      top: null, topSeat: -1, passes: 0, finished: [], phase: 'playing', seq: (opts.seq || 0) + 1,
      event: { type: 'deal', starter }, history: [], round: [],
    };
  }

  const active = (s, i) => s.hands[i].length > 0;
  function nextActive(s, from) {
    for (let k = 1; k <= s.n; k++) { const i = (from + k) % s.n; if (active(s, i)) return i; }
    return -1;
  }
  function activeCount(s) { return s.hands.filter(h => h.length).length; }

  // returns {ok, state?, error?}
  function play(s, seat, cards) {
    if (s.phase !== 'playing') return { ok: false, error: 'The game is over.' };
    if (seat !== s.turn) return { ok: false, error: 'Not your turn. Sit down.' };
    const hand = s.hands[seat];
    if (!cards.length || !cards.every(c => hand.includes(c)) || new Set(cards).size !== cards.length)
      return { ok: false, error: 'You don’t have those cards.' };
    const combo = classify(cards);
    if (!combo) return { ok: false, error: 'That’s not a real combination. You can’t beat a pair with interpretive dance.' };
    if (!beats(combo, s.top)) {
      if (s.top && s.top.poison) return { ok: false, error: 'Only a bigger Poison beats a Poison.' };
      if (s.top && s.top.type === 'run' && s.top.suited && combo.type === 'run' && !combo.suited && combo.len === s.top.len)
        return { ok: false, error: 'That run is suited. You need a higher suited run.' };
      if (s.top && !combo.poison && (combo.type !== s.top.type || combo.len !== s.top.len))
        return { ok: false, error: `Stay on theme: you need a higher ${describe(s.top)}.` };
      return { ok: false, error: 'Too weak. That doesn’t beat what’s on the table.' };
    }
    const t = JSON.parse(JSON.stringify(s));
    t.hands[seat] = hand.filter(c => !cards.includes(c));
    t.seq++;
    const named = cards.filter(c => NAMED[c]);
    const wentOut = t.hands[seat].length === 0;
    if (wentOut) t.finished.push(seat);
    t.history = (t.history || []).concat({ seat, cards: combo.cards }).slice(-30);
    if (combo.poison) {
      // Poison wipes the round: table clears and the poisoner leads again.
      t.event = { type: 'play', seat, cards: combo.cards, combo: combo.type, poison: true, named, wentOut, cleared: true };
      t.round = [];
      t.poisonCount = t.poisonCount || Array(t.n).fill(0);
      t.poisonCount[seat]++;
      t.top = null; t.topSeat = -1; t.passes = 0;
      t.turn = wentOut ? nextActive(t, seat) : seat;
    } else {
      t.event = { type: 'play', seat, cards: combo.cards, combo: combo.type, named, wentOut };
      t.round = (t.round || []).concat({ seat, cards: combo.cards }).slice(-3);
      t.top = combo; t.topSeat = seat; t.passes = 0;
      t.turn = nextActive(t, seat);
    }
    return { ok: true, state: finishCheck(t) };
  }

  function pass(s, seat) {
    if (s.phase !== 'playing') return { ok: false, error: 'The game is over.' };
    if (seat !== s.turn) return { ok: false, error: 'Not your turn.' };
    if (!s.top) return { ok: false, error: 'You’re leading. You can’t pass on an empty table.' };
    const t = JSON.parse(JSON.stringify(s));
    t.seq++;
    t.passes++;
    // Everyone still in (other than whoever made the top play) has passed in a row → round is dead.
    const owner = t.topSeat;
    const ownerIn = active(t, owner);
    const needed = activeCount(t) - (ownerIn ? 1 : 0);
    if (t.passes >= needed) {
      const leader = ownerIn ? owner : nextActive(t, owner);
      t.event = { type: 'clear', seat, leader };
      t.round = [];
      t.top = null; t.topSeat = -1; t.passes = 0; t.turn = leader;
    } else {
      t.event = { type: 'pass', seat };
      t.turn = nextActive(t, seat);
    }
    return { ok: true, state: t };
  }

  function finishCheck(t) {
    if (activeCount(t) <= 1) {
      const loser = t.hands.findIndex(h => h.length > 0);
      t.phase = 'over';
      t.pesoido = loser;
      t.winner = t.finished[0];
      t.event = Object.assign({}, t.event, { gameOver: true });
      t.turn = -1;
    }
    return t;
  }

  // ---- bot brain ----
  function botMove(s, seat) {
    const hand = s.hands[seat];
    const combos = allCombos(hand);
    const oppMin = Math.min(...s.hands.map((h, i) => (i !== seat && h.length ? h.length : 99)));
    const precious = c => c.cards.some(x => rank(x) === TWO) || c.poison;
    const cost = c => c.cards.reduce((a, x) => a + (rank(x) === TWO ? 40 : rank(x)), 0) / c.cards.length;
    if (!s.top) {
      // finish if the whole hand is one combo
      const all = classify(hand);
      if (all) return { play: hand.slice() };
      const low = hand[0];
      let cands = combos.filter(c => c.cards.includes(low) && !c.poison);
      if (!cands.length) cands = combos;
      // prefer dumping many cheap cards at once
      cands.sort((a, b) => (b.cards.length - a.cards.length) || (cost(a) - cost(b)));
      const pick = cands.find(c => !precious(c) || hand.length <= 4) || cands[0];
      return { play: pick.cards };
    }
    const legal = combos.filter(c => beats(c, s.top));
    if (!legal.length) return { pass: true };
    legal.sort((a, b) => (a.poison - b.poison) || (a.key - b.key));
    const urgent = oppMin <= 3 || hand.length <= 5;
    const choice = legal.find(c => !precious(c)) || (urgent ? legal[0] : null);
    if (!choice) return { pass: true };
    // occasionally hold back a strong card when not urgent
    if (!urgent && cost(choice) > 9 && Math.random() < 0.35) return { pass: true };
    return { play: choice.cards };
  }

  return {
    RANKS, SUITS, SUIT_NAMES, NAMED, TYPE_NAMES, rank, suit, red, label, TWO, THREE_SPADES,
    shuffle, deal, classify, beats, describe, allCombos, startGame, play, pass, botMove, handSizeFor, nextActive,
  };
})();
if (typeof module !== 'undefined') module.exports = K;
