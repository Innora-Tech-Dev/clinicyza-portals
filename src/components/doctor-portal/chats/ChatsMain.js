"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Dropdown } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import ChatThread, { quickReply } from "@/components/shared/chat/ChatThread";
import ConversationList from "@/components/shared/chat/ConversationList";
import { dayOnly } from "@/lib/appointments";
import { conversationContext, listConversations, sendChatMessage, setConversationState } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import SearchField from "@/ui-components/inputs/SearchField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import styles from "@/components/shared/chat/inbox.module.css";

const TEMPLATES = [
  "Thanks for the update — that sounds like it's improving.",
  "Please keep taking the medication as prescribed and let me know in 48 hours.",
  "Could you send a clear photo in good light?",
  "If your symptoms get worse, please book a consultation or call 112 in an emergency.",
  "Your document is ready in My documents.",
];

/** Patient chats (Doctor p.14): 3-pane inbox with filters, thread, patient context and doctor tools. */
export default function ChatsMain() {
  const { message } = App.useApp();
  const router = useRouter();
  const params = useSearchParams();
  const active = params.get("c");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [ctx, setCtx] = useState({ id: null, data: null });
  const load = useCallback(() => listConversations("doctor", { filter, search }).then(setData).catch(() => setData({ items: [] })), [filter, search]);
  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    const i = setInterval(load, 15000);
    return () => (clearTimeout(t), clearInterval(i));
  }, [load, search]);
  useEffect(() => {
    if (!active) return;
    conversationContext("doctor", active).then((d) => setCtx({ id: active, data: d })).catch(() => {});
  }, [active]);
  const open = (id) => router.replace(`/doctor/chats?c=${id}`, { scroll: false });
  const conv = data?.items.find((c) => c.id === active);
  const context = ctx.id === active ? ctx.data : null;
  const toggle = async (patch) => {
    await setConversationState(active, patch).catch((e) => message.error(e.message));
    load();
  };
  const share = async (d) => {
    try {
      await sendChatMessage("doctor", active, { kind: "document", documentId: d.id });
      message.success(`${d.number} shared`);
    } catch (e) {
      message.error(e.message);
    }
  };
  const suggest = async () => {
    try {
      await sendChatMessage("doctor", active, { kind: "booking", booking: { service: "gp-video", note: "I'd like to see you again for a follow-up." } });
      message.success("Booking suggestion sent");
    } catch (e) {
      message.error(e.message);
    }
  };

  const tools = (
    <div className={styles.tools}>
      <Dropdown menu={{ items: TEMPLATES.map((t, i) => ({ key: i, label: t })), onClick: ({ key }) => quickReply(TEMPLATES[key]) }}>
        <Button size="xs" variant="secondary">Quick replies</Button>
      </Dropdown>
      <Dropdown disabled={!context?.documents.length} menu={{ items: (context?.documents ?? []).map((d) => ({ key: d.id, label: `${d.label} · ${d.number}` })), onClick: ({ key }) => share(context.documents.find((d) => d.id === key)) }}>
        <Button size="xs" variant="secondary">Share document</Button>
      </Dropdown>
      <Button size="xs" variant="secondary" onClick={suggest}>Suggest follow-up</Button>
    </div>
  );

  return (
    <>
      <PageHeader title="Patient chats" description="Messages with patients who have booked you. Clinicyza care staff can see conversations." />
      <div className={`${styles.inbox} ${styles.inbox3} ${active ? styles.hasThread : styles.noThread}`}>
        <section className={styles.pane} aria-label="Conversations">
          <FilterTabs size="small" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }, { value: "needs_reply", label: "Needs reply" }, { value: "follow_up", label: "Follow-up" }, { value: "archived", label: "Archived" }]} />
          <SearchField id="chat-search" aria-label="Search patients" placeholder="Search patients" value={search} onChange={(e) => setSearch(e.target.value)} />
          {!data ? <SkeletonLines lines={5} /> : data.items.length ? <ConversationList items={data.items} active={active} onOpen={open} show="patient" /> : <EmptyState icon="message" title="No conversations" description="Patients can message you after booking." />}
        </section>
        <section className={styles.pane} aria-label="Conversation">
          {conv ? (
            <ChatThread
              role="doctor"
              conversationId={active}
              onLoaded={load}
              tools={tools}
              header={
                <div className={styles.head}>
                  <div>
                    <Button size="sm" variant="ghost" className={styles.back} onClick={() => router.replace("/doctor/chats")}>← Back</Button>
                    <h2>{conv.patient.name}</h2>
                    <small>{conv.patient.online ? "Online now" : "Offline"}</small>
                  </div>
                  <div className={styles.headActions}>
                    <Button size="xs" variant="secondary" onClick={() => toggle({ pinned: !conv.pinned })}>{conv.pinned ? "Unpin" : "Pin"}</Button>
                    <Button size="xs" variant="secondary" onClick={() => toggle({ followUp: !conv.followUp })}>{conv.followUp ? "Clear follow-up" : "Follow-up"}</Button>
                    <Button size="xs" variant="secondary" onClick={() => toggle({ archived: !conv.archived })}>{conv.archived ? "Unarchive" : "Archive"}</Button>
                  </div>
                </div>
              }
            />
          ) : (
            <p className={styles.muted}>Choose a conversation.</p>
          )}
        </section>
        <aside className={`${styles.pane} ${styles.side}`} aria-label="Patient context">
          {!context ? (
            <p className={styles.muted}>Patient details appear here.</p>
          ) : (
            <>
              <strong>{context.patient.name}</strong>
              <p className={styles.muted}>{[context.patient.age != null && `${context.patient.age} ${context.patient.sex}`, context.patient.patientNumber].filter(Boolean).join(" · ")}</p>
              <h3>Allergies</h3>
              <p>{context.patient.allergies.join(", ") || "None known"}</p>
              <h3>Medications</h3>
              <p>{context.patient.medications.join(", ") || "None recorded"}</p>
              <h3>Appointments</h3>
              <ul>{context.appointments.map((a) => <li key={a.id}><Link href={`/doctor/consultations/${a.id}`}>{dayOnly(a.startsAt)} · {a.service}</Link></li>)}</ul>
              <h3>Documents</h3>
              <ul>{context.documents.map((d) => <li key={d.id}>{d.label} · {d.number}</li>)}</ul>
              {!context.documents.length && <p className={styles.muted}>None yet</p>}
              <h3>Private notes</h3>
              <p className={styles.muted}>In each consultation&apos;s notes (never shown to the patient).</p>
              <Button size="xs" variant="secondary" href={`/doctor/patients/${context.patient.id}`}>Full profile</Button>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
