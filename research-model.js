const modelView = document.getElementById('model-view');
function openModel() {
  if (!modelView.open) return;
  modelView.removeEventListener('toggle', openModel);
  initializeModel();
}
modelView.addEventListener('toggle', openModel);
openModel();

function initializeModel() {

const get = id => document.getElementById(id);
const stage = get('stage'), mesh = get('mesh'), dial = get('dial');
const names = {regular:'体素重网格',original:'基础网格'};
let angle = 0, version = 'regular', drag = null, gl = null, program;
const loaded = {}, pending = new Set();
function wrap(degrees){return (degrees%360+360)%360}
function nearestFrame(){return Math.round(wrap(angle+180)/30)%12}
function spritePosition(frame){return (frame%4*100/3)+'% '+(Math.floor(frame/4)*50)+'%'}
function setAngle(degrees){angle=wrap(degrees);syncView()}
function orientation(){
  if(angle<40 || angle>320)return ['正面','外观保留','从头饰、脸部转到尾鳍，可以检查整件资产的外观。转到背面，再比较两个版本的发束连接。'];
  if(angle>=140 && angle<=220)return ['背面','发束连续性',version==='regular'?'从这个方向可以看见成团的卷曲轮廓。保持角度切回基础网格，比较发丝之间的间隙。':'背部部分发束纤细、断续，形成零散的薄片。保持角度切换到体素重网格，观察哪些间隙被连接。'];
  return ['侧面','剪影与空间','沿头发、手臂和尾鳍的外缘转动，留意它们从相互遮挡到分离的变化。固定视角再切换网格，可以单独检查几何差异。'];
}
function syncView(){
  const live=!!(gl && loaded[version]);
  stage.classList.toggle('live',live);stage.dataset.renderer=live?'mesh':'frames';
  const f=nearestFrame(),view=orientation(),visibleAngle=live?Math.round(angle)%360:wrap(f*30-180);
  get('fallback').style.backgroundImage='url("media/cabinet/'+version+'-views.webp")';
  get('fallback').style.backgroundPosition=spritePosition(f);dial.value=Math.round(angle)%360;
  dial.setAttribute('aria-valuetext',visibleAngle+' 度，'+view[0]);
  get('angle').textContent=String(visibleAngle).padStart(3,'0')+'° / '+view[0];
  get('logtitle').textContent=view[0]+' / '+view[1];get('logtext').textContent=view[2];
  get('variant-label').textContent=names[version]+(live?' · 实时网格':' · 12 角度渲染');
  if(live)renderModel();
}
function resize(){
  const side=Math.max(1,Math.min(stage.clientHeight,stage.clientWidth));
  stage.style.setProperty('--side',side+'px');
  const px=Math.round(side*Math.min(2,window.devicePixelRatio||1));
  if(mesh.width!==px || mesh.height!==px){mesh.width=mesh.height=px}
  syncView();
}
function requestModel(key){
  if(!gl || loaded[key] || pending.has(key))return;
  pending.add(key);
  const script=document.createElement('script');script.src='media/cabinet/'+key+'.js';
  script.onerror=()=>{pending.delete(key);syncView()};document.head.append(script);
}
function unpack(text){
  const bytes=atob(text),output=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)output[i]=bytes.charCodeAt(i);
  return output;
}
function gpuBuffer(type,data){
  const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,unpack(data),gl.STATIC_DRAW);return b;
}
window.registerSpecimen=(key,data)=>{
  if(!gl)return;
  const part={positions:gpuBuffer(gl.ARRAY_BUFFER,data.position),normals:gpuBuffer(gl.ARRAY_BUFFER,data.normal),uvs:gpuBuffer(gl.ARRAY_BUFFER,data.uv),ids:gpuBuffer(gl.ELEMENT_ARRAY_BUFFER,data.faces),count:unpack(data.faces).byteLength/2};
  const image=new Image();
  image.onload=()=>{
    if(!gl)return;
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    if((image.width&(image.width-1))===0 && (image.height&(image.height-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
    part.texture=tex;loaded[key]=part;pending.delete(key);syncView();
  };
  image.onerror=()=>pending.delete(key);image.src=data.image;
};
const shaderVert='attribute vec3 p; attribute vec3 n; attribute vec2 uv; uniform vec2 rot; varying vec2 vUv; varying float light; void main(){ float x=p.x*rot.x+p.z*rot.y; float z=-p.x*rot.y+p.z*rot.x; float y=.996802*p.y-.079915*z; float depth=.079915*p.y+.996802*z; gl_Position=vec4(1.68*x,1.68*y,-depth*.8,1.); vUv=uv; float nz=-n.x*rot.y+n.z*rot.x; light=.95+.05*max(0.,nz); }';
const shaderFrag='precision mediump float; varying vec2 vUv; varying float light; uniform sampler2D colorMap; void main(){gl_FragColor=vec4(texture2D(colorMap,vUv).rgb*light,1.);}';
function compile(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');return s}
let attrs,rotation;
function prepare(){
  try{
    gl=mesh.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(!gl)return;
    program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,shaderVert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,shaderFrag));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader link failed');
    gl.useProgram(program);rotation=gl.getUniformLocation(program,'rot');attrs=['p','n','uv'].map(name=>gl.getAttribLocation(program,name));
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);requestModel(version);
  }catch(error){gl=null;syncView()}
}
function renderModel(){
  const m=loaded[version],rad=(angle+180)*Math.PI/180;gl.viewport(0,0,mesh.width,mesh.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const buf=[m.positions,m.normals,m.uvs],types=[gl.SHORT,gl.BYTE,gl.UNSIGNED_SHORT],dimensions=[3,3,2];
  attrs.forEach((attr,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf[i]);gl.vertexAttribPointer(attr,dimensions[i],types[i],true,0,0);gl.enableVertexAttribArray(attr)});
  gl.uniform2f(rotation,Math.cos(rad),Math.sin(rad));gl.bindTexture(gl.TEXTURE_2D,m.texture);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ids);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
}
mesh.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;for(const k of Object.keys(loaded))delete loaded[k];pending.clear();syncView()});
mesh.addEventListener('webglcontextrestored',prepare);
document.querySelectorAll('[data-model]').forEach(btn=>btn.addEventListener('click',()=>{version=btn.dataset.model;document.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));syncView();requestModel(version)}));
stage.addEventListener('pointerdown',e=>{if(e.button!==0 || !e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,origin:angle};stage.classList.add('drag');stage.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')stage.focus({preventScroll:true})});
stage.addEventListener('pointermove',e=>{if(drag && drag.id===e.pointerId)setAngle(drag.origin+(e.clientX-drag.x)*360/Math.max(220,stage.clientWidth*.82))});
function release(e){if(drag && e.pointerId===drag.id){drag=null;stage.classList.remove('drag')}}
stage.addEventListener('pointerup',release);stage.addEventListener('lostpointercapture',release);stage.addEventListener('pointercancel',release);
stage.addEventListener('keydown',e=>{const step=stage.dataset.renderer==='mesh'?10:30;const moves={ArrowLeft:-step,ArrowRight:step};if(e.key in moves){e.preventDefault();setAngle(angle+moves[e.key])}else if(e.key==='Home'){e.preventDefault();setAngle(0)}});
dial.addEventListener('input',()=>setAngle(Number(dial.value)));get('front').addEventListener('click',()=>setAngle(0));
get('rear').addEventListener('click',()=>setAngle(180));
prepare();
new ResizeObserver(resize).observe(stage);
resize();
}
