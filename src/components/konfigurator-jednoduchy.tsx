"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { FilmZaber } from "@/components/film/film-zaber";
import { zabery } from "@/config/film";
import { firma } from "@/config/firma";
import type { Kategoria } from "@/config/kategorie";
import { eur, fmt, najdiSluzbu, odhad, predvolene, type Hodnoty, type Pole } from "@/lib/sluzby";

const Scena = dynamic(() => import("@/components/three/konfigurator-scene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-white/40">Načítavam 3D…</div>,
});

const kratkyLabel = (l: string) => l.split(" – ")[0];

export function KonfiguratorJednoduchy({ kategoria }: { kategoria: Kategoria }) {
  const polozky = kategoria.sluzby.filter((s) => s.konfig && najdiSluzbu(s.konfig.sluzba));
  const q = useSearchParams();
  const router = useRouter();
  const [vybrana, setVybrana] = useState(() => polozky.find((p) => p.slug === q.get("sluzba"))?.slug ?? polozky[0]?.slug);
  const polozka = polozky.find((p) => p.slug === vybrana) ?? polozky[0];
  const sluzba = najdiSluzbu(polozka.konfig!.sluzba)!;
  const pevne = polozka.konfig!.hodnoty ?? {};

  const [hodnoty, setHodnoty] = useState<Record<string, Hodnoty>>({});
  const h: Hodnoty = hodnoty[polozka.slug] ?? { ...predvolene(sluzba), ...pevne };
  const nastav = (k: string, v: Hodnoty[string]) => setHodnoty((x) => ({ ...x, [polozka.slug]: { ...h, [k]: v } }));

  const vysledok = useMemo(() => sluzba.vypocet(h), [sluzba, h]);
  const cena = odhad(vysledok);

  // polia: vybrané typy (napr. gabióny) sú dané službou, tie neukazujeme
  const polia = sluzba.polia.filter((p) => !(p.typ === "vyber" && p.key in pevne) && (p.typ !== "cislo" || !p.zobrazAk || h[p.zobrazAk]));

  const popisPola = (p: Pole) =>
    p.typ === "cislo" ? `${p.label}: ${fmt(Number(h[p.key]), 2)} ${p.jednotka}` : p.typ === "vyber" ? `${p.label}: ${kratkyLabel(p.moznosti.find((m) => m.value === h[p.key])?.label ?? "")}` : `${p.label}: ${h[p.key] ? "áno" : "nie"}`;
  const sprava = [
    `${polozka.nazov} – z konfigurátora`,
    ...sluzba.polia.filter((p) => polia.includes(p)).map(popisPola),
    `Odhad: ${eur(cena.od)} – ${eur(cena.do)} bez DPH`,
  ].join("\n");

  const vyber = (slug: string) => {
    setVybrana(slug);
    router.replace(`/${kategoria.slug}/konfigurator?sluzba=${slug}`, { scroll: false });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
      {/* filmový záber k vybranej službe */}
      <div className="sklo vynor rounded-[34px] p-2 lg:col-span-2">
        <div className="relative aspect-[4/5] max-h-[62svh] w-full overflow-hidden rounded-[26px] bg-[#1a100b] sm:aspect-[21/9]">
          <FilmZaber zaber={zabery[polozka.slug] ?? 1} />
        </div>
      </div>

      {/* výber služby */}
      <div className="bez-listy vynor -mx-4 flex gap-2 overflow-x-auto px-4 lg:col-span-2 lg:mx-0 lg:flex-wrap lg:px-0">
        {polozky.map((p) => (
          <button
            key={p.slug}
            onClick={() => vyber(p.slug)}
            className={`sklo-tlacidlo h-10 shrink-0 rounded-full px-4 text-[15px] font-semibold transition ${p.slug === polozka.slug ? "bg-white text-black" : "sklo text-white/80"}`}
          >
            {p.nazov}
          </button>
        ))}
      </div>

      {/* 3D */}
      <div className="sklo vynor rounded-[34px] p-2 lg:sticky lg:top-6" style={{ animationDelay: "100ms" }}>
        <div className="relative aspect-[4/3.4] overflow-hidden rounded-[26px] bg-[#0b0b0b] sm:aspect-[16/11]">
          <Scena scena={vysledok.scena} tmave priblizenie={vysledok.scena.mur ? 0.72 : vysledok.scena.potrubie ? 0.68 : 0.8} />
          <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-xs text-white/60 backdrop-blur">
            Potiahni prstom a otoč
          </span>
        </div>
      </div>

      <div className="space-y-5">
        {/* nastavenia */}
        <div className="sklo vynor divide-y divide-white/[0.08] rounded-[30px]" style={{ animationDelay: "180ms" }}>
          {polia.map((p) => (
            <PoleUI key={p.key} p={p} v={h[p.key]} nastav={(v) => nastav(p.key, v)} />
          ))}
        </div>

        {/* cena */}
        <div className="sklo vynor rounded-[30px] p-6" style={{ animationDelay: "240ms" }}>
          <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-white/45">Odhadovaná cena</p>
          <p className="mt-1 text-[clamp(1.9rem,6vw,2.4rem)] font-semibold tracking-tight">
            {eur(cena.od)} <span className="text-white/40">–</span> {eur(cena.do)}
          </p>
          <p className="text-[13px] text-white/45">bez DPH · orientačne, presnú cenu povieme po obhliadke</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {vysledok.udaje.map((u) => (
              <span key={u.label} className={`rounded-full px-3 py-1.5 text-[13px] ${u.zvyraznit ? "bg-white/[0.14] text-white" : "bg-white/[0.06] text-white/70"}`}>
                {u.label}: <b className="font-semibold">{u.hodnota}</b>
              </span>
            ))}
          </div>
        </div>

        <div className="vynor flex gap-3" style={{ animationDelay: "300ms" }}>
          <a href={`tel:${firma.telefon.replace(/\s/g, "")}`} className="sklo sklo-tlacidlo flex h-14 flex-1 items-center justify-center rounded-full text-[17px] font-semibold">
            Kontaktovať
          </a>
          <Link
            href={`/${kategoria.slug}/dopyt?sluzba=${polozka.slug}&sprava=${encodeURIComponent(sprava)}`}
            className="sklo-tlacidlo flex h-14 flex-1 items-center justify-center rounded-full bg-white text-[17px] font-semibold text-black shadow-[0_10px_30px_-10px_rgba(255,255,255,.45)]"
          >
            Zaslať dopyt
          </Link>
        </div>
      </div>
    </div>
  );
}

