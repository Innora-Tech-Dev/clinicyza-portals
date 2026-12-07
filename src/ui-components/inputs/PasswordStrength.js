import Icon from "@/ui-components/icons/Icon";
import styles from "./inputs.module.css";

/** Password rules per portal — same as the API (patients 8+, doctors & admins 12+). */
export const passwordRules = (role) => [
  { key: "length", label: `At least ${role === "patient" ? 8 : 12} characters`, test: (v) => v.length >= (role === "patient" ? 8 : 12) },
  { key: "letter", label: "A letter", test: (v) => /[A-Za-z]/.test(v) },
  { key: "number", label: "A number", test: (v) => /\d/.test(v) },
  { key: "symbol", label: "A symbol", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const LEVELS = ["Too weak", "Weak", "Fair", "Strong", "Very strong"];

export function passwordScore(value = "", role = "patient") {
  const passed = passwordRules(role).filter((r) => r.test(value)).length;
  const bonus = value.length >= (role === "patient" ? 12 : 16) ? 1 : 0;
  return Math.min(4, Math.max(0, passed - 1 + bonus));
}

/**
 * Strength meter + rule checklist (Patient p.4 "Strong · add a symbol…", Doctor p.6 "✓ At least 12 characters").
 */
export default function PasswordStrength({ value = "", role = "patient", showRules = true }) {
  const rules = passwordRules(role);
  const score = value ? passwordScore(value, role) : -1;
  const missing = rules.filter((r) => !r.test(value));
  return (
    <div className={styles.strength} aria-live="polite">
      <div className={styles.strengthBars} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < score ? styles[`strength_${score}`] : ""} />
        ))}
      </div>
      {value && (
        <p className={`${styles.strengthLabel} ${styles[`strengthText_${score}`]}`}>
          {LEVELS[score]}
          {missing.length > 0 && ` · add ${missing.map((m) => m.label.toLowerCase()).join(", ")}`}
        </p>
      )}
      {showRules && (
        <ul className={styles.ruleList}>
          {rules.map((r) => {
            const ok = r.test(value);
            return (
              <li key={r.key} className={ok ? styles.ruleOk : ""}>
                <Icon name={ok ? "check" : "circleDot"} size={14} strokeWidth={2.2} />
                {r.label}
                <span className="sr-only">{ok ? " — done" : " — missing"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
