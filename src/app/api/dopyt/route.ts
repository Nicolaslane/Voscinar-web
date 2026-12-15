// Odoslanie dopytu e-mailom cez Resend (resend.com).
// Na Verceli nastav premenné: RESEND_API_KEY a DOPYT_EMAIL (kam majú chodiť dopyty).
// Kým nie sú nastavené, formulár otvorí zákazníkovi e-mail s vyplneným dopytom.

const esc = (s: unknown) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);

export async function POST(req: Request) {
  const kluc = process.env.RESEND_API_KEY, kam = process.env.DOPYT_EMAIL;
  if (!kluc || !kam) return Response.json({ ok: false, dovod: "nenastavene" }, { status: 503 });

  const d = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!d?.meno || !d?.telefon) return Response.json({ ok: false }, { status: 400 });

  const riadky: [string, string | undefined][] = [
    ["Kategória", d.kategoria], ["Služba", d.sluzba], ["Meno", d.meno], ["Telefón", d.telefon], ["E-mail", d.email], ["Miesto", d.miesto],
  ];
  const html = `<table>${riadky.filter(([, v]) => v).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("")}</table><p style="white-space:pre-wrap">${esc(d.sprava)}</p>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${kluc}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.DOPYT_OD ?? "Web Voščinár <onboarding@resend.dev>",
      to: [kam],
      reply_to: d.email || undefined,
      subject: `Dopyt – ${String(d.sluzba ?? "").slice(0, 80)} – ${String(d.meno).slice(0, 60)}`,
      html,
    }),
  });
  return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
}
