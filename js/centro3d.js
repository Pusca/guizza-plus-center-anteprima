// Plastico 3D del centro, visto dall'ingresso: i 4 campi da tennis a sinistra, gli spogliatoi appena dentro
// il cancello, la club house di traverso sul vialetto (ci si passa dentro) con la veranda coperta a fianco,
// l'area verde subito a destra e i 3 campi da padel in fondo a destra.
// Si ruota trascinando; toccando una zona ci si avvicina, toccando fuori si torna alla vista d'insieme.
// Proporzioni illustrative.
import * as THREE from '../vendor/three.module.min.js';

function courtTexture(draw, w, h) {
  const k = 48, c = document.createElement('canvas');
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function tennisTexture() {
  // Campo 5.2 x 11 (unità del plastico), righe in proporzione a un campo vero.
  return courtTexture(g => {
    g.fillStyle = '#c9602c'; g.fillRect(0, 0, 5.2, 11);
    const grd = g.createLinearGradient(0, 0, 5.2, 11);
    grd.addColorStop(0, 'rgba(255,170,110,.22)'); grd.addColorStop(1, 'rgba(120,40,10,.22)');
    g.fillStyle = grd; g.fillRect(0, 0, 5.2, 11);
    g.strokeStyle = '#fff'; g.lineWidth = 0.07;
    g.strokeRect(0.6, 0.8, 4, 9.4);            // doppio
    g.strokeRect(1.1, 0.8, 3, 9.4);            // singolo
    g.strokeRect(1.1, 3.1, 3, 4.8);            // battuta
    g.beginPath(); g.moveTo(2.6, 3.1); g.lineTo(2.6, 7.9); g.stroke();
  }, 5.2, 11);
}

function padelTexture() {
  return courtTexture(g => {
    g.fillStyle = '#d5372a'; g.fillRect(0, 0, 4.2, 8.4);
    const grd = g.createLinearGradient(0, 0, 4.2, 8.4);
    grd.addColorStop(0, 'rgba(255,150,120,.22)'); grd.addColorStop(1, 'rgba(110,10,10,.25)');
    g.fillStyle = grd; g.fillRect(0, 0, 4.2, 8.4);
    g.strokeStyle = '#fff'; g.lineWidth = 0.07;
    g.strokeRect(0.1, 0.1, 4, 8.2);
    g.beginPath();
    g.moveTo(0.1, 1.5); g.lineTo(4.1, 1.5);
    g.moveTo(0.1, 6.9); g.lineTo(4.1, 6.9);
    g.moveTo(2.1, 1.5); g.lineTo(2.1, 6.9);
    g.stroke();
  }, 4.2, 8.4);
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function box(w, h, d, material, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function net(w, parent, z = 0) {
  const netMat = new THREE.MeshStandardMaterial({ color: '#f4f6f7', transparent: true, opacity: 0.55, roughness: 1, side: THREE.DoubleSide });
  box(w, 0.42, 0.03, netMat, 0, 0.26, z, parent);
  box(w + 0.1, 0.06, 0.06, mat('#ffffff'), 0, 0.49, z, parent);
  box(0.08, 0.56, 0.08, mat('#293133'), -w / 2 - 0.04, 0.28, z, parent);
  box(0.08, 0.56, 0.08, mat('#293133'), w / 2 + 0.04, 0.28, z, parent);
}

function tree(x, z, s, parent) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.9 * s, 6), mat('#6b4a2f'));
  trunk.position.y = 0.45 * s; trunk.castShadow = true; g.add(trunk);
  [['#2f8f4e', 0.95, 1.25], ['#3aa35c', 0.7, 1.9]].forEach(([c, r, y]) => {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), mat(c, { flatShading: true }));
    leaf.position.y = y * s; leaf.castShadow = true; g.add(leaf);
  });
  g.position.set(x, 0, z);
  g.rotation.y = x * 1.7 + z;
  parent.add(g);
}

function frame(w, d, parent) {
  // Cornice gialla che segna la zona scelta.
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#e3f53c' }), t = 0.16, y = 0.03;
  [[w + t, t, 0, -d / 2], [w + t, t, 0, d / 2], [t, d + t, -w / 2, 0], [t, d + t, w / 2, 0]].forEach(([bw, bd, x, z]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), m);
    b.position.set(x, y, z); g.add(b);
  });
  g.visible = false;
  parent.add(g);
  return g;
}

