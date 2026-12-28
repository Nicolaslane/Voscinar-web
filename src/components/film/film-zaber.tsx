"use client";

import { useEffect, useRef, useState } from "react";

/** Filmový záber v konfigurátore: na telefóne na výšku, na počítači na šírku. Pri zmene služby sa zábery prelnú. */
export function FilmZaber({ zaber }: { zaber: number }) {
  const obal = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<"m" | "p" | null>(null);
  const [vrstvy, setVrstvy] = useState([zaber]);
  if (vrstvy[vrstvy.length - 1] !== zaber) setVrstvy([vrstvy[vrstvy.length - 1], zaber]);

  useEffect(() => {
    const sirka = matchMedia("(min-width: 640px)"), vyber = () => setFormat(sirka.matches ? "p" : "m");
    vyber();
    sirka.addEventListener("change", vyber);
    return () => sirka.removeEventListener("change", vyber);
  }, []);

  // starý záber zmizne, keď ho nový prekryje
  useEffect(() => {
    if (vrstvy.length < 2) return;
    const t = setTimeout(() => setVrstvy((v) => v.slice(-1)), 1000);
    return () => clearTimeout(t);
  }, [vrstvy]);

  // hrá, len kým ho vidno; pri obmedzenom pohybe ostane obrázok
  useEffect(() => {
    const o = obal.current;
    if (!o || !format || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vidno = false;
    const hraj = () => o.querySelectorAll("video").forEach((v) => (vidno && !document.hidden ? v.play().catch(() => {}) : v.pause()));
    const io = new IntersectionObserver(([e]) => { vidno = e.isIntersecting; hraj(); });
    io.observe(o);
    // úsporný režim telefónu povolí prehrávanie až po dotyku
    addEventListener("touchend", hraj, { passive: true });
    document.addEventListener("visibilitychange", hraj);
    return () => { io.disconnect(); removeEventListener("touchend", hraj); document.removeEventListener("visibilitychange", hraj); };
  }, [format, vrstvy]);

  return (
    <div ref={obal} aria-hidden className="absolute inset-0">
      {vrstvy.map((z, i) => (
        <div key={z} className={`absolute inset-0 ${i ? "film-nastup" : ""}`}>
          <picture>
            <source media="(min-width: 640px)" srcSet={`/film/p${z}.webp`} />
            <img src={`/film/m${z}.webp`} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          {format && <video src={`/film/${format}${z}.mp4`} poster={`/film/${format}${z}.webp`} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />}
        </div>
      ))}
    </div>
  );
}
