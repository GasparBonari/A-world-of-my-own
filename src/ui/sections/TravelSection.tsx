import Image from "next/image";
import { shown, type TravelEntry } from "../../content/types";
import { Note, SectionHeader } from "./parts";
import { projectTravelPin } from "./travelMap";
import styles from "./sections.module.css";
import travelStyles from "./TravelSection.module.css";

export function TravelSection({ trips }: { trips: readonly TravelEntry[] }) {
  return (
    <article className={styles.section}>
      <SectionHeader title="Travel" />
      <svg
        className={travelStyles.map}
        viewBox="-8 -14 376 202"
        role="img"
        aria-label={trips.length > 0 ? "World map with numbered pins for the places listed below" : "World map"}
      >
        <path
          className={travelStyles.grid}
          d="M0 30H360 M0 60H360 M0 90H360 M0 120H360 M0 150H360
             M30 0V180 M60 0V180 M90 0V180 M120 0V180 M150 0V180 M180 0V180
             M210 0V180 M240 0V180 M270 0V180 M300 0V180 M330 0V180"
        />
        <image href="/content/travel/world.svg" width="360" height="180" />
        {trips.map(({ id, coordinates }, index) => {
          const { x, y } = projectTravelPin(coordinates);
          return (
            <g key={id} transform={`translate(${x} ${y})`} className={travelStyles.pin}>
              <path d="M0 0 -4.5 -4.5 V-11 H4.5 V-4.5 Z" />
              <text y="-5.5" textAnchor="middle">{index + 1}</text>
            </g>
          );
        })}
      </svg>
      {trips.length === 0 ? (
        <Note>Travel entries are coming soon.</Note>
      ) : (
        <ol className={travelStyles.entries} aria-label="Places visited">
          {trips.map(({ id, place, country, year, note, photo }) => (
            <li key={id}>
              <h2 className={styles.entryTitle}>{place}</h2>
              <p className={styles.meta}>{country} · <time dateTime={year}>{year}</time></p>
              {shown(note) && <p>{note}</p>}
              {photo && (
                <figure className={styles.figure}>
                  <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
                </figure>
              )}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
