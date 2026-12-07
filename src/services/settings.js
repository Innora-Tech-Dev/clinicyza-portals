import { apiRequest } from "@/lib/api";

/** GET /public/settings → { general: { marketing, contact, emergencyLine, currency, maintenanceMode } } */
export const getPublicSettings = () => apiRequest("/public/settings").then((res) => res.data);

/** Admin › System settings (M12). */
export const getAdminSettings = () => apiRequest("/admin/settings", { role: "admin" }).then((res) => res.data.settings ?? res.data);
export const updateAdminSettings = (patch) => apiRequest("/admin/settings", { role: "admin", method: "PATCH", body: patch }).then((res) => res.data.settings ?? res.data);
