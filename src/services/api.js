const API_BASE_URL = process.env.NODE_ENV === "development"
  ? ""
  : (process.env.REACT_APP_API_URL || "").replace(/\/+$/, "");
const SESSION_KEY = "finity.session";

function storedToken() {
  try {
    return JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || "null")?.token || null;
  } catch {
    return null;
  }
}

/** Shared HTTP client for the Finity API. Paths should start with `/`. */
export async function apiRequest(path, { method = "GET", body, token, headers = {}, signal } = {}) {
  if (process.env.NODE_ENV !== "development" && !API_BASE_URL) {
    throw new Error("REACT_APP_API_URL não está configurada.");
  }

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const authToken = token === undefined ? storedToken() : token;
  if (authToken) {
    requestHeaders.set("Authorization", `Bearer ${authToken}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Não foi possível conectar à API Finity. Verifique a rede e a configuração CORS do servidor.");
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = response.status === 204
    ? null
    : /json/i.test(contentType)
      ? await response.json().catch(() => null)
      : await response.text().catch(() => "");

  if (!response.ok) {
    const validationMessages = payload?.errors
      ? Object.values(payload.errors).flat().join(" ")
      : "";
    const message = payload && typeof payload === "object"
      ? payload.message || payload.error || validationMessages || payload.title || payload.detail
      : payload;
    const error = new Error(message || `Erro da API (${response.status}).`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, options),
  post: (path, body, options) => apiRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};
