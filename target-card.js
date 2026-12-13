(()=>{
 const get=id=>document.getElementById(id);
 const dialog=get('targetCard'),board=get('pool'),ctx=board.getContext('2d');
 const wall={x:204,y:62,w:29,h:95},fish=[{x:270,y:105,name:'蓝色同事',color:'#67f6eb'},{x:389,y:170,name:'粉色同事',color:'#ffa3ba'}];
 const spots=[[163,105],[256,177],[376,135],[75,183]];
 let x=163,y=105,spot=0,aimed=null,taken=false,dragging=false;
 const range=124;
 function wallHit(px,py){return px>=wall.x&&px<=wall.x+wall.w&&py>=wall.y&&py<=wall.y+wall.h}
 function blocked(f){
   const length=Math.hypot(x-f.x,y-f.y);
   for(let i=0;i<=length;i+=2){const t=i/Math.max(1,length);if(wallHit(x+(f.x-x)*t,y+(f.y-y)*t))return true}
   return false;
 }
 function rect(a,b,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(a),Math.round(b),w,h)}
 function line(ax,ay,bx,by,c,dash=[]){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([])}
 function fishIcon(f){
   const colors={'#':f.color,'+':'#f9f2cf','o':'#192843'};
   const pattern=['   ###   #','  ###### #',' ##+o#### ','  ####### ','   ###   #'];
   pattern.forEach((row,iy)=>[...row].forEach((c,ix)=>{if(colors[c])rect(f.x-16+ix*3,f.y-7+iy*3,3,3,colors[c])}));
 }
 function manta(){
   const colors={'#':'#eced8f','+':'#fff9d3','o':'#172741'};
   const shape=['#          #','##   ##   ##','### #### ###','#####++#####',' ####oo#### ','  ########  ','    ####    ','     ##     ','     #      ','    #       '];
   shape.forEach((row,iy)=>[...row].forEach((c,ix)=>{if(colors[c])rect(x-18+ix*3,y-15+iy*3,3,3,colors[c])}));
 }
 function draw(){
   rect(0,0,512,240,'#163f51');
   for(let k=-240;k<512;k+=32)line(k,0,k+240,240,'#174b5a');
   for(let k=0;k<750;k+=32)line(k,0,k-240,240,'#174b5a');
   const dist=f=>Math.hypot(f.x-x,f.y-y);
   const closest=fish.filter(f=>dist(f)<=range&&!blocked(f)).sort((a,b)=>dist(a)-dist(b))[0];aimed=closest;
   ctx.setLineDash([5,5]);ctx.strokeStyle='#a2cdb17d';ctx.beginPath();ctx.arc(x,y,range,0,2*Math.PI);ctx.stroke();ctx.setLineDash([]);
   rect(wall.x+4,wall.y+4,wall.w,wall.h,'#0d2d40');rect(wall.x,wall.y,wall.w,wall.h,'#758fa0');rect(wall.x,wall.y,5,wall.h,'#aac2c0');
   fish.forEach(f=>{
     const near=dist(f)<=range,occluded=near&&blocked(f);
     if(near)line(x,y,f.x,f.y,occluded?'#ff9b88':'#a9e9b6',occluded?[2,6]:[6,4]);
     if(taken&&f===closest){ctx.strokeStyle='#f2ec9d';ctx.strokeRect(f.x-23,f.y-18,46,36);}
     fishIcon(f);
   });
   manta();const message=closest?(taken?'选中'+closest.name+'，角色侧将目标交给 Eat 技能。':'当前可选：'+closest.name+'。按下确认查看筛选结果。'):(fish.some(f=>dist(f)<=range)?'范围内的同事被隔断挡住。换个站位让双方看见彼此。':'两位同事都在范围外。靠近任意一位再试。');
   if(get('targetResult').textContent!==message)get('targetResult').textContent=message;
 }
 function place(nx,ny){
   nx=Math.max(20,Math.min(492,nx));ny=Math.max(19,Math.min(220,ny));
   if(wallHit(nx,ny))return;x=nx;y=ny;taken=false;draw();
 }
 function pointer(e){const r=board.getBoundingClientRect();place((e.clientX-r.left)*512/r.width,(e.clientY-r.top)*240/r.height)}
 board.addEventListener('pointerdown',e=>{dragging=true;board.setPointerCapture(e.pointerId);board.focus();pointer(e)});
 board.addEventListener('pointermove',e=>{if(dragging)pointer(e)});board.addEventListener('lostpointercapture',()=>dragging=false);
 board.addEventListener('keydown',e=>{const v={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(v){e.preventDefault();place(x+v[0],y+v[1])}if(e.key==='Enter'||e.key===' '){e.preventDefault();confirmSelection()}});
 function confirmSelection(){taken=Boolean(aimed);draw();if(!aimed)get('targetResult').textContent='筛选结果为空。'+get('targetResult').textContent.replace('筛选结果为空。','')}
 get('samplePos').onclick=()=>{spot=(spot+1)%spots.length;place(...spots[spot]);};
 get('sampleEat').onclick=confirmSelection;
 function enter(){spot=0;place(...spots[0]);dialog.showModal();board.focus()}
 document.querySelectorAll('[data-target-card]').forEach(b=>b.onclick=enter);
 get('cardClose').onclick=()=>dialog.close();
})();
