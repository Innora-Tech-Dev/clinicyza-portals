import ChatMessage, { ChatDocument, ChatSeparator, TypingIndicator } from "@/ui-components/chat/ChatMessage";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

export default function Chat() {
  return (
    <Section id="chat" title="Chat bubbles" refs="Doctor p.1 · Patient p.2 · Admin p.10 · spec §3.5">
      <Demo label="Patient / doctor / admin / system — seen by the doctor" wide>
        <div className={styles.thread}>
          <ChatSeparator tone="success">Appointment completed · 30 Oct · APT-19902</ChatSeparator>
          <ChatMessage from="patient" author="Laura" time="09:02">
            The rash is a bit better today, but still itchy at night. Should I keep the cream?
          </ChatMessage>
          <ChatMessage from="doctor" mine time="09:10" edited read>
            Yes, continue twice daily for 5 more days. Send a photo on Monday.
          </ChatMessage>
          <ChatMessage from="admin" author="Sofia R.">
            Hi Laura, your refund for the duplicate booking has been processed.
          </ChatMessage>
          <ChatSeparator>Prescription sent · 30 Oct</ChatSeparator>
          <ChatDocument mine title="Prescription · RX-88213" detail="Hydrocortisone 1% cream" />
          <ChatMessage from="patient" author="Laura" time="11:06" hidden />
          <TypingIndicator name="Laura" />
        </div>
      </Demo>
    </Section>
  );
}
