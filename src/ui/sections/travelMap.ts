/** Natural Earth country map. Each country's element id is its ISO 3166-1 alpha-2 code. */
export const worldMapSrc = "/content/travel/world.svg";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
// Intl names these after China ("Hong Kong SAR China"); the plain names read better in a list.
const nameOverrides: Partial<Record<string, string>> = { HK: "Hong Kong", MO: "Macao" };

export function countryName(code: string): string {
  return nameOverrides[code] ?? regionNames.of(code) ?? code;
}

export function countryNames(codes: readonly string[]): string[] {
  return codes.map(countryName).sort((a, b) => a.localeCompare(b, "en"));
}
