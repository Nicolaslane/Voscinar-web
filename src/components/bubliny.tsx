"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { karty as domovKarty } from "@/config/domov";

export type K = { nadpis: string; text: string; foto?: string; href?: string };

function Bublina({ k, oneskorenie, className = "" }: { k: K; oneskorenie: number; className?: string }) {
  const obsah = (
    <>
      <div className="relative flex-1 overflow-hidden rounded-[24px] bg-white/[0.04] ring-1 ring-white/10">
        {k.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={k.foto} alt={k.nadpis} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-white/25">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <circle cx="9" cy="10" r="1.8" />
              <path d="m21 16-5-5-9 9" />
            </svg>
          </div>
        )}
      </div>
      <div className="px-2 pb-2 pt-4">
        <h2 className="text-xl font-semibold tracking-tight">{k.nadpis}</h2>
        <p className="mt-1 text-[15px] leading-snug text-white/60">{k.text}</p>
      </div>
    </>
  );
  const trieda = `sklo karta vynor flex aspect-[3/4.4] flex-col rounded-[34px] p-3 ${className}`;
  const styl = { animationDelay: `${oneskorenie}ms` };
  return k.href ? (
    <Link href={k.href} draggable={false} className={trieda} style={styl}>
      {obsah}
    </Link>
  ) : (
    <article className={trieda} style={styl}>
      {obsah}
    </article>
  );
}

/**
 * Mobil: posúvanie do strany, začína sa na strednej bubline a ide dokola (loop).
 * Karty sú vykreslené 3× za sebou; keď sa odscrolluje mimo stredné trojice,
 * nenápadne sa skočí o jednu trojicu späť – vyzerá to ako nekonečný kruh.
 * Počítač: všetky 3 vedľa seba.
 */
export function Bubliny({ karty = domovKarty as K[], id = "praca" }: { karty?: K[]; id?: string } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const n = karty.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const deti = () => el.children as HTMLCollectionOf<HTMLElement>;
    const vycentruj = (i: number) => {
      const c = deti()[i];
      el.scrollLeft = c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2;
    };
    const stredny = () => {
      const stred = el.scrollLeft + el.clientWidth / 2;
      let naj = 0, d = Infinity;
      [...deti()].forEach((c, i) => {
        const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - stred);
        if (x < d) { d = x; naj = i; }
      });
      return naj;
    };
    // štart: stredná bublina strednej trojice
    vycentruj(n + Math.floor(n / 2));

    const prehod = () => {
      const i = stredny();
      if (i < n || i >= 2 * n) {
        const sirkaSady = deti()[n].offsetLeft - deti()[0].offsetLeft;
        el.style.scrollSnapType = "none";
        el.scrollLeft += i < n ? sirkaSady : -sirkaSady;
        requestAnimationFrame(() => (el.style.scrollSnapType = ""));
      }
    };
    let t: ReturnType<typeof setTimeout>;
    const naScroll = () => { clearTimeout(t); t = setTimeout(prehod, 140); };
    const naResize = () => vycentruj(n + (stredny() % n));
    el.addEventListener("scroll", naScroll, { passive: true });
    addEventListener("resize", naResize);
    return () => { el.removeEventListener("scroll", naScroll); removeEventListener("resize", naResize); clearTimeout(t); };
  }, [n]);

  const stred = Math.floor(n / 2);
  return (
    <section id={id}>
      <div ref={ref} className="bez-listy -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:hidden">
        {[0, 1, 2].flatMap((sada) =>
          karty.map((k, i) => (
            <Bublina key={`${sada}-${i}`} k={k} oneskorenie={150 + Math.abs(i - stred) * 120} className="w-[78vw] shrink-0 snap-center" />
          )),
        )}
      </div>
      <div className="hidden grid-cols-3 gap-6 sm:grid">
        {karty.map((k, i) => (
          <Bublina key={i} k={k} oneskorenie={150 + i * 120} />
        ))}
      </div>
    </section>
  );
}
