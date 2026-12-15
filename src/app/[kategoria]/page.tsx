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
            <p className="mt-1 text-[15px] text-white/75">{k.kratko}</p>
          </div>
        </div>
      </div>

      <nav className="sklo vynor mt-5 rounded-[30px] p-2" style={{ animationDelay: "200ms" }}>
        <Riadok href={`/${k.slug}/dopyt`} ikona={ikony.dopyt} nazov="Kontaktovať kvôli dopytu" popis="Napíš nám, čo potrebuješ – ozveme sa" />
        <Oddelovac />
        <Riadok href={`/${k.slug}/sluzby`} ikona={ikony.sluzby} nazov="Prehľad služieb" popis={k.sluzby.map((s) => s.nazov).slice(0, 3).join(", ")} />
        <Oddelovac />
        <Riadok href={`/${k.slug}/konfigurator`} ikona={ikony.konfigurator} nazov="Konfigurátor" popis="Pozri si to v 3D a zisti odhad ceny" />
      </nav>

      <a href={`tel:${tel}`} className="sklo vynor sklo-tlacidlo mt-5 flex items-center gap-4 rounded-[30px] p-2 pr-5" style={{ animationDelay: "300ms" }}>
        <span className="flex flex-1 items-center gap-4 px-3 py-3">
          {ikony.telefon}
          <span>
            <span className="block text-[17px] font-semibold leading-tight">Zavolať</span>
            <span className="block text-[14px] text-white/55">{firma.telefon}</span>
          </span>
        </span>
      </a>
    </Stranka>
  );
}
