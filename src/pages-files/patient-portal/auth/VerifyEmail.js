import VerifyEmailMain from "@/components/patient-portal/auth/verify-email/VerifyEmailMain";

/** Patient verify-email page view — rendered by app/(auth)/patient/verify-email/page.js */
export default function VerifyEmail({ email }) {
  return <VerifyEmailMain email={email} />;
}
