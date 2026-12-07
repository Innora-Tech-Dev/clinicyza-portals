"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { listRoles, listStaff } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import InviteModal from "./InviteModal";
import RolesMatrix from "./RolesMatrix";
import StaffTable from "./StaffTable";
import styles from "./adminUsers.module.css";

/** Admin › People › Admin users & roles (Admin p.25). Every change is written to the audit log. */
export default function AdminUsersMain() {
  return (
    <PermissionGate permission="admin_users">
      <AdminUsers />
    </PermissionGate>
  );
}

function AdminUsers() {
  const [staff, setStaff] = useState(null);
  const [roles, setRoles] = useState(null);
  const [error, setError] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    Promise.all([listStaff(), listRoles()])
      .then(([s, r]) => {
        if (!active) return;
        setStaff(s.items);
        setRoles(r);
        setError(null);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [version]);

  return (
    <>
      <PageHeader
        title="Admin users & roles"
        description={staff && roles ? `${staff.length} staff · ${roles.roles.length} roles. Every change here is written to the audit log.` : "Every change here is written to the audit log."}
        actions={
          <Button size="sm" iconLeft="plus" onClick={() => setInviting(true)} disabled={!roles}>
            Invite staff member
          </Button>
        }
      />
      <div className={styles.layout}>
        <StaffTable staff={staff} roles={roles?.roles} error={error} onRetry={reload} onChanged={reload} />
        <RolesMatrix data={roles} onSaved={(r) => setRoles(r)} />
      </div>
      {roles && <InviteModal open={inviting} roles={roles.roles} onClose={() => setInviting(false)} onInvited={reload} />}
    </>
  );
}
