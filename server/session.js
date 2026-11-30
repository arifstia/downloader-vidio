import { randomUUID } from "node:crypto";

const COOKIE_NAME = "uvd_sid";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ONE_YEAR = 365 * 24 * 60 * 60;

function readCookie(header, name) {
  if (!header) return "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

export function session(req, res, next) {
  const existing = readCookie(req.headers.cookie, COOKIE_NAME);
  let userId = UUID_PATTERN.test(existing) ? existing : "";

  if (!userId) {
    userId = randomUUID();
    const forwarded = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    const secure = req.secure || forwarded === "https";
    res.append(
      "Set-Cookie",
      `${COOKIE_NAME}=${userId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ONE_YEAR}${secure ? "; Secure" : ""}`,
    );
  }

  req.userId = userId;
  next();
}
