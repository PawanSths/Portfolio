import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { getProject, projects, type ProjectWorld } from "@/data/projects";
import { PlanetPortrait } from "@/components/observatory/planet-portrait";
import { ProjectGallery } from "@/components/observatory/project-gallery";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return {
    title: `${project.name} | Pawan Shrestha`,
    description: project.tagline,
    openGraph: { title: project.name, description: project.tagline, images: project.gallery[0] ? [project.gallery[0].src] : [] }
  };
}

function Metrics({ project }: { project: ProjectWorld }) {
  if (!project.metrics) return null;
  return (
    <section className="detail-section" aria-labelledby="metrics-title">
      <h2 id="metrics-title" className="detail-eyebrow">
        Measured
      </h2>
      <div className="metric-band">
        {project.metrics.map((m) => (
          <div className="metric" key={m.label}>
            <span className="metric-value">{m.value}</span>
            <span className="metric-label">{m.label}</span>
            <span className="metric-context">{m.context}</span>
          </div>
        ))}
      </div>
      {project.metricsSource && <p className="metric-source">{project.metricsSource}</p>}
    </section>
  );
}

function Architecture({ project }: { project: ProjectWorld }) {
  return (
    <section className="detail-section" aria-labelledby="arch-title">
      <h2 id="arch-title" className="detail-eyebrow">
        How it works
      </h2>
      <ol className="flow">
        {project.architecture.flow.map((step, i) => (
          <li key={step.label}>
            <span className="flow-index">{String(i + 1).padStart(2, "0")}</span>
            <strong>{step.label}</strong>
            <span>{step.detail}</span>
          </li>
        ))}
      </ol>
      <ul className="flow-notes">
        {project.architecture.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  );
}

function Showcase({ project }: { project: ProjectWorld }) {
  const { treatment, gallery } = project;
  if (treatment === "mobile") {
    return <ProjectGallery shots={gallery.filter((g) => g.frame === "mobile").slice(0, 4)} className="showcase showcase-phones" />;
  }
  if (treatment === "code") {
    return (
      <section className="detail-section code-showcase" aria-labelledby="no-shots-title">
        <h2 id="no-shots-title" className="detail-eyebrow">
          Why there are no screenshots
        </h2>
        <p className="lead-text">{project.status.detail}</p>
        <ProjectGallery shots={gallery} className="asset-row" />
      </section>
    );
  }
  if (treatment === "ml" || treatment === "research") return null;
  return <ProjectGallery shots={gallery.slice(0, 1)} className={`showcase showcase-${treatment}`} />;
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const project = getProject((await params).slug);
  if (!project) notFound();

  const index = projects.indexOf(project);
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  const metricsFirst = project.treatment === "ml" || project.treatment === "research";
  const shown = project.treatment === "mobile" ? project.gallery.filter((g) => g.frame === "mobile").slice(0, 4) : project.treatment === "code" ? project.gallery : project.gallery.slice(0, 1);
  const rest = project.gallery.filter((g) => !shown.includes(g));

  return (
    <article className={`world world-${project.treatment}`} style={{ "--planet": project.planet.atmosphere, "--planet-core": project.planet.colors[1] } as React.CSSProperties}>
      <div className="world-topbar">
        <Link href="/#observatory" className="back-link">
          <ArrowLeft size={16} /> Return to the observatory
        </Link>
        <span>
          World {String(index + 1).padStart(2, "0")} of {String(projects.length).padStart(2, "0")}
        </span>
      </div>

      <header className="world-hero">
        <div className="world-hero-text">
          <p className="detail-eyebrow">
            {project.period} · {project.context}
          </p>
          <h1>{project.name}</h1>
          <p className="world-subtitle">{project.subtitle}</p>
          <p className="world-tagline">{project.tagline}</p>
          <div className="world-actions">
            {project.repoUrl ? (
              <a className="button" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                <Github size={16} /> Source on GitHub <ArrowUpRight size={14} />
              </a>
            ) : (
              <span className="no-repo">No public repository</span>
            )}
          </div>
        </div>
        <PlanetPortrait planet={project.planet} size="lg" />
      </header>

      {metricsFirst && <Metrics project={project} />}
      {metricsFirst && project.gallery[0] && <ProjectGallery shots={project.gallery.slice(0, 1)} className="showcase showcase-figure" />}
      <Showcase project={project} />

      <section className="detail-section detail-overview" aria-labelledby="overview-title">
        <h2 id="overview-title" className="detail-eyebrow">
          Overview
        </h2>
        <p className="lead-text">{project.summary}</p>
        <dl className="overview-grid">
          <div>
            <dt>The problem</dt>
            <dd>{project.problem}</dd>
          </div>
          <div>
            <dt>Who it&rsquo;s for</dt>
            <dd>{project.audience}</dd>
          </div>
          <div>
            <dt>My role</dt>
            <dd>{project.role}</dd>
          </div>
        </dl>
      </section>

      <section className="detail-section" aria-labelledby="features-title">
        <h2 id="features-title" className="detail-eyebrow">
          What it does
        </h2>
        <ul className="feature-grid">
          {project.features.map((f) => (
            <li key={f.title} className="feature">
              <h3>{f.title}</h3>
              <p>{f.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      {!metricsFirst && <Metrics project={project} />}
      {project.treatment !== "code" && <Architecture project={project} />}

      <section className="detail-section" aria-labelledby="stack-title">
        <h2 id="stack-title" className="detail-eyebrow">
          Stack
        </h2>
        <div className="stack-groups">
          {project.stack.map((g) => (
            <div key={g.group}>
              <h3>{g.group}</h3>
              <ul className="tag-row">
                {g.items.map((item) => (
                  <li className="tag" key={item}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {project.treatment === "code" && <Architecture project={project} />}

      {rest.length > 0 && (
        <section className="detail-section" aria-labelledby="gallery-title">
          <h2 id="gallery-title" className="detail-eyebrow">
            From the running app
          </h2>
          <ProjectGallery shots={rest} />
        </section>
      )}

      <section className="detail-section detail-columns" aria-label="Challenges and limitations">
        <div>
          <h2 className="detail-eyebrow">Engineering challenges</h2>
          {project.challenges.map((c) => (
            <div className="challenge" key={c.title}>
              <h3>{c.title}</h3>
              <p>{c.detail}</p>
            </div>
          ))}
        </div>
        <div>
          <h2 className="detail-eyebrow">Known limitations</h2>
          <ul className="limitations">
            {project.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      </section>

      <nav className="world-pager" aria-label="Other projects">
        <Link href={`/projects/${prev.slug}`} className="pager-link">
          <ArrowLeft size={16} />
          <span>
            <small>Previous world</small>
            {prev.name}
          </span>
        </Link>
        <Link href="/projects" className="pager-all">
          All projects
        </Link>
        <Link href={`/projects/${next.slug}`} className="pager-link pager-next">
          <span>
            <small>Next world</small>
            {next.name}
          </span>
          <ArrowRight size={16} />
        </Link>
      </nav>
    </article>
  );
}
