import { Check } from "lucide-react";
import styles from "./care.module.css";

/**
 * Booking step indicator (Patient p.2): "Step 3 of 5 · Choose doctor & time", segment bars and labels.
 * The booking has 5 steps — the design's "Who is this for?" step is removed (spec §3.1).
 */
export default function StepProgress({ steps, current, caption }) {
  return (
    <div className={styles.steps}>
      <p className={styles.stepsTop}>
        <strong>
          Step {current + 1} of {steps.length}
        </strong>
        {caption && <span>{caption}</span>}
      </p>
      <div className={styles.stepBars} aria-hidden="true">
        {steps.map((s, i) => (
          <span key={s} className={i < current ? styles.barDone : i === current ? styles.barNow : ""} />
        ))}
      </div>
      <ol className={styles.stepLabels}>
        {steps.map((s, i) => (
          <li key={s} className={i < current ? styles.stepDone : i === current ? styles.stepNow : ""} aria-current={i === current ? "step" : undefined}>
            <span className={styles.stepCircle}>{i < current ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
