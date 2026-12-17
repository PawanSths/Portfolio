"use client";

import { useRef, useSyncExternalStore } from "react";
import { BlackHoleCanvas, type BlackHoleControl } from "./black-hole-canvas";
import { HeroRocket } from "./hero-rocket";

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

export function HeroBackdrop() {
  const narrow = useMediaQuery("(max-width: 860px)");
  // Shared with the rocket so it can make the disk react without re-rendering.
  const control = useRef<BlackHoleControl>({ surge: 0, focusAngle: null, focusStrength: 0 });
  const center: [number, number] = narrow ? [0.5, 0.86] : [0.76, 0.48];
  const scale = narrow ? 0.45 : 0.64;
  return (
    <>
      <BlackHoleCanvas className="hero-canvas" center={center} scale={scale} intensity={narrow ? 0.85 : 1} control={control} />
      <HeroRocket hole={center} holeScale={scale} home={narrow ? [0.82, 0.66] : [0.5, 0.8]} control={control} />
    </>
  );
}
