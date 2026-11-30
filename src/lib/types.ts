export type FormatOption = {
  id: string;
  label: string;
  detail: string;
  group: "video" | "audio";
  tag: string;
  size: number;
};

export type Analysis = {
  url: string;
  title: string;
  thumbnail: string;
  channel: string;
  duration: number;
  platform: string;
  formats: FormatOption[];
};

export type Progress = {
  id: string;
  status: "queued" | "downloading" | "done" | "error" | "canceled";
  phase: string;
  percent: number;
  downloaded: number;
  total: number;
  speed: number;
  eta: number;
  filename: string;
  size: number;
  error: string;
};

export type HistoryItem = {
  id: string;
  url: string;
  title: string;
  thumbnail: string;
  platform: string;
  format_id: string;
  label: string;
  resolution: string;
  filename: string;
  size: number;
  status: string;
  error: string;
  created_at: number;
};
