"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { firma } from "@/config/firma";
import type { Kategoria } from "@/config/kategorie";

const pole = "w-full bg-transparent px-5 py-4 text-[17px] text-white placeholder:text-white/35 outline-none";

export function DopytFormular({ kategoria }: { kategoria: Kategoria }) {
  const q = useSearchParams();
  const [stav, setStav] = useState<"" | "posiela" | "hotovo" | "mail">("");
  const predvolenaSluzba = kategoria.sluzby.some((s) => s.slug === q.get("sluzba")) ? q.get("sluzba")! : "";

  async function odoslat(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const sluzba = kategoria.sluzby.find((s) => s.slug === d.sluzba)?.nazov ?? "Neviem / iné";
    const data = { ...d, kategoria: kategoria.nazov, sluzba };
    setStav("posiela");
    try {
      const r = await fetch("/api/dopyt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (r.ok) return setStav("hotovo");
    } catch {}
    // náhradné riešenie, kým nie je nastavené posielanie e-mailov: otvorí sa e-mail s vyplneným dopytom
    const telo = [
      `Kategória: ${data.kategoria}`,
      `Služba: ${sluzba}`,
      `Meno: ${d.meno}`,
      `Telefón: ${d.telefon}`,
      d.email && `E-mail: ${d.email}`,
      d.miesto && `Miesto: ${d.miesto}`,
      "",
      d.sprava,
    ].filter((x) => x !== undefined && x !== "").join("\n");
    location.href = `mailto:${firma.email}?subject=${encodeURIComponent(`Dopyt – ${sluzba}`)}&body=${encodeURIComponent(telo)}`;
    setStav("mail");
  }

  if (stav === "hotovo")
    return (
      <div className="sklo vynor rounded-[30px] p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#2fb84a]">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </div>
        <h2 className="text-2xl font-semibold">Dopyt odoslaný</h2>
        <p className="mt-2 text-white/60">Ďakujeme, ozveme sa čo najskôr.</p>
        <Link href={`/${kategoria.slug}`} className="sklo sklo-tlacidlo mt-6 inline-flex h-12 items-center rounded-full px-6 font-semibold">Späť</Link>
      </div>
    );

  return (
    <form onSubmit={odoslat} className="vynor" style={{ animationDelay: "100ms" }}>
      <p className="mb-3 px-4 text-[13px] font-medium uppercase tracking-[0.12em] text-white/40">Kontakt</p>
      <div className="sklo divide-y divide-white/[0.08] rounded-[26px]">
        <input name="meno" required autoComplete="name" placeholder="Meno a priezvisko" className={pole} />
        <input name="telefon" required type="tel" autoComplete="tel" placeholder="Telefón" className={pole} />
        <input name="email" type="email" autoComplete="email" placeholder="E-mail (nepovinné)" className={pole} />
        <input name="miesto" placeholder="Obec / miesto stavby" className={pole} />
      </div>

      <p className="mb-3 mt-7 px-4 text-[13px] font-medium uppercase tracking-[0.12em] text-white/40">Čo potrebuješ</p>
      <div className="sklo divide-y divide-white/[0.08] rounded-[26px]">
        <label className="flex items-center justify-between gap-3 pr-4">
          <span className="sr-only">Služba</span>
          <select name="sluzba" defaultValue={predvolenaSluzba} className={`${pole} appearance-none`}>
            <option value="" className="bg-neutral-900">Neviem / iné</option>
            {kategoria.sluzby.map((s) => (
              <option key={s.slug} value={s.slug} className="bg-neutral-900">{s.nazov}</option>
            ))}
          </select>
          <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-white/40"><path d="m1 1.5 5 5 5-5" /></svg>
        </label>
        <textarea name="sprava" rows={6} defaultValue={q.get("sprava") ?? ""} placeholder="Popíš, čo treba urobiť – rozmery, termín, prístup na pozemok…" className={`${pole} resize-none leading-snug`} />
      </div>

      <button disabled={stav === "posiela"} className="sklo-tlacidlo mt-7 h-14 w-full rounded-full bg-white text-[17px] font-semibold text-black shadow-[0_10px_30px_-10px_rgba(255,255,255,.45)] disabled:opacity-60">
        {stav === "posiela" ? "Odosielam…" : "Odoslať dopyt"}
      </button>
      {stav === "mail" && <p className="mt-3 text-center text-sm text-white/50">Otvoril sa e-mail s vyplneným dopytom – stačí ho odoslať.</p>}
      <a href={`tel:${firma.telefon.replace(/\s/g, "")}`} className="mt-4 block text-center text-[15px] text-white/60">
        alebo zavolaj <span className="font-semibold text-white">{firma.telefon}</span>
      </a>
    </form>
  );
}
