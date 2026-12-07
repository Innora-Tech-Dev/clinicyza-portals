"use client";

import { App, Dropdown, Select } from "antd";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import { timeAgo } from "@/lib/format";
import { updateStaff } from "@/services/admin";
import AvatarNameCell from "@/ui-components/data-display/AvatarNameCell";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Icon from "@/ui-components/icons/Icon";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./adminUsers.module.css";

/** Staff list: name, role (changeable), 2FA, last active, status. */
export default function StaffTable({ staff, roles, error, onRetry, onChanged }) {
  const { message, modal } = App.useApp();
  const { user: me } = usePortal();

  const save = async (row, patch, success) => {
    try {
      await updateStaff(row.id, patch);
      message.success(success);
      onChanged();
    } catch (e) {
      message.error(e.message);
    }
  };

  const columns = [
    { title: "Name", key: "name", render: (_, s) => <AvatarNameCell name={s.name} subtitle={s.email} size="sm" /> },
    {
      title: "Role",
      key: "role",
      render: (_, s) =>
        s.id === me?.id ? (
          <span className={styles.rolePill}>{s.adminRoleName}</span>
        ) : (
          <Select
            size="small"
            variant="borderless"
            className={styles.roleSelect}
            value={s.adminRole}
            popupMatchSelectWidth={false}
            aria-label={`Role for ${s.name}`}
            options={(roles ?? []).map((r) => ({ value: r.key, label: r.name }))}
            onChange={(value) =>
              modal.confirm({
                title: `Change ${s.name}'s role?`,
                content: `They'll get the permissions of ${roles.find((r) => r.key === value)?.name} immediately.`,
                okText: "Change role",
                onOk: () => save(s, { adminRole: value }, "Role updated"),
              })
            }
          />
        ),
    },
    {
      title: "2FA",
      key: "2fa",
      render: (_, s) => <StatusBadge tone={s.twoFactorEnabled ? "success" : "warning"} icon={s.twoFactorEnabled ? "check" : "alert"} size="sm">{s.twoFactorEnabled ? "On" : "Off"}</StatusBadge>,
    },
    {
      title: "Last active",
      key: "last",
      render: (_, s) => (s.status === "invited" ? <span className={styles.muted}>Invite sent</span> : timeAgo(s.lastLoginAt)),
    },
    {
      title: "Status",
      key: "status",
      render: (_, s) =>
        s.status === "suspended" ? <StatusBadge tone="danger" icon="ban" size="sm">Suspended</StatusBadge> : s.status === "invited" ? <StatusBadge tone="info" icon="mail" size="sm">Invited</StatusBadge> : <StatusBadge status="active" size="sm" />,
    },
    {
      title: "",
      key: "menu",
      hideable: false,
      align: "right",
      render: (_, s) =>
        s.id === me?.id ? null : (
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [s.status === "suspended" ? { key: "reactivate", label: "Reactivate" } : { key: "suspend", label: "Suspend", danger: true }],
              onClick: ({ key }) =>
                key === "suspend"
                  ? modal.confirm({
                      title: `Suspend ${s.name}?`,
                      content: "They're signed out everywhere and can't sign in until reactivated.",
                      okText: "Suspend",
                      okButtonProps: { danger: true },
                      onOk: () => save(s, { isActive: false }, "Staff member suspended"),
                    })
                  : save(s, { isActive: true }, "Staff member reactivated"),
            }}
          >
            <button type="button" className={styles.more} aria-label={`Actions for ${s.name}`}>
              <Icon name="more" size={18} />
            </button>
          </Dropdown>
        ),
    },
  ];

  return (
    <DataTable
      title="Staff"
      columns={columns}
      data={staff ?? []}
      loading={!staff && !error}
      error={error}
      onRetry={onRetry}
      showTools={false}
      pagination={{ pageSize: 12 }}
      empty={{ icon: "users", title: "No staff yet", description: "Invite your first team member." }}
    />
  );
}
