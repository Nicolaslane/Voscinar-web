import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { firma } from "@/config/firma";

/** Čierne pozadie s jemnou teplou žiarou (aby bolo vidno sklo). */
export function Pozadie() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <div className="absolute -top-[20%] left-[10%] h-[70vh] w-[70vw] rounded-full bg-[radial-gradient(closest-side,rgba(190,95,40,.22),transparent)] blur-2xl" />
      <div className="absolute top-[40%] -right-[15%] h-[60vh] w-[55vw] rounded-full bg-[radial-gradient(closest-side,rgba(120,110,140,.16),transparent)] blur-2xl" />
    </div>
  );
}

/** Obal podstránky: čierna, hlavička so šípkou späť a malým nadpisom (bez nadpisu je tam logo). */
export function Stranka({ spat, nadpis, children, siroka = false }: { spat: string; nadpis?: string; children: ReactNode; siroka?: boolean }) {
  return (
    <main className="cierna relative min-h-dvh overflow-x-clip pb-24">
      <Pozadie />
      <Link href={spat} aria-label="Späť" className="sklo sklo-tlacidlo fixed left-4 top-4 z-50 grid h-12 w-12 place-items-center rounded-full sm:left-6 sm:top-6">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5">
          <path d="m15 5-7 7 7 7" />
        </svg>
      </Link>
      <div className={`relative mx-auto px-4 pt-[1.35rem] sm:px-6 sm:pt-[1.85rem] ${siroka ? "max-w-6xl" : "max-w-2xl"}`}>
        <header className="vynor mb-8 px-14 text-center">
          {nadpis ? <h1 className="truncate text-[clamp(1.1rem,2.2vw,1.45rem)] font-semibold tracking-[-0.02em] text-white/85">{nadpis}</h1> : (
            <Link href="/" aria-label={`${firma.nazov} – domov`} className="-mt-1.5 inline-block text-white">
              <Logo nazov={firma.nazov} className="h-14 w-auto sm:h-16" />
            </Link>
          )}
        </header>
        {children}
      </div>
    </main>
  );
}

/** Biela ikonka (len symbol). */
export function Ikona({ children }: { farba?: string; children: ReactNode }) {
  return (
    <span className="ikona grid h-8 w-8 shrink-0 place-items-center">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  );
}

export const ikony = {
  dopyt: (
    <Ikona farba="linear-gradient(180deg,#6be07c,#2fb84a)">
      <path d="M4 5h16v11H8l-4 4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </Ikona>
  ),
  sluzby: (
    <Ikona farba="linear-gradient(180deg,#5fb2ff,#1f7cf2)">
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1" fill="white" />
      <circle cx="4.5" cy="12" r="1" fill="white" />
      <circle cx="4.5" cy="18" r="1" fill="white" />
    </Ikona>
  ),
  konfigurator: (
    <Ikona farba="linear-gradient(180deg,#ffb04a,#f07a12)">
      <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </Ikona>
  ),
  telefon: (
    <Ikona farba="linear-gradient(180deg,#6be07c,#2fb84a)">
      <path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" />
    </Ikona>
  ),
};

export function Sipka() {
  return (
    <svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-white/30">
      <path d="m1.5 1.5 6 6-6 6" />
    </svg>
  );
}

/** Riadok zoznamu (ako v Nastaveniach na iPhone). */
export function Riadok({ href, ikona, nazov, popis, obrazok }: { href: string; ikona?: ReactNode; nazov: string; popis?: string; obrazok?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-[22px] px-3 py-4 transition hover:bg-white/[0.06] active:scale-[0.985] active:bg-white/[0.08]">
      {ikona}
      {obrazok && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={obrazok} alt="" className="h-14 w-14 shrink-0 rounded-[14px] object-cover ring-1 ring-white/10" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold leading-tight">{nazov}</span>
        {popis && <span className="mt-0.5 block text-[14px] leading-snug text-white/55">{popis}</span>}
      </span>
      <Sipka />
    </Link>
  );
}

export function Oddelovac({ obrazok = false }: { obrazok?: boolean }) {
  return <div className={`${obrazok ? "ml-[5.25rem]" : "ml-[3.75rem]"} mr-3 h-px bg-white/[0.08]`} />;
}

/** Veľké tlačidlo. `hlavne` = plné biele, inak sklenené. */
export function Tlacidlo({ href, children, hlavne = false }: { href: string; children: ReactNode; hlavne?: boolean }) {
  return (
    <Link
      href={href}
      className={`sklo-tlacidlo flex h-14 flex-1 items-center justify-center gap-2 rounded-full text-[17px] font-semibold ${hlavne ? "bg-white text-black shadow-[0_10px_30px_-10px_rgba(255,255,255,.45)]" : "sklo text-white"}`}
    >
      {children}
    </Link>
  );
}
