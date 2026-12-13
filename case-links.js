const caseOrder = ['coworkers', 'fps', 'bronze', 'ray', 'research'];
function initialCase() {
  const id = new URLSearchParams(location.search).get('project');
  return Math.max(0, caseOrder.indexOf(id));
}
function linkCase(link, id) {
  link.href = id === 'coworkers' ? 'mechanisms.html' : 'studies.html#' + id;
}
