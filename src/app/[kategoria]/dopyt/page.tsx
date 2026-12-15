import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka } from "@/components/ui";
import { DopytFormular } from "@/components/dopyt-formular";

export const dynamicParams = false;
export const generateStaticParams = () => kategorie.map((k) => ({ kategoria: k.slug }));

export async function generateMetadata({ params }: PageProps<"/[kategoria]/dopyt">): Promise<Metadata> {
  const k = najdiKategoriu((await params).kategoria);
  return { title: k ? `Dopyt – ${k.nazov} | ${firma.nazov}` : firma.nazov };
}

export default async function Dopyt({ params }: PageProps<"/[kategoria]/dopyt">) {
  const k = najdiKategoriu((await params).kategoria);
  if (!k) notFound();
  return (
    <Stranka spat={`/${k.slug}`} nadpis="Dopyt">
      <Suspense>
        <DopytFormular kategoria={k} />
      </Suspense>
    </Stranka>
  );
}
