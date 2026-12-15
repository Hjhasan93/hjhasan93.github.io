(function () {
  'use strict';
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  var themeBtn = document.getElementById('theme-btn');
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    window.dispatchEvent(new Event('themechange'));
  });

  /* ---------- Navigation ---------- */
  var nav = document.getElementById('nav');
  var navScroll = document.getElementById('nav-scroll');
  var navLinks = document.getElementById('nav-links');
  var navInd = document.getElementById('nav-ind');
  var links = Array.prototype.slice.call(navLinks.querySelectorAll('.nav-link'));
  var current = null;

  function setNavHeight() { root.style.setProperty('--nav-h', nav.offsetHeight + 'px'); }
  setNavHeight();
  if (window.ResizeObserver) new ResizeObserver(setNavHeight).observe(nav);
  window.addEventListener('resize', setNavHeight);

  function placeIndicator(centerIt) {
    var a = current;
    if (!a || a.hidden) { navInd.style.setProperty('--o', 0); return; }
    navInd.style.setProperty('--x', a.offsetLeft + 'px');
    navInd.style.setProperty('--w', a.offsetWidth + 'px');
    navInd.style.setProperty('--o', 1);
    if (centerIt && navLinks.scrollWidth > navLinks.clientWidth) {
      navLinks.scrollTo({ left: a.offsetLeft - (navLinks.clientWidth - a.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  function updateScrollMasks() {
    navScroll.setAttribute('data-l', navLinks.scrollLeft > 4 ? '1' : '0');
    navScroll.setAttribute('data-r', navLinks.scrollLeft + navLinks.clientWidth < navLinks.scrollWidth - 4 ? '1' : '0');
  }
  navLinks.addEventListener('scroll', updateScrollMasks, { passive: true });

  var ticking = false;
  function updateActive() {
    ticking = false;
    var line = nav.offsetHeight + 90;
    var pick = links[0];
    links.forEach(function (a) {
      if (a.hidden) return;
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec && sec.getBoundingClientRect().top <= line) pick = a;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      pick = links[links.length - 1];
    }
    if (pick !== current) {
      current = pick;
      links.forEach(function (a) { a.setAttribute('data-hl', a === current ? '1' : '0'); });
      placeIndicator(true);
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
  }, { passive: true });
  window.addEventListener('resize', function () { placeIndicator(false); updateScrollMasks(); });
  updateActive();
  placeIndicator(false);
  updateScrollMasks();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeIndicator(false); updateScrollMasks(); });

  /* ---------- Reveal on scroll (everything in a section moves together) ---------- */
  var reveals = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.setAttribute('data-in', ''); io.unobserve(en.target); }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.setAttribute('data-in', ''); });
  }

  /* ---------- Star field ---------- */
  (function () {
    var canvas = document.getElementById('stars');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var stars = [], w = 0, h = 0, rgb = '255,255,255';
    function readColor() {
      var v = getComputedStyle(root).getPropertyValue('--star').trim();
      if (v) rgb = v;
    }
    function init() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(160, Math.round(w * h / 9000));
      stars = [];
      for (var i = 0; i < n; i++) {
        stars.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.2 + 0.3, p: Math.random() * 6.28, s: 0.4 + Math.random() * 1.2, m: 0.25 + Math.random() * 0.6 });
      }
      readColor();
      draw(performance.now());
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = reduceMotion ? 0.7 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.001 * s.s + s.p));
        ctx.fillStyle = 'rgba(' + rgb + ',' + (s.m * tw).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
    }
    function loop(t) {
      if (!document.hidden) draw(t);
      requestAnimationFrame(loop);
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(init, 150); });
    window.addEventListener('themechange', function () { readColor(); draw(performance.now()); });
    init();
    if (!reduceMotion) requestAnimationFrame(loop);
  })();

  /* ---------- Project details toggle ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.pc-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var box = document.getElementById(btn.getAttribute('data-more'));
      var open = box.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.querySelector('span').textContent = open ? 'Hide Details' : 'Show Details';
    });
  });

  /* ---------- Skill tree ---------- */
  var SUMMARY = 'Named in my professional summary: ';
  var EVID = {
    'Team Leadership': ['Team Leader on the Member Voting Management System senior design project.', 'Lead employees across daily operations at Total Towing Services.'],
    'Project Coordination': ["Assigned and managed the team's tasks on the Member Voting Management System.", 'Coordinate dispatch and daily operations at Total Towing Services.'],
    'Staff Training': ['Conduct safety meetings and training at Total Towing Services.', 'Hired and trained new drivers at Dependable Transportation LLC.'],
    'Customer Service': ['Resolved service concerns for customers at Dependable Transportation LLC.', 'Maintained high customer satisfaction at Dearborn Fresh Supermarket.'],
    'Deadline Management': ['Ensured schedules and objectives were met at Dearborn Fresh Supermarket.'],
    'Written and Verbal Communication': ['Produced correspondence, letters, memos, and reports at Standard Care Physical Therapy.', 'Prepared daily shift reports at Dependable Transportation LLC.'],
    'Git': [SUMMARY + 'collaborating through Git and GitHub.'],
    'GitHub': [SUMMARY + 'collaborating through Git and GitHub.'],
    'REST APIs': [SUMMARY + 'working with REST APIs.'],
    'PostgreSQL': [SUMMARY + 'working with PostgreSQL.'],
    'Full-Stack Development': [SUMMARY + 'hands-on experience in full-stack development.'],
    'Database Integration': [SUMMARY + 'hands-on experience in database integration.'],
    'Software Testing': [SUMMARY + 'building and testing web applications.'],
    'Debugging and Troubleshooting': [SUMMARY + 'technical troubleshooting.']
  };
  var DEFAULT_EVID = 'Listed in the skills section of my resume.';

  var TREE = {
    name: 'Software Engineering', s: 'SE',
    cats: [
      { name: 'Languages and Web', s: 'LW', skills: [['C', 'C'], ['C++', 'C++'], ['Python', 'PY'], ['JavaScript', 'JS'], ['TypeScript', 'TS'], ['SQL', 'SQL'], ['HTML5', 'H5'], ['CSS3', 'C3']] },
      { name: 'Frameworks and Databases', s: 'FD', skills: [['React', 'Re'], ['Node.js', 'No'], ['Express.js', 'Ex'], ['PostgreSQL', 'PG'], ['Firebase', 'FB']] },
      { name: 'Tools and Platforms', s: 'TP', skills: [['Git', 'Git'], ['GitHub', 'GH'], ['REST APIs', 'API'], ['Windows', 'Win'], ['Linux', 'Lx'], ['Azure', 'Az'], ['VMware vSphere', 'VM'], ['Hyper-V', 'HV']] },
      { name: 'Networking and Support', s: 'NS', skills: [['TCP/IP', 'IP'], ['DNS', 'DNS'], ['DHCP', 'DH'], ['VPN', 'VPN'], ['Active Directory', 'AD'], ['User Support', 'US'], ['Hardware Support', 'HW'], ['IT Operations', 'IT']] },
      { name: 'Engineering Practice', s: 'EP', skills: [['Full-Stack Development', 'FS'], ['REST API Integration', 'RA'], ['Database Integration', 'DB'], ['Software Testing', 'ST'], ['Debugging and Troubleshooting', 'DT'], ['Application Maintenance', 'AM'], ['Deployment Support', 'DS']] },
      { name: 'Leadership and Communication', s: 'LC', skills: [['Project Coordination', 'PC'], ['Deadline Management', 'DM'], ['Team Leadership', 'TL'], ['Staff Training', 'TR'], ['Written and Verbal Communication', 'WV'], ['Customer Service', 'CS']] }
    ]
  };

  var tree = document.getElementById('st-tree');
  var svg = document.getElementById('st-lines');
  var rootRow = document.getElementById('st-root-row');
  var catRow = document.getElementById('st-cat-row');
  var leafRow = document.getElementById('st-leaf-row');
  var detail = document.getElementById('st-detail');
  var selCat = 0, selLeaf = -1;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function hex(short) {
    var wrap = el('span', 'hex-wrap');
    var h = el('span', 'hex');
    var inner = el('span', 'hex-in');
    inner.appendChild(el('span', '', short));
    h.appendChild(inner); wrap.appendChild(h);
    return wrap;
  }
  function tip(title, kind, text) {
    var t = el('span', 'st-tip');
    t.appendChild(el('b', '', title));
    t.appendChild(el('em', '', kind));
    t.appendChild(el('span', '', text));
    return t;
  }
  function node(name, short, tipKind, tipText, cls) {
    var b = el('button', 'st-node' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.appendChild(hex(short));
    b.appendChild(el('span', 'st-name', name));
    b.appendChild(tip(name, tipKind, tipText));
    return b;
  }

  function buildRoot() {
    var r = el('div', 'st-root');
    r.appendChild(hex(TREE.s));
    r.appendChild(el('b', '', TREE.name));
    rootRow.appendChild(r);
  }
  function buildCats() {
    TREE.cats.forEach(function (c, i) {
      var n = node(c.name, c.s, c.skills.length + ' skills', 'Select to show the skills in this area.');
      n.setAttribute('data-sel', i === selCat ? '1' : '0');
      n.addEventListener('click', function () { selectCat(i); });
      catRow.appendChild(n);
    });
  }
  function buildLeaves() {
    leafRow.innerHTML = '';
    var c = TREE.cats[selCat];
    c.skills.forEach(function (s, i) {
      var ev = EVID[s[0]] || [DEFAULT_EVID];
      var n = node(s[0], s[1], c.name, ev[0], 'st-leaf');
      n.style.animationDelay = '0s';
      n.setAttribute('data-sel', i === selLeaf ? '1' : '0');
      n.addEventListener('click', function () { selectLeaf(i); });
      leafRow.appendChild(n);
    });
  }
  function showDetail() {
    var c = TREE.cats[selCat];
    detail.innerHTML = '';
    detail.style.animation = 'none';
    void detail.offsetWidth;
    detail.style.animation = '';
    var head = el('div', 'st-detail-head');
    if (selLeaf < 0) {
      head.appendChild(el('h3', '', c.name));
      head.appendChild(el('span', '', c.skills.length + ' skills'));
      detail.appendChild(head);
      var u = el('div', 'st-use');
      u.appendChild(el('i'));
      u.appendChild(el('p', '', 'Hover or tap a skill to see where it shows up in my work.'));
      detail.appendChild(u);
      return;
    }
    var s = c.skills[selLeaf];
    head.appendChild(el('h3', '', s[0]));
    head.appendChild(el('span', '', c.name));
    detail.appendChild(head);
    (EVID[s[0]] || [DEFAULT_EVID]).forEach(function (line) {
      var u = el('div', 'st-use');
      u.appendChild(el('i'));
      u.appendChild(el('p', '', line));
      detail.appendChild(u);
    });
  }
  function selectCat(i) {
    selCat = i; selLeaf = -1;
    Array.prototype.forEach.call(catRow.children, function (n, k) { n.setAttribute('data-sel', k === i ? '1' : '0'); });
    buildLeaves(); showDetail(); drawLines();
  }
  function selectLeaf(i) {
    selLeaf = i;
    Array.prototype.forEach.call(leafRow.children, function (n, k) { n.setAttribute('data-sel', k === i ? '1' : '0'); });
    showDetail();
  }

  function offsetIn(node, ancestor) {
    var x = 0, y = 0, n = node;
    while (n && n !== ancestor) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y };
  }
  function curve(a, b) {
    var my = (a.y + b.y) / 2;
    return 'M' + a.x + ' ' + a.y + ' C' + a.x + ' ' + my + ' ' + b.x + ' ' + my + ' ' + b.x + ' ' + b.y;
  }
  function drawLines() {
    var ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';
    var rootEl = rootRow.firstChild;
    if (!rootEl) return;
    var rp = offsetIn(rootEl, tree);
    var rootPt = { x: rp.x + rootEl.offsetWidth / 2, y: rp.y + rootEl.offsetHeight + 4 };
    function top(n) { var p = offsetIn(n, tree); return { x: p.x + n.offsetWidth / 2, y: p.y }; }
    function bottom(n) { var p = offsetIn(n, tree); return { x: p.x + n.offsetWidth / 2, y: p.y + n.offsetHeight + 4 }; }
    function add(d, cls) { var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.appendChild(p); }
    Array.prototype.forEach.call(catRow.children, function (c, i) {
      add(curve(rootPt, top(c)), i === selCat ? 'ln-lit' : 'ln');
    });
    var selNode = catRow.children[selCat];
    if (selNode) {
      Array.prototype.forEach.call(leafRow.children, function (l) {
        add(curve(bottom(selNode), top(l)), 'ln-lit');
      });
    }
  }

  buildRoot(); buildCats(); buildLeaves(); showDetail();
  drawLines();
  window.addEventListener('resize', drawLines);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLines);
  if (window.ResizeObserver) new ResizeObserver(drawLines).observe(tree);

  /* ---------- GitHub repositories, loaded live. The section stays hidden if nothing loads. ---------- */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthYear(d) { return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  fetch('https://api.github.com/users/hjhasan93/repos?per_page=100&sort=pushed', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (res) { return res.ok ? res.json() : []; })
    .then(function (repos) {
      if (!Array.isArray(repos)) return;
      repos = repos.filter(function (r) { return !r.fork; })
        .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); });
      if (!repos.length) return;
      var list = document.getElementById('repo-list');
      repos.slice(0, 6).forEach(function (r) {
        var a = el('a', 'repo');
        a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener';
        a.appendChild(el('b', '', r.name));
        if (r.description) a.appendChild(el('p', '', r.description));
        var meta = el('div', 'repo-meta');
        if (r.language) { meta.appendChild(el('span', '', r.language)); meta.appendChild(el('i', 'sq')); }
        meta.appendChild(el('span', '', 'Updated ' + monthYear(new Date(r.pushed_at))));
        a.appendChild(meta);
        list.appendChild(a);
      });
      var langs = {};
      repos.forEach(function (r) { if (r.language) langs[r.language] = 1; });
      document.getElementById('gh-count').textContent = repos.length;
      document.getElementById('gh-langs').textContent = Object.keys(langs).length;
      document.getElementById('gh-last').textContent = monthYear(new Date(repos[0].pushed_at));
      document.getElementById('activity').hidden = false;
      document.getElementById('nav-activity').hidden = false;
      updateActive(); placeIndicator(false); updateScrollMasks(); drawLines();
    })
    .catch(function () {});
})();
