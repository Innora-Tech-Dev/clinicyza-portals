"use client";

import dayjs from "dayjs";
import DateField from "@/ui-components/inputs/DateField";

/** Date input bound to "YYYY-MM-DD" strings. */
export function Day({ id, label, value, onChange, ...rest }) {
  return <DateField id={id} label={label} format="DD MMM YYYY" value={value ? dayjs(value) : null} onChange={(d) => onChange(d ? d.format("YYYY-MM-DD") : null)} {...rest} />;
}

/** Field-level error message from a 422 (details: [{ field, message }]). */
export const errorFor = (errors, field) => errors?.find((e) => e.field === field || e.field?.endsWith(`.${field}`))?.message;
