"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import palette from "../../../art/palette/palette.json";
import { bakeHeightField, type HeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { waterfallSlope } from "../terrain/river";
import styles from "./HeightMapPreview.module.css";

const { snowLine, crags } = islandDef.peak;
const treeLine = snowLine - 8;
const bands = [
  { min: snowLine, label: `${snowLine} m and up (snow line)`, color: palette.snow[2] },
  { min: treeLine, label: `${treeLine}–${snowLine} m`, color: palette.rock[3] },
  { min: crags.from, label: `${crags.from}–${treeLine} m`, color: palette.rock[2] },
  { min: 15, label: `15–${crags.from} m`, color: palette.pine[2] },
  { min: 8, label: "8–15 m", color: palette.grass[1] },
  { min: 2.5, label: "2.5–8 m", color: palette.grass[2] },
  { min: 0, label: "0–2.5 m", color: palette.sand[2] },
  { min: -3, label: "−3–0 m", color: palette.water[3] },
  { min: -8, label: "−8 to −3 m", color: palette.water[2] },
  { min: -Infinity, label: "Below −8 m", color: palette.water[1] },
].map((band) => ({ ...band, rgb: Number.parseInt(band.color.slice(1), 16) }));

const trailColor = palette.mustard[3];
const riverColor = palette.water[2];
const landmarks = [
  { label: "Summit", center: islandDef.peak.center },
  ...islandDef.flattenZones,
  { label: "Beach arrival", center: islandDef.beach.arrival },
  ...islandDef.rivers.flatMap(({ points }) => points.flatMap(({ at: [x, z], surface }, index) => {
    const next = points[index + 1];
    const fall = next && (surface - next.surface) / Math.hypot(next.at[0] - x, next.at[1] - z);
    // Label the foot of each waterfall.
    return fall && fall > waterfallSlope ? [{ label: "Waterfall", center: next.at }] : [];
  })),
];

function drawMap(context: CanvasRenderingContext2D, { min, size, spacing, samples }: HeightField) {
  const image = context.createImageData(size, size);
  for (let index = 0; index < samples.length; index++) {
    const rgb = (bands.find((band) => samples[index] >= band.min) ?? bands[bands.length - 1]).rgb;
    const offset = index * 4;
    image.data[offset] = rgb >> 16;
    image.data[offset + 1] = (rgb >> 8) & 255;
    image.data[offset + 2] = rgb & 255;
    image.data[offset + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = riverColor;
  for (const river of islandDef.rivers) {
    // Draw each reach at its own bed width, from source to mouth.
    for (const [index, { at: [x, z], width }] of river.points.slice(1).entries()) {
      const [startX, startZ] = river.points[index].at;
      context.beginPath();
      context.moveTo((startX - min) / spacing + 0.5, (startZ - min) / spacing + 0.5);
      context.lineTo((x - min) / spacing + 0.5, (z - min) / spacing + 0.5);
      context.lineWidth = width / spacing;
      context.stroke();
    }
  }
  context.strokeStyle = trailColor;
  for (const path of islandDef.paths) {
    context.beginPath();
    for (const [x, z] of path.points) {
      context.lineTo((x - min) / spacing + 0.5, (z - min) / spacing + 0.5);
    }
    context.lineWidth = path.width / spacing;
    context.stroke();
  }
}

export function HeightMapPreview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useMemo(() => bakeHeightField(islandDef), []);
  const { min, size, spacing } = field;
  const span = (size - 1) * spacing;

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    drawMap(context, field);
    window.__mwReady = true;
    return () => { window.__mwReady = false; };
  }, [field]);

  return (
    <section className={styles.preview} aria-labelledby="heightmap-heading" style={{ "--heightmap-sample-width": `${size}px` } as CSSProperties}>
      <header className={styles.heading}>
        <h1 id="heightmap-heading">Island heightmap</h1>
        <p>{span} × {span} m · {spacing} m grid</p>
        <p>0 WebGL draws · 0 triangles</p>
      </header>
      <div className={styles.map}>
        <canvas
          ref={canvas}
          width={size}
          height={size}
          role="img"
          aria-label="North-up island elevation map with a northwest summit, steep shores and a southern beach. A river runs from below the summit over a waterfall to the west end of the beach. Paths connect the beach, cabin, campsite and east headland."
        />
        <span className={styles.north} aria-label="North is up">N ↑</span>
        {landmarks.map(({ label, center: [x, z] }) => (
          <span key={label} className={styles.landmark} style={{
            left: `${((x - min) / spacing + 0.5) / size * 100}%`,
            top: `${((z - min) / spacing + 0.5) / size * 100}%`,
          }}>
            {label}
          </span>
        ))}
      </div>
      <div className={styles.legend}>
        <h2>Elevation</h2>
        <ul>
          {bands.map(({ label, color }) => (
            <li key={label}><span style={{ backgroundColor: color }} />{label}</li>
          ))}
          <li><span style={{ backgroundColor: riverColor }} />River</li>
          <li><span style={{ backgroundColor: trailColor }} />Trail</li>
        </ul>
      </div>
    </section>
  );
}
