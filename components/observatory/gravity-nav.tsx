"use client";

import { useRef, useState } from "react";
import { jumpTo } from "./suction";
import { WORMHOLE, WormholeCanvas, type WormholeControl } from "./wormhole-canvas";

const DESTINATIONS = [
  { id: "about", label: "About", note: "Mission log", angle: 145 },
  { id: "skills", label: "Skills", note: "Constellations", angle: 90 },
  { id: "experience", label: "Experience", note: "Mission history", angle: 35 },
  { id: "education", label: "Education", note: "Academic archive", angle: -35 },
  { id: "certifications", label: "Certifications", note: "Credentials", angle: -90 },
  { id: "contact", label: "Contact", note: "Open a channel", angle: -145 }
];

const SCALE = 1;
const MOTE_MS = 620;
const TRAVEL_MS = 1500;
// Fraction of the journey at which the page jumps (the screen is fully covered by then).
const JUMP_AT = 0.6;

const pos = (deg: number) => {
  const t = (deg * Math.PI) / 180;
  return { x: 50 + Math.cos(t) * 40, y: 50 - Math.sin(t) * 38 };
};

// Direction of a capsule on the wormhole's sheet, matching the shader's grid angle.
const sheetAngle = (deg: number) => {
  const t = (deg * Math.PI) / 180;
  return Math.atan2((Math.sin(t) * 0.38) / WORMHOLE.INC, Math.cos(t) * 0.44);
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function tween(ms: number, onFrame: (t: number) => void) {
  return new Promise<void>((resolve) => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / ms, 1);
      onFrame(t);
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

export function GravityNav() {
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const busy = useRef(false);
  const coreRef = useRef<HTMLDivElement>(null);
  const control = useRef<WormholeControl>({ travel: 0, glow: 0, bg: 0, focusAngle: null, center: null, scale: null });

  const point = (id: string | null) => {
    if (busy.current) return;
    setHover(id);
    const d = DESTINATIONS.find((x) => x.id === id);
    control.current.focusAngle = d ? sheetAngle(d.angle) : null;
  };

  const go = async (id: string, link: HTMLAnchorElement) => {
    if (busy.current) return;
    const core = coreRef.current;
    if (!core || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      jumpTo(id);
      return;
    }
    busy.current = true;
    setSelected(id);
    const c = control.current;
    const d = DESTINATIONS.find((x) => x.id === id)!;
    c.focusAngle = sheetAngle(d.angle);

    // Where the throat's mouth is on screen.
    const rect = core.getBoundingClientRect();
    const minSide = Math.min(rect.width, rect.height);
    const mouthX = rect.left + rect.width / 2;
    const mouthY = rect.top + rect.height / 2;

    // 1–3. The capsule lights up; a small golden light curves into the throat while it brightens.
    const from = link.getBoundingClientRect();
    const sx = from.left + from.width / 2;
    const sy = from.top + from.height / 2;
    const mote = document.createElement("div");
    mote.className = "warp-mote";
    mote.setAttribute("aria-hidden", "true");
    document.body.appendChild(mote);
    const dx = mouthX - sx;
    const dy = mouthY - sy;
    const len = Math.max(Math.hypot(dx, dy), 1);
    // Curve sideways, the way the grid flows, tightening as it nears the mouth.
    const bend = 0.35 * len;
    const nx = -dy / len;
    const ny = dx / len;
    const frames: Keyframe[] = Array.from({ length: 21 }, (_, i) => {
      const t = i / 20;
      const e = t * t;
      const arc = Math.sin(Math.PI * e) * bend;
      return {
        offset: t,
        transform: `translate(${sx + dx * e + nx * arc}px, ${sy + dy * e + ny * arc}px) translate(-50%, -50%) scale(${1 - 0.6 * e})`,
        opacity: t > 0.9 ? (1 - t) * 10 : 1
      };
    });
    const moteRun = mote.animate(frames, { duration: MOTE_MS, easing: "linear", fill: "forwards" });
    await tween(MOTE_MS, (t) => {
      c.glow = ease(t);
    });
    await moteRun.finished;
    mote.remove();

    // 4. The same canvas now covers the viewport, placed exactly where the wormhole was.
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const startCenter: [number, number] = [mouthX / vw, (mouthY - WORMHOLE.K * WORMHOLE.DEPTH * minSide * SCALE) / vh];
    const startScale = (SCALE * minSide) / Math.min(vw, vh);
    // Final framing: the mouth sits mid-screen.
    const endCenter: [number, number] = [0.5, 0.5 - (WORMHOLE.K * WORMHOLE.DEPTH * startScale * Math.min(vw, vh)) / vh];
    c.center = startCenter;
    c.scale = startScale;
    // On small screens the wormhole sits in the page flow; hold its space while it's full-screen
    // so nothing above the destination shifts.
    const placeholder = getComputedStyle(core).position === "absolute" ? null : document.createElement("div");
    if (placeholder) {
      placeholder.style.height = `${core.offsetHeight}px`;
      core.before(placeholder);
    }
    core.classList.add("is-warping");

    // 5–7. Dive through the mouth, race down the tunnel, emerge at the section.
    let jumped = false;
    await tween(TRAVEL_MS, (t) => {
      const k = ease(Math.min(t / 0.45, 1));
      c.center = [startCenter[0] + (endCenter[0] - startCenter[0]) * k, startCenter[1] + (endCenter[1] - startCenter[1]) * k];
      c.travel = Math.max(t, 0.001);
      c.bg = Math.min(1, Math.max(0, (t - 0.05) / 0.25));
      if (!jumped && t >= JUMP_AT) {
        jumped = true;
        const section = jumpTo(id);
        section?.querySelector<HTMLElement>(".section-head")?.animate(
          [
            { opacity: 0, transform: "scale(0.94)", filter: "blur(8px)" },
            { opacity: 1, transform: "scale(1)", filter: "blur(0)" }
          ],
          { duration: TRAVEL_MS * (1 - JUMP_AT) + 300, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }
        );
      }
    });

    // Dissolve back into the page.
    await core.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished;
    core.classList.remove("is-warping");
    placeholder?.remove();
    Object.assign(c, { travel: 0, glow: 0, bg: 0, focusAngle: null, center: null, scale: null });
    core.getAnimations().forEach((a) => a.cancel());
    setSelected(null);
    setHover(null);
    busy.current = false;
  };

  return (
    <div className="gravity">
      <div className="gravity-stage">
        <div className="gravity-core" ref={coreRef}>
          <WormholeCanvas className="gravity-canvas" scale={SCALE} control={control} label="A wormhole: choose a destination to travel through it" />
        </div>
        <svg className="gravity-tethers" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {DESTINATIONS.map((d) => {
            const p = pos(d.angle);
            const mx = 50;
            const my = 50;
            return (
              <line
                key={d.id}
                className={hover === d.id || selected === d.id ? "is-active" : ""}
                x1={p.x + (mx - p.x) * 0.22}
                y1={p.y + (my - p.y) * 0.22}
                x2={p.x + (mx - p.x) * 0.72}
                y2={p.y + (my - p.y) * 0.72}
              />
            );
          })}
        </svg>
        <ul className="gravity-destinations">
          {DESTINATIONS.map((d) => {
            const p = pos(d.angle);
            return (
              <li key={d.id} style={{ "--gx": `${p.x}%`, "--gy": `${p.y}%` } as React.CSSProperties}>
                <a
                  href={`#${d.id}`}
                  className={`gravity-link ${selected === d.id ? "is-selected" : ""}`}
                  onMouseEnter={() => point(d.id)}
                  onMouseLeave={() => point(null)}
                  onFocus={() => point(d.id)}
                  onBlur={() => point(null)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(d.id, e.currentTarget);
                  }}
                >
                  <span className="gravity-link-label">{d.label}</span>
                  <span className="gravity-link-note">{d.note}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
