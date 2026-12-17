"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProjectWorld } from "@/data/projects";

type SkillStar = { id: string; name: string };

// Skills whose name doesn't appear verbatim in a project's stack.
const ALIASES: Record<string, string[]> = {
  "REST APIs": ["Express", "FastAPI", "Fastify", "Route handlers"],
  SQL: ["PostgreSQL", "SQLite"],
  "Machine Learning": ["PyTorch", "TensorFlow", "scikit-learn"],
  "Data Science": ["pandas", "scikit-learn"],
  JavaScript: ["TypeScript", "Node.js"],
  "TensorFlow / Keras": ["TensorFlow"],
  "Jupyter Notebook": ["Jupyter"],
  Firebase: ["Firestore"],
  ".NET MAUI": [".NET 8 MAUI"],
  "Roblox Studio": ["Roblox"]
};

function usedIn(keys: string[], projects: ProjectWorld[]) {
  const lowered = keys.map((k) => k.toLowerCase());
  return projects.filter((p) => p.stack.some((g) => g.items.some((item) => lowered.some((k) => item.toLowerCase().includes(k)))));
}

// Deterministic star layout so server and client render the same positions.
function layout(count: number, seed: number) {
  const points: { x: number; y: number }[] = [];
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  // Larger constellations use two staggered rows so labels don't collide.
  const rows = count > 5 ? 2 : 1;
  const cols = Math.ceil(count / rows);
  for (let i = 0; i < count; i++) {
    const col = rows === 2 ? Math.floor(i / 2) : i;
    const row = rows === 2 ? i % 2 : 0;
    const x = 8 + ((col + 0.25 + row * 0.5) / cols) * 84 + (rand() - 0.5) * (24 / cols);
    const y = rows === 2 ? (row ? 64 : 24) + rand() * 12 : 30 + rand() * 40;
    points.push({ x, y });
  }
  return points;
}

const magnitude = (n: number) => (n >= 4 ? 3 : n >= 2 ? 2 : n === 1 ? 1 : 0);

function WorldList({ worlds }: { worlds: ProjectWorld[] }) {
  return (
    <>
      {worlds.map((w, i) => (
        <span key={w.slug}>
          <Link href={`/projects/${w.slug}`}>{w.name}</Link>
          {i < worlds.length - 2 ? ", " : i === worlds.length - 2 ? " and " : ""}
        </span>
      ))}
    </>
  );
}

function Constellation({ title, stars, seed, projects }: { title: string; stars: SkillStar[]; seed: number; projects: ProjectWorld[] }) {
  const [active, setActive] = useState<string | null>(null);
  const points = useMemo(() => layout(stars.length, seed), [stars.length, seed]);
  const usage = useMemo(() => new Map(stars.map((s) => [s.id, usedIn([s.name, ...(ALIASES[s.name] ?? [])], projects)])), [stars, projects]);
  const brightest = [...stars].sort((a, b) => (usage.get(b.id)?.length ?? 0) - (usage.get(a.id)?.length ?? 0))[0];
  const shown = stars.find((s) => s.id === active) ?? null;
  const worlds = shown ? usage.get(shown.id) ?? [] : [];
  const brightestWorlds = brightest ? usage.get(brightest.id) ?? [] : [];

  return (
    <section className={`constellation ${stars.length > 8 ? "constellation-wide" : ""}`} aria-label={title}>
      <header className="constellation-head">
        <h3>{title}</h3>
      </header>
      <div className="constellation-sky">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} />
        </svg>
        {stars.map((star, i) => {
          const count = usage.get(star.id)?.length ?? 0;
          return (
            <button
              key={star.id}
              type="button"
              className={`star mag-${magnitude(count)} ${active === star.id ? "is-active" : ""} ${i % 2 ? "label-below" : ""}`}
              style={{ left: `${points[i].x}%`, top: `${points[i].y}%` }}
              aria-pressed={active === star.id}
              aria-label={`${star.name}${count ? `, used in ${count} of the eight projects` : ""}`}
              onClick={() => setActive(active === star.id ? null : star.id)}
              onMouseEnter={() => setActive(star.id)}
              onFocus={() => setActive(star.id)}
            >
              <span className="star-point" aria-hidden="true" />
              <span className="star-name">{star.name}</span>
            </button>
          );
        })}
      </div>
      <p className="constellation-detail" aria-live="polite">
        {shown ? (
          worlds.length ? (
            <>
              <strong>{shown.name}</strong>{" "}appears in <WorldList worlds={worlds} />.
            </>
          ) : (
            <>
              <strong>{shown.name}</strong>{" "}is in my toolkit but isn&rsquo;t in these eight projects&rsquo; stacks.
            </>
          )
        ) : brightest && brightestWorlds.length ? (
          <>
            Brightest here:{" "}<strong>{brightest.name}</strong>, used in {brightestWorlds.length} of the eight projects.
          </>
        ) : (
          "Select a star to see where it’s used."
        )}
      </p>
    </section>
  );
}

export function SkillConstellations({ groups, projects }: { groups: Record<string, SkillStar[]>; projects: ProjectWorld[] }) {
  return (
    <>
      <div className="constellations">
        {Object.entries(groups).map(([category, skills], i) => (
          <Constellation key={category} title={category} stars={skills} seed={i + 3} projects={projects} />
        ))}
      </div>
    </>
  );
}
