import { Pozadie } from "@/components/ui";
import { MenuSklo } from "@/components/menu-sklo";
import { oNas, video } from "@/config/domov";
import { Bubliny } from "@/components/bubliny";
import { VideoBublina } from "@/components/video-bublina";
import { firma } from "@/config/firma";
import { Logo } from "@/components/logo";

export default function Domov() {
  return (
    <main id="domov" className="cierna relative min-h-dvh overflow-x-clip">
      <Pozadie />

      <MenuSklo />

      {/* video na celú obrazovku; na mobile dole vykúka výber služieb */}
      <section id="video" className="relative h-[calc(100svh-9.5rem)] min-h-[22rem] overflow-hidden bg-black sm:h-svh">
        {video.src && <VideoBublina src={video.src} poster={video.poster} />}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,.5),transparent_24%,transparent_80%,#000)]" />
        {/* tmavší spodok len pod textom, aby sa dal čítať */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(to_top,rgba(0,0,0,.85),rgba(0,0,0,.5)_50%,transparent)] sm:h-[70%] sm:bg-[radial-gradient(ellipse_65%_95%_at_0%_100%,rgba(0,0,0,.85),rgba(0,0,0,.45)_55%,transparent)]" />
        <h1 className="vynor pointer-events-none absolute inset-x-0 top-[1.1rem] flex justify-center text-white sm:top-[1.5rem]">
          <Logo nazov={firma.nazov} className="h-[3.6rem] w-auto drop-shadow-[0_1px_10px_rgba(0,0,0,.45)] sm:h-[4.4rem]" />
        </h1>
        <div id="o-nas" className="vynor pointer-events-none absolute bottom-5 left-4 right-[4.75rem] [animation-delay:.25s] sm:bottom-8 sm:left-7 sm:right-auto sm:max-w-[31rem]">
          <h2 className="text-balance text-[clamp(1.35rem,2.6vw,2.1rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-white">{oNas.nadpis}</h2>
          <p className="mt-2 text-pretty text-[.9rem] leading-[1.5] text-white/80 sm:mt-3 sm:text-[1.02rem]">{oNas.text}</p>
          <dl className="mt-3 flex [@media(max-height:480px)]:hidden gap-6 sm:mt-4 sm:gap-8">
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

      <div className="relative mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <h2 id="sluzby" className="vynor mb-4 mt-3 text-center text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/85 sm:mb-7 sm:mt-10">Naše služby</h2>

        {/* 3 zvislé bubliny */}
        <Bubliny />
      </div>
    </main>
  );
}
