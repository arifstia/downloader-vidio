import assert from "node:assert/strict";
import test from "node:test";
import { cleanFilename, parseUrl, validateFormatId } from "./security.js";

test("parseUrl menerima link http dan https", () => {
  assert.equal(parseUrl("https://youtube.com/watch?v=abc").hostname, "youtube.com");
  assert.equal(parseUrl("http://example.com/video").protocol, "http:");
});

test("parseUrl menolak skema berbahaya dan link kosong", () => {
  assert.throws(() => parseUrl(""), /Link belum diisi/);
  assert.throws(() => parseUrl("javascript:alert(1)"), /Hanya link http/);
  assert.throws(() => parseUrl("file:///etc/passwd"), /Hanya link http/);
  assert.throws(() => parseUrl("https://user:pass@example.com"), /kata sandi/);
});

test("validateFormatId hanya menerima format yang dikenal", () => {
  assert.equal(validateFormatId("best"), "best");
  assert.equal(validateFormatId("video:1080"), "video:1080");
  assert.equal(validateFormatId("audio:mp3"), "audio:mp3");
  assert.throws(() => validateFormatId("audio:flac"));
  assert.throws(() => validateFormatId("../../etc/passwd"));
  assert.throws(() => validateFormatId("video:1080;rm -rf"));
});

test("cleanFilename membuang karakter berbahaya", () => {
  assert.equal(cleanFilename("Video: bagus? /name", "video"), "Video bagus name");
  assert.equal(cleanFilename("   ", "video"), "video");
  assert.ok(!cleanFilename("a/b\\c").includes("/"));
});
