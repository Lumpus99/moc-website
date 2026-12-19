/* mert.it.com · behaviours
   The hero is a motion-vector field: one vector per macroblock, the way a
   video encoder describes movement in a P-frame. Your cursor is the moving
   object. When you are still, a slow invisible object drifts through it. */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Theme ───────────────────────────────────────────────────────── */
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() {
    var t = root.getAttribute('data-theme');
    return t ? t === 'dark' : darkQuery.matches;
  }
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      field && field.recolor();
    });
  }
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', function () { field && field.recolor(); });

  /* ── Nav: solid after the hero, tucks away while reading down ────── */
  var nav = document.getElementById('nav');
  var lastY = window.scrollY;
  var navTick = false;
  function onScrollNav() {
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 24);
    var goingDown = y > lastY + 4;
    var goingUp = y < lastY - 4;
    if (goingDown && y > window.innerHeight * 0.9) nav.classList.add('is-hidden');
    else if (goingUp || y < 80) nav.classList.remove('is-hidden');
    if (y < window.innerHeight * 0.5) {
      document.querySelectorAll('.nav-links a.is-current').forEach(function (a) { a.classList.remove('is-current'); });
    }
    lastY = y;
    navTick = false;
  }
  window.addEventListener('scroll', function () {
    if (!navTick) { navTick = true; requestAnimationFrame(onScrollNav); }
  }, { passive: true });
  onScrollNav();
  // reveal the nav whenever focus moves into it from the keyboard
  nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });

  /* current section in the nav */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = byId[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove('is-current'); });
          a.classList.add('is-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) secIO.observe(s);
    });
  }

  /* ── Scroll reveals ──────────────────────────────────────────────── */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  // stagger siblings that arrive together, capped so lists never crawl
  revealEls.forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
      return c.hasAttribute('data-reveal');
    });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--stagger', Math.min(i, 5) * 80 + 'ms');
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ── Fig. I: a moving object in an 8 × 5 macroblock grid ─────────── */
  var mvGrid = document.querySelector('.mv-grid');
  if (mvGrid) {
    var NS = 'http://www.w3.org/2000/svg';
    var cols = 8, rows = 5, s = 26, ox = (240 - cols * s) / 2, oy = (150 - rows * s) / 2;
    var frag = document.createDocumentFragment();
    var obj = document.createElementNS(NS, 'rect');
    obj.setAttribute('class', 'obj');
    obj.setAttribute('x', ox + 3 * s); obj.setAttribute('y', oy + 1 * s);
    obj.setAttribute('width', 2 * s);  obj.setAttribute('height', 2 * s);
    obj.setAttribute('rx', 3);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = ox + c * s, y = oy + r * s, cx = x + s / 2, cy = y + s / 2;
        var blk = document.createElementNS(NS, 'rect');
        blk.setAttribute('class', 'blk');
        blk.setAttribute('x', x); blk.setAttribute('y', y);
        blk.setAttribute('width', s); blk.setAttribute('height', s);
        frag.appendChild(blk);
        var hot = c >= 3 && c <= 4 && r >= 1 && r <= 2;
        // background: small, almost-still camera drift; object: strong up-right motion
        var ang = hot ? -0.42 : 0.18 * Math.sin(c * 1.3 + r * 0.7);
        var len = hot ? 15 : 3 + 2.4 * Math.abs(Math.cos(c * 0.9 - r * 1.1));
        var line = document.createElementNS(NS, 'line');
        line.setAttribute('class', 'mv' + (hot ? ' hot mv-anim' : ''));
        line.setAttribute('x1', cx); line.setAttribute('y1', cy);
        line.setAttribute('x2', cx + Math.cos(ang) * len); line.setAttribute('y2', cy + Math.sin(ang) * len);
        if (hot) line.style.animationDelay = (-(c + r) * 0.35) + 's';
        frag.appendChild(line);
        var dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('class', 'dot' + (hot ? ' hot' : ''));
        dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('r', hot ? 1.8 : 1.2);
        frag.appendChild(dot);
      }
    }
    mvGrid.appendChild(obj);   // behind the vectors; block outlines are unfilled
    mvGrid.appendChild(frag);
  }

  /* ── The field ───────────────────────────────────────────────────── */
  /* Performance notes
     · Block-centre dots never move, so CSS draws them (see .field background).
     · No allocation per frame: segments go into preallocated typed buffers.
     · Ambient flow is separable: per-column and per-row trig is computed once per
       frame, and the per-cell angle uses a sine lookup table.
     · Full frame rate only while the visitor is moving; 30 fps while idle.
       Decay and the drifting object are time-based, so both rates look the same.
     · Pixel budget caps the backing store on very large, dense screens.
     · Stops when the hero is off screen or the tab is hidden.                  */
  var field = (function () {
    var canvas = document.getElementById('field');
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    var hero = canvas.parentElement;
    var roFrame = document.getElementById('ro-frame');
    var roType = document.getElementById('ro-type');
    var roMag = document.getElementById('ro-mag');

    var TAU = Math.PI * 2;
    var LUT_N = 2048, LUT_MASK = LUT_N - 1, LUT_K = LUT_N / TAU;
    var SIN = new Float32Array(LUT_N);
    for (var q = 0; q < LUT_N; q++) SIN[q] = Math.sin(q / LUT_K);
    function lsin(a) { return SIN[((a * LUT_K) | 0) & LUT_MASK]; }      // & wraps negatives too
    function lcos(a) { return SIN[((a * LUT_K + LUT_N / 4) | 0) & LUT_MASK]; }

    var PIXEL_BUDGET = 8e6;           // device pixels in the backing store
    var IDLE_INTERVAL = 1000 / 30;    // ms between idle frames
    var ACTIVE_FOR = 1600;            // ms of full rate after the last pointer move

    var W = 0, H = 0, dpr = 1, cell = 26, cols = 0, rows = 0, n = 0;
    var mx, my;                                   // motion component per macroblock
    var colS, colC, colM_S, colM_C, rowS, rowC, rowM_S, rowM_C, ccx, ccy;
    var bufF, bufM, bufH, bufLen;                 // segment buffers: x0,y0,x1,y1(,len)
    var inkRGB = '22,20,15', accRGB = '196,68,28';
    var running = false, visible = true, raf = 0;
    var frame = 0, t0 = performance.now(), lastDraw = 0, heroTop = 0;
    var pointer = { x: 0, y: 0, last: -1e9, has: false };
    var ghost = { px: 0, py: 0, init: false };
    var roLast = '';
    var waves = [], forceIUntil = 0;              // click splashes, and the keyframe they force
    var still = false;                            // visitor turned the motion off
    try { still = localStorage.getItem('motion') === 'off'; } catch (e) {}

    function recolor() {
      var cs = getComputedStyle(root);
      inkRGB = cs.getPropertyValue('--field-ink').trim() || inkRGB;
      accRGB = cs.getPropertyValue('--field-acc').trim() || accRGB;
      if (!running) draw(performance.now(), IDLE_INTERVAL);
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      heroTop = rect.top + window.scrollY;
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (W * H * dpr * dpr > PIXEL_BUDGET) dpr = Math.max(1, Math.sqrt(PIXEL_BUDGET / (W * H)));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      cell = W < 680 ? 22 : 26;
      canvas.style.setProperty('--cell', cell + 'px');
      cols = Math.ceil(W / cell) + 1;
      rows = Math.ceil(H / cell) + 1;
      n = cols * rows;
      mx = new Float32Array(n);
      my = new Float32Array(n);
      bufF = new Float32Array(n * 4);
      bufM = new Float32Array(n * 4);
      bufH = new Float32Array(n * 5);
      bufLen = [0, 0, 0];
      colS = new Float32Array(cols); colC = new Float32Array(cols);
      colM_S = new Float32Array(cols); colM_C = new Float32Array(cols);
      rowS = new Float32Array(rows); rowC = new Float32Array(rows);
      rowM_S = new Float32Array(rows); rowM_C = new Float32Array(rows);
      ccx = new Float32Array(cols); ccy = new Float32Array(rows);
      for (var i = 0; i < cols; i++) {
        var cx = i * cell + cell / 2;
        ccx[i] = cx;
        colS[i] = Math.sin(cx * 0.0042); colC[i] = Math.cos(cx * 0.0042);
        colM_S[i] = Math.sin(cx * 0.009); colM_C[i] = Math.cos(cx * 0.009);
      }
      for (var j = 0; j < rows; j++) {
        var cy = j * cell + cell / 2;
        ccy[j] = cy;
        rowS[j] = Math.sin(cy * 0.0057); rowC[j] = Math.cos(cy * 0.0057);
        rowM_S[j] = Math.sin(-cy * 0.006); rowM_C[j] = Math.cos(-cy * 0.006);
      }
      if (!running) draw(performance.now(), IDLE_INTERVAL);
    }

    // a moving object pushes the vectors of the blocks it covers
    function inject(x, y, dx, dy, strength, radius) {
      var sp = Math.sqrt(dx * dx + dy * dy);
      if (sp < 0.05) return;
      if (sp > 60) { dx *= 60 / sp; dy *= 60 / sp; }
      var inv = 1 / (2 * (radius * 0.5) * (radius * 0.5));
      var c0 = Math.max(0, Math.floor((x - radius) / cell)), c1 = Math.min(cols - 1, Math.ceil((x + radius) / cell));
      var r0 = Math.max(0, Math.floor((y - radius) / cell)), r1 = Math.min(rows - 1, Math.ceil((y + radius) / cell));
      for (var j = r0; j <= r1; j++) {
        var ddy = ccy[j] - y, ddy2 = ddy * ddy;
        for (var i = c0; i <= c1; i++) {
          var ddx = ccx[i] - x;
          var w = Math.exp(-(ddx * ddx + ddy2) * inv) * strength;
          if (w < 0.01) continue;
          var k = j * cols + i;
          mx[k] += (dx - mx[k]) * w;
          my[k] += (dy - my[k]) * w;
        }
      }
    }

    function onPointer(e) {
      if (still) return;
      var x = e.clientX, y = e.clientY + window.scrollY - heroTop;   // hero spans the full width
      if (y < 0 || y > H) { pointer.has = false; return; }
      if (pointer.has) inject(x, y, x - pointer.x, y - pointer.y, 0.55, cell * 4.2);
      pointer.x = x; pointer.y = y; pointer.has = true;
      pointer.last = performance.now();
      if (!running) start();
    }

    function draw(now, dt) {
      var t = (now - t0) / 1000;
      var step = dt / (1000 / 60);                 // 1 at 60 fps, 2 at 30 fps
      var decay = Math.pow(0.955, step);

      if (waves.length) splash(now, step);

      // invisible drifting object while the visitor is still
      if (!reduceMotion && !still) {
        var gx = W * (0.62 + 0.27 * Math.sin(t * 0.21)), gy = H * (0.5 + 0.3 * Math.sin(t * 0.33 + 1.1));
        if (ghost.init && now - pointer.last > 2600) {
          inject(gx, gy, (gx - ghost.px) * 2.2 / step, (gy - ghost.py) * 2.2 / step, 0.22, cell * 4.6);
        }
        ghost.px = gx; ghost.py = gy; ghost.init = true;
      }

      // separable ambient flow: a = sin(cx·k1 + t·.35)·1.3 + cos(cy·k2 − t·.27)·1.1
      var sA = Math.sin(t * 0.35), cA = Math.cos(t * 0.35);
      var sB = Math.sin(t * 0.27), cB = Math.cos(t * 0.27);
      var sM = Math.sin(t * 0.5),  cM = Math.cos(t * 0.5);

      var nf = 0, nm = 0, nh = 0, sum = 0;
      var maxLen = cell * 1.45;
      for (var j = 0; j < rows; j++) {
        var cy = ccy[j];
        var rowTerm = (rowC[j] * cB + rowS[j] * sB) * 1.1;          // cos(cy·k2 − t·.27)
        var rMs = rowM_S[j], rMc = rowM_C[j];
        var base = j * cols;
        for (var i = 0; i < cols; i++) {
          var k = base + i;
          var cx = ccx[i];
          var a = (colS[i] * cA + colC[i] * sA) * 1.3 + rowTerm;    // sin(cx·k1 + t·.35)
          var sAm = colM_S[i] * cM + colM_C[i] * sM;                  // sin(cx·k3 + t·.5)
          var cAm = colM_C[i] * cM - colM_S[i] * sM;                  // cos(cx·k3 + t·.5)
          var m = 2.5 + 1.5 * (sAm * rMc + cAm * rMs);
          var mk = mx[k], nk = my[k];
          var vx = lcos(a) * m + mk * 1.25;
          var vy = lsin(a) * m + nk * 1.25;
          mx[k] = mk * decay; my[k] = nk * decay;
          vx = Math.round(vx * 4) * 0.25; vy = Math.round(vy * 4) * 0.25;   // quarter-pel, as in H.264
          var len = Math.sqrt(vx * vx + vy * vy);
          sum += len;
          if (len > maxLen) { var s = maxLen / len; vx *= s; vy *= s; len = maxLen; }
          if (len > 10) {
            bufH[nh++] = cx; bufH[nh++] = cy; bufH[nh++] = cx + vx; bufH[nh++] = cy + vy; bufH[nh++] = len;
          } else if (len > 3.6) {
            bufM[nm++] = cx; bufM[nm++] = cy; bufM[nm++] = cx + vx; bufM[nm++] = cy + vy;
          } else {
            bufF[nf++] = cx; bufF[nf++] = cy; bufF[nf++] = cx + vx; bufF[nf++] = cy + vy;
          }
        }
      }

      ctx.clearRect(0, 0, W, H);
      strokeLines(bufF, nf, 'rgba(' + inkRGB + ',0.24)', 1);
      fillDarts(bufM, nm, 4, 'rgba(' + inkRGB + ',0.5)', 3.6, 1.9, 0.75);
      fillDarts(bufH, nh, 5, 'rgba(' + accRGB + ',0.92)', 6.5, 3.4, 1.25);

      // readout: a GOP of 48 frames, I then P (counted in 60 fps frames)
      frame += step;
      if (roFrame) {
        var f = frame | 0, gop = f % 48;
        var txt = 'FRAME ' + String(f % 10000).padStart(4, '0');
        var cut = now < forceIUntil;
        if (txt !== roLast && (f % 4 === 0 || gop < 3 || cut)) {
          roLast = txt;
          roFrame.textContent = txt;
          var isI = gop < 3 || cut;
          roType.textContent = isI ? 'I' : 'P';
          roType.classList.toggle('is-i', isI);
          roMag.textContent = '|MV| ' + (sum / n).toFixed(2) + ' PX';
        }
      }
    }

    // click: a ring of motion spreads out from the point, like a shockwave through the macroblocks
    var WAVE_LIFE = 1.15, WAVE_SPEED = 640;
    function splash(now, step) {
      for (var w = waves.length - 1; w >= 0; w--) {
        var wv = waves[w], age = (now - wv.t0) / 1000;
        if (age > WAVE_LIFE) { waves.splice(w, 1); continue; }
        var r = age * WAVE_SPEED, fade = 1 - age / WAVE_LIFE;
        var amp = 15 * fade * fade * 0.28 * step;
        var band = cell * 1.3, inv = 1 / (2 * band * band), reach = r + band * 2.5;
        var c0 = Math.max(0, Math.floor((wv.x - reach) / cell)), c1 = Math.min(cols - 1, Math.ceil((wv.x + reach) / cell));
        var r0 = Math.max(0, Math.floor((wv.y - reach) / cell)), r1 = Math.min(rows - 1, Math.ceil((wv.y + reach) / cell));
        for (var jj = r0; jj <= r1; jj++) {
          var dy = ccy[jj] - wv.y;
          for (var ii = c0; ii <= c1; ii++) {
            var dx = ccx[ii] - wv.x, d = Math.sqrt(dx * dx + dy * dy), off = d - r;
            if (d < 1 || off > band * 2.5 || off < -band * 2.5) continue;
            var g = Math.exp(-off * off * inv) * amp / d;
            var k = jj * cols + ii;
            mx[k] += dx * g; my[k] += dy * g;
          }
        }
      }
    }
    function onSplash(e) {
      if (reduceMotion || still || e.button !== 0) return;
      if (e.target.closest && e.target.closest('a, button, input, select, textarea, label, .buddy')) return;
      var x = e.clientX, y = e.clientY + window.scrollY - heroTop;
      if (y < 0 || y > H) return;
      var now = performance.now();
      waves.push({ x: x, y: y, t0: now });
      if (waves.length > 5) waves.shift();
      forceIUntil = now + 260;                    // a cut: the encoder starts a new GOP with a keyframe
      frame = 0;
      if (!running) start();
    }

    function strokeLines(b, len, color, width) {
      if (!len) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (var p = 0; p < len; p += 4) { ctx.moveTo(b[p], b[p + 1]); ctx.lineTo(b[p + 2], b[p + 3]); }
      ctx.stroke();
    }
    // Arrows as darts: the shaft grows from a point at the tail, then a swept-back head.
    // Constant-width strokes at smoothly varying angles read as hair; tapered darts read as directions.
    function fillDarts(b, len, stride, color, headL, headW, neckW) {
      if (!len) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (var p = 0; p < len; p += stride) {
        var x0 = b[p], y0 = b[p + 1], x1 = b[p + 2], y1 = b[p + 3];
        var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy);
        if (l < 0.5) continue;
        var ux = dx / l, uy = dy / l, px = -uy, py = ux;
        var hl = Math.min(headL, l * 0.5), hw = Math.min(headW, hl * 0.62), nw = Math.min(neckW, hw * 0.45);
        var bx = x1 - ux * hl, by = y1 - uy * hl;                 // back corners of the head
        var nx = x1 - ux * hl * 0.6, ny = y1 - uy * hl * 0.6;     // notch, where the shaft meets the head
        ctx.moveTo(x0, y0);
        ctx.lineTo(nx + px * nw, ny + py * nw);
        ctx.lineTo(bx + px * hw, by + py * hw);
        ctx.lineTo(x1, y1);
        ctx.lineTo(bx - px * hw, by - py * hw);
        ctx.lineTo(nx - px * nw, ny - py * nw);
        ctx.closePath();
      }
      ctx.fill();
    }
    function strokeHeads(b, len, color, width) {
      if (!len) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (var p = 0; p < len; p += 5) {
        var x0 = b[p], y0 = b[p + 1], x1 = b[p + 2], y1 = b[p + 3];
        var dx = x1 - x0, dy = y1 - y0, l = b[p + 4];
        var h = Math.min(5, l * 0.32) / l;                // arrowhead, rotated ±0.5 rad
        var ux = -dx * h, uy = -dy * h;                   // unit back-vector × head length
        var c = 0.8776, s = 0.4794;                       // cos 0.5, sin 0.5
        ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        ctx.lineTo(x1 + ux * c - uy * s, y1 + ux * s + uy * c);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + ux * c + uy * s, y1 - ux * s + uy * c);
      }
      ctx.stroke();
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      var active = now - pointer.last < ACTIVE_FOR;
      var since = now - lastDraw;
      if (!active && since < IDLE_INTERVAL - 4) return;          // idle: 30 fps
      draw(now, Math.min(since, 50));
      lastDraw = now;
    }
    function start() {
      if (running || !visible || document.hidden) return;
      if (reduceMotion || still) { draw(performance.now(), IDLE_INTERVAL); return; }
      running = true;
      lastDraw = performance.now() - IDLE_INTERVAL;
      raf = requestAnimationFrame(loop);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }

    // on/off switch for the whole effect (field, cursor trail, click ripple); remembered per browser
    var toggle = document.getElementById('motion-toggle');
    function paintToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-checked', String(!still));
    }
    if (toggle && !reduceMotion) {
      toggle.hidden = false;
      paintToggle();
      toggle.addEventListener('click', function () {
        still = !still;
        try { localStorage.setItem('motion', still ? 'off' : 'on'); } catch (e) {}
        paintToggle();
        if (still) {
          stop();
          mx.fill(0); my.fill(0); waves.length = 0;
          draw(performance.now(), IDLE_INTERVAL);           // settle into a calm, static frame
        } else {
          start();
        }
      });
    }

    recolor();
    resize();
    canvas.classList.add('is-on');

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('pointerdown', onSplash, { passive: true });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        visible = e.isIntersecting && e.intersectionRatio > 0.04;
        visible ? start() : stop();
      }, { threshold: [0, 0.05] }).observe(hero);
    }
    start();

    return { recolor: recolor };
  })();

  /* ── Publication filters ─────────────────────────────────────────── */
  var state = { kind: 'all', topic: 'all' };
  var pubs = Array.prototype.slice.call(document.querySelectorAll('.pub'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('[data-year]'));
  var empty = document.getElementById('pub-empty');

  function applyFilters() {
    var shown = 0;
    pubs.forEach(function (p) {
      var okKind = state.kind === 'all' || p.getAttribute('data-kind') === state.kind;
      var topics = (p.getAttribute('data-topic') || '').split(/\s+/);
      var okTopic = state.topic === 'all' || topics.indexOf(state.topic) !== -1;
      var on = okKind && okTopic;
      p.classList.toggle('is-out', !on);
      if (on) { shown++; p.classList.add('is-in'); }
    });
    groups.forEach(function (g) {
      g.classList.toggle('is-empty', !g.querySelector('.pub:not(.is-out)'));
    });
    if (empty) empty.hidden = shown !== 0;
  }

  document.querySelectorAll('.chip').forEach(function (chip) {
    var dim = chip.hasAttribute('data-kind') ? 'kind' : 'topic';
    chip.setAttribute('aria-pressed', chip.classList.contains('is-on') ? 'true' : 'false');
    chip.addEventListener('click', function () {
      state[dim] = chip.getAttribute('data-' + dim);
      chip.parentElement.querySelectorAll('.chip').forEach(function (c) {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      applyFilters();
    });
  });

  /* ── BibTeX ──────────────────────────────────────────────────────── */
  var A = {
    mert: 'Cakiroglu, Mert Onur', dal: 'Dalkilic, Mehmet M.', kur: 'Kurban, Hasan',
    bux: 'Buxton, Elham', alt: 'Altun, Idil Bilge'
  };
  function arx(key, title, authors, id, year) {
    return '@article{' + key + ',\n  title   = {' + title + '},\n  author  = {' + authors.join(' and ') +
      '},\n  journal = {arXiv preprint arXiv:' + id + '},\n  year    = {' + year + '}\n}';
  }
  var BIB = {
    oracle: '@inproceedings{cakiroglu2027oracle,\n  title     = {Oracle Gaps in Reliability Coverage: Sampling Noise or Policy Specialization?},\n  author    = {' +
      [A.mert, A.dal, A.kur].join(' and ') + '},\n  booktitle = {International Conference on Learning Representations (ICLR)},\n  year      = {2027}\n}',
    streamdet: '@inproceedings{cakiroglu2027detect,\n  title     = {Detect Early, Escalate Rarely: Anytime Detection of AI-Generated Video from the Compressed Bitstream},\n  author    = {' +
      [A.mert, A.dal, A.kur].join(' and ') + '},\n  booktitle = {Proceedings of the AAAI Conference on Artificial Intelligence},\n  year      = {2027}\n}',
    phantom: arx('cakiroglu2026phantom', 'Phantom Robustness: Gradient Evaluations Give False Assurance for Motion-Vector Detectors of AI-Generated Video', [A.mert, A.bux, A.dal, A.kur], '2612.06432', 2026),
    civic: arx('cakiroglu2026civicbench', 'CivicBench: Robust Detection of AI-Generated Political Video', [A.mert, A.bux, A.dal, A.kur], '2611.29766', 2026),
    alias: arx('cakiroglu2026aliases', 'Certified Interface Aliases: Exact Collisions in Vision-Language Preprocessing, and When They Exist', [A.mert, A.bux, A.dal, A.kur], '2609.33003', 2026),
    retrieval: arx('cakiroglu2026retrieval', 'When Does Retrieval Help Time-Series Forecasting?', [A.mert, A.bux, A.dal, A.kur], '2609.20193', 2026),
    spectrum: arx('cakiroglu2026spectrum', 'The Spectrum Is Not Enough: When Context Helps Time-Series Forecasting', [A.mert, A.dal, A.kur], '2607.13006', 2026),
    corpus: arx('cakiroglu2026corpus', 'Where the Real Clips Came From: Corpus Identity in AI-Generated Video Detection', [A.mert, 'Lu, Zhihe', A.dal, A.kur], '2606.31004', 2026),
    lgq: arx('altun2026lgq', 'LGQ: Learnable Geometric Quantization for Image Tokenization', [A.alt, A.mert, A.bux, A.dal, A.kur], '2602.16086', 2026),
    temporal: arx('cakiroglu2025temporal', 'Temporal Realism Evaluation of Generated Videos Using Compressed-Domain Motion Vectors', [A.mert, A.alt, 'Lu, Zhihe', A.dal, A.kur], '2511.13897', 2025),
    oajpe: '@article{cakiroglu2025legendre,\n  title   = {An Extended Frequency-Improved Legendre Memory Model for Enhanced Long-Term Electricity Load Forecasting},\n  author  = {' +
      [A.mert, A.alt, 'Fahim, Shahriar Rahman', A.kur, A.dal, 'Atat, Rachad', 'Takiddin, Abdulrahman', 'Serpedin, Erchin'].join(' and ') +
      '},\n  journal = {IEEE Open Access Journal of Power and Energy},\n  volume  = {12},\n  pages   = {691--701},\n  year    = {2025},\n  doi     = {10.1109/OAJPE.2025.3615513}\n}',
    dragon: '@inproceedings{cakiroglu2025multivariate,\n  title     = {Multivariate de Bruijn Graphs: A Symbolic Graph Framework for Time Series Forecasting},\n  author    = {' +
      [A.mert, A.alt, A.dal, A.bux, A.kur].join(' and ') + '},\n  booktitle = {ICML 2025 Workshop on Foundation Models for Structured Data},\n  year      = {2025}\n}',
    access: '@article{cakiroglu2025timesnet,\n  title   = {A Novel Discrete Time Series Representation with De Bruijn Graphs for Enhanced Forecasting Using TimesNet},\n  author  = {' +
      [A.mert, A.kur, A.bux, A.dal].join(' and ') + '},\n  journal = {IEEE Access},\n  volume  = {13},\n  pages   = {123182--123198},\n  year    = {2025},\n  doi     = {10.1109/ACCESS.2025.3588507}\n}',
    isscs: '@inproceedings{cakiroglu2025debruijn,\n  title     = {De Bruijn Graph-Enhanced Time Series Models for Electricity Load Forecasting},\n  author    = {' +
      [A.mert, A.alt, 'Fahim, Shahriar Rahman', A.kur, A.dal, 'Atat, Rachad', 'Takiddin, Abdulrahman', 'Serpedin, Erchin', 'Qaraqe, Khalid'].join(' and ') +
      '},\n  booktitle = {International Symposium on Signals, Circuits and Systems (ISSCS)},\n  pages     = {1--4},\n  year      = {2025},\n  doi       = {10.1109/ISSCS66034.2025.11105646}\n}',
    scirep: '@article{cakiroglu2024reinforcement,\n  title   = {A Reinforcement Learning Approach to Effective Forecasting of Pediatric Hypoglycemia in Diabetes I Patients Using an Extended de Bruijn Graph},\n  author  = {' +
      [A.mert, A.kur, 'Aljihmani, Lilia', 'Qaraqe, Khalid', 'Petrovski, Goran', A.dal].join(' and ') +
      '},\n  journal = {Scientific Reports},\n  volume  = {14},\n  pages   = {31251},\n  year    = {2024},\n  doi     = {10.1038/s41598-024-82649-4}\n}',
    mlst: '@article{cakiroglu2024extended,\n  title   = {An Extended de Bruijn Graph for Feature Engineering Over Biological Sequential Data},\n  author  = {' +
      [A.mert, A.kur, 'Sharma, Parichit', 'Kulekci, M. Oguzhan', 'Buxton, Elham Khorasani', 'Raeeszadeh-Sarmazdeh, Maryam', A.dal].join(' and ') +
      '},\n  journal = {Machine Learning: Science and Technology},\n  volume  = {5},\n  number  = {3},\n  pages   = {035020},\n  year    = {2024},\n  doi     = {10.1088/2632-2153/ad5fde}\n}',
    dsaa: '@inproceedings{cakiroglu2024novel,\n  title     = {A Novel Discrete Time Series Representation with De Bruijn Graphs for Enhanced Forecasting Using TimesNet (Extended Abstract)},\n  author    = {' +
      [A.mert, A.kur, 'Buxton, Elham Khorasani', A.dal].join(' and ') +
      '},\n  booktitle = {IEEE International Conference on Data Science and Advanced Analytics (DSAA)},\n  pages     = {1--3},\n  year      = {2024},\n  doi       = {10.1109/DSAA61799.2024.10722826}\n}'
  };

  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 1800);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  // last resort: show the entry, selected, so it can be copied by hand
  var dlg = document.getElementById('bib-dialog');
  function showBib(text) {
    if (!dlg || !dlg.showModal) { window.prompt('BibTeX', text); return; }
    var pre = dlg.querySelector('pre');
    pre.textContent = text;
    dlg.showModal();
    var range = document.createRange(); range.selectNodeContents(pre);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
  }
  if (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
  document.querySelectorAll('.bib').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = BIB[btn.getAttribute('data-bib')];
      if (!text) return;
      copy(text).then(function () {
        btn.classList.add('is-copied');
        btn.textContent = 'Copied';
        showToast('BibTeX copied to clipboard');
        setTimeout(function () { btn.classList.remove('is-copied'); btn.textContent = 'BibTeX'; }, 1600);
      }, function () { showBib(text); });
    });
  });

  /* ── Off the clock: click the guitarist and it follows your cursor ── */
  (function () {
    var pet = document.getElementById('buddy');
    if (!pet) return;
    var home = pet.parentElement;
    var SIZE = 76, NEAR = 62, MAX_STEP = 16;
    var on = false, raf = 0, x = 0, y = 0, cx = -1, cy = -1, face = 1, walking = false, told = false;

    function place() {
      var xf = 'translate3d(' + (x - SIZE / 2).toFixed(1) + 'px,' + (y - SIZE / 2).toFixed(1) + 'px,0)';
      pet.style.setProperty('--pet-xf', xf);
      pet.style.transform = xf;
      if (bubble.classList.contains('is-on')) placeBubble();
    }
    function setWalking(w) {
      if (w === walking) return;
      walking = w;
      pet.classList.toggle('is-walking', w);
    }
    function tick() {
      raf = 0;
      if (!on || cx < 0) return;
      var dx = cx - x, dy = cy - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= NEAR) { setWalking(false); checkZone(); return; }          // close enough: sit and play
      var step = reduceMotion ? d - NEAR : Math.min(MAX_STEP, (d - NEAR) * 0.12 + 1.2);
      x += dx / d * step; y += dy / d * step;
      if (Math.abs(dx) > 4) {
        var f = dx < 0 ? -1 : 1;
        if (f !== face) { face = f; pet.style.setProperty('--face', face); }
      }
      x = Math.min(innerWidth - SIZE / 2, Math.max(SIZE / 2, x));
      y = Math.min(innerHeight - SIZE / 2, Math.max(SIZE / 2, y));
      place();
      setWalking(!reduceMotion);
      checkZone();
      raf = requestAnimationFrame(tick);
    }
    function wake() { if (on && !raf) raf = requestAnimationFrame(tick); }
    function onMove(e) { cx = e.clientX; cy = e.clientY; wake(); }

    /* speech bubble. He is a pocket-sized parody of me, so he talks as me.
       Lines stay general on purpose: no counts, venues or dates to keep in sync. */
    var SECTIONS = {
      top: ['Move around. The field is encoding you.', 'Every arrow is a motion vector. Wave hi.'],
      about: ['This part is about me. The serious me.', 'Same guy. Fewer sunglasses.'],
      news: ['Latest news. I keep it short.', 'Good news gets a guitar solo.'],
      research: ['The research. This is where I get serious.', 'Motion vectors are basically guitar tabs for video.'],
      publications: ['My papers. I\u2019ve read all of them, I promise.', 'Try the filters. They\u2019re snappy.'],
      teaching: ['Teaching and the rest of the record.', 'I teach too. Fewer solos than you\u2019d think.'],
      contact: ['Say hi. I answer email faster than I tune.', 'Collaborations welcome. Bring snacks.']
    };
    var SPOTS = [                                       // specific things he reacts to
      ['.hero-name', ['Yep, that\u2019s me. The sunglasses edition.', 'Long name. Longer riffs.']],
      ['.wordmark', ['Back to the top? I know a shortcut.']],
      ['.nav-links a[href="#about"]', ['About me. Spoiler: I play guitar.']],
      ['.nav-links a[href="#news"]', ['What I\u2019ve been up to lately.']],
      ['.nav-links a[href="#research"]', ['The serious stuff lives there.']],
      ['.nav-links a[href="#publications"]', ['My paper trail.']],
      ['.nav-links a[href="#teaching"]', ['Where I explain things slowly.']],
      ['#theme-toggle', ['Dark mode suits the shades.', 'Light mode? Bold. I respect it.']],
      ['a[href="MertResume.pdf"]', ['My CV. The formal version of me.', 'Same me, in serif and no sunglasses.']],
      ['.btn-solid', ['Yes. Go see the work.']],
      ['a[href^="mailto:"]', ['Email me. I reply between riffs.']],
      ['a[href*="scholar.google"]', ['Citations live there. I check them more than I admit.']],
      ['a[href*="github.com"]', ['My code. The commit messages are mostly honest.']],
      ['a[href*="orcid.org"]', ['ORCID: proof I\u2019m one specific person.']],
      ['a[href*="linkedin.com"]', ['LinkedIn. I\u2019m more professional there.']],
      ['.cap-text', ['That field is reading your cursor right now.']],
      ['.card-now', ['What\u2019s on my mind lately. Rarely a guitar solo.', 'I think about this in the shower too.']],
      ['.thread-fig', ['Figures drawn in code. No pixels were harmed.']],
      ['.chips', ['Filter away. I won\u2019t judge.']],
      ['.bib', ['Cite me and I\u2019ll play you a thank-you riff.']],
      ['.buddy-home', ['Home sweet home. Click me to go back.']]
    ];
    var zones = ['top', 'about', 'news', 'research', 'publications', 'teaching'].map(function (id) {
      return { id: id, el: document.getElementById(id) };
    }).filter(function (z) { return z.el; });
    var foot = document.querySelector('.footer');
    if (foot) zones.push({ id: 'contact', el: foot });
    var spots = [];
    SPOTS.forEach(function (s, i) {
      document.querySelectorAll(s[0]).forEach(function (el) { spots.push({ id: 's' + i, el: el, lines: s[1] }); });
    });
    var bubble = document.createElement('div');
    bubble.className = 'buddy-bubble';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    document.body.appendChild(bubble);
    var zone = null, pending = null, pendingTimer = 0, hideTimer = 0, said = {};

    function placeBubble() {
      var ax = x, top = y - SIZE / 2 - 4, bottom = y + SIZE / 2 + 4;
      if (!on) {                                            // at home: anchor to his spot on the page
        var hr = pet.getBoundingClientRect();
        ax = hr.left + hr.width / 2; top = hr.top - 2; bottom = hr.bottom + 2;
      }
      var w = bubble.offsetWidth, h = bubble.offsetHeight;
      var below = top - h < 10;                             // no room above (top of the screen): flip under him
      bubble.classList.toggle('is-below', below);
      var left = Math.min(innerWidth - 10 - w / 2, Math.max(10 + w / 2, ax));
      bubble.style.transform = 'translate3d(' + (left - w / 2).toFixed(1) + 'px,' +
        (below ? bottom : top - h).toFixed(1) + 'px,0)';
      bubble.style.setProperty('--tail', (ax - left + w / 2).toFixed(1) + 'px');
    }
    function say(msg, ms) {
      bubble.textContent = msg;
      bubble.classList.add('is-on');
      placeBubble();
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { bubble.classList.remove('is-on'); }, ms || 3200);
    }
    function hush() { clearTimeout(hideTimer); clearTimeout(pendingTimer); bubble.classList.remove('is-on'); }
    var lastSection = null;
    function lookAround() {
      // something specific: whatever you point at while he is right beside you
      var best = null, bestArea = Infinity, PAD = 6;
      var near = cx >= 0 && Math.abs(cx - x) < NEAR + 30 && Math.abs(cy - y) < NEAR + 30;
      for (var i = 0; near && i < spots.length; i++) {
        var r = spots[i].el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (cx < r.left - PAD || cx > r.right + PAD || cy < r.top - PAD || cy > r.bottom + PAD) continue;
        var area = r.width * r.height;
        if (area < bestArea) { bestArea = area; best = spots[i]; }
      }
      if (best) return { key: best.id, lines: best.lines };
      for (var k = 0; k < zones.length; k++) {              // otherwise, which section?
        var z = zones[k].el.getBoundingClientRect();
        if (y >= z.top && y < z.bottom) return { key: zones[k].id, lines: SECTIONS[zones[k].id], section: true };
      }
      return null;
    }
    function checkZone() {
      if (!on) return;
      var spot = lookAround();
      var key = spot ? spot.key : null;
      if (key === zone || (pending && key === pending.key)) return;
      pending = spot;
      clearTimeout(pendingTimer);
      if (!spot) { zone = null; return; }
      pendingTimer = setTimeout(function () {             // only speak if he lingers a moment
        var s = pending; pending = null;
        zone = s.key;
        if (s.section) {                                    // no repeat when stepping back from a spot
          if (s.key === lastSection) return;
          lastSection = s.key;
        }
        var n = said[s.key] || 0;
        said[s.key] = n + 1;
        say(s.lines[n % s.lines.length]);
      }, 450);
    }
    var scrollTick = 0;
    function onScroll() {
      if (scrollTick) return;
      scrollTick = requestAnimationFrame(function () {
        scrollTick = 0;
        if (on) checkZone();
        else if (bubble.classList.contains('is-on')) placeBubble();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    /* before he is adopted: a nudge when you hover him, and once when About comes into view */
    var TEASE = [
      'Psst. Click me and I\u2019ll follow you around.',
      'Take me on tour. One click.',
      'I know every section of this page. And a few riffs.',
      'Mini Mert, at your service. Click to adopt.'
    ];
    var teased = 0;
    function tease() {
      if (on) return;
      say(TEASE[teased++ % TEASE.length], 2600);
    }
    pet.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') tease(); });
    pet.addEventListener('focus', tease);
    pet.addEventListener('pointerleave', function () { if (!on) hush(); });
    pet.addEventListener('blur', function () { if (!on) hush(); });
    if ('IntersectionObserver' in window) {
      var invited = false, inviteTimer = 0;
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          clearTimeout(inviteTimer);
          if (!e.isIntersecting || invited || on) return;
          inviteTimer = setTimeout(function () {
            if (on || invited) return;
            invited = true;
            say(TEASE[0], 3200);
            teased = 1;
          }, 1400);
        });
      }, { threshold: 0.9 }).observe(home);
    }

    function adopt() {
      var r = pet.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
      home.classList.add('is-empty');
      document.body.appendChild(pet);                       // escape transformed ancestors
      pet.classList.add('is-pet');
      pet.setAttribute('aria-pressed', 'true');
      on = true;
      place();
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onMove, { passive: true });
      window.addEventListener('resize', wake);
      zone = 's' + (SPOTS.length - 1); pending = null; lastSection = 'about';
      say(told ? 'Back on tour.' : 'Hi, I\u2019m mini Mert. Lead the way, and click me again to send me home.', told ? 1800 : 3800);
      told = true;
    }
    function sendHome() {
      on = false;
      cancelAnimationFrame(raf); raf = 0;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('resize', wake);
      hush();
      var from = pet.getBoundingClientRect();
      setWalking(false);
      pet.classList.remove('is-pet');
      pet.style.transform = '';
      pet.style.removeProperty('--face'); face = 1;
      home.appendChild(pet);
      home.classList.remove('is-empty');
      pet.setAttribute('aria-pressed', 'false');
      if (reduceMotion) return;
      var to = pet.getBoundingClientRect();                  // FLIP back into place
      pet.style.transition = 'none';
      pet.style.transform = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px)';
      pet.getBoundingClientRect();
      pet.style.transition = 'transform 0.7s var(--spring-snappy)';
      pet.style.transform = '';
      setTimeout(function () { pet.style.transition = ''; }, 750);
    }

    pet.addEventListener('click', function () { on ? sendHome() : adopt(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on) sendHome(); });
  })();
})();
