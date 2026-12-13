(()=>{
 const get=id=>document.getElementById(id);
 const takes=[
   {slug:'takeover',start:33,count:84,poster:'reel-0',notes:[[0,'先找玩家与同事的位置，注意两者之间的距离。'],[30,'角色接近后进入吞食交互。我的目标筛选会检查距离和视线。'],[52,'界面随后给出能力反馈。我负责同事停止决策、工作与导航，并与团队的任务和技能模块联调。']]},
   {slug:'portal',start:54,count:72,poster:'reel-3',notes:[[0,'看蓝色办公室里的传送入口。成对端点由同一个 pairId 关联。'],[34,'进入端点区域后才可使用技能。角色移动前先检查出口处整个身体的占位。'],[48,'画面转到另一间办公室。传送保持角色朝向与高度，并清零角色原来的速度。']]}
 ];
 const video=get('cutVideo'),dial=get('jog'),range=get('jogRange');
 let take=0,frame=0,lastY=null,lastX=null,dragBase=0;
 function display(n,seek=true){
   const clip=takes[take];
   frame=Math.max(0,Math.min(clip.count-1,Math.round(n)));
   if(seek&&video.readyState>=1)video.currentTime=(frame+.08)/12;
   const time=clip.start+Math.floor(frame/12),ff=String(frame%12).padStart(2,'0');
   get('cutTime').textContent='00:'+String(time).padStart(2,'0')+' + '+ff+'f';
   range.value=frame;
   dial.style.setProperty('--angle',frame*9+'deg');dial.setAttribute('aria-valuenow',frame+1);
   const note=clip.notes.filter(([f])=>f<=frame).at(-1)[1];
   get('cutObservation').textContent=note;
   dial.setAttribute('aria-valuetext','第 '+(frame+1)+' 帧，'+note);
 }
 function selectTake(i){
   take=i;const t=takes[i];video.pause();video.src='media/evidence/'+t.slug+'.mp4';video.poster='media/evidence/'+t.poster+'.jpg';
   get('cutArea').querySelectorAll('[data-take]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
   range.max=t.count-1;dial.setAttribute('aria-valuemax',t.count);
   display(0,false);video.load();
 }
 dial.addEventListener('pointerdown',e=>{e.preventDefault();dial.focus();lastX=e.clientX;lastY=e.clientY;dragBase=frame;dial.setPointerCapture(e.pointerId)});
 dial.addEventListener('pointermove',e=>{
   if(lastX===null)return;
   const r=dial.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   let angle=Math.atan2(e.clientY-cy,e.clientX-cx)-Math.atan2(lastY-cy,lastX-cx);
   if(angle>Math.PI)angle-=2*Math.PI;if(angle< -Math.PI)angle+=2*Math.PI;
   dragBase=Math.max(0,Math.min(takes[take].count-1,dragBase+angle*180/Math.PI/9));
   lastX=e.clientX;lastY=e.clientY;display(dragBase);
 });
 dial.addEventListener('lostpointercapture',()=>{lastX=lastY=null});
 dial.addEventListener('keydown',e=>{
   let target;if(e.key==='ArrowRight'||e.key==='ArrowUp')target=frame+1;else if(e.key==='ArrowLeft'||e.key==='ArrowDown')target=frame-1;else if(e.key==='Home')target=0;else if(e.key==='End')target=takes[take].count-1;else return;e.preventDefault();display(target);
 });
 range.addEventListener('input',()=>display(Number(range.value)));
 get('cutArea').querySelectorAll('[data-take]').forEach((b,i)=>b.addEventListener('click',()=>selectTake(i)));
 get('cutArea').querySelectorAll('[data-nudge]').forEach(b=>b.addEventListener('click',()=>display(frame+Number(b.dataset.nudge))));
 video.addEventListener('loadedmetadata',()=>display(frame));selectTake(0);
})();
