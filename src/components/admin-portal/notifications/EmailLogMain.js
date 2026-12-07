"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { emailLog, markEmailInvalid, retryEmail } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SearchField from "@/ui-components/inputs/SearchField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./notifications.module.css";

const TONE = { sent: ["success", "Sent"], failed: ["danger", "Failed"], logged: ["neutral", "Dev log"], skipped: ["neutral", "Skipped"] };

/** Email log (Admin p.73) and Failed emails (p.42) — `failedOnly` for the latter. Retry, mark address invalid. */
export default function EmailLogMain({ failedOnly = false }) {
  const { message } = App.useApp();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const load = useCallback(() => emailLog({ status: failedOnly ? "failed" : undefined, search, page }).then(setData).catch(() => setData({ items: [], total: 0, pageSize: 50, page: 1 })), [failedOnly, search, page]);
  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);
  const act = async (fn, ok) => {
    try {
      const r = await fn();
      message.success(typeof ok === "function" ? ok(r) : ok);
      load();
    } catch (e) {
      message.error(e.message);
    }
  };
  const columns = [
    { title: "When", key: "when", render: (_, r) => new Date(r.lastAttemptAt).toLocaleString("en-GB") },
    { title: "To", key: "to", render: (_, r) => <span>{r.to}{r.invalid && <><br /><small className={styles.muted}>Marked invalid</small></>}</span> },
    { title: "Event", key: "event", render: (_, r) => r.event || "—" },
    { title: "Subject", key: "subject", render: (_, r) => r.subject },
    { title: "Status", key: "status", render: (_, r) => <span><StatusBadge tone={TONE[r.status][0]} icon={null} size="sm">{TONE[r.status][1]}</StatusBadge>{r.error && <><br /><small className={styles.muted}>{r.error}</small></>}</span> },
    { title: "Tries", key: "attempts", render: (_, r) => r.attempts },
    {
      title: <span className="sr-only">Actions</span>,
      key: "a",
      hideable: false,
      render: (_, r) => (
        <span className={styles.actions} style={{ justifyContent: "flex-start" }}>
          {r.status === "failed" && <Button size="xs" variant="secondary" onClick={() => act(() => retryEmail(r.id), (x) => (x.status === "sent" ? "Resent" : `Still failing: ${x.error}`))}>Retry</Button>}
          <Button size="xs" variant="ghost" onClick={() => act(() => markEmailInvalid(r.to, !r.invalid), r.invalid ? "Address restored" : "Marked invalid — no more emails to it")}>{r.invalid ? "Mark valid" : "Mark invalid"}</Button>
        </span>
      ),
    },
  ];
  return (
    <>
      <PageHeader title={failedOnly ? "Failed emails" : "Email log"} description={failedOnly ? "Emails the provider refused. Retry them, or mark an address invalid after a bounce." : "Every email the platform sent or tried to send. Bodies never contain clinical details."} />
      <div className={styles.toolbar}>
        <SearchField id="email-search" aria-label="Search recipient" placeholder="Search recipient" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} />
        {data && <span className={styles.muted}>{data.failed} failed in total</span>}
      </div>
      {!data ? <SkeletonLines lines={6} /> : <DataTable columns={columns} data={data.items} empty={{ icon: "mails", title: failedOnly ? "No failed emails" : "No emails yet" }} pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: setPage } : false} />}
    </>
  );
}
