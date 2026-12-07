"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { saveBlob } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { exportSubscribers, listSubscribers } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import KpiCard from "@/ui-components/data-display/KpiCard";
import SearchField from "@/ui-components/inputs/SearchField";
import Tabs from "@/ui-components/navigation/Tabs";
import DataTable from "@/ui-components/table/DataTable";
import ContentStatus from "../contentStatus";
import styles from "../websiteContent.module.css";

const TABS = [
  { key: "", label: "All" },
  { key: "subscribed", label: "Subscribed" },
  { key: "pending", label: "Pending opt-in" },
  { key: "unsubscribed", label: "Unsubscribed" },
];
const PAGE_SIZE = 50;

/** Admin › Website content › Newsletter subscribers (Admin p.41): table + CSV export. */
export default function NewsletterMain() {
  return (
    <PermissionGate permission="website_content">
      <Newsletter />
    </PermissionGate>
  );
}

function Newsletter() {
  const { message } = App.useApp();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      listSubscribers({ status, search, page })
        .then((d) => active && (setData(d), setError(null)))
        .catch((e) => active && setError(e.message));
    }, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [status, search, page, version]);

  const download = async () => {
    setExporting(true);
    try {
      saveBlob(await exportSubscribers({ status }), `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      message.error(e.message);
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { title: "Email", dataIndex: "email", key: "email" },
    { title: "Language", dataIndex: "language", key: "language", width: 110 },
    { title: "Source", dataIndex: "source", key: "source" },
    { title: "Subscribed", dataIndex: "subscribedAt", key: "subscribedAt", render: (v) => <span className="tabular">{dateTime(v)}</span> },
    { title: "Status", dataIndex: "status", key: "status", render: (v) => <ContentStatus status={v} /> },
  ];

  return (
    <>
      <PageHeader
        title="Newsletter subscribers"
        description="Double opt-in: people join after confirming the link we email them."
        actions={
          <Button size="sm" variant="secondary" iconLeft="download" loading={exporting} onClick={download}>
            Export CSV
          </Button>
        }
      />
      <div className={styles.kpis}>
        <KpiCard label="Subscribed" value={data?.stats.subscribed?.toLocaleString("en-IE") ?? "—"} loading={!data && !error} />
        <KpiCard label="New this week" value={data ? `+${data.stats.thisWeek}` : "—"} loading={!data && !error} />
        <KpiCard label="Open rate" value="—" comparison="Tracked once newsletters are sent (M11)" loading={!data && !error} />
      </div>
      <DataTable
        title={<Tabs items={TABS} value={status} onChange={(s) => { setStatus(s); setPage(1); }} ariaLabel="Subscriber status" />}
        toolbar={<SearchField id="nl-search" placeholder="Search email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search subscribers" />}
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={reload}
        pagination={{ current: page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        empty={{ icon: "mails", title: "No subscribers yet", description: "People who sign up on the website appear here." }}
      />
    </>
  );
}
