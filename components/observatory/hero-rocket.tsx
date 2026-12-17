"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BlackHoleControl } from "./black-hole-canvas";
import { fromDisk, swallowAndArrive, toast, toDisk } from "./suction";

// Where the black hole can drop you.
const EXITS = [
  { id: "observatory", label: "the solar system" },
  { id: "navigate", label: "the gravity well" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "certifications", label: "Certifications" },
  { id: "contact", label: "Contact" }
];

const TURN = 230; // deg/s
const THRUST = 430; // px/s²
const MAX_SPEED = 520; // px/s, raised near the hole
const DRAG = 0.35; // per second, reduced near the hole
// Pull a = PULL·R²/d² (R = shadow radius in px): ~300 px/s² at 2R, beats full thrust inside ~1.7R.
const PULL = 1200;
// Sideways pull in the direction the disk turns, as a fraction of the pull. Bends paths.
const SWIRL = 0.32;
// The rocket starts its final plunge inside this many shadow radii.
const PLUNGE_AT = 1.3;
// Chance that an approach turns into a slingshot near miss (first approach, later ones).
const SLINGSHOT_CHANCE = [0.6, 0.3];
// Plunge path follows the same rounder ellipse as the shared infall animation.
const PATH_SQUASH = 0.55;
const MAX_PARTICLES = 260;

type Phase = "parked" | "flying" | "plunge" | "gone";
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; kind: 0 | 1 | 2 };
type Mote = { r: number; a: number; size: number; dx: number; dy: number };

