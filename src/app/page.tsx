import { MenuSklo } from "@/components/menu-sklo";
import { karty, video } from "@/config/domov";
import { firma } from "@/config/firma";

export default function Domov() {
  return (
    <main id="domov" className="cierna relative min-h-dvh overflow-x-clip pb-24">
      {/* jemné teplé svetlo v pozadí – aby bolo vidno sklo, stránka ostáva čierna */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-0">
        <div className="absolute -top-[20%] left-[10%] h-[70vh] w-[70vw] rounded-full bg-[radial-gradient(closest-side,rgba(190,95,40,.22),transparent)] blur-2xl" />
        <div className="absolute top-[40%] -right-[15%] h-[60vh] w-[55vw] rounded-full bg-[radial-gradient(closest-side,rgba(120,110,140,.16),transparent)] blur-2xl" />
      </div>

      <MenuSklo />

      <div className="relative mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-20">
        <header className="vynor mb-10 text-center sm:mb-14">
          <h1 className="bg-gradient-to-b from-white via-white to-white/55 bg-clip-text pb-2 text-[clamp(3.2rem,11vw,8.5rem)] font-semibold leading-none tracking-[-0.045em] text-transparent">
            {firma.nazov}
          </h1>
          <p className="mt-3 text-[clamp(1rem,2.2vw,1.35rem)] font-medium tracking-tight text-white/55">{firma.podtitul}</p>
        </header>

        {/* 3 zvislé bubliny */}
        <section id="praca" className="bez-listy -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
          {karty.map((k, i) => (
            <article
              key={i}
              className="sklo karta vynor flex aspect-[3/4.4] w-[78vw] shrink-0 snap-center flex-col rounded-[34px] p-3 sm:w-auto"
              style={{ animationDelay: `${150 + i * 120}ms` }}
            >
              <div className="relative flex-1 overflow-hidden rounded-[24px] bg-white/[0.04] ring-1 ring-white/10">
                {k.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={k.foto} alt={k.nadpis} className="absolute inset-0 h-full w-full object-cover" />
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
            </article>
          ))}
        </section>

        {/* ležatá bublina na video */}
        <section id="video" className="mt-6 sm:mt-8">
          <div className="sklo vynor rounded-[34px] p-3" style={{ animationDelay: "550ms" }}>
            <div className="relative aspect-video overflow-hidden rounded-[24px] bg-white/[0.04] ring-1 ring-white/10">
              {video.src ? (
                <video src={video.src} poster={video.poster} autoPlay muted loop playsInline controls className="absolute inset-0 h-full w-full object-cover" />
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
