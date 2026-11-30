import dns from "node:dns/promises";

const BLOCKED_HOSTS = new Set(["localhost", "localhost.localdomain"]);
const BLOCKED_SUFFIXES = [".local", ".internal", ".localhost", ".home.arpa"];

function ipv4ToInt(value) {
  return value.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

function isBlockedIpv4(ip) {
  const value = ipv4ToInt(ip);
  const ranges = [
    ["0.0.0.0", "0.255.255.255"],
    ["10.0.0.0", "10.255.255.255"],
    ["100.64.0.0", "100.127.255.255"],
    ["127.0.0.0", "127.255.255.255"],
    ["169.254.0.0", "169.254.255.255"],
    ["172.16.0.0", "172.31.255.255"],
    ["192.0.0.0", "192.0.0.255"],
    ["192.168.0.0", "192.168.255.255"],
    ["198.18.0.0", "198.19.255.255"],
    ["224.0.0.0", "255.255.255.255"],
  ];
  return ranges.some(([start, end]) => value >= ipv4ToInt(start) && value <= ipv4ToInt(end));
}

function isBlockedIpv6(ip) {
  const value = ip.toLowerCase();
  return (
    value === "::" ||
    value === "::1" ||
    value.startsWith("fc") ||
    value.startsWith("fd") ||
    value.startsWith("fe8") ||
    value.startsWith("fe9") ||
    value.startsWith("fea") ||
    value.startsWith("feb") ||
    value.startsWith("2001:db8")
  );
}

export function parseUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) throw new Error("Link belum diisi.");
  if (value.length > 2048) throw new Error("Link terlalu panjang.");
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("Link harus berupa alamat http atau https.");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Hanya link http dan https yang didukung.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Link tidak boleh mengandung nama pengguna atau kata sandi.");
  }
  return parsed;
}

export async function assertPublicUrl(raw) {
  const parsed = parseUrl(raw);
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(host) || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    throw new Error("Alamat internal tidak diizinkan.");
  }
  let addresses = [];
  try {
    addresses = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error("Domain tidak dapat diverifikasi.");
  }
  if (!addresses.length) throw new Error("Domain tidak dapat diverifikasi.");
  for (const { address } of addresses) {
    if (address.includes(":")) {
      if (isBlockedIpv6(address)) throw new Error("Alamat internal tidak diizinkan.");
    } else if (isBlockedIpv4(address)) {
      throw new Error("Alamat internal tidak diizinkan.");
    }
  }
  return parsed.toString();
}

export function cleanFilename(value, fallback = "video") {
  const base = String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return base || fallback;
}

export function validateFormatId(value) {
  const id = String(value || "");
  if (!/^(best|video:\d+|audio:(m4a|mp3|wav|best))$/.test(id)) {
    throw new Error("Format tidak valid.");
  }
  return id;
}
