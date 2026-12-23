import {
  AmbientLight, BoxGeometry, CylinderGeometry, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, SphereGeometry,
  TorusGeometry, Vector2, WebGLRenderer,
} from 'three';

const mat = (color) => new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, flatShading: true });
const METAL = mat(0xa9b4c0), AMBER = mat(0xe8b45c), DEEP = mat(0x4a5666), GREEN = mat(0x6fbf8f), PINK = mat(0xe39aa8);

const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new Mesh(new BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};
const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, seg = 20) => {
  const c = new Mesh(new CylinderGeometry(r1, r2, h, seg), m);
  c.position.set(x, y, z);
  return c;
};
const group = (...parts) => new Group().add(...parts);

const builders = {
  security() { // padlock
    const shackle = new Mesh(new TorusGeometry(0.36, 0.09, 10, 24, Math.PI), METAL); shackle.position.y = 0.38;
    const hole = cyl(0.12, 0.12, 0.5, DEEP, 0, -0.18, 0, 16); hole.rotation.x = Math.PI / 2;
    return group(shackle, cyl(0.09, 0.09, 0.3, METAL, -0.36, 0.26), cyl(0.09, 0.09, 0.3, METAL, 0.36, 0.26), box(1.1, 0.85, 0.42, AMBER, 0, -0.28), hole, box(0.09, 0.26, 0.5, DEEP, 0, -0.34));
  },
  devops() { // three rack units
    const g = new Group();
    for (let i = 0; i < 3; i++) {
      const y = (i - 1) * 0.42;
      g.add(box(1.5, 0.32, 0.9, i === 1 ? AMBER : DEEP, 0, y), box(0.1, 0.1, 0.06, GREEN, 0.55, y, 0.47), box(0.1, 0.1, 0.06, GREEN, 0.38, y, 0.47));
    }
    return g;
  },
  ai() { // robot head
    const bulb = new Mesh(new SphereGeometry(0.12, 14, 10), GREEN); bulb.position.y = 0.88;
    const g = group(box(1.25, 0.95, 0.8, METAL), box(1.02, 0.62, 0.86, DEEP, 0, 0.04), cyl(0.04, 0.04, 0.32, METAL, 0, 0.62), bulb, box(0.14, 0.4, 0.4, AMBER, -0.7), box(0.14, 0.4, 0.4, AMBER, 0.7), box(0.46, 0.07, 0.92, AMBER, 0, -0.14), box(0.5, 0.2, 0.5, DEEP, 0, -0.57));
    [-0.24, 0.24].forEach((x) => { const eye = cyl(0.11, 0.11, 0.92, GREEN, x, 0.14, 0, 16); eye.rotation.x = Math.PI / 2; g.add(eye); });
    return g;
  },
  web: () => group( // browser window
    box(1.7, 1.2, 0.12, DEEP), box(1.7, 0.22, 0.16, AMBER, 0, 0.49), box(0.45, 0.65, 0.17, METAL, -0.5, -0.1), box(0.85, 0.65, 0.17, METAL, 0.27, -0.1),
  ),
  mobile: () => group(box(0.8, 1.5, 0.14, METAL), box(0.66, 1.15, 0.18, DEEP, 0, 0.05), box(0.42, 0.16, 0.22, AMBER, 0, -0.25), box(0.2, 0.05, 0.18, DEEP, 0, -0.64)),
  markets() { // candlesticks
    const g = new Group();
    [[0.5, -0.3], [0.8, 0], [0.45, -0.1], [0.95, 0.3]].forEach(([h, y], i) => {
      const x = (i - 1.5) * 0.42;
      g.add(box(0.27, h, 0.27, i % 2 ? GREEN : AMBER, x, y), box(0.05, h + 0.45, 0.05, METAL, x, y));
    });
    return g;
  },
  games() { // controller
    const left = cyl(0.24, 0.17, 0.75, METAL, -0.62, -0.28); left.rotation.z = -0.3;
    const right = cyl(0.24, 0.17, 0.75, METAL, 0.62, -0.28); right.rotation.z = 0.3;
    const g = group(box(1.45, 0.6, 0.32, METAL), left, right, box(0.36, 0.12, 0.42, DEEP, -0.45, 0.06), box(0.12, 0.36, 0.42, DEEP, -0.45, 0.06));
    [[0.45, 0.2, GREEN], [0.45, -0.08, AMBER], [0.31, 0.06, PINK], [0.59, 0.06, DEEP]].forEach(([x, y, m]) => {
      const b = cyl(0.065, 0.065, 0.42, m, x, y, 0, 12); b.rotation.x = Math.PI / 2; g.add(b);
    });
    return g;
  },
  flight() { // light aircraft
    const body = cyl(0.2, 0.09, 1.9, METAL, 0, 0, 0, 12); body.rotation.z = -Math.PI / 2;
    return group(body, box(0.42, 0.06, 2.3, AMBER, 0.25, 0.2), box(0.26, 0.05, 0.8, AMBER, -0.82, 0.05), box(0.26, 0.45, 0.05, AMBER, -0.84, 0.25), box(0.4, 0.16, 0.26, DEEP, 0.3, 0.12), box(0.04, 0.8, 0.08, DEEP, 0.98));
  },
};
const tilt = { flight: 0.45, devops: 0.25, games: -0.15 };

