import { apiBlob, apiRequest, apiUpload } from "@/lib/api";

/** Admin Control Center calls (every one is permission-checked by the API). */
const role = "admin";
const q = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== ""));
  return s.toString() ? `?${s}` : "";
};

// ---- Doctor applications (Admin p.23) ----
export const listApplications = (params = {}) => apiRequest(`/admin/doctor-applications${q(params)}`, { role }).then((r) => r.data);
export const getApplication = (id) => apiRequest(`/admin/doctor-applications/${id}`, { role }).then((r) => r.data.application);
export const updateChecklist = (id, checklist) =>
  apiRequest(`/admin/doctor-applications/${id}`, { role, method: "PATCH", body: { checklist } }).then((r) => r.data.application);
export const approveApplication = (id) => apiRequest(`/admin/doctor-applications/${id}/approve`, { role, method: "POST" });
export const requestApplicationInfo = (id, note) =>
  apiRequest(`/admin/doctor-applications/${id}/request-info`, { role, method: "POST", body: { note } });
export const rejectApplication = (id, note) => apiRequest(`/admin/doctor-applications/${id}/reject`, { role, method: "POST", body: { note } });

// ---- Sessions (Admin p.24) ----
export const listSessions = (params = {}) => apiRequest(`/admin/sessions${q(params)}`, { role }).then((r) => r.data);
export const forceLogout = (id, options = {}) => apiRequest(`/admin/sessions/${id}/force-logout`, { role, method: "POST", body: options });

// ---- Admin users & roles (Admin p.25) ----
export const listStaff = () => apiRequest("/admin/admin-users", { role }).then((r) => r.data);
export const inviteStaff = (data) => apiRequest("/admin/admin-users", { role, method: "POST", body: data });
export const updateStaff = (id, data) => apiRequest(`/admin/admin-users/${id}`, { role, method: "PATCH", body: data });
export const listRoles = () => apiRequest("/admin/roles", { role }).then((r) => r.data);
export const saveRoles = (roles) => apiRequest("/admin/roles", { role, method: "PUT", body: { roles } });
export const createRole = (data) => apiRequest("/admin/roles", { role, method: "POST", body: data });
export const getApplicationDocument = (id, docId) => apiBlob(`/admin/doctor-applications/${id}/documents/${docId}`, { role });

// ---- Website content (Admin p.38-41) ----
const json = (path, method = "GET", body) => apiRequest(path, { role, method, body });
export const uploadImage = (file, purpose = "blog_cover") => {
  const form = new FormData();
  form.set("file", file);
  form.set("purpose", purpose);
  return apiUpload("/admin/uploads", form, { role }).then((r) => r.data.file);
};

export const listPosts = (params = {}) => json(`/admin/blog-posts${q(params)}`).then((r) => r.data);
export const getPost = (id) => json(`/admin/blog-posts/${id}`).then((r) => r.data.post);
export const createPost = (data) => json("/admin/blog-posts", "POST", data).then((r) => r.data.post);
export const updatePost = (id, data) => json(`/admin/blog-posts/${id}`, "PATCH", data).then((r) => r.data.post);
export const deletePost = (id) => json(`/admin/blog-posts/${id}`, "DELETE");
export const changePostStatus = (id, action, publishAt) => json(`/admin/blog-posts/${id}/status`, "POST", { action, publishAt }).then((r) => r);

export const listLegal = () => json("/admin/legal").then((r) => r.data.documents);
export const getLegal = (key) => json(`/admin/legal/${key}`).then((r) => r.data);
export const createLegalDraft = (key) => json(`/admin/legal/${key}/drafts`, "POST").then((r) => r.data.draft);
export const updateLegalVersion = (id, data) => json(`/admin/legal-versions/${id}`, "PATCH", data).then((r) => r.data.version);
export const discardLegalDraft = (id) => json(`/admin/legal-versions/${id}`, "DELETE");
export const publishLegalVersion = (id, effectiveAt) => json(`/admin/legal-versions/${id}/publish`, "POST", { effectiveAt }).then((r) => r.data.version);

/** kind: "ticker" | "banners" */
export const listItems = (kind) => json(`/admin/${kind}`).then((r) => r.data.items);
export const createItem = (kind, data) => json(`/admin/${kind}`, "POST", data).then((r) => r.data.item);
export const updateItem = (kind, id, data) => json(`/admin/${kind}/${id}`, "PATCH", data).then((r) => r.data.item);
export const deleteItem = (kind, id) => json(`/admin/${kind}/${id}`, "DELETE");
export const reorderItems = (kind, ids) => json(`/admin/${kind}`, "PUT", { ids }).then((r) => r.data.items);

