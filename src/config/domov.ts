// Obsah hlavnej stránky. Fotky daj do public/foto, video do public/video
// a sem napíš cestu, napr. foto: "/foto/vykop.jpg", video: "/video/ukazka.mp4".
export const karty: { nadpis: string; text: string; foto?: string }[] = [
  { nadpis: "Nadpis 1", text: "Sem príde krátky text ku fotke." }, // DOPLNIŤ
  { nadpis: "Nadpis 2", text: "Sem príde krátky text ku fotke." }, // DOPLNIŤ
  { nadpis: "Nadpis 3", text: "Sem príde krátky text ku fotke." }, // DOPLNIŤ
];

export const video: { src?: string; poster?: string; nadpis?: string } = {
  // src: "/video/ukazka.mp4", // DOPLNIŤ
};
