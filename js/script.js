const DIFF_CONFIG = {
  easy:   { pairs: 8,  time: 120, cols: 4 },
  medium: { pairs: 12, time: 90,  cols: 4 },
  hard:   { pairs: 18, time: 60,  cols: 6 },
};

const EMOJI_POOL = [
  '🦊','🐼','🦁','🐸','🦋','🌈','⚡','🔮',
  '🎯','🎪','🎨','🌙','⭐','🔥','❄️','🍀',
  '🎸','🎺','🏆','🚀','💎','🌺','🦄','🎭',
  '🐉','🦅','🌊','🎲','🧩','🎀','🍄','🎠',
  '🏝️','🌋','🦜','🧿',
];

let state = {
  diff:'easy', cards:[], flipped:[], matched:0, moves:0,
  score:0, combo:0, maxCombo:0, timeLeft:120,
  timerID:null, running:false, locked:false,
};

function shuffle(arr) {
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function fmtTime(s){return`${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;}
function showToast(msg,color='var(--sand)'){
  const t=document.getElementById('toast');
  t.textContent=msg; t.style.color=color;
  t.classList.add('show'); clearTimeout(t._t);
  t._t=setTimeout(()=>t.classList.remove('show'),1800);
}

function buildBoard(withPreview){
  const cfg=DIFF_CONFIG[state.diff];
  const picked=shuffle(EMOJI_POOL).slice(0,cfg.pairs);
  state.cards=shuffle([...picked,...picked]).map((sym,i)=>({id:i,sym,flipped:false,matched:false}));
  const board=document.getElementById('game-board');
  board.className=`grid-${cfg.cols}`; board.innerHTML='';
  state.cards.forEach(card=>{
    const w=document.createElement('div');
    w.className='card-wrap'; w.dataset.id=card.id;
    if(withPreview) w.classList.add('flipped');
    w.innerHTML=`<div class="card-inner">
      <div class="card-face card-back"><span class="card-back-icon">◈</span></div>
      <div class="card-face card-front">${card.sym}</div>
    </div>`;
    w.addEventListener('click',()=>handleFlip(card.id));
    board.appendChild(w);
  });
  updateHUD(); updateProgress();
}

function startTimer(){
  clearInterval(state.timerID);
  state.timerID=setInterval(()=>{
    if(!state.running)return;
    state.timeLeft--;
    const el=document.getElementById('timer-display');
    el.textContent=fmtTime(state.timeLeft);
    el.classList.toggle('danger',state.timeLeft<=10);
    if(state.timeLeft<=0)endGame(false);
  },1000);
}

function handleFlip(id){
  if(!state.running||state.locked)return;
  const card=state.cards[id];
  if(card.flipped||card.matched)return;
  card.flipped=true;
  document.querySelector(`.card-wrap[data-id="${id}"]`).classList.add('flipped');
  state.flipped.push(id);
  if(state.flipped.length===2){state.moves++;state.locked=true;updateHUD();checkMatch();}
}

function checkMatch(){
  const[a,b]=state.flipped;
  const ca=state.cards[a],cb=state.cards[b];
  if(ca.sym===cb.sym){
    ca.matched=cb.matched=true;
    state.matched++;state.combo++;
    if(state.combo>state.maxCombo)state.maxCombo=state.combo;
    let bonus=100;
    if(state.combo>=3){bonus+=100;showToast(`🔥 Combo ×${state.combo}! +200`,'var(--rose)');}
    else if(state.combo>=2){bonus+=50;showToast(`⚡ Combo ×${state.combo}! +150`,'var(--sand)');}
    else{showToast('✅ Cocok! +100','var(--sage)');}
    state.score+=bonus;
    document.querySelector(`.card-wrap[data-id="${a}"]`).classList.add('matched');
    document.querySelector(`.card-wrap[data-id="${b}"]`).classList.add('matched');
    updateComboBar();state.flipped=[];state.locked=false;
    updateHUD();updateProgress();
    if(state.matched===DIFF_CONFIG[state.diff].pairs)setTimeout(()=>endGame(true),500);
  } else {
    state.combo=0;
    if(state.score > 0){
      state.score=Math.max(0,state.score-10);
      showToast('❌ Tidak cocok −10','var(--clay)');
    } else {
      showToast('❌ Tidak cocok','var(--clay)');
    }
    updateComboBar();
    setTimeout(()=>{
      [a,b].forEach(id=>{
        state.cards[id].flipped=false;
        const el=document.querySelector(`.card-wrap[data-id="${id}"]`);
        el.classList.remove('flipped');el.classList.add('wrong');
        setTimeout(()=>el.classList.remove('wrong'),420);
      });
      state.flipped=[];state.locked=false;updateHUD();
    },900);
  }
}

function updateHUD(){
  document.getElementById('timer-display').textContent=fmtTime(state.timeLeft);
  document.getElementById('score-display').textContent=state.score;
  document.getElementById('moves-display').textContent=state.moves;
  document.getElementById('combo-display').textContent=`×${state.combo||1}`;
}
function updateProgress(){
  const cfg=DIFF_CONFIG[state.diff];
  document.getElementById('progress-fill').style.width=`${(state.matched/cfg.pairs)*100}%`;
  document.getElementById('pair-progress').textContent=`${state.matched} / ${cfg.pairs} pasang`;
}
function updateComboBar(){
  const bar=document.getElementById('combo-bar');
  if(state.combo>=2){
    bar.textContent=`🔥 Combo Streak ×${state.combo}`;
    bar.classList.remove('combo-flash');void bar.offsetWidth;bar.classList.add('combo-flash');
  } else { bar.textContent=''; }
}

const PREVIEW_TIME = { easy: 4, medium: 5, hard: 6 };

function startGame(){
  const cfg=DIFF_CONFIG[state.diff];
  clearInterval(state.timerID);
  state={...state,flipped:[],matched:0,moves:0,score:0,combo:0,maxCombo:0,
         timeLeft:cfg.time,running:false,locked:true};

  buildBoard(true);
  document.getElementById('combo-bar').textContent='';
  document.getElementById('timer-display').classList.remove('danger');
  updateHUD();
  hideOverlay();

  const previewSec = PREVIEW_TIME[state.diff];
  showPreviewBanner(previewSec);

  let remaining = previewSec;
  const countID = setInterval(()=>{
    remaining--;
    if(remaining > 0){
      updatePreviewBanner(remaining);
    } else {
      clearInterval(countID);
      hidePreviewBanner();
      const wraps = document.querySelectorAll('.card-wrap');
      wraps.forEach((w, i)=>{
        setTimeout(()=> w.classList.remove('flipped'), i * 40);
      });
      setTimeout(()=>{
        state.running = true;
        state.locked  = false;
        startTimer();
      }, wraps.length * 40 + 500);
    }
  }, 1000);
}

function showPreviewBanner(sec){
  let el = document.getElementById('preview-banner');
  if(!el){
    el = document.createElement('div');
    el.id = 'preview-banner';
    el.style.cssText=
      'position:fixed;top:48px;left:0;right:0;z-index:50;' +
      'background:rgba(44,39,36,0.93);' +
      'backdrop-filter:blur(6px);' +
      'border-bottom:1px solid rgba(255,220,180,0.14);' +
      'padding:.8rem 1rem;text-align:center;' +
      'font-family:DM Sans,sans-serif;font-size:.83rem;font-weight:600;' +
      'letter-spacing:.15em;text-transform:uppercase;color:#c9a97a;transition:opacity .3s;';
    document.body.appendChild(el);
  }
  el.style.opacity='1';
  el.innerHTML='👀 Hafalkan posisi kartu! Menutup dalam <span id="preview-count">'+sec+'</span> detik…';
}
function updatePreviewBanner(sec){
  const c=document.getElementById('preview-count');
  if(c) c.textContent=sec;
}
function hidePreviewBanner(){
  const el=document.getElementById('preview-banner');
  if(el){ el.style.opacity='0'; setTimeout(()=>el.remove(),350); }
}

function endGame(won){
  clearInterval(state.timerID);state.running=false;
  const cfg=DIFF_CONFIG[state.diff];
  const finalScore=state.score+(won?state.timeLeft*2:0);
  const elapsed=cfg.time-state.timeLeft;
  const accuracy=state.moves>0?Math.round((state.matched/state.moves)*100):0;
  let grade,gc;
  if(!won){grade='F';gc='var(--clay)';}
  else if(accuracy>=90){grade='S';gc='var(--sand)';}
  else if(accuracy>=75){grade='A';gc='var(--sage)';}
  else if(accuracy>=60){grade='B';gc='var(--rose)';}
  else{grade='C';gc='var(--text-dim)';}
  document.getElementById('grade-badge').textContent=grade;
  document.getElementById('grade-badge').style.color=gc;
  document.getElementById('end-title').textContent=won?'Selamat! 🏆':'Waktu Habis ⏰';
  document.getElementById('end-sub').textContent=won?`Semua ${cfg.pairs} pasangan ditemukan!`:`${state.matched} dari ${cfg.pairs} pasangan ditemukan`;
  document.getElementById('res-score').textContent=finalScore;
  document.getElementById('res-time').textContent=fmtTime(elapsed);
  document.getElementById('res-moves').textContent=state.moves;
  document.getElementById('res-acc').textContent=accuracy+'%';
  document.getElementById('res-combo').textContent=state.maxCombo;
  showOverlay('end');
}

function showOverlay(view){
  document.getElementById('overlay').classList.remove('hidden');
  document.getElementById('overlay-start').classList.add('d-none');
  document.getElementById('overlay-end').classList.add('d-none');
  document.getElementById(view==='start'?'overlay-start':'overlay-end').classList.remove('d-none');
}
function hideOverlay(){document.getElementById('overlay').classList.add('hidden');}

// setDiff: ganti difficulty → auto reset game jika sedang berjalan (atau pernah dimulai)
let gameHasStarted = false;

function setDiff(diff){
  const prev = state.diff;
  state.diff = diff;
  // Update ALL diff buttons (overlay + main controls)
  document.querySelectorAll('.diff-btn').forEach(b=>b.classList.toggle('active', b.dataset.diff===diff));
  // Auto-start game baru saat ganti difficulty (kecuali belum pernah main)
  if(gameHasStarted && prev !== diff){
    showToast(`Mode ${diff==='easy'?'Mudah':diff==='medium'?'Sedang':'Sulit'} — Game direset!`, 'var(--sand)');
    startGame();
  }
}

// Dashboard panel
document.getElementById('dash-btn').addEventListener('click', ()=>{
  document.getElementById('dashboard-panel').classList.add('open');
});
document.getElementById('close-dash-btn').addEventListener('click', ()=>{
  document.getElementById('dashboard-panel').classList.remove('open');
});
// Close dashboard when clicking backdrop
document.getElementById('dashboard-panel').addEventListener('click', function(e){
  if(e.target === this) this.classList.remove('open');
});

// Home button — kembali ke layar awal
document.getElementById('home-btn').addEventListener('click', ()=>{
  clearInterval(state.timerID);
  state.running = false;
  hidePreviewBanner();
  showOverlay('start');
});

// Game controls
document.getElementById('start-btn').addEventListener('click', ()=>{
  gameHasStarted = true;
  startGame();
});
document.getElementById('restart-btn').addEventListener('click', ()=>{
  gameHasStarted = true;
  startGame();
});
document.getElementById('menu-btn').addEventListener('click', ()=>showOverlay('start'));

// Reset Game button: restart permainan yang sama (diff tetap)
document.getElementById('new-game-btn').addEventListener('click', ()=>{
  if(gameHasStarted){
    showToast('Game direset!', 'var(--sand)');
    startGame();
  } else {
    showToast('Mulai game dulu!', 'var(--text-md)');
  }
});

// Wire up diff buttons (ada 2 set: overlay + main controls)
document.querySelectorAll('.diff-btn').forEach(b=>b.addEventListener('click',()=>setDiff(b.dataset.diff)));

showOverlay('start');
buildBoard();
