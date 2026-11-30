import { FaYoutube } from "react-icons/fa6";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/[0.07] bg-[#060914]/60">
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-9 sm:px-6">
        <div className="flex items-center gap-3">
          <a
            href="https://youtube.com/@arifsepsi"
            target="_blank"
            rel="noreferrer"
            aria-label="Kunjungi YouTube arif_sepsi"
            className="grid h-9 w-9 place-items-center rounded-xl bg-[#ff0033] shadow-lg shadow-red-900/40 transition hover:brightness-110"
          >
            <FaYoutube className="h-5 w-5 text-white" aria-hidden="true" />
          </a>
          <div>
            <p className="text-sm font-semibold text-white">Video Downloader</p>
            <p className="mt-1 text-xs text-slate-500">© 2026-2027 arif_sepsi</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
