(() => {
  const pt = document.body.dataset.storePt;
  const mt = document.body.dataset.storeMt || '8';
  if (pt) {
    document.querySelectorAll('a[data-store="appstore"][data-campaign]').forEach(link => {
      const url = new URL(link.href);
      if (!url.searchParams.has('pt')) {
        url.searchParams.set('pt', pt);
        url.searchParams.set('ct', link.dataset.campaign);
        url.searchParams.set('mt', mt);
        link.href = url.toString();
      }
    });
  }
})();

(() => {
  const buttons = document.querySelectorAll('.theme-toggle');
  const system = matchMedia('(prefers-color-scheme: dark)');
  let manual = false;
  try { manual = ['light', 'dark'].includes(localStorage.getItem('owl-theme')); } catch (_) {}
  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === 'dark';
    buttons.forEach(button => {
    button.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.1A8.5 8.5 0 0 1 9.9 3.5 8.5 8.5 0 1 0 20.5 14.1Z"/></svg>';
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    button.setAttribute('aria-pressed', String(dark));
    });
  }
  apply(document.documentElement.dataset.theme || (system.matches ? 'dark' : 'light'));
  buttons.forEach(button => button.addEventListener('click', () => {
    manual = true;
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('owl-theme', next); } catch (_) {}
  }));
  system.addEventListener('change', event => { if (!manual) apply(event.matches ? 'dark' : 'light'); });
})();

(() => {
  const main = document.getElementById('main');
  const pages = new Map();
  const normalize = path => path.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  document.querySelectorAll('#page-store template').forEach(template => {
    pages.set(normalize(template.dataset.url), template);
  });
  const home = [...pages.values()].find(page => page.dataset.home === 'true');
  if (!home) return;
  const homeUrl = home.dataset.url;
  const pathFromLocation = () => {
    if (location.hash.startsWith('#/')) return location.hash.slice(1);
    return location.pathname;
  };
  let lastRoute = null;

  function setCanonical(path) {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.append(link);
    }
    link.href = new URL(path, location.origin).href;
  }

  function render(focus = true) {
    let route = normalize(pathFromLocation()).replace(/\/privacy-policy$/, '/privacy');
    if (location.hash.startsWith('#/')) {
      history.replaceState(null, '', route === '/' ? homeUrl : `${route}/`);
    }
    if (route === lastRoute) return;
    lastRoute = route;
    const page = pages.get(route);
    main.replaceChildren();
    main.className = page === home ? 'home' : page?.dataset.product === 'true' ? 'product' : 'document';
    const standalone = /\/(privacy|support|terms)$/.test(route);
    document.body.classList.toggle('standalone-document', standalone);
    if (page !== home && !standalone) {
      const back = document.createElement('a');
      back.className = 'back-link';
      back.href = homeUrl;
      back.textContent = '← All apps';
      main.append(back);
    }
    if (page) {
      main.append(page.content.cloneNode(true));
      document.title = `${page.dataset.title} · Owl Software Studio`;
      const desc = document.querySelector('meta[name="description"]');
      if (desc && page.dataset.description) desc.setAttribute('content', page.dataset.description);
    } else {
      const heading = document.createElement('h1');
      heading.textContent = 'Page not found';
      const message = document.createElement('p');
      message.textContent = 'Choose an app to find its documentation, support, or privacy policy.';
      main.append(heading, message);
      document.title = 'Page not found · Owl Software Studio';
    }
    const path = page ? page.dataset.url : homeUrl;
    setCanonical(path);
    const base = new URL(page ? page.dataset.url : homeUrl, location.origin);
    main.querySelectorAll('a[href]').forEach(link => {
      link.href = new URL(link.getAttribute('href'), base).href;
    });
    const storePt = document.body.dataset.storePt;
    const storeMt = document.body.dataset.storeMt || '8';
    if (storePt) {
      main.querySelectorAll('a[data-store="appstore"][data-campaign]').forEach(link => {
        const url = new URL(link.href);
        if (!url.searchParams.has('pt')) {
          url.searchParams.set('pt', storePt);
          url.searchParams.set('ct', link.dataset.campaign);
          url.searchParams.set('mt', storeMt);
          link.href = url.toString();
        }
      });
    }
    document.getElementById('route-status').textContent = document.title;
    if (focus) {
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.download || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !pages.has(normalize(url.pathname)) || url.search) return;
    if (url.hash && url.hash !== '#about-title') return;
    if (url.hash === '#about-title') return;
    event.preventDefault();
    const route = normalize(url.pathname);
    if (route === normalize(pathFromLocation()) && !location.hash.startsWith('#/')) return;
    const next = url.pathname.endsWith('/') || url.pathname === homeUrl ? url.pathname : `${url.pathname}/`;
    history.pushState(null, '', next);
    render();
  });
  window.addEventListener('popstate', () => render());
  window.addEventListener('hashchange', () => render());
  render(false);
})();
