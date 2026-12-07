import VerifyEmail from "@/pages-files/patient-portal/auth/VerifyEmail";

export const metadata = { title: "Verify your email" };

// /patient/verify-email?email=…  (after sign-up, or when an unverified patient signs in)
export default async function PatientVerifyEmailPage({ searchParams }) {
  const { email } = await searchParams;
  return <VerifyEmail email={typeof email === "string" ? email : undefined} />;
}
