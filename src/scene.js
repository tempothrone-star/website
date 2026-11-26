import * as THREE from "three";

// Cursor palette borrowed in spirit from Swarm Rebuild's multiplayer cursors.
const PALETTE = [0xf24e1e, 0xa259ff, 0x1abcfe, 0x0acf83, 0xffc700, 0xe8467c, 0x0d99ff];
const AGENT_COUNT = 36;
const UP = new THREE.Vector3(0, 1, 0);

// Cursor-arrow silhouette. The tip sits at the origin and the body trails toward -y,
// so the heading (+y) points at the tip, the same way a pointer leads its motion.
function arrowGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, -1);
  s.lineTo(0.28, -0.75);
  s.lineTo(0.47, -1.16);
  s.lineTo(0.6, -1.09);
  s.lineTo(0.41, -0.69);
  s.lineTo(0.69, -0.69);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  g.translate(0, 0, -0.06);
  return g;
}

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * Hero scene: a sealed "model" core wrapped in orbit rings, guarded by a swarm of
 * cursor agents that flock around it and scatter away from the pointer.
 * Returns false if WebGL is unavailable so the page can fall back to CSS.
 */
export function initHero(canvas) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (_) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const baseZ = 11;
  camera.position.set(0, 0, baseZ);

  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 4, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x1abcfe, 8, 25, 1.6);
  rim.position.set(-5, -2, 3);
  scene.add(rim);

  // The protected model: a dark faceted core with a glowing geodesic shell.
  const core = new THREE.Group();
  scene.add(core);
  core.add(
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.45, 3),
      new THREE.MeshStandardMaterial({ color: 0x0f1620, metalness: 0.7, roughness: 0.3, flatShading: true }),
    ),
  );
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.62, 1),
    new THREE.MeshBasicMaterial({ color: 0x1abcfe, wireframe: true, transparent: true, opacity: 0.28 }),
  );
  core.add(wire);

  // Orbit rings: the perimeter the agents patrol.
  const rings = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(2.5 + i * 0.45, 0.01, 8, 220),
      new THREE.MeshBasicMaterial({ color: PALETTE[i + 2], transparent: true, opacity: 0.45 }),
    );
    m.rotation.set(Math.PI / 2.6 + i * 0.35, i * 0.9, i * 0.5);
    scene.add(m);
    return m;
  });

  // Agents: flocking particles that each carry a cursor silhouette.
  const geo = arrowGeometry();
  const agents = [];
  for (let i = 0; i < AGENT_COUNT; i++) {
    const color = PALETTE[i % PALETTE.length];
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 }),
    );
    mesh.scale.setScalar(0.28);
    const t = rand(0, Math.PI * 2);
    const R = rand(2.6, 4.4);
    const pos = new THREE.Vector3(Math.cos(t) * R, rand(-1.8, 1.8), Math.sin(t) * R);
    const vel = new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize().multiplyScalar(1.5);
    scene.add(mesh);
    agents.push({ mesh, pos, vel, R, phase: rand(0, 10), maxSpeed: rand(2.2, 3.4) });
  }

  // Pointer as a 3D ray, so agents react to the pointer's depth too.
  let pointer = null; // { x, y } in NDC, or null when the pointer is off the hero
  let parX = 0;
  let parY = 0;
  window.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    pointer = inside ? { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 } : null;
    parX = e.clientX / window.innerWidth - 0.5;
    parY = e.clientY / window.innerHeight - 0.5;
  });
  document.documentElement.addEventListener("pointerleave", () => (pointer = null));

  function pointerRay() {
    if (!pointer) return null;
    const far = new THREE.Vector3(pointer.x, pointer.y, 0.5).unproject(camera);
    const o = camera.position.clone();
    const d = far.sub(o).normalize();
    return { o, d };
  }

  const tmp = new THREE.Vector3();
  const force = new THREE.Vector3();
  const avg = new THREE.Vector3();
  const vSum = new THREE.Vector3();
  const closest = new THREE.Vector3();
  const off = new THREE.Vector3();
  const target = new THREE.Quaternion();

  function step(dt, t) {
    const ray = pointerRay();
    for (const a of agents) {
      force.set(0, 0, 0);

      // 1. Hold each agent on its orbit radius and bob it vertically.
      const rxz = Math.hypot(a.pos.x, a.pos.z) || 0.001;
      const dr = a.R - rxz;
      force.x += (a.pos.x / rxz) * dr * 1.4;
      force.z += (a.pos.z / rxz) * dr * 1.4;
      force.y += (Math.sin(t * 0.6 + a.phase) * 0.6 - a.pos.y) * 0.8;

      // 2. Swirl around the core.
      force.x += (-a.pos.z / rxz) * 1.1;
      force.z += (a.pos.x / rxz) * 1.1;

      // 3. Flocking: separation, alignment, cohesion.
      avg.set(0, 0, 0);
      vSum.set(0, 0, 0);
      let n = 0;
      for (const b of agents) {
        if (b === a) continue;
        const dx = a.pos.x - b.pos.x;
        const dy = a.pos.y - b.pos.y;
        const dz = a.pos.z - b.pos.z;
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.0001 && d < 1.4) {
          const k = ((1.4 - d) / d) * 2.2;
          force.x += dx * k;
          force.y += dy * k;
          force.z += dz * k;
        }
        if (d < 2.8) {
          vSum.add(b.vel);
          avg.add(b.pos);
          n++;
        }
      }
      if (n) {
        vSum.multiplyScalar(1 / n);
        avg.multiplyScalar(1 / n);
        force.addScaledVector(vSum.sub(a.vel), 0.6); // alignment
        force.addScaledVector(avg.sub(a.pos), 0.15); // cohesion
      }
      // 4. Scatter away from the pointer's ray (closest point on the ray to this agent).
      if (ray) {
        const along = tmp.subVectors(a.pos, ray.o).dot(ray.d);
        closest.copy(ray.d).multiplyScalar(along).add(ray.o);
        off.subVectors(a.pos, closest);
        const d = off.length();
        if (d > 0.001 && d < 1.3) force.addScaledVector(off, ((1.3 - d) / d) * 9);
      }

      // 5. Integrate with a speed band so agents never freeze or blur away.
      a.vel.addScaledVector(force, dt);
      const sp = a.vel.length() || 0.001;
      if (sp > a.maxSpeed) a.vel.multiplyScalar(a.maxSpeed / sp);
      else if (sp < 0.9) a.vel.multiplyScalar(0.9 / sp);
      a.pos.addScaledVector(a.vel, dt);

      a.mesh.position.copy(a.pos);
      target.setFromUnitVectors(UP, tmp.copy(a.vel).normalize());
      a.mesh.quaternion.slerp(target, Math.min(1, dt * 8));
    }
  }

  // Frame sizing: narrower viewports pull the camera back so the swarm stays in frame.
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  // Pre-warm so the first painted frame already shows the swarm in formation.
  for (let i = 0; i < 180; i++) step(1 / 60, i / 60);

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);

  let clock = 0;
  let last = performance.now();
  // Reduced motion: draw a single still frame (and redraw on resize) instead of animating.
  function frame(now) {
    if (!reduce) requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible) return;
    clock += dt;

    // Scroll: the camera pulls back and the hero fades as it leaves the screen.
    const hero = canvas.parentElement.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -hero.top / Math.max(1, hero.height)));
    camera.position.z = baseZ + (camera.aspect < 1 ? 3 : 0) + p * 4;
    camera.position.x += (parX * 1.2 - camera.position.x) * 0.05;
    camera.position.y += (-parY * 0.8 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
    canvas.style.opacity = String(Math.max(0, 1 - p * 1.4));

    core.rotation.y += dt * 0.12;
    wire.rotation.x += dt * 0.05;
    rings.forEach((r, i) => r.rotateY(dt * 0.08 * (i + 1)));

    step(reduce ? 0 : dt, clock);
    renderer.render(scene, camera);
  }
  if (reduce) window.addEventListener("resize", () => requestAnimationFrame(frame));
  requestAnimationFrame(frame);

  return true;
}
