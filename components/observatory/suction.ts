// Shared "swallowed by the black hole" effects, used by the section navigator and the hero rocket.

// The disk plane in the shader: rotated -0.1 rad and squashed to 0.22 vertically (y up).
// Must match TILT and INCL in black-hole-canvas.tsx.
export const TILT = -0.1;
export const SQUASH = 0.22;
const cosT = Math.cos(TILT);
const sinT = Math.sin(TILT);

// Screen offset (y down) → disk-plane coordinates, and back.
export const toDisk = (x: number, y: number, squash = SQUASH) => {
  const uy = -y;
  return { x: cosT * x - sinT * uy, y: (sinT * x + cosT * uy) / squash };
};
export const fromDisk = (x: number, y: number, squash = SQUASH) => {
  const qy = y * squash;
  return { x: cosT * x + sinT * qy, y: -(-sinT * x + cosT * qy) };
};

export const CAPTURE_MS = 1250;
const COLLAPSE_MS = 520;
const EMERGE_MS = 760;

// The fall uses a rounder ellipse than the disk so objects above and below stay in frame.
const PATH_SQUASH = 0.55;

// Keyframes that drag an element from its offset (dx, dy) to the core along an
// accelerating spiral in the disk plane, turning the same way the disk does,
// stretching along its path and fading as it crosses the horizon.
// `spin` is the element's starting rotation in degrees.
export function infallKeyframes(dx: number, dy: number, spin = 0): Keyframe[] {
  const start = toDisk(dx, dy, PATH_SQUASH);
  const r0 = Math.hypot(start.x, start.y);
  const a0 = Math.atan2(start.y, start.x);
  const turns = 1.2;
  const steps = 36;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const e = Math.pow(t, 1.9);
    const r = r0 * Math.pow(1 - e, 1.1);
    const a = a0 - turns * Math.PI * 2 * e;
    return { t, e, ...fromDisk(r * Math.cos(a), r * Math.sin(a), PATH_SQUASH) };
  });
  return points.map((p, i) => {
    const next = points[Math.min(i + 1, steps)];
    const prev = points[Math.max(i - 1, 0)];
    const tangent = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI;
    const align = Math.pow(p.e, 0.8);
    const angle = spin + (tangent - spin) * align;
    const base = 1 - 0.92 * Math.pow(p.e, 1.15);
    const stretch = Math.pow(p.e, 2);
    const opacity = p.t < 0.78 ? 1 : Math.max(0, 1 - (p.t - 0.78) / 0.22);
    return {
      offset: p.t,
      opacity,
      filter: `blur(${(p.e * 3).toFixed(2)}px) brightness(${(1 + p.e * 0.9).toFixed(2)})`,
      transform: `translate(${(p.x - dx).toFixed(1)}px, ${(p.y - dy).toFixed(1)}px) rotate(${angle.toFixed(1)}deg) scale(${(base * (1 + 1.8 * stretch)).toFixed(3)}, ${(base * (1 - 0.65 * stretch)).toFixed(3)})`
    };
  });
}

export function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return null;
  el.scrollIntoView({ behavior: "instant", block: "start" });
  const heading = el.querySelector<HTMLElement>("h2, h1");
  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
  // A real history entry, so Back returns to where the journey started.
  if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
  return el;
}

function overlay(className: string) {
  let el = document.querySelector<HTMLDivElement>(`body > .${className}`);
  if (!el) {
    el = document.createElement("div");
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  return el;
}

// A burst of light at the horizon as something crosses it.
export function flashAt(x: number, y: number, size = 220) {
  const flash = document.createElement("div");
  flash.className = "suction-flash";
  flash.setAttribute("aria-hidden", "true");
  Object.assign(flash.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  document.body.appendChild(flash);
  flash
    .animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.2)" },
        { opacity: 0.95, transform: "translate(-50%, -50%) scale(1)", offset: 0.25 },
        { opacity: 0, transform: "translate(-50%, -50%) scale(1.9)" }
      ],
      { duration: 520, easing: "ease-out" }
    )
    .finished.finally(() => flash.remove());
}

export function toast(message: string) {
  const el = overlay("suction-toast");
  el.setAttribute("aria-hidden", "false");
  el.setAttribute("role", "status");
  el.textContent = message;
  el.getAnimations().forEach((a) => a.cancel());
  el.animate(
    [
      { opacity: 0, transform: "translate(-50%, 12px)" },
      { opacity: 1, transform: "translate(-50%, 0)", offset: 0.12 },
      { opacity: 1, transform: "translate(-50%, 0)", offset: 0.85 },
      { opacity: 0, transform: "translate(-50%, -6px)" }
    ],
    { duration: 3200, easing: "ease-out", fill: "forwards" }
  );
}

// Darkness spreads out from (x, y) until it covers the page; `whileDark` runs at that
// moment; then the page jumps to the section and opens again from the centre.
export async function swallowAndArrive(x: number, y: number, sectionId: string, whileDark?: () => void) {
  const veil = overlay("suction-veil");
  veil.style.setProperty("--cx", `${x}px`);
  veil.style.setProperty("--cy", `${y}px`);
  veil.classList.add("is-active");
  await veil.animate([{ "--r": "0vmax" }, { "--r": "170vmax" }], { duration: COLLAPSE_MS, easing: "cubic-bezier(0.55, 0, 0.9, 0.3)", fill: "forwards" }).finished;

  whileDark?.();
  const section = jumpTo(sectionId);
  section?.querySelector<HTMLElement>(".section-head")?.animate(
    [
      { opacity: 0, transform: "scale(0.9)", filter: "blur(10px)" },
      { opacity: 1, transform: "scale(1)", filter: "blur(0)" }
    ],
    { duration: EMERGE_MS + 200, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }
  );
  veil.classList.add("is-opening");
  veil.style.setProperty("--cx", "50%");
  veil.style.setProperty("--cy", "45%");
  await veil.animate([{ "--r": "0vmax" }, { "--r": "170vmax" }], { duration: EMERGE_MS, easing: "cubic-bezier(0.25, 0.6, 0.3, 1)", fill: "forwards" }).finished;
  veil.getAnimations().forEach((a) => a.cancel());
  veil.classList.remove("is-active", "is-opening");
}
