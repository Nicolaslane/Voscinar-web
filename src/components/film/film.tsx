"use client";

import { useEffect, useRef, useState } from "react";
import { filmTexty } from "@/config/film";
import { Logo } from "@/components/logo";

/** Filmový úvod: jedno potiahnutie = jeden záber. Zábery sú vopred vyrenderované (priečinok render/), zvlášť na výšku a na šírku. */
export function Film({ nazov, ciel }: { nazov: string; ciel: string }) {
  const obal = useRef<HTMLElement>(null), vrstvy = useRef<(HTMLDivElement | null)[]>([]);
  const [akt, setAkt] = useState(0), [format, setFormat] = useState<"m" | "p" | null>(null);
  const n = filmTexty.length;

  const chod = (i: number) => {
    const o = obal.current; if (!o) return;
    const pokojne = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: o.offsetTop + (o.offsetHeight / n) * i, behavior: pokojne ? "auto" : "smooth" });
  };

  useEffect(() => {
    const o = obal.current; if (!o) return; const pokojne = matchMedia("(prefers-reduced-motion: reduce)").matches, sirka = matchMedia("(min-aspect-ratio: 1/1)");
    const vyber = () => setFormat(sirka.matches ? "p" : "m"); vyber(); sirka.addEventListener("change", vyber);
    const html = document.documentElement; html.classList.add("film-snap");
    const postup = () => Math.max(0, (window.scrollY - o.offsetTop) / (o.offsetHeight / n));
    // prelínanie susedných záberov; hrá iba to, čo je vidno, ďalší záber sa načíta vopred
    let ram = 0;
    const kresli = () => {
      ram = 0; const p = postup(), a = Math.min(n - 1, Math.max(0, Math.round(p)));
      vrstvy.current.forEach((v, i) => {
        if (!v) return; const d = p - i, k = Math.abs(d), vid = i === n - 1 && d > 0 ? 1 : Math.min(1, Math.max(0, 1.5 - k * 2 + (k < 0.25 ? 1 : 0))), film = v.querySelector("video");
        v.style.visibility = vid > 0 ? "visible" : "hidden"; v.style.opacity = String(vid * vid * (3 - 2 * vid)); v.style.transform = pokojne || (i === n - 1 && d > 0) ? "" : `translate3d(0,${(-d * 7).toFixed(2)}%,0) scale(${(1.02 + k * 0.16).toFixed(4)})`; v.style.zIndex = String(i <= p ? 1 : 2);
        if (!film) return; if (k < 1.3 && film.preload !== "auto") film.preload = "auto";
        if (vid > 0 && p < n - 0.02 && !pokojne) { if (film.paused) film.play().catch(() => {}); } else if (!film.paused) film.pause();
      });
      setAkt(a);
    };
    const pri = () => { ram ||= requestAnimationFrame(kresli); };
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
    // úsporný režim telefónu blokuje automatické prehrávanie – spustí sa pri prvom dotyku
    addEventListener("touchend", pri, { passive: true }); document.addEventListener("visibilitychange", pri); pri();
    return () => { cancelAnimationFrame(ram); sirka.removeEventListener("change", vyber); html.classList.remove("film-snap"); removeEventListener("scroll", pri); removeEventListener("resize", pri); removeEventListener("touchend", pri); document.removeEventListener("visibilitychange", pri); removeEventListener("wheel", kol); removeEventListener("keydown", klav); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

  return (
    <section ref={obal} aria-label="Ukážka našich prác" className="relative bg-[#1a100b]" style={{ height: `${n * 100}lvh` }}>
      <div className="sticky top-0 z-10 h-lvh overflow-hidden">
        {filmTexty.map((t, i) => (
          <div key={t.nadpis} ref={(e) => { vrstvy.current[i] = e; }} aria-hidden className="absolute inset-0 will-change-transform" style={i ? { visibility: "hidden" } : undefined}>
            <picture><source media="(min-aspect-ratio: 1/1)" srcSet={`/film/p${i + 1}.webp`} /><img src={`/film/m${i + 1}.webp`} alt="" loading={i ? "lazy" : "eager"} fetchPriority={i ? "low" : "high"} className="absolute inset-0 h-full w-full object-cover" /></picture>
            {format && <video key={format} src={`/film/${format}${i + 1}.mp4`} poster={`/film/${format}${i + 1}.webp`} muted loop playsInline preload={i ? "none" : "auto"} disablePictureInPicture tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />}
          </div>
        ))}
        <div className="film-clona pointer-events-none absolute inset-0 z-[3]" />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-[4] h-svh">
          <h1 className="absolute inset-x-0 top-[1.1rem] flex justify-center text-white sm:top-[1.5rem]"><Logo nazov={nazov} className="h-[3.6rem] w-auto drop-shadow-[0_1px_10px_rgba(0,0,0,.45)] sm:h-[4.4rem]" /></h1>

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
          <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`film-sipka absolute bottom-8 left-1/2 -ml-[13px] transition-opacity duration-500 ${akt === 0 ? "opacity-80" : "opacity-0"}`}><path d="m6 14 6-6 6 6" /></svg>
        </div>
      </div>
      {filmTexty.map((t, i) => <div key={t.nadpis} aria-hidden className="film-stop absolute inset-x-0 h-lvh" style={{ top: `${i * 100}lvh` }} />)}
    </section>
  );
}