export function createScene(canvas, { still, onPick }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 50);
  scene.add(new AmbientLight(0xc4d4e6, 1.5));
  const key = new DirectionalLight(0xffe2b0, 2.8); key.position.set(3, 4, 6); scene.add(key);
  const rim = new DirectionalLight(0x8fb8e0, 1.2); rim.position.set(-5, 1, 2); scene.add(rim);

  const keys = Object.keys(builders);
  const nodes = keys.map((name, i) => {
    const g = builders[name]();
    g.userData = { name, phase: i * 1.1, size: 0.8 };
    g.rotation.y = -0.45;
    scene.add(g);
    return g;
  });

  let active = 'security', hovered = null, raf = 0, t = 0, onScreen = true;

  // Two rows of four.
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 600 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const halfW = 4.3, halfH = 2.35;
    camera.position.z = Math.max(halfH, halfW / camera.aspect) / Math.tan((camera.fov * Math.PI) / 360);
    camera.updateProjectionMatrix();
    nodes.forEach((n, i) => {
      const top = i < 4;
      n.userData.x = ((i % 4) - 1.5) * 2.1;
      n.userData.y = top ? 1.05 : -1.05;
    });
    draw(still);
  }

  function draw(snap) {
    nodes.forEach((n) => {
      const d = n.userData, on = d.name === active;
      const target = on ? 1.02 : d.name === hovered ? 0.84 : 0.7;
      d.size += (target - d.size) * (snap ? 1 : 0.1);
      n.scale.setScalar(d.size);
      // The chosen object turns fully; the rest sway so they stay recognisable.
      if (!snap) {
        if (on) n.rotation.y += 0.014;
        else {
          const rest = -0.45 + Math.sin(t + d.phase) * 0.3;
          const turn = Math.atan2(Math.sin(rest - n.rotation.y), Math.cos(rest - n.rotation.y));
          n.rotation.y += turn * 0.06;
        }
      }
      n.rotation.x = tilt[d.name] ?? 0.1;
      n.position.set(d.x, d.y + (snap ? 0 : Math.sin(t * 1.4 + d.phase) * 0.07), 0);
    });
    renderer.render(scene, camera);
  }

  function tick() {
    t += 0.012;
    draw(false);
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    const run = !still && onScreen && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(tick);
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  const ray = new Raycaster(), pointer = new Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    let o = ray.intersectObjects(nodes, true)[0]?.object;
    while (o && !o.userData.name) o = o.parent;
    return o?.userData.name ?? null;
  }
  canvas.addEventListener('pointermove', (e) => {
    hovered = pick(e);
    canvas.style.cursor = hovered ? 'pointer' : '';
    if (still) draw(true);
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; if (still) draw(true); });
  canvas.addEventListener('click', (e) => { const name = pick(e); if (name) onPick(name); });

  new ResizeObserver(layout).observe(canvas);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  layout();
  sync();

  return { focus(name) { active = name; if (still) draw(true); } };
}
