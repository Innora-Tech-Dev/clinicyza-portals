import PortalSidebar from "@/components/shared/portal-shell/PortalSidebar";
import AvailabilityCard from "../availability/AvailabilityCard";

/** Doctor portal sidebar — navy, availability card, grouped navigation from constants/navigation.js. */
export default function Sidebar() {
  return <PortalSidebar label="Doctor Portal" top={<AvailabilityCard />} />;
}
