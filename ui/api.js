import { redirect } from "react-router";
import { endSession, readSession } from "./session.js";

export class ApiError extends Error {
  constructor(message, status, code) { super(message); this.name = 'ApiError'; this.status = status; this.code = code; }
}

export async function sessionFetch(url, options = {}) {
  const token = readSession();
  if (!token) throw redirect('/');
  const response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + token } });
  if (response.status === 401 && endSession(token, true)) throw redirect('/');
  return response;
}

export async function api(path, method = "GET", body, { revision } = {}) {
  const publicRoute = ["auth/login", "auth/register"].includes(path);
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (revision !== undefined) {
    if (!Number.isSafeInteger(revision) || revision < 0) throw new Error('Versão de edição inválida.');
    headers['If-Match'] = `"${revision}"`;
  }
  const response = await (publicRoute ? fetch : sessionFetch)("/api/" + path, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null)
    throw new ApiError(data?.error || "Não foi possível consultar a API.", response.status, data?.code);
  return data;
}
export const catalogs = {
  agents: "Agentes",
  threats: "Ameaças",
  campaigns: "Campanhas",
  homebrews: "Homebrew",
  public: "Modelos públicos",
  objects: "Objetos do inventário",
  money: "Tipos de dinheiro",
};
export function checkKind(kind) {
  if (!Object.hasOwn(catalogs, kind))
    throw new Response("Arquivo desconhecido", { status: 404 });
}
export function recordName(data) {
  return data.caractheristics?.name || data.name || "Sem nome";
}
