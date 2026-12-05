import { Note, SectionHeader } from "./parts";
import { countryNames, worldMapSrc } from "./travelMap";
import styles from "./sections.module.css";
import travelStyles from "./TravelSection.module.css";

export function TravelSection({ countries }: { countries: readonly string[] }) {
  return (
    <article className={styles.section}>
      <SectionHeader title="Travel" />
      <svg
        className={travelStyles.map}
        viewBox="-6 -6 372 192"
        role="img"
        aria-label={countries.length > 0 ? "World map with the countries listed below painted in" : "World map"}
      >
        <path
          className={travelStyles.grid}
          d="M0 30H360 M0 60H360 M0 90H360 M0 120H360 M0 150H360
             M30 0V180 M60 0V180 M90 0V180 M120 0V180 M150 0V180 M180 0V180
             M210 0V180 M240 0V180 M270 0V180 M300 0V180 M330 0V180"
        />
        <image href={worldMapSrc} width="360" height="180" />
        {/* Same-file <use> paints a country without shipping its outline in HTML or JS. */}
        {countries.map((code) => <use key={code} href={`${worldMapSrc}#${code}`} className={travelStyles.visited} />)}
      </svg>
      {countries.length === 0 ? (
        <Note>The travel map is coming soon.</Note>
      ) : (
        <section aria-labelledby="countries-visited">
          <h2 id="countries-visited" className={styles.entryTitle}>
            Countries visited <span className={styles.meta}>· {countries.length}</span>
          </h2>
          <ul className={travelStyles.countries}>
            {countryNames(countries).map((name) => <li key={name}>{name}</li>)}
          </ul>
        </section>
      )}
    </article>
  );
}
