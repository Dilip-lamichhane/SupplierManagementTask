import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

const api = axios.create({ baseURL: BASE_URL });

/**
 * Normalise axios errors into { code, message } shape matching backend error contract.
 */
function normalizeError(err) {
  if (err.response?.data?.code) {
    const e = new Error(err.response.data.message || "Request failed");
    e.code = err.response.data.code;
    e.status = err.response.status;
    throw e;
  }
  const e = new Error(err.message || "Network error");
  e.code = "NETWORK_ERROR";
  throw e;
}

export async function getSuppliers() {
  try {
    const { data } = await api.get("/suppliers");
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function getSupplier(id) {
  try {
    const { data } = await api.get(`/suppliers/${id}`);
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function createSupplier(payload, userId) {
  try {
    const { data } = await api.post("/suppliers", payload, {
      headers: { "X-User-Id": userId },
    });
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function submitSupplier(id, userId) {
  try {
    const { data } = await api.post(`/suppliers/${id}/submit`, {}, {
      headers: { "X-User-Id": userId },
    });
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function approveSupplier(id, userId) {
  try {
    const { data } = await api.post(`/suppliers/${id}/approve`, {}, {
      headers: { "X-User-Id": userId },
    });
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function rejectSupplier(id, reason, userId) {
  try {
    const { data } = await api.post(`/suppliers/${id}/reject`, { reason }, {
      headers: { "X-User-Id": userId },
    });
    return data;
  } catch (err) {
    normalizeError(err);
  }
}

export async function getUsers() {
  try {
    const { data } = await api.get("/users");
    return data;
  } catch (err) {
    normalizeError(err);
  }
}
