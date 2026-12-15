"use client";

import { useEffect, useState } from "react";
import { firma } from "@/config/firma";
import { kategorie } from "@/config/kategorie";

const polozky = [...kategorie.map((k) => ({ nazov: k.nazov, href: `/${k.slug}` })), { nazov: "Video", href: "#video" }];

/** Tri čiarky vľavo hore – sklenené tlačidlo, menu sa rozbalí ako na iPhone. */
export function MenuSklo() {
  const [otvorene, setOtvorene] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOtvorene(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);
  const zavri = () => setOtvorene(false);

  return (
    <>
      <div
        onClick={zavri}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${otvorene ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <button
        aria-label={otvorene ? "Zavrieť menu" : "Menu"}
        aria-expanded={otvorene}
        onClick={() => setOtvorene((o) => !o)}
        className="sklo sklo-tlacidlo fixed left-4 top-4 z-50 grid h-12 w-12 place-items-center rounded-full sm:left-6 sm:top-6"
      >
        <span className="relative block h-[14px] w-5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute left-0 h-[2px] w-5 rounded-full bg-white transition-all duration-300"
              style={{
                top: otvorene ? 6 : i * 6,
                opacity: otvorene && i === 1 ? 0 : 1,
                transform: otvorene ? `rotate(${i === 0 ? 45 : i === 2 ? -45 : 0}deg)` : "none",
              }}
            />
          ))}
        </span>
      </button>

      <nav
        className={`sklo fixed left-4 top-20 z-50 w-[min(300px,calc(100vw-2rem))] origin-top-left rounded-[28px] p-2 transition-all duration-300 ease-[cubic-bezier(.3,1.3,.5,1)] sm:left-6 sm:top-[5.5rem] ${otvorene ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0"}`}
      >
        <ul>
          {polozky.map((p) => (
            <li key={p.href}>
              <a href={p.href} onClick={zavri} className="block rounded-[20px] px-4 py-3 text-[17px] font-medium text-white/90 transition hover:bg-white/10">
                {p.nazov}
              </a>
            </li>
          ))}
          <li className="mx-4 my-1 h-px bg-white/10" />
          <li>
            <a href={`tel:${firma.telefon.replace(/\s/g, "")}`} onClick={zavri} className="flex items-center justify-between rounded-[20px] px-4 py-3 text-[17px] font-medium text-white transition hover:bg-white/10">
              Zavolať <span className="text-sm text-white/50">{firma.telefon}</span>
            </a>
          </li>
        </ul>
      </nav>
    </>
  );
}
