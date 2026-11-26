// Logo Plus Center in 3D. La sagoma è ricalcata dal marchio vero (logo-outline.json) e la faccia porta
// la grafica originale, con i suoi colori e le sue pieghe: cambia solo che ora ha spessore, smusso e riflessi.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const DEPTH = 0.2, BEVEL = 0.07;

async function buildLogo(renderer) {
  const outline = await fetch(new URL('./logo-outline.json', import.meta.url)).then(r => r.json());
  const tex = await new THREE.TextureLoader().loadAsync(new URL('../img/logo-tex.png', import.meta.url).href);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const shape = new THREE.Shape(outline.pts.map(p => new THREE.Vector2(p[0], p[1])));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL,
    bevelSegments: 8, curveSegments: 1,
  });
  geo.translate(0, 0, -DEPTH / 2);
  geo.computeVertexNormals();

  // Proiezione piana della grafica su tutto il solido: bordi e smussi prendono il colore del punto più vicino.
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const w = outline.w, h = outline.h, shrink = 0.985;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + (pos.getX(i) / w) * shrink, 0.5 + (pos.getY(i) / h) * shrink);
  }
  uv.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex, roughness: 0.34, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.7,
  });
  return new THREE.Mesh(geo, mat);
}

function buildBall() {
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 40, 24),
    new THREE.MeshPhysicalMaterial({ color: '#d6ea2f', roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#f6ffb0'), envMapIntensity: 0.5 })
  ));
  const pts = [];
  const a = 0.75, b = 0.25, c = 2 * Math.sqrt(a * b);
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    pts.push(new THREE.Vector3(a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t)).multiplyScalar(0.171));
  }
  ball.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 180, 0.011, 6, true),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 })
  ));
  return ball;
}

export function mountLogo(canvas, { ball = true, scrollTurn = true } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    canvas.classList.add('logo3d-off');
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-2.5, 4, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(4, -2, 4); scene.add(fill);

  const rig = new THREE.Group(); scene.add(rig);
  const tb = ball ? buildBall() : null;
  if (tb) rig.add(tb);
  let logo = null;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, raf = 0, spin = 0, spinTarget = 0, px = 0, py = 0, tx = 0, ty = 0;

  function draw(ms) {
    const t = ms / 1000;
    spin += (spinTarget - spin) * 0.055;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    const scroll = scrollTurn ? Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.2) : 0;
    if (logo) {
      logo.rotation.y = (still ? -0.45 : -0.3 + Math.sin(t * 0.5) * 0.38) + spin + scroll * 1.4 + px * 0.4;
      logo.rotation.x = (still ? 0.14 : 0.1 + Math.sin(t * 0.37) * 0.08) + py * 0.22;
      logo.rotation.z = still ? -0.03 : Math.sin(t * 0.3) * 0.03;
    }
    rig.position.y = still ? 0 : Math.sin(t * 0.8) * 0.04;
    if (tb) {
      const a = still ? 0.6 : t * 0.8;
      tb.position.set(Math.cos(a) * 1.7, Math.sin(a) * 0.35 + 0.9, Math.sin(a) * 1.3);
      tb.rotation.set(a * 1.7, a * 1.1, 0);
    }
    renderer.render(scene, camera);
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, 8.6 * Math.max(1, 1 / camera.aspect));
    camera.updateProjectionMatrix();
    if (still || !raf) draw(performance.now());
  }

  function loop(ms) {
    draw(ms);
    raf = visible && !still ? requestAnimationFrame(loop) : 0;
  }

  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !raf && !still) raf = requestAnimationFrame(loop);
  }).observe(canvas);

  window.addEventListener('pointermove', e => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  buildLogo(renderer).then(mesh => {
    logo = mesh; rig.add(mesh);
    if (still) draw(0);
  }).catch(() => canvas.classList.add('logo3d-off'));

  size();
  if (still) draw(0); else raf = requestAnimationFrame(loop);

  return {
    turn() { spinTarget += Math.PI * 2; if (still) { spin = spinTarget; draw(0); } },
  };
}
