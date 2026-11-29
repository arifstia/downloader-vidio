const el = (id) => document.getElementById(id);

const state = {
  url: "",
  selected: null,
  taskId: null,
  timer: null,
  busy: false,
  lang: localStorage.getItem("dv-lang") === "en" ? "en" : "id",
  phase: "",
  lastError: null,
  info: null,
  formats: null,
};

const I18N = {
  id: {
    pageTitle: "Downloader video — Pengunduh Video Multi-Platform",
    metaDescription: "Downloader video: unduh video dan audio dari YouTube, TikTok, Instagram, Facebook, dan situs lainnya. Pilih MP4, WebM, MP3, atau M4A sesuai kualitas yang kamu mau. Tanpa daftar, tanpa iklan.",
    ogDescription: "Tempel link video, pilih format dan kualitas, lalu unduh. Mendukung YouTube, TikTok, Instagram, Facebook, dan lainnya.",
    badge: "Terbuka untuk umum · tanpa daftar",
    eyebrow: "PENGUNDUH VIDEO",
    heroTitle1: "Tempel linknya.",
    heroTitle2: "Pilih kualitasnya.",
    ledeTail: " dan banyak lagi. Nggak perlu daftar, nggak ada iklan.",
    urlLabel: "Link video",
    paste: "Tempel",
    check: "Cek video",
    checking: "Memeriksa...",
    thumbAlt: "Thumbnail video",
    video: "Video",
    untitled: "Tanpa judul",
    videoInfo: "Informasi video",
    chooseFormat: "Pilih format",
    formatHint: "Klik salah satu, lalu tekan unduh",
    audio: "Audio",
    downloadNow: "Unduh sekarang",
    downloading: "Sedang diunduh",
    cancel: "Batalkan",
    preparing: "Menyiapkan...",
    processing: "Memproses...",
    downloadSuccess: "Berhasil diunduh",
    save: "Simpan ke perangkat",
    another: "Unduh video lain",
    andMore: "dan lainnya",
    perSecond: "detik",
    etaSuffix: "lagi",
    badResponse: "Server ngasih respons yang nggak bisa dibaca.",
    genericError: "Ada kesalahan. Coba lagi.",
    linkEmpty: "Link belum diisi.",
    clipboardFail: "Clipboard nggak bisa dibaca. Tempel manual saja.",
    downloadFailed: "Unduhan gagal. Coba format lain.",
    canceled: "Unduhan dibatalkan.",
  },
  en: {
    pageTitle: "Downloader video — Multi-Platform Video Downloader",
    metaDescription: "Downloader video: download video and audio from YouTube, TikTok, Instagram, Facebook, and other sites. Choose MP4, WebM, MP3, or M4A at the quality you want. No sign-up, no ads.",
    ogDescription: "Paste a video link, pick a format and quality, then download. Supports YouTube, TikTok, Instagram, Facebook, and more.",
    badge: "Open to everyone · no sign-up",
    eyebrow: "VIDEO DOWNLOADER",
    heroTitle1: "Paste the link.",
    heroTitle2: "Pick the quality.",
    ledeTail: " and more. No sign-up, no ads.",
    urlLabel: "Video link",
    paste: "Paste",
    check: "Check video",
    checking: "Checking...",
    thumbAlt: "Video thumbnail",
    video: "Video",
    untitled: "Untitled",
    videoInfo: "Video information",
    chooseFormat: "Choose a format",
    formatHint: "Pick one, then press download",
    audio: "Audio",
    downloadNow: "Download now",
    downloading: "Downloading",
    cancel: "Cancel",
    preparing: "Preparing...",
    processing: "Processing...",
    downloadSuccess: "Download complete",
    save: "Save to device",
    another: "Download another video",
    andMore: "and more",
    perSecond: "s",
    etaSuffix: "left",
    badResponse: "The server sent a response that could not be read.",
    genericError: "Something went wrong. Please try again.",
    linkEmpty: "Please enter a link.",
    clipboardFail: "Could not read the clipboard. Paste it manually instead.",
    downloadFailed: "Download failed. Try another format.",
    canceled: "Download canceled.",
  },
};

