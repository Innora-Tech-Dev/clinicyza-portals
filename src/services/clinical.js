import { apiBlob, apiRequest, apiUpload } from "@/lib/api";

/**
 * Clinical workspace & documents (M8). Doctor: workspace, notes, documents, patients, records.
 * Patient: My documents. Admin: prescriptions.
 */
const json = (role, path, method = "GET", body) => apiRequest(path, { role, method, body }).then((r) => r.data);
const qs = (params = {}) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "" && v !== false));
  return q.toString() ? `?${q}` : "";
};

// ---- Doctor: consultation workspace ----
export const getWorkspace = (id) => json("doctor", `/doctor/consultations/${id}/workspace`);
export const saveConsultationNote = (id, note) => json("doctor", `/doctor/consultations/${id}/notes`, "PUT", note);
export const completeConsultation = (id, body) => json("doctor", `/doctor/consultations/${id}/complete`, "POST", body);
export const searchIcd = (q) => json("doctor", `/doctor/icd${qs({ q })}`);
export const searchFormulary = (q) => json("doctor", `/doctor/formulary${qs({ q })}`).then((d) => d.items);
export const pharmacyOptions = (params) => json("doctor", `/doctor/pharmacies${qs(params)}`).then((d) => d.items);
export const scheduleSummary = (from, to) => json("doctor", `/doctor/schedule-summary${qs({ from, to })}`).then((d) => d.items);

// ---- Doctor: documents ----
export const listDocuments = (params) => json("doctor", `/doctor/documents${qs(params)}`);
export const createDocument = (body) => json("doctor", "/doctor/documents", "POST", body).then((d) => d.document);
export const getDocument = (id) => json("doctor", `/doctor/documents/${id}`).then((d) => d.document);
export const updateDocument = (id, body) => json("doctor", `/doctor/documents/${id}`, "PATCH", body).then((d) => d.document);
export const sendDocument = (id, body) => json("doctor", `/doctor/documents/${id}/send`, "POST", body).then((d) => d.document);
export const voidDocument = (id, reason) => json("doctor", `/doctor/documents/${id}/void`, "POST", { reason }).then((d) => d.document);
export const duplicateDocument = (id) => json("doctor", `/doctor/documents/${id}/duplicate`, "POST").then((d) => d.document);
export const reissueDocument = (id) => json("doctor", `/doctor/documents/${id}/reissue`, "POST").then((d) => d.document);
export const safetyCheck = (body) => json("doctor", "/doctor/documents/safety-check", "POST", body);
export const documentPdf = (role, id) => apiBlob(`/${role}/documents/${id}/pdf`, { role });

// ---- Doctor: patients & records ----
export const myPatients = (params) => json("doctor", `/doctor/patients${qs(params)}`);
export const patientProfile = (id) => json("doctor", `/doctor/patients/${id}`);
export const listRecords = (params) => json("doctor", `/doctor/records${qs(params)}`);
export const getRecord = (id) => json("doctor", `/doctor/records/${id}`).then((d) => d.record);
export const updateRecord = (id, body) => json("doctor", `/doctor/records/${id}`, "PATCH", body).then((d) => d.record);
export const addRecord = (fields, file) => {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v != null && v !== "" && form.set(k, String(v)));
  form.set("file", file);
  return apiUpload("/doctor/records", form, { role: "doctor" }).then((r) => r.data.record);
};
export const recordFile = (id) => apiBlob(`/doctor/records/${id}/file`, { role: "doctor" });
export const intakeFile = (appointmentId, fileId) => apiBlob(`/doctor/records/intake/${appointmentId}/${fileId}`, { role: "doctor" });

// ---- Patient ----
export const myDocuments = (params) => json("patient", `/patient/documents${qs(params)}`);

