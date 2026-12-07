import { Select } from "antd";
import Field from "./Field";

/** Multi-select (e.g. "Specialties", "Licensed countries"). Chosen values show as removable tags. */
export default function MultiSelectField({ label, id, message, status, required, fieldClassName, ...selectProps }) {
  return (
    <Field label={label} htmlFor={id} message={message} status={status} required={required} className={fieldClassName}>
      <Select
        id={id}
        mode="multiple"
        allowClear
        maxTagCount="responsive"
        optionFilterProp="label"
        status={status === "error" ? "error" : undefined}
        style={{ width: "100%" }}
        {...selectProps}
      />
    </Field>
  );
}
