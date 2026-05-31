import * as SecureStore from "expo-secure-store";

const API_KEY_STORAGE = "lifeos_api_key";
const SERVER_URL_STORAGE = "lifeos_server_url";

const DEFAULT_SERVER = "http://localhost:3000";

export async function getServerUrl(): Promise<string> {
  try {
    const url = await SecureStore.getItemAsync(SERVER_URL_STORAGE);
    return url || DEFAULT_SERVER;
  } catch {
    return DEFAULT_SERVER;
  }
}

export async function setServerUrl(url: string): Promise<void> {
  await SecureStore.setItemAsync(SERVER_URL_STORAGE, url);
}

export async function getApiKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(API_KEY_STORAGE);
  } catch {
    return null;
  }
}

export async function setApiKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(API_KEY_STORAGE, key);
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const base = await getServerUrl();
  const key = await getApiKey();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  if (key) {
    headers["Authorization"] = `Bearer ${key}`;
  }

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}
