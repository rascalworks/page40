export interface City {
  name: string;
  short: string;
  lat: number;
  lon: number;
}

/** Major UK cities shown on the weather pages (P400-P408), in page order. */
export const CITIES: City[] = [
  { name: "London", short: "LON", lat: 51.5072, lon: -0.1276 },
  { name: "Manchester", short: "MAN", lat: 53.4808, lon: -2.2426 },
  { name: "Cardiff", short: "CDF", lat: 51.4816, lon: -3.1791 },
  { name: "Edinburgh", short: "EDI", lat: 55.9533, lon: -3.1883 },
  { name: "Belfast", short: "BEL", lat: 54.5973, lon: -5.9301 },
  { name: "Birmingham", short: "BHM", lat: 52.4862, lon: -1.8904 },
];
