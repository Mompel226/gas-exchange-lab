/* ============================================================
   views/chestv.js — the two station pictures built on the real chest (js/chest3d.js).

     system    station 1: Servier's whole breathing system and its alveoli (labelled figures), and the real chest in 3D, which a
               reader can turn and zoom. Opening a card shows that part in the picture that shows it best.
     breathe   `ventilation`: the chest breathing under the reader's own finger: hold to breathe in, let go to breathe out, hold the
               second button to breathe out hard. The gauges follow what the chest does. Close to the ribs: the external muscles whole while
               breathing in, removed while breathing out, so that the internal ones show (Daniel, 1 Dec 2026).

   The chest loads only when the picture that holds it is first shown.
   ============================================================ */
(function (global) {
  'use strict';
  var Views = global.Views;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, text) { var b = h('button', cls, text); b.type = 'button'; return b; }
  var NS = 'http://www.w3.org/2000/svg';
  function still() { return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  /* the names on the chest: ruled level lines from the picture's sides, each ending ON its part (CircLearn.labels) */
  function namer(stage, topGap, botGap) {
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'c3v__svg'); svg.setAttribute('aria-hidden', 'true');
    stage.appendChild(svg);
    /* the true width of a line of words, in the letters the page draws: an estimate let a word run past the picture's edge, where it is cut */
    var pen = document.createElement('canvas').getContext('2d'), face = '';
    function wide(f) {
      if (!face) face = getComputedStyle(svg).getPropertyValue('--sans').trim() || 'Inter, system-ui, sans-serif';
      pen.font = '500 ' + f + 'px ' + face;
      return function (t) { return pen.measureText(t).width; };
    }
    return function draw(A, list) {
      if (!A) { svg.innerHTML = ''; return; }
      var s = A.size(), W = s[0], H = s[1]; if (!W) return;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var f = W < 420 ? 12.5 : 13.5, band = Math.max(94, W * .2);      /* 94: room for "upwards and" beside the line */
      var items = list.map(function (q) {
        var p = q.at || A.project(q.g, q.i, false);
        return { id: q.id, text: q.text, x: p.x, y: p.y, side: q.side || (p.x < W / 2 ? 'L' : 'R') };
      });
      var o = { left: band, right: W - band, font: f, top: topGap || 26, bottom: H - Math.max(10, botGap || 8), gap: 5, width: band - 23, measure: wide(f) };   /* each name's far end 10 px inside the picture's side (it had stood 2 px from it; tools/edge-names.mjs, 9 Dec 2026) */
      svg.innerHTML = global.CircLearn.labels(Object.assign({}, o, { items: items.filter(function (q) { return q.side === 'L'; }) })) +
        global.CircLearn.labels(Object.assign({}, o, { items: items.filter(function (q) { return q.side === 'R'; }) }));
    };
  }

  /* ------------------------------------------------------------------ station 1 ------------------------------------ */
  var CREDIT_S = 'Servier Medical Art, CC BY 4.0, adapted';
  var CREDIT_B = 'BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 JP';
  var FLAT = {
    names: { lungs: 'lung', larynx: 'larynx', trachea: 'trachea', cartilage: 'rings of cartilage', bronchi: 'bronchus', bronchioles: 'bronchioles', alveoli: 'alveoli', caps: 'capillaries', nose: 'nose', mouth: 'mouth' },
    litNames: { lungs: 'lungs', bronchi: 'bronchi' },
    modes: [
      { id: 'whole', name: 'The whole system', img: 'sv-system.png', iw: 1248, ih: 1594, w: 1248, h: 1594,
        alt: 'A drawing of a person from the head to the waist with the airways and lungs shown: nose, mouth, larynx, trachea, two bronchi, and bronchioles branching inside each lung.',
        pts: { nose: [430, 268, 'L'], mouth: [400, 432, 'L'], larynx: [566, 522, 'L'], cartilage: [592, 794, 'L'], lungs: [360, 1010, 'L'], trachea: [616, 690, 'R'], bronchi: [684, 1002, 'R'], bronchioles: [866, 1140, 'R'] },
        say: 'This is how an exam diagram shows the breathing system', credit: CREDIT_S },
      { id: 'alv', name: 'The alveoli', img: 'sv-alveoli.svg', iw: 262, ih: 380, w: 262, h: 380,
        alt: 'A drawing of a bronchiole that branches and ends in clusters of round air sacs, the alveoli. One cluster is covered with a network of red and blue capillaries.',
        pts: { bronchioles: [58, 108, 'L'], alveoli: [84, 310, 'L'], caps: [202, 326.5, 'R'] },
        say: 'A bronchiole ends in alveoli. Capillaries surround them', note: 'Only one cluster is drawn with its capillaries.', credit: CREDIT_S }
    ]
  };
  /* what each card lights in the real chest */
  var IN3D = {
    ribs: { lit: ['rib', 'sternum', 'cartilage'], name: 'ribs', view: 'turned', at: function (A) { return ['rib', A.find('rib', function (x, y, z) { return -((x - 1.156) * (x - 1.156) + (y - .572) * (y - .572) + (z - .003) * (z - .003)); })]; }, side: 'R' },
    intercostal: { lit: ['ext', 'int'], name: 'intercostal muscles', view: 'turned', at: function (A) { return ['ext', A.find('ext', function (x, y, z) { return -x * .5 + z * .2 - Math.abs(y - .2) * 2; })]; }, side: 'L' },
    diaphragm: { lit: ['diaphragm'], name: 'diaphragm', view: 'low', hide: ['ext', 'int'], at: function (A) { return ['diaphragm', A.find('diaphragm', function (x, y, z) { return z * .7 - Math.abs(y + .45) * 1.4 - Math.abs(x - .55) * .7; })]; }, side: 'R' }
  };
  var GROUPS = ['spine', 'rib', 'sternum', 'cartilage', 'int', 'ext', 'diaphragm', 'heart', 'airway', 'lung'];

  function system(spec, ctx) {
    var fig = null, api = null;
    var inner = { station: ctx.station, pick: ctx.pick, caption: function () { if (!fig || !api) return; api.say = fig.say; api.note = fig.note; api.credit = fig.credit; ctx.caption(); } };
    fig = Views.make('figure', Object.assign({ parts: spec.parts }, FLAT), inner);
    var root = fig.el, bar = root.querySelector('.cellv__bar'), stage = root.querySelector('.cellv__stage');
    var b3 = h('button', 'cellv__mode', 'The real chest in 3D'); b3.type = 'button'; b3.setAttribute('aria-pressed', 'false');
    bar.appendChild(b3);
    var d3 = h('div', 'sysv__d3 c3v'); d3.hidden = true;
    var st3 = h('div', 'c3v__stage'), host = h('div', 'c3v__c3'); st3.appendChild(host);
    var hint = h('p', 'c3v__hint', 'Drag to turn. Scroll or pinch to zoom. Press a part to open its card.');
    var bar3 = h('div', 'c3v__bar');
    d3.appendChild(st3); d3.appendChild(bar3); stage.appendChild(d3);
    var name3 = namer(st3), A = null, loading = false, lit = null, on3 = false;
    /* the layers a reader can take off, from the outside in */
    var LAYERS = [['Ribs', ['rib', 'sternum', 'cartilage']], ['Muscles', ['ext', 'int']], ['Lungs', ['lung']], ['Airways', ['airway']]], shown = { 0: 1, 1: 1, 2: 1, 3: 1 };
    LAYERS.forEach(function (l, i) {
      var b = btn('c3v__b', l[0]); b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', function () { shown[i] = shown[i] ? 0 : 1; b.setAttribute('aria-pressed', shown[i] ? 'true' : 'false'); paint(); });
      bar3.appendChild(b);
    });
    bar3.appendChild(hint);
    function opacityOf(g) {
      var a = 1;
      LAYERS.forEach(function (l, i) { if (l[1].indexOf(g) >= 0 && !shown[i]) a = 0; });
      return a;
    }
    function paint() {
      if (!A) return;
      var m = lit && IN3D[lit];
      GROUPS.forEach(function (g) {
        var a = opacityOf(g);
        if (m && (m.hide || []).indexOf(g) >= 0) a = 0;
        A.opacity(g, a);
        A.tone(g, !m || m.lit.indexOf(g) >= 0 ? 1 : .42);
        A.glow(g, m && m.lit.indexOf(g) >= 0 ? .16 : 0);
      });
      names();
    }
    function names() {
      if (!A) return;
      var m = lit && IN3D[lit], at = m ? m.at(A) : null;
      name3(A, m ? [{ id: lit, text: m.name, g: at[0], i: at[1], side: m.side }] : []);
    }
    function load() {
      if (A || loading) return;
      loading = true;
      global.GasChest.load(host, {}).then(function (a) {
        loading = false; if (!a) return;
        A = a; A.onDraw(names);
        /* this picture is about where the parts are, not what they are doing: the muscles in their ordinary colour, clearly apart from the lungs */
        ['diaphragm', 'ext', 'int'].forEach(function (g) { A.contract(g, .55); });
        a.el.addEventListener('click', function (e) {
          if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 6) return;
          var r = a.el.getBoundingClientRect(), p = a.partAt(e.clientX - r.left, e.clientY - r.top); if (!p) return;
          var part = p.name === 'rib' || p.name === 'sternum' || p.name === 'cartilage' ? 'ribs' : p.name === 'ext' || p.name === 'int' ? 'intercostal' :
            p.name === 'diaphragm' ? 'diaphragm' : p.name === 'lung' ? 'lungs' : p.name === 'airway' ? (p.point.y > .98 ? 'trachea' : 'bronchi') : null;
          if (part) ctx.pick(part);
        });
        a.el.addEventListener('pointerdown', function (e) { downX = e.clientX; downY = e.clientY; });
        A.view((lit && IN3D[lit] && IN3D[lit].view) || 'turned');
        paint();
      });
    }
    var downX = 0, downY = 0;
    /* for tools/pins.mjs */
    root.__chest = function () { return A; };
    function set3(on) {
      on3 = on;
      api.tight = on ? st3 : null;      /* in 3D the caption and the credit fold under the i on the picture (js/plate.js) */
      d3.hidden = !on;
      b3.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) {
        Array.prototype.forEach.call(bar.querySelectorAll('.cellv__mode'), function (b) { if (b !== b3) b.setAttribute('aria-pressed', 'false'); });
        Array.prototype.forEach.call(stage.querySelectorAll('.cellv__svg'), function (s) { s.style.visibility = 'hidden'; });
        api.say = 'A real human chest, measured from one body. Remove the ribs, the muscles or the lungs to see the parts under them'; api.note = ''; api.credit = CREDIT_B;
        ctx.caption();
        load();
        if (A) { A.resize(); A.kick(); }
      } else {
        Array.prototype.forEach.call(stage.querySelectorAll('.cellv__svg'), function (s) { s.style.visibility = ''; });
      }
    }
    b3.addEventListener('click', function () { set3(true); });
    Array.prototype.forEach.call(bar.querySelectorAll('.cellv__mode'), function (b) { if (b !== b3) b.addEventListener('click', function () { set3(false); api.say = fig.say; api.note = fig.note; api.credit = fig.credit; ctx.caption(); }); });
    api = {
      el: root, say: fig.say, note: fig.note, credit: fig.credit, labels: Object.assign({}, fig.labels, { ribs: 'ribs', intercostal: 'intercostal muscles', diaphragm: 'diaphragm' }),
      focus: function (part) {
        lit = part || null;
        if (part && IN3D[part]) {
          fig.focus(null);
          set3(true);
          if (A) { A.view(IN3D[part].view, still() ? 0 : 900); paint(); }
          return;
        }
        if (on3 && part) set3(false);
        if (on3 && !part) { paint(); return; }
        fig.focus(part);
        api.say = fig.say; api.note = fig.note; api.credit = fig.credit;
      },
      start: function () { if (on3 && A) { A.resize(); A.kick(); } },
      stop: function () {}
    };
    return api;
  }
  Views.add('system', system);

  /* ------------------------------------------------------------------ station 4, breathing in and out ------------------------------------ */
  /* what each card shows: the pose the chest goes to, and the look that shows it best. The diaphragm and the external intercostal
     muscles contract together, so every card of a breath in shows the same whole breath */
  var POSES = {
    diaphragm: { q: 1, d: 1, mode: 'dome', phase: 'in' },
    external: { q: 1, d: 1, mode: 'ribs', phase: 'in' },
    volume: { q: .65, d: .65, mode: 'whole', phase: 'in', names: [['lung', 'lungs: larger volume', 'L']] },
    out: { q: 0, d: 0, mode: 'whole', phase: 'out', names: [['dia', 'diaphragm: relaxes, dome-shaped', 'R']] },
    internal: { q: -.35, d: -.35, mode: 'ribsIn', phase: 'hard' }
  };
  /* the names in each look, for what the chest is doing */
  var NAMES = {
    whole: {
      rest: [['tr2', 'trachea', 'R'], ['bronchus', 'bronchus', 'R'], ['lung', 'lung', 'L'], ['rib', 'rib', 'R'], ['dia', 'diaphragm', 'R']],
      in: [['dia', 'diaphragm contracts and flattens: moves down', 'R'], ['rib', 'ribs: upwards and outwards', 'R'], ['extL', 'external intercostal muscles contract', 'L']],
      held: [['dia', 'diaphragm contracted: moved down', 'R'], ['rib', 'ribs: up and out', 'R'], ['extL', 'external intercostal muscles contracted', 'L']],
      out: [['dia', 'diaphragm relaxes: moves up', 'R'], ['rib', 'ribs: downwards and inwards', 'R'], ['intL', 'internal intercostal muscles contract', 'L']],
      hard: [['intL', 'internal intercostal muscles contract', 'L'], ['rib', 'ribs: further downwards and inwards', 'R']],
      hardHeld: [['intL', 'internal intercostal muscles contracted', 'L'], ['rib', 'ribs: further down and in', 'R']]
    },
    dome: {
      rest: [['ten', 'central tendon: does not contract', 'L'], ['mus', 'muscle fibres of the diaphragm', 'R']],
      held: [['ten', 'tendon: pulled down', 'L'], ['mus', 'muscle fibres contracted: shorter', 'R'], ['gap', 'more space: larger volume', 'L']],
      in: [['ten', 'tendon: pulled down', 'L'], ['mus', 'muscle fibres contract: they become shorter', 'R'], ['gap', 'more space: larger volume', 'L']],
      out: [['ten', 'tendon moves up', 'L'], ['mus', 'muscle fibres relax: they become longer', 'R']],
      hard: [['ten', 'central tendon', 'L'], ['mus', 'muscle fibres: relaxed', 'R']]
    },
    ribs: {
      rest: [['nExt', 'external intercostal muscles', 'L'], ['nIntF', 'internal intercostal muscles', 'R'], ['nRib', 'rib', 'R']],
      in: [['nExt', 'external intercostal muscles contract', 'L'], ['nIntF', 'internal intercostal muscles relax', 'R'], ['nRib', 'ribs: upwards and outwards', 'R']],
      held: [['nExt', 'external intercostal muscles contracted', 'L'], ['nIntF', 'internal intercostal muscles relaxed', 'R'], ['nRib', 'ribs: up and out', 'R']],
      out: [['nExt', 'external intercostal muscles relax', 'L'], ['nIntF', 'internal intercostal muscles contract', 'R'], ['nRib', 'ribs: downwards and inwards', 'R']]
    },
    ribsIn: {
      rest: [['nInt', 'internal intercostal muscles', 'R'], ['nRib', 'rib', 'R']],
      out: [['nInt', 'internal intercostal muscles contract', 'R'], ['nRib', 'ribs: downwards and inwards', 'R']],
      hard: [['nInt', 'internal intercostal muscles contract', 'R'], ['nRib', 'ribs: further downwards and inwards', 'R']],
      hardHeld: [['nInt', 'internal intercostal muscles contracted', 'R'], ['nRib', 'ribs: further down and in', 'R']]
    }
  };

  function breathe(spec, ctx) {
    var GC = global.GasChest;
    var root = h('div', 'c3v');
    var stage = h('div', 'c3v__stage'), host = h('div', 'c3v__c3'); stage.appendChild(host);
    root.appendChild(stage);
    var marksSvg = document.createElementNS(NS, 'svg'); marksSvg.setAttribute('class', 'c3v__marks'); marksSvg.setAttribute('aria-hidden', 'true'); stage.appendChild(marksSvg);
    var KEY = GC.keyRow(['airin', 'airout']); root.appendChild(KEY.el);
    var MS = GC.muscles(); root.appendChild(MS.el);
    /* the gauges and the two buttons share one row on a laptop, so the chest keeps the height */
    var G = GC.gauges(), bar = h('div', 'c3v__bar'), ctl = h('div', 'c3v__ctl');
    ctl.appendChild(G.el); ctl.appendChild(bar); root.appendChild(ctl);
    /* on a laptop the key stands on the picture, a small pill at its foot; on a phone it is a row of its own */
    var keyQ = global.matchMedia ? global.matchMedia('(min-width: 1001px)') : { matches: true };
    function placeKey() {
      KEY.el.classList.toggle('c3k--over', keyQ.matches);
      if (keyQ.matches) stage.appendChild(KEY.el); else root.insertBefore(KEY.el, MS.el);
    }
    placeKey();
    if (keyQ.addEventListener) keyQ.addEventListener('change', placeKey);
    var bIn = btn('c3v__b c3v__b--go', '<span>Hold to </span><span>breathe in</span>'), bOut = btn('c3v__b c3v__b--hard', '<span>Hold to </span><span>breathe out hard</span>');
    var vWhole = btn('c3v__b', 'Whole chest'), vDome = btn('c3v__b', 'Diaphragm'), vRibs = btn('c3v__b', 'Rib muscles');
    [bIn, bOut].forEach(function (b) { bar.appendChild(b); });
    /* what to look at: at the top of the picture they change */
    var views = h('div', 'c3v__views');
    [vWhole, vDome, vRibs].forEach(function (b) { views.appendChild(b); });
    /* the picture's buttons, clearly buttons, the same in every lab (labs-shared/picbuttons; Daniel, 28 Nov 2026, his choice B) */
    if (global.PicButtons) global.PicButtons.mark(views, { ask: false });   /* over the dark 3D chest: the keys, no words (they read dark on dark) */
    stage.appendChild(views);
    var A = null, AN = null, name = namer(stage, 48, 40), q = 0, d = 0, ci = 0, tq = 0, td = 0, raf = 0, last = 0;
    var mode = 'whole', from = 'whole', mk = 1, turned = false, phase = 'rest', custom = null;
    var act = { ext: 0, int: 0, dia: 0, mv: 0, dir: 1, air: 0, adir: 1 };      /* the arrows on the picture (GasChest.marks) */
    /* a breath takes about four seconds, at a steady speed with a short start and a short end: slower than a real one, so that a reader can follow the
       volume, the pressure and the air, and the pressure stays below (or above) atmospheric pressure while the air moves */
    var SPEED = .3, GAIN = .62, sq = 0, sd = 0, rate0 = 0, gain = 0, cx = 0;
    /* how deep the breath in is: on the open chest less deep, where a deeper one stretched the lower bronchi out of shape */
    function full() { return mode === 'whole' ? .65 : 1; }
    function wantX() { var x = q / full(); return phase === 'out' ? GC.drive(x, true) : phase === 'in' ? GC.drive(x, false) : 0; }
    function follow(x, to, s, dt) {
      var left = to - x, dir = left < 0 ? -1 : 1, S = SPEED * full(), want = dir * Math.min(S, Math.sqrt(2 * GAIN * Math.abs(left)));
      if (s * dir < 0) s = 0;      /* the reader changed their mind: it turns at once */
      s += Math.max(-GAIN * dt, Math.min(GAIN * dt, want - s));
      if (Math.abs(s) > Math.abs(want) && s * want > 0) s = want;
      var y = x + s * dt;
      if ((to - y) * dir <= 0 || Math.abs(to - y) < .0015) return [to, 0];
      return [y, s];
    }
    function vol(a, b) { return A ? A.volumeAt(a, b) : (a + b) / 2; }
    /* a breath held at its end: the names say what has happened, not what is moving */
    function list() { var m = NAMES[mode], h = q === tq && d === td && !raf; return custom || (h && phase === 'in' && m.held) || (h && phase === 'hard' && m.hardHeld) || (m[phase] && m[phase].length ? m[phase] : m.rest); }
    function drawNames() {
      if (!A) return;
      /* no names while the camera moves: each would stand on the wrong part */
      name(A, mk < 1 && !GC.sameCamera(from, mode) ? [] : list().filter(function (l) { return l[0] !== 'gap' || d > .28; }).map(function (l) {
        var x = AN[l[0]];
        return { id: l[0], text: l[1], g: x[0], i: x[1], side: l[2], at: l[0] === 'gap' ? GC.gapAt(A, x) : null };
      }));
    }
    function drawMarks() {
      if (!A) return;
      var s = A.size(); if (!s[0]) return;
      marksSvg.setAttribute('viewBox', '0 0 ' + s[0] + ' ' + s[1]);
      root.classList.toggle('c3v--noair', s[1] < GC.AIR_ROOM);
      marksSvg.innerHTML = GC.marks(A, from, mode, mk, 1, 1, act);
    }
    function apply(rate, cr, gain) {
      if (!A) return;
      var c = GC.pose(A, q, d, ci, cx);
      GC.look(A, from, mode, mk, mk < 1 || turned);
      turned = false;
      GC.ghosts(A, from, mode, mk, q, d);
      G.show(vol(q, d), rate, gain); MS.show(c, cr); KEY.show(mode);
      A.now();
      drawMarks(); drawNames();
    }
    function tick(ts) {
      raf = 0;
      var dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
      var v0 = vol(q, d), c0 = GC.contracted(q, d, ci, cx), f = follow(q, tq, sq, dt), g = follow(d, td, sd, dt);
      q = f[0]; sq = f[1]; d = g[0]; sd = g[1];
      var wi = wantI();
      ci += (wi - ci) * (1 - Math.exp(-dt * 6));
      if (Math.abs(wi - ci) < .006) ci = wi;
      var wx = wantX(); cx += (wx - cx) * (1 - Math.exp(-dt * 9)); if (Math.abs(wx - cx) < .006) cx = wx;
      var moving = arrows(dt);
      var airing = Math.abs(sq) > .05 ? 1 : 0; if (airing) act.adir = sq > 0 ? 1 : -1;
      act.air += (airing - act.air) * (1 - Math.exp(-dt * (airing ? 5 : 12))); if (Math.abs(airing - act.air) < .01) act.air = airing;
      if (mk < 1) { mk = Math.min(1, mk + dt / .95); if (mk === 1) turned = true; }
      var c1 = GC.contracted(q, d, ci, cx);
      var rate = (vol(q, d) - v0) / dt, g1 = (rate - rate0) / dt; rate0 = rate; gain += (g1 - gain) * (1 - Math.exp(-dt * 14));
      apply(rate, { dia: (c1.dia - c0.dia) / dt, ext: (c1.ext - c0.ext) / dt, int: ci > .3 && tq < q - .02 ? Math.max(.05, (c1.int - c0.int) / dt) : (c1.int - c0.int) / dt }, gain);
      if (q !== tq || d !== td || ci !== wi || cx !== wantX() || mk < 1 || moving) raf = requestAnimationFrame(tick);
      else { last = 0; sq = sd = rate0 = gain = act.air = 0; settle(); apply(0, null); }
    }
    /* the internal intercostal muscles: fully in a hard breath out, part of the way while the ribs move down in an ordinary one */
    function wantI() { return phase === 'hard' ? 1 : phase === 'out' && q > .004 ? .6 : 0; }
    /* the arrows: the pull of the muscles that contract now, then the movement they make; they stay while a breath is held */
    function wantA() {
      var inn = phase === 'in', out = phase === 'out' && q > .004, hard = phase === 'hard';
      return { ext: inn ? 1 : 0, dia: inn ? 1 : 0, int: out || hard ? 1 : 0, mv: Math.abs(tq - q) > .04 && (inn || out || hard) ? 1 : 0 };      /* the movement's arrow goes when the movement stops */
    }
    function arrows(dt) {
      var w = wantA(), more = false;
      if (phase !== 'rest') act.dir = phase === 'in' ? 1 : -1;
      Object.keys(w).forEach(function (k) {
        var to = k === 'mv' && w.mv && Math.max(act.ext, act.int) < .6 ? 0 : w[k];      /* the movement's arrow follows the pull's */
        act[k] += (to - act[k]) * (dt == null ? 1 : 1 - Math.exp(-dt * (to ? 5 : 12)));
        if (Math.abs(to - act[k]) < .01) act[k] = to;
        if (act[k] !== w[k]) more = true;
      });
      return more;
    }
    /* once the chest has stopped at rest, no name still says that something is moving, and the external muscles are solid again */
    function settle() {
      if (phase === 'out' && !custom && q === 0 && d === 0) phase = 'rest';
      if (phase === 'rest' && mode === 'ribsIn' && q === 0) setMode('ribs');      /* the external muscles come back */
    }
    function go() {
      if (still()) { q = tq; d = td; ci = wantI(); if (mk < 1) { mk = 1; turned = true; } settle(); ci = wantI(); cx = wantX(); if (mk < 1) { mk = 1; turned = true; } arrows(); arrows(); apply(0, null); return; }
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }
    function press() {
      vWhole.setAttribute('aria-pressed', mode === 'whole' ? 'true' : 'false');
      vDome.setAttribute('aria-pressed', mode === 'dome' ? 'true' : 'false');
      vRibs.setAttribute('aria-pressed', mode === 'ribs' || mode === 'ribsIn' ? 'true' : 'false');
    }
    function setMode(m) {
      if (m !== mode) { from = mode; mode = m; mk = 0; custom = null; }
      press();
      go();
    }
    function target(a, b, ph, names) { tq = a; td = b; phase = ph; custom = names || null; go(); }
    /* the two hold buttons: the pointer, or the keyboard (space or Enter held) */
    function holdable(b, lets, on, off) {
      var held = false;
      var words = b.innerHTML;
      function down(e) { if (held) return; held = true; b.classList.add('is-on'); b.innerHTML = '<span>Let go to </span><span>' + lets + '</span>'; if (e && e.pointerId != null && b.setPointerCapture) { try { b.setPointerCapture(e.pointerId); } catch (x) {} } on(); }
      function free() { if (!held) return; held = false; b.classList.remove('is-on'); b.innerHTML = words; off(); }
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); down(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, free); });
      b.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
      b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); free(); } });
      b.addEventListener('blur', free);
    }
    holdable(bIn, 'breathe out', function () { if (mode === 'ribsIn') setMode('ribs'); target(full(), full(), 'in'); },
      function () { if (mode === 'ribs') setMode('ribsIn'); target(0, 0, 'out'); });
    /* the internal muscles lie under the external ones: close to the ribs, a hard breath out shows them */
    holdable(bOut, 'go back to rest', function () { if (mode === 'ribs') setMode('ribsIn'); target(-.35, -.35, 'hard'); }, function () { target(0, 0, 'rest'); });
    vWhole.addEventListener('click', function () { setMode('whole'); });
    vDome.addEventListener('click', function () { setMode('dome'); });
    vRibs.addEventListener('click', function () { setMode('ribs'); });
    press();
    var loading = false;
    function load() {
      if (A || loading) return; loading = true;
      GC.load(host, {}).then(function (a) {
        loading = false; if (!a) return;
        A = a; AN = GC.anchors(A); GC.look(A, mode, mode, 1); apply(0, null);
        A.onDraw(function () { if (!raf) { drawMarks(); drawNames(); } });
        if (pending) { var p = pending; pending = null; api.focus(p); }
      });
    }
    var pending = null;
    root.__chest = function () { return A; };   /* for tools/pins.mjs */
    G.show(0, 0); KEY.show('whole');
    var api = {
      el: root, tight: stage, say: 'A real human chest. Hold a button to make the chest breathe. It breathes slowly, so that you can follow each change', note: 'The small chest beside Volume shows the space inside the thorax. Its dashed line is the space at rest.', credit: CREDIT_B,
      labels: { diaphragm: 'diaphragm', external: 'external intercostal muscles', volume: 'volume of the thorax', out: 'breathing out', internal: 'internal intercostal muscles' },
      focus: function (part) {
        if (!A) { pending = part; load(); return; }
        if (!part) { setMode('whole'); target(0, 0, 'rest'); return; }
        var P = POSES[part]; if (!P) return;
        setMode(P.mode);
        target(P.q, P.d, P.phase, P.names);
      },
      start: function () { load(); if (A) { A.resize(); A.kick(); } },
      stop: function () { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    };
    return api;
  }
  Views.add('breathe', breathe);
})(window);
