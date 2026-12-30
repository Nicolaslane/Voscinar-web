"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent as PE } from "react";
import type { PolozkaSluzby } from "@/config/kategorie";

/** Pružina: hodnota x beží k cieľu a s rýchlosťou v (tuhosť k, tlmenie c). */
type Pruzina = { x: number; v: number; ciel: number };
const krok = (s: Pruzina, k: number, c: number, dt: number) => {
  for (let i = 0; i < 4; i++) {
    const h = dt / 4;
    s.v += (-k * (s.x - s.ciel) - c * s.v) * h;
    s.x += s.v * h;
  }
};
const pokojna = (s: Pruzina) => Math.abs(s.x - s.ciel) < 0.0006 && Math.abs(s.v) < 0.006;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const obmedz = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * Prehliadač fotiek: `male` sú malé fotky na stránke, z ktorých sa zväčšuje, `otvor(i)` otvorí i-tu, `okno` treba vykresliť.
 * Pri `jedna` je na stránke len jeden náhľad (male[0]) a zväčšujú sa z neho všetky fotky.
 * Po ťuknutí sa fotka aj s bublinou plynulo zväčší zo svojho miesta,
 * potiahnutím sa preskočí na ďalšiu a zavretím (ťuknutie, potiahnutie zvislo, Esc) sa vráti späť.
 * Pohyb kreslí jedna slučka mimo Reactu, aby bol plynulý aj na mobile.
 */
