"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Form, Segmented, Select } from "antd";
import { COUNTRIES, EMERGENCY } from "@/constants/constants";
import { PORTALS } from "@/constants/portals";
import { signup } from "@/services/auth";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import { DateField, PasswordField, PhoneField, TextField } from "@/ui-components/inputs";
import PasswordStrength, { passwordRules } from "@/ui-components/inputs/PasswordStrength";
import { applyServerErrors } from "./serverErrors";
import styles from "./authForm.module.css";

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "it", label: "Italiano" },
  { value: "fr", label: "Français" },
  { value: "es", label: "Español" },
  { value: "de", label: "Deutsch" },
];
const STEP_1 = ["firstName", "lastName", "email", "password", "phone"];
const portal = PORTALS.patient;

/** Code from sign-up, kept for the verify page in development only (no inbox needed to test). */
export const DEV_CODE_KEY = "cz:dev-verification-code";

/**
 * Patient sign-up in 2 steps (Patient p.4): account details → basics & consent.
 * Adults only (18+), one person per account. A 6-digit code is emailed on submit.
 */
export default function SignupForm() {
  const router = useRouter();
  const [form] = Form.useForm();
  const password = Form.useWatch("password", form) ?? "";
  const [step, setStep] = useState(0);
  const [dialCode, setDialCode] = useState(COUNTRIES[0].dialCode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const next = async () => {
    try {
      await form.validateFields(STEP_1);
      setError(null);
      setStep(1);
    } catch {
      /* field errors are shown inline */
    }
  };

  const onFinish = async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await signup({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        phone: `${dialCode} ${values.phone}`.trim(),
        dateOfBirth: values.dateOfBirth.format("YYYY-MM-DD"),
        gender: values.gender,
        country: values.country,
        preferredLanguage: values.preferredLanguage,
        consents: { terms: Boolean(values.terms), healthData: Boolean(values.healthData), marketing: Boolean(values.marketing) },
      });
      if (res.data?.devCode) sessionStorage.setItem(DEV_CODE_KEY, res.data.devCode);
      router.push(`/patient/verify-email?email=${encodeURIComponent(res.data.email)}`);
    } catch (err) {
      setSubmitting(false);
      if (err.code === "EMAIL_EXISTS") {
        setStep(0);
        form.setFields([{ name: "email", errors: ["This email already has an account — log in instead or use another email."] }]);
        return;
      }
      const message = applyServerErrors(form, err);
      if (err.details?.some((d) => STEP_1.includes(d.field))) setStep(0);
      setError(message);
    }
  };

  return (
    <div className={styles.form}>
      <div className={styles.signupTop}>
        {step === 1 ? (
          <button type="button" className={styles.backLink} onClick={() => setStep(0)}>
            <Icon name="left" size={16} />
            Back
          </button>
        ) : (
          <Link href={portal.loginPath} className={styles.backLink}>
            <Icon name="left" size={16} />
            Log in instead
          </Link>
        )}
        <span className={styles.stepCount}>Step {step + 1} of 2</span>
      </div>
      <div className={styles.stepBars} aria-hidden="true">
        <span className={styles.barOn} />
        <span className={step === 1 ? styles.barOn : ""} />
      </div>

      <div className={styles.header}>
        <h1 className={styles.title}>{step === 0 ? "Create your account" : "A few basics"}</h1>
        <p className={styles.subtitle}>
          {step === 0 ? "One account per person — it only takes a minute." : "So your doctor knows who they're caring for."}
        </p>
      </div>

      {error && (
        <p className={styles.errorBox} role="alert">
          <Icon name="circleAlert" size={18} />
          <span>{error}</span>
        </p>
      )}

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} disabled={submitting} initialValues={{ gender: "female", country: "IT", preferredLanguage: "en" }}>
        <div hidden={step !== 0}>
          <div className={styles.twoCols}>
            <Form.Item label="First name" name="firstName" rules={[{ required: true, whitespace: true, message: "Enter your first name" }]}>
              <TextField autoComplete="given-name" autoFocus />
            </Form.Item>
            <Form.Item label="Last name" name="lastName" rules={[{ required: true, whitespace: true, message: "Enter your last name" }]}>
              <TextField autoComplete="family-name" />
            </Form.Item>
          </div>
          <Form.Item label="Email" name="email" rules={[{ required: true, message: "Enter your email" }, { type: "email", message: "Enter a valid email address" }]}>
            <TextField autoComplete="email" inputMode="email" placeholder="you@email.com" />
          </Form.Item>
          <Form.Item
            label="Password"
            name="password"
            extra={<PasswordStrength value={password} role="patient" showRules={false} />}
            rules={[
              { required: true, message: "Choose a password" },
              {
                validator: (_, v = "") => {
                  const missing = passwordRules("patient").filter((r) => !r.test(v));
                  return !v || !missing.length ? Promise.resolve() : Promise.reject(new Error(`Still needed: ${missing.map((m) => m.label.toLowerCase()).join(", ")}`));
                },
              },
            ]}
          >
            <PasswordField autoComplete="new-password" />
          </Form.Item>
          <Form.Item label="Mobile phone" name="phone" rules={[{ required: true, message: "Enter your mobile number" }, { pattern: /^[0-9 ()-]{5,20}$/, message: "Enter a valid number" }]}>
            <PhoneField dialCode={dialCode} onDialCodeChange={setDialCode} placeholder="345 123 4567" />
          </Form.Item>
          <Button block size="lg" onClick={next}>
            Continue
          </Button>
        </div>

        <div hidden={step !== 1}>
          <Form.Item label="Date of birth" name="dateOfBirth" rules={[{ required: true, message: "Enter your date of birth" }]} extra="You need to be 18 or older to use Clinicyza.">
            <DateField />
          </Form.Item>
          <Form.Item label="Gender" name="gender">
            <Segmented
              block
              shape="round"
              className={styles.genderSwitch}
              options={[
                { value: "female", label: "Female" },
                { value: "male", label: "Male" },
                { value: "other", label: "Other" },
              ]}
            />
          </Form.Item>
          <div className={styles.twoCols}>
            <Form.Item label="Country" name="country" rules={[{ required: true, message: "Choose your country" }]}>
              <Select options={COUNTRIES.map((c) => ({ value: c.value, label: c.label }))} />
            </Form.Item>
            <Form.Item label="Language" name="preferredLanguage" rules={[{ required: true, message: "Choose a language" }]}>
              <Select options={LANGUAGE_OPTIONS} />
            </Form.Item>
          </div>
          <Form.Item name="terms" valuePropName="checked" className={styles.consent} rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error("Please accept to continue"))) }]}>
            <Checkbox>
              I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a> (required)
            </Checkbox>
          </Form.Item>
          <Form.Item name="healthData" valuePropName="checked" className={styles.consent} rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error("We need this to provide care"))) }]}>
            <Checkbox>I consent to Clinicyza processing my health data to provide care (required)</Checkbox>
          </Form.Item>
          <Form.Item name="marketing" valuePropName="checked" className={styles.consent}>
            <Checkbox>Send me health tips and offers (optional)</Checkbox>
          </Form.Item>
          <Button type="submit" block size="lg" loading={submitting} loadingText="Creating account…">
            Create account
          </Button>
        </div>
      </Form>
      <p className={styles.emergency}>{EMERGENCY.line.split(".")[0]}.</p>
    </div>
  );
}
