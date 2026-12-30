/* Motor genérico del recorrido virtual 3D (Three.js r147 + OrbitControls, MIT, locales).
   No contiene datos de ninguna sede: recibe la geometría (assets/models/<sitio>/model.json) y la
   configuración comercial (js/virtual-tour/sites/<sitio>.js). Renderiza bajo demanda, sin bucle
   continuo, y libera GPU, eventos y observadores con dispose().
   Instalaciones: cada sede declara en `site.infrastructure` sus elementos seleccionables (`type`: 'nave',
   'yard' = almacenamiento a la intemperie; ampliable) y qué áreas del modelo (`parts`) los forman.
   Representación neutra: un material por tipo de superficie, igual para todos; el rojo de marca solo para la selección. */
(function (root) {
  'use strict';
  const BRAND_RED = 0xc8102e;

  /* Cede el hilo principal entre tramos de construcción: sin tareas largas que bloqueen la página. */
  const pause = () => new Promise(resolve => (window.scheduler?.yield ? window.scheduler.yield().then(resolve) : setTimeout(resolve, 0)));

  async function create(options) {
    const { THREE: T, host, labelsLayer, model: D, site, onSelect = () => {}, onTour = () => {}, onView = () => {} } = options;
    const calm = Boolean(options.reducedMotion);
    const items = site.infrastructure, itemOf = {}, areaOf = {};
    for (const item of items) for (const id of item.parts) itemOf[id] = item;
    /* Cota de la superficie de un área: plana (lv) o con pendiente lineal en X (`grade`: [x0, y0, x1, y1]). */
    const topOf = area => area.grade ? (x => { const [x0, y0, x1, y1] = area.grade; return y0 + (x - x0) / (x1 - x0) * (y1 - y0); }) : (() => area.lv);
    const centerOf = area => [area.c[0], topOf(area)(area.c[0]), area.c[1]];

    /* ---- Renderizador y escena ---- */
    const rn = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    rn.outputEncoding = T.sRGBEncoding; rn.shadowMap.enabled = true; rn.shadowMap.type = T.PCFSoftShadowMap; rn.shadowMap.autoUpdate = false;
    const small = Math.min(screen.width, screen.height) < 820;
    rn.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
    const cv = rn.domElement; cv.className = 'tour-canvas'; cv.tabIndex = 0;
    cv.setAttribute('role', 'application');
    cv.setAttribute('aria-roledescription', 'Modelo 3D');
    cv.setAttribute('aria-label', `Modelo 3D de ${site.name}. Arrastra o usa las flechas para desplazarte, la rueda o las teclas más y menos para acercar, y selecciona una instalación para ver su ficha.`);
    host.prepend(cv);
    const sc = new T.Scene(); sc.background = new T.Color(0xe7ebef);
    const cam = new T.PerspectiveCamera(38, 1, 1, 2500);
    const oc = new T.OrbitControls(cam, cv);
    oc.maxPolarAngle = 1.5; oc.minDistance = site.camera.minDistance; oc.maxDistance = site.camera.maxDistance; oc.screenSpacePanning = false;
    oc.enableDamping = false;
    sc.add(new T.HemisphereLight(0xffffff, 0xb8b4aa, 0.58));
    const sun = new T.DirectionalLight(0xfff4e2, 0.5); sun.position.set(-150, 260, 85); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -210, right: 210, top: 190, bottom: -190, near: 20, far: 640 });
    const shadowSize = small ? 2048 : 4096; sun.shadow.mapSize.set(shadowSize, shadowSize); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12; sc.add(sun);

    const materials = [];
    const mat = (c, o = {}) => { const m = new T.MeshLambertMaterial({ color: c, ...o }); materials.push(m); return m; };
    const M = {
      truck: mat(0xeeeeea), cab: mat(0x8a8f94), car: mat(0x8d9196), wall: mat(0xf4f3ef), low: mat(0xe3e1da), per: mat(0xb9b6ac),
      col: mat(0x8f8d86), glass: mat(0x9fb0b8, { transparent: true, opacity: 0.75 }), up: mat(0x5b6168), beam: mat(0x7c828a),
      deck: mat(0xcfcdc5), ground: mat(0xcfcdc5), pave: mat(0xbdbbb2), cage: mat(0x6f6e69, { transparent: true, opacity: 0.35 }),
      roof: mat(0xb4bec3, { transparent: true, opacity: 0.95, side: T.DoubleSide }), floor: mat(0xd6d4cd), volume: mat(0xbdbcb6), tent: mat(0xdcdad3),
      yard: mat(0xc6c5bf), curb: mat(0xa9a79f)
    };

    /* ---- Utilidades de geometría (mismo trazado que el modelo de trabajo) ---- */
    const Acc = () => {
      const p = [], n = [];
      return {
        p, n,
        t(a, b, c, d) {
          const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if (x * d[0] + y * d[1] + z * d[2] < 0) [b, c] = [c, b];
          p.push(...a, ...b, ...c); n.push(...d, ...d, ...d);
        },
        geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g; }
      };
    };
    const quad = (A, q, y0, y1) => {
      if (y1 - y0 < 0.02) return;
      const mx = (q[0] + q[2] + q[4] + q[6]) / 4, mz = (q[1] + q[3] + q[5] + q[7]) / 4, P = (i, y) => [q[i * 2], y, q[i * 2 + 1]];
      for (const [y, d] of [[y1, 1], [y0, -1]]) { A.t(P(0, y), P(1, y), P(2, y), [0, d, 0]); A.t(P(0, y), P(2, y), P(3, y), [0, d, 0]); }
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, a = P(i, y0), b = P(j, y0), c = P(j, y1), e = P(i, y1);
        let nx = b[2] - a[2], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        if (nx * ((a[0] + b[0]) / 2 - mx) + nz * ((a[2] + b[2]) / 2 - mz) < 0) { nx = -nx; nz = -nz; }
        A.t(a, b, c, [nx, 0, nz]); A.t(a, c, e, [nx, 0, nz]);
      }
    };
    const bx = (A, x0, z0, x1, z1, y0, y1) => quad(A, [x0, z0, x1, z0, x1, z1, x0, z1], y0, y1);
    const slab = (A, rings, top, bot) => {
      const v = rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new T.Vector2(r[i], r[i + 1])); return o; });
      const f = T.ShapeUtils.triangulateShape(v[0], v.slice(1)), a = v.flat();
      const ty = typeof top === 'function' ? top : () => top;
      for (const t of f) A.t(...t.map(i => [a[i].x, ty(a[i].x), a[i].y]), [0, 1, 0]);
      for (const r of v) {
        const cw = T.ShapeUtils.isClockWise(r);
        r.forEach((p, i) => {
          const b = r[(i + 1) % r.length]; let nx = b.y - p.y, nz = p.x - b.x; const l = Math.hypot(nx, nz) || 1; const s = (r === v[0]) === cw ? -1 : 1; nx *= s / l; nz *= s / l;
          A.t([p.x, bot, p.y], [b.x, bot, b.y], [b.x, ty(b.x), b.y], [nx, 0, nz]); A.t([p.x, bot, p.y], [b.x, ty(b.x), b.y], [p.x, ty(p.x), p.y], [nx, 0, nz]);
        });
      }
    };
    /* Contorno de un polígono a una altura que sigue la superficie (tramos de ≤ 10 m). */
    const outline = (A, ring, yAt, w, h) => {
      for (let k = 0; k < ring.length; k += 2) {
        const a = [ring[k], ring[k + 1]], b = [ring[(k + 2) % ring.length], ring[(k + 3) % ring.length]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.ceil(d / 10);
        const ux = (b[0] - a[0]) / d * w, uz = (b[1] - a[1]) / d * w;
        for (let i = 0; i < n; i++) {
          const s0 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], s1 = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], y = yAt((s0[0] + s1[0]) / 2);
          quad(A, [s0[0] - ux - uz, s0[1] - uz + ux, s1[0] + ux - uz, s1[1] + uz + ux, s1[0] + ux + uz, s1[1] + uz - ux, s0[0] - ux + uz, s0[1] - uz - ux], y, y + h);
        }
      }
    };
    const soup = (A, p, up) => {
      for (let i = 0; i < p.length; i += 9) {
        const a = p.slice(i, i + 3), b = p.slice(i + 3, i + 6), c = p.slice(i + 6, i + 9);
        let x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const l = Math.hypot(x, y, z) || 1; if (up && y < 0) { x = -x; y = -y; z = -z; }
        A.t(a, b, c, [x / l, y / l, z / l]);
      }
    };
    const mesh = (A, m, g, name) => {
      if (!A.p.length) return null;
      const o = new T.Mesh(A.geo(), m); o.castShadow = !m.transparent; o.receiveShadow = true; if (name) o.name = name; g.add(o); return o;
    };
    const grp = n => { const g = new T.Group(); g.name = n; sc.add(g); return g; };
    const G = { terrain: grp('terreno'), floors: grp('pisos'), tents: grp('estructuras'), walls: grp('muros'), upper: grp('segundo piso'), vehicles: grp('vehiculos'), racks: grp('racks'), roofs: grp('techos'), sel: grp('seleccion') };

    let disposed = false; const alive = async () => { await pause(); if (disposed) throw new Error('disposed'); };
    await alive();
    /* Terreno, losas y rampas */
    {
      const A = Acc(), Z = Acc(); soup(A, D.terrain, true); mesh(A, M.ground, G.terrain, 'terreno');
      for (const e of D.slabs) quad(Z, e.slice(2), e[0], e[1]);
      for (const r of D.ramps) {
        const q = r.q, y = x => r.l0 + (r.l1 - r.l0) * (x - r.s) / (r.e - r.s), P = (i, b) => [q[2 * i], b ? -0.5 : y(q[2 * i]), q[2 * i + 1]];
        Z.t(P(0), P(1), P(2), [0, 1, 0]); Z.t(P(0), P(2), P(3), [0, 1, 0]);
        for (const [i, j, s] of [[0, 1, -1], [3, 2, 1]]) { Z.t(P(i), P(j), P(j, 1), [0, 0, s]); Z.t(P(i), P(j, 1), P(i, 1), [0, 0, s]); }
      }
      mesh(Z, M.pave, G.terrain, 'losas');
    }
    /* Áreas: instalaciones seleccionables (material único y neutro por tipo), volúmenes y estructuras sin nombre */
    await alive();
    const pick = [];
    for (const [index, area] of D.areas.entries()) {
      if (index && index % 8 === 0) await alive();
      areaOf[area.id] = area; const A = Acc();
      if (area.kind === 'tent') { soup(A, area.tri, true); const o = mesh(A, M.tent, G.tents); if (o) o.castShadow = false; continue; }
      if (area.kind === 'yard') {
        const top = topOf(area), K = Acc();
        for (const p of area.p) { slab(A, p, x => top(x) + 0.06, -0.5); for (const ring of p) outline(K, ring, x => top(x) + 0.06, 0.18, 0.12); }
        const c = mesh(K, M.curb, G.floors); if (c) c.castShadow = false;
      } else for (const p of area.p) slab(A, p, area.lv + 0.01, area.kind === 'upper' ? area.lv - 0.02 : -0.5);
      const o = mesh(A, area.kind === 'nave' ? M.floor : area.kind === 'yard' ? M.yard : M.volume, area.kind === 'upper' ? G.upper : G.floors);
      if (o && area.kind === 'yard') o.castShadow = false;
      if (o && itemOf[area.id]) { o.userData.item = itemOf[area.id].id; pick.push(o); }
    }
    await alive();
    /* Muros, columnas, vidrios y segundo piso */
    {
      const W = Acc(), L = Acc(), P = Acc(), K = Acc(), X = Acc(), J = Acc();
      for (const w of D.walls) { const [k, b, y0, t] = w, q = w.slice(4), y1 = t ?? b + (k === 'P' ? 3 : 2.6); if (y1 > y0) quad(k === 'A' || k === 'B' ? W : k === 'P' ? P : k === 'C' ? J : L, q, y0, y1); }
      for (const w of D.columns) quad(K, w.slice(4), w[2], w[3]);
      for (const w of D.glass) quad(X, w.slice(4), w[2], w[3]);
      mesh(W, M.wall, G.walls); mesh(L, M.low, G.walls); mesh(P, M.per, G.walls); mesh(K, M.col, G.walls); mesh(X, M.glass, G.walls); mesh(J, M.cage, G.walls);
      const u = D.upper, U = Acc(), Y = Acc(), Z = Acc();
      for (const s of u.slabs) quad(Z, s.slice(2), s[0], s[1]);
      for (const s of u.columns) quad(Z, s.slice(2), s[0], s[1]);
      for (const w of u.walls) quad(U, w.slice(3), w[1], w[2]);
      for (const w of u.glass) quad(Y, w.slice(3), w[1], w[2]);
      mesh(Z, M.deck, G.upper); mesh(U, M.low, G.upper); mesh(Y, M.glass, G.upper);
    }
    await alive();
    /* Vehículos de referencia de escala */
    if (site.illustrative.vehicles) {
      const A = Acc(), B = Acc(), C = Acc(), K = Acc();
      for (const [k, x0, z0, x1, z1, d, y] of D.vehicles) {
        if (k === 'c') { const n = (z1 - z0) * 0.24; bx(C, x0, z0, x1, z1, y + 0.25, y + 0.85); bx(C, x0 + 0.12, z0 + n, x1 - 0.12, z1 - n, y + 0.85, y + 1.45); continue; }
        bx(A, x0, z0, x1, z1, y + 1.15, y + 4); const e = 0.25, c = 3.4; let q;
        if (d === 'w') q = [x0 - c - e, z0 + 0.1, x0 - e, z1 - 0.1]; else if (d === 'e') q = [x1 + e, z0 + 0.1, x1 + c + e, z1 - 0.1]; else q = [x0 + 0.1, z0 - c - e, x1 - 0.1, z0 - e];
        bx(B, ...q, y + 0.6, y + 3.3);
        const h = d === 'n';
        for (const f of [0.12, 0.2, 0.28, 0.8]) { const L = h ? z1 - z0 : x1 - x0, p = d === 'w' ? x1 - L * f : d === 'e' ? x0 + L * f : z1 - L * f; h ? bx(K, x0 + 0.1, p - 0.5, x1 - 0.1, p + 0.5, y + 0.05, y + 1.05) : bx(K, p - 0.5, z0 + 0.1, p + 0.5, z1 - 0.1, y + 0.05, y + 1.05); }
        if (h) bx(K, x0 + 0.7, z0 - 2.8, x1 - 0.7, z1, y + 0.95, y + 1.15); else bx(K, d === 'w' ? x0 - 2.8 : x0, z0 + 0.8, d === 'e' ? x1 + 2.8 : x1, z1 - 0.8, y + 0.95, y + 1.15);
      }
      mesh(A, M.truck, G.vehicles); mesh(B, M.cab, G.vehicles); mesh(C, M.car, G.vehicles); mesh(K, M.col, G.vehicles);
    }
    await alive();
    /* Racks: solo estructura (parantes y vigas), sin mercancía. Ilustrativos. */
    if (site.illustrative.racks && D.racks.length) {
      const U = Acc(), B = Acc(), HR = 10, nl = Math.round(HR / 1.8), e = HR / nl;
      for (const [lv, x0, z0, x1, z1] of D.racks) {
        const rows = z1 - z0 > 1.6 ? [[z0, z0 + (z1 - z0) / 2 - 0.08], [z0 + (z1 - z0) / 2 + 0.08, z1]] : [[z0, z1]], c = Math.round((x1 - x0) / 2.7), w = (x1 - x0) / c;
        for (const [a, b] of rows) {
          for (let i = 0; i <= c; i++) for (const z of [a, b - 0.09]) bx(U, x0 + i * w - 0.05, z, x0 + i * w + 0.05, z + 0.09, lv, lv + HR);
          for (let k = 1; k <= nl; k++) for (const z of [a, b - 0.06]) bx(B, x0, z, x1, z + 0.06, lv + k * e - 0.12, lv + k * e);
        }
      }
      mesh(U, M.up, G.racks); mesh(B, M.beam, G.racks);
    }
    /* Techos */
    {
      const A = Acc(); for (const f of D.roofs) soup(A, f); for (const b of D.extraRoofs) bx(A, ...b); mesh(A, M.roof, G.roofs, 'techos');
    }
    G.roofs.visible = false;

    /* ---- Rótulos HTML (sin cifras) ---- */
    const vv = new T.Vector3(), labels = [];
    const makeLabel = (text, cls) => { const e = document.createElement('span'); e.className = 'tour-label' + (cls ? ' ' + cls : ''); e.textContent = text; e.setAttribute('aria-hidden', 'true'); return e; };
    for (const item of items) { const a = areaOf[item.parts[0]]; if (a) { const [x, y, z] = centerOf(a); labels.push({ e: makeLabel(item.label || item.name), x, z, y: y + (item.type === 'yard' ? 2 : 4), p: 3, id: item.id }); } }
    for (const m of D.marks) if (site.marks[m.key]) labels.push({ e: makeLabel(site.marks[m.key], 'is-minor'), x: m.x, z: m.z, y: m.y, p: 1 });
    labelsLayer.replaceChildren(...labels.map(l => l.e));
    const S = { sel: null, hov: null };
    const place = () => {
      const w = host.clientWidth, h = host.clientHeight, used = [];
      for (const l of labels) {
        l.w = l.w || l.e.offsetWidth || 90; l.h = l.h || l.e.offsetHeight || 22;
        vv.set(l.x, l.y, l.z); l.d = vv.distanceTo(cam.position); vv.project(cam);
        l.sx = (vv.x + 1) * w / 2; l.sy = (1 - vv.y) * h / 2;
        l.k = vv.z < 1 && l.sx > 0 && l.sx < w && l.sy > 0 && l.sy < h && (l.p >= 3 || l.d < 300);
      }
      for (const l of [...labels].sort((a, b) => (b.id === S.sel) - (a.id === S.sel) || b.p - a.p)) {
        const box = [l.sx - l.w / 2, l.sy - l.h / 2, l.sx + l.w / 2, l.sy + l.h / 2];
        const k = l.k && !used.some(u => u[0] < box[2] && u[2] > box[0] && u[1] < box[3] && u[3] > box[1]);
        l.e.hidden = !k;
        if (k) { used.push(box); l.e.style.transform = `translate(${l.sx}px,${l.sy}px) translate(-50%,-50%)`; l.e.classList.toggle('is-active', Boolean(l.id) && (l.id === S.sel || l.id === S.hov)); }
      }
    };

    /* ---- Render bajo demanda ---- */
    let q = 0;
    const draw = () => { if (!q && !disposed) q = requestAnimationFrame(() => { q = 0; rn.render(sc, cam); place(); }); };
    const shade = () => { rn.shadowMap.needsUpdate = true; draw(); };
    oc.addEventListener('change', draw);
    const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; rn.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };

    let an = 0;
    const fly = (tx, tz, ty, dist, pol, az = 0.32, ms = 1100) => {
      cancelAnimationFrame(an); dist *= Math.max(1, 1.3 / cam.aspect); // encuadre en pantallas verticales
      const t1 = new T.Vector3(tx, ty, tz), t0 = oc.target.clone(), s0 = new T.Spherical().setFromVector3(cam.position.clone().sub(t0)), s = performance.now();
      let da = az - s0.theta; da -= Math.round(da / 6.28319) * 6.28319;
      const st = now => {
        const k = calm ? 1 : Math.min(1, Math.max(0, (now - s) / ms)), e = k * k * (3 - 2 * k);
        oc.target.lerpVectors(t0, t1, e); cam.position.setFromSphericalCoords(s0.radius + (dist - s0.radius) * e, s0.phi + (pol - s0.phi) * e, s0.theta + da * e).add(oc.target);
        oc.update(); draw(); if (k < 1) an = requestAnimationFrame(st);
      };
      if (calm) st(s); else an = requestAnimationFrame(st);
    };

    /* Vista general: encuadre propio para pantallas verticales si el sitio lo define. */
    const homeView = () => (cam.aspect < 1 && site.camera.homePortrait) || site.camera.home;

    /* ---- Selección ---- */
    const selMat = new T.MeshBasicMaterial({ color: BRAND_RED, depthTest: false, transparent: true });
    const selFloor = new T.MeshLambertMaterial({ color: 0xf1d5da, transparent: true, opacity: 0.55, depthWrite: false });
    selMat.color.convertSRGBToLinear(); selFloor.color.convertSRGBToLinear(); // colores de marca exactos con salida sRGB
    materials.push(selMat, selFloor);
    const clearSelection = () => { for (const o of [...G.sel.children]) { G.sel.remove(o); o.geometry.dispose(); } };
    const select = (id, go = true) => {
      const n = items.find(item => item.id === id) || null;
      S.sel = n ? n.id : null; clearSelection();
      if (n) {
        const A = Acc(), F = Acc();
        for (const aid of n.parts) {
          const a = areaOf[aid]; if (!a) continue;
          const top = topOf(a), lift = a.kind === 'yard' ? 0.06 : 0;
          for (const p of a.p) {
            slab(F, p, x => top(x) + lift + 0.04, (a.grade ? Math.min(a.grade[1], a.grade[3]) : a.lv) + lift + 0.02);
            outline(A, p[0], x => top(x) + lift + 0.1, n.type === 'yard' ? 0.7 : 0.4, 0.3);
          }
        }
        const f = mesh(F, selFloor, G.sel); if (f) { f.castShadow = false; f.receiveShadow = false; }
        const o = mesh(A, selMat, G.sel); if (o) { o.renderOrder = 9; o.castShadow = false; }
        if (go) {
          const B = n.parts.map(aid => areaOf[aid]?.b).filter(Boolean), x0 = Math.min(...B.map(b => b[0])), z0 = Math.min(...B.map(b => b[1])), x1 = Math.max(...B.map(b => b[2])), z1 = Math.max(...B.map(b => b[3])), s = Math.max(x1 - x0, z1 - z0);
          const cam0 = n.camera || {};
          fly((x0 + x1) / 2, (z0 + z1) / 2 + s * 0.08, topOf(areaOf[n.parts[0]])((x0 + x1) / 2), Math.max(60, s * (cam0.distance ?? 2)), cam0.polar ?? 0.72, cam0.azimuth ?? n.azimuth ?? 0.3);
        }
      }
      draw(); onSelect(S.sel);
    };

    /* ---- Recorrido (solo por acción explícita) ---- */
    let tm = 0, ti = -1;
    /* 'overview' = vista general como paso del recorrido. */
    const order = site.tour.order.filter(id => id === 'overview' || items.some(n => n.id === id));
    const stopTour = (silent) => { const was = ti >= 0; clearTimeout(tm); ti = -1; if (was && !silent) onTour({ active: false }); };
    const step = () => {
      ti++;
      if (ti >= order.length) { stopTour(); select(null, false); fly(...homeView(), 1600); onView('home'); return; }
      if (order[ti] === 'overview') { select(null, false); fly(...homeView(), 1400); } else select(order[ti], true);
      onTour({ active: true, index: ti, total: order.length, ms: site.tour.stepMs, itemId: order[ti] === 'overview' ? null : order[ti] });
      tm = setTimeout(step, site.tour.stepMs);
    };
    const startTour = () => { if (ti >= 0) return; setSpin(false); onView(null); step(); };

    /* ---- Giro automático opcional ---- */
    let spinning = false, sr = 0;
    const loop = () => { if (!spinning || disposed) return; oc.update(); draw(); sr = requestAnimationFrame(loop); };
    const setSpin = v => { spinning = Boolean(v) && !calm; oc.autoRotate = spinning; oc.autoRotateSpeed = 0.7; cancelAnimationFrame(sr); if (spinning) { cancelAnimationFrame(an); loop(); } return spinning; };

    const home = () => { stopTour(); select(null, false); fly(...homeView()); onView('home'); };
    const plan = () => { stopTour(); setSpin(false); select(null, false); fly(...site.camera.plan); onView('plan'); };
    const setRoofs = v => { G.roofs.visible = Boolean(v); shade(); return G.roofs.visible; };

    /* ---- Interacción: ratón, táctil y teclado ---- */
    let dn = null, hv = 0;
    const ray = new T.Raycaster();
    const hit = e => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects(pick)[0]; return h ? h.object.userData.item : null; };
    const interrupt = () => { cancelAnimationFrame(an); stopTour(); if (spinning) { setSpin(false); onView('spin-off'); } };
    const onDown = e => { interrupt(); dn = [e.clientX, e.clientY]; };
    const onUp = e => { const d = dn; dn = null; if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 5) return; const id = hit(e); select(id, Boolean(id)); };
    const onWheel = () => interrupt();
    const onMove = e => {
      if (dn || e.pointerType === 'touch' || hv) return;
      hv = setTimeout(() => { hv = 0; if (disposed) return; const id = hit(e); if (id !== S.hov) { S.hov = id; cv.style.cursor = id ? 'pointer' : 'grab'; draw(); } }, 60);
    };
    const onKey = e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (k) {
        e.preventDefault(); interrupt();
        const s = cam.position.distanceTo(oc.target) * 0.05, a = oc.getAzimuthalAngle(), dx = (k[0] * Math.cos(a) + k[1] * Math.sin(a)) * s, dz = (-k[0] * Math.sin(a) + k[1] * Math.cos(a)) * s;
        cam.position.x += dx; oc.target.x += dx; cam.position.z += dz; oc.target.z += dz; oc.update(); draw();
      } else if (e.key === '+' || e.key === '-' || e.key === '=') {
        e.preventDefault(); interrupt(); cam.position.lerp(oc.target, e.key === '-' ? -0.12 : 0.12); oc.update(); draw();
      }
    };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointermove', onMove);
    cv.addEventListener('wheel', onWheel, { passive: true }); cv.addEventListener('keydown', onKey);
    const lost = e => { e.preventDefault(); options.onError?.(new Error('webglcontextlost')); };
    cv.addEventListener('webglcontextlost', lost);

    await alive();
    const ro = new ResizeObserver(size); ro.observe(host); size();
    document.fonts?.ready.then(() => { for (const l of labels) l.w = l.h = 0; draw(); });
    /* Sin animación automática de entrada: el modelo aparece directamente en la vista general. */
    { const h = homeView(); oc.target.set(h[0], h[2], h[1]); cam.position.setFromSphericalCoords(h[3] * Math.max(1, 1.3 / cam.aspect), h[4], h[5]).add(oc.target); oc.update(); shade(); }

    function dispose() {
      if (disposed) return; disposed = true;
      stopTour(true); clearTimeout(hv); for (const id of [q, an, sr]) cancelAnimationFrame(id);
      ro.disconnect(); oc.dispose();
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('wheel', onWheel); cv.removeEventListener('keydown', onKey); cv.removeEventListener('webglcontextlost', lost);
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      for (const m of materials) m.dispose();
      if (sun.shadow.map) sun.shadow.map.dispose();
      rn.dispose(); rn.forceContextLoss(); cv.remove(); labelsLayer.replaceChildren();
    }

    return Object.freeze({
      select, home, plan, setRoofs, setSpin, startTour, stopTour: () => stopTour(), dispose,
      get roofs() { return G.roofs.visible; }, get spinning() { return spinning; }, get touring() { return ti >= 0; }, get selected() { return S.sel; }
    });
  }

  /* Detección de WebGL sin crear el renderizador completo. */
  function supportsWebGL() {
    try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); const ok = Boolean(gl); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; }
  }

  root.ChancayVirtualTour = Object.freeze({ create, supportsWebGL });
})(window);
