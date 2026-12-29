"use client";

import { useEffect, useState } from "react";
import { firma } from "@/config/firma";
import { Logo } from "@/components/logo";

const odkazy = [
  { id: "domov", nazov: "Domov" },
  { id: "sluzby", nazov: "Služby" },
  { id: "o-nas", nazov: "O nás" },
  { id: "kontakt", nazov: "Kontakt" },
  { id: "recenzie", nazov: "Recenzie" },
];

function Telefon({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  return (
    <a href={`tel:${firma.telefon.replace(/\s/g, "")}`} onClick={onClick} className={`sklo-tlacidlo items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white font-semibold text-black ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" />
      </svg>
      {firma.telefonMiestny}
    </a>
  );
}

/** Horné menu: logo vľavo, odkazy v strede, telefón vpravo. Nad videom je priehľadné, po odscrollovaní stmavne a ostáva hore. */
export function Hlavicka() {
  const [dole, setDole] = useState(false);
  const [otvorene, setOtvorene] = useState(false);
  const [aktivna, setAktivna] = useState("domov");

  useEffect(() => {
    const naScroll = () => {
      setDole(scrollY > 40);
      let a = "domov";
      let najnizsie = -Infinity;
      for (const { id } of odkazy.slice(1)) {
        const y = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
        if (y < innerHeight * 0.4 && y > najnizsie) { a = id; najnizsie = y; }
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) a = "recenzie";
      setAktivna(a);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOtvorene(false);
    naScroll();
    addEventListener("scroll", naScroll, { passive: true });
    addEventListener("keydown", esc);
    return () => { removeEventListener("scroll", naScroll); removeEventListener("keydown", esc); };
  }, []);

  const zavri = () => setOtvorene(false);
  const tmava = dole || otvorene;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${tmava ? "border-white/10 bg-black/85 backdrop-blur-xl" : "border-transparent"}`}>
      <div className={`mx-auto grid grid-cols-[1fr_auto] items-center px-4 transition-[height] duration-300 sm:px-7 md:grid-cols-[1fr_auto_1fr] ${dole ? "h-[4.25rem]" : "h-[5.25rem]"}`}>
        <a href="#domov" onClick={zavri} className="justify-self-start text-white">
          <Logo nazov={firma.nazov} className={`w-auto transition-[height] duration-300 ${dole ? "h-11" : "h-[3.4rem]"}`} />
        </a>
        <nav aria-label="Hlavné menu" className="hidden gap-1 md:flex">
          {odkazy.map((o) => (
            <a key={o.id} href={`#${o.id}`} aria-current={aktivna === o.id ? "true" : undefined} className={`rounded-full px-3.5 py-2 text-[.95rem] font-medium transition lg:px-4 ${aktivna === o.id ? "bg-white/[0.14] text-white" : "text-white/75 hover:text-white"}`}>
              {o.nazov}
            </a>
          ))}
        </nav>
        <Telefon className="hidden h-11 justify-self-end px-5 text-[.95rem] md:flex" />
        <button type="button" aria-label={otvorene ? "Zavrieť menu" : "Menu"} aria-expanded={otvorene} aria-controls="menu-mobil" onClick={() => setOtvorene((v) => !v)} className="-mr-2 grid h-12 w-12 place-items-center md:hidden">
          <span className="relative block h-[14px] w-6">
            {[0, 1, 2].map((i) => (
              <span key={i} className="absolute left-0 h-[2px] w-6 rounded-full bg-white transition-all duration-300" style={{ top: otvorene ? 6 : i * 6, opacity: otvorene && i === 1 ? 0 : 1, transform: otvorene ? `rotate(${[45, 0, -45][i]}deg)` : "none" }} />
            ))}
          </span>
        </button>
      </div>
      <nav id="menu-mobil" aria-label="Menu" hidden={!otvorene} className="max-h-[calc(100svh-5.25rem)] overflow-y-auto px-4 pb-5 md:hidden">
        {odkazy.map((o) => (
          <a key={o.id} href={`#${o.id}`} onClick={zavri} className={`block rounded-2xl px-4 py-3 text-[1.05rem] font-medium ${aktivna === o.id ? "bg-white/10 text-white" : "text-white/80"}`}>
            {o.nazov}
          </a>
        ))}
        <Telefon onClick={zavri} className="mt-3 flex h-12 text-[1.05rem]" />
      </nav>
    </header>
  );
}
