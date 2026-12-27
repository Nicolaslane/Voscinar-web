import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka } from "@/components/ui";
import { Bubliny } from "@/components/bubliny";

export const dynamicParams = false;
export const generateStaticParams = () => kategorie.map((k) => ({ kategoria: k.slug }));

export async function generateMetadata({ params }: PageProps<"/[kategoria]/sluzby">): Promise<Metadata> {
  const k = najdiKategoriu((await params).kategoria);
  return { title: k ? `Služby – ${k.nazov} | ${firma.nazov}` : firma.nazov };
}

export default async function Sluzby({ params }: PageProps<"/[kategoria]/sluzby">) {
  const k = najdiKategoriu((await params).kategoria);
  if (!k) notFound();
  return (
    <Stranka spat={`/${k.slug}`} nadpis={k.nazov} siroka>
      <p className="vynor mb-3 px-4 text-[13px] font-medium uppercase tracking-[0.12em] text-white/40">Prehľad služieb</p>
      <Bubliny
        id="sluzby"
        karty={k.sluzby.map((s) => ({ nadpis: s.nazov, text: s.kratko, foto: s.fotky[0], href: `/${k.slug}/sluzby/${s.slug}` }))}
      />
    </Stranka>
  );
}
