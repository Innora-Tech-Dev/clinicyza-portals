import { apiBlob, apiRequest, apiUpload } from "@/lib/api";

/** Doctor portal calls for the signed-in doctor's own profile, settings and availability (M5). */
const role = "doctor";
const json = (path, method = "GET", body) => apiRequest(path, { role, method, body });

export const getProfile = () => json("/doctor/profile").then((r) => r.data.profile);
export const updateProfile = (data) => json("/doctor/profile", "PATCH", data).then((r) => r.data.profile);
export const uploadPhoto = (file) => {
  const form = new FormData();
  form.set("file", file);
  return apiUpload("/doctor/profile/photo", form, { role }).then((r) => r.data);
};
export const saveSignature = (dataUrl) => json("/doctor/profile/signature", "POST", { dataUrl }).then((r) => r.data);
export const uploadSignature = (file) => {
  const form = new FormData();
  form.set("file", file);
  return apiUpload("/doctor/profile/signature", form, { role }).then((r) => r.data);
};
export const getSignature = () => apiBlob("/doctor/profile/signature", { role });
export const setPresence = (presence) => json("/doctor/presence", "PUT", { presence }).then((r) => r.data);

export const getAvailability = () => json("/doctor/availability").then((r) => r.data.availability);
export const saveAvailability = (data) => json("/doctor/availability", "PUT", data).then((r) => r.data.availability);
/** Free slots for a week; pass `rules` to preview unsaved changes. */
export const previewAvailability = ({ from, days = 7, timezone, rules } = {}) => {
  const qs = new URLSearchParams(Object.entries({ from, days, timezone }).filter(([, v]) => v != null && v !== ""));
  return json(`/doctor/availability/preview?${qs}`, rules ? "POST" : "GET", rules).then((r) => r.data);
};

export const changePassword = (currentPassword, password) => json("/doctor/me/password", "POST", { currentPassword, password });
export const signOutOtherDevices = () => json("/doctor/me/sessions", "DELETE");
