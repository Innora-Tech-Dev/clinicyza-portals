"use client";

import { useState } from "react";
import Checkbox from "@/ui-components/inputs/Checkbox";
import DateField from "@/ui-components/inputs/DateField";
import DateRangeField from "@/ui-components/inputs/DateRangeField";
import MultiSelectField from "@/ui-components/inputs/MultiSelectField";
import PhoneField from "@/ui-components/inputs/PhoneField";
import RadioCard from "@/ui-components/inputs/RadioCard";
import SearchField from "@/ui-components/inputs/SearchField";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import Tabs from "@/ui-components/navigation/Tabs";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

const COUNTRY_OPTIONS = ["Italy", "Spain", "France", "Germany", "Portugal"].map((c) => ({ value: c, label: c }));

export default function Forms() {
  const [tab, setTab] = useState("overview");
  const [range, setRange] = useState("30D");
  const [tags, setTags] = useState(["bank transfer", "whatsapp"]);
  return (
    <Section id="forms" title="Form controls" refs="Admin p.1 · spec M1 inputs">
      <Demo label="Text input states">
        <TextField label="Email" id="dv-email" defaultValue="sofia.romano@clinicyza.com" />
        <TextField label="Focused" id="dv-focus" defaultValue="Laura Co" forceState="focus" />
        <TextField label="Licence number" id="dv-err" defaultValue="OMCeOMI 4471" status="error" message="Licence could not be verified with the council registry" />
        <TextField label="Registration" id="dv-ok" defaultValue="OMCeO-MI 41827" status="success" message="Verified" />
      </Demo>
      <Demo label="Select, multi-select, tags">
        <SelectField label="Country" id="dv-country" options={COUNTRY_OPTIONS} placeholder="Choose a country" />
        <MultiSelectField label="Licensed countries" id="dv-multi" options={COUNTRY_OPTIONS} defaultValue={["Italy", "Spain"]} />
        <TagInput label="Flag keywords" id="dv-tags" value={tags} onChange={setTags} />
      </Demo>
      <Demo label="Date, date range, phone, search">
        <DateField label="Date of birth" id="dv-dob" />
        <DateRangeField label="Period" id="dv-range" />
        <PhoneField label="Phone" id="dv-phone" placeholder="300 000 0000" />
        <SearchField label="Search" id="dv-search" placeholder="Search patients, IDs…" />
      </Demo>
      <Demo label="Textarea with counter">
        <TextAreaField label="Reason for visit" id="dv-reason" maxLength={500} placeholder="Describe your symptoms" />
      </Demo>
      <Demo label="Checkbox, radio card, toggle">
        <div className={styles.row}>
          <Checkbox defaultChecked>Checkbox</Checkbox>
          <Toggle label="Toggle on" id="dv-toggle" defaultChecked />
          <Toggle label="Off" id="dv-toggle-off" />
        </div>
        <RadioCard
          ariaLabel="Urgency"
          defaultValue="routine"
          direction="horizontal"
          options={[
            { value: "routine", label: "Routine", description: "Within a few days" },
            { value: "urgent", label: "Urgent", description: "Next slot, usually within 1 hour" },
          ]}
        />
      </Demo>
      <Demo label="Tabs, segmented">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: "overview", label: "Overview" },
            { key: "appointments", label: "Appointments", count: 14 },
            { key: "payments", label: "Payments" },
          ]}
        />
        <Segmented options={["7D", "30D", "90D", "12M"]} value={range} onChange={setRange} />
      </Demo>
    </Section>
  );
}
