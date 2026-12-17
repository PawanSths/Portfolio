"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { ProjectWorld } from "@/data/projects";
import type { ScreenPoint, SolarScene } from "./solar-scene";

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function SolarSystem({ projects }: { projects: ProjectWorld[] }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SolarScene | null>(null);
  const labelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<string | null>(null);
  const [mode, setMode] = useState<"loading" | "3d" | "fallback">("loading");
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [entering, setEntering] = useState<ProjectWorld | null>(null);
  const coarseRef = useRef(false);

  const enter = useCallback(
    async (slug: string) => {
      const project = projects.find((p) => p.slug === slug);
      if (!project || entering) return;
      router.prefetch(`/projects/${slug}`);
      setEntering(project);
      sceneRef.current?.setHighlight(slug);
      await sceneRef.current?.flyTo(slug);
      router.push(`/projects/${slug}`);
    },
    [entering, projects, router]
  );
  const enterRef = useRef(enter);
  useEffect(() => {
    enterRef.current = enter;
  }, [enter]);

  useEffect(() => {
    coarseRef.current = window.matchMedia("(pointer: coarse)").matches;
    if (!hasWebGL()) {
      const id = requestAnimationFrame(() => setMode("fallback"));
      return () => cancelAnimationFrame(id);
    }
    let disposed = false;
    let scene: SolarScene | null = null;
    import("./solar-scene")
      .then(({ createSolarScene }) => {
        if (disposed || !stageRef.current) return;
        scene = createSolarScene(stageRef.current, projects, {
          onHover(slug) {
            if (coarseRef.current) return;
            activeRef.current = slug;
            setActive(slug);
            setPinned(false);
            if (slug) router.prefetch(`/projects/${slug}`);
          },
          onSelect(slug) {
            if (coarseRef.current) {
              activeRef.current = slug;
              setActive(slug);
              setPinned(true);
              scene?.setHighlight(slug);
            } else {
              enterRef.current(slug);
            }
          },
          onFrame(points: Record<string, ScreenPoint>) {
            for (const [slug, point] of Object.entries(points)) {
              const el = labelRefs.current[slug];
              if (!el) continue;
              el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -100%)`;
              el.style.opacity = point.visible ? "" : "0";
            }
            const current = activeRef.current;
            const card = cardRef.current;
            if (card && current && points[current]) {
              const p = points[current];
              const stage = stageRef.current;
              const w = stage?.clientWidth ?? 0;
              const flip = p.x > w * 0.6;
              card.style.transform = `translate3d(${p.x + (flip ? -24 : 24)}px, ${p.y}px, 0) translate(${flip ? "-100%" : "0"}, -30%)`;
            }
          }
        });
        sceneRef.current = scene;
        setMode("3d");
      })
      .catch(() => setMode("fallback"));
    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [projects, router]);

  const highlight = (slug: string | null) => {
    activeRef.current = slug;
    setActive(slug);
    setPinned(false);
    sceneRef.current?.setHighlight(slug);
  };

  const activeProject = projects.find((p) => p.slug === active) ?? null;

  return (
    <div className={`solar ${mode === "fallback" ? "solar-fallback" : ""}`}>
      {mode !== "fallback" && (
        <div className="solar-stage" ref={stageRef}>
          <div className="solar-labels" aria-hidden="true">
            {projects.map((p, i) => (
              <span
                key={p.slug}
                className={`solar-label ${active === p.slug ? "is-active" : ""}`}
                ref={(el) => {
                  labelRefs.current[p.slug] = el;
                }}
              >
                <span className="solar-label-index">{String(i + 1).padStart(2, "0")}</span>
                {p.name}
              </span>
            ))}
          </div>

          {activeProject && mode === "3d" && (
            <div className={`planet-card ${pinned ? "is-pinned" : ""}`} ref={cardRef} style={{ "--planet": activeProject.planet.atmosphere } as React.CSSProperties}>
              {pinned && (
                <button type="button" className="planet-card-close" aria-label="Close preview" onClick={() => highlight(null)}>
                  <X size={16} />
                </button>
              )}
              <p className="planet-card-meta">
                {activeProject.period} · {activeProject.subtitle}
              </p>
              <h3>{activeProject.name}</h3>
              <p className="planet-card-tagline">{activeProject.tagline}</p>
              <div className="planet-card-row">
                <span className="planet-card-stack">{activeProject.stack.flatMap((s) => s.items).slice(0, 3).join(" · ")}</span>
              </div>
              {pinned ? (
                <button type="button" className="button primary planet-card-enter" onClick={() => enter(activeProject.slug)}>
                  Enter world <ArrowUpRight size={16} />
                </button>
              ) : (
                <p className="planet-card-hint">Click to enter</p>
              )}
            </div>
          )}

          {mode === "loading" && <p className="solar-loading">Aligning telescope…</p>}
        </div>
      )}

      {/* Shown only in the no-WebGL fallback or while a keyboard user tabs through it. */}
      <nav className={`planet-index ${mode === "fallback" ? "" : "is-quiet"}`} aria-label="The eight project worlds">
        <ol>
          {projects.map((p, i) => (
            <li key={p.slug}>
              <Link
                href={`/projects/${p.slug}`}
                className={`planet-index-link ${active === p.slug ? "is-active" : ""}`}
                style={{ "--planet": p.planet.atmosphere, "--planet-core": p.planet.colors[1] } as React.CSSProperties}
                onMouseEnter={() => mode === "3d" && highlight(p.slug)}
                onMouseLeave={() => mode === "3d" && highlight(null)}
                onFocus={() => mode === "3d" && highlight(p.slug)}
                onBlur={() => mode === "3d" && highlight(null)}
                onClick={(e) => {
                  if (mode !== "3d" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  enter(p.slug);
                }}
              >
                <span className="planet-dot" aria-hidden="true" />
                <span className="planet-index-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="planet-index-text">
                  <strong>{p.name}</strong>
                  <span>{p.subtitle}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {entering && <div className="atmosphere-entry" style={{ "--planet": entering.planet.atmosphere } as React.CSSProperties} aria-hidden="true" />}
      <p className="sr-only" aria-live="polite">
        {entering ? `Entering ${entering.name}` : ""}
      </p>
    </div>
  );
}
