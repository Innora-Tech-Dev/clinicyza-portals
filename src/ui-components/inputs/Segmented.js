import { Segmented as AntSegmented } from "antd";
import styles from "./inputs.module.css";

/**
 * Segmented control (Admin p.1: "7D · 30D · 90D · 12M"; Density: Comfortable 56 · Compact 40).
 * options: strings or { value, label, icon }.
 */
export default function Segmented({ className = "", ...props }) {
  return <AntSegmented className={`${styles.segmented} ${className}`} {...props} />;
}
