"use client";

import { useState } from "react";
import Button from "@/ui-components/buttons/Button";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer, { DetailList } from "@/ui-components/feedback/Drawer";
import Tooltip from "@/ui-components/feedback/Tooltip";
import { UndoToast, useToast } from "@/ui-components/feedback/Toast";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import FileDropzone from "@/ui-components/upload/FileDropzone";
import NotificationList from "@/ui-components/shell/NotificationList";
import { NOTIFICATIONS } from "../sampleData";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

export default function Feedback() {
  const toast = useToast();
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [suspend, setSuspend] = useState(false);
  const [files, setFiles] = useState([{ name: "medical_licence_bellini.pdf", progress: 68 }]);

  return (
    <Section id="feedback" title="Overlays, feedback & upload" refs="Admin p.1, p.7 · Patient p.9">
      <Demo label="Drawer · confirm · type-to-confirm · toast with undo">
        <div className={styles.row}>
          <Button size="sm" variant="secondary" onClick={() => setDrawer(true)}>Open drawer</Button>
          <Button size="sm" variant="secondary" onClick={() => setConfirm(true)}>Confirm dialog</Button>
          <Button size="sm" variant="destructive" onClick={() => setSuspend(true)}>Suspend doctor…</Button>
          <Button size="sm" variant="secondary" onClick={() => toast.withUndo("Refund of €45.00 issued for APT-20481", () => toast.info("Refund undone"))}>
            Toast with undo
          </Button>
          <Tooltip title="Tooltips explain disabled actions">
            <span>
              <Button size="sm" disabled>Message</Button>
            </span>
          </Tooltip>
        </div>
        <UndoToast title="Refund of €45.00 issued for APT-20481" onUndo={() => {}} />
      </Demo>
      <Demo label="Empty · error · skeleton">
        <div className={styles.grid2}>
          <div className={styles.panel}>
            <EmptyState icon="calendar" title="Nothing here yet" description="No appointments match these filters." action={<Button size="sm" variant="secondary">Clear filters</Button>} />
          </div>
          <div className={styles.panel}>
            <ErrorState title="Couldn’t load payments" description="Revolut didn’t respond in time." errorRef="ERR-7731" onRetry={() => {}} />
          </div>
        </div>
        <SkeletonLines lines={3} />
      </Demo>
      <Demo label="File upload">
        <FileDropzone
          files={files}
          onFiles={(list) => setFiles((f) => [...f, ...list.map((x) => ({ name: x.name, done: true }))])}
          onRemove={(file) => setFiles((f) => f.filter((x) => x.name !== file.name))}
        />
      </Demo>
      <Demo label="Notifications dropdown (content)">
        <div className={styles.panel}>
          <NotificationList items={NOTIFICATIONS} filters={["All", "Mentions", "System"]} viewAllHref="#" />
        </div>
      </Demo>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        eyebrow="Appointment"
        title="APT-20481"
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => setDrawer(false)}>Close</Button>
            <Button size="sm">Open appointment</Button>
          </>
        }
      >
        <DetailList
          items={[
            { label: "Patient", value: "Laura Conti" },
            { label: "Doctor", value: "Dr. Marco Bellini" },
            { label: "Status", value: <StatusBadge status="in_session" /> },
            { label: "Paid", value: <span className="tabular">€45.00 · Visa ••4242</span> },
          ]}
        />
      </Drawer>
      <ConfirmModal open={confirm} title="Reschedule appointment?" onCancel={() => setConfirm(false)} onConfirm={() => setConfirm(false)}>
        Laura Conti and Dr. Bellini will both be emailed the new time.
      </ConfirmModal>
      <ConfirmModal
        open={suspend}
        destructive
        confirmWord="SUSPEND"
        title="Suspend doctor"
        confirmText="Suspend"
        onCancel={() => setSuspend(false)}
        onConfirm={() => setSuspend(false)}
      >
        Upcoming appointments will be cancelled. Type <strong>SUSPEND</strong> to confirm.
      </ConfirmModal>
    </Section>
  );
}
