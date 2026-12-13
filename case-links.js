const caseOrder=['coworkers','fps','bronze','ray','research'];
const caseActions=['操作角色技术骨架','检查开火与命中反馈','逐步回放棋盘消行','放大检查渲染细节','查看完整角色与生成过程'];
function initialCase(){return Math.max(0,caseOrder.indexOf(new URLSearchParams(location.search).get('project')))}
function linkCase(link,id,edition){
 const index=caseOrder.indexOf(id);
 link.textContent=caseActions[index];
 link.href=index===0?'mechanisms.html?from='+edition:'studies.html?from='+edition+'#'+id;
}