// ---- Admin ----
export const adminPrescriptions = (params) => json("admin", `/admin/prescriptions${qs(params)}`);
export const adminDocument = (id) => json("admin", `/admin/documents/${id}`).then((d) => d.document);
export const adminResend = (id, pharmacy) => json("admin", `/admin/documents/${id}/resend`, "POST", pharmacy ? { pharmacy } : {}).then((d) => d.document);
export const adminVoid = (id, reason) => json("admin", `/admin/documents/${id}/void`, "POST", { reason }).then((d) => d.document);

// ---- Patient health hub (M9) ----
export const patientHome = () => json("patient", "/patient/home");
export const myPrescriptions = () => json("patient", "/patient/prescriptions");
export const myRecords = () => json("patient", "/patient/records");
export const myRecordFile = (id) => apiBlob(`/patient/records/${id}/file`, { role: "patient" });
export const uploadMyRecord = (fields, file) => {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v && form.set(k, v));
  form.set("file", file);
  return apiUpload("/patient/records", form, { role: "patient" }).then((r) => r.data);
};
export const myProfile = () => json("patient", "/patient/profile").then((d) => d.profile);
export const updateMyProfile = (body) => json("patient", "/patient/profile", "PATCH", body).then((d) => d.profile);
export const exportMyData = () => apiBlob("/patient/export", { role: "patient" });
export const deleteMyAccount = (body) => json("patient", "/patient/account", "DELETE", body);
export const changeMyPassword = (currentPassword, password) => json("patient", "/patient/me/password", "POST", { currentPassword, password });
export const repeatOptions = () => json("patient", "/patient/repeat-requests/options");
export const myRepeats = () => json("patient", "/patient/repeat-requests").then((d) => d.items);
export const createRepeat = (body) => json("patient", "/patient/repeat-requests", "POST", body).then((d) => d.request);
export const patientPharmacies = (country) => apiRequest(`/public/pharmacies${qs({ country })}`).then((r) => r.data.items ?? r.data);

// ---- Repeat prescriptions: doctor & admin ----
export const doctorRepeats = (status) => json("doctor", `/doctor/repeat-requests${qs({ status })}`);
export const reviewRepeat = (id) => json("doctor", `/doctor/repeat-requests/${id}/review`, "POST");
export const approveRepeat = (id, body) => json("doctor", `/doctor/repeat-requests/${id}/approve`, "POST", body).then((d) => d.request);
export const declineRepeat = (id, body) => json("doctor", `/doctor/repeat-requests/${id}/decline`, "POST", body).then((d) => d.request);
export const adminRepeats = () => json("admin", "/admin/repeat-requests");
export const assignRepeat = (id, doctor) => json("admin", `/admin/repeat-requests/${id}/assign`, "POST", { doctor });

// ---- Chat (M10) ----
export const listConversations = (role, params) => json(role, `/${role}/conversations${qs(params)}`);
export const conversationMessages = (role, id, params) => json(role, `/${role}/conversations/${id}/messages${qs(params)}`);
export const sendChatMessage = (role, id, body) => json(role, `/${role}/conversations/${id}/messages`, "POST", body).then((d) => d.message);
export const editChatMessage = (role, id, messageId, text) => json(role, `/${role}/conversations/${id}/messages/${messageId}`, "PATCH", { text }).then((d) => d.message);
export const sendChatFile = (role, id, file, text) => {
  const form = new FormData();
  form.set("file", file);
  if (text) form.set("text", text);
  return apiUpload(`/${role}/conversations/${id}/attachments`, form, { role }).then((r) => r.data.message);
};
export const chatFile = (role, id, messageId) => apiBlob(`/${role}/conversations/${id}/messages/${messageId}/file`, { role });
export const appointmentConversation = (role, appointmentId) => json(role, `/${role}/appointments/${appointmentId}/conversation`);
export const setConversationState = (id, body) => json("doctor", `/doctor/conversations/${id}`, "PATCH", body);
export const conversationContext = (role, id) => json(role, `/${role}/conversations/${id}/context`);
export const moderateChatMessage = (id, messageId, body) => json("admin", `/admin/conversations/${id}/messages/${messageId}/moderate`, "POST", body);
export const moderateConversation = (id, body) => json("admin", `/admin/conversations/${id}/moderate`, "POST", body);
export const exportTranscript = (id) => apiBlob(`/admin/conversations/${id}/export`, { role: "admin" });
export const chatRules = () => json("admin", "/admin/chat-rules").then((d) => d.items);
export const createChatRule = (body) => json("admin", "/admin/chat-rules", "POST", body);
export const updateChatRule = (id, body) => json("admin", `/admin/chat-rules/${id}`, "PATCH", body);
export const chatAnalytics = () => json("admin", "/admin/chat-analytics");

