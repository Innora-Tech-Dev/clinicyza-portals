import Signup from "@/pages-files/patient-portal/auth/Signup";

export const metadata = { title: "Create your account" };

// /patient/signup — 2-step patient sign-up (adults only)
export default function PatientSignupPage() {
  return <Signup />;
}
