"use client";

import { useEffect, useRef, useState } from "react";

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Screen-space black hole, physically inspired: background light bent into an Einstein
// ring, a hot Keplerian disk that is Doppler-beamed (brighter on the side moving toward
// us), the far side of the disk lensed over the top of the shadow with a thin secondary
// image beneath it, and a thin photon ring.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform vec2 uCenter;
uniform float uScale;
uniform float uFocusAngle;
uniform float uFocus;
uniform float uIntensity;

const float PI = 3.14159265;
// Must match TILT and SQUASH in gravity-nav.tsx.
const float TILT = -0.1;
const float INCL = 0.22;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; }
  return s;
}
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float stars(vec2 p, float density) {
  vec2 g = floor(p), f = fract(p);
  float h = hash(g);
  vec2 c = vec2(hash(g + 1.3), hash(g + 7.7)) * 0.8 + 0.1;
  return step(density, h) * smoothstep(0.06 + 0.04 * hash(g + 3.1), 0.0, length(f - c)) * (0.4 + 0.6 * h);
}
// Angle-periodic noise: two samples blended across the atan seam.
float ringNoise(float ang, float r, vec2 k, float t) {
  float w = (ang + PI) / (2.0 * PI);
  float a = fbm(vec2((ang + t) * k.x, r * k.y));
  float b = fbm(vec2((ang - 2.0 * PI + t) * k.x, r * k.y));
  return mix(a, b, w);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uCenter * uRes) / min(uRes.x, uRes.y);
  uv /= uScale;
  uv += uPointer * 0.01;
  float r = length(uv);
  float rh = 0.12;
  vec2 dir = uv / max(r, 1e-4);

  // Light from behind is bent around the hole (deflection ~ 1/r), forming a faint Einstein ring.
  vec2 lensed = uv - dir * (1.5 * rh * rh / max(r, rh * 0.8));
  vec3 col = vec3(0.004, 0.006, 0.014);
  col += vec3(0.75, 0.82, 1.0) * stars(lensed * 52.0, 0.9) * 0.75;
  col += vec3(0.95, 0.95, 1.0) * stars(lensed * 120.0 + 3.0, 0.93) * 0.35;
  col += vec3(0.05, 0.08, 0.18) * pow(fbm(lensed * 2.0 + 4.0), 3.0) * 0.6;

  // Disk-plane coordinates; sa is +1 above the disk plane, -1 below; ca is -1 on the left.
  vec2 q = rot(uv, TILT);
  float ang = atan(q.y, q.x);
  float sa = q.y / max(r, 1e-4);
  float ca = q.x / max(r, 1e-4);
  vec2 d = vec2(q.x, q.y / INCL);
  float dr = length(d);
  float da = atan(d.y, d.x);
  float rin = rh * 1.25, rout = rh * 7.0;
  float t = clamp((dr - rin) / (rout - rin), 0.0, 1.0);

  // Keplerian shear: inner gas orbits faster, so streaks wind into a loose spiral.
  float omega = 0.6 / pow(max(dr / rh, 1.0), 1.5);
  float shear = log(max(dr / rh, 1.0)) * 0.6;
  float streak = 0.55 * ringNoise(da, dr, vec2(2.0, 30.0), uTime * omega + shear)
               + 0.5 * ringNoise(da, dr, vec2(7.0, 120.0), uTime * omega * 1.2 + shear);
  float focus = uFocus * exp(-pow(mod(da - uFocusAngle + PI, 2.0 * PI) - PI, 2.0) * 1.6);
  float band = smoothstep(rin, rin * 1.06, dr) * smoothstep(rout, rout * 0.25, dr);

  // Emission falls off with radius; Doppler beaming brightens the side moving toward us (left).
  float emit = pow(rin / max(dr, rin), 2.1);
  float dop = pow(clamp(1.0 - 0.5 * (d.x / max(dr, 1e-4)), 0.38, 1.45), 2.6);
  vec3 hot = vec3(0.92, 0.96, 1.0);
  vec3 mid = vec3(0.42, 0.58, 0.95);
  vec3 cool = vec3(0.12, 0.18, 0.45);
  vec3 diskCol = mix(hot, mid, smoothstep(0.0, 0.25, t));
  diskCol = mix(diskCol, cool, smoothstep(0.25, 0.9, t));
  diskCol = mix(diskCol, hot, clamp((dop - 1.0) * 0.25, 0.0, 0.6));
  vec3 disk = diskCol * emit * dop * (0.35 + 1.1 * streak) * 2.2 * (1.0 + focus * 1.4);
  float opacity = band * smoothstep(0.1, 0.6, streak + 0.3);

  float shadow = smoothstep(rh, rh * 0.975, r);
  float frontness = smoothstep(0.02, -0.05, d.y);

  // Far half of the disk, behind the hole.
  col += disk * band * (1.0 - frontness) * (1.0 - shadow);

  // Lensed image of the far side: the primary image arches over the shadow,
  // the secondary image is a thin arc hugging its underside.
  float lensDop = pow(clamp(1.0 - 0.5 * ca, 0.38, 1.45), 2.6);
  float crown = smoothstep(-0.35, 0.4, sa);
  float x = (r - rh * 1.02) / (rh * (0.12 + 0.9 * crown));
  float lensBand = smoothstep(0.0, 0.05, x) * exp(-x * 1.8) * crown;
  float lensStreak = ringNoise(ang, r, vec2(3.0, 70.0), uTime * 0.35);
  vec3 lensCol = mix(mid, hot, exp(-x * 2.5));
  col += lensCol * lensBand * lensDop * (0.45 + 0.9 * lensStreak) * 1.6 * (1.0 - shadow);
  float under = smoothstep(rh * 1.015, rh * 1.04, r) * smoothstep(rh * 1.2, rh * 1.06, r) * smoothstep(0.1, -0.5, sa);
  col += lensCol * under * lensDop * (0.4 + 0.8 * ringNoise(ang, r, vec2(5.0, 90.0), uTime * 0.4)) * 0.9;

  // Shadow, then the photon ring: thin, complete, brighter on the approaching side.
  col *= 1.0 - shadow;
  col += vec3(0.92, 0.97, 1.0) * exp(-pow((r - rh * 1.006) / (rh * 0.008), 2.0)) * lensDop * 0.9;
  col += vec3(0.25, 0.42, 0.9) * exp(-max(r - rh, 0.0) / (rh * 0.6)) * 0.12 * (1.0 - shadow);

  // Near half of the disk passes in front: hot gas that hides part of the shadow.
  col = mix(col, disk * 0.9, opacity * frontness * 0.92);
  col += disk * band * frontness * 0.25;

  col *= uIntensity;
  col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  float vig = smoothstep(1.9, 0.35, length((gl_FragCoord.xy / uRes - 0.5) * vec2(uRes.x / uRes.y, 1.0)));
  gl_FragColor = vec4(col * vig, 1.0);
}
`;

// Live controls another component can write every frame without React re-renders.
export type BlackHoleControl = { surge: number; focusAngle: number | null; focusStrength: number };

type Props = {
  className?: string;
  center?: [number, number];
  scale?: number;
  intensity?: number;
  focusAngle?: number | null;
  label?: string;
  // 0..1: how hard the black hole is feeding. Spins the vortex up and brightens it.
  surge?: number;
  control?: React.RefObject<BlackHoleControl | null>;
};

export function BlackHoleCanvas({ className, center = [0.5, 0.5], scale = 1, intensity = 1, focusAngle = null, label, surge = 0, control }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ center, scale, intensity, focusAngle, surge, control, focus: 0, surgeV: 0 });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Object.assign(live.current, { center, scale, intensity, focusAngle, surge, control });
  }, [center, scale, intensity, focusAngle, surge, control]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl || gl.isContextLost()) {
      setFailed(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Black hole shader failed:", gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program));
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("uRes"), uTime = u("uTime"), uPointer = u("uPointer"), uCenter = u("uCenter");
    const uScale = u("uScale"), uFocusAngle = u("uFocusAngle"), uFocus = u("uFocus"), uIntensity = u("uIntensity");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const quality = coarse ? 0.6 : 0.85;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let elapsed = 0;
    let lastAngle = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const draw = (now: number) => {
      resize();
      const s = live.current;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      const c = s.control?.current;
      const external = c && c.focusAngle !== null;
      const targetFocus = external ? c.focusStrength : s.focusAngle === null ? 0 : 1;
      s.focus += (targetFocus - s.focus) * 0.08;
      if (external) lastAngle = c.focusAngle as number;
      else if (s.focusAngle !== null) lastAngle = s.focusAngle;
      s.surgeV += (Math.max(s.surge, c?.surge ?? 0) - s.surgeV) * 0.06;
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
      last = now;
      elapsed += dt * (1 + s.surgeV * 3.5);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 12 : elapsed);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      // center is given top-down like CSS; gl_FragCoord runs bottom-up.
      gl.uniform2f(uCenter, s.center[0], 1 - s.center[1]);
      gl.uniform1f(uScale, s.scale);
      gl.uniform1f(uFocusAngle, lastAngle);
      gl.uniform1f(uFocus, s.focus);
      gl.uniform1f(uIntensity, s.intensity * (1 + s.surgeV * 0.5));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      draw(now);
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (reduced) {
        if (visible) draw(0);
      } else wake();
    });
    observer.observe(canvas);

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onVisibility = () => wake();
    if (!reduced && !coarse) window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    const ro = new ResizeObserver(() => reduced && draw(0));
    ro.observe(canvas);

    if (reduced) draw(0);
    else {
      last = performance.now();
      wake();
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      // No loseContext() here: in development React mounts twice, and the same canvas would
      // hand back the lost context on the second mount. The canvas frees it when removed.
    };
  }, []);

  if (failed) return <div className={`${className ?? ""} black-hole-fallback`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;

  return <canvas ref={canvasRef} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
