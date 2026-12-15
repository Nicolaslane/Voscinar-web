import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka } from "@/components/ui";
import { KonfiguratorJednoduchy } from "@/components/konfigurator-jednoduchy";

export const dynamicParams = false;
export const generateStaticParams = () => kategorie.map((k) => ({ kategoria: k.slug }));

export async function generateMetadata({ params }: PageProps<"/[kategoria]/konfigurator">): Promise<Metadata> {
  const k = najdiKategoriu((await params).kategoria);
  return { title: k ? `Konfigurátor – ${k.nazov} | ${firma.nazov}` : firma.nazov };
}

export default async function Konfigurator({ params }: PageProps<"/[kategoria]/konfigurator">) {
  const k = najdiKategoriu((await params).kategoria);
  if (!k) notFound();
  return (
    <Stranka spat={`/${k.slug}`} nadpis="Konfigurátor" siroka>
      <Suspense>
        <KonfiguratorJednoduchy kategoria={k} />
      </Suspense>
    </Stranka>
  );
}
