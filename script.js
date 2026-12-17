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

  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Text-shy starfield (HR Design signature effect) ----------
     Stars drift with depth, move with scroll at depth-based parallax, step aside from the pointer,
     and fade out near any line of text so they never sit behind words. */
  (function () {
    var canvas = document.getElementById('stars');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var SHY = '.hero h1, .hero-role, .hero-bio, .hero-meta, .status, .sec-head, .sec-sub, .contact h2, .contact-kicker, .contact-foot';
    var shyEls = Array.prototype.slice.call(document.querySelectorAll(SHY));
    var stars = [], boxes = [], w = 0, h = 0, rgb = '255,255,255';
    var px = -9999, py = -9999, lastY = window.scrollY, lastT = 0, boxesDirty = true;
    var pad = finePointer ? 36 : 26;
    function readColor() { var v = getComputedStyle(root).getPropertyValue('--star').trim(); if (v) rgb = v; }
    function smooth(x) { return x * x * (3 - 2 * x); }
    function init() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = finePointer ? Math.min(240, Math.round(w * h / 5200)) : Math.min(110, Math.round(w * h / 6500));
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = Math.pow(Math.random(), 1.6);
        stars.push({
          x: Math.random() * w, y: Math.random() * h, z: z,
          r: (0.45 + z * 1.15) * (Math.random() < 0.08 ? 1.6 : 1),
          m: Math.min(1, 0.3 + z * 0.6), p: Math.random() * 6.28, s: 0.4 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * (1.5 + z * 6), vy: (Math.random() - 0.5) * (1 + z * 4) - 0.5,
          ox: 0, oy: 0, a: 1
        });
      }
      readColor(); boxesDirty = true;
      frame(performance.now());
    }
    function measure() {
      boxes = [];
      for (var i = 0; i < shyEls.length; i++) {
        var r = shyEls[i].getBoundingClientRect();
        if (r.width && r.bottom > -pad && r.top < h + pad) boxes.push(r);
      }
      boxesDirty = false;
    }
    function nearText(x, y) {
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        var dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
        if (dx < pad && dy < pad && dx * dx + dy * dy < pad * pad) return true;
      }
      return false;
    }
    function frame(t) {
      var dt = lastT ? Math.min((t - lastT) / 1000, 0.05) : 0;
      lastT = t;
      if (boxesDirty) measure();
      var sy = window.scrollY, dScroll = sy - lastY; lastY = sy;
      var moving = !reduceMotion;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (moving) {
          s.x += s.vx * dt; s.y += s.vy * dt;
          if (finePointer) s.y -= dScroll * (0.08 + 0.4 * s.z);
          if (s.x < -4) s.x += w + 8; else if (s.x > w + 4) s.x -= w + 8;
          if (s.y < -4) s.y += h + 8; else if (s.y > h + 4) s.y -= h + 8;
          /* pointer push */
          var tx = 0, ty = 0, ddx = s.x - px, ddy = s.y - py, d = Math.sqrt(ddx * ddx + ddy * ddy);
          if (d < 150 && d > 0.01) {
            var f = smooth(1 - d / 150) * 64 * (0.4 + 0.6 * s.z);
            tx = ddx / d * f; ty = ddy / d * f;
          }
          var k = (tx || ty) ? 0.22 : 0.045;
          s.ox += (tx - s.ox) * k; s.oy += (ty - s.oy) * k;
        }
        var x = s.x + s.ox, y = s.y + s.oy;
        var target = nearText(x, y) ? 0 : 1;
        s.a += (target - s.a) * (target < s.a ? 0.4 : 0.035);
        if (s.a < 0.01) continue;
        var tw = reduceMotion ? 0.75 : 0.65 + 0.35 * Math.sin(t * 0.001 * s.s + s.p);
        ctx.fillStyle = 'rgba(' + rgb + ',' + (s.m * tw * s.a).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832); ctx.fill();
      }
    }
    function loop(t) { if (!document.hidden) frame(t); else lastT = 0; requestAnimationFrame(loop); }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(init, 150); });
    window.addEventListener('scroll', function () { boxesDirty = true; if (reduceMotion) frame(performance.now()); }, { passive: true });
    window.addEventListener('themechange', function () { readColor(); frame(performance.now()); });
    if (finePointer) {
      window.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
      document.addEventListener('pointerleave', function () { px = py = -9999; });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { boxesDirty = true; });
    init();
    if (!reduceMotion) requestAnimationFrame(loop);
  })();

  /* ---------- Masked heading reveal: split headings into word masks ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.mr, .sec-head'), function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    words.forEach(function (wd, i) {
      var outer = document.createElement('span'); outer.className = 'mr-w';
      var inner = document.createElement('span'); inner.textContent = wd; inner.style.setProperty('--i', i);
      outer.appendChild(inner); h.appendChild(outer);
      if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mk'), function (m, i) { m.style.setProperty('--i', i); });

  /* ---------- Scramble decode on the hero role ---------- */
  (function () {
    var el = document.querySelector('[data-scramble]');
    if (!el || reduceMotion) return;
    var final = el.textContent, n = final.length, glyphs = '<>/{}[]=+*#%&01_';
    var start = 0, dur = 900, ahead = 7;
    var done = document.createTextNode(''), noise = document.createElement('span');
    noise.className = 'sc'; noise.setAttribute('aria-hidden', 'true');
    el.setAttribute('aria-label', final);
    el.textContent = ''; el.appendChild(done); el.appendChild(noise);
    /* Starts blank: the full role never flashes before its decode */
    function rnd() { return glyphs.charAt(Math.floor(Math.random() * glyphs.length)); }
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur), shown = Math.floor(p * n), out = '';
      for (var i = shown; i < Math.min(n, shown + ahead); i++) out += final.charAt(i) === ' ' ? ' ' : rnd();
      done.nodeValue = final.slice(0, shown); noise.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else { el.textContent = final; el.removeAttribute('aria-label'); }
    }
    setTimeout(function () { requestAnimationFrame(step); }, 120);
  })();

  /* ---------- Magnetic buttons on the hero actions ---------- */
  (function () {
    if (!finePointer || reduceMotion) return;
    var btns = Array.prototype.slice.call(document.querySelectorAll('[data-magnetic] .btn'));
    var state = btns.map(function () { return { on: false, x: 0, y: 0 }; });
    var ex = 0, ey = 0, raf = 0;
    function update() {
      raf = 0;
      btns.forEach(function (b, i) {
        var st = state[i], r = b.getBoundingClientRect();
        var cx = r.left - st.x + r.width / 2, cy = r.top - st.y + r.height / 2;
        var inX = ex > cx - r.width / 2 - 20 && ex < cx + r.width / 2 + 20;
        var inY = ey > cy - r.height / 2 - 20 && ey < cy + r.height / 2 + 20;
        if (inX && inY) {
          var dx = (ex - cx) * 0.3, dy = (ey - cy) * 0.3, len = Math.sqrt(dx * dx + dy * dy);
          if (len > 10) { dx = dx / len * 10; dy = dy / len * 10; }
          st.x = dx; st.y = dy;
          if (!st.on) { st.on = true; b.classList.remove('is-mag-out'); b.classList.add('is-mag'); }
        } else if (st.on) {
          st.on = false; st.x = st.y = 0;
          b.classList.remove('is-mag'); b.classList.add('is-mag-out');
        } else return;
        b.style.setProperty('--mx', st.x.toFixed(2) + 'px');
        b.style.setProperty('--my', st.y.toFixed(2) + 'px');
      });
    }
    window.addEventListener('pointermove', function (e) { ex = e.clientX; ey = e.clientY; if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  })();

  /* ---------- Mouse spotlight: one light per card group ---------- */
  function spotlight(group, cardSel) {
    if (!group) return;
    Array.prototype.forEach.call(group.querySelectorAll(cardSel), function (c) { c.classList.add('spot-card'); });
    if (!finePointer || reduceMotion) return;
    group.classList.add('spot-group');
    var ex = 0, ey = 0, raf = 0;
    group.addEventListener('pointerenter', function () { group.classList.add('spot-on'); });
    group.addEventListener('pointerleave', function () { group.classList.remove('spot-on'); });
    group.addEventListener('pointermove', function (e) {
      ex = e.clientX; ey = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        Array.prototype.forEach.call(group.querySelectorAll(cardSel), function (c) {
          var r = c.getBoundingClientRect();
          c.style.setProperty('--x', (ex - r.left).toFixed(1) + 'px');
          c.style.setProperty('--y', (ey - r.top).toFixed(1) + 'px');
        });
      });
    });
  }
  spotlight(document.querySelector('.pgrid'), '.pcard');
  spotlight(document.querySelector('.xp-list'), '.xp-card');
  spotlight(document.querySelector('.contact-grid'), '.contact-item');

  /* ---------- Odometer number count-up ---------- */
  function odometer(el, text) {
    if (reduceMotion) { el.textContent = text; return function () {}; }
    el.textContent = '';
    el.classList.add('odo');
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.appendChild(sr);
    var col = 0;
    text.split('').forEach(function (ch) {
      if (/\d/.test(ch)) {
        var c = document.createElement('span'); c.className = 'odo-col'; c.setAttribute('aria-hidden', 'true');
        var strip = document.createElement('span'); strip.className = 'odo-strip';
        for (var k = 0; k < (col + 1) * 10; k++) { var d = document.createElement('span'); d.textContent = k % 10; strip.appendChild(d); }
        strip.style.setProperty('--n', col * 10 + Number(ch));
        strip.style.setProperty('--d', (600 + 70 * col) + 'ms');
        c.appendChild(strip); el.appendChild(c); col++;
      } else {
        var s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = ch; el.appendChild(s);
      }
    });
    var total = 600 + 70 * col;
    return function run() {
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        el.classList.add('run');
        setTimeout(function () { el.classList.add('done'); }, total + 60);
      }); });
    };
  }
  function whenSeen(el, threshold, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { o.disconnect(); fn(); } });
    }, { threshold: threshold });
    o.observe(el);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-odo]'), function (el) {
    var run = odometer(el, el.getAttribute('data-odo'));
    whenSeen(el, 0.6, run);
  });

  /* ---------- Checklist tick-in for experience duties ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.xp-pts'), function (list) {
    Array.prototype.forEach.call(list.children, function (li, i) { li.style.setProperty('--i', i); });
    whenSeen(list, 0.25, function () { list.classList.add('is-in'); });
  });

  /* ---------- Copy email with label feedback ---------- */
  (function () {
    var btn = document.getElementById('copy-email');
    if (!btn) return;
    var label = btn.querySelector('span'), timer;
    label.setAttribute('aria-live', 'polite');
    function flash(text, state) {
      clearTimeout(timer);
      label.textContent = text; btn.setAttribute('data-state', state);
      timer = setTimeout(function () { label.textContent = 'Copy'; btn.removeAttribute('data-state'); }, 1600);
    }
    function fallback() {
      var r = document.createRange(); r.selectNodeContents(document.getElementById('email-text'));
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      flash('Press Ctrl+C', 'select');
    }
    btn.addEventListener('click', function () {
      var text = document.getElementById('email-text').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { flash('Copied', 'copied'); }, fallback);
      } else fallback();
    });
  })();

  /* ---------- Project details toggle ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.pc-points li'), function (li) {
    li.style.setProperty('--i', Array.prototype.indexOf.call(li.parentNode.children, li));
  });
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

  /* ---------- GitHub repositories and language bars, loaded live ----------
     A skeleton holds the layout while loading. If GitHub cannot be reached, the section is removed. */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthYear(d) { return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  /* Language colors as GitHub (linguist) shows them */
  var LANG_COLORS = {
    'JavaScript': '#f1e05a', 'TypeScript': '#3178c6', 'Python': '#3572A5', 'Java': '#b07219', 'C++': '#f34b7d', 'C': '#555555',
    'C#': '#178600', 'CSS': '#663399', 'SCSS': '#c6538c', 'HTML': '#e34c26', 'Shell': '#89e051', 'PowerShell': '#012456',
    'Batchfile': '#C1F12E', 'Dockerfile': '#384d54', 'Makefile': '#427819', 'CMake': '#DA3434', 'Go': '#00ADD8', 'Rust': '#dea584',
    'PHP': '#4F5D95', 'Ruby': '#701516', 'Kotlin': '#A97BFF', 'Swift': '#F05138', 'Dart': '#00B4AB', 'Vue': '#41b883',
    'Jupyter Notebook': '#DA5B0B', 'EJS': '#a91e50', 'Handlebars': '#f7931e', 'Procfile': '#3B2F63', 'TSQL': '#e38c00', 'PLpgSQL': '#336790'
  };
  function langColor(n) { return LANG_COLORS[n] || '#8b949e'; }
  function pct(v) { return v >= 99.95 ? '100%' : v.toFixed(1) + '%'; }
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function octicon(d) {
    var s = document.createElementNS(SVG_NS, 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('fill', 'currentColor'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', d); s.appendChild(p); return s;
  }
  var ICON_REPO = 'M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.25.25 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z';
  var ICON_STAR = 'M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z';

  /* Sorted [name, bytes, share] list; tiny languages fold into "Other" like a readable GitHub bar */
  function breakdown(map) {
    var total = 0, list = [];
    Object.keys(map).forEach(function (k) { total += map[k]; list.push([k, map[k]]); });
    if (!total) return [];
    list.sort(function (a, b) { return b[1] - a[1]; });
    var out = [], other = 0;
    list.forEach(function (x) { var share = x[1] / total * 100; if (share < 1 && list.length > 6) other += share; else out.push([x[0], x[1], share]); });
    if (other > 0) out.push(['Other', 0, other]);
    return out;
  }
  function fillBar(bar, parts) {
    bar.textContent = '';
    var fill = el('span', 'lb-fill');
    parts.forEach(function (p) {
      var seg = el('i');
      seg.style.setProperty('--lc', p[0] === 'Other' ? '#8b949e' : langColor(p[0]));
      seg.style.setProperty('--f', p[2].toFixed(3));
      seg.title = p[0] + ' ' + pct(p[2]);
      fill.appendChild(seg);
    });
    bar.appendChild(fill);
  }

  var CACHE_KEY = 'gh-cache-v2', CACHE_MS = 6 * 3600 * 1000;
  function getJSON(url) {
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw new Error(r.status); return r.json();
    });
  }
  function loadGitHub() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return Promise.resolve(c);
    } catch (e) {}
    return getJSON('https://api.github.com/users/hjhasan93/repos?per_page=100&sort=pushed').then(function (repos) {
      if (!Array.isArray(repos)) throw new Error('bad');
      repos = repos.filter(function (r) { return !r.fork; })
        .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); })
        .map(function (r) { return { name: r.name, url: r.html_url, desc: r.description, lang: r.language, stars: r.stargazers_count, pushed: r.pushed_at }; });
      var top = repos.slice(0, 6);
      return Promise.all(top.map(function (r) {
        return getJSON('https://api.github.com/repos/hjhasan93/' + encodeURIComponent(r.name) + '/languages')
          .catch(function () { var m = {}; if (r.lang) m[r.lang] = 1; return m; });
      })).then(function (langs) {
        top.forEach(function (r, i) { r.langs = langs[i] || {}; });
        var data = { t: Date.now(), repos: repos };
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
        return data;
      });
    });
  }

  var ghBox = document.getElementById('gh');
  function ghFail() {
    document.getElementById('activity').hidden = true;
    document.getElementById('nav-activity').hidden = true;
    updateActive(); placeIndicator(false); updateScrollMasks(); drawLines();
  }
  loadGitHub().then(function (data) {
    var repos = data.repos;
    if (!repos || !repos.length) { ghFail(); return; }
    var top = repos.slice(0, 6);

    /* Repository cards, styled like GitHub's pinned repositories */
    var list = document.getElementById('repo-list');
    list.textContent = '';
    top.forEach(function (r) {
      var a = el('a', 'repo spot-card gh-fade');
      a.href = r.url; a.target = '_blank'; a.rel = 'noopener';
      var head = el('div', 'repo-top');
      head.appendChild(octicon(ICON_REPO));
      var b = el('b'); b.appendChild(el('u', '', r.name)); head.appendChild(b);
      a.appendChild(head);
      if (r.desc) a.appendChild(el('p', '', r.desc));
      var parts = breakdown(r.langs || {});
      var wrap = el('div', 'repo-bar-wrap');
      var bar = el('div', 'repo-bar');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', parts.length ? 'Languages: ' + parts.map(function (p) { return p[0] + ' ' + pct(p[2]); }).join(', ') : 'No language data');
      fillBar(bar, parts);
      wrap.appendChild(bar);
      var meta = el('div', 'repo-meta');
      if (parts.length) {
        var lead = parts[0], rl = el('span', 'rl');
        var dot = el('i', 'lang-dot'); dot.style.setProperty('--lc', langColor(lead[0]));
        rl.appendChild(dot); rl.appendChild(document.createTextNode(lead[0] + ' ' + pct(lead[2])));
        meta.appendChild(rl);
      }
      if (r.stars > 0) { var rs = el('span', 'rs'); rs.appendChild(octicon(ICON_STAR)); rs.appendChild(document.createTextNode(r.stars)); meta.appendChild(rs); }
      meta.appendChild(el('span', '', 'Updated ' + monthYear(new Date(r.pushed))));
      wrap.appendChild(meta);
      a.appendChild(wrap);
      list.appendChild(a);
    });
    spotlight(list, '.repo');

    /* Overall language bar across the repositories shown */
    var sum = {};
    top.forEach(function (r) { Object.keys(r.langs || {}).forEach(function (k) { sum[k] = (sum[k] || 0) + r.langs[k]; }); });
    var parts = breakdown(sum);
    var bar = document.getElementById('lang-bar'), legend = document.getElementById('lang-legend');
    if (parts.length) {
      fillBar(bar, parts);
      bar.setAttribute('aria-label', 'Languages: ' + parts.map(function (p) { return p[0] + ' ' + pct(p[2]); }).join(', '));
      parts.forEach(function (p, i) {
        var li = el('li'); li.style.setProperty('--i', i);
        var dot = el('i', 'lang-dot'); dot.style.setProperty('--lc', p[0] === 'Other' ? '#8b949e' : langColor(p[0]));
        li.appendChild(dot); li.appendChild(el('b', '', p[0])); li.appendChild(el('em', '', pct(p[2])));
        legend.appendChild(li);
      });
      document.getElementById('lang-scope').textContent = 'Across the ' + top.length + ' repositories below';
    } else {
      document.querySelector('.lang-box').hidden = true;
    }

    /* Stats roll in like an odometer */
    var langSet = {};
    repos.forEach(function (r) { if (r.lang) langSet[r.lang] = 1; });
    Object.keys(sum).forEach(function (k) { langSet[k] = 1; });
    var runCount = odometer(document.getElementById('gh-count'), String(repos.length));
    var runLangs = odometer(document.getElementById('gh-langs'), String(Object.keys(langSet).length));
    var last = document.getElementById('gh-last');
    last.textContent = monthYear(new Date(repos[0].pushed)); last.classList.add('gh-fade');

    ghBox.classList.remove('is-loading');
    document.querySelector('#gh-live span').textContent = 'Loaded from GitHub';
    updateActive(); placeIndicator(false); updateScrollMasks(); drawLines();
    whenSeen(ghBox, 0.25, function () { ghBox.setAttribute('data-grow', ''); runCount(); runLangs(); });
  }).catch(ghFail);
})();
