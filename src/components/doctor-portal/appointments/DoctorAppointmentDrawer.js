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

/** One appointment in the doctor portal: intake, timeline and status actions (Doctor p.15 "Open"). */
export default function DoctorAppointmentDrawer({ id, onClose, onChanged }) {
  const [state, setState] = useState({ id: null, appt: null, error: null });
  const [modal, setModal] = useState(null);

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    getAppointment("doctor", id)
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

  return (
    <>
      <Drawer
        open={Boolean(id)}
        onClose={onClose}
        eyebrow={appt?.number ?? "Appointment"}
        title={appt ? appt.patient?.name ?? "Patient" : "Loading…"}
        width={520}
        footer={
          appt && (
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
              <Tooltip title="Patient chat opens in a coming update">
                <span>
                  <Button size="sm" variant="soft" iconLeft="message" disabled>
                    Message
                  </Button>
                </span>
              </Tooltip>
              <Button size="sm" variant="soft" iconLeft="clipboard" href={`/doctor/consultations/${appt.id}`}>
                Open workspace
              </Button>
              {["CONFIRMED", "IN_SESSION"].includes(appt.status) && (
                <Button size="sm" iconLeft="video" href={`/doctor/call/${appt.id}`}>
                  {appt.status === "IN_SESSION" ? "Return to call" : "Join call"}
                </Button>
              )}
              <StatusActions role="doctor" appt={appt} onChanged={changed} onCancel={() => setModal("cancel")} onReschedule={() => setModal("reschedule")} label="Update status" />
            </div>
          )
        }
      >
        {state.id === id && state.error ? <ErrorState title="Couldn't open this appointment" description={state.error} /> : !appt ? <SkeletonLines lines={8} /> : <AppointmentDetail role="doctor" appt={appt} />}
      </Drawer>
      <CancelModal role="doctor" appointment={appt} open={modal === "cancel"} onClose={() => setModal(null)} onDone={changed} />
      <RescheduleModal role="doctor" appointment={appt} open={modal === "reschedule"} onClose={() => setModal(null)} onDone={changed} />
    </>
  );
}
