"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { ProjectWorld } from "@/data/projects";
import { PlanetPortrait } from "./planet-portrait";

const FILTERS = ["Python", "TypeScript", "React", "PostgreSQL", "Machine learning", "Mobile", "Game"];

function matchesFilter(p: ProjectWorld, filter: string) {
  const stack = p.stack.flatMap((g) => g.items).join(" ").toLowerCase();
  switch (filter) {
    case "Machine learning":
      return p.treatment === "ml" || p.treatment === "research";
    case "Mobile":
      return p.treatment === "mobile" || p.slug === "transit-tracker";
    case "Game":
      return p.treatment === "game";
    default:
      return stack.includes(filter.toLowerCase());
  }
}

export function ProjectGrid({ projects }: { projects: ProjectWorld[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const haystack = [p.name, p.subtitle, p.tagline, p.summary, ...p.stack.flatMap((g) => g.items)].join(" ").toLowerCase();
      return (!q || haystack.includes(q)) && (!filter || matchesFilter(p, filter));
    });
  }, [projects, query, filter]);

  return (
    <div className="project-index">
      <div className="project-index-controls">
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search projects</span>
          <input type="search" placeholder="Search by name or technology" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="filter-chips" role="group" aria-label="Filter by technology">
          {FILTERS.map((f) => (
            <button key={f} type="button" className={`filter-chip ${filter === f ? "is-active" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(filter === f ? null : f)}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <p className="project-index-count" aria-live="polite">
        {visible.length === projects.length ? `All ${projects.length} projects` : `${visible.length} of ${projects.length} projects`}
      </p>

      <ul className="world-grid">
        {visible.map((p) => (
          <li key={p.slug}>
            <Link href={`/projects/${p.slug}`} className="world-card" style={{ "--planet": p.planet.atmosphere } as React.CSSProperties}>
              <PlanetPortrait planet={p.planet} size="sm" />
              <div className="world-card-body">
                <p className="world-card-meta">
                  World {String(projects.indexOf(p) + 1).padStart(2, "0")} · {p.period}
                </p>
                <h3>{p.name}</h3>
                <p>{p.tagline}</p>
                <div className="world-card-foot">
                  <span>{p.stack.flatMap((g) => g.items).slice(0, 3).join(" · ")}</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="empty-note">No project matches that search.</p>}
    </div>
  );
}
