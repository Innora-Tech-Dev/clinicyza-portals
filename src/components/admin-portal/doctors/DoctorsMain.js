"use client";
/* eslint-disable @next/next/no-img-element -- photos and signatures are API uploads / blob: URLs, not static assets */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { listApplications, listDoctors } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import Avatar from "@/ui-components/cards/Avatar";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import SearchField from "@/ui-components/inputs/SearchField";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import { countryName } from "../catalogue/catalogueOptions";
import { DoctorStatusBadge, ONLINE } from "./doctorStatus";
import styles from "./doctors.module.css";

export const doctorHref = (id) => `/admin/doctors/all/${id}`;

/** Admin › People › Doctors › All doctors (Admin p.22): cards or table, filters, online status. */
export default function DoctorsMain() {
  return (
    <PermissionGate permission="doctors">
      <Doctors />
    </PermissionGate>
  );
}

function Photo({ doctor }) {
  const online = ONLINE[doctor.online] ?? ONLINE.offline;
  return (
    <span className={styles.avatarWrap}>
      {doctor.photoUrl ? <img src={doctor.photoUrl} alt="" className={styles.photo} /> : <Avatar name={doctor.name} size="lg" />}
      <span className={`${styles.presence} ${styles[online.className]}`} aria-hidden="true" />
    </span>
  );
}

function Doctors() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [pendingApps, setPendingApps] = useState(null);
  const [filters, setFilters] = useState({ search: "", status: "", specialty: "", country: "", online: "" });
  const [view, setView] = useState("cards");

  const load = useCallback((f) => listDoctors(f).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    const t = setTimeout(() => load(filters), filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [filters, load]);
  useEffect(() => {
    listApplications({ status: "open" })
      .then((d) => setPendingApps(d.pending ?? null))
      .catch(() => {});
  }, []);

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const s = data?.summary;
  const description = s
    ? [`${s.active} active`, `${s.pending} pending verification`, `${s.suspended} suspended`, s.averageRating != null ? `${s.averageRating} average rating` : null].filter(Boolean).join(" · ")
    : "Every doctor on the platform.";

  const columns = [
    { title: "Doctor", key: "name", render: (_, d) => <Link href={doctorHref(d.id)} className={styles.name} style={{ fontSize: 14 }}>{d.name}</Link> },
    { title: "Specialty", dataIndex: "specialty", key: "specialty", render: (v) => v || "—" },
    { title: "Based in", key: "city", render: (_, d) => [d.city, d.country].filter(Boolean).join(", ") || "—" },
    { title: "Licensed in", key: "countries", render: (_, d) => d.licensedCountries.join(", ") || "—" },
    { title: "Status", key: "status", render: (_, d) => <DoctorStatusBadge status={d.status} /> },
    { title: "Online", key: "online", render: (_, d) => ONLINE[d.online]?.label },
    { title: "Services", dataIndex: "services", key: "services", align: "right", render: (v) => <span className="tabular">{v}</span> },
    { title: "Rating", key: "rating", align: "right", render: (_, d) => (d.rating != null ? `★ ${d.rating}` : "—") },
  ];

  return (
    <>
      <PageHeader
        title="Doctors"
        description={description}
        actions={
          <Button size="sm" variant="secondary" href="/admin/doctors/applications">
            Applications{pendingApps ? ` · ${pendingApps}` : ""}
          </Button>
        }
      />
      <div className={styles.toolbar}>
        <SearchField id="dr-search" aria-label="Search doctors" placeholder="Name, licence no., specialty" value={filters.search} onChange={set("search")} />
        <SelectField id="dr-status" aria-label="Status" value={filters.status} onChange={set("status")} options={[{ value: "", label: "All statuses" }, { value: "active", label: "Active" }, { value: "pending_verification", label: "Pending verification" }, { value: "suspended", label: "Suspended" }]} style={{ width: 190 }} />
        <SelectField id="dr-specialty" aria-label="Specialty" value={filters.specialty} onChange={set("specialty")} options={[{ value: "", label: "All specialties" }, ...(s?.specialties ?? []).map((x) => ({ value: x, label: x }))]} style={{ width: 190 }} />
        <SelectField id="dr-country" aria-label="Country" value={filters.country} onChange={set("country")} options={[{ value: "", label: "All countries" }, ...["IT", "ES", "FR", "DE", "PT", "IE", "BE", "AT", "NL"].map((c) => ({ value: c, label: countryName(c) }))]} style={{ width: 160 }} />
        <Button size="sm" variant={filters.online ? "primary" : "secondary"} aria-pressed={Boolean(filters.online)} onClick={() => set("online")(filters.online ? "" : "yes")}>
          Online now
        </Button>
        <span className={styles.push}>
          <Segmented value={view} onChange={setView} options={[{ value: "cards", label: "Cards" }, { value: "table", label: "Table" }]} />
        </span>
      </div>

      {error ? (
        <ErrorState title="Couldn't load doctors" description={error} onRetry={() => load(filters)} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : view === "table" ? (
        <DataTable columns={columns} data={data.items} empty={{ icon: "stetho", title: "No doctors match", description: "Try another filter." }} />
      ) : !data.items.length ? (
        <EmptyState icon="stetho" title="No doctors match" description="Try another search or filter. New doctors join through Applications." />
      ) : (
        <div className={styles.cards}>
          {data.items.map((d) => (
            <Link key={d.id} href={doctorHref(d.id)} className={styles.card}>
              <div className={styles.head}>
                <Photo doctor={d} />
                <div>
                  <p className={styles.name}>{d.name}</p>
                  <p className={styles.sub}>{[d.specialty || "Specialty not set", d.city].filter(Boolean).join(" · ")}</p>
                  <p className={styles.onlineLine}>
                    <i className={styles[ONLINE[d.online]?.className]} aria-hidden="true" />
                    {ONLINE[d.online]?.label}
                  </p>
                </div>
              </div>
              <div className={styles.chips}>
                <DoctorStatusBadge status={d.status} />
                {d.licensedCountries.map((c) => (
                  <span key={c} className={styles.chip} title={`Licensed in ${countryName(c)}`}>{c}</span>
                ))}
              </div>
              <div className={styles.stats}>
                <div>
                  <strong className="tabular">
                    <Icon name="star" size={14} /> {d.rating ?? "—"}
                  </strong>
                  <span>rating</span>
                </div>
                <div>
                  <strong className="tabular">{d.consultations.toLocaleString()}</strong>
                  <span>consults</span>
                </div>
                <div>
                  <strong className="tabular">{d.services}</strong>
                  <span>services</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
