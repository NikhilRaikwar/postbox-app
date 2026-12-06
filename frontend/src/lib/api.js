import axios from "axios";

const BACKEND = process.env.REACT_APP_BACKEND_URL;
export const api = axios.create({ baseURL: `${BACKEND}/api`, timeout: 30000 });

export const getHealth = () => api.get("/health").then((r) => r.data);
export const listJobs = (params) => api.get("/jobs", { params }).then((r) => r.data);
export const getJob = (id) => api.get(`/jobs/${id}`).then((r) => r.data);
export const createJob = (body) => api.post("/jobs", body).then((r) => r.data);
export const holdJob = (id) => api.post(`/jobs/${id}/hold`).then((r) => r.data);
export const releaseJob = (id) => api.post(`/jobs/${id}/release`).then((r) => r.data);
export const retryJob = (id) => api.post(`/jobs/${id}/retry`).then((r) => r.data);

export const listAgents = () => api.get("/agents").then((r) => r.data);
export const checkAgentHealth = (id) => api.get(`/agents/${id}/health`).then((r) => r.data);
export const disableAgent = (id) => api.post(`/agents/${id}/disable`).then((r) => r.data);
export const enableAgent = (id) => api.post(`/agents/${id}/enable`).then((r) => r.data);

export const resolveENS = (name) => api.get("/ens/resolve", { params: { name } }).then((r) => r.data);
export const ensHistory = () => api.get("/ens/history").then((r) => r.data);
export const ensUpdates = () => api.get("/ens/updates").then((r) => r.data);
export const confirmENSUpdate = (body) => api.post("/ens/update-confirmed", body).then((r) => r.data);

export const listInbox = (params) => api.get("/inbox", { params }).then((r) => r.data);
export const inboxSummary = () => api.get("/inbox/summary").then((r) => r.data);
export const markInboxRead = (body) => api.post("/inbox/read", body).then((r) => r.data);

export const listReceipts = () => api.get("/receipts").then((r) => r.data);
export const getReceipt = (id) => api.get(`/receipts/${id}`).then((r) => r.data);
export const verifyReceipt = (id) => api.post(`/receipts/${id}/verify`).then((r) => r.data);
export const getPublicReceipt = (id) => api.get(`/public/receipts/${id}`).then((r) => r.data);

export const getSettings = () => api.get("/settings").then((r) => r.data);
export const saveSettings = (body) => api.put("/settings", body).then((r) => r.data);
export const getIntegrations = () => api.get("/integrations").then((r) => r.data);

export function apiErrorMessage(err) {
  const d = err?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (d?.message) return d.message;
  if (err?.message) return err.message;
  return "Something went wrong";
}
