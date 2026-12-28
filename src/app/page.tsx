import { Pozadie } from "@/components/ui";
import { MenuSklo } from "@/components/menu-sklo";
import { video } from "@/config/domov";
import { Bubliny } from "@/components/bubliny";
import { VideoBublina } from "@/components/video-bublina";
import { firma } from "@/config/firma";
import { Film } from "@/components/film/film";

export default function Domov() {
  return (
    <main id="domov" className="cierna relative min-h-dvh overflow-x-clip">
      <Pozadie />

      <MenuSklo />

      <Film nazov={firma.nazov} ciel="#sluzby" />

      {/* výber služieb pod filmom */}
      <div id="sluzby" className="film-stop relative mx-auto min-h-lvh max-w-6xl px-4 pb-10 pt-[1.35rem] sm:px-6 sm:pt-[1.85rem]">
        <header className="vynor mb-8 text-center sm:mb-10">
          <h2 className="text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/85">Naše služby</h2>
        </header>

        {/* 3 zvislé bubliny */}
        <Bubliny />

        {/* ležatá bublina na video */}
        <section id="video" className="mt-6 sm:mt-8">
          <div className="sklo vynor rounded-[34px] p-3" style={{ animationDelay: "550ms" }}>
            <div className="relative aspect-video overflow-hidden rounded-[24px] bg-white/[0.04] ring-1 ring-white/10">
              {video.src ? (
                <VideoBublina src={video.src} poster={video.poster} />
              ) : (
                <div className="absolute inset-0 grid place-items-center">
                  <span className="sklo grid h-16 w-16 place-items-center rounded-full">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white" className="ml-1 opacity-80"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" /></svg>
                  </span>
                </div>
              )}
            </div>
            {video.nadpis && <p className="px-2 pb-1 pt-3 text-lg font-semibold">{video.nadpis}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
