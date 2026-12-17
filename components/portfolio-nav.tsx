"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

const navLinks = [
  { id: "home", label: "Home" },
  { id: "observatory", label: "Projects" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "certifications", label: "Certifications" },
  { id: "contact", label: "Contact" }
];

export function PortfolioNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const current = onHome ? activeSection : pathname.startsWith("/projects") ? "observatory" : "";

  useEffect(() => {
    if (!onHome) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    navLinks.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [onHome]);

  const go = (e: React.MouseEvent, id: string) => {
    setMobileOpen(false);
    if (!onHome) return;
    const element = document.getElementById(id);
    if (!element) return;
    e.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  const links = navLinks.map((link) => (
    <Link
      key={link.id}
      href={onHome ? `#${link.id}` : `/#${link.id}`}
      className={`navbar-link ${current === link.id ? "active" : ""}`}
      aria-current={current === link.id ? (onHome ? "location" : "page") : undefined}
      onClick={(e) => go(e, link.id)}
    >
      {link.label}
    </Link>
  ));

  return (
    <div className="portfolio-layout">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <nav className="top-navbar" aria-label="Main">
        <div className="navbar-inner">
          <div className="navbar-links">{links}</div>
          <div className="navbar-actions">
            <button className="navbar-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu" aria-expanded={mobileOpen} aria-controls="mobile-menu">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="navbar-mobile" id="mobile-menu">
            {links}
          </div>
        )}
      </nav>
      {mobileOpen && <div className="navbar-overlay" onClick={() => setMobileOpen(false)} />}
      <main className="portfolio-main" id="main">
        {children}
      </main>
    </div>
  );
}
