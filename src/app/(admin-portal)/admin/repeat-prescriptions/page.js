import { redirect } from "next/navigation";

// /admin/repeat-prescriptions → the requests board
export default function Page() {
  redirect("/admin/repeat-prescriptions/requests");
}