function buildCentro() {
  const world = new THREE.Group();
  const zones = {};
  const zone = (key, x, z, w, d, view) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.userData.plan = key;
    world.add(g);
    // Superficie invisibile che rende tutta la zona toccabile.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.8; g.add(hit);
    zones[key] = { group: g, frame: frame(w, d, g), target: new THREE.Vector3(x, 0, z), ...view };
    return g;
  };

  // Terreno
  const slab = (w, d, r, h, color, y) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0);
    s.lineTo(w / 2, d / 2 - r); s.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2);
    s.lineTo(-w / 2 + r, d / 2); s.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-w / 2, -d / 2 + r); s.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 16 });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat(color));
    m.position.y = y; m.receiveShadow = true;
    world.add(m);
  };
  slab(43, 29, 3, 0.7, '#3f9f5a', -0.82);
  slab(44, 30, 3.4, 0.6, '#1f2a2d', -1.6);
  // Vialetto: dal cancello porta dritto dentro la club house; si esce dal retro verso i campi.
  const paving = mat('#e7dcc6'), brick = mat('#c98a63');
  box(2.4, 0.02, 6.4, paving, -4.9, 0.011, 10.7, world, false);
  box(2.4, 0.02, 2.6, paving, -4.9, 0.011, -0.8, world, false);
  box(13.8, 0.02, 1.6, paving, 0.9, 0.012, -1.3, world, false);
  // Cancello d'ingresso
  [-6.2, -3.6].forEach(x => box(0.22, 1.5, 0.22, mat('#293133'), x, 0.75, 13.7, world));
  box(2.8, 0.2, 0.14, mat('#29abe2'), -4.9, 1.6, 13.7, world);

  // Tennis: tutti a sinistra, due coppie di campi separate dal passaggio in mattoni
  const tennis = zone('tennis', -13, 0, 13.6, 25.6, { dist: 37, angle: -0.6 });
  const tTex = tennisTexture();
  box(13.6, 0.02, 2, brick, 0, 0.012, 0, tennis, false);
  [-6.6, 6.6].forEach(z => {
    box(12.4, 0.04, 12.2, mat('#b9562a'), 0, 0.02, z, tennis, false);
    [-3.1, 3.1].forEach(dz => {
      const g = new THREE.Group(); g.position.set(0, 0, z + dz); g.rotation.y = Math.PI / 2; tennis.add(g);
      const c = box(5.2, 0.04, 11, new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.95 }), 0, 0.045, 0, g, false);
      c.material = [mat('#b9562a'), mat('#b9562a'), c.material, mat('#b9562a'), mat('#b9562a'), mat('#b9562a')];
      net(4.3, g);
    });
  });

  const lamp = (x, z, parent) => {
    box(0.1, 3.4, 0.1, mat('#293133'), x, 1.7, z, parent);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.7), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6c8', emissiveIntensity: 1.4 }));
    head.position.set(x, 3.4, z); parent.add(head);
  };
  [-6.7, 6.7].forEach(x => [-12.5, -1, 1, 12.5].forEach(z => lamp(x, z, tennis)));

  // Padel: in fondo a destra
  const padel = zone('padel', 12.6, -7.2, 9.6, 13.6, { dist: 30, angle: 0.5 });
  const pTex = padelTexture();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#bfe6fb', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const steel = mat('#293133', { roughness: 0.5, metalness: 0.4 });
  [-4.5, 0, 4.5].forEach(z => {
    const g = new THREE.Group(); g.position.z = z; g.rotation.y = Math.PI / 2; padel.add(g);
    const c = box(4.2, 0.06, 8.4, new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.9 }), 0, 0.04, 0, g, false);
    c.material = [mat('#a8281e'), mat('#a8281e'), c.material, mat('#a8281e'), mat('#a8281e'), mat('#a8281e')];
    net(4.0, g);
    // pareti di vetro: fondo pieno, lati solo agli angoli
    [-4.2, 4.2].forEach(z => box(4.2, 1.5, 0.04, glass, 0, 0.8, z, g, false));
    [[-2.1, -3.2], [2.1, -3.2], [-2.1, 3.2], [2.1, 3.2]].forEach(([sx, sz]) => box(0.04, 1.5, 2, glass, sx, 0.8, sz, g, false));
    [[-2.1, -4.2], [2.1, -4.2], [-2.1, 4.2], [2.1, 4.2], [-2.1, -2.2], [2.1, -2.2], [-2.1, 2.2], [2.1, 2.2]].forEach(([sx, sz]) => box(0.09, 1.6, 0.09, steel, sx, 0.8, sz, g));
    [-4.2, 4.2].forEach(z => box(4.3, 0.07, 0.09, steel, 0, 1.58, z, g));
  });

  // Al centro: gli spogliatoi appena dopo il cancello, poi la club house di traverso sul vialetto
  // (si passa per forza da lì) e, al suo fianco, la veranda coperta del terzo tempo.
  const bar = zone('bar', -0.8, 6.4, 10.8, 12.4, { dist: 28, angle: 0.25 });
  box(5.2, 2.4, 7, mat('#f4f6f7'), -2.8, 1.2, -2.4, bar);                 // club house
  box(5.9, 0.22, 7.7, mat('#293133'), -2.8, 2.51, -2.4, bar);
  box(1.3, 1.8, 0.06, mat('#ff2800'), -4.1, 0.9, 1.13, bar, false);       // ingresso dal vialetto
  box(1.3, 1.8, 0.06, mat('#ff2800'), -4.1, 0.9, -5.93, bar, false);      // uscita verso i campi
  box(2.2, 1.2, 0.06, new THREE.MeshStandardMaterial({ color: '#29abe2', roughness: 0.2, metalness: 0.2 }), -1.8, 1.15, 1.13, bar, false);
  // Veranda coperta
  box(5.6, 0.06, 7, mat('#d9c9a8'), 2.6, 0.03, -2.4, bar, false);
  [-5.75, -2.4, 0.95].forEach(z => box(0.12, 2, 0.12, mat('#293133'), 5.3, 1, z, bar));
  [-5.84, 1.04].forEach(z => box(5.6, 0.12, 0.12, mat('#293133'), 2.6, 1.98, z, bar));
  box(0.12, 0.12, 7, mat('#293133'), 5.3, 1.98, -2.4, bar);
  box(5.7, 0.08, 7.1, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 0.4, depthWrite: false }), 2.6, 2.08, -2.4, bar, false);
  [[1.5, -4.4], [3.9, -4.4], [1.5, -2.4], [3.9, -2.4], [1.5, -0.4], [3.9, -0.4]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); bar.add(g);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6), mat('#293133')); leg.position.y = 0.3; g.add(leg);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), mat('#e3f53c')); table.position.y = 0.58; g.add(table);
  });
  box(4.2, 1.8, 2.8, mat('#e9edef'), 1.0, 0.9, 4.6, bar);                 // spogliatoi
  box(4.7, 0.2, 3.3, mat('#5b676b'), 1.0, 1.9, 4.6, bar);
  box(0.06, 1.4, 0.9, mat('#29abe2'), -1.13, 0.7, 4.6, bar, false);

  // Area verde: subito a destra dell'ingresso
  const verde = zone('verde', 12.9, 7.2, 15, 12.4, { dist: 28, angle: 0.6 });
  [[-5.6, -4.2, 1.1], [-1.6, -4.6, 1.4], [2.8, -4, 1.1], [6, -2, 1.4], [-3.2, 0.2, 1.0], [1.4, 1.2, 1.3], [5.6, 2.6, 1.0], [-5.4, 4.4, 1.2], [-0.6, 4.8, 0.9], [4, 5, 1.2]].forEach(([x, z, s]) => tree(x, z, s, verde));
  box(1.6, 0.1, 0.5, mat('#e7dcc6'), -3, 0.3, -2.2, verde);   // panchina
  // Qualche albero anche dietro la club house
  [[1, -6, 1.1], [-3.8, -7.4, 1.0], [-1.4, -10.6, 1.0], [2.6, -11.6, 0.9], [-20.6, 13.6, 0.8], [19.6, -10.4, 1.1], [19.2, -4.2, 0.9]].forEach(([x, z, s]) => tree(x, z, s, world));

  return { world, zones };
}

