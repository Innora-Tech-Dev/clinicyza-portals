"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import ChatThread from "@/components/shared/chat/ChatThread";
import ConversationList from "@/components/shared/chat/ConversationList";
import { listConversations } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import styles from "@/components/shared/chat/inbox.module.css";

/** Messages (Patient p.13-15): threads with doctors you've booked; empty state until the first consultation. */
export default function MessagesMain() {
  const router = useRouter();
  const params = useSearchParams();
  const active = params.get("c");
  const [data, setData] = useState(null);
  const [picker, setPicker] = useState(false);
  const load = useCallback(() => listConversations("patient").then(setData).catch(() => setData({ items: [], canStart: [] })), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    const i = setInterval(load, 15000);
    return () => (clearTimeout(t), clearInterval(i));
  }, [load]);
  const open = (id) => router.replace(`/patient/messages?c=${id}`, { scroll: false });
  if (!data) return <SkeletonLines lines={6} />;
  if (!data.items.length) {
    return (
      <>
        <PageHeader title="Messages" />
        <EmptyState icon="message" title="Messaging opens after your first consultation" description="Once you've booked a doctor, you can message them here about your care." action={<Button href="/patient/book">Book a consultation</Button>} />
      </>
    );
  }
  const conv = data.items.find((c) => c.id === active);
  return (
    <>
      <PageHeader title="Messages" description="Message the doctors you've booked. Not for emergencies — call 112." actions={<Button iconLeft="plus" onClick={() => setPicker(true)}>New message</Button>} />
      <div className={`${styles.inbox} ${active ? styles.hasThread : styles.noThread}`}>
        <section className={styles.pane} aria-label="Conversations">
          <ConversationList items={data.items} active={active} onOpen={open} show="doctor" />
        </section>
        <section className={styles.pane} aria-label="Conversation">
          {conv ? (
            <ChatThread
              role="patient"
              conversationId={active}
              onLoaded={load}
              header={
                <div className={styles.head}>
                  <div>
                    <Button size="sm" variant="ghost" className={styles.back} onClick={() => router.replace("/patient/messages")}>
                      ← Back
                    </Button>
                    <h2>{conv.doctor.name}</h2>
                    <small>{conv.doctor.online ? "Online now" : conv.doctor.away ? "Away — usually replies within 24 h" : "Usually replies within a few hours"}</small>
                  </div>
                </div>
              }
            />
          ) : (
            <p className={styles.muted}>Choose a conversation.</p>
          )}
        </section>
      </div>
      <Modal open={picker} onCancel={() => setPicker(false)} title="New message" footer={null} centered width={420}>
        <p className={styles.muted}>You can message doctors you&apos;ve booked a consultation with.</p>
        <ul className={styles.list}>
          {data.canStart.map((d) => (
            <li key={d.id}>
              <button type="button" className={styles.conv} onClick={() => (setPicker(false), open(d.conversation))}>
                <span />
                <strong>{d.name}</strong>
                <span />
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
