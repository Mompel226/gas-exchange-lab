/* ============================================================
   w-kit.js — what this lab's step animations share (the Circulation Lab's w-defence.js helpers, 3 Nov 2026).

   frameOf   fits a model window into the svg with a margin each side for the names, at a readable size
   fitType   the font and the margins, so names stay about 13 px on any screen
   timeline  each step lasts its motion (1.6 times faster than written), then a short beat: the step bar's bands are
             those times; a single step stops at its motion's end, Play all runs straight through
   drawLabels  the names in both margins on ruled level lines (CircLearn.labels), each ending ON its part
   shell / mount  the widget's head, step bar, drawing and step list; on a wide screen the drawing stands in the
             picture's column and the steps stay beside it (memory animations-beside-their-buttons)
   Every frame is a pure function of the time t, and box.__seek(t) draws any moment (memory headless-raf-animations).
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn;
  if (!L || !L.stepper || !L.labels) return;
  var h = L.h;
  var NS = 'http://www.w3.org/2000/svg';
  function n1(v) { return Math.round(v * 10) / 10; }
  function seg(t, a, b) { return t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); }
  function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function clamp01(k) { return k < 0 ? 0 : k > 1 ? 1 : k; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function len(x, y) { return Math.sqrt(x * x + y * y); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
  function fitType(D, bw, cL, cR, mL0, mR0, px) {
    var f = px * (bw + mL0 + mR0) / D, mL = mL0, mR = mR0;
    /* each margin also holds the 10 px (.71 of the font) every name keeps from the picture's edge (tools/edge-names.mjs, 9 Dec 2026) */
    for (var i = 0; i < 10; i++) { mL = Math.max(mL0, cL * .55 * f + 20 + f * 10 / 14); mR = Math.max(mR0, cR * .55 * f + 20 + f * 10 / 14); f = px * (bw + mL + mR) / D; }
    return { f: f, mL: mL, mR: mR };
  }

  /* The time of each step (the Inheritance Lab's WKit.timeline, 8 Nov 2026). Each animation is written in its own time
     (the model's, M); a step's motion runs PACE times faster than written (Daniel, 4 Nov 2026: "very slow"; P: one pace,
     or one for each step). R[i] is when step i starts on the reader's clock, and each step lasts exactly what Play all
     gives it: its motion, then a short beat (.35 s) so the eye sees the step change (Daniel, 4 Nov 2026: "the whole
     animation should flow"). So each band of the step bar is as wide as the time spent on its step (Daniel, 8 Nov 2026:
     "make sure that the size of the band indicates the time that it's there"); until then a step also held a reading
     time for its caption, 1 s for every 3.2 words, that only a single step played, standing still, and that made a
     long caption's band up to 3.4 times its step (the first meeting's step 1: 18.1 s for 5.35 s). A single step (Play,
     Next step) stops at the end of its motion, its band full, and waits there for the reader, as long as they like
     (memory animations-wait-for-the-reader; 8 Nov 2026: "It should be completely to the end … and then I press next
     step"); Play all goes straight on, through the beat.
     MOTION[title] (written by tools/motion.mjs --write, which checks it): how long each step's picture really moves, in
     the model's seconds. In some steps the drawing stops before the step's own time is up (the vaccination's step 4 stood
     still for 2 s): a single step stops 0.15 model seconds after its drawing's last change, its band full, and Next step
     comes at once (Daniel, 6 Nov 2026: "allow you to read things, but they don't make you wait there for ages"; 8 Nov
     2026: "Yes, do it here"). Play all is not changed by it: it still plays each step's whole time, the still part too,
     and its band stays full there. Without a list the whole step moves. */
  var PACE = 1.6;
  function paceOf(P, i) { return P == null ? PACE : typeof P === 'number' ? P : (P[i] || PACE); }
  function timeline(M, P, MOTION, title, readAt) {
    var n = M.length - 1, R = [0], run = [], mrun = [], ME = MOTION && title ? MOTION[title] : null;
    /* where step i holds, in the model: the end of its motion, just before the next step's start (which is the next
       step's first frame) */
    function stopAt(i) { return M[i + 1] - (i + 1 < n ? .001 : 0); }
    for (var i = 0; i < n; i++) {
      var d = M[i + 1] - M[i];
      run.push(d / paceOf(P, i)); mrun.push(ME && ME[i] != null ? Math.min(d, ME[i] + .15) : d);
      /* and the step's words, where the widget gives readAt (WKit.readAt): counted from the step's start */
      R.push(R[i] + Math.max(run[i] + .35, readAt ? readAt(i) : 0));
    }
    /* where a single step stops: the end of its picture's motion */
    function endOf(i) { return R[i] + mrun[i] / paceOf(P, i); }
    /* Play all's clock: straight through (the beat is part of each step) */
    function flow(t) { return t; }
    /* tools/motion.mjs sets flow.model to draw one moment of the model, whatever the reader's clock says */
    flow.model = null;
    function clock(t) {
      if (flow.model != null) return flow.model;
      /* the step the stepper says it is (it counts a step as started 1e-6 s early, CircLearn.stepper stepAt) */
      for (var i = 0; i < n; i++) if (t < R[i + 1] - 1e-6 || i + 1 === n) {
        /* from the stop on (a rounding error before it too) the held frame, so the stop and the hold are one frame; the
           measured motion is over there, so Play all sees the same picture it always did */
        if (t >= endOf(i) - 1e-9) return stopAt(i);
        return M[i] + Math.max(0, run[i] > 0 ? (t - R[i]) / run[i] : 1) * (M[i + 1] - M[i]);
      }
      return M[n];
    }
    /* where a single step stops (tools/bands.mjs checks its band is full there) */
    flow.endOf = endOf;
    flow.R = R; flow.M = M; flow.title = title || null;
    return { R: R, clock: clock, flow: flow, end: R[n] };
  }
  /* Reduce motion (Daniel, 9 Nov 2026: "Nothing should disappear"): a step may give its still's moment in the model's
     time (`still` on the step), a moment at which its parts are all drawn; the stepper wants it on the reader's clock.
     Steps without one show their still where they stop. */
  function stillsOf(steps, TL) {
    return function (i) {
      var m = steps[i] && steps[i].still; if (m == null) return null;
      var a = TL.R[i], b = TL.R[i + 1] - .02;
      for (var k = 0; k < 40; k++) { var c = (a + b) / 2; if (TL.clock(c) < m) a = c; else b = c; }
      return b;
    };
  }
  /* the names drawn at the reader's time t, ready for the labeller: lay().to puts each on the screen; the first name of
     each id only, unless `all` */
  function itemsOf(lay, labelsAt, all) {
    return function (t) {
      var seen = {};
      return labelsAt(t).filter(function (q) { if (all) return true; if (seen[q.id]) return false; seen[q.id] = 1; return true; }).map(function (q) {
        var p = lay().to(q.x, q.y), o = { id: q.id, text: q.text, x: p[0], y: p[1], side: q.side, pri: q.pri };
        if (q.alts) o.alts = q.alts.map(function (a) { return lay().to(a[0], a[1]); });
        if (q.was) o.was = q.was;
        return o;
      });
    };
  }
  /* A film whose world never stands still: the blood keeps flowing and the air keeps moving while a step waits for Next step (Daniel, 23 Nov
     2026: "make sure that flow is constantly visual. Otherwise, students might not wait till the last step, and then they might think
     everything's static"). A step's picture is still a function of the reader's time; this returns a second clock, which runs on while
     the reader reads. With Reduce motion, or for a tool that seeks one moment (box.__seek, flow.model), it stands still. */
  function world(S, sp, repaint) {
    var extra = 0, last = null, seen = false;
    function shown() {
      if (S.box.hidden || document.hidden) return false;
      var c = S.box.closest ? S.box.closest('.xcard') : null;
      return (!c || c.classList.contains('is-open')) && S.svg.getBoundingClientRect().width > 0;
    }
    function tick(ts) {
      if (S.box.isConnected) seen = true; else if (seen) return;
      global.requestAnimationFrame(tick);
      var dt = last == null ? 0 : Math.min(.1, (ts - last) / 1000); last = ts;
      if (!dt || sp.playing() || S.box.__seeking || (sp.flow && sp.flow.model != null) || sp.isStill() || sp.time() <= 0 || !shown()) return;
      extra += dt * PACE;
      repaint();
    }
    global.requestAnimationFrame(tick);
    return function (t) { return t + extra; };
  }
  /* A red blood cell as the Circulation Lab draws it (w-chd.js): a biconcave disc, about 7.5 µm across, its thin centre a paler hollow, lit from
     the top left. rb = rich in oxygen, rbD = less oxygen; k blends from one to the other as the cell loads oxygen. */
  function rbcDefs(u) {
    function set(k, c) {
      return '<radialGradient id="' + u + 'rb' + k + 'o" cx=".4" cy=".36" r=".72"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".56" stop-color="' + c[1] + '"/><stop offset=".86" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[3] + '"/></radialGradient>' +
        '<linearGradient id="' + u + 'rb' + k + 'i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[3] + '"/><stop offset=".55" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[0] + '"/></linearGradient>' +
        '<g id="' + u + 'rb' + k + 'F"><circle r="7" fill="url(#' + u + 'rb' + k + 'o)" stroke="' + c[4] + '" stroke-width="1.2" vector-effect="non-scaling-stroke"/>' +
        '<circle r="3.5" fill="url(#' + u + 'rb' + k + 'i)" opacity=".85"/><circle r="3.5" fill="none" stroke="' + c[2] + '" stroke-width="1" stroke-opacity=".55" vector-effect="non-scaling-stroke"/></g>';
    }
    return set('', ['#FF9C8C', '#E5483F', '#BC262D', '#8E1A21', '#5E0F15']) + set('D', ['#B77684', '#8E4453', '#6E2E3D', '#4F1E2B', '#35121C']);
  }
  function rbc(u, x, y, k, sx, sy, rot) {
    var o = '<g transform="translate(' + n1(x) + ' ' + n1(y) + ')' + (rot ? ' rotate(' + n1(rot) + ')' : '') + ' scale(' + sx + ' ' + sy + ')"><use href="#' + u + 'rbDF"/>';
    if (k > .01) o += '<use href="#' + u + 'rbF"' + (k < .99 ? ' opacity="' + n1(k * 100) / 100 + '"' : '') + '/>';
    return o + '</g>';
  }
  function readerSteps(steps, R) { return steps.map(function (s, i) { var o = {}; for (var k in s) o[k] = s[k]; o.t = R[i]; return o; }); }

  /* px: the size the names are drawn at on screen (13 by default; this lab's animations ask for 14.5) */
  function frameOf(svg, bg, model, clipRect, win, tall, D, cL, cR, mL0, mR0, px) {
    var bw = tall ? win.y1 - win.y0 : win.x1 - win.x0, bh = tall ? win.x1 - win.x0 : win.y1 - win.y0;
    var ft = fitType(D, bw, cL, cR, mL0, mR0, px || 13), padT = 12, padB = 12;
    var vb = { x: -ft.mL, y: -padT, w: bw + ft.mL + ft.mR, h: bh + padT + padB, bw: bw, bh: bh };
    svg.setAttribute('viewBox', n1(vb.x) + ' ' + n1(vb.y) + ' ' + n1(vb.w) + ' ' + n1(vb.h));
    bg.setAttribute('x', n1(vb.x)); bg.setAttribute('y', n1(vb.y)); bg.setAttribute('width', n1(vb.w)); bg.setAttribute('height', n1(vb.h)); bg.setAttribute('rx', 18);
    clipRect.setAttribute('x', win.x0); clipRect.setAttribute('y', win.y0); clipRect.setAttribute('width', win.x1 - win.x0); clipRect.setAttribute('height', win.y1 - win.y0);
    model.setAttribute('transform', tall ? 'matrix(0 1 1 0 ' + (-win.y0) + ' ' + (-win.x0) + ')' : 'translate(' + (-win.x0) + ' ' + (-win.y0) + ')');
    return { tall: tall, win: win, f: ft.f, mL: ft.mL, mR: ft.mR, vb: vb,
             to: function (x, y) { return tall ? [y - win.y0, x - win.x0] : [x - win.x0, y - win.y0]; } };
  }
  /* a name's real width in the labels' own font, measured once at 100 px; a width is kept only once the page's own font has
     loaded (CircLearn's wrap counted .52 of the font a letter: too narrow for many words, and a name of a margin then ran to 2 px
     from the picture's side; tools/edge-names.mjs, 9 Dec 2026) */
  var NWC = null, NWS = {}, NWF = null;
  function nameW(t, font) {
    var k = String(t), v = NWS[k];
    if (v == null) {
      if (!NWF) {
        var sv = document.createElementNS(NS, 'svg'), g = document.createElementNS(NS, 'g'), tx = document.createElementNS(NS, 'text');
        sv.setAttribute('aria-hidden', 'true'); sv.style.cssText = 'position:absolute;left:-9999px;width:10px;height:10px';
        g.setAttribute('class', 'lb'); tx.setAttribute('class', 'lb__txt'); tx.textContent = 'x'; g.appendChild(tx); sv.appendChild(g); document.body.appendChild(sv);
        var cs = global.getComputedStyle(tx); NWF = Math.max(600, +cs.fontWeight || 500) + ' 100px ' + (cs.fontFamily || 'sans-serif'); document.body.removeChild(sv);   /* 600 at least: a film may draw its names bolder than this page-level copy */
      }
      if (!NWC) NWC = document.createElement('canvas').getContext('2d');
      NWC.font = NWF; v = NWC.measureText(k).width / 100;
      if (!document.fonts || !document.fonts.check || document.fonts.check(NWF.replace('100px', '16px'))) NWS[k] = v;
    }
    return v * font;
  }
  function drawLabels(lay, items, tiny, gap) {
    /* names stand in margins beside the drawing; a film that fills its frame (lay.inL, inR, inB) lays them over the frame's two sides.
       Every name is wrapped by its real width and stands E (10 px at 14 px) inside the picture's edges: its words start 13 units out
       from its margin's inner edge, and reach no nearer the picture's side, top or foot than E (names had stood 1 to 5 px from them;
       tools/edge-names.mjs, 9 Dec 2026). lay.inBR: the right side's names stop that far above the foot (a small drawing there) */
    var vb = lay.vb, E = lay.f * 10 / 14, o = { left: lay.inL != null ? lay.inL : -8, right: lay.inR != null ? lay.inR : vb.bw + 8, font: lay.f, top: vb.y + E + lay.f * .13, bottom: vb.y + vb.h - Math.max(E, lay.inB || 0), gap: gap == null ? 5 : gap, measure: function (t) { return nameW(t, lay.f); } };   /* this lab's labels() measures a line with one argument */
    var wL = o.left - 13 - vb.x - E, wR = vb.x + vb.w - E - o.right - 13;
    var out = L.labels(Object.assign({}, o, { items: items.filter(function (q) { return q.side === 'L'; }), width: Math.max(40, wL) })) +
              L.labels(Object.assign({}, o, { items: items.filter(function (q) { return q.side === 'R'; }), width: Math.max(40, wR), bottom: lay.inBR ? vb.y + vb.h - lay.inBR : o.bottom }));
    /* a part smaller than the usual dot (a platelet, a molecule) gets a smaller dot, so it still shows round it */
    if (tiny) out = out.split('<g class="lb').map(function (chunk) {
      var m = chunk.match(/data-lab="([^"]*)"/);
      return m && tiny[m[1]] ? chunk.replace(/(<circle class="lb__dot"[^>]*? r=")[\d.]+"/, '$1' + tiny[m[1]] + '"') : chunk;
    }).join('<g class="lb');
    return out;
  }
  /* On a phone (a widget under 440 px wide) a column of words beside the drawing would leave the drawing a few pixels
     wide: each name becomes a numbered pin on the same ruled level line, and the numbered words stand in a key under the
     drawing (the Plants and Circulation Labs' rule for animations on a phone, CircLearn.pinLabels). */
  function pinKey(S) { var ol = h('ol', 'pinkey'); ol.hidden = true; S.fig.appendChild(ol); return ol; }
  function names(lay, items, narrow, key, tiny, gap) {
    if (!narrow) { if (key) key.hidden = true; return drawLabels(lay, items, tiny, gap); }
    var vb = lay.vb, P = L.pinLabels({ items: items, left: -4, right: vb.bw + 4, font: lay.f, top: vb.y + 6, bottom: vb.y + vb.h - 6, gap: 4 });
    if (key) { key.hidden = !P.order.length; key.innerHTML = P.order.map(function (o) { return '<li><b>' + o.n + '</b> ' + L.esc(o.text) + '</li>'; }).join(''); }
    return P.svg;
  }
  /* the margins a frame needs: words beside the drawing, or on a phone only a column of pins. A pin stands 1.44 fonts
     and 12 units out from the drawing's edge (pinLabels), so its margin is counted as 2.7 characters of the font (fitType adds the edge's 10 px since 9 Dec 2026)
     (fitType gives 2.7 × .55 × f + 20), never a fixed width that a large font would overrun */
  function margins(narrow, cL, cR, mL0, mR0) { return narrow ? [2.7, 2.7, 24, 24] : [cL, cR, mL0, mR0]; }
  /* the shared shell of a step widget: head, step bar, read-outs, the figure, the step list */
  function shell(spec, cls, title, aria, pills) {
    var box = h('div', 'widget ' + cls);
    box.appendChild(L.head(spec.title || title, spec.ask, 'Press play'));
    var read = h('div', cls + '__read', pills.map(function (p) { return '<span class="' + cls + '__pill" data-k="' + p[0] + '"><b>' + p[1] + '</b> <i></i></span>'; }).join(''));
    var fig = h('figure', cls + '__fig');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', cls + '__svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', aria);
    fig.appendChild(svg);
    return { box: box, read: read, fig: fig, svg: svg, spec: spec, title: spec.title || title,
             pill: function (k, text, tone) { var p = read.querySelector('[data-k="' + k + '"]'), i = p.querySelector('i'); if (i.textContent !== text) i.textContent = text; p.className = cls + '__pill is-' + tone; } };
  }
  function mount(S, sp, cls, notes, setLayout) {
    S.box.appendChild(sp.bar);
    var wrap = h('div', cls + '__wrap');
    /* on a wide screen the drawing stands in the plate's column; its read-outs and the steps stay here
       (Daniel, 26 Sep: "any animations move them to the left and then the text and the buttons on the right") */
    var pack = h('div', cls + '__pack');
    var packT = h('p', 'stg__title', L.esc(S.title)); packT.hidden = true;
    pack.appendChild(packT); pack.appendChild(S.fig);
    var left = h('div', cls + '__left'); left.appendChild(S.read); left.appendChild(pack);
    S.fig.appendChild(sp.now);
    wrap.appendChild(left);
    /* steps whose lines are marked IGCSE / IB / Beyond: the key above them (as in the Inheritance Lab) */
    if (sp.legend) { var side = h('div', cls + '__side'); side.appendChild(sp.legend); side.appendChild(sp.list); wrap.appendChild(side); }
    else wrap.appendChild(sp.list);
    S.box.appendChild(wrap);
    notes.forEach(function (n) { S.box.appendChild(h('p', 'widget__note' + (n[1] ? ' ' + n[1] : ''), n[0])); });
    var lastD = 0, lastN = false, lastH = 0;
    /* In the picture's column the drawing, its key and its read-outs must all fit with nothing to scroll: a tall drawing
       (one whole body) ran under the stations' bar and hid its gauges (this lab, 21 Nov 2026). The room is what the column
       holds, less everything in the pack that is not the drawing; 0 when the drawing is not in the column. In a short window
       the drawing is a little smaller rather than the column scrolling (docs/PICTURE-STANDARD.md F): at 1024 x 768 the
       breathing chest's pins key and gauges leave it 203 px, under the 220 this once kept (28 Nov 2026) */
    function art() { return S.svg.isConnected ? S.svg : S.fig.firstElementChild; }
    function roomFor() {
      var hs = document.getElementById('simHost'), a = art();
      if (!hs || hs.hidden || !a || !hs.contains(S.fig)) return 0;
      var st = global.getComputedStyle(hs), inner = hs.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom);
      return Math.max(140, Math.floor(inner - (pack.getBoundingClientRect().height - a.getBoundingClientRect().height)));
    }
    function fit() {
      var ww = wrap.getBoundingClientRect().width; if (!ww) return;
      wrap.classList.toggle(cls + '--side', ww >= 980);
      var D = S.fig.getBoundingClientRect().width, narrow = ww < 440, H = roomFor();
      if (!D || (Math.abs(D - lastD) < 2 && narrow === lastN && Math.abs(H - lastH) < 2)) return;
      lastD = D; lastN = narrow; lastH = H;
      var d = D;
      S.svg.style.width = ''; S.svg.style.margin = '';
      setLayout(d, narrow, H);
      if (H && S.svg.isConnected) {
        /* narrower, so the names keep their size: the margins are worked out again for each width. A narrower drawing gives
           its names more of its frame, so its height falls faster than its width: the widest drawing that fits the room is
           found by halves (one ratio overshot: the body of From active muscles to deeper breathing stood 295 px tall where
           the column had 410, 28 Nov 2026) */
        var vb = S.svg.viewBox.baseVal;
        if (d * vb.height / vb.width > H + 1) {
          var lo = 190, hi = d;
          for (var i = 0; i < 10; i++) {
            var mid = (lo + hi) / 2; setLayout(mid, narrow, H); vb = S.svg.viewBox.baseVal;
            if (mid * vb.height / vb.width <= H + 1) lo = mid; else hi = mid;
          }
          d = lo; setLayout(d, narrow, H);
        }
        if (d < D - 1) { S.svg.style.width = n1(d) + 'px'; S.svg.style.margin = '0 auto'; }
      } else S.fig.style.setProperty('--art-h', H ? H + 'px' : 'none');
      sp.paint(sp.time());
    }
    setLayout(700, false);
    var ro = global.ResizeObserver ? new ResizeObserver(function () { if (!S.box.isConnected) { ro.disconnect(); return; } fit(); }) : null;
    if (ro) { ro.observe(wrap); ro.observe(S.fig); var colEl = document.getElementById('simHost'); if (colEl) ro.observe(colEl); }
    var stg = L.stage ? L.stage({ box: S.box, spec: S.spec, pack: pack, home: left, watch: function () { return S.box; },
      onPlace: function (inColumn) { packT.hidden = !inColumn; S.box.classList.toggle(cls + '--staged', inColumn); sp.compact(inColumn); lastD = 0; fit(); } }) : null;
    S.box.__onMove = function () { if (stg) stg.mount(); };
    S.box.__onReset = function () { sp.stop(); if (ro) ro.disconnect(); if (stg) stg.detach(); };
    S.box.__seek = function (t) { S.box.__seeking = true; fit(); return sp.seek(t); };
    /* Play all's own clock and end, for the tool that checks the step bar (tools/bands.mjs) */
    S.box.__flow = sp.flow; S.box.__playEnd = sp.end;
    /* in a card, the animation plays all its steps as soon as its card opens (Daniel, 4 Nov 2026: "as soon as you open
       that, the full animation should play … if the user wants to go one by one or stop it, it just has to scroll
       down"); it pauses when the card closes or the widget is hidden (the IGCSE / IB switch), and plays again when
       shown in an open card. Reduced motion shows the last frame (the stepper's rule). */
    var waits = 0, card = null, wasOn = false;
    function shownOpen() { return !!card && card.classList.contains('is-open') && !S.box.hidden; }
    function react() {
      var on = shownOpen();
      if (on && !wasOn) sp.playAll();
      else if (!on && wasOn) { sp.stop(); sp.paint(sp.time()); }
      wasOn = on;
    }
    function watchCard() {
      if (!S.box.isConnected) { if (++waits < 240) requestAnimationFrame(watchCard); return; }
      card = S.box.closest ? S.box.closest('.xcard') : null;
      if (!card || !global.MutationObserver) return;
      var mo = new MutationObserver(function () { if (!S.box.isConnected) { mo.disconnect(); return; } react(); });
      mo.observe(card, { attributes: true, attributeFilter: ['class'] });
      mo.observe(S.box, { attributes: true, attributeFilter: ['hidden'] });
      react();
    }
    requestAnimationFrame(watchCard);
    sp.paint(0);
    return S.box;
  }


  /* One place for each idea (Daniel, 27 Nov 2026, of the Molecules Lab, then for every lab: "you're not removing information
     necessarily, you're just kind of merging everything within the animation button"; app.js `inFilm`). A sentence card
     that only repeated a step is merged into it: cards[i] = { html: [its words, marked as a card's are], head? }. Each of
     the step's own lines marked 'card' (the words a card says) gives its place to the next card's words, the last one to
     all that remain; with no such line they come first. The step's other lines stay, because they add to the card; with
     `head` the step takes the card's heading. Without cards a film keeps every line of its own, its 'card' lines too */
  function withCards(steps, cards) {
    if (!cards) return steps;
    return steps.map(function (st, i) {
      var c = cards[i]; if (!c) return st;
      var o = {}, k, mine = c.html.map(function (x) { return ['ig', x, 'html']; }), p = Array.isArray(st.p) ? st.p : [['ig', st.p]];
      var slots = p.filter(function (q) { return q[2] === 'card'; }).length, used = 0, out = [];
      p.forEach(function (q) {
        if (q[2] !== 'card') { out.push(q); return; }
        used++;
        out = out.concat(used < slots ? mine.splice(0, 1) : mine.splice(0));
      });
      for (k in st) o[k] = st[k];
      o.p = slots ? out : mine.concat(out);
      if (c.head) o.h = c.head;
      return o;
    });
  }

  /* the seconds a step's words need, for Play all (Daniel, 2 Dec 2026, of the Membrane Lab's step animations: "it goes too fast,
     and there's a lot to read … If it goes too fast, they're not going to be able to read it"; then "Do the same in the other
     labs"): its IGCSE lines at 120 words a minute (memory animations-wait-for-the-reader), and its IB, IB HL and beyond lines at
     240 while the IB-and-beyond switch shows them (js/extras.js: html.no-extras hides them). steps[i].p: words, or [[level, words,
     'html'?], …]. A single step still stops where its motion stops */
  function readAt(steps) {
    function words(x) { return String(x).replace(/<[^>]*>/g, ' ').replace(/\*\*/g, '').split(/\s+/).filter(Boolean).length; }
    return function (i) {
      var st = steps[i]; if (!st || st.p == null) return 0;
      if (!Array.isArray(st.p)) return .5 * words(st.p);
      var extra = !document.documentElement.classList.contains('no-extras');
      return st.p.reduce(function (a, q) { return a + (q[0] === 'ig' ? .5 * words(q[1]) : extra ? .25 * words(q[1]) : 0); }, 0);
    };
  }
  global.WKit = { world: world, rbcDefs: rbcDefs, rbc: rbc, pinKey: pinKey, names: names, margins: margins, n1: n1, seg: seg, ease: ease, clamp01: clamp01, lerp: lerp, len: len, rng: rng, fitType: fitType,
                  timeline: timeline, readAt: readAt, readerSteps: readerSteps, stillsOf: stillsOf, itemsOf: itemsOf, frameOf: frameOf, drawLabels: drawLabels, shell: shell,
                  mount: mount, withCards: withCards, NS: NS };
})(window);
