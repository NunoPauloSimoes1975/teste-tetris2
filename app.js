/* app.js - Tetris Ultra PWA (multiplayer local) */
/* Single-file module controlling two players */
const CANVAS1 = document.getElementById('canvas1');
const CANVAS2 = document.getElementById('canvas2');
const ctx1 = CANVAS1.getContext('2d');
const ctx2 = CANVAS2.getContext('2d');
ctx1.scale(20,20); ctx2.scale(20,20);

const COLORS = [null,'#FF0D72','#0DC2FF','#0DFF72','#F538FF','#FF8E0D','#FFE138','#3877FF'];

function createMatrix(w,h){ const m=[]; while(h--) m.push(new Array(w).fill(0)); return m; }
function drawMatrix(ctx,m,offset){
  m.forEach((row,y)=> row.forEach((v,x)=>{ if(v!==0){ ctx.fillStyle=COLORS[v]; ctx.fillRect(x+offset.x,y+offset.y,1,1);} }))
}
function rotate(m,dir){ for(let y=0;y<m.length;++y) for(let x=0;x<y;++x) [m[x][y],m[y][x]]=[m[y][x],m[x][y]]; if(dir>0) m.forEach(r=>r.reverse()); else m.reverse(); }

class Player {
  constructor(canvasCtx,scoreEl,levelEl,controls){
    this.ctx = canvasCtx; this.scoreEl=scoreEl; this.levelEl=levelEl; this.controls=controls;
    this.arena=createMatrix(10,20); this.pos={x:0,y:0}; this.matrix=null; this.score=0; this.level=1;
    this.dropCounter=0; this.dropInterval=1000; this.lastTime=0; this.paused=false;
    this.spawn();
  }
  spawn(){
    const pieces='TJLOSZI'; this.matrix = this.createPiece(pieces[(pieces.length*Math.random())|0]);
    this.pos.y=0; this.pos.x=(this.arena[0].length/2|0)-(this.matrix[0].length/2|0);
    if(this.collide()) { this.gameOver(); }
  }
  createPiece(type){
    switch(type){
      case 'T': return [[0,0,0],[1,1,1],[0,1,0]];
      case 'O': return [[2,2],[2,2]];
      case 'L': return [[0,3,0],[0,3,0],[0,3,3]];
      case 'J': return [[0,4,0],[0,4,0],[4,4,0]];
      case 'I': return [[0,5,0,0],[0,5,0,0],[0,5,0,0],[0,5,0,0]];
      case 'S': return [[0,6,6],[6,6,0],[0,0,0]];
      case 'Z': return [[7,7,0],[0,7,7],[0,0,0]];
    }
  }
  collide(){
    const m=this.matrix,o=this.pos;
    for(let y=0;y<m.length;++y) for(let x=0;x<m[y].length;++x) if(m[y][x]!==0){
      const ax=x+o.x, ay=y+o.y;
      if(ax<0||ax>=this.arena[0].length||ay>=this.arena.length) return true;
      if(ay>=0 && this.arena[ay][ax]) return true;
    }
    return false;
  }
  merge(){ this.matrix.forEach((r,y)=> r.forEach((v,x)=> { if(v!==0 && this.pos.y+y>=0) this.arena[this.pos.y+y][this.pos.x+x]=v; })); }
  sweep(){
    let lines=0;
    outer: for(let y=this.arena.length-1;y>0;--y){
      for(let x=0;x<this.arena[y].length;++x) if(this.arena[y][x]===0) continue outer;
      const row=this.arena.splice(y,1)[0].fill(0); this.arena.unshift(row); ++lines; ++y;
    }
    if(lines>0){ this.score += lines*100; this.level = Math.floor(this.score/500)+1; this.dropInterval = Math.max(100,1000 - (this.level-1)*80); }
    this.updateHUD();
  }
  updateHUD(){ this.scoreEl.textContent=this.score; this.levelEl.textContent=this.level; }
  hardDrop(){ while(!this.collide()) this.pos.y++; this.pos.y--; this.lock(); }
  lock(){ this.merge(); this.sweep(); this.save(); this.spawn(); }
  save(){ try{ localStorage.setItem(this.controls.saveKey, JSON.stringify({arena:this.arena,score:this.score,level:this.level,pos:this.pos,matrix:this.matrix})); }catch(e){} }
  load(){ try{ const s=JSON.parse(localStorage.getItem(this.controls.saveKey)); if(s){ this.arena=s.arena; this.score=s.score; this.level=s.level; this.pos=s.pos; this.matrix=s.matrix; this.updateHUD(); return true;} }catch(e){} return false; }
  newGame(){ this.arena=createMatrix(10,20); this.score=0; this.level=1; this.dropInterval=1000; this.spawn(); this.updateHUD(); }
  step(delta){
    this.dropCounter += delta;
    if(this.dropCounter > this.dropInterval){ this.pos.y++; if(this.collide()){ this.pos.y--; this.lock(); } this.dropCounter=0; }
  }
  draw(){
    this.ctx.clearRect(0,0,CANVAS1.width,CANVAS1.height);
    drawMatrix(this.ctx,this.arena,{x:0,y:0}); drawMatrix(this.ctx,this.matrix,this.pos);
  }
}