// ---- Notifications & email (M11, admin) ----
export const emailTemplates = () => json("admin", "/admin/email-templates").then((d) => d.items);
export const saveEmailTemplate = (event, body) => json("admin", `/admin/email-templates/${event}`, "PUT", body).then((d) => d.template);
export const previewEmailTemplate = (event, body) => json("admin", `/admin/email-templates/${event}/preview`, "POST", body);
export const testEmailTemplate = (event, body) => json("admin", `/admin/email-templates/${event}/test`, "POST", body);
export const emailLog = (params) => json("admin", `/admin/email-log${qs(params)}`);
export const retryEmail = (id) => json("admin", `/admin/email-log/${id}/retry`, "POST");
export const markEmailInvalid = (email, invalid) => json("admin", "/admin/email-log/invalid", "POST", { email, invalid });
export const listBroadcasts = () => json("admin", "/admin/broadcasts").then((d) => d.items);
export const createBroadcast = (body) => json("admin", "/admin/broadcasts", "POST", body);

// ---- Admin operations (M12) ----
export const adminDashboardData = (range) => json("admin", `/admin/dashboard${qs({ range })}`);
export const adminPatients = (params) => json("admin", `/admin/patients${qs(params)}`);
export const adminPatient = (id) => json("admin", `/admin/patients/${id}`);
export const adminPatientStatus = (id, active) => json("admin", `/admin/patients/${id}/status`, "POST", { active });
export const adminPatientReset = (id) => json("admin", `/admin/patients/${id}/reset-password`, "POST");
export const adminPatientActivity = () => json("admin", "/admin/patients/activity").then((d) => d.items);
export const adminDoctorActivity = (params) => json("admin", `/admin/doctor-activity${qs(params)}`).then((d) => d.items);
export const adminDoctorStats = (days) => json("admin", `/admin/doctor-stats${qs({ days })}`).then((d) => d.items);
export const adminLedger = (params) => json("admin", `/admin/earnings${qs(params)}`);
export const adminCreatePayout = (body) => json("admin", "/admin/payouts", "POST", body).then((d) => d.payout);
export const adminPayPayout = (id, bankReference) => json("admin", `/admin/payouts/${id}/paid`, "POST", { bankReference }).then((d) => d.payout);
export const payoutStatement = (role, id) => apiBlob(`/${role}/payouts/${id}/statement`, { role });
export const myEarnings = () => json("doctor", "/doctor/earnings");
export const exportCsv = (path, params) => apiBlob(`/admin/${path}/export${qs(params)}`, { role: "admin" });
export const integrationsStatus = () => json("admin", "/admin/integrations").then((d) => d.items);
export const adminLogs = (kind, params) => json("admin", `/admin/${kind === "audit" ? "audit-logs" : `logs/${kind}`}${qs(params)}`);

