(function () {
  const CLICKCOUNT_BASE = 'https://clickcount.adams-paul.workers.dev/r';

  // Only track live http/https pages
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;

  function ping(destUrl, title) {
    const params = new URLSearchParams({ u: destUrl });
    if (title) params.set('t', title);
    fetch(`${CLICKCOUNT_BASE}?${params.toString()}`, {
      method: 'GET',
      mode: 'no-cors',
      redirect: 'manual',
      keepalive: true
    }).catch(() => {});
  }

  // Track Link Clicks (left-click and middle-click)
  function handleLink(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const link = e.target.closest('a');
    if (!link || !link.href) return;
    if (!link.href.startsWith('http://') && !link.href.startsWith('https://')) return;
    if (link.href.startsWith(CLICKCOUNT_BASE)) return;

    const label = (link.textContent || '').trim() || link.querySelector('img')?.alt || link.href;
    ping(link.href, label);
  }

  document.addEventListener('click', handleLink);
  document.addEventListener('auxclick', handleLink);
})();
