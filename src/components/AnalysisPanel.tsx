import { Download, Film, HardDrive, Music2, Play, Radio, Video } from "lucide-react";
import { useState } from "react";
import { humanDuration, humanSize } from "../lib/format";
import type { Analysis } from "../lib/types";

type Props = {
  analysis: Analysis;
  selected: string;
  onSelect: (id: string) => void;
  onDownload: () => void;
  downloading: boolean;
};

export function AnalysisPanel({ analysis, selected, onSelect, onDownload, downloading }: Props) {
  const [imageError, setImageError] = useState(false);
  const videoFormats = analysis.formats.filter((format) => format.group === "video");
  const audioFormats = analysis.formats.filter((format) => format.group === "audio");

  return (
    <section className="card animate-float-in mx-auto mt-4 max-w-6xl overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[320px_1fr]">
        <div className="relative min-h-[190px] overflow-hidden bg-[#0a0f1f] lg:min-h-full">
          {analysis.thumbnail && !imageError ? (
            <img
              src={analysis.thumbnail}
              alt="Thumbnail video"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full min-h-[190px] place-items-center bg-gradient-to-br from-violet-950/60 to-blue-950/40">
              <Film className="h-12 w-12 text-violet-300/50" />
            </div>
          )}
          <div className="absolute bottom-3 left-3 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            {humanDuration(analysis.duration)}
          </div>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-violet-200">
              <Radio className="h-3 w-3" />
              {analysis.platform}
            </span>
            {analysis.channel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1">
                <Play className="h-3 w-3" />
                {analysis.channel}
              </span>
            )}
          </div>
          <h2 className="mt-4 text-xl font-semibold leading-snug text-white sm:text-2xl">{analysis.title}</h2>

          <div className="mt-7 space-y-6">
            <FormatGroup
              title="Video"
              icon={<Video className="h-4 w-4" />}
              formats={videoFormats}
              selected={selected}
              onSelect={onSelect}
            />
            {audioFormats.length > 0 && (
              <FormatGroup
                title="Audio"
                icon={<Music2 className="h-4 w-4" />}
                formats={audioFormats}
                selected={selected}
                onSelect={onSelect}
              />
            )}
          </div>

          <button
            onClick={onDownload}
            disabled={downloading || !selected}
            className="btn-primary mt-7 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white transition sm:w-auto sm:min-w-56"
          >
            {downloading ? <Download className="h-4 w-4 animate-pulse" /> : <Download className="h-4 w-4" />}
            {downloading ? "Menyiapkan unduhan..." : "Unduh sekarang"}
          </button>
        </div>
      </div>
    </section>
  );
}

function FormatGroup({
  title,
  icon,
  formats,
  selected,
  onSelect,
}: {
  title: string;
  icon: React.ReactNode;
  formats: Analysis["formats"];
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (!formats.length) return null;
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-200">
        {icon}
        {title}
        <span className="text-xs text-slate-500">({formats.length} pilihan)</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {formats.map((format) => {
          const active = selected === format.id;
          return (
            <button
              key={format.id}
              onClick={() => onSelect(format.id)}
              className={`group relative rounded-xl border px-4 py-3 text-left transition ${
                active
                  ? "border-violet-400/70 bg-violet-500/15 shadow-lg shadow-violet-950/40"
                  : "border-white/10 bg-white/[0.02] hover:border-violet-400/40 hover:bg-white/[0.05]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-semibold ${active ? "text-white" : "text-slate-200"}`}>
                  {format.label}
                </span>
                {format.tag && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-violet-400 text-[#160b2c]" : "bg-white/10 text-slate-300"}`}>
                    {format.tag}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                <span>{format.detail}</span>
                {format.size > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <HardDrive className="h-3 w-3" />
                    {humanSize(format.size)}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
