import * as THREE from "three";
import type { ProjectWorld } from "@/data/projects";
import {
  STYLE_INDEX,
  atmosphereFragment,
  atmosphereVertex,
  planetFragment,
  planetVertex,
  ringFragment,
  ringVertex,
  starFragment,
  starVertex,
  starfieldFragment,
  starfieldVertex
} from "./shaders";

export type ScreenPoint = { x: number; y: number; visible: boolean };

export type SceneCallbacks = {
  onHover: (slug: string | null) => void;
  onSelect: (slug: string) => void;
  onFrame: (positions: Record<string, ScreenPoint>) => void;
};

export type SolarScene = {
  setHighlight: (slug: string | null) => void;
  flyTo: (slug: string) => Promise<void>;
  dispose: () => void;
};

type PlanetEntry = {
  project: ProjectWorld;
  pivot: THREE.Group;
  body: THREE.Mesh;
  hit: THREE.Mesh;
  orbitLine: THREE.LineLoop;
  uniforms: { uHover: { value: number }; uTime: { value: number } };
  extras: { update: (t: number) => void; hover?: { value: number } }[];
  hover: number;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function glowTexture(inner: string, outer: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSolarScene(container: HTMLElement, projects: ProjectWorld[], callbacks: SceneCallbacks): SolarScene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  const lookAt = new THREE.Vector3(0, 0, 0);
  const home = { pos: new THREE.Vector3(0, 13, 30), look: new THREE.Vector3(0, -0.6, 0) };

  // Background stars.
  const starCount = coarse ? 900 : 2200;
  const starGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const phases = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const r = 90 + Math.random() * 120;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)], i * 3);
    sizes[i] = Math.random() < 0.06 ? 2.2 + Math.random() * 1.6 : 0.7 + Math.random() * 1.1;
    phases[i] = Math.random() * 6.28;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  const starUniforms = { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } };
  const starfield = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: starfieldVertex,
      fragmentShader: starfieldFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(starfield);

  // Central star.
  const sunUniforms = { uTime: { value: 0 } };
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 64, 64),
    new THREE.ShaderMaterial({ uniforms: sunUniforms, vertexShader: starVertex, fragmentShader: starFragment })
  );
  scene.add(sun);
  const sunGlowTex = glowTexture("rgba(255,236,200,0.95)", "rgba(212,165,116,0.35)");
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sunGlow.scale.setScalar(11);
  scene.add(sunGlow);
  const planetGlowTex = glowTexture("rgba(255,255,255,0.6)", "rgba(255,255,255,0.12)");

  const sphere = new THREE.SphereGeometry(1, coarse ? 40 : 64, coarse ? 40 : 64);
  const hitSphere = new THREE.SphereGeometry(1, 12, 12);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

  const planets: PlanetEntry[] = projects.map((project, index) => {
    const { planet } = project;
    const pivot = new THREE.Group();
    scene.add(pivot);

    const uniforms = {
      uTime: { value: 0 },
      uA: { value: new THREE.Color(planet.colors[0]) },
      uB: { value: new THREE.Color(planet.colors[1]) },
      uC: { value: new THREE.Color(planet.colors[2]) },
      uAtmo: { value: new THREE.Color(planet.atmosphere) },
      uStyle: { value: STYLE_INDEX[planet.style] },
      uHover: { value: 0 },
      uSeed: { value: index * 1.37 }
    };
    const body = new THREE.Mesh(sphere, new THREE.ShaderMaterial({ uniforms, vertexShader: planetVertex, fragmentShader: planetFragment }));
    body.scale.setScalar(planet.radius);
    body.rotation.z = planet.tilt;
    pivot.add(body);

    const atmoUniforms = { uColor: { value: new THREE.Color(planet.atmosphere) }, uHover: uniforms.uHover };
    const atmo = new THREE.Mesh(
      sphere,
      new THREE.ShaderMaterial({
        uniforms: atmoUniforms,
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    atmo.scale.setScalar(planet.radius * 1.16);
    pivot.add(atmo);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: planetGlowTex, color: new THREE.Color(planet.atmosphere), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })
    );
    glow.scale.setScalar(planet.radius * 5);
    pivot.add(glow);

    const hit = new THREE.Mesh(hitSphere, hitMaterial);
    hit.scale.setScalar(Math.max(planet.radius * 1.6, 1.1));
    hit.userData.slug = project.slug;
    pivot.add(hit);

    const extras: PlanetEntry["extras"] = [
      {
        update: () => {
          glow.material.opacity = uniforms.uHover.value * 0.55;
        }
      }
    ];

    if (planet.style === "harvest" || planet.style === "paper") {
      const inner = planet.radius * (planet.style === "harvest" ? 1.45 : 1.35);
      const outer = planet.radius * (planet.style === "harvest" ? 1.95 : 2.2);
      const ringUniforms = {
        uTime: { value: 0 },
        uMode: { value: planet.style === "harvest" ? 0 : 1 },
        uInner: { value: inner },
        uOuter: { value: outer },
        uHover: uniforms.uHover
      };
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 160, 1),
        new THREE.ShaderMaterial({
          uniforms: ringUniforms,
          vertexShader: ringVertex,
          fragmentShader: ringFragment,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      ring.rotation.x = -Math.PI / 2 + 0.38;
      ring.rotation.y = planet.tilt * 0.6;
      pivot.add(ring);
      extras.push({ update: (t) => (ringUniforms.uTime.value = t) });
    }

    if (planet.style === "transit") {
      const moonOrbit = new THREE.Group();
      moonOrbit.rotation.x = 0.5;
      moonOrbit.rotation.z = 0.25;
      pivot.add(moonOrbit);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(planet.colors[2]) }));
      moon.position.x = planet.radius * 1.9;
      moonOrbit.add(moon);
      const path = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(
          Array.from({ length: 96 }, (_, i) => new THREE.Vector3(Math.cos((i / 96) * Math.PI * 2) * planet.radius * 1.9, 0, Math.sin((i / 96) * Math.PI * 2) * planet.radius * 1.9))
        ),
        new THREE.LineBasicMaterial({ color: new THREE.Color(planet.colors[2]), transparent: true, opacity: 0.28 })
      );
      path.rotation.x = Math.PI / 2;
      moonOrbit.add(path);
      extras.push({ update: (t) => (moonOrbit.rotation.y = t * 0.9) });
    }

    if (planet.style === "lunar") {
      const count = 14;
      const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: 0xd8dceb }), count);
      const dummy = new THREE.Object3D();
      const seeds = Array.from({ length: count }, (_, i) => ({ a: (i / count) * Math.PI * 2, r: planet.radius * (1.6 + (i % 3) * 0.22), y: ((i % 5) - 2) * 0.05, s: 0.5 + (i % 4) * 0.15 }));
      pivot.add(debris);
      const place = (t: number) => {
        seeds.forEach((s, i) => {
          const a = s.a + t * 0.35 * s.s;
          dummy.position.set(Math.cos(a) * s.r, s.y + Math.sin(a * 2) * 0.05, Math.sin(a) * s.r);
          dummy.rotation.set(t * s.s, t * 0.7, 0);
          dummy.updateMatrix();
          debris.setMatrixAt(i, dummy.matrix);
        });
        debris.instanceMatrix.needsUpdate = true;
      };
      place(0);
      extras.push({ update: place });
    }

    const orbitLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 256 }, (_, i) => new THREE.Vector3(Math.cos((i / 256) * Math.PI * 2) * planet.orbit, 0, Math.sin((i / 256) * Math.PI * 2) * planet.orbit))
      ),
      new THREE.LineBasicMaterial({ color: new THREE.Color("#d4a574"), transparent: true, opacity: 0.13 })
    );
    scene.add(orbitLine);

    return { project, pivot, body, hit, orbitLine, uniforms, extras, hover: 0 };
  });

  const bySlug = new Map(planets.map((p) => [p.project.slug, p]));
  const hitTargets = planets.map((p) => p.hit);

  // State.
  let width = 1;
  let height = 1;
  let orbitSquash = 1;
  const outerOrbit = Math.max(...projects.map((p) => p.planet.orbit));
  let highlight: string | null = null;
  let hovered: string | null = null;
  let flying: { slug: string; start: number; from: THREE.Vector3; fromLook: THREE.Vector3; resolve: () => void; duration: number } | null = null;
  let frozen = false;
  let orbitTime = 0;
  let timeScale = 1;
  let last = performance.now();
  let clock = 0;
  const pointer = new THREE.Vector2(10, 10);
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const raycaster = new THREE.Raycaster();
  const tmp = new THREE.Vector3();
  let needsPick = false;

  const resize = () => {
    width = container.clientWidth || 1;
    height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    const aspect = width / height;
    camera.aspect = aspect;
    if (aspect < 0.9) {
      // Portrait phones: look down more steeply and squeeze orbits sideways into tall ellipses.
      camera.fov = 42;
      home.pos.set(0, 33, 15);
      home.look.set(0, 0, 0.6);
      const halfWidth = home.pos.length() * Math.tan((camera.fov * Math.PI) / 360) * aspect;
      orbitSquash = Math.min(1, (halfWidth * 0.92 - 0.8) / outerOrbit);
    } else {
      camera.fov = 38;
      const fit = aspect < 1.3 ? 1.35 : 1;
      home.pos.set(0, 13 * fit, 30 * fit);
      home.look.set(0, -0.6, 0);
      orbitSquash = 1;
    }
    for (const p of planets) p.orbitLine.scale.x = orbitSquash;
    camera.updateProjectionMatrix();
    if (!flying) camera.position.copy(home.pos);
  };
  resize();
  camera.position.copy(home.pos);
  camera.lookAt(home.look);

  // Kepler's third law: angular speed ∝ r^-1.5, so inner worlds lap the outer ones.
  // KEPLER sets the innermost (r = 4.2) planet to about one orbit every 20 seconds.
  const KEPLER = 0.32 * Math.pow(4.2, 1.5);
  const angularSpeed = (orbit: number) => KEPLER / Math.pow(orbit, 1.5);
  const placePlanets = () => {
    for (const p of planets) {
      const a = p.project.planet.phase + orbitTime * angularSpeed(p.project.planet.orbit);
      p.pivot.position.set(Math.cos(a) * p.project.planet.orbit * orbitSquash, 0, Math.sin(a) * p.project.planet.orbit);
    }
  };
  placePlanets();

  const pick = () => {
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hitTargets, false)[0];
    const slug = hit ? (hit.object.userData.slug as string) : null;
    if (slug !== hovered) {
      hovered = slug;
      renderer.domElement.style.cursor = slug ? "pointer" : "default";
      callbacks.onHover(slug);
    }
  };

  const screenPositions: Record<string, ScreenPoint> = {};
  const project = () => {
    for (const p of planets) {
      p.pivot.getWorldPosition(tmp);
      tmp.y += p.project.planet.radius * 1.25;
      tmp.project(camera);
      screenPositions[p.project.slug] = {
        x: (tmp.x * 0.5 + 0.5) * width,
        y: (-tmp.y * 0.5 + 0.5) * height,
        visible: tmp.z < 1 && tmp.x > -1.1 && tmp.x < 1.1 && tmp.y > -1.1 && tmp.y < 1.1
      };
    }
    callbacks.onFrame(screenPositions);
  };

  const render = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!reduced) clock += dt;

    const active = highlight ?? hovered;
    const targetScale = frozen ? 0 : active ? 0.18 : 1;
    timeScale += (targetScale - timeScale) * Math.min(dt * 4, 1);
    if (!reduced) orbitTime += dt * timeScale;
    placePlanets();

    for (const p of planets) {
      const target = p.project.slug === active ? 1 : 0;
      p.hover += (target - p.hover) * Math.min(dt * 8, 1);
      if (reduced) p.hover = target;
      p.uniforms.uHover.value = p.hover;
      p.uniforms.uTime.value = clock;
      p.body.rotation.y = clock * 0.12 + p.project.planet.phase;
      (p.orbitLine.material as THREE.LineBasicMaterial).opacity = 0.11 + p.hover * 0.4;
      (p.orbitLine.material as THREE.LineBasicMaterial).color.set(p.hover > 0.5 ? p.project.planet.atmosphere : "#d4a574");
      for (const e of p.extras) e.update(clock);
    }
    sunUniforms.uTime.value = clock;
    starUniforms.uTime.value = clock;

    if (flying) {
      const target = bySlug.get(flying.slug)!;
      const k = Math.min((now - flying.start) / flying.duration, 1);
      const e = ease(k);
      target.pivot.getWorldPosition(tmp);
      const r = target.project.planet.radius;
      const dir = tmp.clone().normalize();
      const end = tmp.clone().add(new THREE.Vector3(dir.x * r * 1.2, r * 1.1, dir.z * r * 1.2 + r * 2.6));
      camera.position.lerpVectors(flying.from, end, e);
      lookAt.lerpVectors(flying.fromLook, tmp, e);
      camera.lookAt(lookAt);
      if (k >= 1) {
        const done = flying.resolve;
        flying = null;
        done();
      }
    } else {
      parallax.x += (parallax.tx - parallax.x) * Math.min(dt * 2.5, 1);
      parallax.y += (parallax.ty - parallax.y) * Math.min(dt * 2.5, 1);
      camera.position.set(home.pos.x + parallax.x * 2.2, home.pos.y - parallax.y * 1.4, home.pos.z);
      lookAt.copy(home.look);
      camera.lookAt(lookAt);
    }

    if (needsPick && !flying) {
      pick();
      needsPick = false;
    }
    renderer.render(scene, camera);
    project();
  };

  let frame = 0;
  let inView = true;
  const loop = (now: number) => {
    render(now);
    frame = inView && !document.hidden && (!reduced || flying) ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!frame && inView && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wake();
  });
  io.observe(container);
  const ro = new ResizeObserver(() => {
    resize();
    if (reduced) render(performance.now());
  });
  ro.observe(container);

  const onMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    if (!reduced) {
      parallax.tx = pointer.x * 0.5;
      parallax.ty = pointer.y * 0.5;
    }
    needsPick = true;
    if (reduced) {
      pick();
      render(performance.now());
    }
  };
  const onLeave = () => {
    pointer.set(10, 10);
    parallax.tx = parallax.ty = 0;
    needsPick = true;
    if (reduced) {
      pick();
      render(performance.now());
    }
  };
  const onClick = (e: MouseEvent) => {
    onMove(e as PointerEvent);
    pick();
    if (hovered) callbacks.onSelect(hovered);
  };
  const onVisibility = () => wake();

  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("pointerleave", onLeave);
  renderer.domElement.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", onVisibility);

  if (reduced) render(performance.now());
  else wake();

  return {
    setHighlight(slug) {
      highlight = slug;
      if (reduced) render(performance.now());
      else wake();
    },
    flyTo(slug) {
      return new Promise<void>((resolve) => {
        if (reduced || !bySlug.has(slug)) {
          resolve();
          return;
        }
        frozen = true;
        highlight = slug;
        flying = { slug, start: performance.now(), from: camera.position.clone(), fromLook: lookAt.clone(), resolve, duration: 950 };
        wake();
      });
    },
    dispose() {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      sunGlowTex.dispose();
      planetGlowTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}
