import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Download, ExternalLink, Github, Linkedin, Mail, MapPin, Radio, Sparkles } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { CopyEmail } from "@/components/observatory/copy-email";
import { GravityNav } from "@/components/observatory/gravity-nav";
import { HeroBackdrop } from "@/components/observatory/hero-backdrop";
import { ScrollLink } from "@/components/observatory/scroll-link";
import { SkillConstellations } from "@/components/observatory/skill-constellations";
import { SolarSystem } from "@/components/observatory/solar-system";
import { projects } from "@/data/projects";
import { getPortfolioContent, publishedOnly } from "@/services/content-store";
import { groupBy } from "@/lib/utils";

export const dynamic = "force-dynamic";

const socialIcon = { github: Github, linkedin: Linkedin, mail: Mail } as const;

// Placeholder or malformed credential links are hidden rather than shown as broken buttons.
function isRealCredential(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === "https:" || protocol === "http:") && !/(^|\.)example\.(com|org|net)$/.test(hostname);
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const content = publishedOnly(await getPortfolioContent());
  const skillGroups = groupBy(content.skills, (skill) => skill.category);
  const [firstName, ...rest] = content.profile.name.split(" ");
  const finalYear = projects[0];

  return (
    <div className="observatory">
      <section id="home" className="hero" aria-labelledby="hero-title">
        <HeroBackdrop />
        <div className="hero-inner">
          <p className="hud-line">
            <span className="hud-dot" aria-hidden="true" /> Personal observatory · {content.profile.location}
          </p>
          <h1 id="hero-title" className="hero-title">
            <span>{firstName}</span> <span className="hero-title-last">{rest.join(" ")}</span>
          </h1>
          <p className="hero-role">
            <span>Computer Engineering Graduate</span>
            <span aria-hidden="true">|</span>
            <span>Software Development</span>
            <span aria-hidden="true">|</span>
            <span>Machine Learning and AI</span>
          </p>
          <p className="hero-bio">{content.profile.shortBio}</p>
          <div className="hero-actions">
            <ScrollLink to="observatory" className="button primary lg">
              View Projects
            </ScrollLink>
            <a className="button lg" href={content.profile.resumeUrl} download>
              <Download size={18} /> Download Resume
            </a>
          </div>
          <ul className="hero-socials" aria-label="Elsewhere">
            {content.socials.map((social) => {
              const Icon = socialIcon[social.icon as keyof typeof socialIcon] ?? ExternalLink;
              const external = social.url.startsWith("http");
              return (
                <li key={social.id}>
                  <a href={social.url} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                    <Icon size={17} aria-hidden="true" />
                    {social.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <ScrollLink to="observatory" className="scroll-cue">
          <span>Eight projects in orbit</span>
          <ArrowDown size={16} aria-hidden="true" />
        </ScrollLink>
      </section>

      <section id="observatory" className="obs-section solar-section" aria-labelledby="observatory-title">
        <span id="projects" className="anchor-alias" aria-hidden="true" />
        <div className="section-head">
          <p className="eyebrow">Projects · the solar system</p>
          <h2 id="observatory-title">Eight worlds, each one a project I built.</h2>
          <p className="section-lead">
            Orbits run in the order the work began: my final-year urban sprawl model sits closest to the star, the Roblox game I finished this month sits furthest out. Hover a planet to read about it, click to fly in.
          </p>
        </div>
        <SolarSystem projects={projects} />
      </section>

      <section id="navigate" className="obs-section gravity-section" aria-labelledby="navigate-title">
        <div className="section-head centered">
          <p className="eyebrow">The rest of the observatory</p>
          <h2 id="navigate-title">Pick a destination.</h2>
        </div>
        <GravityNav />
      </section>

      <section id="about" className="obs-section" aria-labelledby="about-title">
        <div className="section-head">
          <p className="eyebrow">About · mission log</p>
          <h2 id="about-title">I enjoy building things that solve real problems.</h2>
        </div>
        <div className="about-grid">
          <div className="about-portrait">
            <Image src={content.profile.avatar} alt={`${content.profile.name} portrait`} width={520} height={520} unoptimized />
            <ul className="about-facts">
              <li>
                <MapPin size={14} aria-hidden="true" /> {content.profile.location}
              </li>
              <li>
                <Sparkles size={14} aria-hidden="true" /> {content.profile.availability}
              </li>
            </ul>
          </div>
          <div>
            {content.profile.bio.split(/\n\s*\n/).map((paragraph, i) => (
              <p key={i} className="about-bio">
                {paragraph}
              </p>
            ))}
            <ol className="mission-log">
              {content.education.map((e) => (
                <li key={e.id}>
                  <span className="log-date">
                    {e.startDate} – {e.endDate}
                  </span>
                  <span className="log-entry">
                    <strong>{e.title}</strong>, {e.organization}
                  </span>
                </li>
              ))}
              {content.experience.map((e) => (
                <li key={e.id}>
                  <span className="log-date">
                    {e.startDate} – {e.endDate}
                  </span>
                  <span className="log-entry">
                    <strong>{e.title}</strong>, {e.organization}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="skills" className="obs-section" aria-labelledby="skills-title">
        <div className="section-head">
          <p className="eyebrow">Skills · constellations</p>
          <h2 id="skills-title">Tools I reach for, and where I&rsquo;ve used them.</h2>
          <p className="section-lead">Everything I’ve built with, grouped into constellations. A brighter star appears in more of the eight projects; select one to see which.</p>
        </div>
        <SkillConstellations
          groups={Object.fromEntries(Object.entries(skillGroups).map(([k, v]) => [k, v.map((s) => ({ id: s.id, name: s.name }))]))}
          projects={projects}
        />
      </section>

      <section id="experience" className="obs-section" aria-labelledby="experience-title">
        <div className="section-head">
          <p className="eyebrow">Experience · mission history</p>
          <h2 id="experience-title">Where I&rsquo;ve worked.</h2>
        </div>
        <ol className="missions">
          {content.experience.map((entry, i) => (
            <li className="mission" key={entry.id}>
              <span className="mission-patch" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="mission-date">
                  {entry.startDate} – {entry.endDate} · {entry.location}
                </p>
                <h3>{entry.title}</h3>
                <p className="mission-org">{entry.organization}</p>
                <p>{entry.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="education" className="obs-section" aria-labelledby="education-title">
        <div className="section-head">
          <p className="eyebrow">Education · academic archive</p>
          <h2 id="education-title">Four years of engineering, one thesis.</h2>
        </div>
        <div className="archive">
          {[...content.education].reverse().map((entry, i) => (
            <article className="archive-card" key={entry.id}>
              <p className="archive-index">Record {String(i + 1).padStart(2, "0")}</p>
              <h3>{entry.title}</h3>
              <p className="archive-org">
                {entry.organization} · {entry.location}
              </p>
              <p className="archive-dates">
                {entry.startDate} – {entry.endDate}
              </p>
              <p>{entry.summary}</p>
              {/thesis/i.test(entry.summary) && (
                <Link href={`/projects/${finalYear.slug}`} className="archive-link">
                  Visit the thesis world <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      <section id="certifications" className="obs-section" aria-labelledby="certifications-title">
        <div className="section-head">
          <p className="eyebrow">Certifications · credentials</p>
          <h2 id="certifications-title">Courses that changed how I build.</h2>
        </div>
        <ul className="cred-list">
          {content.certifications.map((cert) => (
            <li className="cred" key={cert.id}>
              <div className="cred-head">
                <span>{cert.issuer}</span>
                <span>{cert.date}</span>
              </div>
              <h3>{cert.title}</h3>
              <p>{cert.summary}</p>
              {isRealCredential(cert.credentialUrl) ? (
                <a className="cred-link" href={cert.credentialUrl} target="_blank" rel="noopener noreferrer">
                  Verify credential <ExternalLink size={14} aria-hidden="true" />
                </a>
              ) : (
                <span className="cred-missing">Verification link not published</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="obs-section contact-section" aria-labelledby="contact-title">
        <div className="signal" aria-hidden="true">
          <span />
          <span />
          <span />
          <Radio size={22} />
        </div>
        <div className="section-head centered">
          <p className="eyebrow">Contact · open a channel</p>
          <h2 id="contact-title">Let&rsquo;s talk about a role, a project or a dataset.</h2>
        </div>
        <div className="contact-grid">
          <div className="transmit">
            <p className="transmit-label">Direct line</p>
            <a className="transmit-email" href={`mailto:${content.profile.email}`}>
              {content.profile.email}
            </a>
            <div className="transmit-actions">
              <CopyEmail email={content.profile.email} />
              <a className="button primary" href={`mailto:${content.profile.email}`}>
                <Mail size={16} /> Write an email
              </a>
            </div>
            <ul className="transmit-links">
              {content.socials
                .filter((s) => s.icon !== "mail")
                .map((s) => {
                  const Icon = socialIcon[s.icon as keyof typeof socialIcon] ?? ExternalLink;
                  return (
                    <li key={s.id}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer">
                        <Icon size={16} aria-hidden="true" /> {s.label}
                      </a>
                    </li>
                  );
                })}
              <li>
                <a href={content.profile.resumeUrl} download>
                  <Download size={16} aria-hidden="true" /> Resume (PDF)
                </a>
              </li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>

      <footer className="site-footer">
        <p>© {new Date().getFullYear()} {content.profile.name}</p>
      </footer>
    </div>
  );
}
