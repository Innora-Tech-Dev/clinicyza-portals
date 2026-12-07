import ChartCard from "@/ui-components/charts/ChartCard";
import ComboChart from "@/ui-components/charts/ComboChart";
import DonutChart from "@/ui-components/charts/DonutChart";
import Heatmap from "@/ui-components/charts/Heatmap";
import HorizontalBars from "@/ui-components/charts/HorizontalBars";
import StackedBar from "@/ui-components/charts/StackedBar";
import { BOOKINGS, HEAT, REVENUE, WEEK } from "../sampleData";
import Section from "../Section";
import styles from "../devUi.module.css";

export default function Charts() {
  return (
    <Section id="charts" title="Charts" refs="Admin p.1, p.4, p.8 · series navy → violet → lavender-300 → success → warning">
      <div className={styles.grid2}>
        <ChartCard title="Line + bar combo" meta="Revenue · bookings">
          <ComboChart labels={WEEK} line={REVENUE} bars={BOOKINGS} formatLine={(v) => `€${v.toLocaleString("en-GB")}`} />
        </ChartCard>
        <ChartCard title="Status donut">
          <DonutChart
            centerValue="386"
            centerLabel="today"
            segments={[
              { label: "Completed", value: 241 },
              { label: "Upcoming", value: 98 },
              { label: "In session", value: 33 },
              { label: "Cancelled", value: 14 },
            ]}
          />
        </ChartCard>
        <ChartCard title="Bookings by country">
          <HorizontalBars items={[{ label: "Italy", value: 4812 }, { label: "Spain", value: 3560 }, { label: "France", value: 2671 }, { label: "Germany", value: 1904 }]} />
        </ChartCard>
        <ChartCard title="Visit reasons this month">
          <HorizontalBars
            variant="violet"
            valuePosition="top"
            max={100}
            format={(v) => `${v}%`}
            items={[{ label: "GP check", value: 38 }, { label: "Vaccination", value: 24 }, { label: "Skin check", value: 12 }]}
          />
        </ChartCard>
        <ChartCard title="Stacked bar" meta="Consultations by outcome">
          <StackedBar series={["Resolved", "Follow-up", "Referred"]} rows={[{ label: "This week", values: [210, 120, 40] }, { label: "Last week", values: [190, 140, 30] }]} />
        </ChartCard>
        <ChartCard title="Heatmap · day × hour" meta="08–20 CET">
          <Heatmap values={HEAT} rowLabels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]} colLabels={Array.from({ length: 13 }, (_, i) => String(8 + i).padStart(2, "0"))} />
        </ChartCard>
      </div>
    </Section>
  );
}
