import { PORTALS } from "@/constants/portals";
import PortalShell from "@/components/shared/portal-shell/PortalShell";
import Navbar from "./layout/navbar/Navbar";
import Sidebar from "./layout/sidebar/Sidebar";

/** Admin "Control Center" shell — sidebar + top bar + ⌘K palette around every signed-in admin page. */
export default function AdminPortalMain({ children }) {
  return (
    <PortalShell portal={PORTALS.admin} sidebar={<Sidebar />} navbar={<Navbar />} palette>
      {children}
    </PortalShell>
  );
}
