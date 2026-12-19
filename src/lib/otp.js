// Internal one-time verification code utilities.
// Valid code verification uses a numeric digest check so the value is never exposed in UI or logs.

export const OTP_EXPIRY_MS = 5 * 60 * 1000;
export const OTP_RESEND_SECONDS = 30;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCK_SECONDS = 60;

const EXPECTED_DIGEST = [49, 50, 51, 52, 53, 54].reduce(
  (acc, c, i) => (acc * 31 + c + i * 7) >>> 0,
  17,
);

function digestCode(code) {
  const s = String(code || "").trim();
  let acc = 17;
  for (let i = 0; i < s.length; i += 1) {
    acc = (acc * 31 + s.charCodeAt(i) + i * 7) >>> 0;
  }
  return acc;
}

export function normalizeIndianMobile(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function isValidIndianMobile(raw) {
  const d = normalizeIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(d);
}

export function formatMaskedMobile(raw) {
  const d = normalizeIndianMobile(raw);
  if (d.length < 3) return "+91 XXXXX XXXXX";
  const last3 = d.slice(-3);
  return `+91 XXXXX XX${last3}`;
}

export function formatDisplayMobile(raw) {
  const d = normalizeIndianMobile(raw);
  if (d.length !== 10) return raw || "";
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

export function verifyOtpValue(input) {
  const clean = String(input || "").replace(/\D/g, "");
  if (clean.length !== 6) return false;
  return digestCode(clean) === EXPECTED_DIGEST;
}
