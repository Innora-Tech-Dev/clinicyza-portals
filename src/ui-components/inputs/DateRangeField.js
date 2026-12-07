import { DatePicker } from "antd";
import Icon from "@/ui-components/icons/Icon";
import Field from "./Field";
import styles from "./inputs.module.css";

/** Date range (e.g. "1 Nov – 10 Nov 2026" in filter bars and reports). */
export default function DateRangeField({ label, id, message, status, required, fieldClassName, format = "D MMM YYYY", ...pickerProps }) {
  return (
    <Field label={label} htmlFor={id} message={message} status={status} required={required} className={fieldClassName}>
      <DatePicker.RangePicker
        id={id}
        format={format}
        prefix={<Icon name="calendar" size={18} className={styles.prefixIcon} />}
        suffix={null}
        separator="–"
        status={status === "error" ? "error" : undefined}
        style={{ width: "100%" }}
        {...pickerProps}
      />
    </Field>
  );
}
