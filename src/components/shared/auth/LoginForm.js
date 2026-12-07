"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Form } from "antd";
import { EMERGENCY, ROUTES } from "@/constants/constants";
import { PORTALS } from "@/constants/portals";
import { login } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import { PasswordField, TextField } from "@/ui-components/inputs";
import { ApplicationPendingPanel, LockedPanel } from "./AuthStatusPanels";
import BackupCodesStep from "./BackupCodesStep";
import TwoFactorSetupStep from "./TwoFactorSetupStep";
import TwoFactorStep from "./TwoFactorStep";
import { applyServerErrors } from "./serverErrors";
import styles from "./authForm.module.css";

/**
 * Sign-in for all portals (Admin p.5-6, Doctor p.5-6, Patient p.3-4).
 * Steps: password → (admins & doctors) 2FA code or first-time 2FA set-up → backup codes → portal.
 * Also handles: wrong password with attempts left, temporary lock, "application under review"
 * (doctor applicants) and "verify your email" (new patients).
 *
 * @param {object} portal  entry from constants/portals.js
 * @param {string} next    page to return to after sign-in (from ?next=)
 */
export default function LoginForm({ portal, next }) {
  const router = useRouter();
  const [form] = Form.useForm();
  const [step, setStep] = useState("password");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [lockDetails, setLockDetails] = useState(null);
  const [backupCodes, setBackupCodes] = useState(null);
  const [remember, setRemember] = useState(false);
  const copy = portal.auth;

  // Only follow ?next= inside this portal (prevents open redirects)
  const destination = next?.startsWith(`${portal.basePath}/`) ? next : portal.dashboardPath;

  const backToPassword = useCallback((message = null) => {
    setChallenge(null);
    setStep("password");
    setError(message);
    setSubmitting(false);
  }, []);

  /** Errors from any step that move the flow somewhere else. */
  const handleFlowError = useCallback(
    (err) => {
      if (err.code === "ACCOUNT_LOCKED") {
        setLockDetails(err.details);
        setStep("locked");
      } else if (err.code === "CHALLENGE_EXPIRED") {
        backToPassword("Your sign-in took too long. Please enter your password again.");
      } else {
        backToPassword(err.message);
      }
    },
    [backToPassword],
  );

  const onSignedIn = useCallback(
    (data) => {
      if (data?.backupCodes?.length) {
        setBackupCodes(data.backupCodes);
        setStep("backup_codes");
        return;
      }
      router.replace(destination);
    },
    [router, destination],
  );

  const onFinish = async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await login(portal.key, values);
      if (res.data?.twoFactorRequired) {
        setChallenge(res.data);
        setStep(res.data.step);
        setSubmitting(false);
        return;
      }
      router.replace(destination);
    } catch (err) {
      setSubmitting(false);
      if (err.code === "ACCOUNT_LOCKED") return handleFlowError(err);
      if (err.code === "APPLICATION_PENDING") return setStep("pending");
      if (err.code === "EMAIL_NOT_VERIFIED") {
        router.push(`/patient/verify-email?email=${encodeURIComponent(values.email)}&sent=1`);
        return;
      }
      if (err.code === "INVALID_CREDENTIALS") {
        const left = err.details?.attemptsLeft;
        setError(
          left != null
            ? `Email or password is incorrect. ${left} attempt${left === 1 ? "" : "s"} left before this account is locked for ${portal.lockMinutes} minutes.`
            : "Email or password is incorrect.",
        );
        form.setFields([{ name: "password", value: "", errors: ["Check your password and try again"] }]);
        return;
      }
      setError(applyServerErrors(form, err));
    }
  };

  const stepProps = { portal, challenge, defaultRemember: remember, onResult: onSignedIn, onError: handleFlowError, onBack: () => backToPassword() };
  if (step === "two_factor") return <TwoFactorStep {...stepProps} />;
  if (step === "two_factor_setup") return <TwoFactorSetupStep {...stepProps} />;
  if (step === "backup_codes") return <BackupCodesStep codes={backupCodes} email={challenge?.email} onContinue={() => router.replace(destination)} />;
  if (step === "locked") return <LockedPanel portal={portal} details={lockDetails} onBack={() => backToPassword()} />;
  if (step === "pending") return <ApplicationPendingPanel onBack={() => backToPassword()} />;

  return (
    <div className={styles.form}>
      <div className={styles.header}>
        <span className={styles.restricted}>
          {portal.key === "admin" && <Icon name="lock" size={14} strokeWidth={2.2} />}
          {copy.eyebrow}
        </span>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>
      </div>

      {copy.notice && (
        <p className={styles.notice}>
          <Icon name="alert" size={18} />
          <span>
            <strong>Administrator access only.</strong> Every sign-in and action is logged and audited.
          </span>
        </p>
      )}

      {error && (
        <p className={styles.errorBox} role="alert">
          <Icon name="circleAlert" size={18} />
          <span>{error}</span>
        </p>
      )}

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} disabled={submitting}>
        <Form.Item
          label={copy.emailLabel}
          name="email"
          rules={[
            { required: true, message: "Please enter your email" },
            { type: "email", message: "Enter a valid email address" },
          ]}
        >
          <TextField placeholder="you@email.com" autoComplete="email" inputMode="email" autoFocus />
        </Form.Item>
        <Form.Item
          label={
            <span className={styles.labelRow}>
              Password
              <Link href={portal.forgotPasswordPath} className={styles.small} tabIndex={-1}>
                Forgot password?
              </Link>
            </span>
          }
          name="password"
          rules={[{ required: true, message: "Please enter your password" }]}
        >
          <PasswordField placeholder="Your password" autoComplete="current-password" />
        </Form.Item>
        {copy.rememberDevice && (
          <div className={styles.spaced}>
            <Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)}>
              Remember this device for 30 days
            </Checkbox>
          </div>
        )}
        <Button type="submit" block size="lg" icon="arrow" loading={submitting} loadingText="Signing in…">
          {copy.submit}
        </Button>
      </Form>

      {portal.key === "patient" ? (
        <div className={styles.links}>
          <p>
            New to Clinicyza? <Link href="/patient/signup">Create an account</Link>
          </p>
          <p>
            Need care now? <a href={ROUTES.bookConsultation}>Book a consultation</a>
          </p>
          <p>
            Are you a doctor? <Link href={PORTALS.doctor.loginPath}>Sign in here</Link>
          </p>
          <p className={styles.gdpr}>
            <Icon name="lock" size={16} />
            Your health data is encrypted and stored in the EU under GDPR.
          </p>
          <p className={styles.emergency}>{EMERGENCY.line.split(".")[0]}.</p>
        </div>
      ) : (
        <p className={styles.footer}>{copy.footer}</p>
      )}
    </div>
  );
}
