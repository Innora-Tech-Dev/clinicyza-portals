"use client";

import { useCallback, useEffect, useState } from "react";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { listApplications } from "@/services/admin";
import Tabs from "@/ui-components/navigation/Tabs";
import ErrorState from "@/ui-components/feedback/ErrorState";
import ApplicationReview from "./ApplicationReview";
import ReviewQueue from "./ReviewQueue";
import styles from "./applications.module.css";

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

/** Admin › Doctors › Applications (Admin p.23): review queue · documents · checklist & decision. */
export default function DoctorApplicationsMain() {
  return (
    <PermissionGate permission="doctors">
      <Applications />
    </PermissionGate>
  );
}

function Applications() {
  const [filter, setFilter] = useState("open");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  // Deep link from the dashboard: ?open=<id> opens the record (wireframe p.3)
  useEffect(() => {
    const open = new URLSearchParams(window.location.search).get("open");
    if (!open) return undefined;
    const t = setTimeout(() => setSelected(open), 0);
    return () => clearTimeout(t);
  }, []);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    listApplications(filter === "all" ? {} : { status: filter })
      .then((d) => {
        if (!active) return;
        setData(d);
        setError(null);
        setSelected((current) => current ?? d.items[0]?.id ?? null);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [filter, version]);

  if (error) return <ErrorState title="Couldn't load applications" description={error} onRetry={reload} />;

  return (
    <div className={styles.page}>
      <Tabs
        items={FILTERS.map((f) => ({ ...f, count: f.key === "open" ? data?.pending : undefined }))}
        value={filter}
        onChange={(k) => {
          setFilter(k);
          setSelected(null);
          setData(null);
        }}
        ariaLabel="Application status"
      />
      <div className={styles.layout}>
        <ReviewQueue items={data?.items} pending={data?.pending} selected={selected} onSelect={setSelected} />
        {selected ? (
          <ApplicationReview key={selected} id={selected} onChanged={reload} />
        ) : (
          <div className={styles.emptyPane}>{data && !data.items.length ? "No applications here." : "Choose an application to review."}</div>
        )}
      </div>
    </div>
  );
}
