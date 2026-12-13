'use strict';
const el = id => document.getElementById(id);
const originPage = new URLSearchParams(location.search).get('from');
const editions = ['arcade', 'lighttable', 'press', 'workshop', 'cabinet'];
if (editions.includes(originPage)) {
  document.querySelectorAll('.back').forEach(link => { link.href = originPage + '.html?project=coworkers'; });
}

const signalPaths = {
  player: [
    ['语义输入', 'Move 意图', '输入系统发出移动方向', '队友提供的输入系统将操作转换为语义意图。3C 接收的是方向，具体按键可以独立配置。'],
    ['消费意图', 'PlayerController', '把方向交给角色', '我实现的控制器接收移动意图，调用角色的 SetMoveInput 和 Move，让运动代码与键位分开。'],
    ['角色组合', 'PlayerCharacter', '记录本帧的平面方向', '角色把输入投影到水平面并归一化，记住最近方向，再让 PlayerMotor 执行移动。'],
    ['运动执行', 'PlayerMotor', '由实际位移更新速度', '运动组件应用加减速并驱动 CharacterController。撞墙后按实际位移更新速度，沿墙的分量仍可保留。']
  ],
  npc: [
    ['任务输入', 'TaskSnapshot', '读取候选任务快照', '任务系统提供快照。我在同事侧按归属、状态、工作类型和完整路径的可达性筛选候选。'],
    ['选择意图', 'CoworkerController', '优先处理等待最久的一件', '控制器比较候选的 CreatedSequence，选最早创建的有效项，并调用 TrySetWorkDestination 设置移动目标。'],
    ['导航执行', 'CoworkerMotor', '找一条可通行的路径', 'Motor 通过 NavMesh 查询路线。玩家堵路时评估绕行，工位被占时尝试在同一个工作点附近落脚。'],
    ['抵达认领', 'CoworkerCharacter', '抵达后才发起工作', '控制器确认 HasArrived 后清除导航目标，调用角色的 Work。认领成功并进入工作后，控制器转入 Working。']
  ]
};
let actor = 'player';
let stage = 0;
const traceButtons = signalPaths.player.map((_, i) => {
  const node = document.createElement('button');
  node.className = 'node';
  node.append(document.createElement('small'), document.createElement('b'));
  node.addEventListener('click', () => { stage = i; showTrace(); });
  el('trace').append(node);
  return node;
});
function showTrace() {
  const steps = signalPaths[actor];
  traceButtons.forEach((node, i) => {
    node.firstChild.textContent = steps[i][0];
    node.lastChild.textContent = steps[i][1];
    node.setAttribute('aria-pressed', String(i === stage));
  });
  document.querySelectorAll('[data-actor]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.actor === actor)));
  el('step').textContent = (actor === 'player' ? '玩家移动' : '同事上班') + ' / ' + (stage + 1) + ' of ' + steps.length;
  el('trace-name').textContent = steps[stage][2];
  el('trace-copy').textContent = steps[stage][3];
  el('advance').textContent = stage === 3 ? '从头追踪' : '追踪下一步';
}
document.querySelectorAll('[data-actor]').forEach(button => button.addEventListener('click', () => {
  actor = button.dataset.actor; stage = 0; showTrace();
}));
el('advance').addEventListener('click', () => { stage = (stage + 1) % 4; showTrace(); });
showTrace();

// A compact floor plan illustrates the decisions independently of Unity's NavMesh.
const start = [65, 133], workPoint = [535, 133];
const presets = {clear:[320,55], path:[305,133], desk:[535,133]};
const fixtures = [[128,21,132,63],[340,185,131,66]];
let blocker = presets.clear.slice();
let frame = 0;
let dragging = false;
const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const pointTransform = p => 'translate(' + p[0] + ' ' + p[1] + ')';
function free(x,y) {
  return x >= 16 && x <= 585 && y >= 12 && y <= 265 && distance([x,y],blocker)>43 &&
    !fixtures.some(([left,top,w,h]) => x>left-10 && x<left+w+10 && y>top-10 && y<top+h+10);
}
function openSegment(a,b) {
  const pieces = Math.ceil(distance(a,b)/5);
  for(let i=0;i<=pieces;i++) {
    const f = pieces ? i/pieces : 0;
    if(!free(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)) return false;
  }
  return true;
}
function pathTo(target) {
  if(!free(...target) || !free(...start)) return null;
  if(openSegment(start,target)) return [start,target];
  const cells = 49, rows = 22;
  const cell = n => [17+(n%cells)*12,13+Math.floor(n/cells)*12];
  const source = 10*cells+4;
  const parents = new Int32Array(cells*rows).fill(-1);
  const queue = [source]; parents[source]=source;
  const shifts = [[1,0],[1,1],[1,-1],[0,1],[0,-1],[-1,0],[-1,1],[-1,-1]];
  for(let read=0;read<queue.length;read++) {
    const current = queue[read], p = cell(current);
    if(distance(p,target)<19 && openSegment(p,target)) {
      let n=current;const reversed=[target];
      while(n!==source) {reversed.push(cell(n));n=parents[n];}
      const raw=[start,...reversed.reverse()], simplified=[start];
      for(let i=0;i<raw.length-1;) {
        let j=raw.length-1;
        while(j>i+1 && !openSegment(raw[i],raw[j])) j--;
        simplified.push(raw[j]);i=j;
      }
      return simplified;
    }
    for(const [dx,dy] of shifts) {
      const col=current%cells+dx,row=Math.floor(current/cells)+dy;
      if(col<0||col>=cells||row<0||row>=rows)continue;
      const next=row*cells+col;
      if(parents[next]!==-1||!openSegment(p,cell(next)))continue;
      parents[next]=current;queue.push(next);
    }
  }
  return null;
}
function routePlan() {
  if(free(...workPoint)) return pathTo(workPoint);
  for(const radius of [48,62,76]) {
    for(let i=0;i<16;i++) {
      const theta=Math.PI+i*Math.PI/8;
      const p=[workPoint[0]+Math.cos(theta)*radius,workPoint[1]+Math.sin(theta)*radius];
      const path=pathTo(p);if(path)return path;
    }
  }
  return null;
}
function showRoute() {
  cancelAnimationFrame(frame);
  const route=routePlan();
  el('blocker').setAttribute('transform',pointTransform(blocker));
  el('worker').setAttribute('transform',pointTransform(start));
  el('walk').disabled=!route;el('walk').textContent='让同事出发';
  const target=route ? route[route.length-1] : workPoint;
  el('landing').setAttribute('cx',target[0]);el('landing').setAttribute('cy',target[1]);
  el('landing').style.display=route?'':'none';
  el('route').setAttribute('d',route ? 'M'+route.map(p=>p.join(' ')).join(' L') : '');
  let status='直接前往',desc='从起点到工位的路径畅通，同事可以沿直线抵达。';
  if(!route){status='等待通道恢复';desc='当前位置无法找到完整可行路线。移开玩家再试一次。';}
  else if(distance(target,workPoint)>1){status='改用邻近落脚点';desc='玩家占住了工位。同事在工位旁找到可达位置，任务仍指向原来的工作点。';}
  else if(route.length>2){status='绕开玩家';desc='直线路径会进入玩家安全圆。同事沿可通行的一侧绕过，再向原工位靠近。';}
  el('routeMode').textContent=status;
  if(el('routeText').textContent!==desc)el('routeText').textContent=desc;
  el('walkstate').textContent='';
  document.querySelectorAll('[data-block]').forEach(b=>b.setAttribute('aria-pressed', String(distance(blocker,presets[b.dataset.block])<1)));
}
document.querySelectorAll('[data-block]').forEach(b=>b.addEventListener('click',()=>{blocker=presets[b.dataset.block].slice();showRoute();}));
const map=el('map');
el('blocker').addEventListener('pointerdown',e=>{dragging=true;map.setPointerCapture(e.pointerId);e.preventDefault();});
map.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const matrix=map.getScreenCTM();if(!matrix)return;
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  const x=Math.max(32,Math.min(568,point.x)),y=Math.max(32,Math.min(246,point.y));
  if(fixtures.some(([l,t,w,h]) => x>l-12&&x<l+w+12&&y>t-12&&y<t+h+12)) return;
  blocker=[x,y];showRoute();
});
map.addEventListener('lostpointercapture',()=>{dragging=false;});
map.addEventListener('pointerup',()=>{dragging=false;});
el('walk').addEventListener('click',()=>{
  cancelAnimationFrame(frame);
  const path=el('route'),length=path.getTotalLength(),begin=performance.now();
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300;
  function animate(now) {
    const ratio=duration?Math.min(1,(now-begin)/duration):1,p=path.getPointAtLength(length*ratio);
    el('worker').setAttribute('transform',pointTransform([p.x,p.y]));
    if(ratio<1){frame=requestAnimationFrame(animate);el('walk').textContent='重新出发';}
    else {el('walk').textContent='再走一次';el('walkstate').textContent='同事抵达当前可行落脚点。';}
  }
  frame=requestAnimationFrame(animate);
});
showRoute();

