// Obsah hlavnej stránky. Fotky daj do public/foto, video do public/video
// a sem napíš cestu, napr. foto: "/foto/vykop.jpg", video: "/video/ukazka.mp4".
export const karty: { nadpis: string; text: string; foto?: string; href?: string }[] = [
  { nadpis: "Oporné múry", text: "Ukladanie betónových blokov, štrkové lôžka a geomreže.", foto: "/foto/praca-1.webp", href: "/oporne-mury" }, // DOPLNIŤ text
  { nadpis: "Výkopy a terénne úpravy", text: "Jamy, základy a úprava terénu – aj v stiesnených priestoroch.", foto: "/foto/praca-2.webp", href: "/vykopy" }, // DOPLNIŤ text
  { nadpis: "Kanalizácie a vodohospodárstvo", text: "Ryhy pre prípojky, kanalizáciu, vodovod a revízne šachty.", foto: "/foto/praca-3.webp", href: "/kanalizacie" }, // DOPLNIŤ text
];

export const video: { src?: string; poster?: string; nadpis?: string } = {
  src: "/video/ukazka.mp4",
  poster: "/video/ukazka.jpg",
};
