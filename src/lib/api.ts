import type { Analysis, HistoryItem, Progress } from "./types";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("Server mengirim respons yang tidak bisa dibaca.");
  }
  if (!response.ok) {
    const error = data as { error?: string };
    throw new Error(error.error || "Ada kesalahan pada server.");
  }
  return data as T;
}

export const api = {
  analyze: (url: string) =>
    request<Analysis>("/api/analyze", { method: "POST", body: JSON.stringify({ url }) }),

  download: (payload: {
    url: string;
    format: string;
    title: string;
    thumbnail: string;
    platform: string;
    label: string;
    resolution: string;
  }) => request<Progress>("/api/download", { method: "POST", body: JSON.stringify(payload) }),

  cancel: (id: string) =>
    request<{ ok: boolean }>(`/api/download/${id}/cancel`, { method: "POST" }),

  history: () => request<HistoryItem[]>("/api/history"),

  deleteHistory: (id: string) =>
    request<{ ok: boolean }>(`/api/history/${id}`, { method: "DELETE" }),

  fileUrl: (id: string) => `/api/download/${id}/file`,

  streamProgress(id: string, onProgress: (value: Progress) => void, onError?: (message: string) => void) {
    const source = new EventSource(`/api/download/${id}/progress`);
    source.addEventListener("progress", (event) => {
      try {
        onProgress(JSON.parse((event as MessageEvent).data) as Progress);
      } catch {
        onError?.("Progres tidak dapat dibaca.");
      }
    });
    source.onerror = () => {
      onError?.("Koneksi progres terputus.");
      source.close();
    };
    return () => source.close();
  },
};
