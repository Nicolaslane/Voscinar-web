import Link from "next/link";
import { Pozadie } from "@/components/ui";
import { Hlavicka } from "@/components/hlavicka";
import { Recenzie } from "@/components/recenzie";
import { oNas, preco, ukazky, video } from "@/config/domov";
import { Bubliny } from "@/components/bubliny";
import { VideoBublina } from "@/components/video-bublina";
import { firma } from "@/config/firma";

export default function Domov() {
  return (
    <main id="domov" className="cierna relative min-h-dvh overflow-x-clip">
      <Pozadie />

      <Hlavicka />

      {/* video na celú obrazovku; na mobile dole vykúka výber služieb */}
      <section id="video" className="relative h-[calc(100svh-9.5rem)] min-h-[22rem] overflow-hidden bg-black sm:h-svh">
        {video.src && <VideoBublina src={video.src} poster={video.poster} />}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,.5),transparent_24%,transparent_80%,#000)]" />
        {/* tmavší spodok len pod textom, aby sa dal čítať */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(to_top,rgba(0,0,0,.85),rgba(0,0,0,.5)_50%,transparent)] sm:h-[70%] sm:bg-[radial-gradient(ellipse_65%_95%_at_0%_100%,rgba(0,0,0,.85),rgba(0,0,0,.45)_55%,transparent)]" />
        <div className="vynor pointer-events-none absolute bottom-5 left-4 right-[4.75rem] [animation-delay:.25s] sm:bottom-8 sm:left-7 sm:right-auto sm:max-w-[min(46rem,60vw)]">
          <h1 className="text-[clamp(1.75rem,8.4vw,2.35rem)] font-extrabold uppercase leading-[1.02] tracking-[-0.03em] text-white sm:text-[clamp(2.4rem,4.6vw,4.25rem)] [@media(max-height:480px)]:text-[1.75rem]">
            {oNas.nadpis[0]} <span className="whitespace-nowrap text-[#19ff0a]">{oNas.nadpis[1]}</span>
          </h1>
          <p className="mt-3 text-pretty text-[1rem] font-bold leading-[1.35] text-white sm:mt-4 sm:text-[1.3rem]">
            {oNas.sluzby.join(", ")} <span className="text-[#19ff0a]">a&nbsp;omnoho viac.</span>
          </p>
          <p className="mt-1.5 text-pretty text-[1rem] font-bold leading-[1.35] text-white sm:mt-2 sm:text-[1.3rem]">
            Stačí nás <a href="#kontakt" className="pointer-events-auto text-[#19ff0a] underline decoration-2 underline-offset-4">kontaktovať</a> alebo{" "}
            <Link href="/dopyt" className="pointer-events-auto whitespace-nowrap text-[#19ff0a] underline decoration-2 underline-offset-4">zaslať dopyt!</Link>
          </p>
          <dl className="mt-3 flex [@media(max-height:680px)]:hidden gap-6 sm:mt-4 sm:gap-8">
            {oNas.cisla.map((c) => (
              <div key={c.popis} className="flex flex-col-reverse">
                <dt className="text-[.75rem] text-white/70 sm:text-[.82rem]">{c.popis}</dt>
                <dd className="text-[1.2rem] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[1.5rem]">{c.hodnota}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[.75rem] text-white/70 sm:text-[.85rem]">{oNas.oblast}</p>
        </div>
      </section>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id="sluzby" className="vynor scroll-mt-24 mb-4 mt-3 text-center text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/85 sm:mb-7 sm:mt-10">Naše služby</h2>

        {/* 3 zvislé bubliny */}
        <Bubliny />

        <section id="o-nas" className="scroll-mt-24 pt-16 sm:pt-24">
          <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-semibold tracking-[-0.025em]">Prečo si vybrať nás</h2>
          <ul className="mt-6 grid gap-x-12 gap-y-7 sm:mt-9 sm:grid-cols-2 sm:gap-y-10">
            {preco.map((p) => (
              <li key={p.nadpis} className="group flex gap-4">
                <span className="ikona mt-0.5 shrink-0">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={p.ikona} />
                  </svg>
                </span>
                <div>
                  <h3 className="text-[1.1rem] font-semibold tracking-tight">{p.nadpis}</h3>
                  <p className="mt-1 max-w-[42ch] text-[.95rem] leading-[1.5] text-white/65">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="ukazky" className="scroll-mt-24 pt-16 sm:pt-24">
          <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-semibold tracking-[-0.025em]">Ukážky našich prác</h2>
          <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-9 sm:gap-4 md:grid-cols-4">
            {ukazky.map((u) => (
              <li key={u.foto} className="overflow-hidden rounded-[18px] sm:rounded-[22px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.foto} alt={u.popis} loading="lazy" className="aspect-[4/5] w-full object-cover" />
              </li>
            ))}
          </ul>
        </section>

        <section id="kontakt" className="scroll-mt-24 pt-16 sm:pt-24">
          <div className="grid gap-8 border-y border-white/12 py-10 sm:py-14 md:grid-cols-[1.3fr_1fr] md:gap-12">
            <div>
              <h2 className="text-balance text-[clamp(1.5rem,3vw,2.1rem)] font-semibold tracking-[-0.025em]">Potrebuješ niečo vykopať alebo postaviť?</h2>
              <p className="mt-3 max-w-[46ch] text-[1rem] leading-[1.55] text-white/70">Zavolaj nám a spolu nájdeme najlepšie riešenie. Obhliadka a nacenenie sú zadarmo.</p>
              <a href={`tel:${firma.telefon.replace(/\s/g, "")}`} className="sklo-tlacidlo mt-6 inline-flex h-14 items-center rounded-full bg-white px-8 text-[1.15rem] font-semibold text-black">
                {firma.telefonMiestny}
              </a>
            </div>
            <dl className="grid content-center gap-5 text-[.98rem]">
              <div>
                <dt className="text-white/55">Kde robíme</dt>
                <dd className="mt-0.5 font-medium">{oNas.oblast}</dd>
              </div>
              <div>
                <dt className="text-white/55">Pracovná doba</dt>
                {firma.hodiny.map((h) => <dd key={h} className="mt-0.5 font-medium">{h}</dd>)}
              </div>
              <div>
                <dt className="text-white/55">E-mail</dt>
                <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">
                  <a href={`mailto:${firma.email}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{firma.email}</a>
                </dd>
              </div>
              <div>
                <dt className="text-white/55">Instagram</dt>
                <dd className="mt-0.5 font-medium">
                  <a href={`https://www.instagram.com/${firma.instagram}/`} target="_blank" rel="noopener noreferrer" className="underline decoration-white/30 underline-offset-4 hover:decoration-white">@{firma.instagram}</a>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      <Recenzie />
    </main>
  );
}