function PoleUI({ p, v, nastav }: { p: Pole; v: Hodnoty[string]; nastav: (v: Hodnoty[string]) => void }) {
  if (p.typ === "prepinac")
    return (
      <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
        <span>
          <span className="block text-[17px]">{p.label}</span>
          {p.popis && <span className="block text-[13px] text-white/45">{p.popis}</span>}
        </span>
        <input type="checkbox" checked={Boolean(v)} onChange={(e) => nastav(e.target.checked)} className="prepinac" />
      </label>
    );

  if (p.typ === "vyber") {
    const segment = p.moznosti.length <= 4 && p.moznosti.every((m) => kratkyLabel(m.label).length <= 14);
    return (
      <div className="px-5 py-4">
        <span className="mb-2.5 block text-[15px] text-white/60">{p.label}</span>
        {segment ? (
          <div className="flex rounded-[14px] bg-white/[0.07] p-1">
            {p.moznosti.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => nastav(m.value)}
                className={`flex-1 rounded-[11px] px-2 py-2 text-[14px] font-semibold transition ${v === m.value ? "bg-white/90 text-black shadow" : "text-white/70"}`}
              >
                {kratkyLabel(m.label)}
              </button>
            ))}
          </div>
        ) : (
          <select value={String(v)} onChange={(e) => nastav(e.target.value)} className="w-full appearance-none rounded-[14px] bg-white/[0.07] px-4 py-3 text-[16px] text-white outline-none">
            {p.moznosti.map((m) => (
              <option key={m.value} value={m.value} className="bg-neutral-900">{kratkyLabel(m.label)}</option>
            ))}
          </select>
        )}
      </div>
    );
  }

  const n = Number(v);
  const krok = (smer: number) => nastav(Math.min(p.max, Math.max(p.min, +(n + smer * p.krok).toFixed(2))));
  return (
    <div className="px-5 py-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[17px]">{p.label}</span>
        <span className="flex items-center gap-1">
          <button type="button" aria-label="Menej" onClick={() => krok(-1)} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.08] text-lg leading-none active:scale-90">−</button>
          <span className="min-w-[4.8rem] text-center text-[17px] font-semibold tabular-nums">
            {fmt(n, 2)} <span className="text-white/50">{p.jednotka}</span>
          </span>
          <button type="button" aria-label="Viac" onClick={() => krok(1)} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.08] text-lg leading-none active:scale-90">+</button>
        </span>
      </div>
      <input type="range" min={p.min} max={p.max} step={p.krok} value={n} onChange={(e) => nastav(Number(e.target.value))} className="posuvnik w-full" />
    </div>
  );
}
