export function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function validNewPassword(value) {
  return typeof value === "string" && value.length >= 6 && Buffer.byteLength(value, "utf8") <= 72;
}
