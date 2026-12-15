(function () {
  var header = document.querySelector('.site-header');
  var nav = document.getElementById('nav');
  var menuBtn = document.querySelector('.menu-btn');

  /* Mobile menu */
  function closeMenu() {
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  /* Reveal sections as they scroll into view, all with the same timing */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* Highlight the nav link for the section on screen */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var ticking = false;
  function updateActive() {
    ticking = false;
    var line = header.offsetHeight + 80;
    var current = null;
    links.forEach(function (a) {
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec && !sec.hidden && sec.getBoundingClientRect().top <= line) current = a;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = links[links.length - 1];
    }
    links.forEach(function (a) { a.classList.toggle('active', a === current); });
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
  }, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  /* GitHub repositories, loaded live. The section stays hidden if nothing loads. */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function addRepo(list, r) {
    var card = el('article', 'card repo');
    var h = el('h3');
    var a = el('a', '', r.name);
    a.href = r.html_url;
    a.target = '_blank';
    a.rel = 'noopener';
    h.appendChild(a);
    card.appendChild(h);
    if (r.description) card.appendChild(el('p', '', r.description));
    var meta = el('div', 'repo-meta');
    if (r.language) {
      meta.appendChild(el('span', '', r.language));
      meta.appendChild(el('i', 'dia'));
    }
    var d = new Date(r.pushed_at);
    meta.appendChild(el('span', '', 'Updated ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()));
    card.appendChild(meta);
    list.appendChild(card);
  }
  fetch('https://api.github.com/users/hjhasan93/repos?per_page=100&sort=pushed', {
    headers: { Accept: 'application/vnd.github+json' }
  })
    .then(function (res) { return res.ok ? res.json() : []; })
    .then(function (repos) {
      if (!Array.isArray(repos)) return;
      repos = repos.filter(function (r) { return !r.fork; })
        .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); })
        .slice(0, 6);
      if (!repos.length) return;
      var list = document.getElementById('repo-list');
      repos.forEach(function (r) { addRepo(list, r); });
      document.getElementById('activity').hidden = false;
      document.getElementById('nav-activity').hidden = false;
      updateActive();
    })
    .catch(function () {});
})();
