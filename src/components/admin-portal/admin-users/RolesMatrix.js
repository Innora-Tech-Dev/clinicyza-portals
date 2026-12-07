"use client";

import { useState } from "react";
import { App, Checkbox, Input, Modal } from "antd";
import { createRole, saveRoles } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import styles from "./adminUsers.module.css";

const CHAT_LEVELS = ["chat:post", "chat:moderate"];

/** Roles × modules permission matrix (Admin p.25). Super admin is locked; chat post/moderate need chat read. */
export default function RolesMatrix({ data, onSaved }) {
  const { message } = App.useApp();
  const [draft, setDraft] = useState(null); // { roleKey: Set(permissions) }
  const [saving, setSaving] = useState(false);
  const [newRole, setNewRole] = useState(null);

  if (!data) {
    return (
      <section className={styles.card}>
        <SkeletonLines lines={8} />
      </section>
    );
  }

  const current = (key) => draft?.[key] ?? new Set(data.roles.find((r) => r.key === key).permissions);
  const dirty = draft && data.roles.some((r) => !r.locked && [...current(r.key)].sort().join() !== [...r.permissions].sort().join());

  const toggle = (role, perm, checked) => {
    const next = new Set(current(role.key));
    if (checked) {
      next.add(perm);
      if (CHAT_LEVELS.includes(perm)) next.add("chat:read");
    } else {
      next.delete(perm);
      if (perm === "chat:read") CHAT_LEVELS.forEach((p) => next.delete(p));
    }
    setDraft({ ...(draft ?? {}), [role.key]: next });
  };

  const save = async () => {
    setSaving(true);
    try {
      const roles = data.roles.filter((r) => !r.locked).map((r) => ({ key: r.key, permissions: [...current(r.key)] }));
      const res = await saveRoles(roles);
      onSaved(res.data);
      setDraft(null);
      message.success(res.data.updated.length ? `Saved ${res.data.updated.length} role${res.data.updated.length === 1 ? "" : "s"}` : "No changes to save");
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const addRole = async () => {
    try {
      const res = await createRole({ name: newRole, permissions: ["dashboard"] });
      onSaved(res.data);
      setNewRole(null);
      message.success("Role created — choose its permissions, then save.");
    } catch (e) {
      message.error(e.message);
    }
  };

  return (
    <section className={styles.card}>
      <header className={styles.cardHead}>
        <h3>Role permissions</h3>
        <div className={styles.cardTools}>
          <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => setNewRole("")}>New role</Button>
          <Button size="sm" disabled={!dirty} loading={saving} onClick={save}>Save changes</Button>
        </div>
      </header>
      <div className={styles.matrixScroll}>
        <table className={styles.matrix}>
          <thead>
            <tr>
              <th scope="col">Module</th>
              {data.roles.map((r) => (
                <th key={r.key} scope="col">{r.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.permissions.map((p) => (
              <tr key={p.key}>
                <th scope="row">{p.label}</th>
                {data.roles.map((r) => (
                  <td key={r.key}>
                    <Checkbox
                      checked={current(r.key).has(p.key)}
                      disabled={r.locked}
                      aria-label={`${r.name}: ${p.label}`}
                      onChange={(e) => toggle(r, p.key, e.target.checked)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.note}>Super admin permissions are locked. Chat: post and Chat: moderate require Chat: read.</p>

      <Modal
        open={newRole !== null}
        title="New role"
        okText="Create role"
        onOk={addRole}
        okButtonProps={{ disabled: !newRole || newRole.trim().length < 2 }}
        onCancel={() => setNewRole(null)}
        destroyOnHidden
      >
        <label htmlFor="new-role" className={styles.fieldLabel}>Role name</label>
        <Input id="new-role" value={newRole ?? ""} onChange={(e) => setNewRole(e.target.value)} placeholder="e.g. Quality reviewer" maxLength={60} autoFocus />
      </Modal>
    </section>
  );
}