const MESSAGES = {
  "Link belum diisi.": "Please enter a link.",
  "Link terlalu panjang.": "The link is too long.",
  "Link harus berupa alamat http atau https.": "The link must be an http or https address.",
  "Link ini belum didukung atau bukan halaman video.": "This link is not supported or is not a video page.",
  "Video ini private atau butuh login. Coba video yang bisa diakses publik.": "This video is private or requires login. Try a publicly accessible video.",
  "Video tidak ditemukan. Cek lagi linknya.": "Video not found. Please check the link.",
  "Video ini dibatasi wilayah (geo-block).": "This video is region-restricted (geo-block).",
  "Koneksi ke situs sumber timeout. Coba sekali lagi.": "Connection to the source site timed out. Please try again.",
  "Ada masalah saat memproses link.": "Something went wrong while processing the link.",
  "Format tidak valid.": "Invalid format.",
  "Silakan cek videonya dulu sebelum memilih format.": "Please check the video first before choosing a format.",
  "Menunggu antrean...": "Waiting in queue...",
  "Menghubungi sumber...": "Contacting source...",
  "Memproses file...": "Processing file...",
  "Selesai": "Done",
  "Gagal": "Failed",
};

const FORMAT_TEXT = {
  "Kualitas terbaik": "Best quality",
  "PILIHAN": "PICK",
  "Otomatis · video + audio": "Automatic · video + audio",
  "Video + audio · langsung": "Video + audio · ready to use",
  "Video + audio · digabung": "Video + audio · merged",
  "Audio saja · dikonversi": "Audio only · converted",
  "Audio asli · tanpa konversi": "Original audio · no conversion",
};

const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.id[key] || key;
const translate = (text) => (state.lang === "id" ? text : MESSAGES[text] || FORMAT_TEXT[text] || text);

function applyLanguage(next) {
  state.lang = next === "en" ? "en" : "id";
  localStorage.setItem("dv-lang", state.lang);
  document.documentElement.lang = state.lang;
  document.title = t("pageTitle");

  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = t("metaDescription");
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = t("pageTitle");
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.content = t("ogDescription");

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((node) => {
    node.alt = t(node.dataset.i18nAlt);
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  el("checkBtn").textContent = state.busy ? t("checking") : t("check");
  resetDownloadButton();

  if (state.phase) el("progressPhase").textContent = translate(state.phase);
  if (state.lastError) showError(state.lastError);
  if (state.info && !el("infoSection").hidden) renderInfo(state.info);
  if (state.formats && !el("formatSection").hidden) {
    const selected = state.selected;
    renderFormats(state.formats);
    state.selected = selected;
    document.querySelectorAll(".format-option").forEach((node) => {
      node.classList.toggle("selected", node.dataset.value === selected);
    });
    resetDownloadButton();
  }
}

function showError(message) {
  state.lastError = message;
  el("errorBox").textContent = translate(message);
  el("errorBox").hidden = false;
}

function hideError() {
  state.lastError = null;
  el("errorBox").hidden = true;
  el("errorBox").textContent = "";
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(t("badResponse"));
  }
  if (!response.ok) throw new Error(data.error || t("genericError"));
  return data;
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function formatDuration(seconds) {
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
           : `${m}:${String(s).padStart(2, "0")}`;
}

function renderInfo(data) {
  state.info = data;
  el("platform").textContent = data.platform || t("video");
  el("videoTitle").textContent = data.title || t("untitled");
  const bits = [data.uploader, formatDuration(data.duration)].filter(Boolean);
  el("videoMeta").textContent = bits.join(" · ") || t("videoInfo");
  const image = el("thumb");
  if (data.thumbnail) {
    image.src = data.thumbnail;
    image.onload = () => { image.parentElement.hidden = false; };
    image.onerror = () => { image.parentElement.hidden = true; };
  } else {
    image.parentElement.hidden = true;
  }
}

function renderFormats(formats) {
  state.formats = formats;
  const videoBox = el("videoFormats");
  const audioBox = el("audioFormats");
  videoBox.replaceChildren();
  audioBox.replaceChildren();

  formats.forEach((fmt) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "format-option";
    button.dataset.value = fmt.value;

    const label = document.createElement("span");
    label.className = "label";
    label.textContent = translate(fmt.label);

    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = translate(fmt.detail);

    button.append(label, detail);

    if (fmt.tag) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = translate(fmt.tag);
      button.appendChild(tag);
    }

    button.addEventListener("click", () => {
      document.querySelectorAll(".format-option").forEach((node) => {
        node.classList.remove("selected");
      });
      button.classList.add("selected");
      state.selected = fmt.value;
      el("downloadBtn").disabled = false;
      el("downloadBtn").textContent = t("downloadNow");
    });

    (fmt.group === "audio" ? audioBox : videoBox).appendChild(button);
  });
}

