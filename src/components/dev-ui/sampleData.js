/** Sample data for /dev/ui — names and IDs match the design files (they become seed data later). */

export const PATIENT = {
  name: "Laura Conti",
  age: 34,
  sex: "F",
  dob: "12 Mar 1992",
  city: "Milan",
  country: "IT",
  nationalId: "CA48210KX",
  patientId: "VP-10392",
  allergies: ["Penicillin"],
};

export const DOCTOR = { name: "Dr. Marco Bellini", registration: "OMCeO-MI 41827" };

export const APPOINTMENTS = [
  { id: "APT-20481", patient: "Laura Conti", doctor: "Dr. Marco Bellini", service: "GP video consultation", time: "10:30", country: "IT", amount: 35, status: "in_session" },
  { id: "APT-20477", patient: "Javier Ruiz", doctor: "Dr. Elena García", service: "Dermatology", time: "11:15", country: "ES", amount: 45, status: "upcoming" },
  { id: "APT-20475", patient: "Amélie Martin", doctor: "Dr. Claire Dubois", service: "Women's health", time: "12:00", country: "FR", amount: 49, status: "upcoming" },
  { id: "APT-20470", patient: "Sophie Keller", doctor: "Dr. Lukas Weber", service: "GP video consultation", time: "09:00", country: "DE", amount: 39, status: "completed" },
  { id: "APT-20466", patient: "Tomás Fernández", doctor: "Dr. Giulia Rossi", service: "GP video consultation", time: "08:30", country: "ES", amount: 35, status: "no_show" },
  { id: "APT-20461", patient: "Paolo Greco", doctor: "Dr. Sara Moretti", service: "Skin & dermatology", time: "08:00", country: "IT", amount: 45, status: "cancelled" },
];

export const NOTIFICATIONS = [
  { id: 1, title: 'Auto-flag: "Payment outside platform" in Bellini ↔ Conti', time: "Chat Monitor · 2 min ago", icon: "flag", tone: "danger", unread: true, category: "System" },
  { id: 2, title: "3 failed payments in the last hour (card_declined)", time: "Revenue · 14 min ago", icon: "card", tone: "warning", unread: true, category: "System" },
  { id: 3, title: "New doctor application: Dr. Lukas Weber (Cardiology, Munich)", time: "Doctors · 1 h ago", icon: "stetho", tone: "lavender", unread: true, category: "Mentions" },
  { id: 4, title: "Revolut settlement of €42,180.00 completed", time: "Revenue · Yesterday", icon: "check", tone: "success", category: "System" },
];

export const WEEK = ["W", "T", "F", "S", "S", "M", "T"];
export const REVENUE = [12400, 13900, 12100, 15800, 15100, 11800, 18420];
export const BOOKINGS = [310, 342, 298, 368, 351, 289, 386];
export const HEAT = Array.from({ length: 7 }, (_, r) => Array.from({ length: 13 }, (_, c) => Math.round(((Math.sin(r + c / 2) + 1.4) * (c > 1 && c < 11 ? 9 : 3)) % 24)));
