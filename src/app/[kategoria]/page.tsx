import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Oddelovac, Riadok, Stranka, ikony } from "@/components/ui";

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
    <Stranka spat="/" nadpis={firma.nazov}>
      <div className="sklo vynor overflow-hidden rounded-[34px] p-3" style={{ animationDelay: "80ms" }}>
        <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={k.foto} alt={k.nazov} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5">
            <h2 className="text-[clamp(1.6rem,5vw,2.2rem)] font-semibold leading-tight tracking-tight">{k.nazov}</h2>
          </div>
        </div>
      </div>

      <nav className="sklo vynor mt-5 rounded-[30px] p-2" style={{ animationDelay: "200ms" }}>
        <Riadok href={`/${k.slug}/dopyt`} ikona={ikony.dopyt} nazov="Kontaktovať kvôli dopytu" />
        <Oddelovac />
        <Riadok href={`/${k.slug}/sluzby`} ikona={ikony.sluzby} nazov="Prehľad služieb" />
        <Oddelovac />
        <Riadok href={`/${k.slug}/konfigurator`} ikona={ikony.konfigurator} nazov="Konfigurátor" />
      </nav>

      <a href={`tel:${tel}`} className="group sklo vynor sklo-tlacidlo mt-5 flex items-center gap-4 rounded-[30px] p-2 pr-5" style={{ animationDelay: "300ms" }}>
        <span className="flex flex-1 items-center gap-4 px-3 py-4">
          {ikony.telefon}
          <span className="text-[17px] font-semibold leading-tight">Zavolať</span>
        </span>
      </a>
    </Stranka>
  );
}
