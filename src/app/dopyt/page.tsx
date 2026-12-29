import type { Metadata } from "next";
import { Suspense } from "react";
import { kategorie } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka } from "@/components/ui";
import { DopytFormular } from "@/components/dopyt-formular";

export const metadata: Metadata = { title: `Dopyt | ${firma.nazov}` };

/** Všeobecný dopyt z hlavnej stránky – na výber sú služby zo všetkých kategórií. */
export default function Dopyt() {
  return (
    <Stranka spat="/" nadpis="Dopyt">
      <Suspense>
        <DopytFormular kategoria={{ ...kategorie[0], slug: "", nazov: "Hlavná stránka", sluzby: kategorie.flatMap((k) => k.sluzby) }} />
      </Suspense>
    </Stranka>
  );
}
