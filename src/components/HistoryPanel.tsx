import { Film, RotateCcw, Save, Trash2 } from "lucide-react";
import { humanSize, humanTime } from "../lib/format";
import { api } from "../lib/api";
import type { HistoryItem } from "../lib/types";

type Props = {
  items: HistoryItem[];
  onDelete: (id: string) => void;
  onReprocess: (item: HistoryItem) => void;
};

export function HistoryPanel({ items, onDelete, onReprocess }: Props) {
  return (
    <section id="riwayat" className="mx-auto mt-14 max-w-6xl px-4 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white sm:text-2xl">Riwayat download</h2>
          <p className="mt-1 text-sm text-slate-400">File disimpan sementara di server selama 3 jam.</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
          {items.length} entri
        </span>
      </div>

      {items.length === 0 ? (
        <div className="card mt-6 grid place-items-center px-6 py-14 text-center">
          <Film className="h-8 w-8 text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">Belum ada unduhan. Coba analisis satu link dulu.</p>
        </div>
      ) : (
        <div className="card scrollbar-thin mt-6 divide-y divide-white/[0.06] overflow-hidden">
          {items.map((item) => (
            <div key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-[#0a0f1f]">
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center"><Film className="h-5 w-5 text-slate-600" /></div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white" title={item.title}>{item.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span>{item.platform}</span>
                  <span className="text-slate-600">•</span>
                  <span>{item.label || item.format_id}</span>
                  {item.size > 0 && <><span className="text-slate-600">•</span><span>{humanSize(item.size)}</span></>}
                  <span className="text-slate-600">•</span>
                  <span>{humanTime(item.created_at)}</span>
                </div>
                {item.status === "error" && item.error && (
                  <p className="mt-1 truncate text-xs text-rose-300" title={item.error}>{item.error}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-md px-2 py-1 text-[10px] font-medium ${
                  item.status === "done" ? "bg-emerald-400/15 text-emerald-200" :
                  item.status === "error" ? "bg-rose-400/15 text-rose-200" :
                  "bg-amber-400/15 text-amber-200"
                }`}>
                  {item.status}
                </span>
                {item.status === "done" && (
                  <a
                    href={api.fileUrl(item.id)}
                    title="Simpan lagi"
                    aria-label="Simpan lagi"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-violet-400/40 hover:text-white"
                  >
                    <Save className="h-4 w-4" />
                  </a>
                )}
                <button
                  onClick={() => onReprocess(item)}
                  title="Proses ulang"
                  aria-label="Proses ulang"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-violet-400/40 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onDelete(item.id)}
                  title="Hapus riwayat"
                  aria-label="Hapus riwayat"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-400/40 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
