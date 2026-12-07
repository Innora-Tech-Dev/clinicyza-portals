import { apiRequest } from "@/lib/api";

/** Auth calls for one portal (role = "admin" | "doctor" | "patient"). */

/** → { user } when signed in, or { twoFactorRequired, step, challengeToken, email } for admins & doctors. */
export const login = (role, { email, password }) =>
  apiRequest(`/${role}/login`, { method: "POST", body: { email, password } });

export const twoFactorSetup = (role, challengeToken) =>
  apiRequest(`/${role}/2fa/setup`, { method: "POST", body: { challengeToken } });

export const twoFactorVerify = (role, { challengeToken, code, backupCode, rememberDevice }) =>
  apiRequest(`/${role}/2fa/verify`, { method: "POST", body: { challengeToken, code, backupCode, rememberDevice } });

export const logout = (role) => apiRequest(`/${role}/logout`, { method: "POST" });

export const getMe = (role) => apiRequest(`/${role}/me`, { role });

export const forgotPassword = (role, email) =>
  apiRequest(`/${role}/forgot-password`, { method: "POST", body: { email } });

export const resetPassword = (role, { token, password }) =>
  apiRequest(`/${role}/reset-password`, { method: "POST", body: { token, password } });

// ---- Patient sign-up ----
export const signup = (data) => apiRequest("/patient/signup", { method: "POST", body: data });

export const verifyEmail = ({ email, code }) =>
  apiRequest("/patient/verify-email", { method: "POST", body: { email, code } });

export const resendCode = (email) => apiRequest("/patient/resend-code", { method: "POST", body: { email } });

// ---- My devices ----
export const getMySessions = (role) => apiRequest(`/${role}/me/sessions`, { role });
export const revokeMySession = (role, id) => apiRequest(`/${role}/me/sessions/${id}`, { role, method: "DELETE" });
