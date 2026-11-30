import assert from "node:assert/strict";
import test from "node:test";
import { formatOptions, friendlyError } from "./ytdlp.js";

const sampleInfo = {
  formats: [
    {
      format_id: "137",
      url: "https://example.com/video",
      protocol: "https",
      ext: "mp4",
      width: 1920,
      height: 1080,
      vcodec: "avc1",
      acodec: "none",
      tbr: 5000,
      filesize_approx: 5_000_000,
    },
    {
      format_id: "140",
      url: "https://example.com/audio",
      protocol: "https",
      ext: "m4a",
      vcodec: "none",
      acodec: "mp4a",
      tbr: 128,
      filesize_approx: 100_000,
    },
    {
      format_id: "sb0",
      url: "file:///tmp/storyboard",
      protocol: "file",
      ext: "mhtml",
    },
  ],
};

test("friendlyError menerjemahkan error umum", () => {
  assert.match(friendlyError(new Error("Sign in to confirm you're not a bot")), /verifikasi bot/);
  assert.match(friendlyError(new Error("This video is private")), /private/);
  assert.match(friendlyError(new Error("ERROR: unsupported URL")), /belum didukung/);
  assert.equal(friendlyError(new Error()), "Ada kesalahan saat memproses video.");
});

test("formatOptions hanya menampilkan format yang tersedia", () => {
  const options = formatOptions(sampleInfo);
  const ids = options.map((option) => option.id);

  assert.ok(ids.includes("best"));
  assert.ok(ids.includes("video:1080"));
  assert.ok(ids.includes("audio:m4a"));
  assert.ok(ids.includes("audio:mp3"));
  assert.ok(!ids.includes("video:720"));
  assert.equal(options.find((option) => option.id === "video:1080").spec, "137+140");
});
