// Údaje firmy na webe. Všetko, čo treba doplniť, je označené DOPLNIŤ.
export const firma = {
  nazov: "Voščinár",
  podtitul: "Zemné a výkopové práce",
  telefon: "+421 944 755 735",
  email: "info@voscinar.sk", // DOPLNIŤ
  adresa: "Trnava · Bratislava · Senec", // DOPLNIŤ – sídlo / prevádzka
  ico: "", // DOPLNIŤ
  // stred oblasti, kde pôsobíme, a polomer v km (mapa)
  oblast: {
    nazov: "Trnava, Bratislava, Senec a okolie",
    lat: 48.2196, // Senec – približný stred oblasti
    lng: 17.4,
    polomerKm: 50, // DOPLNIŤ
    mesta: ["Trnava", "Bratislava", "Senec"],
  },
} as const;
