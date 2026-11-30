import { AlertCircle, ClipboardPaste, Link2, Loader2, Search } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa6";
import { useState } from "react";

const PLATFORMS = [
  { name: "YouTube", Icon: FaYoutube, color: "text-[#ff0033]" },
  { name: "TikTok", Icon: FaTiktok, color: "text-[#25f4ee]" },
  { name: "Instagram", Icon: FaInstagram, color: "text-[#e1306c]" },
  { name: "Facebook", Icon: FaFacebookF, color: "text-[#1877f2]" },
];

type Props = {
  url: string;
  onUrlChange: (value: string) => void;
  onAnalyze: () => void;
  analyzing: boolean;
  error: string;
};

export function Hero({ url, onUrlChange, onAnalyze, analyzing, error }: Props) {
  const [pasteError, setPasteError] = useState("");

  async function paste() {
    setPasteError("");
    try {
      const text = await navigator.clipboard.readText();
      onUrlChange(text.trim());
    } catch {
      setPasteError("Browser menolak akses clipboard. Tempel manual saja ya.");
    }
  }

  return (
    <section id="top" className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-white sm:text-6xl">
          Video <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-blue-400 bg-clip-text text-transparent">Downloader</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
          Unduh video dan audio dari{" "}
          {PLATFORMS.map(({ name, Icon, color }) => (
            <span key={name} className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-white">
              <Icon className={`h-4 w-4 shrink-0 ${color}`} aria-hidden="true" />
              {name},{" "}
            </span>
          ))}
          dan platform lainnya. Pilih kualitasnya, pantau progresnya, lalu simpan ke perangkatmu.
        </p>
      </div>

      <form
        className="card mx-auto mt-10 max-w-3xl p-3 sm:p-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onAnalyze();
        }}
      >
        <div className="input-glow flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#0b1020]/80 p-2 transition sm:flex-row sm:items-center">
          <Link2 className="ml-2 hidden h-5 w-5 shrink-0 text-slate-500 sm:block" />
          <input
            type="url"
            inputMode="url"
            value={url}
            onChange={(event) => onUrlChange(event.target.value)}
            placeholder="Tempel link video di sini..."
            aria-label="Link video"
            className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-slate-500 sm:text-base"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={paste}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:flex-none"
            >
              <ClipboardPaste className="h-4 w-4" />
              Tempel
            </button>
            <button
              type="submit"
              disabled={analyzing || !url.trim()}
              className="btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition sm:flex-none"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin-slow" /> : <Search className="h-4 w-4" />}
              {analyzing ? "Menganalisis..." : "Analyze"}
            </button>
          </div>
        </div>
        {(error || pasteError) && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error || pasteError}</span>
          </div>
        )}
      </form>
    </section>
  );
}
