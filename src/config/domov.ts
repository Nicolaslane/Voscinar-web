// Obsah hlavnej stránky. Fotky daj do public/foto, video do public/video
// a sem napíš cestu, napr. foto: "/foto/vykop.jpg", video: "/video/ukazka.mp4".
export const karty: { nadpis: string; text: string; foto?: string }[] = [
  { nadpis: "Stavebné práce", text: "Oporné múry, ukladanie blokov a štrkové lôžka.", foto: "/foto/praca-1.webp" }, // DOPLNIŤ text
  { nadpis: "Naša technika", text: "Pásové rýpadlá na výkopy aj v stiesnených priestoroch.", foto: "/foto/praca-2.webp" }, // DOPLNIŤ text
  { nadpis: "Výkopy a kanalizácia", text: "Ryhy pre prípojky, kanalizáciu a revízne šachty.", foto: "/foto/praca-3.webp" }, // DOPLNIŤ text
];

export const video: { src?: string; poster?: string; nadpis?: string } = {
  // src: "/video/ukazka.mp4", // DOPLNIŤ
};
