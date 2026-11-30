import app from "./app.js";
import { CONFIG } from "./config.js";

app.listen(CONFIG.port, CONFIG.host, () => {
  console.log(`Video Downloader listening on http://${CONFIG.host}:${CONFIG.port}`);
});
