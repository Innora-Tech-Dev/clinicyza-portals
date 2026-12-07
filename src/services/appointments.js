import { apiBlob, apiRequest } from "@/lib/api";

/**
 * Appointments for the three portals (M6). `role` is the signed-in portal: patient | doctor | admin.
 * Booking itself (steps 1-5) lives on the website; the patient portal's "Book" opens it.
 */
const json = (role, path, method = "GET", body) => apiRequest(path, { role, method, body }).then((r) => r.data);
const qs = (params = {}) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "" && !(Array.isArray(v) && !v.length)));
  return q.toString() ? `?${q}` : "";
};

export const listAppointments = (role, params) => json(role, `/${role}/appointments${qs(params)}`);
export const getAppointment = (role, id) => json(role, `/${role}/appointments/${id}`);
export const cancelPreview = (role, id) => json(role, `/${role}/appointments/${id}/cancel`);
export const cancelAppointment = (role, id, reason) => json(role, `/${role}/appointments/${id}/cancel`, "POST", { reason });
export const rescheduleAppointment = (role, id, start, doctor) => json(role, `/${role}/appointments/${id}/reschedule`, "POST", { start, ...(doctor && { doctor }) });
export const setAppointmentStatus = (role, id, action, outcome) => json(role, `/${role}/appointments/${id}/status`, "POST", { action, ...(outcome && { outcome }) });
export const appointmentFile = (role, id, fileId) => apiBlob(`/${role}/appointments/${id}/files/${fileId}`, { role });

// Patient
export const reviewAppointment = (id, rating, comment) => json("patient", `/patient/appointments/${id}/review`, "POST", { rating, comment });

// Doctor
export const doctorQueue = () => json("doctor", "/doctor/queue");
export const pastConsultations = (params) => json("doctor", `/doctor/consultations${qs(params)}`);

// Admin
export const createAppointment = (data) => json("admin", "/admin/appointments", "POST", data);
export const bulkAppointments = (action, ids, reason) => json("admin", "/admin/appointments/bulk", "POST", { action, ids, reason });
export const exportAppointments = (params) => apiBlob(`/admin/appointments/export${qs(params)}`, { role: "admin" });
export const patientOptions = (search) => json("admin", `/admin/appointments/patients${qs({ search })}`).then((d) => d.items);

/** Free times for a service (+ doctor) — the reschedule and create pickers. Public endpoint. */
export const freeSlots = ({ service, country, timezone, from, days = 7, doctor }) =>
  apiRequest(`/public/availability${qs({ service, country, timezone, from, days, doctor })}`).then((r) => r.data);

// Revenue (admin)
export const listPayments = (params) => json("admin", `/admin/payments${qs(params)}`);
export const getPayment = (id) => json("admin", `/admin/payments/${id}`);
export const refundPayment = (id, data) => json("admin", `/admin/payments/${id}/refund`, "POST", data);
export const listRefunds = (params) => json("admin", `/admin/refunds${qs(params)}`);
export const listCoupons = () => json("admin", "/admin/coupons");
export const createCoupon = (data) => json("admin", "/admin/coupons", "POST", data);
export const updateCoupon = (id, data) => json("admin", `/admin/coupons/${id}`, "PATCH", data);
export const deleteCoupon = (id) => json("admin", `/admin/coupons/${id}`, "DELETE");
export const generateCouponCode = () => json("admin", "/admin/coupons/generate").then((d) => d.code);
