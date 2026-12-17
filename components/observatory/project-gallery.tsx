"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import type { ProjectWorld } from "@/data/projects";

type Shot = ProjectWorld["gallery"][number];

export function ShotFrame({ shot, priority = false, onOpen }: { shot: Shot; priority?: boolean; onOpen?: () => void }) {
  const image = (
    <Image
      src={shot.src}
      alt={shot.alt}
      width={shot.width}
      height={shot.height}
      priority={priority}
      sizes={shot.frame === "mobile" ? "(max-width: 700px) 70vw, 300px" : "(max-width: 900px) 100vw, 1100px"}
    />
  );
  return (
    <figure className={`shot shot-${shot.frame}`}>
      <button type="button" className="shot-button" onClick={onOpen} aria-label={`Enlarge: ${shot.alt}`}>
        {shot.frame === "desktop" && (
          <span className="shot-chrome" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
        {image}
      </button>
      <figcaption>{shot.caption}</figcaption>
    </figure>
  );
}

export function ProjectGallery({ shots, className }: { shots: Shot[]; className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Shot | null>(null);

  const show = (shot: Shot) => {
    setOpen(shot);
    dialogRef.current?.showModal();
  };

  return (
    <>
      <div className={className ?? "gallery"}>
        {shots.map((shot) => (
          <ShotFrame key={shot.src} shot={shot} onOpen={() => show(shot)} />
        ))}
      </div>
      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label={open?.alt ?? "Screenshot"}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        {open && (
          <figure>
            <Image src={open.src} alt={open.alt} width={open.width} height={open.height} sizes="95vw" />
            <figcaption>{open.caption}</figcaption>
          </figure>
        )}
        <button type="button" className="lightbox-close" onClick={() => dialogRef.current?.close()} aria-label="Close">
          <X size={20} />
        </button>
      </dialog>
    </>
  );
}
