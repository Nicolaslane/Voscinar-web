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

      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-[1.1rem] sm:px-6 sm:pt-[1.5rem]">
        <h1 className="vynor mb-6 flex justify-center text-white sm:mb-8">
          <Logo nazov={firma.nazov} className="h-[3.6rem] w-auto sm:h-[4.4rem]" />
        </h1>

        {/* video hore */}
        <section id="video">
          <div className="sklo vynor rounded-[34px] p-3" style={{ animationDelay: "80ms" }}>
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

        <h2 id="sluzby" className="vynor mb-5 mt-9 text-center text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold tracking-[-0.02em] text-white/85 sm:mb-7 sm:mt-12">Naše služby</h2>

        {/* 3 zvislé bubliny */}
        <Bubliny />
      </div>
    </main>
  );
}
