const K=require('./engine.js');const assert=require('assert');
const c=(r,s)=>K.RANKS.indexOf(r)*4+K.SUITS.indexOf(s);
const cl=a=>K.classify(a.map(x=>c(...x)));
assert.equal(cl([['3','♠']]).type,'single');
assert.equal(cl([['5','♠'],['5','♥']]).type,'pair');
assert.equal(cl([['5','♠'],['6','♥']]),null);
assert.equal(cl([['5','♠'],['6','♥'],['7','♦']]).type,'run');
assert.equal(cl([['K','♠'],['A','♥'],['2','♦']]),null);
assert.equal(cl([['9','♠'],['9','♥'],['9','♦'],['4','♣'],['4','♦']]),null);
assert(cl([['5','♥'],['6','♥'],['7','♥']]).suited);
assert(!K.beats(cl([['6','♠'],['7','♥'],['8','♦']]),cl([['5','♥'],['6','♥'],['7','♥']])));
assert(K.beats(cl([['6','♠'],['7','♠'],['8','♠']]),cl([['5','♥'],['6','♥'],['7','♥']])));
assert(K.beats(cl([['6','♠'],['7','♥'],['8','♦']]),cl([['5','♥'],['6','♣'],['7','♥']])));
assert(K.beats(cl([['6','♠'],['7','♠'],['8','♠']]),cl([['5','♥'],['6','♣'],['7','♥']])));
assert(!K.beats(cl([['5','♠'],['6','♠'],['7','♠']]),cl([['5','♥'],['6','♣'],['7','♥']])));
assert.equal(cl([['5','♠'],['5','♥'],['6','♠'],['6','♥'],['7','♠'],['7','♥']]).type,'poison3');
assert.equal(cl([['5','♠'],['5','♥'],['6','♠'],['6','♥'],['7','♠'],['7','♥'],['8','♠'],['8','♥']]).type,'doubles');
assert.equal(cl([['5','♠'],['5','♥'],['5','♦'],['5','♣']]).type,'poison4');
// beats
assert(K.beats(cl([['3','♥']]),cl([['3','♠']])));
assert(!K.beats(cl([['3','♠']]),cl([['3','♥']])));
assert(K.beats(cl([['3','♠'],['3','♥'],['3','♦'],['3','♣']]),cl([['2','♥']])));
assert(K.beats(cl([['3','♠'],['3','♥'],['3','♦'],['3','♣']]),cl([['5','♠'],['5','♥'],['6','♠'],['6','♥'],['7','♠'],['7','♥']])));
assert(!K.beats(cl([['5','♠'],['5','♥'],['6','♠'],['6','♥'],['7','♠'],['7','♥']]),cl([['3','♠'],['3','♥'],['3','♦'],['3','♣']])));
assert(!K.beats(cl([['5','♠'],['6','♥'],['7','♦']]),cl([['5','♠'],['6','♥'],['7','♦'],['8','♦']])));
// sim
let games=0,moves=0;
for(const n of [2,3,4]) for(let g=0;g<400;g++){
  let s=K.startGame(n,{twoP:13+(g%14)});
  const total=s.hands.reduce((a,h)=>a+h.length,0);
  assert.equal(total, n===3?51:n===2?2*(13+(g%14)):52);
  let guard=0;
  while(s.phase==='playing'){
    if(++guard>3000) throw new Error('stuck');
    const m=K.botMove(s,s.turn);
    const r=m.pass?K.pass(s,s.turn):K.play(s,s.turn,m.play);
    if(!r.ok){ // a bot that can't pass while leading should never happen
      throw new Error('illegal bot move '+r.error+JSON.stringify(m)); }
    s=r.state;moves++;
    if(s.phase==='playing') assert(s.hands[s.turn].length>0,'turn on finished player');
  }
  assert.equal(s.hands.filter(h=>h.length).length,1);
  games++;
}
console.log('ok',games,'games',moves,'moves');
