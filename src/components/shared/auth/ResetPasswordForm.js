"use client";

import { useState } from "react";
import Link from "next/link";
import { Form } from "antd";
import { resetPassword } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import { PasswordField } from "@/ui-components/inputs";
import PasswordStrength, { passwordRules } from "@/ui-components/inputs/PasswordStrength";
import { applyServerErrors } from "./serverErrors";
import styles from "./authForm.module.css";

/**
 * Choose a password from an emailed link (Doctor p.6 F, Patient p.4).
 * mode "set": invited staff / approved doctor setting their first password.
 * Rules match the API: patients 8+, doctors & admins 12+ — each with a letter, number and symbol.
 */
export default function ResetPasswordForm({ portal, token, mode }) {
  const [form] = Form.useForm();
  const password = Form.useWatch("password", form) ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const isSet = mode === "set";
  const rules = passwordRules(portal.key);

  if (!token) {
    return (
      <div className={styles.form}>
        <div className={styles.header}>
          <h1 className={styles.title}>Link not valid</h1>
          <p className={styles.subtitle}>This link is incomplete. Please request a new one.</p>
        </div>
        <Button block href={portal.forgotPasswordPath}>
          Request a new link
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className={styles.form}>
        <span className={`${styles.stepIcon} ${styles.stepIconSuccess}`}>
          <Icon name="check" size={26} strokeWidth={2.4} />
        </span>
        <h1 className={styles.title}>
          Password <span className={styles.accent}>{isSet ? "set" : "updated"}</span>
        </h1>
        <p className={styles.subtitle}>
          {isSet
            ? portal.key === "patient"
              ? "You're all set. Sign in with your new password."
              : "You're all set. Next, sign in and set up two-step verification with an authenticator app."
            : "You're all set. For your safety we've logged you out on other devices."}
        </p>
        <Button block size="lg" href={portal.loginPath} icon="arrow">
          Log in
        </Button>
      </div>
    );
  }

  const onFinish = async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      await resetPassword(portal.key, { token, password: values.password });
      setDone(true);
    } catch (err) {
      setError(applyServerErrors(form, err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.form}>
      <div className={styles.header}>
        <h1 className={styles.title}>{isSet ? "Set your password" : "Choose a new password"}</h1>
        <p className={styles.subtitle}>
          Use at least {portal.key === "patient" ? 8 : 12} characters with a letter, a number and a symbol.
        </p>
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <Icon name="circleAlert" size={18} />
          <span>
            {error} <Link href={portal.forgotPasswordPath}>Request a new link</Link>
          </span>
        </div>
      )}

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} disabled={submitting}>
        <Form.Item
          label="New password"
          name="password"
          extra={<PasswordStrength value={password} role={portal.key} />}
          rules={[
            { required: true, message: "Please enter a new password" },
            {
              validator: (_, v = "") => {
                const missing = rules.filter((r) => !r.test(v));
                return !v || !missing.length ? Promise.resolve() : Promise.reject(new Error(`Still needed: ${missing.map((m) => m.label.toLowerCase()).join(", ")}`));
              },
            },
          ]}
        >
          <PasswordField placeholder="New password" autoComplete="new-password" autoFocus />
        </Form.Item>
        <Form.Item
          label="Confirm new password"
          name="confirm"
          dependencies={["password"]}
          rules={[
            { required: true, message: "Please confirm your password" },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || getFieldValue("password") === value
                  ? Promise.resolve()
                  : Promise.reject(new Error("Passwords don't match. Retype the same password in both fields.")),
            }),
          ]}
        >
          <PasswordField placeholder="Repeat password" autoComplete="new-password" />
        </Form.Item>
        <Button type="submit" block size="lg" loading={submitting} loadingText="Saving…">
          {isSet ? "Set password" : "Save new password"}
        </Button>
      </Form>
    </div>
  );
}
