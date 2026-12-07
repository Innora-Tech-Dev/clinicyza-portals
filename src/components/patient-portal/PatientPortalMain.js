import { EMERGENCY } from "@/constants/constants";
import { PORTALS } from "@/constants/portals";
import JoinNowBar from "@/components/shared/call-alerts/JoinNowBar";
import PortalShell from "@/components/shared/portal-shell/PortalShell";
import Navbar from "./layout/navbar/Navbar";
import Sidebar from "./layout/sidebar/Sidebar";
import styles from "./layout/sidebar/sidebar.module.css";

/** Patient portal shell — white sidebar, top bar, mobile tab bar and the persistent emergency line. */
export default function PatientPortalMain({ children }) {
  return (
    <PortalShell
      portal={PORTALS.patient}
      sidebar={<Sidebar />}
      navbar={<Navbar />}
      topBanner={<JoinNowBar />}
      pageFooter={<p className={styles.footerLine}>{EMERGENCY.line}</p>}
    >
      {children}
    </PortalShell>
  );
}
