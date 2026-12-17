"use client";

import { useEffect, useRef, useState } from "react";

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// A wormhole as an embedding diagram: a polar grid on a sheet of spacetime that dips into a
// throat, seen at an angle. Inside the mouth the view looks down a tunnel toward the exit.
// uTravel (0..1) zooms the camera through the mouth and opens the exit, which is
// transparent so the page behind shows through the other side.
const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uCenter;
uniform float uScale;
uniform float uTravel;
uniform float uGlow;
uniform float uBg;
uniform float uFocusAngle;
uniform float uFocus;

const float PI = 3.14159265;
const float INC = 0.42;   // how flat the sheet looks (vertical squash)
const float K = 0.55;     // how far a dip moves a point down the screen
const float RT = 0.16;    // throat radius
const float DEPTH = 0.3;  // depth of the well at the throat

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float dip(float r) { return DEPTH * pow(RT / max(r, RT), 1.4); }
// Positive once the sheet at radius r projects beyond this pixel.
float gap(vec2 uv, float r) { return length(vec2(uv.x, (uv.y + K * dip(r)) / INC)) - r; }

// Anti-aliased line at integer values of c; w is the derivative to use.
float gridLine(float c, float w, float px) {
  float d = abs(fract(c + 0.5) - 0.5) / max(w, 1e-4);
  return 1.0 - clamp(d / px, 0.0, 1.0);
}
// Spoke coordinate whose derivative ignores the atan seam.
float spokeLine(vec2 p, float count, float px) {
  float c1 = atan(p.y, p.x) / (2.0 * PI) * count;
  float c2 = atan(-p.y, -p.x) / (2.0 * PI) * count;
  return gridLine(c1, min(fwidth(c1), fwidth(c2)), px);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uCenter * uRes) / min(uRes.x, uRes.y);
  uv /= uScale * (1.0 + 0.12 * uGlow);
  vec2 mouth = vec2(0.0, -K * DEPTH);

  // Travelling: the camera closes in on the mouth.
  float dive = smoothstep(0.0, 0.7, uTravel);
  float zoom = exp(-4.6 * dive * dive);
  vec2 raw = uv;
  uv = mouth + (raw - mouth) * zoom;
  // Inside the tunnel the view stops magnifying; motion comes from rings rushing past instead.
  vec2 uvT = mouth + (raw - mouth) * max(zoom, 0.16);

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float hole = 0.0;

  // Mouth of the throat, as seen at an angle.
  vec2 m = (uv - mouth) / vec2(RT, RT * INC);
  float mouthR = length(m);

  // Find the sheet point that lands on this pixel: step inward from the outside and refine the
  // first crossing. The outermost crossing is the nearest surface, so the funnel's front lip
  // correctly hides part of the throat. No crossing means we're looking down the throat.
  float r = length(vec2(uv.x, uv.y / INC));
  bool onSheet = false;
  const float RMAX = 2.6;
  if (r > RMAX || gap(uv, RMAX) > 0.0) {
    onSheet = true;
  } else {
    float prevR = RMAX;
    for (int i = 1; i <= 28; i++) {
      float t = float(i) / 28.0;
      float ri = RT + (RMAX - RT) * (1.0 - t) * (1.0 - t);
      if (gap(uv, ri) > 0.0) {
        float lo = ri;
        float hi = prevR;
        for (int j = 0; j < 7; j++) {
          float mid = (lo + hi) * 0.5;
          if (gap(uv, mid) > 0.0) lo = mid; else hi = mid;
        }
        r = (lo + hi) * 0.5;
        onSheet = true;
        break;
      }
      prevR = ri;
    }
  }

  if (onSheet) {
    vec2 pl = vec2(uv.x, (uv.y + K * dip(r)) / INC);
    float lr = log(max(r, RT) / RT);
    float rc = lr * 5.5 + uTime * 0.25;
    float rings = gridLine(rc, fwidth(rc), 1.1);
    float spokes = spokeLine(pl, 56.0, 1.0);
    float near = exp(-(r - RT) / 0.22);
    float fade = smoothstep(1.55, 0.45, r);
    float th = atan(pl.y, pl.x);
    float focus = uFocus * exp(-pow(mod(th - uFocusAngle + PI, 2.0 * PI) - PI, 2.0) * 2.5);
    float grid = max(rings * 0.85, spokes * 0.55) * (0.22 + 1.25 * near) * fade * (1.0 + focus * 1.3 + uGlow * 0.8);
    col += mix(vec3(0.28, 0.46, 0.95), vec3(0.85, 0.92, 1.0), near * 0.7) * grid;
    // Soft light pooling toward the rim.
    float rim = exp(-abs(r - RT) / 0.045);
    col += vec3(0.32, 0.52, 1.0) * rim * (0.35 + 0.9 * uGlow);
    col += vec3(0.2, 0.32, 0.75) * near * near * 0.12 * fade;
    alpha = clamp(max(grid, rim * 0.6) + near * near * 0.12 * fade, 0.0, 1.0);
  } else {
    // Down the throat: a tunnel toward the exit, which sits a little low in the mouth.
    float inside = smoothstep(0.25, 0.55, uTravel);
    vec2 exitAt = mouth + vec2(0.0, -RT * INC * 0.3) * (1.0 - inside);
    vec2 c = (uvT - exitAt) / vec2(RT, RT * mix(0.8, 1.0, inside));
    float tr = length(c);
    float depthC = 1.0 / max(tr, 0.015);
    float speed = 0.5 + 16.0 * uTravel * uTravel;
    float tc = depthC * 1.4 - uTime * speed * 0.35;
    float trings = gridLine(tc, fwidth(tc), 1.0);
    float tspokes = spokeLine(c, 28.0, 0.9);
    float fall = smoothstep(0.02, 0.6, tr);
    // Thin light streaks racing past along the walls.
    float laneC = atan(c.y, c.x) / (2.0 * PI) * 72.0;
    float lane = floor(laneC);
    float thin = pow(1.0 - abs(fract(laneC) - 0.5) * 2.0, 6.0);
    float streak = pow(noise(vec2(lane * 3.1, depthC * 0.6 - uTime * speed * 0.2)), 10.0) * thin * smoothstep(0.1, 0.6, tr);
    float tunnel = (trings * 0.7 + tspokes * 0.35) * fall * (0.3 + 1.3 * uTravel);
    col += vec3(0.32, 0.5, 1.0) * tunnel * 0.9;
    col += vec3(0.85, 0.9, 1.0) * streak * (0.4 + 2.4 * uTravel);
    // The far exit: a small light that opens into a ring as you arrive.
    float open = smoothstep(0.62, 1.0, uTravel);
    float exitR = 0.05 + 0.12 * uGlow + open * open * 3.2;
    col += vec3(0.75, 0.86, 1.0) * exp(-tr / 0.08) * (0.3 + 0.5 * uGlow) * (1.0 - open);
    col += vec3(0.82, 0.9, 1.0) * exp(-abs(tr - exitR) / (0.02 + 0.05 * open)) * open * 0.9;
    // Throat wall darkness, with the rim catching light.
    col += vec3(0.25, 0.45, 1.0) * exp(-max(1.0 - mouthR, 0.0) / 0.06) * (0.4 + 0.8 * uGlow);
    alpha = 0.92;
    // Opening the exit: transparent, so the destination shows through.
    hole = smoothstep(exitR * 0.95, exitR * 0.7, tr) * step(0.001, open);
    col *= 1.0 - hole;
    alpha *= 1.0 - hole;
  }

  // Backdrop while travelling (covers the page), never inside the opened exit.
  float bgA = uBg * (1.0 - hole);
  vec3 bg = vec3(0.01, 0.014, 0.03);
  col = col + bg * bgA * (1.0 - alpha);
  alpha = alpha + bgA * (1.0 - alpha);

  col = clamp(col, 0.0, 1.0);
  alpha = clamp(max(alpha, max(col.r, max(col.g, col.b))), 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;

// Live values the navigator writes every frame during a journey.
export type WormholeControl = {
  travel: number;
  glow: number;
  bg: number;
  focusAngle: number | null;
  // While travelling the canvas covers the viewport; these keep the wormhole where it was.
  center: [number, number] | null;
  scale: number | null;
};

export const WORMHOLE = { INC: 0.42, K: 0.55, RT: 0.16, DEPTH: 0.3 };

type Props = {
  className?: string;
  scale?: number;
  control: React.RefObject<WormholeControl | null>;
  label?: string;
};

export function WormholeCanvas({ className, scale = 1, control, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ scale, control });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    live.current = { scale, control };
  }, [scale, control]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl || gl.isContextLost() || !gl.getExtension("OES_standard_derivatives")) {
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
      console.warn("Wormhole shader failed:", gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program));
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
    gl.clearColor(0, 0, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("uRes"), uTime = u("uTime"), uCenter = u("uCenter"), uScale = u("uScale");
    const uTravel = u("uTravel"), uGlow = u("uGlow"), uBg = u("uBg"), uFocusAngle = u("uFocusAngle"), uFocus = u("uFocus");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let elapsed = 0;
    let focus = 0;
    let lastAngle = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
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
      const c = live.current.control.current;
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
      last = now;
      elapsed += dt;
      const angle = c?.focusAngle ?? null;
      focus += ((angle === null ? 0 : 1) - focus) * 0.1;
      if (angle !== null) lastAngle = angle;
      // At rest, lift the sheet so the throat's mouth sits in the middle of the canvas.
      const lift = (WORMHOLE.K * WORMHOLE.DEPTH * live.current.scale * Math.min(canvas.width, canvas.height)) / canvas.height;
      const center = c?.center ?? [0.5, 0.5 - lift];
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 4 : elapsed);
      gl.uniform2f(uCenter, center[0], 1 - center[1]);
      gl.uniform1f(uScale, c?.scale ?? live.current.scale);
      gl.uniform1f(uTravel, c?.travel ?? 0);
      gl.uniform1f(uGlow, c?.glow ?? 0);
      gl.uniform1f(uBg, c?.bg ?? 0);
      gl.uniform1f(uFocusAngle, lastAngle);
      gl.uniform1f(uFocus, focus);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      draw(now);
      const travelling = (live.current.control.current?.travel ?? 0) > 0;
      frame = (visible || travelling) && !document.hidden && !reduced ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (reduced) draw(performance.now());
      else if (visible) wake();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => draw(performance.now()));
    ro.observe(canvas);
    const onVisibility = () => !reduced && wake();
    document.addEventListener("visibilitychange", onVisibility);
    if (reduced) draw(performance.now());
    else wake();

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  if (failed) return <div className={`${className ?? ""} wormhole-fallback`} role={label ? "img" : undefined} aria-label={label} />;
  return <canvas ref={canvasRef} className={className} role={label ? "img" : undefined} aria-label={label} />;
}
