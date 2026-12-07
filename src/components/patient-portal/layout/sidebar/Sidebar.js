"use client";

import Link from "next/link";
import { Tooltip } from "antd";
import { EMERGENCY } from "@/constants/constants";
import PortalSidebar from "@/components/shared/portal-shell/PortalSidebar";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import Icon from "@/ui-components/icons/Icon";
import styles from "./sidebar.module.css";

/** "+ Book consultation" at the top of the patient sidebar (Patient p.5). */
function BookButton() {
  const { collapsed, menuOpen } = usePortal();
  const rail = collapsed && !menuOpen;
  return (
    <Tooltip title={rail ? "Book consultation" : null} placement="right">
      <Link href="/patient/book" className={`${styles.book} ${rail ? styles.bookRail : ""}`} aria-label="Book consultation">
        <Icon name="plus" size={20} strokeWidth={2.2} />
        {!rail && <span>Book consultation</span>}
      </Link>
    </Tooltip>
  );
}

/** Persistent emergency line (spec §1). */
function EmergencyLine() {
  return (
    <a href={`tel:${EMERGENCY.number}`} className={styles.emergency}>
      <Icon name="phone" size={16} />
      <span>{EMERGENCY.line}</span>
    </a>
  );
}

/** Patient portal sidebar — white, Book button, CARE HUB / HEALTH RECORDS / ACCOUNT. */
export default function Sidebar() {
  return <PortalSidebar label="Patient Portal" top={<BookButton />} footer={<EmergencyLine />} />;
}
