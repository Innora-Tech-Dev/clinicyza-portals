"use client";

import { useState } from "react";
import { Checkbox } from "antd";
import { twoFactorVerify } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import CodeInput from "@/ui-components/inputs/CodeInput";
import Icon from "@/ui-components/icons/Icon";
import { BackLink } from "./AuthStatusPanels";
import styles from "./authForm.module.css";

/**
 * "Enter your 6-digit code" (Admin p.6, Doctor p.6 A) — authenticator code or a backup code,
 * with "Trust this device for 30 days".
 * onResult(data) receives the API's data; onError(error) handles lockout / expiry.
 */
export default function TwoFactorStep({ portal, challenge, defaultRemember = false, onResult, onError, onBack }) {
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [remember, setRemember] = useState(defaultRemember);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (value = code) => {
    if (!useBackup && value.length !== 6) return setError("Enter the 6-digit code from your authenticator app.");
    setSubmitting(true);
    setError(null);
    try {
      const res = await twoFactorVerify(portal.key, {
        challengeToken: challenge.challengeToken,
        ...(useBackup ? { backupCode: backup } : { code: value }),
        rememberDevice: remember,
      });
      onResult(res.data);
    } catch (err) {
      setSubmitting(false);
      if (err.code === "INVALID_CODE") {
        const left = err.details?.attemptsLeft;
        setError(`${err.message}${left != null ? ` ${left} attempt${left === 1 ? "" : "s"} left.` : ""}`);
        setCode("");
      } else onError(err);
    }
  };

  return (
    <div className={styles.form}>
      <BackLink onClick={onBack}>Back to sign in</BackLink>
      <span className={styles.stepIcon}>
        <Icon name="phone" size={24} />
      </span>
      <p className={styles.stepEyebrow}>{portal.auth.eyebrow} · Step 2 of 2</p>
      <h1 className={styles.title}>{useBackup ? "Enter a backup code" : "Enter your 6-digit code"}</h1>
      <p className={styles.subtitle}>
        {useBackup ? "Use one of the backup codes you saved when you set up two-step verification. Each code works once." : (
          <>
            Open your authenticator app for <strong>{challenge.email}</strong>.
          </>
        )}
      </p>

      <form
        className={styles.stack}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {useBackup ? (
          <input
            className={styles.textInput}
            value={backup}
            onChange={(e) => setBackup(e.target.value)}
            placeholder="XXXX-XXXX"
            aria-label="Backup code"
            autoComplete="off"
            autoFocus
          />
        ) : (
          <CodeInput value={code} onChange={setCode} onComplete={submit} status={error ? "error" : undefined} disabled={submitting} />
        )}
        {error && (
          <p className={styles.inlineError} role="alert">
            <Icon name="circleAlert" size={16} />
            {error}
          </p>
        )}
        <Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)}>
          Trust this device for 30 days
        </Checkbox>
        <Button type="submit" block size="lg" icon="arrow" loading={submitting} loadingText="Verifying…">
          Verify and continue
        </Button>
      </form>
      <p className={styles.footer}>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => {
            setUseBackup(!useBackup);
            setError(null);
          }}
        >
          {useBackup ? "Use your authenticator app" : "Use a backup code"}
        </button>
      </p>
    </div>
  );
}
