import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kategorie, najdiKategoriu } from "@/config/kategorie";
import { firma } from "@/config/firma";
import { Stranka, Tlacidlo } from "@/components/ui";
import { zdrojeFotiek } from "@/config/fotky-zdroje";

export const dynamicParams = false;
export const generateStaticParams = () => kategorie.flatMap((k) => k.sluzby.map((s) => ({ kategoria: k.slug, sluzba: s.slug })));

async function najdi(params: PageProps<"/[kategoria]/sluzby/[sluzba]">["params"]) {
  const p = await params;
  const k = najdiKategoriu(p.kategoria);
  const s = k?.sluzby.find((x) => x.slug === p.sluzba);
  return { k, s };
}

export async function generateMetadata({ params }: PageProps<"/[kategoria]/sluzby/[sluzba]">): Promise<Metadata> {
  const { s } = await najdi(params);
  return { title: s ? `${s.nazov} | ${firma.nazov}` : firma.nazov, description: s?.popis[0] };
}

export default async function Sluzba({ params }: PageProps<"/[kategoria]/sluzby/[sluzba]">) {
  const { k, s } = await najdi(params);
  if (!k || !s) notFound();
  const [hlavna, ...dalsie] = s.fotky;
  const kredity = s.fotky.filter((f) => zdrojeFotiek[f]);

  return (
    <Stranka spat={`/${k.slug}/sluzby`} nadpis={k.nazov}>
      <div className="sklo vynor overflow-hidden rounded-[34px] p-3" style={{ animationDelay: "80ms" }}>
        <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hlavna ?? k.foto} alt={s.nazov} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5">
            <h2 className="text-[clamp(1.6rem,5vw,2.2rem)] font-semibold leading-tight tracking-tight">{s.nazov}</h2>
          </div>
        </div>
      </div>

      <div className="vynor mt-5 flex gap-3" style={{ animationDelay: "180ms" }}>
        <Tlacidlo href={`/${k.slug}/dopyt?sluzba=${s.slug}`}>Kontaktovať</Tlacidlo>
        {s.konfig && (
          <Tlacidlo href={`/${k.slug}/konfigurator?sluzba=${s.slug}`} hlavne>
            Konfigurovať
          </Tlacidlo>
        )}
      </div>

      <section className="sklo vynor mt-5 space-y-3 rounded-[30px] p-6 text-[16px] leading-relaxed text-white/75" style={{ animationDelay: "260ms" }}>
        {s.popis.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      {dalsie.length > 0 && (
        <section className="vynor mt-5 grid grid-cols-2 gap-3" style={{ animationDelay: "340ms" }}>
          {dalsie.map((f) => (
            <div key={f} className="sklo rounded-[26px] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f} alt={s.nazov} className="aspect-square w-full rounded-[20px] object-cover" />
            </div>
          ))}
        </section>
      )}

      {kredity.length > 0 && (
        <p className="mt-6 px-2 text-[11px] leading-relaxed text-white/35">
          Ilustračné foto (Wikimedia Commons):{" "}
          {kredity.map((f, i) => {
            const z = zdrojeFotiek[f];
            return (
              <span key={f}>
                {i > 0 && " · "}
                <a href={z.zdroj} target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 hover:text-white/60">
                  {z.autor}
                </a>
                {", "}
                {z.licenciaUrl ? (
                  <a href={z.licenciaUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 hover:text-white/60">
                    {z.licencia}
                  </a>
                ) : (
                  z.licencia
                )}
              </span>
            );
          })}
          . Fotky boli orezané a zmenšené.
        </p>
      )}
    </Stranka>
  );
}
