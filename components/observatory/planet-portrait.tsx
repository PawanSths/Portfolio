import type { ProjectWorld } from "@/data/projects";

// A lightweight CSS rendering of a project's planet, used where a WebGL scene would be overkill.
export function PlanetPortrait({ planet, size = "md" }: { planet: ProjectWorld["planet"]; size?: "sm" | "md" | "lg" }) {
  const [a, b, c] = planet.colors;
  return (
    <div
      className={`planet-portrait planet-portrait-${size} planet-style-${planet.style}`}
      style={{ "--pa": a, "--pb": b, "--pc": c, "--patmo": planet.atmosphere } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className="planet-portrait-halo" />
      <span className="planet-portrait-body" />
      {(planet.style === "harvest" || planet.style === "paper") && <span className="planet-portrait-ring" />}
      {planet.style === "transit" && <span className="planet-portrait-moon" />}
    </div>
  );
}