export const listEnquiries = (params = {}) => json(`/admin/enquiries${q(params)}`).then((r) => r.data);
export const getEnquiry = (id) => json(`/admin/enquiries/${id}`).then((r) => r.data.enquiry);
export const updateEnquiry = (id, data) => json(`/admin/enquiries/${id}`, "PATCH", data).then((r) => r.data.enquiry);
export const replyEnquiry = (id, body) => json(`/admin/enquiries/${id}/reply`, "POST", { body }).then((r) => r.data.enquiry);

export const listSubscribers = (params = {}) => json(`/admin/newsletter${q(params)}`).then((r) => r.data);
export const exportSubscribers = (params = {}) => apiBlob(`/admin/newsletter/export${q(params)}`, { role });

export const listLocations = () => json("/admin/locations").then((r) => r.data.items);
export const createLocation = (data) => json("/admin/locations", "POST", data).then((r) => r.data.item);
export const updateLocation = (id, data) => json(`/admin/locations/${id}`, "PATCH", data).then((r) => r.data.item);
export const deleteLocation = (id) => json(`/admin/locations/${id}`, "DELETE");

// ---- Catalogue (Admin p.34, p.36, p.37) ----
export const listCountries = () => json("/admin/countries").then((r) => r.data.items);
export const createCountry = (data) => json("/admin/countries", "POST", data).then((r) => r.data.item);
export const updateCountry = (code, data) => json(`/admin/countries/${code}`, "PATCH", data).then((r) => r.data.item);

export const listServices = () => json("/admin/services").then((r) => r.data.items);
export const createService = (data) => json("/admin/services", "POST", data).then((r) => r.data.item);
export const updateService = (id, data) => json(`/admin/services/${id}`, "PATCH", data).then((r) => r.data.item);
export const deleteService = (id) => json(`/admin/services/${id}`, "DELETE");
export const uploadServiceImage = (file) => {
  const form = new FormData();
  form.set("file", file);
  return apiUpload("/admin/services/uploads", form, { role }).then((r) => r.data.file);
};

export const listPharmacies = (params = {}) => json(`/admin/pharmacies${q(params)}`).then((r) => r.data);
export const createPharmacy = (data) => json("/admin/pharmacies", "POST", data).then((r) => r.data.item);
export const updatePharmacy = (id, data) => json(`/admin/pharmacies/${id}`, "PATCH", data).then((r) => r.data.item);
export const deletePharmacy = (id) => json(`/admin/pharmacies/${id}`, "DELETE");
export const importPharmacies = (file, { dryRun = false } = {}) => {
  const form = new FormData();
  form.set("file", file);
  return apiUpload(`/admin/pharmacies/import${dryRun ? "?dryRun=1" : ""}`, form, { role }).then((r) => r.data);
};

export const listMedications = (params = {}) => json(`/admin/medications${q(params)}`).then((r) => r.data.items);
export const createMedication = (data) => json("/admin/medications", "POST", data).then((r) => r.data.item);
export const updateMedication = (id, data) => json(`/admin/medications/${id}`, "PATCH", data).then((r) => r.data.item);
export const deleteMedication = (id) => json(`/admin/medications/${id}`, "DELETE");

export const getCommission = () => json("/admin/commission").then((r) => r.data);
export const setGlobalCommission = (percent) => json("/admin/commission", "PUT", { percent }).then((r) => r.data);
export const createCommissionRule = (data) => json("/admin/commission/rules", "POST", data).then((r) => r.data);
export const updateCommissionRule = (id, data) => json(`/admin/commission/rules/${id}`, "PATCH", data).then((r) => r.data);
export const deleteCommissionRule = (id) => json(`/admin/commission/rules/${id}`, "DELETE").then((r) => r.data);
export const previewCommission = (params) => json(`/admin/commission/preview${q(params)}`).then((r) => r.data);

// ---- Doctors (Admin p.22, p.50) ----
export const listDoctors = (params = {}) => json(`/admin/doctors${q(params)}`).then((r) => r.data);
export const doctorOptions = () => json("/admin/doctors/options").then((r) => r.data.items);
export const getDoctor = (id) => json(`/admin/doctors/${id}`).then((r) => r.data.doctor);
export const updateDoctor = (id, data) => json(`/admin/doctors/${id}`, "PATCH", data).then((r) => r.data.doctor);
export const setDoctorStatus = (id, active, reason) => json(`/admin/doctors/${id}/status`, "POST", { active, reason }).then((r) => r.data.doctor);
export const getDoctorAvailability = (id, params = {}) => json(`/admin/doctors/${id}/availability${q(params)}`).then((r) => r.data);
export const setDoctorServices = (id, services) => json(`/admin/doctors/${id}/services`, "PUT", { services }).then((r) => r.data.services);
export const getDoctorSignature = (id) => apiBlob(`/admin/doctors/${id}/signature`, { role });
