import { apiRequest } from "@/lib/api";

/** Video consultation calls (M7). `role` = the signed-in portal. */
const json = (role, path, method = "GET", body) => apiRequest(path, { role, method, body }).then((r) => r.data);
const base = (role, id) => `/${role}/appointments/${id}/call`;

export const getCall = (role, id, { presence, join } = {}) => {
  const q = new URLSearchParams();
  if (presence) q.set("presence", presence);
  if (join) q.set("join", "1");
  return json(role, `${base(role, id)}${q.toString() ? `?${q}` : ""}`);
};
export const knock = (id) => json("patient", `${base("patient", id)}/knock`, "POST");
export const admit = (id) => json("doctor", `${base("doctor", id)}/admit`, "POST");
export const runningLate = (id, minutes) => json("doctor", `${base("doctor", id)}/late`, "POST", { minutes });
export const leaveCall = (role, id, end = false) => json(role, `${base(role, id)}/leave`, "POST", { end });
export const observe = (id) => json("admin", `${base("admin", id)}/observe`, "POST");
export const callMessages = (role, id, after) => json(role, `${base(role, id)}/messages${after ? `?after=${encodeURIComponent(after)}` : ""}`);
export const sendCallMessage = (role, id, text) => json(role, `${base(role, id)}/messages`, "POST", { text });
export const saveNotes = (id, notes) => json("doctor", `/doctor/appointments/${id}/notes`, "PUT", { notes });
export const upcomingCall = (role) => json(role, `/${role}/calls/upcoming`).then((d) => d.call);
