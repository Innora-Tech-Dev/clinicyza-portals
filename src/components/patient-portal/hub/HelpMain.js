import PageHeader from "@/components/shared/page-header/PageHeader";
import { CONTACT, EMERGENCY } from "@/constants/constants";
import Button from "@/ui-components/buttons/Button";
import Accordion from "@/ui-components/feedback/Accordion";
import styles from "./hub.module.css";

const FAQ = [
  ["join", "How do I join my video consultation?", "Open Appointments or Home and press “Join now” — the waiting room opens 10 minutes before the start. Use Chrome, Safari or Edge and allow your camera and microphone."],
  ["docs", "Where are my prescriptions and documents?", "In Prescriptions and My documents. We email you when something new arrives — the email never contains medical details."],
  ["repeat", "How do repeat prescriptions work?", "Choose medicines from past prescriptions, answer a few questions and pick a pharmacy. Your doctor usually reviews within 24 hours."],
  ["cancel", "Can I cancel or reschedule?", "Yes, from Appointments. Cancelling more than 24 hours ahead is free."],
  ["verify", "Is my sick note or prescription genuine?", "Every document has a QR code. Anyone can scan it to check it's valid — the check never shows medical details."],
  ["data", "How do I download or delete my data?", "Go to Settings › Privacy & data."],
];

/** Help & support (Patient p.34): FAQ, contact, emergency card. */
export default function HelpMain() {
  return (
    <div className={styles.page}>
      <PageHeader title="Help & support" description="Answers to common questions, and how to reach our care team." />
      <section className={styles.emergency} role="note">
        <strong>Emergency? Call {EMERGENCY.number}</strong>
        <p style={{ margin: "6px 0 0" }}>{EMERGENCY.line}</p>
      </section>
      <section className={styles.card} aria-labelledby="faq">
        <h2 id="faq" className={styles.cardTitle}>Frequently asked questions</h2>
        <Accordion items={FAQ.map(([key, question, answer]) => ({ key, question, answer }))} />
      </section>
      <section className={styles.card} aria-labelledby="contact">
        <h2 id="contact" className={styles.cardTitle}>Contact us</h2>
        <p className={styles.muted}>We reply within one working day.</p>
        <div className={styles.actions} style={{ justifyContent: "flex-start" }}>
          <Button href={`mailto:${CONTACT.careEmail}`} variant="secondary" iconLeft="mail">{CONTACT.careEmail}</Button>
          <Button href="https://wa.me/393000000000" variant="secondary" iconLeft="message">WhatsApp</Button>
        </div>
      </section>
    </div>
  );
}
