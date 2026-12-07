import styles from "./dataDisplay.module.css";

export const initialsOf = (name = "") =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

const TINTS = ["lavender", "peach", "mint", "sky"];
const tintFor = (name = "") => TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

/** Initials avatar with an optional online dot. size: sm 32 · md 40 · lg 56 */
export function Avatar({ name, size = "md", online, className = "" }) {
  return (
    <span className={`${styles.avatar} ${styles[`avatar_${size}`]} ${styles[`tint_${tintFor(name)}`]} ${className}`} aria-hidden="true">
      {initialsOf(name)}
      {online != null && <span className={`${styles.presence} ${online ? styles.presenceOn : ""}`} />}
    </span>
  );
}

/** Avatar + name + subtitle (Admin p.1 "Dr. Marco Bellini · General practice · Milan"). */
export default function AvatarNameCell({ name, subtitle, online, size = "md", href }) {
  const Name = href ? "a" : "span";
  return (
    <span className={styles.nameCell}>
      <Avatar name={name} size={size} online={online} />
      <span className={styles.nameText}>
        <Name className={styles.name} {...(href && { href })}>
          {name}
        </Name>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </span>
    </span>
  );
}

/** Overlapping avatars for a pair or a group ("MB LC"). */
export function AvatarStack({ names, size = "sm", max = 3 }) {
  const shown = names.slice(0, max);
  return (
    <span className={styles.stack} aria-label={names.join(", ")}>
      {shown.map((n) => (
        <Avatar key={n} name={n} size={size} className={styles.stackItem} />
      ))}
      {names.length > max && <span className={`${styles.avatar} ${styles[`avatar_${size}`]} ${styles.stackMore}`}>+{names.length - max}</span>}
    </span>
  );
}
