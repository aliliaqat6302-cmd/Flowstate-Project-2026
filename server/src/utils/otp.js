import crypto from "crypto";

// 6-digit numeric code for email verification (register flow).
export function generateOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

// Opaque URL-safe token for the "forgot password" flow.
export function generateResetToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function minutesFromNow(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}
