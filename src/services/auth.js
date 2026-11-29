import { api } from "./api";

const SESSION_KEY = "finity.session";

export async function signIn(credentials) {
  const session = await api.post("/api/autenticacao/login", credentials, { token: null });
  if (!session?.token) {
    throw new Error("A API não retornou um token de acesso.");
  }
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function getSession() {
  try {
    return JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export function getAccessToken() {
  return getSession()?.token || null;
}

export function signOut() {
  window.sessionStorage.removeItem(SESSION_KEY);
}