// ---- Quick services (M13) ----
export const quickCatalogue = (country) => json("patient", `/patient/quick-services${qs({ country })}`).then((d) => d.items);
export const quickService = (slug, country) => json("patient", `/patient/quick-services/${slug}${qs({ country })}`).then((d) => d.service);
export const uploadQuickFile = (file) => {
  const form = new FormData();
  form.set("file", file);
  return apiUpload("/patient/quick-files", form, { role: "patient" }).then((r) => r.data.file);
};
export const submitQuick = (body) => json("patient", "/patient/quick-requests", "POST", body).then((d) => d.request);
export const myQuickRequests = () => json("patient", "/patient/quick-requests").then((d) => d.items);
export const doctorQuickQueue = (status) => json("doctor", `/doctor/quick-requests${qs({ status })}`);
export const doctorQuickRequest = (id) => json("doctor", `/doctor/quick-requests/${id}`).then((d) => d.request);
export const approveQuick = (id) => json("doctor", `/doctor/quick-requests/${id}/approve`, "POST");
export const consultQuick = (id, note) => json("doctor", `/doctor/quick-requests/${id}/consultation`, "POST", { note }).then((d) => d.request);
export const declineQuick = (id, note) => json("doctor", `/doctor/quick-requests/${id}/decline`, "POST", { note }).then((d) => d.request);
export const quickFile = (role, id, fileId) => apiBlob(`/${role}/quick-requests/${id}/files/${fileId}`, { role });
export const adminQuickServices = () => json("admin", "/admin/quick-services").then((d) => d.items);
export const saveQuickService = (id, body) => (id ? json("admin", `/admin/quick-services/${id}`, "PATCH", body) : json("admin", "/admin/quick-services", "POST", body)).then((d) => d.service);
export const adminQuickRequests = (params) => json("admin", `/admin/quick-requests${qs(params)}`).then((d) => d.items);
export const assignQuick = (id, doctor) => json("admin", `/admin/quick-requests/${id}/assign`, "POST", { doctor });
export const quickStats = (days) => json("admin", `/admin/quick-stats${qs({ days })}`);

// ---- Care programmes, physical clinic, clinical audit (M14) ----
export const careList = (role, params) => json(role, `/${role}/care${qs(params)}`);
export const careDetail = (role, id) => json(role, `/${role}/care/${id}`).then((d) => d.enrolment);
export const careSchedules = () => json("doctor", "/doctor/care/schedules").then((d) => d.items);
export const careEnrol = (body) => json("doctor", "/doctor/care", "POST", body).then((d) => d.enrolment);
export const careAction = (id, action, body) => json("doctor", `/doctor/care/${id}/${action}`, "POST", body).then((d) => d.enrolment);
export const clinicCalendar = (role, params) => json(role, `/${role}/clinic${qs(params)}`);
export const clinicCheckIn = (role, id, to) => json(role, `/${role}/clinic/${id}/check-in`, "POST", { to });
export const clinicBook = (body) => json("admin", "/admin/clinic", "POST", body);
export const clinicConfig = () => json("admin", "/admin/clinic/config");
export const clinicPatients = (params) => json("admin", `/admin/clinic/patients${qs(params)}`).then((d) => d.items);
export const clinicRegister = (body) => json("admin", "/admin/clinic/patients", "POST", body).then((d) => d.patient);
export const auditDashboard = (params) => json("admin", `/admin/clinical-audit${qs(params)}`);
export const auditRegisters = (code) => json("admin", `/admin/clinical-audit/registers${qs({ code })}`).then((d) => d.items);
export const auditCoverage = () => json("admin", "/admin/clinical-audit/vaccinations").then((d) => d.items);
export const auditIndicators = (params) => json("admin", `/admin/clinical-audit/indicators${qs(params)}`);
export const savedAudits = () => json("admin", "/admin/clinical-audit/saved");
export const createSavedAudit = (body) => json("admin", "/admin/clinical-audit/saved", "POST", body);
export const runSavedAudit = (id) => json("admin", `/admin/clinical-audit/saved/${id}/run`, "POST").then((d) => d.audit);
export const exportSavedAudit = (id, format) => apiBlob(`/admin/clinical-audit/saved/${id}/export${qs({ format })}`, { role: "admin" });
export const repeatAnalytics = (days) => json("admin", `/admin/repeat-analytics${qs({ days })}`);
export const controlledDrugs = (days) => json("admin", `/admin/controlled-drugs${qs({ days })}`).then((d) => d.items);
export const catalogueHealth = () => json("admin", "/admin/catalogue-health").then((d) => d.items);