export function mountCentro(canvas, { onSelect } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x35503f, 1.25));
  const sun = new THREE.DirectionalLight(0xffe9c4, 3.2);
  sun.position.set(-16, 24, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const { world, zones } = buildCentro();
  scene.add(world);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  const overview = { target: new THREE.Vector3(0, 0, 0.5), dist: 75, angle: -0.3 };
  const cur = { target: overview.target.clone(), dist: 70, angle: -0.9 };
  let goal = overview, drag = 0, wide = 1;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, raf = 0, dragging = false, moved = 0, lastX = 0;

  function draw(ms) {
    const ease = still ? 1 : 0.06;
    cur.target.lerp(goal.target, ease);
    cur.dist += (goal.dist * wide - cur.dist) * ease;
    const sway = still || dragging ? 0 : Math.sin(ms / 4200) * 0.12;
    cur.angle += (goal.angle + drag + sway - cur.angle) * ease;
    const elev = 0.62;
    camera.position.set(
      cur.target.x + Math.sin(cur.angle) * Math.cos(elev) * cur.dist,
      Math.sin(elev) * cur.dist,
      cur.target.z + Math.cos(cur.angle) * Math.cos(elev) * cur.dist
    );
    camera.lookAt(cur.target);
    renderer.render(scene, camera);
  }

  function loop(ms) {
    draw(ms);
    raf = visible && !still ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (still) draw(0); else if (!raf && visible) raf = requestAnimationFrame(loop); };

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = Math.max(1, 1.3 / camera.aspect);   // su telefono allontana la camera
    camera.updateProjectionMatrix();
    if (still) draw(0);
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(en => { visible = en[0].isIntersecting; kick(); }, { rootMargin: '100px' }).observe(canvas);

  // Trascina per ruotare, tocca per scegliere una zona.
  const ray = new THREE.Raycaster(), p = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
    drag -= dx * 0.008;
    kick();
  });
  const end = e => {
    if (!dragging) return;
    dragging = false;
    if (moved > 6 || e.type === 'pointercancel') return;
    const r = canvas.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, camera);
    const hit = ray.intersectObjects(Object.values(zones).map(z => z.group), true)[0];
    let o = hit ? hit.object : null;
    while (o && !o.userData.plan) o = o.parent;
    if (onSelect) onSelect(o ? o.userData.plan : null);   // fuori dalle zone: vista d'insieme
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  size();
  if (still) draw(0);

  return {
    select(key, { zoom = true } = {}) {
      Object.entries(zones).forEach(([k, z]) => { z.frame.visible = k === key; });
      goal = (zoom && zones[key]) || overview;
      drag = 0;
      kick();
    },
  };
}
