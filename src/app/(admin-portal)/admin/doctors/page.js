import { redirect } from "next/navigation";

// /admin/doctors → the group's first page
export default function DoctorsIndexPage() {
  redirect("/admin/doctors/all");
}
