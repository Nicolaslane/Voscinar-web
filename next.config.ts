import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["three"],
  // samostatný projekt – nemiešať s aplikáciou Jarvis v nadradenom priečinku
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  // zrušené služby – staré odkazy idú na prehľad výkopov
  redirects: async () =>
    ["odvoz-zeminy", "dovoz-materialu"].flatMap((s) => [
      { source: `/vykopy/sluzby/${s}`, destination: "/vykopy/sluzby", permanent: false },
      { source: `/sluzby/${s}`, destination: "/vykopy/sluzby", permanent: false },
    ]).concat({ source: "/kanalizacie/sluzby/vodohospodarske-prace", destination: "/kanalizacie/sluzby", permanent: false }),
};

export default nextConfig;
