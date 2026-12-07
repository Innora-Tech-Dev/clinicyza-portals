"use client";

import { useEffect, useState } from "react";
import AppointmentDetail from "@/components/shared/appointments/AppointmentDetail";
import CancelModal from "@/components/shared/appointments/CancelModal";
import RescheduleModal from "@/components/shared/appointments/RescheduleModal";
import StatusActions from "@/components/shared/appointments/StatusActions";
import { getAppointment } from "@/services/appointments";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import Drawer from "@/ui-components/feedback/Drawer";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Tooltip from "@/ui-components/feedback/Tooltip";
import styles from "./appointments.module.css";

/** Admin p.12 drawer: timeline, intake, payment, and Reschedule / Cancel / refund / status. */
export default function AdminAppointmentDrawer({ id, onClose, onChanged }) {
  const [state, setState] = useState({ id: null, appt: null, error: null });
  const [modal, setModal] = useState(null);

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    getAppointment("admin", id)
      .then((appt) => !cancelled && setState({ id, appt, error: null }))
      .catch((e) => !cancelled && setState({ id, appt: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const appt = state.id === id ? state.appt : null;
  const changed = (updated) => {
    setState({ id, appt: updated, error: null });
    setModal(null);
    onChanged?.();
  };
  const live = appt && ["CONFIRMED", "IN_SESSION"].includes(appt.status);

  return (
    <>
      <Drawer open={Boolean(id)} onClose={onClose} eyebrow="Appointment" title={appt?.number ?? "Loading…"} width={540}>
        {state.id === id && state.error ? (
          <ErrorState title="Couldn't open this appointment" description={state.error} />
        ) : !appt ? (
          <SkeletonLines lines={8} />
        ) : (
          <AppointmentDetail role="admin" appt={appt}>
            <div className={styles.drawerActions}>
              <Tooltip title={live ? null : "Observers can join a confirmed or in-session consultation"}>
                <span>
                  <Button size="sm" iconLeft="video" disabled={!live} href={live ? `/admin/call/${appt.id}` : undefined}>
                    Join as observer
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title="Chat monitor arrives with the chat system">
                <span>
                  <Button size="sm" variant="secondary" disabled>Open chat</Button>
                </span>
              </Tooltip>
              {appt.status === "CONFIRMED" && (
                <Button size="sm" variant="secondary" onClick={() => setModal("reschedule")}>
                  Reschedule
                </Button>
              )}
              {live && (
                <Button size="sm" variant="secondary" className={styles.danger} onClick={() => setModal("cancel")}>
                  Cancel / refund
                </Button>
              )}
              <StatusActions role="admin" appt={appt} onChanged={changed} label="Status" />
            </div>
          </AppointmentDetail>
        )}
      </Drawer>
      <CancelModal role="admin" appointment={appt} open={modal === "cancel"} onClose={() => setModal(null)} onDone={changed} />
      <RescheduleModal role="admin" appointment={appt} open={modal === "reschedule"} onClose={() => setModal(null)} onDone={changed} />
    </>
  );
}
