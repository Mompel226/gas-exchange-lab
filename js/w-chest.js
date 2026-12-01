/* ============================================================
   w-chest.js — the real chest, breathing (js/chest3d.js draws it).

     breath   the film "Breathing in and breathing out" (station `ventilation`, 11.1.6, 11.1.8): six steps, each held until
              Next step. The chest is one real body; what moves is worked out from its bones (chest3d-build/build_chest.py).
     GasChest.load(host)    the chest in any element, with a loading line and a way out if the browser cannot draw it

   WHAT EACH FRAME MUST BE TRUE TO (0610 11.1.8; schemes 0610/42/F/M/20 Q1(a)(ii), 0610/42/M/J/22, 0610/41/M/J/23 Q3(b),
   0610/42/O/N/24, 0610/31/O/N/10 Q3(c)):
     a muscle contracts when its FIBRES become shorter; the diaphragm's central tendon has no muscle fibres and does not contract;
     the muscle contracts first; the part it moves moves while it contracts; the volume of the thorax changes with that
     movement; the pressure follows from the volume, so it is furthest from the air outside while the volume is changing
     fastest, and equal to it again when the movement stops; the air moves only while the two pressures differ, and only from
     the higher pressure to the lower. Air here is drawn by the volume itself, so it cannot move at the wrong moment.
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn, K = global.WKit;
  if (!L || !K) return;
  var h = L.h, n1 = K.n1, seg = K.seg, ease = K.ease, lerp = K.lerp;
  var NS = K.NS;

  var ME = document.currentScript, SRC = (ME && ME.src) || '';
  var STAMP = (/[?&]v=([^&#]+)/.exec(SRC) || [])[1] || '1';
  var BASE = SRC ? SRC.replace(/[^\/?#]*(\?.*)?$/, '') : 'js/';
  var MODULE = BASE + 'chest3d.js?v=' + STAMP;

  /* the chest in an element; `say` reports a problem in plain words */
  function load(host, opts) {
    var note = h('p', 'c3__load', 'Opening the 3D chest…');
    host.appendChild(note);
    return import(MODULE).then(function (m) { return m.createChest(host, Object.assign({ stamp: STAMP }, opts || {})); })
      .then(function (A) { note.remove(); return A; })
      .catch(function (e) {
        note.textContent = 'This browser cannot draw the 3D chest. The steps and their words still work.';
        note.classList.add('c3__load--no');
        if (global.console) console.warn('chest', e);
        return null;
      });
  }

  /* a movement at a steady speed, with a short start and a short end: so the volume changes steadily, and the pressure, which follows its speed, stays
     below (or above) atmospheric pressure for as long as the air moves */
  function glide(k) { var p = .16, m = 1 / (1 - p); return k <= 0 ? 0 : k >= 1 ? 1 : k < p ? m * k * k / (2 * p) : k > 1 - p ? 1 - m * (1 - k) * (1 - k) / (2 * p) : m * (k - p / 2); }
  /* a value that moves through ramps [from, to, startValue, endValue], in order */
  function ramp(R, t, how) {
    var v = R[0][2];
    for (var i = 0; i < R.length; i++) {
      var r = R[i];
      if (t >= r[1]) v = r[3];
      else if (t > r[0]) { v = lerp(r[2], r[3], (how || ease)(seg(t, r[0], r[1]))); break; }
      else break;
    }
    return v;
  }

  /* The chain under the picture, drawn as Daniel's own diagram of ventilation draws it (the L3 worksheet, page 3; 1 Dec 2026: "they work with up and
     down when increase and decrease, not bars moving to the right"): VOLUME, then PRESSURE, then AIR, each the cause of the next. Volume and pressure
     each have a block arrow: red and up while the quantity increases, blue and down while it decreases. The VOLUME is a small chest whose SPACE grows and shrinks as the
     chest's own volume does, like a syringe (Daniel, the same evening, of a column with a level: "volume decreases ... the space should then be smaller ... it
     looks like there is more volume"): its floor, the diaphragm, goes down and flattens and its walls go out; the dashed line is the space at rest. No quantity is ever a
     level in a box. The pressure is worked out from how fast the volume is changing, so it cannot disagree with the picture. */
  var BLOCK = '<svg class="c3g__arr" viewBox="0 0 26 40" aria-hidden="true"><path d="M13 1.5 25 16h-6.5v22.5h-11V16H1Z"/></svg>';
  var LUNGS = '<svg class="c3g__lungs" viewBox="0 0 48 56" aria-hidden="true"><path class="c3g__lb" d="M24 4v18M24 22c0 4-2 6-5 8M24 22c0 4 2 6 5 8"/>' +
    '<path class="c3g__ll" d="M20 17c-5 1-11 8-14 17-2 7-3 13 0 15 3 2 8 1 12-2 2-2 2-5 2-9Z"/><path class="c3g__ll" d="M28 17c5 1 11 8 14 17 2 7 3 13 0 15-3 2-8 1-12-2-2-2-2-5-2-9Z"/></svg>';
  /* the small chest: half the width of its walls, and the top of the dome, at volume v (1 a full breath in, 0 at rest, -.35 a hard breath out) */
  function spaceAt(v) {
    var x = n1(21 + 8 * v), k = n1(x * .74), c = n1(40 + 20 * v), foot = 66;      /* half the width at the foot and at the shoulders; how high the dome reaches */
    var floor = 'C' + n1(-x * .7) + ' ' + c + ' ' + n1(x * .7) + ' ' + c + ' ' + x + ' ' + foot;
    return { space: 'M-3 1V12C-9 13 ' + n1(-k) + ' 14 ' + n1(-k) + ' 28C' + n1(-k) + ' 42 ' + n1(-x) + ' 50 ' + n1(-x) + ' ' + foot + floor + 'C' + x + ' 50 ' + k + ' 42 ' + k + ' 28C' + k + ' 14 9 13 3 12V1',
      floor: 'M' + n1(-x) + ' ' + foot + floor };
  }
  var REST = spaceAt(0).space;
  var CHEST = '<svg class="c3g__chest" viewBox="-32 0 64 72" aria-hidden="true"><path class="c3g__space"/><path class="c3g__floor"/><g class="c3g__rests"><path class="c3g__resth" d="' + REST + '"/><path class="c3g__rest" d="' + REST + '"/></g></svg>';
  function gauges(cls) {
    function cell(id, name, of, art) {
      return '<div class="c3g__cell" data-c="' + id + '">' + art + '<span class="c3g__t"><b class="c3g__n">' + name + '</b>' + (of ? '<span class="c3g__of">' + of + '</span>' : '') +
        '<b class="c3g__w"></b><span class="c3g__s"></span></span></div>';
    }
    var arr = '<span class="c3g__a">' + BLOCK + '</span>', so = '<i class="c3g__so" aria-hidden="true"></i>';
    var box = h('div', 'c3g' + (cls ? ' ' + cls : ''), cell('v', 'Volume', 'of the thorax', CHEST + arr) + so + cell('p', 'Pressure', 'in the thorax', arr) + so +
      cell('a', 'Air', '', '<span class="c3g__air">' + LUNGS + arr + '</span>'));
    var C = {}, SO = box.querySelectorAll('.c3g__so'), space = box.querySelector('.c3g__space'), floor = box.querySelector('.c3g__floor'), rests = box.querySelector('.c3g__rests');
    Array.prototype.forEach.call(box.querySelectorAll('.c3g__cell'), function (e) {
      C[e.getAttribute('data-c')] = { el: e, a: e.querySelector('.c3g__a'), w: e.querySelector('.c3g__w'), s: e.querySelector('.c3g__s') };
    });
    function say(e, s) { if (e.textContent !== s) e.textContent = s; }
    /* dir: 1 up, -1 down, 0 none; k: how much of the arrow stands, 0 to 1 */
    function arrowOf(c, dir, k) {
      var d = dir > 0 ? 'up' : dir < 0 ? 'down' : '';
      if (c.el.getAttribute('data-d') !== d) c.el.setAttribute('data-d', d);
      c.a.style.setProperty('--k', n1(Math.max(0, Math.min(1, k)) * 100) / 100);
    }
    /* v: 0 the resting volume, 1 after a deep breath in, below 0 after a hard breath out; rate: how fast it is changing; gain: how fast the rate itself
       grows (below 0 while the movement comes to its end, when the pressure goes back to atmospheric pressure) */
    function show(v, rate, gain) {
      var sp = Math.abs(rate), moving = sp > .012, inw = moving && rate > 0, ending = moving && gain != null && (inw ? gain : -gain) < -.05;
      var pk = Math.min(1, Math.pow(sp / .22, .6)) * (moving ? 1 : 0), s = spaceAt(Math.max(-.4, Math.min(1.05, v)));
      space.setAttribute('d', s.space); floor.setAttribute('d', s.floor); rests.style.opacity = String(n1(smooth01(Math.abs(v) / .12) * 100) / 100);      /* the space at rest, once the chest has left it */
      arrowOf(C.v, !moving ? 0 : inw ? 1 : -1, sp / .08);
      arrowOf(C.p, pk < .1 || ending ? 0 : inw ? -1 : 1, pk / .5);      /* at the end of a breath the pressure goes back to atmospheric pressure: no arrow then */
      arrowOf(C.a, pk < .2 ? 0 : inw ? -1 : 1, (pk - .1) / .5);      /* into the lungs: down the trachea; out of them: up */
      C.a.el.setAttribute('data-air', pk < .2 ? '' : inw ? 'in' : 'out');
      say(C.v.w, !moving ? '' : inw ? 'increases' : 'decreases');
      say(C.v.s, moving ? '' : v > .04 ? 'larger than at rest' : v < -.04 ? 'smaller than at rest' : 'at rest');
      say(C.p.w, pk < .1 || ending ? '' : inw ? 'decreases' : 'increases');
      say(C.p.s, pk < .1 ? 'equal to atmospheric pressure' : ending ? 'becomes equal to atmospheric pressure' : inw ? 'below atmospheric pressure' : 'above atmospheric pressure');
      say(C.a.w, pk < .2 ? '' : inw ? 'moves IN' : 'moves OUT');
      say(C.a.s, pk < .2 ? 'does not move' : inw ? 'to the lungs' : 'of the lungs');
      SO[0].setAttribute('data-on', pk < .1 ? '' : '1'); SO[1].setAttribute('data-on', pk < .2 ? '' : '1');
    }
    return { el: box, show: show };
  }

  /* ---------------- how the picture looks at the muscles (the film and the station's picture share all of this) ---------------- */
  var GROUPS = ['spine', 'rib', 'sternum', 'cartilage', 'int', 'ext', 'diaphragm', 'heart', 'airway', 'lung'];
  var ALL = { spine: 1, rib: 1, sternum: 1, cartilage: 1, int: 1, ext: 1, diaphragm: 1, heart: 1, airway: 1, lung: 1 };
  var LOOKS = {
    /* the chest cut open from the front */
    whole: { view: 'cut', cut: .1, dome: .1, a: ALL },
    /* the diaphragm alone in its frame of ribs, the front of the ribs removed: the white tendon, the fibres fanning out from it */
    dome: { view: 'dome', cut: .1, dome: 1.7, near: 1, a: { spine: .5, rib: .36, sternum: .36, cartilage: .36, int: 0, ext: 0, diaphragm: 1, heart: 0, airway: 0, lung: 0 } },
    /* the ribs from the side, the external muscles whole (Daniel, 1 Dec 2026: "When you breathe in, you should see the externals to their full extent") */
    ribs: { view: 'ribsNear', cut: 1.7, dome: 1.7, a: ALL },
    /* the same place, the external muscles removed (`win`, the line of the cut: chest3d.js WINDOW): the internal muscles under them, their fibres sloping
       the other way. Breathing out, in an ordinary breath and in a hard one */
    ribsIn: { view: 'ribsNear', cut: 1.7, dome: 1.7, win: -90, a: ALL },
    /* both layers, the front of the external muscles removed: only for the one still that stands for a whole breath out with Reduce motion */
    both: { view: 'ribsNear', cut: 1.7, dome: 1.7, win: 4, a: ALL }
  };
  /* the fibres the picture follows in each look (the head's `fibres`: measured on the model, from bone to bone or bone to tendon) */
  var FOLLOW = { dome: [['diaphragm', 4], ['diaphragm', 3], ['diaphragm', 2]] };
  /* where each muscle's PULL is drawn, a white arrow along one of its fibres (a fibre between two ribs: [the two ribs, degrees round the chest]).
     An external fibre runs from the rib above DOWN AND FORWARD, so it pulls the rib below up and back towards the rib above; an internal fibre runs
     down and BACK, and pulls the rib above down and back towards the rib below (Daniel, 1 Dec 2026: "you don't really see very well in which
     direction they are contracting"). In the diaphragm each fibre pulls the tendon towards the bones */
  var PULL = {
    dome: [['dia', 'diaphragm', 4], ['dia', 'diaphragm', 3], ['dia', 'diaphragm', 2]],
    ribs: [['ext', 'ext', [[4, 5], -16]], ['ext', 'ext', [[4, 5], 16]], ['ext', 'ext', [[5, 6], -8]], ['ext', 'ext', [[5, 6], 24]], ['ext', 'ext', [[6, 7], -16]], ['ext', 'ext', [[6, 7], 16]], ['ext', 'ext', [[7, 8], -8]]],
    both: [['int', 'int', [[4, 5], 8]], ['int', 'int', [[5, 6], 16]], ['int', 'int', [[6, 7], 20]]],
    ribsIn: [['int', 'int', [[4, 5], -16]], ['int', 'int', [[5, 6], -12]], ['int', 'int', [[6, 7], -12]], ['int', 'int', [[4, 5], 8]], ['int', 'int', [[5, 6], 16]], ['int', 'int', [[6, 7], 20]]]
  };
  /* a fibre between two ribs is named by the ribs and its place round the chest */
  function fibreNo(A, g, k) {
    if (typeof k === 'number') return k;
    var L = A.head.fibres[g];
    for (var i = 0; i < L.length; i++) if (L[i].ribs[0] === k[0][0] && L[i].deg === k[1]) return i;
    return -1;
  }
  function winOf(l) { return l.win == null ? 60 : l.win; }      /* 60: in front of the whole sheet, so it is whole */
  function sameCamera(a, b) { return LOOKS[a].view === LOOKS[b].view; }
  function smooth01(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  /* the picture between two looks; k 0 to 1. `cam` false leaves the camera to the reader */
  function look(A, a, b, k, cam) {
    var L0 = LOOKS[a], L1 = LOOKS[b], e = smooth01(k);
    GROUPS.forEach(function (g) {
      /* what lies inside the chest leaves early and comes back late, so that a camera move never passes through a pink haze */
      var inner = g === 'lung' || g === 'airway' || g === 'heart', f = !inner || L0.a[g] === L1.a[g] ? e : L1.a[g] > L0.a[g] ? e * e * e : 1 - (1 - e) * (1 - e) * (1 - e);
      A.opacity(g, lerp(L0.a[g], L1.a[g], f));
    });
    var c = lerp(L0.cut, L1.cut, e), dc = lerp(L0.dome, L1.dome, e);
    A.cut(true, c); A.cutDome(Math.abs(dc - c) < .001 ? null : dc);
    A.hideNear(lerp(L0.near || 0, L1.near || 0, e));
    A.window(lerp(winOf(L0), winOf(L1), e));
    if (cam !== false) A.viewBlend(L0.view, L1.view, k);
  }
  /* how far each muscle is contracted follows the movement itself, so that it cannot disagree with the picture. The internal intercostal
     muscles are the exception, `ci`: in an exam they contract during expiration (0610/23/M/J/17 Q20, 0610/21/O/N/23 Q22; Daniel's X rule), part
     of the way in an ordinary breath out and fully in a hard one, while the ribs are already moving down */
  /* how much the diaphragm and the external muscles contract: with the movement while breathing in; breathing out they relax first (in the first quarter
     of the movement), and then the ribs and the diaphragm go back */
  function drive(x, out) { return Math.max(0, Math.min(1, out ? 1 - (1 - x) * 4 : x)); }
  function contracted(q, d, ci, cx) { return { dia: cx != null ? cx : Math.max(0, Math.min(1, d)), ext: cx != null ? cx : Math.max(0, Math.min(1, q)), int: ci != null ? ci : Math.max(0, Math.min(1, -q / .35)) }; }
  function pose(A, q, d, ci, cx) {
    var c = contracted(q, d, ci, cx);
    A.pose(q, d); A.contract('diaphragm', c.dia); A.contract('ext', c.ext); A.contract('int', c.int);
    return c;
  }
  /* where the diaphragm was at rest: a faint outline once it has moved (the ribs: a dashed line, restLines) */
  function shareOf(a, b, k) { var e = smooth01(k); return function (m) { return (a === m ? 1 - e : 0) + (b === m ? e : 0); }; }
  function ghosts(A, a, b, k, q, d) { A.ghost('diaphragm', .62 * shareOf(a, b, k)('dome') * smooth01(Math.abs(d) / .22)); }
  /* an arrow along a line of points, tail first: a filled shape with a head of one size, whatever its length (memory concentration-pictures-equal-volumes).
     `grow`, 0 to 1: how much of it is drawn, from the tail, so that it points the way as it comes */
  function arrow(P, w, grow, cls, op, least) {
    if (op < .02 || grow < .04) return '';
    var cum = [0], k;
    for (k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    var total = cum[cum.length - 1]; if (total < w * (least || 2.2)) return '';
    function at(d) {
      var i = 1; while (i < P.length - 1 && cum[i] < d) i++;
      var l = cum[i] - cum[i - 1] || 1, u = (d - cum[i - 1]) / l, dx = (P[i][0] - P[i - 1][0]) / l, dy = (P[i][1] - P[i - 1][1]) / l;
      return [P[i - 1][0] + dx * l * u, P[i - 1][1] + dy * l * u, dx, dy];
    }
    var end = total * grow; if (end < w * 1.1) return '';
    var hl = Math.min(w * 1.7, end * .6), f = hl / (w * 1.7), hw = w / 2 * f, s = w * 1.15 * f, L = [], R = [];      /* a short arrow is a small one */
    for (k = 0; k <= 6; k++) { var q = at((end - hl) * k / 6); L.push([q[0] - q[3] * hw, q[1] + q[2] * hw]); R.unshift([q[0] + q[3] * hw, q[1] - q[2] * hw]); }
    var t = at(end), e = at(end - hl), el = Math.hypot(t[0] - e[0], t[1] - e[1]) || 1, bx = e[0], by = e[1]; t[2] = (t[0] - e[0]) / el; t[3] = (t[1] - e[1]) / el;
    var pts = L.concat([[bx - t[3] * s, by + t[2] * s], [t[0], t[1]], [bx + t[3] * s, by - t[2] * s]], R);
    return '<path class="c3a ' + cls + '" data-tail="' + n1(P[0][0]) + ' ' + n1(P[0][1]) + '" data-tip="' + n1(t[0]) + ' ' + n1(t[1]) + '" opacity="' + n1(op * 100) / 100 + '" d="M' + pts.map(function (x) { return n1(x[0]) + ' ' + n1(x[1]); }).join('L') + 'Z"/>';
  }
  /* what moves on the ribs' picture, and where it was: the front edge of the breastbone and the line of two ribs, found once on the model at rest */
  function restOf(A) {
    if (A.__rest) return A.__rest;
    var st = A.groups.sternum, rb = A.groups.rib, front = [], lines = [], y, i, j, best;
    for (y = 1.2; y > -.32; y -= .14) {
      best = -1;
      for (i = 0; i < st.n; i++) { j = i * 3; if (Math.abs(st.pos[j + 1] - y) < .07 && (best < 0 || st.pos[j + 2] > st.pos[best * 3 + 2])) best = i; }
      if (best >= 0) front.push(['sternum', best]);
    }
    [4, 6].forEach(function (no) {
      var id = A.head.parts.indexOf('ribR' + no) + 1, L = [];
      for (var deg = -34; deg <= 38; deg += 6) {
        var lo = -1;
        for (i = 0; i < rb.n; i++) {
          if (rb.part[i] !== id) continue;
          j = i * 3; var th = Math.atan2(rb.pos[j + 2], -rb.pos[j]) * 180 / Math.PI;
          if (Math.abs(th - deg) < 2.4 && (lo < 0 || rb.pos[j + 1] < rb.pos[lo * 3 + 1])) lo = i;
        }
        if (lo >= 0) L.push(['rib', lo]);
      }
      lines.push(L);
    });
    return (A.__rest = { front: front, lines: lines });
  }
  function restPoint(A, l) { var g = A.groups[l[0]], j = l[1] * 3; return new A.THREE.Vector3(g.pos[j], g.pos[j + 1], g.pos[j + 2]); }
  /* drawn over the model: the place at rest of the ribs (dashed), the fibres followed in the diaphragm, the pull of each muscle (white) and the movement
     it makes (coloured). `act`: how much each muscle's pull shows, 0 to 1 (ext, int, dia), and the movement (mv, 0 to 1; dir 1 breathing in, -1 out), and
     the air (air, 0 to 1; adir 1 in, -1 out).
     sx, sy: canvas to drawing */
  var AIR_ROOM = 380;      /* a shorter picture has its buttons over the trachea: there the air is only in the chain under it */
  var NONE = { ext: 0, int: 0, dia: 0, mv: 0, dir: 1, air: 0, adir: 1 };
  function marks(A, a, b, k, sx, sy, act) {
    /* Z: the size of the model on the screen (a wide, short picture draws it small): the arrows keep to it */
    var share = shareOf(a, b, k), out = '', W = A.size()[0] * sx, H = A.size()[1] * sy, Z = Math.min(W, H * 1.05), px = function (v) { var c = A.onCanvas(v); return [c[0] * sx, c[1] * sy]; };
    act = act || NONE;
    var path = function (P) { return 'M' + P.map(function (x) { return n1(x[0]) + ' ' + n1(x[1]); }).join('L'); };
    var ribs = share('ribs') + share('ribsIn') + share('both'), q = A.U.uQ.value, moved = ribs * smooth01(Math.abs(q) / .2);
    if (moved > .04) {
      var R = restOf(A);
      [R.front].concat(R.lines).forEach(function (L, n) {
        var d = path(L.map(function (l) { return px(restPoint(A, l)); }));
        out += '<g opacity="' + n1(moved * 100) / 100 + '"><path class="c3r__h" d="' + d + '"/><path class="c3r" d="' + d + '"/></g>';
        /* between the place at rest and the same point of the bone now: whose dashed line it is, and which way the bone goes (away from its place at
           rest, or back to it) */
        var works = moved * Math.max(act.ext, act.int, act.mv); if (works < .04) return;
        (n ? [3, L.length - 3] : [2, 7]).forEach(function (k) {
          var l = L[k], ends = l && [px(restPoint(A, l)), px(A.vertexAt(l[0], l[1]))]; if (!l) return;
          out += arrow(act.dir < 0 && q > 0 ? ends.reverse() : ends, 5, 1, 'c3a--move', works, 2);
        });
      });
    }
    Object.keys(FOLLOW).forEach(function (m) {
      var al = a === b || sameCamera(a, b) ? share(m) : Math.max(0, a === m ? 1 - 4 * k : b === m ? 4 * k - 3 : 0); if (al < .04) return;      /* gone before the camera turns */
      FOLLOW[m].forEach(function (l) {
        var f = A.fibre(l[0], l[1]), P = f.pts.map(px), d = path(P), w = n1(3 / Math.sqrt(Math.max(.4, f.share)));
        out += '<g class="c3f" opacity="' + n1(al * 100) / 100 + '"><path class="c3f__h" d="' + d + '" stroke-width="' + n1(+w + 2.6) + '"/><path class="c3f__l" d="' + d + '" stroke-width="' + w + '"/>' +
          [P[0], P[P.length - 1]].map(function (x) { return '<circle class="c3f__p" cx="' + n1(x[0]) + '" cy="' + n1(x[1]) + '" r="3.6"/>'; }).join('') + '</g>';
      });
    });
    var w = Math.max(6, Math.min(12, Z * .0165));
    Object.keys(PULL).forEach(function (m) {
      var al = share(m); if (al < .04) return;
      PULL[m].forEach(function (l) {
        var g = act[l[0]]; if (!g) return;
        var no = fibreNo(A, l[1], l[2]); if (no < 0) return;
        var P = A.fibre(l[1], no).pts.map(px);
        if (l[0] === 'ext') P.reverse();       /* the rib below is pulled up to the rib above; everything else is drawn as the fibre is listed */
        out += arrow(P, w, smooth01(g), 'c3a--pull c3a--' + l[0], al * Math.min(1, g * 3));
      });
    });
    /* the movement: at the front of the chest, or at the middle of the diaphragm, along the way the part itself goes */
    if (act.mv > .02) {
      [['ribs', ribs, MOVES.ribs], ['dome', share('dome'), MOVES.dome], ['whole', share('whole'), MOVES.whole]].forEach(function (x) {
        if (x[1] < .04) return;
        x[2].forEach(function (mv) {
          /* the arrow stands by one point (`by`, and dx, dy of the picture's width from it at rest) and points the way that `i` goes */
          var i = mv.i(A), at = px(mv.on ? A.vertexAt(mv.g, mv.by(A)) : restPoint(A, [mv.g, mv.by(A)])), keepQ = A.U.uQ.value, keepD = A.U.uD.value;
          A.U.uQ.value = 0; A.U.uD.value = 0; var p0 = px(A.vertexAt(mv.g, i));
          A.U.uQ.value = 1; A.U.uD.value = 1; var p1 = px(A.vertexAt(mv.g, i));
          A.U.uQ.value = keepQ; A.U.uD.value = keepD;
          var l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, ux = (p1[0] - p0[0]) / l * act.dir, uy = (p1[1] - p0[1]) / l * act.dir, len = Math.max(36, Z * mv.len), cx = at[0] + Z * mv.dx, cy = at[1] + Z * mv.dy;
          if (mv.on) { cx += ux * act.dir * len / 2; cy += uy * act.dir * len / 2; }      /* outside the chest: from the bone, or to it */
          out += arrow([[cx - ux * len / 2, cy - uy * len / 2], [cx + ux * len / 2, cy + uy * len / 2]], w * 1.55, smooth01(act.mv), 'c3a--move c3a--big', x[1] * Math.min(1, act.mv * 3));
        });
      });
    }
    /* the air, on the open chest: down the trachea into the lungs, or up and out of them */
    if (act.air > .04 && share('whole') > .04 && A.size()[1] >= AIR_ROOM) {
      var TL = A.__trachea || (A.__trachea = tracheaLine(A)), ends = [TL[2], TL[TL.length - 1]].map(function (p) { return px(new A.THREE.Vector3(p[0], p[1], p[2])); });
      out += arrow(act.adir > 0 ? ends : ends.reverse(), w * 1.7, smooth01(act.air), 'c3a--' + (act.adir > 0 ? 'airin' : 'airout'), share('whole') * Math.min(1, act.air * 3));
    }
    /* the layer that the picture has taken away, named in its own place */
    if (share('ribsIn') > .04) {
      out += '<g class="c3o c3o--off" opacity="' + n1(share('ribsIn') * 100) / 100 + '">' + ['external', 'intercostal', 'muscles:', 'removed'].map(function (s, n) {
        return '<text x="' + n1(W > 430 ? 78 : 66) + '" y="' + n1(H * .22 + n * 15) + '" text-anchor="end">' + s + '</text>';
      }).join('') + '</g>';
    }
    /* which way round: the picture is close, so a small cross says where the head, the abdomen, the back and the front of the body are */
    if (ribs > .04 && A.size()[0] > 430 && A.size()[1] > 400) {
      var cx0 = W - 57, cy0 = Math.min(H * .85, H - 84);      /* above the key and the i */
      out += '<g class="c3o" opacity="' + n1(ribs * 100) / 100 + '"><path d="M' + n1(cx0 - 13) + ' ' + n1(cy0) + 'h26M' + n1(cx0) + ' ' + n1(cy0 - 13) + 'v26"/>' +
        [['head', 0, -18, 'middle'], ['abdomen', 0, 27, 'middle'], ['back', -17, 4, 'end'], ['front', 17, 4, 'start']].map(function (x) { return '<text x="' + n1(cx0 + x[1]) + '" y="' + n1(cy0 + x[2]) + '" text-anchor="' + x[3] + '">' + x[0] + '</text>'; }).join('') + '</g>';
    }
    return out;
  }
  function nearest(g, x0, y0, z0) {
    var key = [g, x0, y0, z0].join(' ');
    return function (A) {
      var m = A.__near || (A.__near = {});
      if (m[key] == null) m[key] = A.find(g, function (x, y, z) { return -((x - x0) * (x - x0) + (y - y0) * (y - y0) + (z - z0) * (z - z0)); });
      return m[key];
    };
  }
  var MOVES = {
    ribs: [{ g: 'sternum', i: nearest('sternum', 0, .04, 1), by: nearest('sternum', 0, .5, .95), on: true, dx: .012, dy: 0, len: .15 }],
    dome: [{ g: 'diaphragm', i: nearest('diaphragm', -.35, .05, .1), by: nearest('diaphragm', -.35, .05, .2), dx: .02, dy: .03, len: .1 }],
    whole: [{ g: 'diaphragm', i: nearest('diaphragm', -.8, .0, .05), by: nearest('diaphragm', -.8, .0, .05), dx: 0, dy: .1, len: .085 }, { g: 'diaphragm', i: nearest('diaphragm', .85, -.1, .05), by: nearest('diaphragm', .85, -.1, .05), dx: 0, dy: .1, len: .085 },
      { g: 'rib', i: nearest('rib', -1.31, -.25, 0), by: nearest('rib', -1.31, -.25, 0), dx: -.04, dy: -.02, len: .085 }, { g: 'rib', i: nearest('rib', 1.31, -.25, 0), by: nearest('rib', 1.31, -.25, 0), dx: .04, dy: -.02, len: .085 }]
  };

  /* The three muscles, always in view: what each is doing now, with one bundle of fibres that is short and thick while contracted and
     long and thin while relaxed. The drawn bundle is a sign, not a measure. */
  function muscles() {
    var ROWS = [['dia', 'Diaphragm'], ['ext', 'External intercostal muscles'], ['int', 'Internal intercostal muscles']];
    var box = h('div', 'c3m', ROWS.map(function (r) {
      return '<div class="c3m__i c3m__i--' + r[0] + '" data-m="' + r[0] + '"><svg class="c3m__f" viewBox="0 0 66 18" aria-hidden="true"><rect class="c3m__e" x="1" y="1" width="3" height="16" rx="1"/><path class="c3m__b"/><rect class="c3m__e c3m__e--r" y="1" width="3" height="16" rx="1"/></svg>' +
        '<span class="c3m__t"><span class="c3m__n">' + r[1] + '</span><b class="c3m__w"></b></span></div>';
    }).join(''));
    var parts = {};
    ROWS.forEach(function (r) {
      var el = box.querySelector('[data-m="' + r[0] + '"]');
      parts[r[0]] = { el: el, b: el.querySelector('.c3m__b'), e: el.querySelector('.c3m__e--r'), w: el.querySelector('.c3m__w') };
    });
    function show(c, rate) {
      ROWS.forEach(function (r) {
        var k = r[0], p = parts[k], v = c[k], m = rate ? rate[k] : 0, L = 58 - 19 * v, x1 = 4 + L, th = 2 + 1.7 * v, d = '';
        [4.6, 9, 13.4].forEach(function (y) { var bow = (y - 9) * .42 * v; d += 'M4 ' + y + 'Q' + n1(4 + L / 2) + ' ' + n1(y + bow) + ' ' + n1(x1) + ' ' + y; });
        p.b.setAttribute('d', d); p.b.setAttribute('stroke-width', n1(th));
        p.e.setAttribute('x', n1(x1));
        var word = m > .006 ? 'contracting' : m < -.006 ? 'relaxing' : v > .5 ? 'contracted' : 'relaxed';
        if (p.w.textContent !== word) p.w.textContent = word;
        p.el.setAttribute('data-s', word.indexOf('contract') === 0 ? 'on' : 'off');
        p.el.style.setProperty('--c3m', n1(v * 100) / 100);
      });
    }
    show({ dia: 0, ext: 0, int: 0 });
    return { el: box, show: show };
  }

  /* the new space above the dome: half-way between where the top of the dome was and where it is now */
  function gapAt(A, an) {
    var g = A.groups[an[0]], j = an[1] * 3, rest = new A.THREE.Vector3(g.pos[j], g.pos[j + 1], g.pos[j + 2]);
    var c = A.onCanvas(A.vertexAt(an[0], an[1]).lerp(rest, .5));
    return { x: c[0], y: c[1] };
  }

  /* the key of the moving picture: a drawn sign for each thing on the screen now. Every sign keeps its place, so nothing jumps */
  function keyRow(extra) {      /* what else the open chest shows: the film's dots of air, or the station's arrows of air */
    var ITEMS = [['pale', 'relaxed'], ['deep', 'contracted'], ['rest', 'place at rest'], ['fib', 'one fibre'], ['pull', 'pull'], ['move', 'movement'], ['air', 'air'], ['airin', 'air in'], ['airout', 'air out']];
    var ON = { whole: ['pale', 'deep', 'move'], dome: ['pale', 'deep', 'rest', 'fib', 'pull', 'move'], ribs: ['pale', 'deep', 'rest', 'pull', 'move'], ribsIn: ['pale', 'deep', 'rest', 'pull', 'move'], both: ['pale', 'deep', 'rest', 'pull', 'move'] };
    var box = h('div', 'c3k', ITEMS.map(function (i) { return '<span class="c3k__i" data-k="' + i[0] + '"><i class="c3k__s c3k__s--' + i[0] + '"></i>' + i[1] + '</span>'; }).join(''));
    var was = '';
    function show(m) {
      if (m === was) return; was = m;
      box.setAttribute('data-look', m);     /* the internal muscles are amber: the signs take the colour of the muscle in view */
      Array.prototype.forEach.call(box.children, function (e) { var k = e.getAttribute('data-k'); e.style.visibility = ON[m].indexOf(k) >= 0 || (m === 'whole' && extra.indexOf(k) >= 0) ? '' : 'hidden'; });
    }
    return { el: box, show: show };
  }

  /* where the words stand on the picture: one vertex of each part, chosen so that it stays on that part, in view, in every pose of the
     film (measured by hiding the part and seeing which pixels change: tools/pins.mjs proves it at the stop of every step) */
  function anchors(A) {
    var at = function (x0, y0, z0) { return function (x, y, z) { return -((x - x0) * (x - x0) + (y - y0) * (y - y0) + (z - z0) * (z - z0)); }; };
    return {
      /* cut open, seen from the front */
      trachea: ['airway', A.find('airway', at(.047, 1.634, .033))],
      /* lower down it, for the picture whose buttons stand at the top */
      tr2: ['airway', A.find('airway', at(.04, 1.24, .05))],
      bronchus: ['airway', A.find('airway', at(.599, .755, .302))],
      lung: ['lung', A.find('lung', at(-.87, .888, .189))],
      rib: ['rib', A.find('rib', at(1.173, .355, .117))],
      dia: ['diaphragm', A.find('diaphragm', at(1.117, -.58, -.017))],
      intL: ['int', A.find('int', at(-1.178, .506, .114))],
      extL: ['ext', A.find('ext', at(-1.05, 1.157, -.392))],
      /* the diaphragm alone */
      ten: ['diaphragm', A.find('diaphragm', at(-.6, -.04, -.2))],
      mus: ['diaphragm', A.find('diaphragm', at(-.98, -.62, .46))],
      fix: ['diaphragm', A.head.fibres.diaphragm[4].pts.slice(-1)[0][A.head.fibres.diaphragm[4].pts.slice(-1)[0][2] > .5 ? 1 : 0]],      /* the bone's end of the fibre at the back */
      gap: ['diaphragm', A.find('diaphragm', at(.95, -.258, -.215))],
      /* the ribs from the side: each layer where it shows on both sides of the cut */
      nExt: ['ext', A.find('ext', at(-1.17, .62, -.36))],
      nInt: ['int', A.find('int', at(-1.0, -.2, .78))],
      /* the inner layer where the outer one does not cover it, near the front: in view at rest and in every breath in */
      nIntF: ['int', A.find('int', at(-.89, -.23, .87))],
      nRib: ['rib', A.find('rib', at(-.8, .31, .67))],
      front: ['sternum', A.find('sternum', at(0, .55, .95))]
    };
  }
  /* the middle of the trachea, top to bottom, for the air moving in it */
  function tracheaLine(A) {
    var g = A.groups.airway, levels = [2.05, 1.8, 1.55, 1.3, 1.08], out = [];
    levels.forEach(function (ly) {
      var sx = 0, sz = 0, n = 0;
      for (var i = 0; i < g.n; i++) { var j = i * 3; if (Math.abs(g.pos[j + 1] - ly) < .03 && Math.abs(g.pos[j]) < .22) { sx += g.pos[j]; sz += g.pos[j + 2]; n++; } }
      if (n) out.push([sx / n, ly, sz / n]);
    });
    return out;
  }

  /* ------------------------------------------------------------------ the film ------------------------------------- */
  /* IB lines at the depth of the IB guide (Daniel, 27 Nov 2026: "the IB requires a little bit more"; "ask the other conversations to deepen the IB comments"), each saying only what its statement asks (memory ib-lines-words-against-the-guide): step 5 B3.3.8 and B3.3.3 (HL), step 6 B3.1.5 (abdominal muscles) and B3.1.6 (lung volumes) */
  var STEPS = [
    { t: 0, h: 'At rest', p: [['ig', 'The front of the chest is **removed** so that you can see inside. The **pressure** in the thorax is **equal** to **atmospheric pressure** (the air pressure outside), so **no air moves**.'], ['ig', 'Under the chest, the small chest shows the **space** inside the thorax: its **volume**. The dashed line is the space at rest.']] },
    { t: 3.2, still: 11.2, h: 'Inspiration: the diaphragm', p: [['ig', 'The diaphragm **contracts** and **flattens**: it moves down.', 'card'], ['ig', 'The **muscle fibres** of the diaphragm become **shorter** and pull the white **tendon** (strong tissue, not muscle) down.'], ['ig', 'The **volume of the thorax increases** and the **pressure decreases** below atmospheric pressure. **Air moves into the lungs**, down the **pressure gradient**, until the two pressures are **equal**.', 'card']] },
    { t: 12.6, still: 17.2, h: 'Expiration: the diaphragm', p: [['ig', 'The **muscle fibres** of the diaphragm **relax** and become **longer**.'], ['ig', 'The diaphragm becomes **dome-shaped** (moves up). The **volume of the thorax decreases** and the **pressure increases** above atmospheric pressure, so **air moves out of the lungs**.', 'card']] },
    { t: 19, still: 27, h: 'Inspiration: the ribs', p: [['ig', 'The **external intercostal muscles contract** and the internal intercostal muscles relax. The **ribs move upwards and outwards**.', 'card'], ['ig', 'The external intercostal muscles contract **at the same time as the diaphragm**. Their fibres slope down and **forward**, and pull each rib **up** towards the rib above. Each rib is joined to the **backbone** at the back, so the pull moves the front of the rib **upwards and outwards**. The movement of the ribs **also increases the volume of the thorax**.'], ['ig', 'The external intercostal muscles **cover** most of the internal intercostal muscles. The internal ones show only near the front of the chest.']] },
    { t: 28.6, still: 33.2, h: 'Expiration: the ribs', p: [['ig', 'The **external intercostal muscles relax** and the **internal intercostal muscles contract**. The **ribs move downwards and inwards**.', 'card'], ['ig', 'The fibres of the internal intercostal muscles slope the **opposite way**, down and **backward**, and pull each rib **down** towards the rib below. The movement of the ribs also **decreases the volume of the thorax**.'], ['ig', 'In the picture the external muscles are then **removed**, so that you can see the internal muscles under them.'], ['ibhl', 'The external and internal intercostal muscles are an example of **antagonistic muscle action**. Muscle tissue can exert force only when it contracts, so the ribcage needs one layer of muscle to raise it and another layer to lower it. The fibres of the two layers lie in **different directions**, so the two layers move the ribcage in **opposite directions**. When one layer contracts, the contraction stretches the other layer, and the stretched layer stores **potential energy** in **titin**, a very large protein in the **sarcomeres**. When the first layer relaxes, titin helps the stretched sarcomeres **recoil**. Titin also prevents the sarcomeres from **overstretching**.']] },
    { t: 34.8, still: 40.4, h: 'Breathing out hard', p: [['ig', 'To breathe out **hard**, the **internal intercostal muscles contract more strongly** and pull the **ribs further downwards and inwards**. The **volume decreases** more, so **more air is forced out**.', 'card'], ['ig', 'The external muscles are still **removed** from the picture.'], ['ib', 'IB Biology adds the **abdominal muscles**. In forced expiration, the abdominal muscles contract and push the organs of the abdomen upwards against the diaphragm, so the diaphragm rises further and the volume of the thorax decreases more. During inspiration, the abdominal muscles relax.'], ['ib', 'The volume of air that moves into or out of the lungs in one normal breath is the **tidal volume**. After a normal expiration, a further volume can still be expired: the **expiratory reserve volume**. After a normal inspiration, a further volume can still be inspired: the **inspiratory reserve volume**. The **vital capacity** is the largest volume of air that can be expired after a maximum inspiration: the sum of the tidal volume and the two reserve volumes.']] }
  ];
  var M = [0, 3.2, 12.6, 19, 28.6, 34.8, 41.6];
  /* how long each step's picture really moves, in the model's seconds */
  var MOTION = { 'Breathing in and breathing out': [2.65, 9.25, 6.35, 9.25, 6.15, 6.65] };
  /* Two whole breaths, each watched from one place: at the diaphragm, then at the ribs. In both, the diaphragm and the external intercostal
     muscles contract TOGETHER (0610/21/O/N/21 Q20): the row of muscles under the picture shows all three at every moment */
  var RQ = [[6.8, 12.4, 0, 1], [13, 18.6, 1, 0], [23, 28.2, 0, 1], [29, 34.4, 1, 0], [36.6, 41.4, 0, -.35]];
  var RD = RQ;
  var RI = [[13, 13.6, 0, .6], [18.6, 18.92, .6, 0], [29, 29.6, 0, .6], [34.4, 34.72, .6, 0], [36.4, 37, 0, 1]];      /* they contract until the air stops */
  /* the arrows: the pull comes as its muscle begins to contract and goes as soon as it begins to relax; the movement follows it (cause, then effect)
     and goes when the movement stops, while the held muscle still pulls */
  var PA = { dia: [[6.9, 7.5, 0, 1], [12.75, 13, 1, 0]], ext: [[23.05, 23.65, 0, 1], [28.75, 29, 1, 0]], int: [[30.4, 30.85, 0, 1], [34.15, 34.4, 1, 0], [36.5, 37.1, 0, 1]],
    mv: [[7.5, 8.1, 0, 1], [11.9, 12.4, 1, 0], [13.3, 13.9, 0, 1], [18.1, 18.6, 1, 0], [23.65, 24.25, 0, 1], [27.7, 28.2, 1, 0], [29.75, 30.35, 0, 1], [33.9, 34.4, 1, 0], [37.1, 37.7, 0, 1], [40.9, 41.4, 1, 0]] };
  function actAt(t) { return { dia: ramp(PA.dia, t), ext: ramp(PA.ext, t), int: ramp(PA.int, t), mv: ramp(PA.mv, t), dir: t < 12.97 || (t > 20 && t < 28.97) ? 1 : -1 }; }
  var qAt = function (t) { return ramp(RQ, t, glide); }, dAt = function (t) { return ramp(RD, t, glide); }, iAt = function (t) { return ramp(RI, t); }, xAt = function (t) { return drive(qAt(t), qAt(t + .02) < qAt(t - .02) - 1e-7); };
  /* the camera's journey: which look, from when to when. The diaphragm is named and held still before it contracts, so that a reader can
     see first which part is muscle and which is tendon. Breathing in, the external muscles are whole; breathing out, they relax and are then removed */
  var SHOTS = [['whole', 'dome', 3.3, 4.8], ['dome', 'ribs', 19.1, 20.7], ['ribs', 'ribsIn', 30.2, 31.2]];
  function shotAt(t) {
    var a = 'whole';
    for (var i = 0; i < SHOTS.length; i++) {
      var S = SHOTS[i];
      if (t >= S[3]) a = S[1];
      else if (t > S[2]) return { a: S[0], b: S[1], k: seg(t, S[2], S[3]) };
      else break;
    }
    return { a: a, b: a, k: 1 };
  }

  function breath(spec) {
    var title = spec.title || 'Breathing in and breathing out';
    var S = K.shell(spec, 'br', title, 'A real human chest, cut open from the front, breathing in and out.', []);
    var svg = S.svg;
    var bg = document.createElementNS(NS, 'rect'); bg.setAttribute('class', 'br__bg'); svg.appendChild(bg);
    var model = document.createElementNS(NS, 'g'); svg.appendChild(model);
    var cr = document.createElementNS(NS, 'rect');
    var gFib = document.createElementNS(NS, 'g'); svg.appendChild(gFib);
    var gAir = document.createElementNS(NS, 'g'); gAir.setAttribute('class', 'br__airg'); svg.appendChild(gAir);
    var gLab = document.createElementNS(NS, 'g'); svg.appendChild(gLab);
    var host = h('div', 'br__c3'); S.fig.insertBefore(host, svg);
    var KEYR = keyRow(['air']); S.fig.appendChild(KEYR.el);
    var MS = muscles(); S.fig.appendChild(MS.el);
    var G = gauges(); S.fig.appendChild(G.el);
    var WIN = { x0: 0, x1: 600, y0: 0, y1: 640 };
    var lay = null, narrow = false, key = K.pinKey(S), A = null, AN = null;
    var T = K.timeline(M, null, MOTION, title), clock = T.clock;

    function volAt(t) { return A ? A.volumeAt(qAt(t), dAt(t)) : qAt(t) * .5 + dAt(t) * .5; }
    function labelsAt(t) {
      /* the names come once the front of the chest has been cut away */
      if (!A || t < 2.6) return [];
      /* no names while the camera moves: each would stand on the wrong part */
      var sh = shotAt(t); if (sh.k < 1 && !sameCamera(sh.a, sh.b)) return [];
      var it = [], at = sh.k < .5 ? sh.a : sh.b;
      function put(id, text, an, sd) {
        var p = A.project(an[0], an[1], false), W = A.size()[0] || 1;
        it.push({ id: id, text: text, x: p.x / W * WIN.x1, y: p.y / (A.size()[1] || 1) * WIN.y1, side: sd });
      }
      if (at === 'dome') {
        /* the last names of a breath out are those of the part at rest: nothing is moving any more */
        put('ten', t < 6.85 ? 'central tendon: does not contract' : t < 12.9 ? 'tendon: pulled down' : t < 18.62 ? 'tendon moves up' : 'central tendon', AN.ten, 'L');
        put('mus', t < 6.85 ? 'muscle fibres of the diaphragm' : t < 12.9 ? 'muscle fibres contract: they become shorter' : t < 18.62 ? 'muscle fibres relax: they become longer' : 'muscle fibres: relaxed', AN.mus, 'R');
        if (t < 6.85) put('fix', 'fixed to the lower ribs', AN.fix, 'L');
        if (t < 12.9 && dAt(t) > .28) { var gp = gapAt(A, AN.gap), S0 = A.size(); it.push({ id: 'gap', text: 'more space: larger volume', x: gp.x / (S0[0] || 1) * WIN.x1, y: gp.y / (S0[1] || 1) * WIN.y1, side: 'L' }); }
      } else if (at === 'ribs') {
        var out = t >= 28.9;
        put('nExt', out ? 'external intercostal muscles relax' : t < 23.05 ? 'external intercostal muscles: the outer layer' : 'external intercostal muscles contract', AN.nExt, 'L');
        put('nIntF', out ? 'internal intercostal muscles contract' : t < 23.05 ? 'internal intercostal muscles: the inner layer' : 'internal intercostal muscles relax', AN.nIntF, 'R');
        put('nRib', t < 23.05 ? 'rib' : out ? 'ribs: downwards and inwards' : 'ribs: upwards and outwards', AN.nRib, 'R');
        if (t < 23.05) put('front', 'front of the chest', AN.front, 'R');
      } else if (at === 'ribsIn' || at === 'both') {
        /* at rest again, the layer is named as relaxed: nothing is moving any more */
        var hard = t >= 34.8, rest = !hard && t >= 34.42, slack = rest && t < 34.72;
        put('nInt', hard && t < 36.45 ? 'internal intercostal muscles' : slack ? 'internal intercostal muscles relax' : rest ? 'internal intercostal muscles: relaxed' : 'internal intercostal muscles contract', AN.nInt, 'R');
        put('nRib', rest || (hard && t < 36.6) ? 'rib' : hard ? 'ribs: further downwards and inwards' : 'ribs: downwards and inwards', AN.nRib, 'R');
      } else {
        put('trachea', 'trachea', AN.trachea, 'R');
        put('bronchus', 'bronchus', AN.bronchus, 'R');
        put('lung', 'lung', AN.lung, 'L');
        put('rib', 'rib', AN.rib, 'R');
        put('dia', 'diaphragm', AN.dia, 'R');
      }
      return it;
    }

    /* the air: dots in the trachea whose place is the volume itself, so they move exactly when and as far as the volume changes */
    var line = null;
    function airDots(v) {
      if (!A || !line || line.length < 2) return '';
      var cam = A.camera, W = A.size()[0], H = A.size()[1]; if (!W) return '';
      var P = line.map(function (p) { var q = new A.THREE.Vector3(p[0], p[1], p[2]).project(cam); return [(q.x + 1) / 2 * WIN.x1, (1 - q.y) / 2 * WIN.y1]; });
      var out = '', n = 13;
      for (var i = 0; i < n; i++) {
        var u = ((i + .5) / n + v * 1.6) % 1; if (u < 0) u += 1;
        var a = u * (P.length - 1), k = Math.min(P.length - 2, Math.floor(a)), f = a - k;
        var x = lerp(P[k][0], P[k + 1][0], f) + Math.sin(i * 2.4) * 5, y = lerp(P[k][1], P[k + 1][1], f);
        var edge = Math.min(u, 1 - u) * 9, op = Math.min(1, edge);
        out += '<circle class="br__air" cx="' + n1(x) + '" cy="' + n1(y) + '" r="3.1" opacity="' + n1(op * 100) / 100 + '"/>';
      }
      return out;
    }

    var memo = {};
    var itemsAt = K.itemsOf(function () { return lay; }, function (tt) { var t = clock(tt); return labelsAt(t); }, true);
    function draw(tt, still) {
      var t = clock(tt);
      var q = qAt(t), d = dAt(t), ci = iAt(t), sh = shotAt(t);
      if (still && t > 28.6 && t < 34.8) sh = { a: 'both', b: 'both', k: 1 };
      var dt = .04, rateAt = function (x) { return (volAt(x + dt) - volAt(x - dt)) / (2 * dt); }, rate = rateAt(t);
      G.show(volAt(t), rate, (rateAt(t + dt) - rateAt(t - dt)) / (2 * dt));
      var cx = xAt(t), c = contracted(q, d, ci, cx), c0 = contracted(qAt(t - dt), dAt(t - dt), iAt(t - dt), xAt(t - dt)), c1 = contracted(qAt(t + dt), dAt(t + dt), iAt(t + dt), xAt(t + dt));
      var ri = (c1.int - c0.int) / (2 * dt); if (ci > .3 && ri > -.006 && qAt(t + dt) < qAt(t - dt) - 1e-4) ri = .05;      /* it pulls while the ribs still go down: contracting */
      MS.show(c, { dia: (c1.dia - c0.dia) / (2 * dt), ext: (c1.ext - c0.ext) / (2 * dt), int: ri });
      var act = actAt(t); KEYR.show(sh.k < .5 ? sh.a : sh.b);
      if (!A) return;
      pose(A, q, d, ci, cx);
      look(A, sh.a, sh.b, sh.k);
      /* step 1: the front of the chest is cut away so that you can see inside */
      if (t < 3.2) A.cut(true, lerp(1.05, .1, ease(seg(t, .35, 2.75))));
      ghosts(A, sh.a, sh.b, sh.k, q, d);
      A.now();
      var S_ = A.size();
      gFib.innerHTML = S_[0] ? marks(A, sh.a, sh.b, sh.k, WIN.x1 / S_[0], WIN.y1 / S_[1], act) : '';
      gAir.innerHTML = airDots(volAt(t));
      /* the air is inside the trachea: it is drawn only while the chest is open from the front */
      var open = (sh.a === 'whole' ? 1 - smooth01(sh.k) : 0) + (sh.b === 'whole' ? smooth01(sh.k) : 0);
      if (sh.a === 'whole' && sh.b === 'whole') open = 1;
      if (t < 3.2) open *= seg(t, 1.7, 2.5);      /* once the breastbone in front of it has been removed */
      gAir.style.opacity = String(n1(open * 100) / 100);
      var items = L.stillItems(still, itemsAt, itemsAt(tt), tt, memo, narrow + '|' + (lay ? lay.f : 0));
      gLab.innerHTML = K.names(lay, items, narrow, key, null, 14);
    }
    var CS = K.withCards(STEPS, spec.cards), sp = L.stepper({ steps: K.readerSteps(CS, T.R), end: T.end, render: draw, flow: T.flow, stills: K.stillsOf(CS, T) });
    K.mount(S, sp, 'br', [], function (D, nar, room) {
      narrow = nar;
      /* in the picture's column the chest fills the whole frame, the names over its two sides and the key on it (Daniel, 23 Nov 2026: "the 3D space is
         very short and not really big"). The names used to take half of the width, and left the chest 262 by 279 px on a laptop */
      var full = !!room && !nar;
      KEYR.el.classList.toggle('c3k--over', full);
      if (full) {
        var w = Math.round(D), band = Math.max(112, Math.round(w * .22));
        WIN.x1 = w; WIN.y1 = room;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + room);
        model.removeAttribute('transform');
        lay = { tall: false, win: WIN, f: 13.5, mL: band + 12, mR: band + 12, inL: band, inR: w - band, inB: 40, vb: { x: 0, y: 0, w: w, h: room, bw: w, bh: room }, to: function (x, y) { return [x, y]; } };
        host.style.left = '0'; host.style.top = '0'; host.style.width = w + 'px'; host.style.height = room + 'px';
        KEYR.el.style.top = (room - 6) + 'px';
      } else {
        WIN.x1 = 600; WIN.y1 = 640;
        KEYR.el.style.top = '';
        var m = K.margins(nar, 22, 18, 130, 130);
        lay = K.frameOf(svg, bg, model, cr, WIN, false, D, m[0], m[1], m[2], m[3], 13.5);
        model.removeAttribute('transform');
        var s = D / lay.vb.w;
        host.style.left = n1(-lay.vb.x * s) + 'px'; host.style.top = n1(-lay.vb.y * s) + 'px';
        host.style.width = n1(lay.vb.bw * s) + 'px'; host.style.height = n1(lay.vb.bh * s) + 'px';
      }
      if (A) { A.resize(); }
    });
    /* the chest loads only when this card is opened */
    var started = false;
    function begin() {
      if (started) return; started = true;
      load(host, { keep: true }).then(function (a) {
        if (!a) return;
        A = a; A.manual(true); A.controls.enabled = false;
        AN = anchors(A); line = tracheaLine(A);
        if (S.box.isConnected) { A.resize(); sp.paint(sp.time()); }
      });
    }
    var io = global.IntersectionObserver ? new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { begin(); io.disconnect(); } }) : null;
    if (io) io.observe(S.fig); else begin();
    S.box.__chest = function () { return A; };
    return S.box;
  }
  L.add('breath', breath);

  global.GasChest = { AIR_ROOM: AIR_ROOM, drive: drive, load: load, gauges: gauges, ramp: ramp, anchors: anchors, tracheaLine: tracheaLine, look: look, pose: pose, ghosts: ghosts, marks: marks, muscles: muscles, keyRow: keyRow, contracted: contracted, gapAt: gapAt, sameCamera: sameCamera };
})(window);
