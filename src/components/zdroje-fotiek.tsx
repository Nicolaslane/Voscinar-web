import { zdrojeFotiek } from "@/config/fotky-zdroje";

/** Autori a licencie cudzích fotiek (Wikimedia Commons) – pri CC BY sa uviesť musia. */
export function ZdrojeFotiek({ fotky }: { fotky: string[] }) {
  const kredity = fotky.filter((f) => zdrojeFotiek[f]);
  if (!kredity.length) return null;
  return (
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
  );
}
