import { useCallback, useEffect, useRef, useState } from "react";
import { AnalysisPanel } from "./components/AnalysisPanel";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { HistoryPanel } from "./components/HistoryPanel";
import { Navbar } from "./components/Navbar";
import { ProgressPanel } from "./components/ProgressPanel";
import { api } from "./lib/api";
import type { Analysis, HistoryItem, Progress } from "./lib/types";

type DownloadPayload = {
  url: string;
  format: string;
  title: string;
  thumbnail: string;
  platform: string;
  label: string;
  resolution: string;
};

const TERMINAL = ["done", "error", "canceled"];

export default function App() {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const streamRef = useRef<null | (() => void)>(null);
  const finishedRef = useRef(false);

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.history());
    } catch {
      // Riwayat bisa gagal dimuat saat server sedang restart.
    }
  }, []);

  useEffect(() => {
    void loadHistory();
    return () => streamRef.current?.();
  }, [loadHistory]);

  const listen = useCallback(
    (id: string, retries = 1) => {
      streamRef.current?.();
      finishedRef.current = false;
      streamRef.current = api.streamProgress(
        id,
        (value) => {
          setProgress(value);
          if (TERMINAL.includes(value.status)) {
            finishedRef.current = true;
            streamRef.current?.();
            streamRef.current = null;
            void loadHistory();
          }
        },
        (message) => {
          if (finishedRef.current) return;
          if (retries > 0) {
            window.setTimeout(() => listen(id, retries - 1), 1200);
            return;
          }
          setProgress((previous) =>
            previous ? { ...previous, error: `${message} Proses tetap berjalan, cek riwayat.` } : previous,
          );
          void loadHistory();
        },
      );
    },
    [loadHistory],
  );

  async function analyze() {
    let value = url.trim();
    if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      value = parsed.toString();
    } catch {
      setError("Link tidak valid. Gunakan alamat video yang dimulai dengan http atau https.");
      return;
    }

    setUrl(value);
    setError("");
    setAnalysis(null);
    setProgress(null);
    streamRef.current?.();
    streamRef.current = null;
    setAnalyzing(true);
    try {
      const result = await api.analyze(value);
      setAnalysis(result);
      setSelected(result.formats.find((format) => format.id === "best")?.id || result.formats[0]?.id || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal menganalisis video.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function startDownload(payload: DownloadPayload) {
    setStarting(true);
    setError("");
    try {
      const task = await api.download(payload);
      setProgress(task);
      listen(task.id);
      void loadHistory();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Gagal memulai unduhan.";
      setError(message);
      setProgress({
        id: "",
        status: "error",
        phase: "Gagal",
        percent: 0,
        downloaded: 0,
        total: 0,
        speed: 0,
        eta: 0,
        filename: "",
        size: 0,
        error: message,
      });
    } finally {
      setStarting(false);
    }
  }

  function downloadSelected() {
    if (!analysis || !selected) return;
    const format = analysis.formats.find((item) => item.id === selected);
    void startDownload({
      url: analysis.url,
      format: selected,
      title: analysis.title,
      thumbnail: analysis.thumbnail,
      platform: analysis.platform,
      label: format?.label || selected,
      resolution: selected.startsWith("video:") ? `${selected.split(":")[1]}p` : "",
    });
  }

  async function cancel() {
    if (!progress?.id) return;
    try {
      await api.cancel(progress.id);
    } catch (cause) {
      setProgress((previous) =>
        previous ? { ...previous, error: cause instanceof Error ? cause.message : "Gagal membatalkan." } : previous,
      );
    }
  }

  function dismiss() {
    streamRef.current?.();
    streamRef.current = null;
    setProgress(null);
  }

  async function deleteHistoryItem(id: string) {
    try {
      await api.deleteHistory(id);
      void loadHistory();
      if (progress?.id === id) dismiss();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal menghapus riwayat.");
    }
  }

  function reprocess(item: HistoryItem) {
    void startDownload({
      url: item.url,
      format: item.format_id,
      title: item.title,
      thumbnail: item.thumbnail,
      platform: item.platform,
      label: item.label,
      resolution: item.resolution,
    });
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero
          url={url}
          onUrlChange={setUrl}
          onAnalyze={() => void analyze()}
          analyzing={analyzing}
          error={error}
        />
        {analysis && (
          <AnalysisPanel
            analysis={analysis}
            selected={selected}
            onSelect={setSelected}
            onDownload={downloadSelected}
            downloading={starting}
          />
        )}
        {progress && <ProgressPanel progress={progress} onCancel={() => void cancel()} onDismiss={dismiss} />}
        <HistoryPanel items={history} onDelete={(id) => void deleteHistoryItem(id)} onReprocess={reprocess} />
      </main>
      <Footer />
    </div>
  );
}
