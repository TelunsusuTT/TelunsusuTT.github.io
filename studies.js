const el=id=>document.getElementById(id);
const projectLinks = Array.from(document.querySelectorAll('.rail a[href^="#"]'));
const projectSections = projectLinks.map(link => el(link.hash.slice(1)));

function showProject(moveFocus = false) {
  const target = el(location.hash.slice(1));
  const section = target?.closest('main > section') || el('research');
  const currentLink = projectLinks[projectSections.indexOf(section)];
  const heading = section.querySelector('h1');
  for (const item of projectSections) item.hidden = item !== section;
  for (const link of projectLinks) {
    if (link === currentLink) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = currentLink.textContent + ' · 项目笔记 · 谭诚';
  el('back').href = 'index.html?project=' + section.id + '#desk';
  if (moveFocus) {
    heading.focus({preventScroll:true});
    if (target && target !== section) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }
}

document.querySelector('main').classList.add('project-reader');
showProject();
window.addEventListener('hashchange', () => showProject(true));

function buildSequence({parent,image,caption,frames}){
 const controls=el(parent);
 function select(i){
   const [name,file,description]=frames[i];
   el(image).src='media/evidence/'+file+'.jpg';
   el(image).alt=name+'。'+description;
   el(caption).textContent=description;
   Array.from(controls.children).forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
 }
 frames.forEach(([name],i)=>{
   const button=document.createElement('button');
   button.textContent=name;button.addEventListener('click',()=>select(i));controls.append(button);
 });
 select(0);
}
buildSequence({parent:'stages',image:'pipelineImage',caption:'pipelineCaption',frames:[
 ['参考图','pipeline-reference','原始输入。服饰、灯笼与姿态来自这一张图像。'],
 ['几何','pipeline-shape','TRELLIS.2 给出几何。统一坐标里的网格为六台相机提供位置与法线条件。'],
 ['多视图','pipeline-views','MV-Adapter 根据参考图与几何条件生成各视角外观。这里并排展示实际输出视图。'],
 ['UV 图集','pipeline-atlas','把可见表面的颜色投影并融合到 UV 空间。平面上的色块各自对应模型表面的一片区域。'],
 ['成品渲染','pipeline-output','将网格和纹理一起导出为 GLB 后，再从固定相机渲染。对照输入可以检查帽檐、衣褶和灯笼的表现。']
]});
buildSequence({parent:'fpsStages',image:'fpsImage',caption:'fpsCaption',frames:[
 ['瞄准','fps-aim','01:22.90 · 观察画面中心的准星。它表示当前瞄准状态。'],
 ['命中','fps-hit','01:25.17 · 弹体接触敌人，中央命中记号提供确认。开火本身已经先给出视觉反馈。'],
 ['装填','fps-reload','01:27.81 · 画面下方出现装填提示，右下角弹药数字与当前状态共同反馈。']
]});
el('scope').addEventListener('click',()=>{
 const enabled=el('fpsImage').closest('figure').classList.toggle('zoom');
 el('scope').setAttribute('aria-pressed',String(enabled));
 el('scope').textContent=enabled?'还原完整画面':'放大画面中央';
});
const boardSteps=[
 ['01:29.60','横移前，目标行仍有空位。'],['01:30.00','玩家横移滑块，位置改变。'],['01:30.32','滑块填满目标行，满足消除条件。'],
 ['01:30.48','满行触发消除表现。'],['01:30.80','原先支撑消失，上方滑块下落。'],['01:31.12','底部出现新行，棋盘进入下一步。']
];
function scrubBoard(){
 const n=Number(el('boardSlider').value);
 const [time,caption]=boardSteps[n-1];
 el('boardImage').src='media/evidence/board-'+String(n).padStart(2,'0')+'.jpg';
 el('boardCaption').textContent=time+' · '+caption;el('boardReadout').textContent=n+' / 6';
 el('boardSlider').setAttribute('aria-valuetext',caption);
}
el('boardSlider').addEventListener('input',scrubBoard);scrubBoard();

const ray=el('rayImage'),frame=ray.parentElement;
let sampleX=.50,sampleY=.71,dragging=false;
function paintSample(){
 if(!ray.complete||!ray.naturalWidth)return;
 const side=ray.naturalWidth*.11,halfX=side/(2*ray.naturalWidth),halfY=side/(2*ray.naturalHeight);
 sampleX=Math.max(halfX,Math.min(1-halfX,sampleX));sampleY=Math.max(halfY,Math.min(1-halfY,sampleY));
 el('reticle').style.left=sampleX*100+'%';el('reticle').style.top=sampleY*100+'%';
 const ctx=el('sample').getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.drawImage(ray,sampleX*ray.naturalWidth-side/2,sampleY*ray.naturalHeight-side/2,side,side,0,0,300,300);
}
function moveSample(e){const r=frame.getBoundingClientRect();sampleX=(e.clientX-r.left)/r.width;sampleY=(e.clientY-r.top)/r.height;paintSample()}
frame.addEventListener('pointerdown',e=>{dragging=true;frame.setPointerCapture(e.pointerId);moveSample(e)});
frame.addEventListener('pointermove',e=>{if(dragging)moveSample(e)});
frame.addEventListener('lostpointercapture',()=>dragging=false);
el('lensbench').addEventListener('keydown',e=>{
 const d={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025]}[e.key];
 if(d){e.preventDefault();sampleX+=d[0];sampleY+=d[1];paintSample()}
});
ray.addEventListener('load',paintSample);paintSample();
