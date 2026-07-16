// Loads HTML partials marked with [data-include], then wires up the page.
// Keeping sections in their own files (e.g. news.html) makes them easier to maintain.
async function loadIncludes() {
  const mounts = document.querySelectorAll('[data-include]');
  await Promise.all([...mounts].map(async (mount) => {
    const url = mount.getAttribute('data-include');
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      mount.outerHTML = await res.text();
    } catch (err) {
      console.error(`Could not load include "${url}":`, err);
    }
  }));
}

// Highlights the nav item for whichever section is in view.
function initNavSpy() {
  const navLinks = {};
  document.querySelectorAll('nav .links a').forEach(a => {
    navLinks[a.getAttribute('href').slice(1)] = a;
  });
  const spy = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        Object.values(navLinks).forEach(a => a.classList.remove('active'));
        const link = navLinks[entry.target.id];
        if (link) link.classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(s => spy.observe(s));
}

// Scroll reveal: fades blocks in as they enter view, once each.
// Falls back to fully visible if motion is reduced or unsupported.
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      entry.target.querySelectorAll('.stagger').forEach((child, i) => {
        child.style.transitionDelay = (i * 90) + 'ms';
      });
      obs.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  els.forEach(el => io.observe(el));
}


// Lists marked with data-visible start truncated; the section's link toggles
// the overflow items in and out of view.
function initExpandableLists() {
  document.querySelectorAll('[data-visible]').forEach(list => {
    const limit = Number(list.dataset.visible);
    const overflow = [...list.children].slice(limit);
    const link = list.closest('section')?.querySelector('.section-link');
    if (!limit || !overflow.length || !link) return;

    const moreLabel = link.textContent;
    let expanded = false;
    const render = () => {
      overflow.forEach(item => { item.hidden = !expanded; });
      link.textContent = expanded ? 'Show Less' : moreLabel;
      link.setAttribute('aria-expanded', String(expanded));
    };
    render();

    link.addEventListener('click', (e) => {
      e.preventDefault();
      expanded = !expanded;
      render();
    });
  });
}

// Inject partials first so the observers can see the injected sections.
loadIncludes().then(() => {
  initNavSpy();
  initReveal();
  initExpandableLists();
});
