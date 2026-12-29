// Údaje firmy na webe. Všetko, čo treba doplniť, je označené DOPLNIŤ.
export const firma = {
  nazov: "Voščinár",
  podtitul: "Zemné a výkopové práce",
  telefon: "+421 944 755 735",
  telefonMiestny: "0944 755 735",
  hodiny: ["Po – Pi: 7:00 – 18:00", "Sobota: podľa dohody"],
  instagram: "voscinar_excavation",
  email: "voscinarpozemneprace@gmail.com", // dočasný – neskôr sa zmení (stačí tu)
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