function setChecking(isChecking) {
  state.busy = isChecking;
  el("checkBtn").disabled = isChecking;
  el("checkBtn").textContent = isChecking ? t("checking") : t("check");
}

function updateProgress(task) {
  const percent = Math.max(0, Math.min(100, task.percent || 0));
  el("progressPercent").textContent = `${percent}%`;
  el("progressFill").style.width = `${percent}%`;
  state.phase = task.phase || t("processing");
  el("progressPhase").textContent = translate(state.phase);
  el("statSize").textContent = `${formatSize(task.downloaded)} / ${formatSize(task.total)}`;
  el("statSpeed").textContent = task.speed ? `${formatSize(task.speed)}/${t("perSecond")}` : "—";
  el("statEta").textContent = task.eta ? `± ${formatDuration(task.eta)} ${t("etaSuffix")}` : "—";
}

function stopPolling() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
}

function resetDownloadButton() {
  el("downloadBtn").disabled = !state.selected;
  el("downloadBtn").textContent = t("downloadNow");
}

function startPolling() {
  stopPolling();
  state.timer = setInterval(poll, 700);
  poll();
}

async function poll() {
  if (!state.taskId) return;
  try {
    const task = await fetchJson(`/api/status/${state.taskId}`);
    updateProgress(task);

    if (task.status === "done") {
      stopPolling();
      el("progressSection").hidden = true;
      el("resultSection").hidden = false;
      el("resultName").textContent = task.filename || "video";
      el("resultSize").textContent = formatSize(task.size);
      el("saveBtn").href = `/api/file/${state.taskId}`;
      el("resultSection").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (task.status === "error") {
      stopPolling();
      el("progressSection").hidden = true;
      el("formatSection").hidden = false;
      resetDownloadButton();
      showError(task.error || t("downloadFailed"));
    }
  } catch (err) {
    stopPolling();
    showError(err.message);
  }
}

el("urlForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.busy) return;

  const url = el("urlInput").value.trim();
  if (!url) return showError(t("linkEmpty"));

  hideError();
  stopPolling();
  state.taskId = null;
  state.selected = null;
  state.formats = null;
  setChecking(true);
  el("infoSection").hidden = true;
  el("formatSection").hidden = true;
  el("progressSection").hidden = true;
  el("resultSection").hidden = true;
  el("downloadBtn").disabled = true;

  try {
    const data = await fetchJson("/api/info", {
      method: "POST",
      body: JSON.stringify({ url }),
    });
    state.url = url;
    renderInfo(data);
    renderFormats(data.formats);
    el("infoSection").hidden = false;
    el("formatSection").hidden = false;
    el("infoSection").scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    showError(err.message);
  } finally {
    setChecking(false);
  }
});

el("pasteBtn").addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    el("urlInput").value = text.trim();
    hideError();
    el("urlInput").focus();
  } catch {
    showError(t("clipboardFail"));
  }
});

el("downloadBtn").addEventListener("click", async () => {
  if (!state.selected || !state.url) return;
  hideError();
  el("downloadBtn").disabled = true;
  el("downloadBtn").textContent = t("preparing");

  try {
    const data = await fetchJson("/api/download", {
      method: "POST",
      body: JSON.stringify({ url: state.url, format: state.selected }),
    });
    state.taskId = data.task_id;
    el("formatSection").hidden = true;
    el("resultSection").hidden = true;
    el("progressSection").hidden = false;
    updateProgress({ percent: 0, phase: t("preparing") });
    startPolling();
  } catch (err) {
    showError(err.message);
    resetDownloadButton();
  }
});

el("cancelBtn").addEventListener("click", async () => {
  if (!state.taskId) return;
  try {
    await fetchJson(`/api/cancel/${state.taskId}`, { method: "POST" });
  } catch {
    // Tetap hentikan tampilan progres walau permintaan batal gagal.
  }
  stopPolling();
  el("progressSection").hidden = true;
  el("formatSection").hidden = false;
  resetDownloadButton();
  showError(t("canceled"));
});

el("againBtn").addEventListener("click", () => {
  stopPolling();
  state.taskId = null;
  el("resultSection").hidden = true;
  el("formatSection").hidden = false;
  resetDownloadButton();
  el("urlInput").focus();
});

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
});

applyLanguage(state.lang);
