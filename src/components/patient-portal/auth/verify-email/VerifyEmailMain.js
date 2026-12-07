import VerifyEmailForm from "@/components/shared/auth/VerifyEmailForm";

/** Patient — enter the 6-digit email code (Patient p.4). */
export default function VerifyEmailMain({ email }) {
  return <VerifyEmailForm email={email} />;
}
