import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/constants";

// /patient/book → the booking flow on the website (one flow for guests and patients, DECISIONS #54)
export default function BookPage() {
  redirect(ROUTES.bookConsultation);
}
