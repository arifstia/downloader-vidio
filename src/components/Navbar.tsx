import { Download, Github } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070b18]/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <a href="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 shadow-lg shadow-violet-900/40">
            <Download className="h-5 w-5 text-white" strokeWidth={2.4} />
          </span>
          <span className="text-sm font-semibold tracking-tight text-white sm:text-base">
            Video <span className="text-violet-300">Downloader</span>
          </span>
        </a>

        <div className="flex items-center gap-1 sm:gap-2">
          <a
            href="#riwayat"
            className="hidden rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white sm:block"
          >
            Riwayat
          </a>
          <a
            href="https://github.com/arifstia"
            target="_blank"
            rel="noreferrer"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300 transition hover:border-violet-400/50 hover:text-white"
            aria-label="Kunjungi GitHub arifstia"
          >
            <Github className="h-4.5 w-4.5" />
          </a>
        </div>
      </nav>
    </header>
  );
}