type Props = {
  // Black hole centre as a fraction of the hero, top-down, and the shader's scale.
  hole: [number, number];
  holeScale: number;
  // Where the rocket waits, as a fraction of the hero.
  home: [number, number];
  control: React.RefObject<BlackHoleControl | null>;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const angleTo = (from: number, to: number) => ((to - from + 540) % 360) - 180;

export function HeroRocket({ hole, holeScale, home, control }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rocketRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const flameRef = useRef<HTMLSpanElement>(null);
  const [flying, setFlying] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [hidden, setHidden] = useState(false);
  const live = useRef({ hole, holeScale, home, control });
  const sim = useRef({
    phase: "parked" as Phase,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -30,
    thrust: 0,
    stretch: 0,
    opacity: 1,
    target: null as { x: number; y: number } | null,
    keys: new Set<string>(),
    approaches: 0,
    sling: { active: false, sign: 1, t: 0, cooldown: 0 },
    plunge: { r: 0, r0: 0, a: 0, t: 0 },
    particles: [] as Particle[],
    // Recent engine positions, drawn as a fading luminous ribbon.
    ribbon: [] as { x: number; y: number; age: number }[],
    ribbonLife: 0.35,
    heat: 0,
    motes: [] as Mote[],
    motesAlpha: 0,
    pulse: 0,
    entryAngle: 0,
    lastEx: NaN,
    lastEy: NaN,
    time: 0,
    wake: () => {}
  });

  useEffect(() => {
    live.current = { hole, holeScale, home, control };
  }, [hole, holeScale, home, control]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const id = requestAnimationFrame(() => {
      setHidden(reduced);
      setCoarse(isCoarse);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const park = useCallback(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const s = sim.current;
    s.phase = "parked";
    s.x = layer.clientWidth * live.current.home[0];
    s.y = layer.clientHeight * live.current.home[1];
    s.vx = s.vy = 0;
    s.angle = -30;
    s.thrust = s.stretch = 0;
    s.opacity = 1;
    s.lastEx = s.lastEy = NaN;
    s.ribbon = [];
    s.target = null;
    s.approaches = 0;
    s.sling = { active: false, sign: 1, t: 0, cooldown: 0 };
  }, []);

  const launch = () => {
    const s = sim.current;
    if (s.phase === "plunge" || s.phase === "gone") return;
    if (s.phase === "flying") {
      s.phase = "parked";
      s.vx = s.vy = 0;
      setFlying(false);
    } else {
      s.phase = "flying";
      setFlying(true);
    }
    s.wake();
  };

  useEffect(() => {
    if (hidden) return;
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    const rocket = rocketRef.current;
    const hero = layer?.parentElement;
    if (!layer || !canvas || !rocket || !hero) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = sim.current;
    let frame = 0;
    let last = performance.now();
    let visible = true;
    let width = 1;
    let height = 1;
    let dpr = 1;
    const timers: number[] = [];

    const geometry = () => {
      const R = 0.12 * live.current.holeScale * Math.min(width, height);
      return { hx: width * live.current.hole[0], hy: height * live.current.hole[1], R };
    };

    // Disk-plane angle of a point, matching the shader's focus angle.
    const diskAngleOf = (dx: number, dy: number) => {
      const q = toDisk(dx, dy);
      return Math.atan2(q.y, q.x);
    };

    const emit = (x: number, y: number, vx: number, vy: number, life: number, size: number, kind: Particle["kind"]) => {
      if (s.particles.length >= MAX_PARTICLES) s.particles.shift();
      s.particles.push({ x, y, vx, vy, life, max: life, size, kind });
    };

    // Player input plus gravity while the rocket is under control.
    const fly = (dt: number) => {
      const { hx, hy, R } = geometry();
      const gx = hx - s.x;
      const gy = hy - s.y;
      const d = Math.max(Math.hypot(gx, gy), 1);
      const nx = gx / d;
      const ny = gy / d;
      const prox = clamp(1 - (d - R) / (5 * R), 0, 1);
      // Steering authority fades near the horizon: harder to hold a line.
      let authority = clamp((d - 1.15 * R) / (2.2 * R), 0.18, 1);

      // Near-miss slingshot: on an inbound approach, sometimes whip around and back out.
      const sl = s.sling;
      sl.cooldown = Math.max(0, sl.cooldown - dt);
      const inbound = s.vx * nx + s.vy * ny;
      if (!sl.active && sl.cooldown === 0 && d < 2.6 * R && inbound > 30) {
        const chance = SLINGSHOT_CHANCE[Math.min(s.approaches, 1)];
        s.approaches++;
        sl.cooldown = 3;
        if (Math.random() < chance) {
          // Swing round on whichever side the rocket is already curving toward.
          const cross = nx * s.vy - ny * s.vx;
          sl.active = true;
          sl.sign = cross > 0 ? -1 : 1;
          sl.t = 0;
        }
      }
      let radial = 1;
      let swirl = SWIRL;
      if (sl.active) {
        sl.t += dt;
        radial = 0.5;
        swirl = 1.9 * sl.sign;
        authority *= 0.35;
        // Shove it back out if it grazes too deep, so the near miss always escapes.
        if (d < 1.55 * R) {
          const push = (1.55 * R - d) * 3 * 60 * dt;
          s.vx -= nx * push;
          s.vy -= ny * push;
        }
        if (d > 3.3 * R || sl.t > 2.4) sl.active = false;
      }

      let thrusting = false;
      let turn = 0;
      const keyThrust = s.keys.has("ArrowUp") || s.keys.has("w");
      if (s.keys.has("ArrowLeft") || s.keys.has("a")) turn -= 1;
      if (s.keys.has("ArrowRight") || s.keys.has("d")) turn += 1;
      const keyboard = keyThrust || turn !== 0;
      let aimX = s.vx;
      let aimY = s.vy;
      if (keyboard) {
        s.angle += turn * TURN * dt;
        if (keyThrust) {
          const rad = ((s.angle - 90) * Math.PI) / 180;
          s.vx += Math.cos(rad) * THRUST * authority * dt;
          s.vy += Math.sin(rad) * THRUST * authority * dt;
          thrusting = true;
        }
      } else if (s.target) {
        // Seek the pointer, easing off as it gets close so the rocket hovers by the cursor.
        const tx = s.target.x - s.x;
        const ty = s.target.y - s.y;
        const dist = Math.hypot(tx, ty);
        const want = Math.min(MAX_SPEED * 0.85, dist * 2.6);
        const sx = (dist > 1 ? (tx / dist) * want : 0) - s.vx;
        const sy = (dist > 1 ? (ty / dist) * want : 0) - s.vy;
        const mag = Math.hypot(sx, sy);
        const k = mag > THRUST ? THRUST / mag : 1;
        s.vx += sx * k * authority * dt * 3;
        s.vy += sy * k * authority * dt * 3;
        thrusting = mag > 60 && dist > 14;
        if (thrusting) {
          aimX = sx;
          aimY = sy;
        }
      }

      // Gravity: inverse-square pull plus a swirl along the disk's rotation (clockwise on screen).
      const dg = Math.max(d, 0.6 * R);
      const g = (PULL * R * R) / (dg * dg);
      s.vx += (nx * radial + ny * swirl) * g * dt;
      s.vy += (ny * radial - nx * swirl) * g * dt;
      // A little smooth buffeting that grows near the hole.
      const buffet = prox * prox * 110;
      s.vx += (Math.sin(s.time * 2.3 + 1.1) + Math.sin(s.time * 3.7)) * buffet * dt;
      s.vy += (Math.cos(s.time * 2.9 + 0.4) + Math.sin(s.time * 1.9 + 2.0)) * buffet * dt;

      const damp = Math.max(0, 1 - DRAG * (1 - 0.8 * prox) * dt);
      s.vx *= damp;
      s.vy *= damp;
      const speed = Math.hypot(s.vx, s.vy);
      const cap = MAX_SPEED * (1 + 1.6 * prox);
      if (speed > cap) {
        s.vx *= cap / speed;
        s.vy *= cap / speed;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const m = 18;
      if (s.x < m || s.x > width - m) {
        s.vx *= -0.4;
        s.x = clamp(s.x, m, width - m);
      }
      if (s.y < m + 64 || s.y > height - m) {
        s.vy *= -0.4;
        s.y = clamp(s.y, m + 64, height - m);
      }

      // Nose follows thrust, then the curving path as gravity takes over.
      if (!keyboard && Math.hypot(aimX, aimY) > 6) {
        const aim = (Math.atan2(aimY, aimX) * 180) / Math.PI + 90;
        s.angle += clamp(angleTo(s.angle, aim) / 20, -1, 1) * TURN * (1.6 + prox * 2) * dt;
      }
      s.thrust += ((thrusting ? 1 : 0) - s.thrust) * Math.min(dt * 10, 1);
      s.stretch = prox * prox * 0.5;

      // The black hole reacts as the rocket nears: its disk brightens toward it.
      const c = live.current.control.current;
      if (c) {
        c.focusAngle = diskAngleOf(s.x - hx, s.y - hy);
        c.focusStrength = Math.max(prox * prox * 0.8, s.pulse);
        c.surge = Math.max(prox * prox * prox * 0.3, s.pulse);
      }

      // Engine trail: denser and longer-lived near the hole.
      const back = ((s.angle + 90) * Math.PI) / 180;
      const ex = s.x + Math.cos(back) * 18;
      const ey = s.y + Math.sin(back) * 18;
      const rate = (s.thrust > 0.2 ? 70 : speed > 40 ? 14 : 0) * (1 + 2.5 * prox);
      // Spread this frame's particles along the path the engine travelled, so the trail is continuous.
      const fromX = Number.isNaN(s.lastEx) ? ex : s.lastEx;
      const fromY = Number.isNaN(s.lastEy) ? ey : s.lastEy;
      const travelled = Math.hypot(ex - fromX, ey - fromY);
      let count = Math.max(rate * dt, rate > 0 ? travelled / 3.5 : 0);
      s.lastEx = ex;
      s.lastEy = ey;
      while (count > 0) {
        if (count < 1 && Math.random() > count) break;
        count -= 1;
        const u = Math.random();
        const spread = (Math.random() - 0.5) * 50;
        const sp = 90 + Math.random() * 60;
        emit(
          fromX + (ex - fromX) * u,
          fromY + (ey - fromY) * u,
          Math.cos(back) * sp + s.vx * 0.3 + spread * Math.sin(back),
          Math.sin(back) * sp + s.vy * 0.3 - spread * Math.cos(back),
          (0.35 + Math.random() * 0.4) * (1 + 1.6 * prox),
          1.4 + Math.random() * 1.6,
          prox > 0.55 ? 1 : 0
        );
      }

      s.ribbon.push({ x: ex, y: ey, age: 0 });
      s.ribbonLife = 0.35 + 0.9 * prox;
      s.heat = prox;

      if (d < PLUNGE_AT * R && !sl.active) startPlunge();
    };

    const startPlunge = () => {
      const { hx, hy } = geometry();
      const q = toDisk(s.x - hx, s.y - hy, PATH_SQUASH);
      const r = Math.hypot(q.x, q.y);
      s.phase = "plunge";
      s.plunge = { r, r0: r, a: Math.atan2(q.y, q.x), t: 0 };
      s.entryAngle = diskAngleOf(s.x - hx, s.y - hy);
      s.target = null;
      s.keys.clear();
    };

    // Past the point of no return: the path winds in faster and faster, the rocket
    // stretches along its path, its trail flares, and it slips behind the horizon.
    const plunge = (dt: number) => {
      const { hx, hy, R } = geometry();
      const p = s.plunge;
      p.t += dt;
      const k = clamp(1 - p.r / p.r0, 0, 1);
      p.r = Math.max(0, p.r - (p.r0 * 0.55 + (p.r0 - p.r) * 3.4) * dt);
      p.a -= Math.min(2.4 * Math.pow(p.r0 / Math.max(p.r, p.r0 * 0.08), 1.5), 38) * dt;
      const pos = fromDisk(p.r * Math.cos(p.a), p.r * Math.sin(p.a), PATH_SQUASH);
      const nx = hx + pos.x;
      const ny = hy + pos.y;
      s.vx = (nx - s.x) / Math.max(dt, 1e-3);
      s.vy = (ny - s.y) / Math.max(dt, 1e-3);
      s.x = nx;
      s.y = ny;
      const heading = (Math.atan2(s.vy, s.vx) * 180) / Math.PI + 90;
      s.angle += angleTo(s.angle, heading) * Math.min(dt * 14, 1);
      s.thrust = 1;
      s.stretch = 0.5 + k * 1.1;
      const dScreen = Math.hypot(s.x - hx, s.y - hy);
      s.opacity = clamp((dScreen - 0.55 * R) / (0.5 * R), 0, 1);

      // Trail intensifies into a blue-white streak.
      const back = ((s.angle + 90) * Math.PI) / 180;
      const fromX = Number.isNaN(s.lastEx) ? s.x : s.lastEx;
      const fromY = Number.isNaN(s.lastEy) ? s.y : s.lastEy;
      const n = Math.max(6, Math.ceil(Math.hypot(s.x - fromX, s.y - fromY) / 3));
      for (let i = 0; i < n; i++) {
        const u = i / n;
        emit(fromX + (s.x - fromX) * u, fromY + (s.y - fromY) * u, Math.cos(back) * 40 + (Math.random() - 0.5) * 40, Math.sin(back) * 40 + (Math.random() - 0.5) * 40, 0.5 + Math.random() * 0.5, 1.2 + Math.random() * 1.6, k > 0.5 ? 2 : 1);
      }
      s.lastEx = s.x;
      s.lastEy = s.y;
      s.ribbon.push({ x: s.x, y: s.y, age: 0 });
      s.ribbonLife = 1.1;
      s.heat = 1;
      const c = live.current.control.current;
      if (c) {
        c.focusAngle = s.entryAngle;
        c.focusStrength = 0.6 + k * 0.4;
        c.surge = 0.35 + k * 0.4;
      }

      if (dScreen < 0.5 * R || p.t > 1.8) swallowed();
    };

    const swallowed = () => {
      const { hx, hy } = geometry();
      s.phase = "gone";
      s.opacity = 0;
      // A short luminous streak along the final heading.
      const dir = Math.atan2(s.vy, s.vx);
      for (let n = 0; n < 42; n++) {
        const sp = 120 + Math.random() * 260;
        const spread = (Math.random() - 0.5) * 0.5;
        emit(s.x, s.y, Math.cos(dir + spread) * sp, Math.sin(dir + spread) * sp, 0.4 + Math.random() * 0.5, 1 + Math.random() * 1.6, 2);
      }
      // The disk flares where it went in, then settles.
      s.pulse = 1;
      timers.push(
        window.setTimeout(() => {
          const rect = layer.getBoundingClientRect();
          const exit = EXITS[Math.floor(Math.random() * EXITS.length)];
          swallowAndArrive(rect.left + hx, rect.top + hy, exit.id, () => {
            park();
            s.particles = [];
            setFlying(false);
            draw();
            // Respawn at the launch spot with a small engine puff.
            rocket.animate([{ opacity: 0, filter: "brightness(2)" }, { opacity: 1, filter: "brightness(1)" }], { duration: 900, easing: "ease-out" });
          }).then(() => toast(`The black hole spat you out near ${exit.label}.`));
        }, 650)
      );
    };

    const updateParticles = (dt: number) => {
      const { hx, hy, R } = geometry();
      const kept: Particle[] = [];
      for (const p of s.particles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        // Particles feel the hole too, so trails bend and get drawn in.
        const gx = hx - p.x;
        const gy = hy - p.y;
        const d = Math.max(Math.hypot(gx, gy), 1);
        if (d < 0.95 * R) continue;
        const g = (0.7 * PULL * R * R) / (d * d);
        p.vx += (gx / d + (gy / d) * SWIRL) * g * dt;
        p.vy += (gy / d - (gx / d) * SWIRL) * g * dt;
        p.vx *= 1 - 1.6 * dt;
        p.vy *= 1 - 1.6 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        kept.push(p);
      }
      s.particles = kept;
      for (const r of s.ribbon) r.age += dt;
      while (s.ribbon.length && s.ribbon[0].age > s.ribbonLife) s.ribbon.shift();

      // Faint dust orbiting in the disk plane while the rocket is out; its wake nudges the dust.
      const motesOn = s.phase === "parked" ? 0 : 1;
      s.motesAlpha += (motesOn - s.motesAlpha) * Math.min(dt * 2, 1);
      if (s.motesAlpha > 0.01) {
        if (!s.motes.length) {
          s.motes = Array.from({ length: 34 }, () => ({ r: 1.7 + Math.random() * 3.2, a: Math.random() * Math.PI * 2, size: 0.6 + Math.random() * 1.1, dx: 0, dy: 0 }));
        }
        for (const m of s.motes) {
          m.a -= (0.9 / Math.pow(m.r, 1.5)) * dt;
          const pos = fromDisk(m.r * R * Math.cos(m.a), m.r * R * Math.sin(m.a), PATH_SQUASH);
          const wx = hx + pos.x + m.dx - s.x;
          const wy = hy + pos.y + m.dy - s.y;
          const wd = Math.hypot(wx, wy);
          if (wd < 60 && s.phase === "flying") {
            const push = (1 - wd / 60) * 50 * dt * (0.4 + s.thrust);
            m.dx += (wx / Math.max(wd, 1)) * push;
            m.dy += (wy / Math.max(wd, 1)) * push;
          }
          m.dx *= 1 - 0.8 * dt;
          m.dy *= 1 - 0.8 * dt;
        }
      }

      s.pulse = Math.max(0, s.pulse - dt * 0.8);
      const c = live.current.control.current;
      if (c && s.phase !== "flying" && s.phase !== "plunge") {
        if (s.pulse > 0) c.focusAngle = s.entryAngle;
        c.focusStrength = s.pulse;
        c.surge = s.pulse * 0.6;
        if (s.pulse === 0) c.focusAngle = null;
      }
    };

    const COLORS = ["255, 190, 120", "160, 200, 255", "235, 244, 255"];
    const draw = () => {
      const { hx, hy, R } = geometry();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      const back = ((s.angle + 90) * Math.PI) / 180;
      const ex = s.x + Math.cos(back) * 16;
      const ey = s.y + Math.sin(back) * 16;

      if (s.motesAlpha > 0.01) {
        for (const m of s.motes) {
          const pos = fromDisk(m.r * R * Math.cos(m.a), m.r * R * Math.sin(m.a), PATH_SQUASH);
          const mx = hx + pos.x + m.dx;
          const my = hy + pos.y + m.dy;
          // Lit by the engine when the rocket passes close.
          const lit = s.opacity * s.thrust * Math.exp(-Math.hypot(mx - ex, my - ey) / 70);
          const a = s.motesAlpha * (0.1 + lit * 0.9);
          ctx.fillStyle = `rgba(${lit > 0.15 ? "255, 214, 170" : "180, 205, 255"}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.size * (1 + lit), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (s.ribbon.length > 1) {
        // Warm engine colour far out, blue-white as the hole takes over.
        const r = Math.round(255 - 75 * s.heat);
        const g = Math.round(190 + 30 * s.heat);
        const b = Math.round(120 + 135 * s.heat);
        ctx.lineCap = "round";
        for (let i = 1; i < s.ribbon.length; i++) {
          const a = s.ribbon[i - 1];
          const c = s.ribbon[i];
          const fade = 1 - c.age / s.ribbonLife;
          if (fade <= 0) continue;
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(fade * 0.55).toFixed(3)})`;
          ctx.lineWidth = 0.4 + fade * (1.6 + s.heat * 1.4);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
      }
      for (const p of s.particles) {
        const t = p.life / p.max;
        ctx.fillStyle = `rgba(${COLORS[p.kind]}, ${(t * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      // Engine light.
      if (s.opacity > 0 && s.thrust > 0.05 && s.phase !== "parked") {
        const glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, 34);
        glow.addColorStop(0, `rgba(255, 190, 120, ${(0.32 * s.thrust * s.opacity).toFixed(3)})`);
        glow.addColorStop(1, "rgba(255, 190, 120, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(ex - 34, ey - 34, 68, 68);
      }
      ctx.globalCompositeOperation = "source-over";

      rocket.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%) rotate(${s.angle}deg)`;
      rocket.style.opacity = String(s.opacity);
      rocket.style.visibility = s.phase === "gone" ? "hidden" : "";
      if (bodyRef.current) {
        bodyRef.current.style.transform = `scale(${(1 - Math.min(s.stretch * 0.25, 0.6)).toFixed(3)}, ${(1 + s.stretch * 0.45).toFixed(3)})`;
      }
      if (flameRef.current) {
        flameRef.current.style.opacity = s.phase === "parked" ? "0" : s.thrust.toFixed(2);
        flameRef.current.style.height = `${Math.min(14 + s.thrust * 8 + s.stretch * 5, 28).toFixed(1)}px`;
      }
    };

    const resize = () => {
      width = layer.clientWidth;
      height = layer.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (s.phase === "parked") park();
      draw();
    };

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      s.time += dt;
      if (s.phase === "flying") fly(dt);
      else if (s.phase === "plunge") plunge(dt);
      updateParticles(dt);
      draw();
      const busy = s.phase === "flying" || s.phase === "plunge" || s.particles.length > 0 || s.ribbon.length > 0 || s.motesAlpha > 0.01 || s.pulse > 0;
      frame = busy && visible ? requestAnimationFrame(step) : 0;
    };
    s.wake = () => {
      if (!frame && visible) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (s.phase !== "flying") return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === "Escape") {
        s.phase = "parked";
        s.vx = s.vy = 0;
        setFlying(false);
        return;
      }
      if (!["ArrowUp", "ArrowLeft", "ArrowRight", "w", "a", "d"].includes(key)) return;
      e.preventDefault();
      if (e.type === "keydown") s.keys.add(key);
      else s.keys.delete(key);
    };
    // The rocket follows the pointer (mouse hover, or a finger dragging on touch screens).
    const onPoint = (e: PointerEvent) => {
      if (s.phase !== "flying") return;
      const r = layer.getBoundingClientRect();
      s.target = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    // Scrolling the hero away ends the flight; the loop sleeps while it's off screen.
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible && s.phase === "flying") {
          s.phase = "parked";
          s.vx = s.vy = 0;
          setFlying(false);
        }
        if (visible) s.wake();
      },
      { threshold: 0.3 }
    );
    io.observe(hero);
    const ro = new ResizeObserver(resize);
    ro.observe(layer);

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("pointermove", onPoint);
    window.addEventListener("pointerdown", onPoint);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("pointermove", onPoint);
      window.removeEventListener("pointerdown", onPoint);
      s.wake = () => {};
      const c = live.current.control.current;
      if (c) Object.assign(c, { surge: 0, focusAngle: null, focusStrength: 0 });
    };
  }, [hidden, park]);

  if (hidden) return null;

  return (
    <div className={`rocket-layer ${flying ? "is-flying" : ""}`} ref={layerRef}>
      <canvas className="rocket-trail" ref={canvasRef} aria-hidden="true" />
      <button
        ref={rocketRef}
        type="button"
        className="rocket"
        aria-pressed={flying}
        aria-label={flying ? "Rocket is flying and follows your pointer. Click it or press Escape to park." : "Launch the rocket"}
        onClick={launch}
      >
        <span className="rocket-body" ref={bodyRef}>
          <svg viewBox="0 0 24 40" aria-hidden="true">
            <defs>
              <linearGradient id="rocket-body" x1="0" x2="1">
                <stop offset="0" stopColor="#b8bcc8" />
                <stop offset="0.5" stopColor="#f4f1ea" />
                <stop offset="1" stopColor="#9a9eaa" />
              </linearGradient>
            </defs>
            <path d="M12 1c5 5 7 12 7 19v8H5v-8c0-7 2-14 7-19z" fill="url(#rocket-body)" />
            <circle cx="12" cy="15" r="3.2" fill="#0d1a33" stroke="#d4a574" strokeWidth="1.2" />
            <path d="M5 21l-4 9 4-1zM19 21l4 9-4-1z" fill="#d4a574" />
            <rect x="8" y="28" width="8" height="3" rx="1" fill="#6b6f7a" />
          </svg>
          <span className="rocket-flame" ref={flameRef} aria-hidden="true" />
        </span>
      </button>
      <p className="rocket-hint" aria-live="polite">
        {flying ? "Mind the black hole" : coarse ? "Tap the rocket to launch" : "Click the rocket to fly it"}
      </p>
    </div>
  );
}
