"use client";

import { useEffect, useRef, useState } from "react";
import { filmTexty } from "@/config/film";
import type { Film as Beh } from "./stroj-filmu";

/** Filmový úvod: jedno potiahnutie = jeden záber. */
export function Film({ nazov, ciel }: { nazov: string; ciel: string }) {
  const obal = useRef<HTMLElement>(null), platno = useRef<HTMLCanvasElement>(null), strih = useRef<HTMLDivElement>(null);
  const [akt, setAkt] = useState(0), [hotovo, setHotovo] = useState(false), [nacitane, setNacitane] = useState(0), [chyba, setChyba] = useState(false);
  const n = filmTexty.length;

  const chod = (i: number) => {
    const o = obal.current; if (!o) return;
    const pokojne = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: o.offsetTop + (o.offsetHeight / n) * i, behavior: pokojne ? "auto" : "smooth" });
  };

  useEffect(() => {
    const o = obal.current, c = platno.current; if (!o || !c) return;
    let film: Beh | null = null, koniec = false;
    const html = document.documentElement; html.classList.add("film-snap");
    const postup = () => Math.max(0, (window.scrollY - o.offsetTop) / (o.offsetHeight / n));
    const pri = () => { const p = postup(); film?.nastavPostup(p); film?.bez(p < n - 0.02); setAkt(Math.min(n - 1, Math.round(p))); };
    addEventListener("scroll", pri, { passive: true }); addEventListener("resize", pri);
    // koliesko a klávesy na počítači: jedno potočenie = jeden záber
    let zamok = 0, posledne = 0;
    const kol = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const p = postup(), dole = e.deltaY > 0; if (p > n + 0.02 || (p > n - 0.02 && dole)) return;
      e.preventDefault(); const t = performance.now(), novy = t - posledne > 140; posledne = t;
      if (t < zamok || (!novy && Math.abs(e.deltaY) < 30)) return; zamok = t + 950;
      const i = Math.round(p) + (dole ? 1 : -1); if (i >= 0) chod(i);
    };
    const klav = (e: KeyboardEvent) => {
      const dole = ["ArrowDown", "PageDown", " "].includes(e.key), hore = ["ArrowUp", "PageUp"].includes(e.key), p = postup();
      if ((!dole && !hore) || p > n + 0.02 || (p > n - 0.02 && dole) || (e.target as HTMLElement).closest?.("button,a,input,textarea,select")) return;
      e.preventDefault(); chod(Math.max(0, Math.round(p) + (dole ? 1 : -1)));
    };
    addEventListener("wheel", kol, { passive: false }); addEventListener("keydown", klav);
    import("./stroj-filmu").then((m) => koniec ? null : m.spustiFilm(c, {
      pokojne: matchMedia("(prefers-reduced-motion: reduce)").matches, priebeh: (v) => !koniec && setNacitane(v), pripravene: () => !koniec && setHotovo(true),
      strih: (v) => { if (strih.current) strih.current.style.opacity = String(v); },
    })).then((f) => { if (!f) return; if (koniec) return f.zrus(); film = f; pri(); }).catch(() => !koniec && setChyba(true));
    return () => { koniec = true; film?.zrus(); html.classList.remove("film-snap"); removeEventListener("scroll", pri); removeEventListener("resize", pri); removeEventListener("wheel", kol); removeEventListener("keydown", klav); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={obal} aria-label="Ukážka našich prác" className="relative bg-[#1a100b]" style={{ height: `${n * 100}lvh` }}>
      <div className="sticky top-0 z-10 h-lvh overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/film/plagat.webp)" }} />
        <canvas ref={platno} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${hotovo ? "opacity-100" : "opacity-0"}`} />
        <div ref={strih} className="pointer-events-none absolute inset-0 bg-black opacity-0" />
        <div className="film-clona pointer-events-none absolute inset-0" />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-svh">
          <h1 className="absolute inset-x-0 top-[1.55rem] text-center text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/90 [text-shadow:0_1px_14px_rgba(0,0,0,.5)] sm:top-[1.95rem]">{nazov}</h1>

          {filmTexty.map((t, i) => (
            <div key={t.nadpis} aria-hidden={i !== akt} className={`absolute inset-x-0 bottom-[5.6rem] px-6 transition-all duration-700 ease-out sm:bottom-[4.6rem] sm:px-16 ${i === akt ? "translate-y-0 opacity-100 blur-0" : `${i < akt ? "-translate-y-6" : "translate-y-6"} opacity-0 blur-sm`}`}>
              <h2 className="text-[clamp(2rem,5.4vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-white [text-shadow:0_2px_30px_rgba(0,0,0,.55)]">{t.nadpis}</h2>
              <p className="mt-2 max-w-md text-[17px] leading-snug text-white/80 [text-shadow:0_1px_14px_rgba(0,0,0,.7)] sm:text-xl">{t.text}</p>
            </div>
          ))}

          <div className="pointer-events-auto absolute right-3 top-1/2 flex -translate-y-1/2 flex-col sm:right-7">
            {filmTexty.map((t, i) => (
              <button key={t.nadpis} aria-label={t.nadpis} aria-current={i === akt} onClick={() => chod(i)} className="grid h-6 w-6 place-items-center">
                <span className={`block w-[5px] rounded-full bg-white transition-all duration-500 ${i === akt ? "h-5 opacity-100" : "h-[5px] opacity-45"}`} />
              </button>
            ))}
          </div>

          <a href={ciel} onClick={(e) => { e.preventDefault(); chod(n); }} className="sklo sklo-tlacidlo pointer-events-auto absolute bottom-6 left-6 rounded-full px-5 py-2.5 text-[15px] font-medium text-white sm:bottom-7 sm:left-auto sm:right-16">Naše služby</a>
          {!hotovo && !chyba && (
            <div className="absolute bottom-8 right-6 h-[3px] w-24 overflow-hidden rounded-full bg-white/20 sm:left-16 sm:right-auto" role="progressbar" aria-label="Načítava sa 3D scéna" aria-valuenow={Math.round(nacitane * 100)}>
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${Math.min(1, nacitane) * 100}%` }} />
            </div>
          )}
          <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`film-sipka absolute bottom-8 left-1/2 -ml-[13px] transition-opacity duration-500 ${hotovo && akt === 0 ? "opacity-80" : "opacity-0"}`}><path d="m6 14 6-6 6 6" /></svg>
        </div>
      </div>
      {filmTexty.map((t, i) => <div key={t.nadpis} aria-hidden className="film-stop absolute inset-x-0 h-lvh" style={{ top: `${i * 100}lvh` }} />)}
    </section>
  );
}
