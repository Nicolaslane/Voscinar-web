import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka, ikony } from "@/components/ui";
import { KartaSluzby } from "@/components/galeria";
import { ZdrojeFotiek } from "@/components/zdroje-fotiek";

export const dynamicParams = false;
export const generateStaticParams = () => kategorie.map((k) => ({ kategoria: k.slug }));

export async function generateMetadata({ params }: PageProps<"/[kategoria]">): Promise<Metadata> {
  const k = najdiKategoriu((await params).kategoria);
  return { title: k ? `${k.nazov} | ${firma.nazov}` : firma.nazov, description: k?.kratko };
}

export default async function Kategoria({ params }: PageProps<"/[kategoria]">) {
  const k = najdiKategoriu((await params).kategoria);
  if (!k) notFound();
  const tel = firma.telefon.replace(/\s/g, "");

  return (
    <Stranka spat="/" siroka>
      <div className="mx-auto max-w-4xl">
      <h1 className="vynor mb-5 text-balance text-center text-[clamp(1.6rem,6.4vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.03em] sm:mb-8">{k.nazov}</h1>

      <div className="space-y-4 sm:space-y-5">
        {k.sluzby.map((s, i) => (
          <KartaSluzby key={s.slug} kategoria={k.slug} sluzba={s} oneskorenie={80 + i * 80} />
        ))}
      </div>

      <a href={`tel:${tel}`} className="group sklo vynor sklo-tlacidlo mt-5 flex items-center gap-4 rounded-[30px] p-2 pr-5" style={{ animationDelay: "300ms" }}>
        <span className="flex flex-1 items-center gap-4 px-3 py-4">
          {ikony.telefon}
          <span className="text-[17px] font-semibold leading-tight">Zavolať</span>
        </span>
      </a>
      <ZdrojeFotiek fotky={k.sluzby.flatMap((s) => s.fotky)} />
      </div>
    </Stranka>
  );
}
