import { Pozadie } from "@/components/ui";
import { MenuSklo } from "@/components/menu-sklo";
import { video } from "@/config/domov";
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
        <h1 className="vynor pointer-events-none absolute inset-x-0 top-[1.1rem] flex justify-center text-white sm:top-[1.5rem]">
          <Logo nazov={firma.nazov} className="h-[3.6rem] w-auto drop-shadow-[0_1px_10px_rgba(0,0,0,.45)] sm:h-[4.4rem]" />
        </h1>
      </section>

      <div className="relative mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <h2 id="sluzby" className="vynor mb-4 mt-3 text-center text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/85 sm:mb-7 sm:mt-10">Naše služby</h2>

        {/* 3 zvislé bubliny */}
        <Bubliny />
      </div>
    </main>
  );
}
