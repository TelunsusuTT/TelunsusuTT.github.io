const clippings=[
 {title:'运动与碰撞',line:'蝠鲼贴墙移动使用角色控制器；玩家和同事接触时，在 XZ 平面处理阻挡，避免角色被向上顶起。',id:'coworkers'},
 {title:'同事调度',line:'先筛掉不属于该角色、状态不合适或不可达的任务，再从能执行的任务里挑最早创建的一项。',id:'coworkers'},
 {title:'水底光斑',line:'从相机深度重建场景表面的世界坐标，再采样焦散纹理。镜头移动时，地板上的光斑仍锚在场景中。',id:'coworkers'},
 {title:'命中反馈',line:'个人 FPS 中，枪口光响应开火，标记响应弹体命中。两种视觉反馈对应不同事件。',id:'fps'},
 {title:'薄结构',line:'相同的重网格步骤能连起人鱼的局部发束，也会让部分花瓣变厚。保留网格变体，便于按资产取舍。',id:'research'}
];
const tray=[null,null];let nextSlot=0;
function drawTray(){
 for(let i=0;i<2;i++){
   const b=document.getElementById('tray'+i),item=clippings[tray[i]];
   b.textContent=(i===0?'左栏':'右栏')+' · '+(item?item.title:'空位');
   b.setAttribute('aria-label',item?'移除'+item.title:'选择'+(i?'右':'左')+'栏作为下一个落点');
   b.dataset.active=String(i===nextSlot);b.dataset.filled=String(Boolean(item));
 }
}
function addClip(id,slot=nextSlot){
 const old=tray.indexOf(id);if(old>=0)tray[old]=null;
 tray[slot]=id;nextSlot=slot===0?1:0;
 drawTray();
 document.getElementById('status').textContent='已排好副栏 · 压印后进入本期。';
}
function printClips(){
 const box=document.getElementById('printedClips');box.replaceChildren();
 tray.forEach(i=>{if(i===null)return;const c=clippings[i],article=document.createElement('div'),h=document.createElement('strong'),p=document.createElement('p');
 h.textContent=c.title;p.textContent=c.line;article.append(h,p);box.append(article)});
 box.hidden=!box.children.length;
}
clippings.forEach((c,i)=>{
 const b=document.createElement('button');b.type='button';b.draggable=true;b.textContent=c.title;b.setAttribute('aria-label','将'+c.title+'放入副栏');
 b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='copy'});
 b.addEventListener('click',()=>addClip(i));document.getElementById('slugs').append(b);
});
[0,1].forEach(i=>{
 const b=document.getElementById('tray'+i);
 b.addEventListener('click',()=>{tray[i]=null;nextSlot=i;drawTray();document.getElementById('status').textContent='已选择'+(i?'右':'左')+'栏，点选或拖入铅字。'});
 b.addEventListener('dragover',e=>e.preventDefault());
 b.addEventListener('drop',e=>{e.preventDefault();const raw=e.dataTransfer.getData('text/plain');if(/^[0-4]$/.test(raw))addClip(Number(raw),i)});
});
drawTray();
