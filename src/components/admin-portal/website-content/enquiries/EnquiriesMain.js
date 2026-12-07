"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { dateTime, timeAgo } from "@/lib/format";
import { getEnquiry, listEnquiries, replyEnquiry, updateEnquiry } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import Tabs from "@/ui-components/navigation/Tabs";
import ContentStatus from "../contentStatus";
import styles from "../websiteContent.module.css";

const TABS = [
  { key: "open", label: "Open" },
  { key: "replied", label: "Replied" },
  { key: "closed", label: "Closed" },
];

/** Admin › Website content › Contact enquiries (Admin p.41): inbox list + detail, status, reply by email. */
export default function EnquiriesMain() {
  return (
    <PermissionGate permission="website_content">
      <Enquiries />
    </PermissionGate>
  );
}

function Enquiries() {
  const { message } = App.useApp();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [enquiry, setEnquiry] = useState(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      listEnquiries({ status, search })
        .then((d) => active && (setData(d), setError(null)))
        .catch((e) => active && setError(e.message));
    }, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [status, search, version]);

  const open = async (id) => {
    setSelected(id);
    setEnquiry(null);
    setReply("");
    try {
      const e = await getEnquiry(id);
      setEnquiry(e);
      setData((d) => d && { ...d, items: d.items.map((i) => (i.id === id ? { ...i, unread: false } : i)) });
    } catch (e) {
      message.error(e.message);
    }
  };

  const change = async (patch, note) => {
    setBusy("status");
    try {
      setEnquiry(await updateEnquiry(enquiry.id, patch));
      if (note) message.success(note);
      reload();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const send = async () => {
    if (reply.trim().length < 5) return message.error("Write your reply first");
    setBusy("reply");
    try {
      setEnquiry(await replyEnquiry(enquiry.id, reply.trim()));
      setReply("");
      message.success("Reply sent by email");
      reload();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <ErrorState title="Couldn't load enquiries" description={error} onRetry={reload} />;
  const counts = data?.counts ?? {};
  const topics = data?.topics ?? [];

  return (
    <>
      <PageHeader title="Contact enquiries" description="Messages from the website contact form. Replies are emailed to the sender from the support address." />
      <div className={styles.split}>
        <section className={styles.listCard} aria-label="Inbox">
          <div className={styles.listHead}>
            <Tabs items={TABS.map((t) => ({ ...t, count: counts[t.key] }))} value={status} onChange={(s) => { setStatus(s); setSelected(null); setEnquiry(null); }} ariaLabel="Enquiry status" />
          </div>
          <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--color-hairline)" }}>
            <SearchField id="enq-search" placeholder="Search name, email, subject" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search enquiries" />
          </div>
          {!data ? (
            <div style={{ padding: 16 }}><SkeletonLines lines={6} /></div>
          ) : data.items.length ? (
            <ul className={styles.listItems}>
              {data.items.map((e) => (
                <li key={e.id}>
                  <button type="button" className={`${styles.listItem} ${selected === e.id ? styles.listItemOn : ""} ${e.unread ? styles.unread : ""}`} onClick={() => open(e.id)}>
                    <span className={styles.listRow}>
                      <strong>{e.organisation ? `${e.name} · ${e.organisation}` : e.name}</strong>
                      <span className={styles.muted}>{timeAgo(e.createdAt)}</span>
                    </span>
                    <span style={{ fontSize: 13 }}>{e.subject}</span>
                    <span className={styles.muted}>{e.topicLabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="inbox" title={`No ${status} enquiries`} description="New messages from the website appear here." />
          )}
        </section>

        <section className={styles.panel} aria-label="Enquiry">
          {!selected ? (
            <EmptyState icon="inbox" title="Select an enquiry" description="Choose a message on the left to read and reply." />
          ) : !enquiry ? (
            <SkeletonLines lines={8} />
          ) : (
            <>
              <div className={styles.panelHead}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <Avatar name={enquiry.name} />
                  <div>
                    <strong>
                      {enquiry.name}
                      {enquiry.organisation ? ` · ${enquiry.organisation}` : ""}
                    </strong>
                    <p className={styles.muted}>
                      <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
                      {enquiry.phone ? ` · ${enquiry.phone}` : ""} · {enquiry.topicLabel} · {dateTime(enquiry.createdAt)}
                    </p>
                  </div>
                </div>
                <ContentStatus status={enquiry.status} />
              </div>
              <h3 style={{ marginBottom: 12 }}>{enquiry.subject}</h3>
              <p className={styles.message}>{enquiry.message}</p>
              <p className={styles.metaLine}>
                Sent via {enquiry.source ? `website ${enquiry.source}` : "website"} · {enquiry.reference} · IP {enquiry.ip} · consent to contact {enquiry.consentToContact ? "✓" : "✗"}
              </p>

              {enquiry.replies.map((r) => (
                <div key={r.id} className={styles.reply}>
                  <small>
                    {r.byName} replied · {dateTime(r.sentAt)}
                  </small>
                  {r.body}
                </div>
              ))}

              <div className={styles.composer}>
                <label className={styles.label} htmlFor="enq-reply" style={{ margin: 0 }}>
                  Reply by email
                </label>
                <Input.TextArea id="enq-reply" autoSize={{ minRows: 4 }} maxLength={5000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Hi ${enquiry.name.split(" ")[0]},`} />
                <p className={styles.hint} style={{ marginTop: 0 }}>Never include medical details by email.</p>
                <div className={styles.panelActions} style={{ justifyContent: "space-between" }}>
                  <div className={styles.panelActions}>
                    <SelectField aria-label="Topic" value={enquiry.topic} options={topics.map((t) => ({ value: t.key, label: t.label }))} onChange={(topic) => change({ topic })} style={{ minWidth: 150 }} />
                    {enquiry.status !== "closed" ? (
                      <Button size="sm" variant="secondary" loading={busy === "status"} onClick={() => change({ status: "closed" }, "Enquiry closed")}>
                        Close
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" loading={busy === "status"} onClick={() => change({ status: "open" }, "Enquiry reopened")}>
                        Reopen
                      </Button>
                    )}
                  </div>
                  <Button size="sm" iconLeft="send" loading={busy === "reply"} onClick={send}>
                    Send reply
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
