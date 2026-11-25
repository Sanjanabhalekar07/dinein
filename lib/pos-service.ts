import type { PosData } from "@/lib/pos-data";

async function requestSnapshot(method: "GET" | "PUT", data?: PosData) {
  const response = await fetch("/api/pos", {
    method,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(result?.error ?? "Could not connect to the POS database.");
  }
  return response.json() as Promise<PosData>;
}

export function fetchPosSnapshot(): Promise<PosData> {
  return requestSnapshot("GET");
}

export async function persistPosSnapshot(data: PosData): Promise<void> {
  await requestSnapshot("PUT", data);
}
