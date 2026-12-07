"use client";

import { useEffect, useState } from "react";
import { App } from "antd";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { clinicConfig, clinicPatients, clinicRegister } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import TextField from "@/ui-components/inputs/TextField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "../ops/ops.module.css";

/** Clinic patients (Admin p.46) or `mode="new"` front-desk registration (Admin p.47). */
export default function ClinicPatients({ mode = "list" }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [items, setItems] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "", gender: "female", country: "IT", location: "", allergies: [], medications: [] });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (mode === "list") {
      const t = setTimeout(() => clinicPatients({ search }).then(setItems).catch(() => setItems([])), search ? 250 : 0);
      return () => clearTimeout(t);
    }
    clinicConfig().then((c) => (setCfg(c), setF((x) => ({ ...x, location: c.locations[0]?.key ?? "" })))).catch(() => {});
    return undefined;
  }, [mode, search]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  if (mode === "new") {
    return (
      <>
        <PageHeader title="New clinic patient" description="Register a walk-in patient. They get an email to set their own password and can then use the patient portal." />
        <section className={styles.card}>
          <div className={styles.form}>
            <TextField id="np-first" label="First name" value={f.firstName} onChange={set("firstName")} />
            <TextField id="np-last" label="Last name" value={f.lastName} onChange={set("lastName")} />
            <TextField id="np-email" label="Email" type="email" value={f.email} onChange={set("email")} />
            <TextField id="np-phone" label="Phone" value={f.phone} onChange={set("phone")} />
            <TextField id="np-dob" label="Date of birth" type="date" value={f.dateOfBirth} onChange={set("dateOfBirth")} />
            <SelectField id="np-gender" label="Gender" value={f.gender} onChange={set("gender")} options={[["female", "Female"], ["male", "Male"], ["other", "Other"]].map(([value, label]) => ({ value, label }))} />
            <SelectField id="np-country" label="Country" value={f.country} onChange={set("country")} options={["IT", "ES", "FR", "DE"].map((c) => ({ value: c, label: c }))} />
            <SelectField id="np-loc" label="Registered at" value={f.location || undefined} onChange={set("location")} options={(cfg?.locations ?? []).map((l) => ({ value: l.key, label: l.name }))} />
            <TagInput id="np-allergies" label="Allergies" value={f.allergies} onChange={set("allergies")} />
            <TagInput id="np-meds" label="Current medications" value={f.medications} onChange={set("medications")} />
          </div>
          <div className={styles.actions} style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <Button loading={busy} disabled={!f.firstName || !f.lastName || !f.email || !f.phone || !f.dateOfBirth} onClick={async () => {
              setBusy(true);
              try {
                await clinicRegister(f);
                message.success("Patient registered — password email sent");
                router.push("/admin/physical-clinic/patients");
              } catch (e) {
                message.error(e.details?.[0]?.message ?? e.message);
              } finally {
                setBusy(false);
              }
            }}>Register patient</Button>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Clinic patients" description="Patients registered at a clinic or with in-person visits." actions={<Button iconLeft="userPlus" href="/admin/physical-clinic/new-patient">New patient</Button>} />
      <div className={styles.toolbar}><SearchField id="cp-search" aria-label="Search" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {!items ? <SkeletonLines lines={5} /> : <DataTable columns={[{ title: "Patient", key: "n", render: (_, p) => <span><strong>{p.name}</strong><br /><small className={styles.muted}>{p.email} · {p.phone}</small></span> }, { title: "Registered at", key: "r", render: (_, p) => p.registeredAt ?? "Online" }, { title: "In-person visits", key: "v", render: (_, p) => p.visits }, { title: "Last visit", key: "l", render: (_, p) => (p.lastVisit ? dayOnly(p.lastVisit) : "—") }, { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, p) => <Button size="xs" variant="secondary" href={`/admin/patients/all/${p.id}`}>Open</Button> }]} data={items} empty={{ icon: "hospital", title: "No clinic patients yet" }} />}
    </>
  );
}
