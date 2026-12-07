"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EMERGENCY } from "@/constants/constants";
import { resendCode, verifyEmail } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import CodeInput from "@/ui-components/inputs/CodeInput";
import Icon from "@/ui-components/icons/Icon";
import { formatCountdown, useCountdown } from "@/ui-components/care/useCountdown";
import { DEV_CODE_KEY } from "./SignupForm";
import styles from "./authForm.module.css";

const RESEND_SECONDS = 60;
const noop = () => () => {};

/** "Check your inbox" — 6-digit code with resend timer (Patient p.4). Success signs the patient in. */
export default function VerifyEmailForm({ email }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  // The first code was sent just before this page opened.
  const [resendAt, setResendAt] = useState(() => new Date(Date.now() + RESEND_SECONDS * 1000));
  // Development only: show the code from sign-up so the flow can be tested without an inbox.
  const devCode = useSyncExternalStore(noop, () => sessionStorage.getItem(DEV_CODE_KEY), () => null);
  const left = useCountdown(resendAt);

  if (!email) {
    return (
      <div className={styles.form}>
        <h1 className={styles.title}>Verify your email</h1>
        <p className={styles.subtitle}>Start by creating your account.</p>
        <Button block href="/patient/signup">Create an account</Button>
      </div>
    );
  }

  const submit = async (value = code) => {
    if (value.length !== 6) return setError("Enter the 6-digit code from the email.");
    setSubmitting(true);
    setError(null);
    try {
      await verifyEmail({ email, code: value });
      sessionStorage.removeItem(DEV_CODE_KEY);
      router.replace("/patient/dashboard");
    } catch (err) {
      setSubmitting(false);
      setCode("");
      if (err.code === "ALREADY_VERIFIED") return setError(<>This email is already verified. <Link href="/patient/login">Log in</Link></>);
      const leftTries = err.details?.attemptsLeft;
      setError(`${err.message}${leftTries != null ? ` ${leftTries} attempt${leftTries === 1 ? "" : "s"} left.` : ""}`);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      const res = await resendCode(email);
      if (res.data?.devCode) sessionStorage.setItem(DEV_CODE_KEY, res.data.devCode);
      setResendAt(new Date(Date.now() + (res.data?.resendInSeconds ?? RESEND_SECONDS) * 1000));
      setNotice("We've sent a new code. Check your inbox and spam folder.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={styles.form}>
      <div className={styles.mailArt} aria-hidden="true">
        <Icon name="mail" size={44} strokeWidth={1.5} />
      </div>
      <h1 className={`${styles.title} ${styles.center}`}>
        Check your <span className={styles.accent}>inbox</span>
      </h1>
      <p className={`${styles.subtitle} ${styles.center}`}>
        We sent a 6-digit code to <strong>{email}</strong>
      </p>
      {devCode && (
        <p className={styles.devBox}>
          <strong>Development only</strong>Your code is {devCode}
        </p>
      )}
      <form
        className={`${styles.stack} ${styles.centerStack}`}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <CodeInput value={code} onChange={setCode} onComplete={submit} status={error ? "error" : undefined} disabled={submitting} label="Email verification code" />
        {error && (
          <p className={styles.inlineError} role="alert">
            <Icon name="circleAlert" size={16} />
            <span>{error}</span>
          </p>
        )}
        {notice && !error && <p className={styles.noticeText}>{notice}</p>}
        <p className={styles.resendLine}>
          Didn&apos;t get it?{" "}
          {left ? (
            <span className="tabular">Resend in {formatCountdown(left).replace(/^0(\d:)/, "$1")}</span>
          ) : (
            <button type="button" className={styles.linkButton} onClick={resend}>
              Resend code
            </button>
          )}
        </p>
        <Button type="submit" block size="lg" loading={submitting} loadingText="Verifying…">
          Verify email
        </Button>
      </form>
      <p className={styles.footer}>
        <Link href="/patient/signup">Change email address</Link>
      </p>
      <p className={styles.emergency}>{EMERGENCY.line.split(".")[0]}.</p>
    </div>
  );
}
