// ================= SENSEI ANTHONY: LEARNER + TRAINER =================
const SENSEI_SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
<radialGradient id="sAura" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f0c24e"/><stop offset="1" stop-color="#f0c24e" stop-opacity="0"/></radialGradient>
<linearGradient id="sHood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2238"/><stop offset="1" stop-color="#0c0a12"/></linearGradient>
<linearGradient id="sBand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6a14"/><stop offset=".5" stop-color="#ffe28a"/><stop offset="1" stop-color="#9a6a14"/></linearGradient></defs>
<circle cx="60" cy="58" r="58" fill="url(#sAura)" class="aura"/>
<path d="M60 14c-26 0-40 20-40 44 0 16 6 30 14 40h52c8-10 14-24 14-40 0-24-14-44-40-44z" fill="url(#sHood)"/>
<path d="M30 112c4-14 16-20 30-20s26 6 30 20z" fill="#14101c"/>
<path d="M44 92l16 12 16-12" fill="none" stroke="#f0c24e" stroke-width="3"/>
<rect x="30" y="52" width="60" height="22" rx="10" fill="#7a4a2a"/>
<rect x="24" y="40" width="72" height="11" rx="4" fill="url(#sBand)"/>
<text x="60" y="49.5" text-anchor="middle" font-family="Bowlby One,Arial Black,sans-serif" font-size="9" fill="#5a1324">K</text>
<path d="M96 44c8 2 14 8 16 16-6-4-10-5-16-6zM96 48c6 6 8 14 6 22-3-6-6-9-10-12z" fill="#e8b84a"/>
<path d="M38 62c4-4 10-4 14 0-4 3-10 3-14 0zM68 62c4-4 10-4 14 0-4 3-10 3-14 0z" fill="#fff" class="eyes"/>
<path d="M36 56l16 3M84 56l-16 3" stroke="#14101c" stroke-width="3" stroke-linecap="round"/>
</svg>`;
const SENSEI = {
  hello: ['I am Sensei Anthony. The Alpha. The Omega. I was dealt the 3♠ in the womb and still won.',
    'Kneel, grasshopper. Not literally. Your knees can’t handle it.'],
  wrong: ['Wrong. My grandmother’s ghost played that better, and she’s been dead since the Clinton administration.',
    'No. Breathe. Look at your cards. Now feel shame. Now try again.', 'I have seen raccoons make wiser choices in a dumpster.',
    'Incorrect. The cards are weeping. I am weeping. Try again.', 'You disappoint the ancestors. All of them. Again.'],
  right: ['Yes. YES. A small flame of competence. Do not let it go to your head.', 'Correct. I felt that in my ancient bones.',
    'Acceptable. The Sensei nods. Barely.', 'Good. You may now refer to yourself as “slightly less useless.”'],
  wisdom: ['A 2 spent early is a 2 that can’t save you later.', 'Lead low, finish high. That is the way.', 'When someone has two cards left, you block. You do not take naps.',
    'Runs empty your hand. Singles empty your soul.', 'Never disrespect Beulah. This is not advice. It is law.', 'Count the 2s. If Beulah is out, Bougné is queen.'],
};
let senseiTimer = null;
function senseiSay(text, opts = {}) {
  const p = $('#sensei'); p.hidden = false;
  const t = p.querySelector('.stext'); const btns = p.querySelector('.sbtns'); btns.textContent = '';
  (opts.buttons || []).forEach(b => { const e = el('button', 'btn small' + (b.ghost ? ' ghost' : ''), b.label); e.addEventListener('click', b.on); btns.append(e); });
  if (opts.task) { const tk = el('div', 'stask', opts.task); btns.prepend(tk); }
  p.classList.toggle('compact', !!opts.compact);
  clearTimeout(senseiTimer);
  // typewriter
  t.textContent = ''; let i = 0; const full = String(text);
  const step = () => { t.textContent = full.slice(0, i); if (i++ < full.length) senseiTimer = setTimeout(step, REDUCED ? 0 : 14); else if (opts.autoHide) senseiTimer = setTimeout(senseiHide, opts.autoHide); };
  step();
  p.querySelector('.savatar').animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-6px) rotate(-4deg)' }, { transform: 'translateY(0) rotate(0)' }], { duration: 400 });
}
function senseiHide() { clearTimeout(senseiTimer); $('#sensei').hidden = true; }

// ---------- LEARNER ----------
const C = (r, s) => K.RANKS.indexOf(r) * 4 + K.SUITS.indexOf(s);
const H = str => str.split(' ').map(x => C(x.slice(0, -1), x.slice(-1)));
const LESSONS = [
  { title: 'The Pecking Order', talk: ['Lesson one. Ranks go 3, 4, 5 … K, A, and then 2 at the very top.', 'Same rank? Suit breaks the tie: Hearts beat Diamonds beat Clubs beat Spades. Because feelings matter.', 'The 3♠ is the saddest card alive. Whoever holds it leads the first round.'],
    top: H('9♣'), hand: H('4♦ 6♣ 9♠ 9♥ K♠'), task: 'Beat the 9♣ with the weakest card that still wins.',
    check: c => (c.type === 'single' && c.key === C('9', '♥')) ? null : (c.type === 'single' && K.rank(c.key) > K.rank(C('9', '♥')) ? 'Wasteful! You threw a King at a 9. The 9♥ beats the 9♣ because Hearts outrank Clubs.' : null),
    after: 'The 9♥ beats the 9♣ on suit alone. Save your big cards for big problems.' },
  { title: 'Pairs and Triples', talk: ['Two cards of the same rank make a pair. Three make a triple.', 'You beat a pair only with a higher pair. A triple only with a higher triple. You cannot beat a pair with interpretive dance.'],
    top: H('7♠ 7♣'), hand: H('5♦ 5♥ 8♣ 8♦ 10♠ 10♥ 10♦ Q♣'), task: 'Beat the pair of 7s.',
    check: c => c.type === 'pair' ? null : 'Stay on theme. They played a pair, so you need a pair.', after: 'The 8s handle it. Keep the 10s together for a triple later.' },
  { title: 'Runs', talk: ['A run is three or more cards in a row. Suits can be mixed. No 2s allowed, you desperate creature.', 'A run is beaten by a run of the same length with a higher top card.'],
    top: H('5♣ 6♦ 7♠'), hand: H('3♣ 6♥ 7♦ 8♣ 9♠ 2♦'), task: 'Beat their run of 3 with your own run of 3.',
    check: c => (c.type === 'run' && c.len === 3) ? null : 'Three in a row, same length as theirs. Count it out loud if you have to.', after: 'Your top card was higher, so your run wins. Length must match exactly.' },
  { title: 'Suited Runs', talk: ['Now the house rule that ends friendships. If a run is all one suit, it’s a suited run.', 'A suited run can only be beaten by a higher run that is ALSO suited. A mixed run won’t touch it.'],
    top: H('4♥ 5♥ 6♥'), hand: H('7♣ 8♦ 9♠ 6♠ 7♠ 8♠ J♦'), task: 'Beat the suited 4♥-5♥-6♥.',
    check: c => (c.type === 'run' && c.suited) ? null : 'That run isn’t suited. A suited run needs a suited answer.', after: 'Spades all the way. Suited beats suited when the top card is higher.' },
  { title: 'Consecutive Doubles', talk: ['Pairs in a row are called consecutive doubles: 5-5, 6-6, 7-7, 8-8.', 'Exactly three pairs in a row is so dangerous it counts as Poison. Four or more is a normal play.', 'The table is clear and it’s your lead. Lead anything you like.'],
    top: null, hand: H('5♠ 5♦ 6♣ 6♥ 7♠ 7♦ 8♣ 8♥ K♦ A♣'), task: 'Lead with four pairs in a row.',
    check: c => (c.type === 'doubles' && c.len === 8) ? null : (c.type === 'poison3' ? 'That’s three pairs. That’s Poison. We’re not there yet. Use all four pairs.' : 'Four pairs in a row: 5s, 6s, 7s, 8s. All eight cards.'), after: 'Eight cards gone in one move. That’s how you empty a hand.' },
  { title: 'POISON', talk: ['Poison is the nuke. Four of a Kind, or three consecutive pairs.', 'Poison beats ANYTHING, even a 2. It wipes the table and you lead again. Four of a Kind beats three pairs.', 'You may only throw Poison on your own turn. No grabbing the aux cord.', 'Someone just played Beulah. Normally, sacred. Today, we make an exception.'],
    top: H('2♥'), hand: H('4♣ J♠ J♣ J♦ J♥ 9♦'), task: 'Wipe out Beulah with Poison.',
    check: c => c.poison ? null : 'Nothing normal beats Beulah. Use the four Jacks.', after: 'The table is yours. Beulah will remember this. Sleep with one eye open.' },
  { title: 'Passing', talk: ['Can’t beat it? Won’t beat it? Say “pass” and reflect on where your life went wrong.', 'When everyone else passes in a row, the round is dead. The last player who laid cards clears the table and leads anything.'],
    top: H('2♦'), hand: H('3♠ 5♣ 8♦'), task: 'Nothing beats Bougné. Pass.', pass: true, after: 'Round dead. I lead next. That is how the wheel turns.' },
  { title: 'The Four Legendary Twos', talk: ['Last lesson. Meet the royalty. Bow when they enter.'], legends: true },
];
let lesson = null; // { i, phase: 'talk'|'task'|'done', line }
function startLearner() {
  if (!needName()) return;
  stopOnline(); mode = 'local';
  room = { code: null, localId: 'learn', hostId: myId, seats: [{ id: myId, name: myName }, { id: 'sensei', name: 'Sensei Anthony', bot: true }], twoP: 13, phase: 'lobby', titles: {}, gameNo: 0, lesson: 0, practice: true };
  shown = null; loadLesson(0);
}
function loadLesson(i) {
  const L = LESSONS[i]; lesson = { i, phase: 'talk', line: 0 };
  const r = JSON.parse(JSON.stringify(room)); r.lesson = i; r.gameNo = (r.gameNo || 0) + 1; r.phase = 'playing';
  const top = L.top ? K.classify(L.top) : null;
  const filler = K.shuffle(Array.from({ length: 52 }, (_, x) => x).filter(x => !(L.hand || []).includes(x) && !(L.top || []).includes(x))).slice(0, 6);
  r.game = { n: 2, hands: [(L.hand || H('3♠ 4♦ 7♣')).slice().sort((a, b) => a - b), filler.sort((a, b) => a - b)], turn: 0, starter: 0, dealer: 1,
    top, topSeat: top ? 1 : -1, passes: 0, finished: [], phase: 'playing', seq: (room.game ? room.game.seq : 0) + 1, gameNo: r.gameNo,
    event: { type: 'lesson' }, history: [], round: top ? [{ seat: 1, cards: top.cards }] : [] };
  commit(r);
  lessonTalk();
}
function lessonTalk() {
  const L = LESSONS[lesson.i];
  const head = `Lesson ${lesson.i + 1} of ${LESSONS.length}: ${L.title}. `;
  const line = L.talk[lesson.line];
  const last = lesson.line >= L.talk.length - 1;
  const exit = { label: 'Exit', ghost: true, on: () => { senseiHide(); lesson = null; leaveTable(); } };
  if (!last) return senseiSay((lesson.line === 0 ? head : '') + line, { buttons: [exit, { label: 'Next', on: () => { lesson.line++; lessonTalk(); } }] });
  if (L.legends) return senseiSay((lesson.line === 0 ? head : '') + line, { buttons: [exit, { label: 'Summon them', on: legends }] });
  lesson.phase = 'task';
  senseiSay((lesson.line === 0 ? head : '') + line, { task: 'Your move: ' + L.task, buttons: [exit] });
  updateButtons();
}
async function legends() {
  senseiHide();
  for (const c of [51, 50, 49, 48]) await spotlight(c);
  senseiSay('You have learned what I can teach in one sitting. The rest is pain and repetition. Train with me, or go embarrass your family.', {
    buttons: [{ label: 'Exit', ghost: true, on: () => { senseiHide(); lesson = null; leaveTable(); } }, { label: 'Train with the Sensei', on: () => { senseiHide(); lesson = null; startTrainer(); } }] });
}
function lessonPlay(cards) {
  const L = LESSONS[lesson.i];
  const res = K.play(room.game, mySeat(), cards);
  if (!res.ok) { senseiSay(rand(SENSEI.wrong) + ' ' + res.error, { task: 'Your move: ' + L.task, buttons: [] }); return; }
  const combo = K.classify(cards);
  const bad = L.check(combo);
  if (bad) { senseiSay(rand(SENSEI.wrong) + ' ' + bad, { task: 'Your move: ' + L.task, buttons: [] }); selected.clear(); renderHand(room); updateButtons(); return; }
  if (L.pass) { senseiSay('Did I tell you to play? I told you to pass. Obedience is a skill.', { task: 'Your move: ' + L.task }); return; }
  selected.clear(); lesson.phase = 'done'; senseiHide();
  commitGame(res.state);
}
function lessonPass() {
  const L = LESSONS[lesson.i];
  if (!L.pass) { senseiSay('Passing? Coward. There is a play right there. Find it.', { task: 'Your move: ' + L.task }); return; }
  lesson.phase = 'done'; senseiHide();
  commitGame(K.pass(room.game, mySeat()).state);
}
function lessonAfter(r) {
  if (!lesson || lesson.phase !== 'done' || r.lesson == null) return;
  const L = LESSONS[lesson.i];
  lesson.phase = 'praised';
  const nextI = lesson.i + 1;
  senseiSay(rand(SENSEI.right) + ' ' + L.after, { buttons: [
    { label: 'Exit', ghost: true, on: () => { senseiHide(); lesson = null; leaveTable(); } },
    { label: nextI < LESSONS.length ? 'Next lesson' : 'Finish', on: () => loadLesson(Math.min(nextI, LESSONS.length - 1)) }] });
}

// ---------- TRAINER ----------
function startTrainer() {
  if (!needName()) return;
  stopOnline(); mode = 'local';
  const bots = BOT_NAMES.slice().sort(() => Math.random() - .5);
  const seats = [{ id: myId, name: myName }];
  for (let i = 1; i < homeN; i++) seats.push({ id: 'bot-' + i, name: bots[i], bot: true });
  room = { code: null, localId: 'T' + Date.now().toString(36), hostId: myId, seats, twoP: +$('#twoP').value, phase: 'lobby', titles: {}, gameNo: 0, trainer: true, practice: true };
  shown = null;
  senseiSay(rand(SENSEI.hello) + ' I will watch every move you make. Tap “Ask Sensei” when you’re lost.', { autoHide: 6000, compact: true });
  startNextGame(room, Math.floor(Math.random() * homeN));
}
const costOf = c => c.cards.reduce((a, x) => a + (K.rank(x) === K.TWO ? 40 : K.rank(x)), 0) / c.cards.length;
const precious = c => c.poison || c.cards.some(x => K.rank(x) === K.TWO);
function bestMove(g, seat) {
  const hand = g.hands[seat];
  const legal = K.allCombos(hand).filter(c => K.beats(c, g.top));
  if (!legal.length) return { pass: true, why: 'Nothing in your hand beats that. Pass with dignity, if you have any.' };
  const oppMin = Math.min(...g.hands.map((h, i) => (i !== seat && h.length ? h.length : 99)));
  if (!g.top) {
    const all = K.classify(hand); if (all) return { combo: all, why: 'Your whole hand is one play. Throw it all and win. Obviously.' };
    const low = hand[0];
    const cands = legal.filter(c => c.cards.includes(low) && !precious(c)).sort((a, b) => b.cards.length - a.cards.length || costOf(a) - costOf(b));
    if (oppMin <= 2) {
      const big = legal.filter(c => c.cards.length > oppMin && !c.poison).sort((a, b) => b.cards.length - a.cards.length)[0];
      if (big) return { combo: big, why: `Someone has ${oppMin} card${oppMin > 1 ? 's' : ''} left. Lead something they can’t match, like this ${K.describe(big)}.` };
    }
    if (cands.length) return { combo: cands[0], why: cands[0].cards.length > 1 ? `Lead your low cards in a bunch. This ${K.describe(cands[0])} dumps your weakest card and friends.` : 'Lead your lowest card. Get the trash out early.' };
    return { combo: legal.sort((a, b) => costOf(a) - costOf(b))[0], why: 'Lead cheap. Keep the heavy hitters for later.' };
  }
  legal.sort((a, b) => (a.poison - b.poison) || (a.key - b.key));
  const cheap = legal.find(c => !precious(c));
  if (cheap) return { combo: cheap, why: `Beat it with the smallest thing that works: ${K.describe(cheap)} up to ${K.label(cheap.cards[cheap.cards.length - 1])}.` };
  if (oppMin <= 3 || hand.length <= 5) return { combo: legal[0], why: oppMin <= 3 ? `Someone is about to go out. Spend the big stuff now: ${K.describe(legal[0])}.` : 'You’re close to out. Spend the power and finish.' };
  return { pass: true, why: 'Only your 2s or Poison beat that, and nobody is close to winning. Pass and save them.' };
}
function senseiAsk() {
  if (!myTurn()) return;
  const b = bestMove(room.game, mySeat());
  if (b.combo) { selected = new Set(b.combo.cards); renderHand(room); document.querySelectorAll('#hand .card.sel').forEach(d => d.classList.add('hint')); updateButtons(); }
  senseiSay(b.why, { autoHide: 7000, compact: true });
}
function coach(before, seat, cards) {
  if (!room || !room.trainer) return;
  const g = before, hand = g.hands[seat];
  const oppMin = Math.min(...g.hands.map((h, i) => (i !== seat && h.length ? h.length : 99)));
  const legal = K.allCombos(hand).filter(c => K.beats(c, g.top));
  const cheap = legal.filter(c => !precious(c)).sort((a, b) => a.key - b.key);
  let msg = null;
  if (!cards) {
    if (oppMin <= 2 && legal.length) msg = `Somebody has ${oppMin} card${oppMin > 1 ? 's' : ''} left and you PASSED? You had a ${K.describe(legal[0])}. Block them. Always block.`;
    else if (cheap.length && costOf(cheap[0]) <= 6) msg = `You passed with ${cheap[0].cards.map(K.label).join(' ')} sitting right there. That’s free real estate.`;
  } else {
    const c = K.classify(cards);
    if (hand.length === cards.length) msg = 'You went out. I taught you that. You’re welcome.';
    else if (precious(c) && cheap.length && oppMin > 3) msg = `You fired ${c.poison ? 'a Poison' : c.cards.filter(x => K.NAMED[x]).map(x => K.NAMED[x].name).join(' and ')} when a ${K.describe(cheap[0])} would do. Now what will save you later?`;
    else if (!g.top && c.cards.length === 1 && K.allCombos(hand).some(x => x.cards.includes(hand[0]) && x.cards.length >= 3 && !precious(x))) msg = 'You led a single when your low card fit in a run or bigger. Dump in bulk, grasshopper.';
    else if (!g.top && c.cards.length === 1 && c.key > hand[0] + 12 && !precious(c)) msg = `Leading the ${K.label(c.key)} while the ${K.label(hand[0])} rots in your hand? Lead low.`;
    else if (g.top && cheap.length && !precious(c) && c.type === cheap[0].type && K.rank(c.key) >= K.rank(cheap[0].key) + 3) msg = `Overkill. ${cheap[0].cards.map(K.label).join(' ')} would have done the job.`;
    else if (c.poison) msg = 'POISON. Glorious. A tear rolls down my godlike cheek.';
    else if (oppMin <= 2 && g.top) msg = 'Good. You blocked. The weak fear you slightly more now.';
  }
  if (!msg && Math.random() < .12) msg = rand(SENSEI.wisdom);
  if (msg) senseiSay(msg, { autoHide: 6500, compact: true });
}
$('#learnBtn').addEventListener('click', startLearner);
$('#trainBtn').addEventListener('click', startTrainer);
const senseiSvg = sfx => SENSEI_SVG.replace(/(id="|url\(#)(s[A-Z][a-z]+)/g, (m, a, b) => a + b + sfx);
$('#senseiFace').innerHTML = senseiSvg('1');
$('#sensei .savatar').innerHTML = senseiSvg('2');
