import { Select } from "antd";
import Field from "./Field";

/**
 * Free tag input (e.g. blog keywords, flag keywords): type and press Enter or comma.
 * value / onChange work with string arrays.
 */
export default function TagInput({ label, id, message, status, required, fieldClassName, placeholder = "Type and press Enter", ...selectProps }) {
  return (
    <Field label={label} htmlFor={id} message={message} status={status} required={required} className={fieldClassName}>
      <Select
        id={id}
        mode="tags"
        tokenSeparators={[","]}
        open={false}
        suffix={null}
        placeholder={placeholder}
        status={status === "error" ? "error" : undefined}
        style={{ width: "100%" }}
        {...selectProps}
      />
    </Field>
  );
}
