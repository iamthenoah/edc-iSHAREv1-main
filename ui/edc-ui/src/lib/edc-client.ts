import { serverEnv } from "@/lib/env.server";

export class ManagementApiError extends Error {
  public readonly status: number;
  public readonly body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ManagementApiError";
    this.status = status;
    this.body = body;
  }
}

type ManagementFetchOptions = {
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
};

// Lazy getters to avoid accessing serverEnv at module load time
function getManagementBaseUrl(): string {
  return serverEnv.MGMT_API_BASE_URL.replace(/\/$/, "");
}

function getDefaultHeaders(): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-api-key": serverEnv.MGMT_API_KEY,
  };
}

async function managementFetch<TResponse>(endpoint: string, options: ManagementFetchOptions = {}) {
  const url = `${getManagementBaseUrl()}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: { ...getDefaultHeaders(), ...options.headers },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => undefined) : await response.text().catch(() => undefined);

  if (!response.ok) {
    const message = typeof payload === "string" ? payload : JSON.stringify(payload);
    throw new ManagementApiError(message || `Request failed with status ${response.status}`, response.status, payload);
  }

  return payload as TResponse;
}

export const EdcManagementClient = {
  requestCatalog: <TBody, TResponse>(body: TBody) =>
    managementFetch<TResponse>("/v3/catalog/request", { method: "POST", body }),
  createNegotiation: <TBody, TResponse>(body: TBody) =>
    managementFetch<TResponse>("/v3/contractnegotiations", { method: "POST", body }),
  queryNegotiations: <TBody, TResponse>(body: TBody) =>
    managementFetch<TResponse>("/v3/contractnegotiations/request", { method: "POST", body }),
  startTransfer: <TBody, TResponse>(body: TBody) =>
    managementFetch<TResponse>("/v3/transferprocesses", { method: "POST", body }),
  queryTransfers: <TBody, TResponse>(body: TBody) =>
    managementFetch<TResponse>("/v3/transferprocesses/request", { method: "POST", body }),
  getEdrDataAddress: <TResponse>(transferId: string) =>
    managementFetch<TResponse>(`/v3/edrs/${encodeURIComponent(transferId)}/dataaddress`),
  getAsset: <TResponse>(assetId: string) =>
    managementFetch<TResponse>(`/v3/assets/${encodeURIComponent(assetId)}`),
};

