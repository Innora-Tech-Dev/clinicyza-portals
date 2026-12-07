"use client";

import { useSyncExternalStore, useState } from "react";
import Segmented from "@/ui-components/inputs/Segmented";
import Buttons from "./sections/Buttons";
import Charts from "./sections/Charts";
import Chat from "./sections/Chat";
import DataDisplay from "./sections/DataDisplay";
import Doctor from "./sections/Doctor";
import Feedback from "./sections/Feedback";
import Forms from "./sections/Forms";
import Foundations from "./sections/Foundations";
import Patient from "./sections/Patient";
import Tables from "./sections/Tables";
import styles from "./devUi.module.css";

const SECTIONS = [
  ["foundations", "Foundations"],
  ["buttons", "Buttons"],
  ["forms", "Form controls"],
  ["data-display", "Badges & KPIs"],
  ["charts", "Charts"],
  ["tables", "Table"],
  ["feedback", "Overlays & feedback"],
  ["doctor", "Doctor"],
  ["patient", "Patient"],
  ["chat", "Chat"],
];

const mounted = () => () => {};

/**
 * /dev/ui — every shared component and state in one page (development only).
 * The portal switch previews each portal's identity (button shape, card radius, canvas, body size).
 */
export default function DevUiMain() {
  const [portal, setPortal] = useState("admin");
  const isClient = useSyncExternalStore(mounted, () => true, () => false);

  return (
    <div className={styles.page} data-portal={portal}>
      <aside className={styles.toc}>
        <p className={styles.tocTitle}>Clinicyza UI</p>
        <p className={styles.tocSub}>Development only · /dev/ui</p>
        <nav aria-label="Sections">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
      </aside>
      <main className={styles.main}>
        <header className={styles.top}>
          <div>
            <p className={styles.eyebrow}>Design system · milestone 2</p>
            <h1>
              Component <span className={styles.accent}>library</span>
            </h1>
          </div>
          <Segmented
            aria-label="Portal identity"
            value={portal}
            onChange={setPortal}
            options={[
              { value: "admin", label: "Admin" },
              { value: "doctor", label: "Doctor" },
              { value: "patient", label: "Patient" },
            ]}
          />
        </header>
        <Foundations />
        <Buttons />
        <Forms />
        <DataDisplay />
        <Charts />
        <Tables />
        <Feedback />
        <Doctor />
        <Patient now={isClient} />
        <Chat />
      </main>
    </div>
  );
}
