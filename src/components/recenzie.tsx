import type { CSSProperties } from "react";
import { recenzie } from "@/config/recenzie";

type R = (typeof recenzie.zoznam)[number];

function Hviezdy() {
  return (
    <span role="img" aria-label="5 z 5 hviezdičiek" className="flex gap-0.5 text-[#fbbc04]">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}

function Oblacik({ r }: { r: R }) {
  // dlhší text = širší oblačik, aby boli rady približne rovnako vysoké
  const n = r.text.length;
  const sirka = n > 200 ? "w-[23rem] sm:w-[40rem]" : n > 90 ? "w-[19rem] sm:w-[27rem]" : "w-[15.5rem] sm:w-[19rem]";
  return (
    <li className={`flex shrink-0 flex-col justify-end px-2 sm:px-3 ${sirka}`}>
      <blockquote className="oblacik px-5 py-4">
        <Hviezdy />
        <p className="mt-2 text-[.9rem] leading-[1.45] text-white/85 sm:text-[.95rem]">{r.text}</p>
      </blockquote>
      <p className="mt-4 flex items-baseline gap-2 pl-5 text-[.85rem]">
        <span className="font-semibold text-white">{r.meno}</span>
        <span className="text-white/55">{r.datum}</span>
      </p>
    </li>
  );
}

/** Tri rady recenzií z Googlu: 1. doprava, 2. doľava, 3. doprava. Zoznam je 2× za sebou, preto ide dokola bez skoku. */
export function Recenzie() {
  const z = recenzie.zoznam;
  const rady = [0, 3, 6].map((o) => [...z.slice(o), ...z.slice(0, o)]);
  return (
    <section id="recenzie" className="relative scroll-mt-24 overflow-hidden pb-14 pt-16 sm:pt-24">
      <div className="px-4 text-center">
        <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-semibold tracking-[-0.025em] text-white">Čo hovoria zákazníci</h2>
        <a href={recenzie.odkaz} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-[.95rem] text-white/70 transition hover:text-white">
          <span className="font-semibold text-white">{recenzie.priemer}</span>
          <Hviezdy />
          <span className="underline decoration-white/30 underline-offset-4">{recenzie.pocet} hodnotení na Googli</span>
        </a>
      </div>
      <div className="rady mt-9 grid gap-7 sm:mt-10">
        {rady.map((rad, i) => (
          <div key={i} className="rad bez-listy">
            <div className={`rad-pas ${i === 1 ? "" : "rad-doprava"}`} style={{ "--cas": `${[70, 82, 76][i]}s` } as CSSProperties}>
              {[0, 1].map((k) => (
                <ul key={k} aria-hidden={k === 1 || i > 0} className="flex shrink-0">
                  {rad.map((r) => <Oblacik key={r.meno} r={r} />)}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
