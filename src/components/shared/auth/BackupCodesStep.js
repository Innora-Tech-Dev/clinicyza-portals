"use client";

import { useState } from "react";
import { Checkbox } from "antd";
import { SITE } from "@/constants/constants";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import styles from "./authForm.module.css";

/** Shown once after setting up 2FA: ten one-time backup codes to save. */
export default function BackupCodesStep({ codes, email, onContinue }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = `${SITE.name} backup codes for ${email}\nEach code works once.\n\n${codes.join("\n")}\n`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "clinicyza-backup-codes.txt" });
    a.click();
    URL.revokeObjectURL(url);
    setSaved(true);
  };

  return (
    <div className={styles.form}>
      <span className={`${styles.stepIcon} ${styles.stepIconSuccess}`}>
        <Icon name="check" size={24} strokeWidth={2.4} />
      </span>
      <h1 className={styles.title}>
        Two-step verification <span className={styles.accent}>is on</span>
      </h1>
      <p className={styles.subtitle}>
        Save these backup codes somewhere safe. If you lose your phone, each one lets you sign in once. They won&apos;t be shown again.
      </p>
      <ul className={styles.backupGrid} aria-label="Backup codes">
        {codes.map((c) => (
          <li key={c} className="tabular">{c}</li>
        ))}
      </ul>
      <div className={styles.row}>
        <Button
          variant="secondary"
          size="sm"
          iconLeft="copy"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setSaved(true);
          }}
        >
          {copied ? "Copied" : "Copy codes"}
        </Button>
        <Button variant="secondary" size="sm" iconLeft="download" onClick={download}>
          Download .txt
        </Button>
      </div>
      <div className={styles.spaced}>
        <Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)}>
          I&apos;ve saved my backup codes
        </Checkbox>
      </div>
      <Button block size="lg" icon="arrow" disabled={!saved} onClick={onContinue}>
        Continue
      </Button>
    </div>
  );
}