// Draw the same stationary caustic field twice, with different coordinate origins.
function createWaterTile() {
  const size=192, tile=document.createElement('canvas');tile.width=tile.height=size;
  const ctx=tile.getContext('2d'),field=ctx.createImageData(size,size);
  const seed=(x,y)=>{const n=Math.sin(x*31.7+y*57.1)*43758.5453;return n-Math.floor(n);};
  const wrap=n=>(n%4+4)%4;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const u=x/48+.16*Math.sin(2*Math.PI*y/size),v=y/48+.13*Math.cos(4*Math.PI*x/size);
    const col=Math.floor(u),row=Math.floor(v);
    let closest=9,second=9;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const a=col+i,b=row+j;
      const dist=Math.hypot(u-(a+.2+.63*seed(wrap(a),wrap(b))),v-(b+.2+.63*seed(wrap(b)+5,wrap(a)+2)));
      if(dist<closest){second=closest;closest=dist;}else if(dist<second)second=dist;
    }
    const glow=Math.max(0,1-(second-closest)*8),idx=(y*size+x)*4;
    field.data[idx]=233;field.data[idx+1]=252;field.data[idx+2]=167;field.data[idx+3]=210*glow*glow;
  }
  ctx.putImageData(field,0,0);return tile;
}
const waterTile=createWaterTile();
function renderWater() {
  const pan=Number(el('pan').value);
  for(const [id,anchored] of [['screenWater',false],['worldWater',true]]) {
    const c=el(id),ctx=c.getContext('2d'),w=c.width,h=c.height;
    ctx.fillStyle='#478c84';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(-pan,0);
    for(let row=0;row<4;row++)for(let col=-2;col<10;col++){
      const x=col*73+(row%2)*36,y=row*63;
      ctx.fillStyle=(col+row)%2===0?'#5a9a8f':'#66a295';ctx.fillRect(x,y,72,62);
      ctx.strokeStyle='#397f78';ctx.strokeRect(x+1,y+1,70,60);
    }
    ctx.restore();
    ctx.save();ctx.translate(anchored?-pan:0,0);
    ctx.fillStyle=ctx.createPattern(waterTile,'repeat');ctx.fillRect(-100,0,w+200,h);ctx.restore();
    const mx=280-pan,my=118;
    ctx.strokeStyle='#102f32';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(mx-11,my);ctx.lineTo(mx+11,my);ctx.moveTo(mx,my-11);ctx.lineTo(mx,my+11);ctx.stroke();
    ctx.strokeStyle='#fff9c9';ctx.lineWidth=1.5;ctx.stroke();
  }
  el('pan').setAttribute('aria-valuetext',pan===0?'相机居中':(pan<0?'向左 ':'向右 ')+Math.abs(pan));
}
el('pan').addEventListener('input',renderWater);
el('center').addEventListener('click',()=>{el('pan').value=0;renderWater();});
renderWater();
function portalFrame(arrived) {
  const img=el('gate-image');
  img.src='media/mechanisms/'+(arrived?'arrival':'approach')+'.jpg';
  img.alt=arrived?'团队录像中，玩家从出口抵达粉色办公室':'团队录像中，玩家接近蓝色办公室里的传送入口';
  el('gate-caption').textContent=arrived?'团队实机录像 · 00:58 · 抵达出口':'团队实机录像 · 00:56 · 接近端点';
}
el('occupied').addEventListener('change',()=>{portalFrame(false);el('result').textContent=el('occupied').checked?'同事已在出口。尝试传送以执行落点检查。':'出口已经腾空，可以重新尝试。';});
el('teleport').addEventListener('click',()=>{
  const occupied=el('occupied').checked;portalFrame(!occupied);
  el('result').textContent=occupied?'出口占位检查失败，蝠鲼留在入口。腾空出口后可以重试。':'落点通过占位检查，蝠鲼抵达配对出口。运动组件清除之前的速度，并保留朝向与高度。';
});
