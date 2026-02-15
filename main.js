(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const topbar = document.getElementById('topbar');
  const howto = document.getElementById('howto');

  howto.innerHTML = `
  ・矢印キー：移動（箱を押す）<br>
  ・R：現在レベルをリセット　・N：次のレベル<br>
  ・全ての箱をゴールに置くとクリア
  `;

  const levels = [
`#######
#  .  #
#  $  #
#  @  #
#######`,
`########
#  . . #
#  $$  #
#  @   #
########`,
`########
# .  . #
# $$ $ #
#   @  #
########`,
  ];

  const TILE = 48;

  let levelIndex=0;
  let map, w, h, player, goals, boxes, status;

  function parseLevel(src){
    const lines = src.split('\n');
    h = lines.length;
    w = Math.max(...lines.map(l=>l.length));
    map = Array.from({length:h}, (_,y)=>Array.from({length:w},(_,x)=>' '));
    goals = new Set();
    boxes = new Set();
    player = {x:0,y:0};
    for (let y=0;y<h;y++){
      const line = lines[y];
      for (let x=0;x<w;x++){
        const c = line[x] || ' ';
        if (c==='#') map[y][x]='#';
        if (c==='.') goals.add(`${x},${y}`);
        if (c==='$') boxes.add(`${x},${y}`);
        if (c==='@') player={x,y};
        if (c==='*'){ goals.add(`${x},${y}`); boxes.add(`${x},${y}`); }
        if (c==='+'){ goals.add(`${x},${y}`); player={x,y}; }
      }
    }
    status = {clear:false, moves:0};
    updateTopbar();
    draw();
  }

  function reset(){ parseLevel(levels[levelIndex]); }
  function next(){ levelIndex = (levelIndex+1)%levels.length; reset(); }

  function updateTopbar(){
    topbar.innerHTML='';
    const kpi=document.createElement('div');
    kpi.className='kpi';
    const onGoals = [...boxes].filter(b=>goals.has(b)).length;
    kpi.innerHTML = `
      <span>Level: <b style="color:var(--text)">${levelIndex+1}/${levels.length}</b></span>
      <span>Moves: <b style="color:var(--text)">${status.moves}</b></span>
      <span>Goals: <b style="color:var(--text)">${onGoals}/${goals.size}</b></span>
      <span>Status: <b style="color:${status.clear?'var(--good)':'var(--accent)'}">${status.clear?'CLEAR':'PLAY'}</b></span>
    `;
    const btnR=document.createElement('button'); btnR.textContent='Reset (R)'; btnR.onclick=reset;
    const btnN=document.createElement('button'); btnN.textContent='Next (N)'; btnN.onclick=next;
    topbar.appendChild(kpi); topbar.appendChild(btnN); topbar.appendChild(btnR);
  }

  function isWall(x,y){
    if (x<0||y<0||x>=w||y>=h) return true;
    return map[y][x]==='#';
  }
  function hasBox(x,y){ return boxes.has(`${x},${y}`); }
  function move(dx,dy){
    if (status.clear) return;
    const nx=player.x+dx, ny=player.y+dy;
    if (isWall(nx,ny)) return;
    if (hasBox(nx,ny)){
      const bx=nx+dx, by=ny+dy;
      if (isWall(bx,by) || hasBox(bx,by)) return;
      boxes.delete(`${nx},${ny}`);
      boxes.add(`${bx},${by}`);
    }
    player.x=nx; player.y=ny;
    status.moves++;
    checkClear();
    updateTopbar();
    draw();
  }

  function checkClear(){
    status.clear = [...boxes].every(b=>goals.has(b));
  }

  function draw(){
    ctx.clearRect(0,0,canvas.width, canvas.height);
    const scale = Math.min(canvas.width/(w*TILE), canvas.height/(h*TILE));
    const tw = TILE*scale;
    const ox = (canvas.width - w*tw)/2;
    const oy = (canvas.height - h*tw)/2;

    // floor
    for (let y=0;y<h;y++) for (let x=0;x<w;x++){
      const px=ox+x*tw, py=oy+y*tw;
      ctx.fillStyle='rgba(255,255,255,.04)';
      ctx.fillRect(px,py,tw,tw);
      if (map[y][x]==='#'){
        ctx.fillStyle='rgba(93,214,255,.30)';
        ctx.fillRect(px,py,tw,tw);
      }
      if (goals.has(`${x},${y}`)){
        ctx.fillStyle='rgba(255,255,255,.16)';
        ctx.beginPath(); ctx.arc(px+tw/2, py+tw/2, tw*0.16, 0, Math.PI*2); ctx.fill();
      }
    }

    // boxes
    for (const b of boxes){
      const [x,y]=b.split(',').map(Number);
      const px=ox+x*tw, py=oy+y*tw;
      const onGoal = goals.has(b);
      ctx.fillStyle= onGoal ? 'rgba(99,255,155,.70)' : 'rgba(255,255,255,.32)';
      ctx.fillRect(px+tw*0.12, py+tw*0.12, tw*0.76, tw*0.76);
      ctx.strokeStyle='rgba(0,0,0,.25)';
      ctx.strokeRect(px+tw*0.12, py+tw*0.12, tw*0.76, tw*0.76);
    }

    // player
    const ppx=ox+player.x*tw, ppy=oy+player.y*tw;
    ctx.fillStyle='rgba(255,93,122,.88)';
    ctx.beginPath(); ctx.arc(ppx+tw/2, ppy+tw/2, tw*0.26, 0, Math.PI*2); ctx.fill();

    if (status.clear){
      ctx.fillStyle='rgba(0,0,0,.55)'; ctx.fillRect(0,0,canvas.width, canvas.height);
      ctx.fillStyle='white'; ctx.font='bold 42px system-ui'; ctx.textAlign='center';
      ctx.fillText('CLEAR!', canvas.width/2, canvas.height/2);
      ctx.font='16px system-ui';
      ctx.fillText('Nで次へ / Rでリセット', canvas.width/2, canvas.height/2+34);
    }
  }

  window.addEventListener('keydown',(e)=>{
    if (e.key==='ArrowLeft') move(-1,0);
    if (e.key==='ArrowRight') move(1,0);
    if (e.key==='ArrowUp') move(0,-1);
    if (e.key==='ArrowDown') move(0,1);
    if (e.key.toLowerCase()==='r') reset();
    if (e.key.toLowerCase()==='n') next();
  });

  reset();
})();
