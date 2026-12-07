import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

const COLOURS = [
  ["Navy", "--color-navy-900"], ["Navy 800", "--color-navy-800"], ["Navy 600", "--color-navy-600"], ["Navy 400", "--color-navy-400"],
  ["Violet", "--color-violet"], ["White", "--color-white"], ["Lavender", "--color-lavender"], ["Lavender 200", "--color-lavender-200"],
  ["Lavender 300", "--color-lavender-300"], ["Canvas", "--color-canvas"], ["Border", "--color-hairline"], ["Text muted", "--color-muted"],
  ["Success", "--color-success"], ["Warning", "--color-warning"], ["Danger", "--color-danger"], ["Info", "--color-info"], ["Neutral", "--color-neutral"],
];

export default function Foundations() {
  return (
    <Section id="foundations" title="Foundations" refs="Admin p.1 · spec §2">
      <Demo label="Colour — brand, tints, status" wide>
        <div className={styles.swatches}>
          {COLOURS.map(([name, v]) => (
            <span key={v} className={styles.swatch}>
              <i style={{ background: `var(${v})` }} />
              <strong>{name}</strong>
              <small>{v}</small>
            </span>
          ))}
        </div>
      </Demo>
      <Demo label="Typography">
        <p className={styles.typePage}>Page title 28/36</p>
        <p className={styles.typeSection}>Section title 18/26</p>
        <p>Body 14/20 — patients, doctors and appointments.</p>
        <p className={`${styles.typeTable} tabular`}>Table text 13/18 · APT-20481 · €1,284.50</p>
        <p className={styles.typeEyebrow}>Table header · eyebrow</p>
        <p className={styles.typeAccent}>moving forward</p>
      </Demo>
    </Section>
  );
}