const p1 = new Player(ctx1, document.getElementById('score1'), document.getElementById('level1'), { left:'KeyA', right:'KeyD', down:'KeyS', rotL:'KeyQ', rotR:'KeyE', hard:'Space', saveKey:'tetris_p1' });
const p2 = new Player(ctx2, document.getElementById('score2'), document.getElementById('level2'), { left:'ArrowLeft', right:'ArrowRight', down:'ArrowDown', rotL:'Comma', rotR:'Period', hard:'Slash', saveKey:'tetris_p2' });

// controls
const keys = {};
document.addEventListener('keydown', e=>{ keys[e.code]=true; handleKeys(e.code,true); });
document.addEventListener('keyup', e=>{ keys[e.code]=false; handleKeys(e.code,false); });

function handleKeys(code,down){
  // Player 1
  if(code===p1.controls.left && down) { p1.pos.x--; if(p1.collide()) p1.pos.x++; }
  if(code===p1.controls.right && down){ p1.pos.x++; if(p1.collide()) p1.pos.x--; }
  if(code===p1.controls.down && down) { p1.pos.y++; if(p1.collide()){ p1.pos.y--; p1.lock(); } }
  if(code===p1.controls.rotL && down) rotate(p1.matrix,-1);
  if(code===p1.controls.rotR && down) rotate(p1.matrix,1);
  if(code===p1.controls.hard && down) p1.hardDrop();

  // Player 2
  if(code===p2.controls.left && down) { p2.pos.x--; if(p2.collide()) p2.pos.x++; }
  if(code===p2.controls.right && down){ p2.pos.x++; if(p2.collide()) p2.pos.x--; }
  if(code===p2.controls.down && down) { p2.pos.y++; if(p2.collide()){ p2.pos.y--; p2.lock(); } }
  if(code===p2.controls.rotL && down) rotate(p2.matrix,-1);
  if(code===p2.controls.rotR && down) rotate(p2.matrix,1);
  if(code===p2.controls.hard && down) p2.hardDrop();
}

// main loop
let last = 0;
function loop(time=0){
  const delta = time - last; last = time;
  p1.step(delta); p2.step(delta);
  p1.draw(); p2.draw();
  requestAnimationFrame(loop);
}
loop();

// UI buttons
document.getElementById('btn-new').addEventListener('click', ()=>{ p1.newGame(); p2.newGame(); });
document.getElementById('btn-resume').addEventListener('click', ()=>{ const a=p1.load(); const b=p2.load(); if(a||b){ alert('Jogo retomado'); } else alert('Nenhum jogo guardado'); });
document.getElementById('btn-settings').addEventListener('click', ()=>{ document.getElementById('sidebar').classList.toggle('hidden'); });
document.getElementById('btn-leader').addEventListener('click', ()=>{ const s=JSON.parse(localStorage.getItem('leaderboard')||'[]'); document.getElementById('scoresList').innerHTML = s.map(x=>`<li>${x}</li>`).join(''); document.getElementById('leaderboard').classList.remove('hidden'); });
document.getElementById('closeOptions').addEventListener('click', ()=>document.getElementById('sidebar').classList.add('hidden'));
document.getElementById('closeLead').addEventListener('click', ()=>document.getElementById('leaderboard').classList.add('hidden'));

// Save winners to leaderboard (simple rule: higher score wins)
function saveWinners(){
  const s = JSON.parse(localStorage.getItem('leaderboard')||'[]');
  const winner = p1.score >= p2.score ? p1.score : p2.score;
  s.push(winner); s.sort((a,b)=>b-a); localStorage.setItem('leaderboard', JSON.stringify(s.slice(0,20)));
}
window.addEventListener('beforeunload', ()=>{ p1.save(); p2.save(); saveWinners(); });
