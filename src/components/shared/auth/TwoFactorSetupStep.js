"use client";

import { useEffect, useState } from "react";
import { Checkbox } from "antd";
import { twoFactorSetup, twoFactorVerify } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import CodeInput from "@/ui-components/inputs/CodeInput";
import Icon from "@/ui-components/icons/Icon";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import { BackLink } from "./AuthStatusPanels";
import styles from "./authForm.module.css";

/**
 * First sign-in: set up two-step verification (spec: mandatory for doctors and admins).
 * Scan the QR code (or type the key), then confirm with a 6-digit code.
 */
export default function TwoFactorSetupStep({ portal, challenge, defaultRemember = false, onResult, onError, onBack }) {
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(defaultRemember);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    twoFactorSetup(portal.key, challenge.challengeToken)
      .then((res) => active && setSetup(res.data))
      .catch((err) => active && onError(err));
    return () => {
      active = false;
    };
  }, [portal.key, challenge.challengeToken, onError]);

  const submit = async (value = code) => {
    if (value.length !== 6) return setError("Enter the 6-digit code shown in your app.");
    setSubmitting(true);
    setError(null);
    try {
      const res = await twoFactorVerify(portal.key, { challengeToken: challenge.challengeToken, code: value, rememberDevice: remember });
      onResult(res.data);
    } catch (err) {
      setSubmitting(false);
      if (err.code === "INVALID_CODE") {
        setError("That code didn't match. Wait for a new code in your app and try again.");
        setCode("");
      } else onError(err);
    }
  };

  return (
    <div className={styles.form}>
      <BackLink onClick={onBack}>Back to sign in</BackLink>
      <span className={styles.stepIcon}>
        <Icon name="shield" size={24} />
      </span>
      <p className={styles.stepEyebrow}>{portal.auth.eyebrow} · Set up two-step verification</p>
      <h1 className={styles.title}>Protect your account</h1>
      <p className={styles.subtitle}>
        Two-step verification is required for {portal.key === "admin" ? "staff" : "clinician"} accounts. Use Google Authenticator,
        Microsoft Authenticator, 1Password or any authenticator app.
      </p>

      <ol className={styles.setupSteps}>
        <li>
          <strong>Scan this QR code</strong> with your authenticator app.
          {setup ? (
            <div className={styles.qrRow}>
              {/* eslint-disable-next-line @next/next/no-img-element -- server-generated data URL */}
              <img src={setup.qrDataUrl} alt="QR code for your authenticator app" width={180} height={180} className={styles.qr} />
              <div className={styles.manualKey}>
                <span>Can&apos;t scan? Enter this key:</span>
                <code>{setup.secret.match(/.{1,4}/g).join(" ")}</code>
              </div>
            </div>
          ) : (
            <SkeletonLines lines={3} />
          )}
        </li>
        <li>
          <strong>Enter the 6-digit code</strong> your app shows for Clinicyza.
        </li>
      </ol>

      <form
        className={styles.stack}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <CodeInput value={code} onChange={setCode} onComplete={submit} status={error ? "error" : undefined} disabled={!setup || submitting} autoFocus={false} />
        {error && (
          <p className={styles.inlineError} role="alert">
            <Icon name="circleAlert" size={16} />
            {error}
          </p>
        )}
        <Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)}>
          Trust this device for 30 days
        </Checkbox>
        <Button type="submit" block size="lg" icon="arrow" loading={submitting} loadingText="Turning on…" disabled={!setup}>
          Turn on and continue
        </Button>
      </form>
    </div>
  );
}
