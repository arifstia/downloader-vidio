const el = (id) => document.getElementById(id);

const state = {
  url: "",
  selected: null,
  taskId: null,
  timer: null,
  busy: false,
};

function showError(message) {
  el("errorBox").textContent = message;
  el("errorBox").hidden = false;
}

function hideError() {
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
    throw new Error("Server ngasih respons yang nggak bisa dibaca.");
  }
  if (!response.ok) throw new Error(data.error || "Ada kesalahan. Coba lagi.");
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
  el("platform").textContent = data.platform || "Video";
  el("videoTitle").textContent = data.title || "Tanpa judul";
  const bits = [data.uploader, formatDuration(data.duration)].filter(Boolean);
  el("videoMeta").textContent = bits.join(" · ") || "Informasi video";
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
    label.textContent = fmt.label;

    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = fmt.detail;

    button.append(label, detail);

    if (fmt.tag) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = fmt.tag;
      button.appendChild(tag);
    }

    button.addEventListener("click", () => {
      document.querySelectorAll(".format-option").forEach((node) => {
        node.classList.remove("selected");
      });
      button.classList.add("selected");
      state.selected = fmt.value;
      el("downloadBtn").disabled = false;
      el("downloadBtn").textContent = "Unduh sekarang";
    });

    (fmt.group === "audio" ? audioBox : videoBox).appendChild(button);
  });
}

function setChecking(isChecking) {
  state.busy = isChecking;
  el("checkBtn").disabled = isChecking;
  el("checkBtn").textContent = isChecking ? "Memeriksa..." : "Cek video";
}

function updateProgress(task) {
  const percent = Math.max(0, Math.min(100, task.percent || 0));
  el("progressPercent").textContent = `${percent}%`;
  el("progressFill").style.width = `${percent}%`;
  el("progressPhase").textContent = task.phase || "Memproses...";
  el("statSize").textContent = `${formatSize(task.downloaded)} / ${formatSize(task.total)}`;
  el("statSpeed").textContent = task.speed ? `${formatSize(task.speed)}/detik` : "—";
  el("statEta").textContent = task.eta ? `± ${formatDuration(task.eta)} lagi` : "—";
}

function stopPolling() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
}

function resetDownloadButton() {
  el("downloadBtn").disabled = !state.selected;
  el("downloadBtn").textContent = "Unduh sekarang";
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
      showError(task.error || "Unduhan gagal. Coba format lain.");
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
  if (!url) return showError("Link belum diisi.");

  hideError();
  stopPolling();
  state.taskId = null;
  state.selected = null;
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
    showError("Clipboard nggak bisa dibaca. Tempel manual saja.");
  }
});

el("downloadBtn").addEventListener("click", async () => {
  if (!state.selected || !state.url) return;
  hideError();
  el("downloadBtn").disabled = true;
  el("downloadBtn").textContent = "Menyiapkan...";

  try {
    const data = await fetchJson("/api/download", {
      method: "POST",
      body: JSON.stringify({ url: state.url, format: state.selected }),
    });
    state.taskId = data.task_id;
    el("formatSection").hidden = true;
    el("resultSection").hidden = true;
    el("progressSection").hidden = false;
    updateProgress({ percent: 0, phase: "Menyiapkan..." });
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
  showError("Unduhan dibatalkan.");
});

el("againBtn").addEventListener("click", () => {
  stopPolling();
  state.taskId = null;
  el("resultSection").hidden = true;
  el("formatSection").hidden = false;
  resetDownloadButton();
  el("urlInput").focus();
});
