(() => {
  const sections = [...document.querySelectorAll('details.lobby-section')];
  const projectSection = document.getElementById('project-section');

  function destination() {
    const url = new URL(location.href);
    if (url.hash) return document.getElementById(url.hash.slice(1));
    if (caseOrder.includes(url.searchParams.get('project'))) return document.getElementById('desk');
    return null;
  }

  function showDestination(scroll) {
    const target = destination();
    const section = target?.closest('details.lobby-section');
    sections.forEach(item => { item.open = item === section; });
    if (section === projectSection && current !== initialCase()) select(initialCase());
    if (target && scroll) target.scrollIntoView({block:'start', behavior:'instant'});
  }

  // Keep a shareable address for native disclosures, including keyboard activation.
  for (const section of sections) {
    const summary = section.querySelector('summary');
    summary.addEventListener('click', event => {
      event.preventDefault();
      const url = new URL(location.href);
      if (section.open) {
        url.hash = '';
        url.searchParams.delete('project');
      } else {
        url.hash = summary.id;
      }
      history.pushState(null, '', url);
      showDestination(false);
      summary.focus({preventScroll:true});
      summary.scrollIntoView({block:'nearest', behavior:'instant'});
    });
  }

  // Open a section before following a link to its summary or to a control inside it.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || !document.getElementById(link.hash.slice(1))) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.hash = link.hash;
    if (link.hash === '#start') url.searchParams.delete('project');
    if (url.href !== location.href) history.pushState(null, '', url);
    showDestination(true);
    destination()?.focus({preventScroll:true});
  });

  projectSection.addEventListener('toggle', () => { if (!projectSection.open) stop(); });
  window.addEventListener('hashchange', () => showDestination(true));
  window.addEventListener('popstate', () => showDestination(false));
  showDestination(true);
})();
