import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { projects } from "@/data/projects";
import { ProjectGrid } from "@/components/observatory/project-grid";

export const metadata: Metadata = {
  title: "Projects | Pawan Shrestha",
  description: "Eight software projects: machine learning, full-stack web apps, a mobile app and a Roblox game, each checked against its source code."
};

export default function ProjectsPage() {
  return (
    <div className="page-content projects-page">
      <Link href="/#observatory" className="back-link">
        <ArrowLeft size={16} /> Back to the 3D observatory
      </Link>
      <div className="page-header">
        <p className="eyebrow">Projects</p>
        <h1>Eight projects, listed plainly.</h1>
        <p className="page-intro">
          The same eight projects as the solar system on the home page, without the 3D. Each page says which features I saw running and which I only verified in the code.
        </p>
      </div>
      <ProjectGrid projects={projects} />
    </div>
  );
}