function useGaleria(fotky: string[], alt: string, jedna = false) {
  const n = fotky.length;
  const [otvorena, setOtvorena] = useState(false);
  const [aktualna, setAktualna] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const zaves = useRef<HTMLDivElement>(null);
  const ovladanie = useRef<HTMLDivElement>(null);
  const male = useRef<(HTMLButtonElement | null)[]>([]);
  const velke = useRef<(HTMLDivElement | null)[]>([]);
  const m = useRef({
    p: { x: 0, v: 0, ciel: 0 } as Pruzina, // ktorá fotka je v strede (môže ísť cez okraj – kruh)
    z: { x: 0, v: 0, ciel: 0 } as Pruzina, // 0 = na svojom mieste, 1 = zväčšená
    y: { x: 0, v: 0, ciel: 0 } as Pruzina, // potiahnutie zvislo
    raf: 0, cas: 0, tah: false, ukazana: -1,
  });

  const mala = useCallback((i: number) => male.current[jedna ? 0 : i], [jedna]);
  const index = useCallback((x: number) => ((Math.round(x) % n) + n) % n, [n]);

  const kresli = useCallback(() => {
    const s = m.current, d = dialog.current;
    if (!d) return;
    const vw = d.clientWidth, vh = d.clientHeight;
    const maxW = Math.min(vw * (vw < 640 ? 0.84 : 0.72), 1100), maxH = vh * 0.76, okraj = vw < 640 ? 8 : 10;
    const rozmer = (i: number) => {
      const img = velke.current[i]?.querySelector("img");
      const pomer = img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
      const w = Math.min(maxW - okraj * 2, (maxH - okraj * 2) * pomer);
      return { w: w + okraj * 2, h: w / pomer + okraj * 2 };
    };
    const k0 = Math.floor(s.p.x), sirkaStred = mix(rozmer(index(k0)).w, rozmer(index(k0 + 1)).w, s.p.x - k0);
    const stred = index(s.p.x), z = s.z.x, zc = obmedz(z, 0, 1);

    velke.current.forEach((el, i) => {
      if (!el) return;
      let o = i - s.p.x;
      if (n > 2) o = ((((o + n / 2) % n) + n) % n) - n / 2;
      const a = Math.abs(o), viditelna = i === stred || a < 1.5;
      el.style.visibility = viditelna ? "visible" : "hidden";
      if (!viditelna) return;
      const r = rozmer(i);
      let w = r.w, h = r.h, cx = vw / 2 + o * ((sirkaStred + r.w) * 0.475 + 12), cy = vh / 2 + s.y.x * (i === stred ? 1 : 0.25);
      let radius = 32, pad = okraj;
      const mierka = (1 - 0.14 * Math.min(a, 1.5)) * (1 - Math.min(0.05, Math.abs(s.p.v) * 0.008)) * (1 - Math.min(0.16, Math.abs(s.y.x) / 1600));
      if (i === stred && z < 0.9995) {
        const b = mala(i)?.getBoundingClientRect();
        if (b) {
          w = mix(b.width, w, z); h = mix(b.height, h, z);
          cx = mix(b.left + b.width / 2, cx, z); cy = mix(b.top + b.height / 2, cy, z);
          radius = mix(26, 32, zc); pad = mix(8, okraj, zc);
        }
      }
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.padding = `${pad}px`;
      el.style.borderRadius = `${radius}px`;
      el.style.zIndex = String(10 - Math.round(a * 4));
      // z jedného náhľadu: iná fotka sa na konci rozplynie do náhľadu
      const doNahladu = jedna && i > 0 ? obmedz(z / 0.3, 0, 1) : 1;
      el.style.opacity = String(i === stred ? doNahladu : zc * zc * obmedz(1.5 - a, 0, 0.5) * 2 * mix(1, 0.55, Math.min(a, 1)));
      el.style.transform = `translate3d(${cx - w / 2}px, ${cy - h / 2}px, 0) perspective(1100px) rotateY(${obmedz(o, -1.5, 1.5) * -26 * zc}deg) scale(${mix(1, mierka, zc)})`;
      const obal = el.firstElementChild as HTMLElement, img = obal.firstElementChild as HTMLElement;
      obal.style.borderRadius = `${radius - pad}px`;
      img.style.transform = `translate3d(${obmedz(o, -1, 1) * -5}%, 0, 0) scale(${1 + 0.1 * Math.min(a, 1)})`;
    });
    const tma = zc * (1 - Math.min(0.55, Math.abs(s.y.x) / 420));
    if (zaves.current) zaves.current.style.opacity = String(tma);
    if (ovladanie.current) ovladanie.current.style.opacity = String(tma);
    male.current.forEach((b, i) => b && (b.style.opacity = i === stred && s.z.x + s.z.ciel > 0 ? "0" : ""));
    if (stred !== s.ukazana) { s.ukazana = stred; setAktualna(stred); }
  }, [index, jedna, mala, n]);

  const skonci = useCallback(() => {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.z = { x: 0, v: 0, ciel: 0 };
    male.current.forEach((b) => b && (b.style.opacity = ""));
    if (dialog.current?.open) dialog.current.close();
    mala(index(s.p.x))?.focus({ preventScroll: true });
    setOtvorena(false);
  }, [index, mala]);

  const spusti = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.cas = performance.now();
    const snimka = (t: number) => {
      const dt = obmedz((t - s.cas) / 1000, 0.001, 0.034);
      s.cas = t;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (const q of [s.p, s.z, s.y]) if (q !== s.p || !s.tah) { q.x = q.ciel; q.v = 0; }
      } else {
        if (!s.tah) krok(s.p, 190, 19.5, dt); // trochu prekmitne = živšie preskočenie
        if (!s.tah && s.z.ciel === 1) krok(s.y, 260, 27, dt);
        krok(s.z, s.z.ciel ? 210 : 250, s.z.ciel ? 25 : 31, dt);
      }
      if (s.z.ciel === 0 && s.z.x < 0.004) return skonci();
      kresli();
      if (s.tah || !pokojna(s.p) || !pokojna(s.z) || (s.z.ciel === 1 && !pokojna(s.y))) s.raf = requestAnimationFrame(snimka);
      else {
        s.p.x = s.p.ciel; s.z.x = s.z.ciel; s.y.x = s.y.ciel;
        s.raf = 0;
        kresli();
      }
    };
    s.raf = requestAnimationFrame(snimka);
  }, [kresli, skonci]);

  const otvor = (i: number) => {
    const s = m.current;
    s.p = { x: i, v: 0, ciel: i };
    s.y = { x: 0, v: 0, ciel: 0 };
    s.z = { x: 0, v: 0, ciel: 1 };
    s.ukazana = i;
    setAktualna(i);
    setOtvorena(true);
  };

  const zavri = useCallback(() => {
    const s = m.current;
    if (s.z.ciel === 0) return;
    s.p.ciel = Math.round(s.p.x);
    // fotka sa vracia na svoje miesto – ak je mimo obrazovky, stránka sa k nej pod závesom posunie
    const b = mala(index(s.p.ciel)), r = b?.getBoundingClientRect();
    if (b && r && (r.top < 0 || r.bottom > innerHeight)) b.scrollIntoView({ block: "center", behavior: "instant" });
    s.z.ciel = 0;
    spusti();
  }, [index, mala, spusti]);

  const posun = useCallback((o: number) => {
    const s = m.current;
    if (n < 2 || s.z.ciel === 0) return;
    s.p.ciel = n > 2 ? s.p.ciel + o : obmedz(s.p.ciel + o, 0, n - 1);
    spusti();
  }, [n, spusti]);

  useEffect(() => {
    const d = dialog.current;
    if (!otvorena || !d) return;
    d.showModal();
    kresli();
    spusti();
    const klaves = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") posun(1);
      if (e.key === "ArrowLeft") posun(-1);
    };
    const koliesko = (e: WheelEvent) => e.preventDefault();
    addEventListener("keydown", klaves);
    addEventListener("resize", kresli);
    d.addEventListener("wheel", koliesko, { passive: false });
    return () => {
      removeEventListener("keydown", klaves);
      removeEventListener("resize", kresli);
      d.removeEventListener("wheel", koliesko);
    };
  }, [otvorena, kresli, spusti, posun]);

  // odchod zo stránky počas pohybu
  useEffect(() => { const s = m.current; return () => cancelAnimationFrame(s.raf); }, []);

  // ---- ťahanie prstom / myšou ----
  const t = useRef({ id: -1, x0: 0, y0: 0, p0: 0, os: "" as "" | "x" | "y", x: 0, y: 0, cas: 0, vx: 0, vy: 0 });
  const dolu = (e: PE<HTMLDivElement>) => {
    if (t.current.id !== -1 || m.current.z.ciel === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    t.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: m.current.p.x, os: "", x: e.clientX, y: e.clientY, cas: e.timeStamp, vx: 0, vy: 0 };
  };
  const roztec = () => (dialog.current?.clientWidth ?? 400) * (innerWidth < 640 ? 0.82 : 0.5);
  const pohyb = (e: PE<HTMLDivElement>) => {
    const q = t.current, s = m.current;
    if (e.pointerId !== q.id) return;
    const dx = e.clientX - q.x0, dy = e.clientY - q.y0;
    if (!q.os) {
      if (Math.hypot(dx, dy) < 8) return;
      q.os = Math.abs(dx) > Math.abs(dy) && n > 1 ? "x" : "y";
      s.tah = true;
      spusti();
    }
    const dt = Math.max(1, e.timeStamp - q.cas);
    q.vx = mix(q.vx, (e.clientX - q.x) / dt, 0.5);
    q.vy = mix(q.vy, (e.clientY - q.y) / dt, 0.5);
    q.x = e.clientX; q.y = e.clientY; q.cas = e.timeStamp;
    if (q.os === "x") {
      let p = q.p0 - dx / roztec();
      if (n === 2) p = p < 0 ? p * 0.3 : p > 1 ? 1 + (p - 1) * 0.3 : p; // na kraji sa len natiahne
      s.p.x = p; s.p.v = 0;
    } else s.y.x = dy;
  };
  const hore = (e: PE<HTMLDivElement>) => {
    const q = t.current, s = m.current;
    if (e.pointerId !== q.id) return;
    q.id = -1;
    s.tah = false;
    if (e.timeStamp - q.cas > 90) q.vx = q.vy = 0; // prst pred pustením zastal
    if (q.os === "x") {
      s.p.v = (-q.vx * 1000) / roztec();
      const od = Math.round(q.p0), kam = obmedz(Math.round(s.p.x + s.p.v * 0.16), od - 1, od + 1);
      s.p.ciel = n > 2 ? kam : obmedz(kam, 0, n - 1);
      s.p.v = obmedz(s.p.v, -9, 9);
      spusti();
    } else if (q.os === "y") {
      s.y.v = q.vy * 1000;
      if (e.type !== "pointercancel" && (Math.abs(s.y.x) > 90 || Math.abs(q.vy) > 0.55)) zavri();
      else spusti();
    } else if (e.type !== "pointercancel") {
      // ťuknutie: na susednú fotku = prejdi na ňu, inak zmenši
      const r = velke.current[index(s.p.x)]?.getBoundingClientRect();
      const stredY = r && e.clientY > r.top && e.clientY < r.bottom;
      if (r && stredY && n > 1 && e.clientX > r.right + 4) posun(1);
      else if (r && stredY && n > 1 && e.clientX < r.left - 4) posun(-1);
      else zavri();
    }
  };

  // načítava sa len okolie otvorenej fotky, aby sa na mobile nesťahovalo všetko naraz
  const blizko = (i: number) => { const o = Math.abs(i - aktualna); return Math.min(o, n - o) <= 2; };

  const sipka = "sklo sklo-tlacidlo pointer-events-auto absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full sm:grid";
  const okno = otvorena && (
        <dialog ref={dialog} aria-label={`Fotky – ${alt}`} onCancel={(e) => { e.preventDefault(); zavri(); }} onClose={skonci} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-white outline-none backdrop:bg-transparent">
          <div ref={zaves} className="absolute inset-0 bg-black/90" style={{ opacity: 0 }} />
          <div onPointerDown={dolu} onPointerMove={pohyb} onPointerUp={hore} onPointerCancel={hore} className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing">
            {fotky.map((f, i) => (
              <div key={f} ref={(e) => { velke.current[i] = e; }} className="galeria-velka absolute left-0 top-0" style={{ visibility: "hidden" }}>
                <div className="h-full w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={blizko(i) ? f : undefined} onLoad={kresli} alt={i === aktualna ? `${alt} – fotka ${i + 1}` : ""} draggable={false} className="h-full w-full object-cover" />
                </div>
              </div>
            ))}
          </div>
          <div ref={ovladanie} className="pointer-events-none absolute inset-0 z-20" style={{ opacity: 0 }}>
            <button type="button" onClick={zavri} aria-label="Zmenšiť fotku" className="sklo sklo-tlacidlo pointer-events-auto absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-full sm:right-6 sm:top-6">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M5 5l14 14M19 5 5 19" /></svg>
            </button>
            {n > 1 && (
              <>
                <button type="button" onClick={() => posun(-1)} aria-label="Predošlá fotka" className={`${sipka} left-6`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 5-7 7 7 7" /></svg>
                </button>
                <button type="button" onClick={() => posun(1)} aria-label="Ďalšia fotka" className={`${sipka} right-6`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 5 7 7-7 7" /></svg>
                </button>
                <p aria-live="polite" className="absolute inset-x-0 bottom-[max(1.4rem,env(safe-area-inset-bottom))] text-center text-[15px] font-semibold tabular-nums text-white/85">{aktualna + 1} / {n}</p>
              </>
            )}
          </div>
        </dialog>
  );
  return { male, otvor, okno };
}

/** Mriežka fotiek na stránke služby. */
export function Galeria({ fotky, alt }: { fotky: string[]; alt: string }) {
  const { male, otvor, okno } = useGaleria(fotky, alt);
  const n = fotky.length;
  return (
    <>
      <section className="vynor mt-5 grid grid-cols-2 gap-3" style={{ animationDelay: "340ms" }}>
        {fotky.map((f, i) => (
          <button key={f} ref={(e) => { male.current[i] = e; }} type="button" onClick={() => otvor(i)} aria-label={`Zväčšiť fotku ${i + 1} z ${n}`} className="sklo galeria-mala cursor-zoom-in rounded-[26px] p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f} alt={alt} draggable={false} className="aspect-square w-full rounded-[20px] object-cover" />
          </button>
        ))}
      </section>
      {okno}
    </>
  );
}

const tlacidlo = "sklo-tlacidlo flex h-11 min-w-0 flex-1 items-center justify-center rounded-full px-1 text-[clamp(.7rem,3.6vw,.95rem)] tracking-[-0.01em] font-semibold sm:h-12 sm:flex-none sm:px-6";

/** Služba v zozname kategórie: vľavo náhľad, vedľa názov a popis, pod tým Konfigurovať · Kontaktovať · Galéria. */
export function KartaSluzby({ kategoria, sluzba, oneskorenie = 0 }: { kategoria: string; sluzba: PolozkaSluzby; oneskorenie?: number }) {
  const { male, otvor, okno } = useGaleria(sluzba.fotky, sluzba.nazov, true);
  const detail = `/${kategoria}/sluzby/${sluzba.slug}`;
  return (
    <article id={sluzba.slug} className="sklo vynor scroll-mt-6 rounded-[30px] p-3 sm:rounded-[34px] sm:p-4" style={{ animationDelay: `${oneskorenie}ms` }}>
      <div className="grid grid-cols-[38%_1fr] items-center gap-x-4 gap-y-3.5 sm:grid-cols-[minmax(0,19rem)_1fr] sm:gap-x-7 sm:gap-y-0">
        <button ref={(e) => { male.current[0] = e; }} type="button" onClick={() => otvor(0)} aria-label={`Otvoriť galériu – ${sluzba.nazov}`} className="galeria-mala relative aspect-square cursor-zoom-in overflow-hidden rounded-[22px] sm:row-span-2 sm:aspect-[4/3] sm:rounded-[24px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sluzba.fotky[0]} alt={sluzba.nazov} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        </button>
        <div className="min-w-0 pr-1 sm:self-end sm:pr-4">
          <h2 className="text-balance text-[clamp(1.1rem,4.9vw,1.3rem)] font-semibold leading-[1.18] tracking-[-0.02em] sm:text-[1.55rem]">
            <Link href={detail}>{sluzba.nazov}</Link>
          </h2>
          <p className="mt-1.5 text-[.92rem] leading-snug text-white/60 sm:hidden">{sluzba.kratko}</p>
          <p className="mt-2 hidden text-pretty text-[1rem] leading-relaxed text-white/60 sm:block">{sluzba.popis[0]}</p>
        </div>
        <div className="col-span-2 flex gap-2 sm:col-span-1 sm:col-start-2 sm:mt-5 sm:self-start">
          {sluzba.konfig && <Link href={`/${kategoria}/konfigurator?sluzba=${sluzba.slug}`} className={`${tlacidlo} bg-white text-black`}>Konfigurovať</Link>}
          <Link href={`/${kategoria}/dopyt?sluzba=${sluzba.slug}`} className={`${tlacidlo} sklo`}>Kontaktovať</Link>
          <button type="button" onClick={() => otvor(0)} className={`${tlacidlo} sklo`}>Galéria</button>
        </div>
      </div>
      {okno}
    </article>
  );
}
