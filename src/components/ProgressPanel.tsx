import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Save,
  X,
  XCircle,
} from "lucide-react";
import { humanDuration, humanSize } from "../lib/format";
import { api } from "../lib/api";
import type { Progress } from "../lib/types";

type Props = {
  progress: Progress;
  onCancel: () => void;
  onDismiss: () => void;
};

const STATUS: Record<Progress["status"], { label: string; className: string }> = {
  queued: { label: "Menunggu", className: "bg-amber-400/15 text-amber-200 border-amber-400/25" },
  downloading: { label: "Mengunduh", className: "bg-blue-400/15 text-blue-200 border-blue-400/25" },
  done: { label: "Selesai", className: "bg-emerald-400/15 text-emerald-200 border-emerald-400/25" },
  error: { label: "Gagal", className: "bg-rose-400/15 text-rose-200 border-rose-400/25" },
  canceled: { label: "Dibatalkan", className: "bg-slate-400/15 text-slate-200 border-slate-400/25" },
};

export function ProgressPanel({ progress, onCancel, onDismiss }: Props) {
  const active = ["queued", "downloading"].includes(progress.status);
  const status = STATUS[progress.status];

  return (
    <section className="card animate-float-in mx-auto mt-6 max-w-6xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
            {progress.status === "done" ? <CheckCircle2 className="h-5 w-5" /> :
              progress.status === "error" ? <XCircle className="h-5 w-5" /> :
              <Activity className="h-5 w-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-white">Proses unduhan</p>
            <p className="text-xs text-slate-400">{progress.phase}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-medium ${status.className}`}>
            {status.label}
          </span>
          <button
            onClick={onDismiss}
            aria-label="Tutup panel progres"
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {progress.status === "done" && progress.filename && (
        <p className="mt-5 truncate text-sm text-slate-200">
          File: <span className="font-medium text-white">{progress.filename}</span>
        </p>
      )}

      <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${progress.status === "error" ? "bg-rose-500" : "bg-gradient-to-r from-violet-500 via-fuchsia-500 to-blue-500"}`}
          style={{ width: `${Math.max(active ? 3 : 0, Math.min(100, progress.percent))}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{progress.status === "done" ? "100%" : `${progress.percent}%`}</span>
        <span>{progress.status === "done" ? humanSize(progress.size) : `${humanSize(progress.downloaded)} / ${humanSize(progress.total)}`}</span>
      </div>

      {active && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Status" value={progress.phase} />
          <Stat label="Kecepatan" value={progress.speed ? `${humanSize(progress.speed)}/s` : "-"} />
          <Stat label="Sisa waktu" value={progress.eta ? humanDuration(progress.eta) : "-"} />
          <Stat label="Ukuran" value={humanSize(progress.total || progress.downloaded)} />
        </div>
      )}

      {progress.error && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{progress.error}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {active && (
          <button
            onClick={onCancel}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
          >
            <X className="h-4 w-4" />
            Batalkan
          </button>
        )}
        {progress.status === "done" && (
          <a
            href={api.fileUrl(progress.id)}
            className="btn-primary flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
          >
            <Save className="h-4 w-4" />
            Simpan ke perangkat
          </a>
        )}
        {progress.status === "error" && (
          <span className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5" />
            Periksa link atau coba format lain.
          </span>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 truncate text-xs font-medium text-slate-200" title={value}>{value}</p>
    </div>
  );
}
