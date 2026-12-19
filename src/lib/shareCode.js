import { verifyOtpValue } from "@/lib/otp";

const KEY = "meditrail.shareCode";

export function issueCode() {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + 5 * 60 * 1000;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code, expiresAt }));
  } catch {
    /* storage blocked */
  }
  return { code, expiresAt };
}

export function currentCode() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.expiresAt < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function verifyCode(input) {
  const live = currentCode();
  if (live && live.code === input) return true;
  return verifyOtpValue(input);
}

export function clearCode() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}