"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Checkbox } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import { dateTime, timeAgo } from "@/lib/format";
import { forceLogout, listSessions } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import AvatarNameCell from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Tabs from "@/ui-components/navigation/Tabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./sessions.module.css";

const GROUPS = [
  { key: "doctors", label: "Doctors" },
  { key: "patients", label: "Patients" },
  { key: "staff", label: "Staff" },
];

/** Admin › People › Sessions (Admin p.24): signed-in devices across the platform, with Force logout. */
export default function SessionsMain() {
  return (
    <PermissionGate permission="sessions">
      <Sessions />
    </PermissionGate>
  );
}

function Sessions() {
  const { message } = App.useApp();
  const { user: me } = usePortal();
  const [group, setGroup] = useState("doctors");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [target, setTarget] = useState(null); // session row (or "selected" for bulk)
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [options, setOptions] = useState({ allForUser: true, requirePasswordReset: false });
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    listSessions({ group })
      .then((d) => {
        if (active) {
          setData(d);
          setError(null);
        }
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [group, version]);

  const run = async () => {
    setBusy(true);
    try {
      const ids = target === "selected" ? selectedKeys : [target.id];
      let ended = 0;
      for (const id of ids) ended += (await forceLogout(id, options)).data.ended;
      message.success(`Signed out ${ended} session${ended === 1 ? "" : "s"}.`);
      setTarget(null);
      setSelectedKeys([]);
      reload();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { title: "User", key: "user", render: (_, s) => <AvatarNameCell name={s.user?.name ?? "Deleted user"} subtitle={s.user?.email} size="sm" /> },
    { title: "Device", dataIndex: "device", key: "device" },
    { title: "IP", dataIndex: "ip", key: "ip", render: (v) => <span className="tabular">{v}</span> },
    { title: "Signed in", dataIndex: "signedInAt", key: "signedInAt", sorter: (a, b) => new Date(a.signedInAt) - new Date(b.signedInAt), render: (v) => <span className="tabular">{dateTime(v)}</span> },
    { title: "Last active", dataIndex: "lastActiveAt", key: "lastActiveAt", sorter: (a, b) => new Date(a.lastActiveAt) - new Date(b.lastActiveAt), defaultSortOrder: "descend", render: (v) => timeAgo(v) },
    {
      title: "",
      key: "actions",
      hideable: false,
      align: "right",
      render: (_, s) =>
        s.user?.id === me?.id ? (
          <span className={styles.you}>You</span>
        ) : (
          <Button size="xs" variant="secondary" className={styles.danger} onClick={() => setTarget(s)}>
            Force logout
          </Button>
        ),
    },
  ];

  const stats = data?.stats;
  const who = target === "selected" ? `${selectedKeys.length} selected session${selectedKeys.length === 1 ? "" : "s"}` : target?.user?.name;

  return (
    <>
      <PageHeader
        title="Active sessions"
        description="Signed-in devices across doctors, patients and staff. Force logout ends the session and requires 2-step verification on the next sign-in."
        actions={
          <Button size="sm" variant="secondary" className={styles.danger} disabled={!selectedKeys.length} onClick={() => setTarget("selected")}>
            Force logout selected
          </Button>
        }
      />
      <div className={styles.kpis}>
        <KpiCard label="Active now" value={stats?.activeNow ?? "—"} loading={!data && !error} />
        <KpiCard label="Doctors" value={stats?.doctors ?? "—"} loading={!data && !error} />
        <KpiCard label="Patients" value={stats?.patients ?? "—"} loading={!data && !error} />
        <KpiCard label="Staff" value={stats?.staff ?? "—"} loading={!data && !error} />
      </div>
      <DataTable
        title={<Tabs items={GROUPS} value={group} onChange={(g) => { setGroup(g); setSelectedKeys([]); }} ariaLabel="User type" />}
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={reload}
        rowSelection={{ selectedRowKeys: selectedKeys, onChange: setSelectedKeys, getCheckboxProps: (s) => ({ disabled: s.user?.id === me?.id }) }}
        empty={{ icon: "monitor", title: "No active sessions", description: "Nobody in this group is signed in right now." }}
      />
      <ConfirmModal
        open={Boolean(target)}
        destructive
        title={`Force logout ${who ?? ""}?`}
        confirmText="Force logout"
        loading={busy}
        onCancel={() => setTarget(null)}
        onConfirm={run}
      >
        {target && target !== "selected" && (
          <p className={styles.modalText}>
            This ends the session on <strong>{target.device}</strong> immediately. They&apos;ll be emailed and must pass 2-step verification to sign in again.
          </p>
        )}
        <div className={styles.options}>
          <Checkbox checked={options.allForUser} onChange={(e) => setOptions({ ...options, allForUser: e.target.checked })}>
            Also end all other sessions for this user
          </Checkbox>
          <Checkbox checked={options.requirePasswordReset} onChange={(e) => setOptions({ ...options, requirePasswordReset: e.target.checked })}>
            Require password reset
          </Checkbox>
        </div>
      </ConfirmModal>
    </>
  );
}
