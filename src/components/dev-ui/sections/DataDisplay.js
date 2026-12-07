import AvatarNameCell, { AvatarStack } from "@/ui-components/data-display/AvatarNameCell";
import DeltaChip from "@/ui-components/data-display/DeltaChip";
import KpiCard from "@/ui-components/data-display/KpiCard";
import StatusBadge, { STATUS_PRESETS } from "@/ui-components/data-display/StatusBadge";
import Timeline, { AuditRow } from "@/ui-components/data-display/Timeline";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

export default function DataDisplay() {
  return (
    <Section id="data-display" title="Badges, KPIs & timelines" refs="Admin p.1, p.4">
      <Demo label="Status badges (icon + word, never colour alone)" wide>
        <div className={styles.row}>
          {Object.keys(STATUS_PRESETS).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </Demo>
      <Demo label="Delta chips · avatar + name cell">
        <div className={styles.row}>
          <DeltaChip value={12.4} />
          <DeltaChip value={-3.1} />
          <DeltaChip value={0} />
          <DeltaChip value={18} unit="s" upIsGood={false} />
          <DeltaChip value={-0.3} unit="pt" upIsGood={false} />
        </div>
        <div className={styles.row}>
          <AvatarNameCell name="Dr. Marco Bellini" subtitle="General practice · Milan" online />
          <AvatarStack names={["Dr. Marco Bellini", "Laura Conti"]} />
        </div>
      </Demo>
      <Demo label="KPI cards · loading · highlight" wide>
        <div className={styles.grid4}>
          <KpiCard label="Revenue today" value="€18,420" delta={{ value: 12.4 }} comparison="vs €16,388 yesterday" trend={[3, 4, 3.4, 5, 4.6, 5.8, 6.4]} />
          <KpiCard label="Avg wait" value="4m 12s" delta={{ value: 18, unit: "s", upIsGood: false }} trend={[5, 4, 4.4, 4.2, 4.6, 4.1, 4.2]} />
          <KpiCard label="Walk-ins today" value="9" comparison="3 waiting now" highlight="warning" />
          <KpiCard label="Revenue today" loading />
        </div>
      </Demo>
      <Demo label="Timeline & audit log">
        <Timeline
          items={[
            { title: "Booked · paid €45.00", time: "2 Nov 2026 · 18:04 CET" },
            { title: "Reminder sent (email + in-app)", time: "9 Nov 2026 · 10:30 CET", state: "current" },
            { title: "Patient joined call", time: "10 Nov 2026 · 10:29 CET", state: "success" },
            { title: "Documents sent · prescription", detail: "Pending", state: "pending" },
          ]}
        />
        <AuditRow actor="Sofia Romano" action="hid a message in" target="Bellini ↔ Conti" reason="shared phone number" ip="85.20.14.3" time="09:42 CET" />
      </Demo>
    </Section>
  );
}
